from datetime import timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, func, select

from database import pegar_sessao
from models import Frase, JuntarDados, ContaResposta, Livro, PedidoResposta, Post, Usuaria
from routers.auth import somente_admin
from routers.posts import recalcular_media, url_foto

router = APIRouter(prefix="/admin", tags=["administração"])


def contar_posts(sessao: Session, **filtro) -> int:
    consulta = select(func.count()).select_from(Post).where(Post.removido == False)
    for campo, valor in filtro.items():
        consulta = consulta.where(getattr(Post, campo) == valor)
    return sessao.exec(consulta).one()


@router.get("/contas")
def listar_contas(
    sessao: Session = Depends(pegar_sessao), _admin: Usuaria = Depends(somente_admin)
) -> list[ContaResposta]:
    contas = sessao.exec(select(Usuaria).order_by(Usuaria.criada_em.desc())).all()
    return [
        ContaResposta(
            id=u.id,
            nome_usuario=u.nome_usuario,
            perfil=u.perfil,
            criada_em=u.criada_em.replace(tzinfo=timezone.utc).isoformat()
            if u.criada_em.tzinfo is None
            else u.criada_em.astimezone(timezone.utc).isoformat(),
            total_posts=contar_posts(sessao, usuaria_id=u.id),
            foto_url=url_foto(u),
        )
        for u in contas
    ]


def buscar_pedido(livro_id: int, sessao: Session) -> Livro:
    livro = sessao.get(Livro, livro_id)
    if not livro or livro.no_catalogo:
        raise HTTPException(status_code=404, detail="Pedido não encontrado")
    return livro


@router.get("/pedidos")
def listar_pedidos(
    sessao: Session = Depends(pegar_sessao), _admin: Usuaria = Depends(somente_admin)
) -> list[PedidoResposta]:
    pendentes = sessao.exec(select(Livro).where(Livro.no_catalogo == False).order_by(Livro.id)).all()
    resposta = []
    for livro in pendentes:
        quem = sessao.get(Usuaria, livro.sugerido_por) if livro.sugerido_por else None
        resposta.append(
            PedidoResposta(
                id=livro.id,
                titulo=livro.titulo,
                autora=livro.autora,
                sugerido_por=quem.nome_usuario if quem else "conta excluída",
                total_posts=contar_posts(sessao, livro_id=livro.id),
            )
        )
    return resposta


@router.post("/pedidos/{livro_id}/aprovar")
def aprovar_pedido(
    livro_id: int, sessao: Session = Depends(pegar_sessao), _admin: Usuaria = Depends(somente_admin)
) -> Livro:
    livro = buscar_pedido(livro_id, sessao)
    livro.no_catalogo = True
    sessao.add(livro)
    sessao.commit()
    sessao.refresh(livro)
    return livro


@router.post("/pedidos/{livro_id}/juntar")
def juntar_pedido(
    livro_id: int,
    dados: JuntarDados,
    sessao: Session = Depends(pegar_sessao),
    _admin: Usuaria = Depends(somente_admin),
) -> Livro:
    pedido = buscar_pedido(livro_id, sessao)
    destino = sessao.get(Livro, dados.destino_id)
    if not destino or not destino.no_catalogo or destino.id == pedido.id:
        raise HTTPException(status_code=422, detail="Escolha um livro que já está no catálogo.")
    for post in sessao.exec(select(Post).where(Post.livro_id == pedido.id)).all():
        post.livro_id = destino.id
        sessao.add(post)
    for frase in sessao.exec(select(Frase).where(Frase.livro_id == pedido.id)).all():
        frase.livro_id = destino.id
        sessao.add(frase)
    sessao.flush()
    sessao.delete(pedido)
    sessao.flush()
    recalcular_media(destino, sessao)
    sessao.commit()
    sessao.refresh(destino)
    return destino
