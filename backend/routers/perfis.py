import secrets
from datetime import timezone
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, Response, UploadFile
from sqlmodel import Session, func, select

from database import pegar_sessao
from models import BioDados, FotoPerfil, PerfilResposta, Post, Usuaria
from routers.auth import usuaria_logada
from routers.posts import url_foto

router = APIRouter(prefix="/perfis", tags=["perfis"])
router_fotos = APIRouter(tags=["perfis"])

# Pasta antiga das fotos. Agora as fotos ficam no banco; a pasta so e lida
# para nao perder fotos enviadas antes desta versao (no computador).
PASTA_FOTOS = Path(__file__).resolve().parent.parent / "uploads" / "fotos"
TIPOS = {"jpg": "image/jpeg", "png": "image/png", "webp": "image/webp"}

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


def apagar_foto_antiga(usuaria: Usuaria, sessao: Session) -> None:
    if usuaria.foto:
        foto = sessao.get(FotoPerfil, usuaria.id)
        if foto:
            sessao.delete(foto)
        (PASTA_FOTOS / usuaria.foto).unlink(missing_ok=True)  # versao antiga, em pasta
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

    apagar_foto_antiga(usuaria, sessao)
    sessao.flush()  # apaga a foto antiga antes de gravar a nova
    # Nome aleatorio: faz o navegador buscar a foto nova (e nao mostrar a antiga guardada)
    nome = f"{usuaria.id}_{secrets.token_hex(8)}.{extensao}"
    sessao.add(FotoPerfil(usuaria_id=usuaria.id, nome=nome, tipo=TIPOS[extensao], conteudo=conteudo))
    usuaria.foto = nome
    sessao.add(usuaria)
    sessao.commit()
    sessao.refresh(usuaria)
    return montar_perfil(usuaria, sessao)


@router.delete("/eu/foto")
def remover_foto(usuaria: Usuaria = Depends(usuaria_logada), sessao: Session = Depends(pegar_sessao)) -> PerfilResposta:
    apagar_foto_antiga(usuaria, sessao)
    sessao.add(usuaria)
    sessao.commit()
    sessao.refresh(usuaria)
    return montar_perfil(usuaria, sessao)


@router_fotos.get("/uploads/fotos/{nome}")
def ver_foto(nome: str, sessao: Session = Depends(pegar_sessao)) -> Response:
    """Entrega a imagem da foto de perfil (o endereco continua o mesmo de antes)."""
    usuaria_id = nome.split("_", 1)[0]
    if usuaria_id.isdigit():
        foto = sessao.get(FotoPerfil, int(usuaria_id))
        if foto and foto.nome == nome:
            # O nome muda a cada foto nova, entao o navegador pode guardar a imagem por muito tempo
            return Response(foto.conteudo, media_type=foto.tipo, headers={"Cache-Control": "public, max-age=31536000"})
    # Fotos de antes desta versao, que ficaram na pasta (so no computador)
    arquivo = PASTA_FOTOS / Path(nome).name
    extensao = arquivo.suffix.lstrip(".")
    if arquivo.is_file() and extensao in TIPOS:
        return Response(arquivo.read_bytes(), media_type=TIPOS[extensao])
    raise HTTPException(status_code=404, detail="Foto não encontrada")
