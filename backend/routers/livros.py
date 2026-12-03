import re

from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select

from database import pegar_sessao
from models import Livro, LivroCriar, Post, Usuaria
from routers.auth import somente_admin
from routers.posts import apagar_post_completo

router = APIRouter(prefix="/livros", tags=["livros"])

LINK_VALIDO = re.compile(r"^https?://\S+$")


def conferir_capa(dados: LivroCriar) -> None:
    dados.capa_url = dados.capa_url.strip()
    if dados.capa_url and not LINK_VALIDO.match(dados.capa_url):
        raise HTTPException(
            status_code=422,
            detail={"campo": "capa_url", "mensagem": "O link da capa precisa começar com https:// (ou http://)."},
        )


@router.get("")
def listar_livros(sessao: Session = Depends(pegar_sessao)) -> list[Livro]:
    return list(sessao.exec(select(Livro).order_by(Livro.titulo)).all())


@router.get("/{livro_id}")
def buscar_livro(livro_id: int, sessao: Session = Depends(pegar_sessao)) -> Livro:
    livro = sessao.get(Livro, livro_id)
    if not livro:
        raise HTTPException(status_code=404, detail="Livro não encontrado")
    return livro


@router.post("", status_code=201)
def criar_livro(
    dados: LivroCriar,
    sessao: Session = Depends(pegar_sessao),
    _admin: Usuaria = Depends(somente_admin),  # so a administradora cadastra
) -> Livro:
    conferir_capa(dados)
    livro = Livro.model_validate(dados)
    sessao.add(livro)
    sessao.commit()
    sessao.refresh(livro)  # pega o id que o banco criou
    return livro


@router.delete("/{livro_id}", status_code=204)
def apagar_livro(
    livro_id: int,
    sessao: Session = Depends(pegar_sessao),
    _admin: Usuaria = Depends(somente_admin),  # so a administradora apaga
) -> None:
    livro = sessao.get(Livro, livro_id)
    if not livro:
        raise HTTPException(status_code=404, detail="Livro não encontrado")
    # Apaga tambem os posts sobre o livro (com curtidas e comentarios)
    for post in sessao.exec(select(Post).where(Post.livro_id == livro_id)).all():
        apagar_post_completo(post, sessao)
    sessao.delete(livro)
    sessao.commit()
