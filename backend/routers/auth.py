import hashlib
import os
import re
import secrets
from datetime import datetime, timedelta, timezone
from html import escape

import bcrypt
from fastapi import APIRouter, BackgroundTasks, Depends, Header, HTTPException
from sqlmodel import Session, select

from database import pegar_sessao
from email_envio import enviar_email
from models import (
    CadastroDados,
    EntrarDados,
    EsqueciDados,
    RedefinicaoSenha,
    RedefinirDados,
    Sessao,
    SessaoResposta,
    Usuaria,
    UsuariaPublica,
)

router = APIRouter(prefix="/auth", tags=["login"])

NOME_VALIDO = re.compile(r"^[a-z0-9_.]{3,20}$")
EMAIL_VALIDO = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]{2,}$")


def criptografar(senha: str) -> str:
    return bcrypt.hashpw(senha.encode()[:72], bcrypt.gensalt()).decode()


def senha_confere(senha: str, senha_hash: str) -> bool:
    return bcrypt.checkpw(senha.encode()[:72], senha_hash.encode())


def criar_sessao(usuaria: Usuaria, sessao: Session) -> SessaoResposta:
    token = secrets.token_urlsafe(32)
    sessao.add(Sessao(token=token, usuaria_id=usuaria.id))
    sessao.commit()
    return SessaoResposta(token=token, usuaria=UsuariaPublica.model_validate(usuaria, from_attributes=True))


def erro_campo(status: int, campo: str, mensagem: str) -> HTTPException:
    return HTTPException(status_code=status, detail={"campo": campo, "mensagem": mensagem})


def usuaria_logada(
    authorization: str | None = Header(default=None), sessao: Session = Depends(pegar_sessao)
) -> Usuaria:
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
    try:
        return usuaria_logada(authorization, sessao)
    except HTTPException:
        return None


def somente_admin(usuaria: Usuaria = Depends(usuaria_logada)) -> Usuaria:
    if usuaria.perfil != "admin":
        raise HTTPException(status_code=403, detail="Apenas a administração do site pode fazer isso")
    return usuaria


def senha_valida(senha: str) -> bool:
    return len(senha) >= 8 and bool(re.search(r"[A-Za-z]", senha)) and bool(re.search(r"\d", senha))


@router.post("/cadastro", status_code=201)
def cadastrar(dados: CadastroDados, sessao: Session = Depends(pegar_sessao)) -> SessaoResposta:
    nome = dados.nome_usuario.strip().lower()
    email = dados.email.strip().lower()

    if not NOME_VALIDO.match(nome):
        raise erro_campo(422, "nome_usuario", "Use de 3 a 20 caracteres: letras minúsculas, números, _ ou .")
    if not EMAIL_VALIDO.match(email):
        raise erro_campo(422, "email", "Informe um e-mail válido.")
    if not senha_valida(dados.senha):
        raise erro_campo(422, "senha", "A senha precisa ter ao menos 8 caracteres, com letras e números.")
    if sessao.exec(select(Usuaria).where(Usuaria.nome_usuario == nome)).first():
        raise erro_campo(409, "nome_usuario", "Este nome de usuário já está em uso.")
    if sessao.exec(select(Usuaria).where(Usuaria.email == email)).first():
        raise erro_campo(409, "email", "Já existe uma conta com este e-mail.")

    email_admin = os.getenv("ADMIN_EMAIL", "").strip().lower()
    perfil = "admin" if email_admin and email == email_admin else "leitora"

    usuaria = Usuaria(nome_usuario=nome, email=email, senha_hash=criptografar(dados.senha), perfil=perfil)
    sessao.add(usuaria)
    sessao.commit()
    sessao.refresh(usuaria)
    return criar_sessao(usuaria, sessao)


@router.post("/entrar")
def entrar(dados: EntrarDados, sessao: Session = Depends(pegar_sessao)) -> SessaoResposta:
    usuaria = sessao.exec(select(Usuaria).where(Usuaria.email == dados.email.strip().lower())).first()
    if not usuaria or not senha_confere(dados.senha, usuaria.senha_hash):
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


