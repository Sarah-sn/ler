from collections.abc import Generator

from sqlalchemy import inspect, text
from sqlmodel import Session, SQLModel, create_engine

URL_BANCO = "sqlite:///ler.db"

# check_same_thread=False: permite que o FastAPI use o SQLite em varias requisicoes
engine = create_engine(URL_BANCO, connect_args={"check_same_thread": False})


def migrar():
    """Acrescenta colunas novas em tabelas que ja existiam, sem apagar os dados.
    (O create_all cria tabelas novas, mas nao mexe nas que ja existem.)"""
    colunas = [c["name"] for c in inspect(engine).get_columns("livro")]
    if "capa_url" not in colunas:
        with engine.begin() as conexao:
            conexao.execute(text("ALTER TABLE livro ADD COLUMN capa_url VARCHAR NOT NULL DEFAULT ''"))

    # Versao do perfil: bio e foto
    colunas = [c["name"] for c in inspect(engine).get_columns("usuaria")]
    with engine.begin() as conexao:
        if "bio" not in colunas:
            conexao.execute(text("ALTER TABLE usuaria ADD COLUMN bio VARCHAR NOT NULL DEFAULT ''"))
        if "foto" not in colunas:
            conexao.execute(text("ALTER TABLE usuaria ADD COLUMN foto VARCHAR NOT NULL DEFAULT ''"))


def criar_tabelas():
    SQLModel.metadata.create_all(engine)
    migrar()


def pegar_sessao() -> Generator[Session, None, None]:
    """Abre uma conexao com o banco para cada requisicao e fecha no final."""
    with Session(engine) as sessao:
        yield sessao
