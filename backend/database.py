import os
from collections.abc import Generator

from sqlalchemy import inspect, text
from sqlmodel import Session, SQLModel, create_engine


def endereco_do_banco() -> str:
    url = os.getenv("DATABASE_URL", "").strip()
    if not url:
        return "sqlite:///ler.db"
    for prefixo in ("postgres://", "postgresql://"):
        if url.startswith(prefixo):
            return "postgresql+psycopg://" + url[len(prefixo):]
    return url


URL_BANCO = endereco_do_banco()
USANDO_SQLITE = URL_BANCO.startswith("sqlite")

if USANDO_SQLITE:
    engine = create_engine(URL_BANCO, connect_args={"check_same_thread": False})
else:
    engine = create_engine(
        URL_BANCO, pool_pre_ping=True, pool_recycle=300, connect_args={"options": "-c timezone=utc"}
    )


def migrar():
    colunas = [c["name"] for c in inspect(engine).get_columns("livro")]
    if "capa_url" not in colunas:
        with engine.begin() as conexao:
            conexao.execute(text("ALTER TABLE livro ADD COLUMN capa_url VARCHAR NOT NULL DEFAULT ''"))

    colunas = [c["name"] for c in inspect(engine).get_columns("usuaria")]
    with engine.begin() as conexao:
        if "bio" not in colunas:
            conexao.execute(text("ALTER TABLE usuaria ADD COLUMN bio VARCHAR NOT NULL DEFAULT ''"))
        if "foto" not in colunas:
            conexao.execute(text("ALTER TABLE usuaria ADD COLUMN foto VARCHAR NOT NULL DEFAULT ''"))

    colunas = [c["name"] for c in inspect(engine).get_columns("livro")]
    with engine.begin() as conexao:
        if "no_catalogo" not in colunas:
            conexao.execute(text("ALTER TABLE livro ADD COLUMN no_catalogo BOOLEAN NOT NULL DEFAULT TRUE"))
        if "sugerido_por" not in colunas:
            conexao.execute(text("ALTER TABLE livro ADD COLUMN sugerido_por INTEGER REFERENCES usuaria(id)"))


def criar_tabelas():
    SQLModel.metadata.create_all(engine)
    migrar()
    print(f"[BANCO] usando {'SQLite (ler.db)' if USANDO_SQLITE else 'PostgreSQL (DATABASE_URL)'}")


def pegar_sessao() -> Generator[Session, None, None]:
    with Session(engine) as sessao:
        yield sessao
