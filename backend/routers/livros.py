import re

from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select

from database import pegar_sessao
from models import Frase, FraseCriar, FraseResposta, Livro, LivroCriar, Post, Usuaria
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


@router.put("/{livro_id}")
def editar_livro(
    livro_id: int,
    dados: LivroCriar,
    sessao: Session = Depends(pegar_sessao),
    _admin: Usuaria = Depends(somente_admin),  # so a administradora edita
) -> Livro:
    livro = sessao.get(Livro, livro_id)
    if not livro:
        raise HTTPException(status_code=404, detail="Livro não encontrado")
    conferir_capa(dados)
    # Troca titulo, autora, genero, sinopse e capa. A media e as avaliacoes continuam iguais.
    livro.sqlmodel_update(dados.model_dump())
    sessao.add(livro)
    sessao.commit()
    sessao.refresh(livro)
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
    for frase in sessao.exec(select(Frase).where(Frase.livro_id == livro_id)).all():
        sessao.delete(frase)
    sessao.delete(livro)
    sessao.commit()


# ---------- Frases marcantes ----------
@router.get("/{livro_id}/frases")
def listar_frases(livro_id: int, sessao: Session = Depends(pegar_sessao)) -> list[FraseResposta]:
    buscar_livro(livro_id, sessao)  # da 404 se o livro nao existir
    frases = sessao.exec(select(Frase).where(Frase.livro_id == livro_id).order_by(Frase.criada_em)).all()
    return [FraseResposta.model_validate(f, from_attributes=True) for f in frases]


@router.post("/{livro_id}/frases", status_code=201)
def criar_frase(
    livro_id: int,
    dados: FraseCriar,
    sessao: Session = Depends(pegar_sessao),
    _admin: Usuaria = Depends(somente_admin),
) -> FraseResposta:
    buscar_livro(livro_id, sessao)
    texto = dados.texto.strip()
    if not texto:
        raise HTTPException(status_code=422, detail="Escreva a frase.")
    frase = Frase(livro_id=livro_id, texto=texto, referencia=dados.referencia.strip())
    sessao.add(frase)
    sessao.commit()
    sessao.refresh(frase)
    return FraseResposta.model_validate(frase, from_attributes=True)


@router.put("/{livro_id}/frases/{frase_id}")
def editar_frase(
    livro_id: int,
    frase_id: int,
    dados: FraseCriar,
    sessao: Session = Depends(pegar_sessao),
    _admin: Usuaria = Depends(somente_admin),
) -> FraseResposta:
    frase = sessao.get(Frase, frase_id)
    if not frase or frase.livro_id != livro_id:
        raise HTTPException(status_code=404, detail="Frase não encontrada")
    texto = dados.texto.strip()
    if not texto:
        raise HTTPException(status_code=422, detail="Escreva a frase.")
    frase.texto = texto
    frase.referencia = dados.referencia.strip()
    sessao.add(frase)
    sessao.commit()
    sessao.refresh(frase)
    return FraseResposta.model_validate(frase, from_attributes=True)


@router.delete("/{livro_id}/frases/{frase_id}", status_code=204)
def apagar_frase(
    livro_id: int,
    frase_id: int,
    sessao: Session = Depends(pegar_sessao),
    _admin: Usuaria = Depends(somente_admin),
) -> None:
    frase = sessao.get(Frase, frase_id)
    if not frase or frase.livro_id != livro_id:
        raise HTTPException(status_code=404, detail="Frase não encontrada")
    sessao.delete(frase)
    sessao.commit()