VALIDADE_LINK = timedelta(minutes=30)
MENSAGEM_ESQUECI = "Se existir uma conta com este e-mail, enviamos um link para criar uma nova senha."


def resumo(codigo: str) -> str:
    return hashlib.sha256(codigo.encode()).hexdigest()


def endereco_do_site() -> str:
    primeiro = os.getenv("FRONTEND_URL", "").split(",")[0].strip().rstrip("/")
    return primeiro or "http://localhost:3000"


def agora_utc() -> datetime:
    return datetime.now(timezone.utc)


def em_utc(data: datetime) -> datetime:
    return data if data.tzinfo else data.replace(tzinfo=timezone.utc)


@router.post("/esqueci-senha")
def esqueci_senha(
    dados: EsqueciDados, tarefas: BackgroundTasks, sessao: Session = Depends(pegar_sessao)
) -> dict:
    usuaria = sessao.exec(select(Usuaria).where(Usuaria.email == dados.email.strip().lower())).first()
    if not usuaria:
        return {"mensagem": MENSAGEM_ESQUECI}

    pedidos = sessao.exec(select(RedefinicaoSenha).where(RedefinicaoSenha.usuaria_id == usuaria.id)).all()
    if any(em_utc(p.criado_em) > agora_utc() - timedelta(minutes=1) for p in pedidos):
        return {"mensagem": MENSAGEM_ESQUECI}
    for antigo in pedidos:
        sessao.delete(antigo)

    codigo = secrets.token_urlsafe(32)
    sessao.add(
        RedefinicaoSenha(codigo_hash=resumo(codigo), usuaria_id=usuaria.id, expira_em=agora_utc() + VALIDADE_LINK)
    )
    sessao.commit()

    link = f"{endereco_do_site()}/redefinir-senha?codigo={codigo}"
    nome = escape(usuaria.nome_usuario)
    html = f"""
    <div style="font-family: Georgia, serif; max-width: 480px; margin: auto; padding: 24px;
                background: #fbeaf2; border: 1px solid #c8a2c8; border-radius: 16px; color: #2e1f33;">
      <h1 style="color: #a3306a; margin-top: 0;">LER · Livros, Estrelas e Reinos</h1>
      <p>Olá, <b>{nome}</b>!</p>
      <p>Recebemos um pedido para criar uma nova senha para a sua conta.</p>
      <p style="text-align: center; margin: 28px 0;">
        <a href="{link}" style="background: #c8a2c8; color: #2e1f33; padding: 12px 24px; border-radius: 999px;
                  text-decoration: none; font-weight: bold;">Criar nova senha</a>
      </p>
      <p style="font-size: 14px;">O link vale por 30 minutos e só pode ser usado uma vez.</p>
      <p style="font-size: 14px;">Se não foi você, ignore este e-mail: sua senha continua a mesma.</p>
    </div>"""
    tarefas.add_task(enviar_email, usuaria.email, usuaria.nome_usuario, "Crie uma nova senha no LER", html)
    return {"mensagem": MENSAGEM_ESQUECI}


@router.post("/redefinir-senha", status_code=204)
def redefinir_senha(dados: RedefinirDados, sessao: Session = Depends(pegar_sessao)) -> None:
    pedido = sessao.get(RedefinicaoSenha, resumo(dados.codigo.strip()))
    if not pedido or pedido.usado or em_utc(pedido.expira_em) < agora_utc():
        raise erro_campo(400, "codigo", "Este link é inválido ou já expirou. Peça um novo em \"Esqueci minha senha\".")
    if not senha_valida(dados.senha):
        raise erro_campo(422, "senha", "A senha precisa ter ao menos 8 caracteres, com letras e números.")

    usuaria = sessao.get(Usuaria, pedido.usuaria_id)
    usuaria.senha_hash = criptografar(dados.senha)
    pedido.usado = True
    for antiga in sessao.exec(select(Sessao).where(Sessao.usuaria_id == usuaria.id)).all():
        sessao.delete(antiga)
    sessao.add(usuaria)
    sessao.add(pedido)
    sessao.commit()
