import secrets
from datetime import timezone
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlmodel import Session, func, select

from database import pegar_sessao
from models import BioDados, PerfilResposta, Post, Usuaria
from routers.auth import usuaria_logada
from routers.posts import url_foto

router = APIRouter(prefix="/perfis", tags=["perfis"])

# Pasta onde as fotos de perfil ficam guardadas (backend/uploads/fotos)
PASTA_UPLOADS = Path(__file__).resolve().parent.parent / "uploads"
PASTA_FOTOS = PASTA_UPLOADS / "fotos"
PASTA_FOTOS.mkdir(parents=True, exist_ok=True)

TAMANHO_MAXIMO = 2 * 1024 * 1024  # 2 MB


def tipo_da_imagem(conteudo: bytes) -> str | None:
    """Descobre o tipo olhando os primeiros bytes do arquivo (nao confia so no nome).
    Assim ninguem consegue enviar outro tipo de arquivo renomeado para .jpg."""
    if conteudo.startswith(b"\xff\xd8\xff"):
        return "jpg"
    if conteudo.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png"
    if conteudo[:4] == b"RIFF" and conteudo[8:12] == b"WEBP":
        return "webp"
    return None


def montar_perfil(usuaria: Usuaria, sessao: Session) -> PerfilResposta:
    total = sessao.exec(
        select(func.count()).select_from(Post).where(Post.usuaria_id == usuaria.id, Post.removido == False)  # noqa: E712
    ).one()
    return PerfilResposta(
        id=usuaria.id,
        nome_usuario=usuaria.nome_usuario,
        perfil=usuaria.perfil,
        bio=usuaria.bio,
        foto_url=url_foto(usuaria),
        criada_em=usuaria.criada_em.replace(tzinfo=timezone.utc).isoformat(),
        total_posts=total,
    )


def apagar_foto_antiga(usuaria: Usuaria) -> None:
    if usuaria.foto:
        (PASTA_FOTOS / usuaria.foto).unlink(missing_ok=True)
        usuaria.foto = ""


@router.get("/{nome_usuario}")
def ver_perfil(nome_usuario: str, sessao: Session = Depends(pegar_sessao)) -> PerfilResposta:
    usuaria = sessao.exec(select(Usuaria).where(Usuaria.nome_usuario == nome_usuario)).first()
    if not usuaria:
        raise HTTPException(status_code=404, detail="Leitora não encontrada")
    return montar_perfil(usuaria, sessao)


@router.put("/eu")
def salvar_bio(
    dados: BioDados, usuaria: Usuaria = Depends(usuaria_logada), sessao: Session = Depends(pegar_sessao)
) -> PerfilResposta:
    """Cada leitora so consegue editar o PROPRIO perfil (o token diz quem ela e)."""
    usuaria.bio = dados.bio.strip()
    sessao.add(usuaria)
    sessao.commit()
    sessao.refresh(usuaria)
    return montar_perfil(usuaria, sessao)


@router.post("/eu/foto")
async def enviar_foto(
    arquivo: UploadFile = File(...),
    usuaria: Usuaria = Depends(usuaria_logada),
    sessao: Session = Depends(pegar_sessao),
) -> PerfilResposta:
    conteudo = await arquivo.read(TAMANHO_MAXIMO + 1)
    if len(conteudo) > TAMANHO_MAXIMO:
        raise HTTPException(status_code=413, detail="A foto pode ter no máximo 2 MB.")
    extensao = tipo_da_imagem(conteudo)
    if not extensao:
        raise HTTPException(status_code=422, detail="Envie uma imagem JPG, PNG ou WEBP.")

    apagar_foto_antiga(usuaria)
    # Nome aleatorio: evita que um arquivo substitua outro e que o navegador mostre a foto velha
    nome = f"{usuaria.id}_{secrets.token_hex(8)}.{extensao}"
    (PASTA_FOTOS / nome).write_bytes(conteudo)
    usuaria.foto = nome
    sessao.add(usuaria)
    sessao.commit()
    sessao.refresh(usuaria)
    return montar_perfil(usuaria, sessao)


@router.delete("/eu/foto")
def remover_foto(usuaria: Usuaria = Depends(usuaria_logada), sessao: Session = Depends(pegar_sessao)) -> PerfilResposta:
    apagar_foto_antiga(usuaria)
    sessao.add(usuaria)
    sessao.commit()
    sessao.refresh(usuaria)
    return montar_perfil(usuaria, sessao)
