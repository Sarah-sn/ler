from dotenv import load_dotenv

load_dotenv()

import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

import models
from database import criar_tabelas
from routers import admin, auth, comentarios, livros, perfis, posts

criar_tabelas()

app = FastAPI(title="LER API")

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

app.include_router(auth.router)
app.include_router(livros.router)
app.include_router(posts.router)
app.include_router(comentarios.router)
app.include_router(perfis.router)
app.include_router(perfis.router_fotos)
app.include_router(admin.router)


@app.get("/")
def inicio():
    return {"mensagem": "API do LER funcionando"}
