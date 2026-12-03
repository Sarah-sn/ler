import os
from collections.abc import Generator

from sqlalchemy import inspect, text
from sqlmodel import Session, SQLModel, create_engine


def endereco_do_banco() -> str:
    """Qual banco usar.
    - Online: PostgreSQL, pelo endereco da variavel DATABASE_URL (ex.: banco gratis do Neon).
      O disco do Render gratis e apagado quando o servidor dorme, entao o banco precisa ficar fora dele.
    - No computador (sem DATABASE_URL): o arquivo SQLite ler.db, como antes.
    """
    url = os.getenv("DATABASE_URL", "").strip()
    if not url:
        return "sqlite:///ler.db"
    # Diz ao SQLAlchemy para usar o driver psycopg (versao 3)
    for prefixo in ("postgres://", "postgresql://"):
        if url.startswith(prefixo):
            return "postgresql+psycopg://" + url[len(prefixo):]
    return url


URL_BANCO = endereco_do_banco()
USANDO_SQLITE = URL_BANCO.startswith("sqlite")

if USANDO_SQLITE:
    # check_same_thread=False: permite que o FastAPI use o SQLite em varias requisicoes
    engine = create_engine(URL_BANCO, connect_args={"check_same_thread": False})
else:
    # pool_pre_ping: testa a conexao antes de usar (o Neon "dorme" e derruba conexoes paradas)
    # timezone=utc: as datas saem sempre em UTC, como no SQLite
    engine = create_engine(
        URL_BANCO, pool_pre_ping=True, pool_recycle=300, connect_args={"options": "-c timezone=utc"}
    )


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
    print(f"[BANCO] usando {'SQLite (ler.db)' if USANDO_SQLITE else 'PostgreSQL (DATABASE_URL)'}")


def pegar_sessao() -> Generator[Session, None, None]:
    """Abre uma conexao com o banco para cada requisicao e fecha no final."""
    with Session(engine) as sessao:
        yield sessao
