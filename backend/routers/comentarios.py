from datetime import timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, func, select

from database import pegar_sessao
from models import (
    Citacao,
    Comentario,
    ComentarioCriar,
    ComentarioResposta,
    CurtidaComentario,
    CurtidaResposta,
    Usuaria,
)
from routers.auth import usuaria_logada
from routers.posts import buscar_post_publicado

router = APIRouter(tags=["comentarios"])


def nome_da_autora(usuaria_id: int, sessao: Session) -> str:
    usuaria = sessao.get(Usuaria, usuaria_id)
    return usuaria.nome_usuario if usuaria else "conta excluída"


def montar_comentario(comentario: Comentario, sessao: Session) -> ComentarioResposta:
    citacao = None
    if comentario.responde_a:
        original = sessao.get(Comentario, comentario.responde_a)
        if original:
            citacao = Citacao(
                id=original.id,
                autora=nome_da_autora(original.usuaria_id, sessao),
                texto=original.texto[:140],  # so um trecho, como no WhatsApp
            )
    curtido_por = sessao.exec(
        select(CurtidaComentario.usuaria_id).where(CurtidaComentario.comentario_id == comentario.id)
    ).all()
    return ComentarioResposta(
        id=comentario.id,
        autora=nome_da_autora(comentario.usuaria_id, sessao),
        texto=comentario.texto,
        citacao=citacao,
        curtidas=len(curtido_por),
        curtido_por=list(curtido_por),
        criado_em=comentario.criado_em.replace(tzinfo=timezone.utc).isoformat(),
    )


@router.get("/posts/{post_id}/comentarios")
def listar_comentarios(post_id: int, sessao: Session = Depends(pegar_sessao)) -> list[ComentarioResposta]:
    buscar_post_publicado(post_id, sessao)
    comentarios = sessao.exec(
        select(Comentario).where(Comentario.post_id == post_id).order_by(Comentario.criado_em)
    ).all()
    return [montar_comentario(c, sessao) for c in comentarios]


@router.post("/posts/{post_id}/comentarios", status_code=201)
def comentar(
    post_id: int,
    dados: ComentarioCriar,
    usuaria: Usuaria = Depends(usuaria_logada),
    sessao: Session = Depends(pegar_sessao),
) -> ComentarioResposta:
    buscar_post_publicado(post_id, sessao)
    texto = dados.texto.strip()
    if not texto:
        raise HTTPException(status_code=422, detail="Escreva o comentário")
    if dados.responde_a is not None:
        original = sessao.get(Comentario, dados.responde_a)
        if not original or original.post_id != post_id:
            raise HTTPException(status_code=422, detail="O comentário respondido não existe neste post")

    comentario = Comentario(post_id=post_id, usuaria_id=usuaria.id, responde_a=dados.responde_a, texto=texto)
    sessao.add(comentario)
    sessao.commit()
    sessao.refresh(comentario)
    return montar_comentario(comentario, sessao)


@router.post("/comentarios/{comentario_id}/curtir")
def curtir_comentario(
    comentario_id: int,
    usuaria: Usuaria = Depends(usuaria_logada),
    sessao: Session = Depends(pegar_sessao),
) -> CurtidaResposta:
    """Curte o comentario; se ja tinha curtido, desfaz (RF23 / RN12)."""
    if not sessao.get(Comentario, comentario_id):
        raise HTTPException(status_code=404, detail="Comentário não encontrado")
    existente = sessao.get(CurtidaComentario, (usuaria.id, comentario_id))
    if existente:
        sessao.delete(existente)
    else:
        sessao.add(CurtidaComentario(usuaria_id=usuaria.id, comentario_id=comentario_id))
    sessao.commit()
    total = sessao.exec(
        select(func.count()).select_from(CurtidaComentario).where(CurtidaComentario.comentario_id == comentario_id)
    ).one()
    return CurtidaResposta(curtido=not existente, curtidas=total)
