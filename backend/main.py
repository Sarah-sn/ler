from dotenv import load_dotenv

load_dotenv()  # le o arquivo .env (por exemplo, o ADMIN_EMAIL)

import os  # noqa: E402

from fastapi import FastAPI  # noqa: E402
from fastapi.middleware.cors import CORSMiddleware  # noqa: E402
from fastapi.staticfiles import StaticFiles  # noqa: E402

import models  # noqa: E402, F401  registra as tabelas
from database import criar_tabelas  # noqa: E402
from routers import auth, comentarios, livros, perfis, posts  # noqa: E402
from routers.perfis import PASTA_UPLOADS  # noqa: E402

criar_tabelas()  # cria o arquivo ler.db e as tabelas que ainda nao existem

app = FastAPI(title="LER API")

# Quais sites podem chamar esta API pelo navegador (CORS).
# No computador: so o frontend em http://localhost:3000.
# Online: o endereco do site no Vercel vem da variavel FRONTEND_URL, configurada no Render
# (ex.: https://ler-xyz.vercel.app). Da para colocar mais de um, separados por virgula.
origens = ["http://localhost:3000"]
for endereco in os.getenv("FRONTEND_URL", "").split(","):
    if endereco.strip():
        origens.append(endereco.strip().rstrip("/"))

app.add_middleware(
    CORSMiddleware,
    allow_origins=origens,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)  # /auth/cadastro, /auth/entrar, /auth/eu, /auth/sair
app.include_router(livros.router)  # /livros
app.include_router(posts.router)  # /posts
app.include_router(comentarios.router)  # /posts/{id}/comentarios e /comentarios/{id}/curtir
app.include_router(perfis.router)  # /perfis/{nome}, /perfis/eu, /perfis/eu/foto

# Deixa as fotos enviadas acessiveis no navegador: http://localhost:8000/uploads/fotos/arquivo.jpg
app.mount("/uploads", StaticFiles(directory=PASTA_UPLOADS), name="uploads")


@app.get("/")
def inicio():
    return {"mensagem": "API do LER funcionando"}
