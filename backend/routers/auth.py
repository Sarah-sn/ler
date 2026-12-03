import os
import re
import secrets

import bcrypt
from fastapi import APIRouter, Depends, Header, HTTPException
from sqlmodel import Session, select

from database import pegar_sessao
from models import CadastroDados, EntrarDados, Sessao, SessaoResposta, Usuaria, UsuariaPublica

router = APIRouter(prefix="/auth", tags=["login"])

NOME_VALIDO = re.compile(r"^[a-z0-9_.]{3,20}$")
EMAIL_VALIDO = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]{2,}$")


# ---------- Senhas (RNF08: guardadas criptografadas com bcrypt) ----------
def criptografar(senha: str) -> str:
    return bcrypt.hashpw(senha.encode()[:72], bcrypt.gensalt()).decode()


def senha_confere(senha: str, senha_hash: str) -> bool:
    return bcrypt.checkpw(senha.encode()[:72], senha_hash.encode())


def criar_sessao(usuaria: Usuaria, sessao: Session) -> SessaoResposta:
    token = secrets.token_urlsafe(32)  # codigo aleatorio e impossivel de adivinhar
    sessao.add(Sessao(token=token, usuaria_id=usuaria.id))
    sessao.commit()
    return SessaoResposta(token=token, usuaria=UsuariaPublica.model_validate(usuaria, from_attributes=True))


def erro_campo(status: int, campo: str, mensagem: str) -> HTTPException:
    return HTTPException(status_code=status, detail={"campo": campo, "mensagem": mensagem})


# ---------- Quem esta logada? (usado pelas outras rotas) ----------
def usuaria_logada(
    authorization: str | None = Header(default=None), sessao: Session = Depends(pegar_sessao)
) -> Usuaria:
    """Le o cabecalho 'Authorization: Bearer <token>' e devolve a leitora logada."""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Entre na sua conta para continuar")
    registro = sessao.get(Sessao, authorization.removeprefix("Bearer "))
    usuaria = sessao.get(Usuaria, registro.usuaria_id) if registro else None
    if not usuaria:
        raise HTTPException(status_code=401, detail="Sessão expirada. Entre novamente")
    return usuaria


def usuaria_opcional(
    authorization: str | None = Header(default=None), sessao: Session = Depends(pegar_sessao)
) -> Usuaria | None:
    """Igual a usuaria_logada, mas devolve None em vez de dar erro (para paginas publicas)."""
    try:
        return usuaria_logada(authorization, sessao)
    except HTTPException:
        return None


def somente_admin(usuaria: Usuaria = Depends(usuaria_logada)) -> Usuaria:
    if usuaria.perfil != "admin":
        raise HTTPException(status_code=403, detail="Apenas a administradora pode fazer isso")
    return usuaria


# ---------- Rotas ----------
@router.post("/cadastro", status_code=201)
def cadastrar(dados: CadastroDados, sessao: Session = Depends(pegar_sessao)) -> SessaoResposta:
    nome = dados.nome_usuario.strip().lower()
    email = dados.email.strip().lower()

    if not NOME_VALIDO.match(nome):
        raise erro_campo(422, "nome_usuario", "Use de 3 a 20 caracteres: letras minúsculas, números, _ ou .")
    if not EMAIL_VALIDO.match(email):
        raise erro_campo(422, "email", "Informe um e-mail válido.")
    if len(dados.senha) < 8 or not re.search(r"[A-Za-z]", dados.senha) or not re.search(r"\d", dados.senha):
        raise erro_campo(422, "senha", "A senha precisa ter ao menos 8 caracteres, com letras e números.")
    if sessao.exec(select(Usuaria).where(Usuaria.nome_usuario == nome)).first():
        raise erro_campo(409, "nome_usuario", "Este nome de usuário já está em uso.")
    if sessao.exec(select(Usuaria).where(Usuaria.email == email)).first():
        raise erro_campo(409, "email", "Já existe uma conta com este e-mail.")

    # Quem se cadastrar com o e-mail definido no .env vira administradora
    email_admin = os.getenv("ADMIN_EMAIL", "").strip().lower()
    perfil = "admin" if email_admin and email == email_admin else "leitora"

    usuaria = Usuaria(nome_usuario=nome, email=email, senha_hash=criptografar(dados.senha), perfil=perfil)
    sessao.add(usuaria)
    sessao.commit()
    sessao.refresh(usuaria)
    return criar_sessao(usuaria, sessao)  # ja entra na conta depois do cadastro


@router.post("/entrar")
def entrar(dados: EntrarDados, sessao: Session = Depends(pegar_sessao)) -> SessaoResposta:
    usuaria = sessao.exec(select(Usuaria).where(Usuaria.email == dados.email.strip().lower())).first()
    if not usuaria or not senha_confere(dados.senha, usuaria.senha_hash):
        # Mesma mensagem nos dois casos, para nao revelar quais e-mails tem conta
        raise HTTPException(status_code=401, detail="E-mail ou senha incorretos.")
    return criar_sessao(usuaria, sessao)


@router.get("/eu")
def quem_sou_eu(usuaria: Usuaria = Depends(usuaria_logada)) -> UsuariaPublica:
    return UsuariaPublica.model_validate(usuaria, from_attributes=True)


@router.post("/sair", status_code=204)
def sair(
    authorization: str | None = Header(default=None), sessao: Session = Depends(pegar_sessao)
) -> None:
    if authorization and authorization.startswith("Bearer "):
        registro = sessao.get(Sessao, authorization.removeprefix("Bearer "))
        if registro:
            sessao.delete(registro)
            sessao.commit()
