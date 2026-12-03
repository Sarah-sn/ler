from datetime import timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, func, select

from database import pegar_sessao
from models import (
    Comentario,
    CurtidaComentario,
    CurtidaPost,
    CurtidaResposta,
    Livro,
    Post,
    PostCriar,
    PostResposta,
    Usuaria,
)
from routers.auth import usuaria_logada


def url_foto(usuaria: Usuaria | None) -> str:
    """Caminho publico da foto de perfil, ou "" se a leitora nao tiver foto."""
    return f"/uploads/fotos/{usuaria.foto}" if usuaria and usuaria.foto else ""

router = APIRouter(prefix="/posts", tags=["posts"])


def recalcular_media(livro: Livro, sessao: Session) -> None:
    """Regra da media (RN04 a RN07): so conta o post MAIS RECENTE de cada leitora
    e posts apagados pela administradora nao entram."""
    posts = sessao.exec(
        select(Post).where(Post.livro_id == livro.id, Post.removido == False).order_by(Post.criado_em)  # noqa: E712
    ).all()
    ultima_nota: dict[int, int] = {}
    for post in posts:  # do mais antigo ao mais novo: o mais novo sobrescreve
        ultima_nota[post.usuaria_id] = post.nota
    notas = list(ultima_nota.values())
    livro.total_leitoras = len(notas)
    livro.media = round(sum(notas) / len(notas), 1) if notas else 0
    sessao.add(livro)


def apagar_post_completo(post: Post, sessao: Session) -> None:
    """Apaga o post junto com as curtidas e os comentarios dele (RN14)."""
    comentarios = sessao.exec(select(Comentario).where(Comentario.post_id == post.id)).all()
    # Primeiro desfaz as ligacoes "resposta -> comentario original": o PostgreSQL
    # nao deixa apagar um comentario enquanto uma resposta ainda aponta para ele.
    for comentario in comentarios:
        comentario.responde_a = None
        sessao.add(comentario)
    sessao.flush()
    for comentario in comentarios:
        for curtida in sessao.exec(select(CurtidaComentario).where(CurtidaComentario.comentario_id == comentario.id)):
            sessao.delete(curtida)
    for comentario in comentarios:
        sessao.delete(comentario)
    for curtida in sessao.exec(select(CurtidaPost).where(CurtidaPost.post_id == post.id)).all():
        sessao.delete(curtida)
    sessao.delete(post)


def montar_resposta(post: Post, sessao: Session) -> PostResposta:
    autora = sessao.get(Usuaria, post.usuaria_id)
    livro = sessao.get(Livro, post.livro_id)
    curtido_por = sessao.exec(select(CurtidaPost.usuaria_id).where(CurtidaPost.post_id == post.id)).all()
    total_comentarios = sessao.exec(select(func.count()).select_from(Comentario).where(Comentario.post_id == post.id)).one()
    return PostResposta(
        id=post.id,
        autora=autora.nome_usuario if autora else "conta excluída",
        autora_foto=url_foto(autora),
        livro=livro.titulo if livro else "livro removido",
        livro_id=post.livro_id,
        nota=post.nota,
        texto=post.texto,
        spoiler=post.spoiler,
        curtidas=len(curtido_por),
        curtido_por=list(curtido_por),
        comentarios=total_comentarios,
        criado_em=post.criado_em.replace(tzinfo=timezone.utc).isoformat(),
    )


def buscar_post_publicado(post_id: int, sessao: Session) -> Post:
    post = sessao.get(Post, post_id)
    if not post or post.removido:
        raise HTTPException(status_code=404, detail="Post não encontrado")
    return post


@router.get("")
def listar_posts(
    livro_id: int | None = None, usuario: str | None = None, sessao: Session = Depends(pegar_sessao)
) -> list[PostResposta]:
    """Lista os posts do mais novo ao mais antigo. Filtros opcionais:
    ?livro_id=3 (posts de um livro) e ?usuario=carla (posts de uma leitora, para o perfil)."""
    consulta = select(Post).where(Post.removido == False)  # noqa: E712
    if livro_id is not None:
        consulta = consulta.where(Post.livro_id == livro_id)
    if usuario is not None:
        consulta = consulta.join(Usuaria, Usuaria.id == Post.usuaria_id).where(Usuaria.nome_usuario == usuario)
    posts = sessao.exec(consulta.order_by(Post.criado_em.desc())).all()
    return [montar_resposta(p, sessao) for p in posts]


@router.get("/{post_id}")
def buscar_post(post_id: int, sessao: Session = Depends(pegar_sessao)) -> PostResposta:
    return montar_resposta(buscar_post_publicado(post_id, sessao), sessao)


@router.post("", status_code=201)
def criar_post(
    dados: PostCriar,
    usuaria: Usuaria = Depends(usuaria_logada),
    sessao: Session = Depends(pegar_sessao),
) -> PostResposta:
    livro = sessao.get(Livro, dados.livro_id)
    if not livro:
        raise HTTPException(status_code=404, detail="Livro não encontrado")
    texto = dados.texto.strip()
    if not texto:
        raise HTTPException(status_code=422, detail="Escreva o seu post antes de publicar")

    post = Post(usuaria_id=usuaria.id, livro_id=livro.id, texto=texto, nota=dados.nota, spoiler=dados.spoiler)
    sessao.add(post)
    sessao.commit()
    recalcular_media(livro, sessao)
    sessao.commit()
    sessao.refresh(post)
    return montar_resposta(post, sessao)


@router.post("/{post_id}/curtir")
def curtir_post(
    post_id: int,
    usuaria: Usuaria = Depends(usuaria_logada),
    sessao: Session = Depends(pegar_sessao),
) -> CurtidaResposta:
    """Curte o post; se a leitora ja tinha curtido, desfaz a curtida (RN12)."""
    buscar_post_publicado(post_id, sessao)
    existente = sessao.get(CurtidaPost, (usuaria.id, post_id))
    if existente:
        sessao.delete(existente)
    else:
        sessao.add(CurtidaPost(usuaria_id=usuaria.id, post_id=post_id))
    sessao.commit()
    total = sessao.exec(select(func.count()).select_from(CurtidaPost).where(CurtidaPost.post_id == post_id)).one()
    return CurtidaResposta(curtido=not existente, curtidas=total)
