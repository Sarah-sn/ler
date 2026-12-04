from datetime import datetime, timezone

from sqlmodel import Field, SQLModel


def agora() -> datetime:
    return datetime.now(timezone.utc)


class LivroBase(SQLModel):
    titulo: str = Field(min_length=1, max_length=200)
    autora: str = Field(min_length=1, max_length=120)
    genero: str = Field(default="", max_length=60)
    sinopse: str = Field(default="", max_length=2000)
    capa_url: str = Field(default="", max_length=500)


class Livro(LivroBase, table=True):
    id: int | None = Field(default=None, primary_key=True)
    media: float = 0
    total_leitoras: int = 0
    no_catalogo: bool = True
    sugerido_por: int | None = Field(default=None, foreign_key="usuaria.id")


class LivroCriar(LivroBase):
    pass


class Usuaria(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    nome_usuario: str = Field(index=True, unique=True)
    email: str = Field(index=True, unique=True)
    senha_hash: str
    perfil: str = "leitora"
    criada_em: datetime = Field(default_factory=agora)
    bio: str = ""
    foto: str = ""


class Sessao(SQLModel, table=True):
    token: str = Field(primary_key=True)
    usuaria_id: int = Field(foreign_key="usuaria.id")
    criada_em: datetime = Field(default_factory=agora)


class CadastroDados(SQLModel):
    nome_usuario: str
    email: str
    senha: str


class EntrarDados(SQLModel):
    email: str
    senha: str


class UsuariaPublica(SQLModel):
    id: int
    nome_usuario: str
    perfil: str


class PerfilResposta(SQLModel):
    id: int
    nome_usuario: str
    perfil: str
    bio: str
    foto_url: str
    criada_em: str
    total_posts: int


class BioDados(SQLModel):
    bio: str = Field(default="", max_length=160)


class SessaoResposta(SQLModel):
    token: str
    usuaria: UsuariaPublica


class Post(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    usuaria_id: int = Field(foreign_key="usuaria.id", index=True)
    livro_id: int = Field(foreign_key="livro.id", index=True)
    texto: str
    nota: int
    spoiler: bool = False
    removido: bool = False
    criado_em: datetime = Field(default_factory=agora, index=True)


class PostCriar(SQLModel):
    livro_id: int | None = None
    titulo_novo: str = Field(default="", max_length=200)
    autora_nova: str = Field(default="", max_length=120)
    nota: int = Field(ge=1, le=5)
    texto: str = Field(min_length=1, max_length=5000)
    spoiler: bool = False


class PostResposta(SQLModel):
    id: int
    autora: str
    autora_foto: str = ""
    livro: str
    livro_id: int
    nota: int
    texto: str
    spoiler: bool
    curtidas: int
    curtido_por: list[int]
    comentarios: int
    criado_em: str


class CurtidaPost(SQLModel, table=True):
    usuaria_id: int = Field(foreign_key="usuaria.id", primary_key=True)
    post_id: int = Field(foreign_key="post.id", primary_key=True)
    criada_em: datetime = Field(default_factory=agora)


class Comentario(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    post_id: int = Field(foreign_key="post.id", index=True)
    usuaria_id: int = Field(foreign_key="usuaria.id")
    responde_a: int | None = Field(default=None, foreign_key="comentario.id")
    texto: str
    criado_em: datetime = Field(default_factory=agora)


class CurtidaComentario(SQLModel, table=True):
    usuaria_id: int = Field(foreign_key="usuaria.id", primary_key=True)
    comentario_id: int = Field(foreign_key="comentario.id", primary_key=True)
    criada_em: datetime = Field(default_factory=agora)


class ComentarioCriar(SQLModel):
    texto: str = Field(min_length=1, max_length=1000)
    responde_a: int | None = None


class Citacao(SQLModel):
    id: int
    autora: str
    texto: str


class ComentarioResposta(SQLModel):
    id: int
    autora: str
    texto: str
    citacao: Citacao | None
    curtidas: int
    curtido_por: list[int]
    criado_em: str


class CurtidaResposta(SQLModel):
    curtido: bool
    curtidas: int


class Frase(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    livro_id: int = Field(foreign_key="livro.id", index=True)
    texto: str
    referencia: str = ""
    criada_em: datetime = Field(default_factory=agora)


class FraseCriar(SQLModel):
    texto: str = Field(min_length=1, max_length=600)
    referencia: str = Field(default="", max_length=120)


class FraseResposta(SQLModel):
    id: int
    livro_id: int
    texto: str
    referencia: str


class RedefinicaoSenha(SQLModel, table=True):
    codigo_hash: str = Field(primary_key=True)
    usuaria_id: int = Field(foreign_key="usuaria.id", index=True)
    criado_em: datetime = Field(default_factory=agora)
    expira_em: datetime
    usado: bool = False


class EsqueciDados(SQLModel):
    email: str = Field(max_length=200)


class RedefinirDados(SQLModel):
    codigo: str = Field(min_length=10, max_length=200)
    senha: str = Field(max_length=200)


class FotoPerfil(SQLModel, table=True):
    usuaria_id: int = Field(foreign_key="usuaria.id", primary_key=True)
    nome: str
    tipo: str
    conteudo: bytes


class ContaResposta(SQLModel):
    id: int
    nome_usuario: str
    perfil: str
    criada_em: str
    total_posts: int
    foto_url: str


class PedidoResposta(SQLModel):
    id: int
    titulo: str
    autora: str
    sugerido_por: str
    total_posts: int


class JuntarDados(SQLModel):
    destino_id: int
