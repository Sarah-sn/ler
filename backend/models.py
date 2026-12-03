from datetime import datetime, timezone

from sqlmodel import Field, SQLModel


def agora() -> datetime:
    return datetime.now(timezone.utc)


# ===================== LIVROS =====================

# Campos que a administradora preenche no formulario
class LivroBase(SQLModel):
    titulo: str = Field(min_length=1, max_length=200)
    autora: str = Field(min_length=1, max_length=120)
    genero: str = Field(default="", max_length=60)
    sinopse: str = Field(default="", max_length=2000)
    # Link de uma imagem da internet (opcional). A rota confere se comeca com http(s)://
    capa_url: str = Field(default="", max_length=500)


# Tabela "livro" no banco de dados
class Livro(LivroBase, table=True):
    id: int | None = Field(default=None, primary_key=True)
    media: float = 0
    total_leitoras: int = 0


# Dados recebidos para cadastrar um livro novo (sem id e sem media)
class LivroCriar(LivroBase):
    pass


# ===================== LEITORAS E LOGIN =====================

class Usuaria(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    nome_usuario: str = Field(index=True, unique=True)
    email: str = Field(index=True, unique=True)
    senha_hash: str  # a senha NUNCA e guardada pura, so o "hash" (RNF08)
    perfil: str = "leitora"  # "leitora" ou "admin"
    criada_em: datetime = Field(default_factory=agora)
    bio: str = ""  # pequena apresentacao da leitora (ate 160 caracteres)
    foto: str = ""  # nome do arquivo da foto de perfil na pasta uploads/fotos ("" = sem foto)


# Cada login cria uma "sessao" com um codigo secreto (token)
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


# O que a API devolve sobre uma leitora (sem e-mail e sem senha)
class UsuariaPublica(SQLModel):
    id: int
    nome_usuario: str
    perfil: str


# Dados mostrados na pagina de perfil
class PerfilResposta(SQLModel):
    id: int
    nome_usuario: str
    perfil: str
    bio: str
    foto_url: str  # caminho da foto no backend (ex.: /uploads/fotos/3_ab12.jpg) ou ""
    criada_em: str
    total_posts: int


class BioDados(SQLModel):
    bio: str = Field(default="", max_length=160)


class SessaoResposta(SQLModel):
    token: str
    usuaria: UsuariaPublica


# ===================== POSTS =====================

class Post(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    usuaria_id: int = Field(foreign_key="usuaria.id", index=True)
    livro_id: int = Field(foreign_key="livro.id", index=True)
    texto: str
    nota: int  # de 1 a 5 estrelas
    spoiler: bool = False
    removido: bool = False  # apagado pela administradora (nao conta na media)
    criado_em: datetime = Field(default_factory=agora, index=True)


class PostCriar(SQLModel):
    livro_id: int
    nota: int = Field(ge=1, le=5)
    texto: str = Field(min_length=1, max_length=5000)
    spoiler: bool = False


# Post pronto para mostrar na tela (com o nome da autora e do livro)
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
    curtido_por: list[int]  # ids de quem curtiu (para pintar o coracao de quem esta logada)
    comentarios: int
    criado_em: str


# ===================== CURTIDAS E COMENTARIOS =====================

# Uma curtida por leitora em cada post (RN12): a dupla (usuaria, post) e a chave
class CurtidaPost(SQLModel, table=True):
    usuaria_id: int = Field(foreign_key="usuaria.id", primary_key=True)
    post_id: int = Field(foreign_key="post.id", primary_key=True)
    criada_em: datetime = Field(default_factory=agora)


class Comentario(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    post_id: int = Field(foreign_key="post.id", index=True)
    usuaria_id: int = Field(foreign_key="usuaria.id")
    responde_a: int | None = Field(default=None, foreign_key="comentario.id")  # comentario citado (RF18)
    texto: str
    criado_em: datetime = Field(default_factory=agora)


class CurtidaComentario(SQLModel, table=True):
    usuaria_id: int = Field(foreign_key="usuaria.id", primary_key=True)
    comentario_id: int = Field(foreign_key="comentario.id", primary_key=True)
    criada_em: datetime = Field(default_factory=agora)


class ComentarioCriar(SQLModel):
    texto: str = Field(min_length=1, max_length=1000)
    responde_a: int | None = None


# Trecho do comentario respondido, mostrado em cima da resposta (como no WhatsApp)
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


# ===================== FRASES MARCANTES =====================

# Cada livro pode ter varias frases marcantes, cadastradas pela administradora (RF06)
class Frase(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    livro_id: int = Field(foreign_key="livro.id", index=True)
    texto: str
    referencia: str = ""  # opcional: quem disse, capitulo ou pagina
    criada_em: datetime = Field(default_factory=agora)


class FraseCriar(SQLModel):
    texto: str = Field(min_length=1, max_length=600)
    referencia: str = Field(default="", max_length=120)


class FraseResposta(SQLModel):
    id: int
    livro_id: int
    texto: str
    referencia: str


# ===================== ESQUECI MINHA SENHA =====================

# Pedido de nova senha. Guardamos so o "hash" do codigo enviado por e-mail:
# mesmo quem visse o banco nao conseguiria usar o link.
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


# ===================== FOTO DE PERFIL =====================

# A foto fica DENTRO do banco (e nao numa pasta), para nao sumir quando o
# servidor gratis do Render reinicia. Uma foto por leitora, ate 2 MB.
class FotoPerfil(SQLModel, table=True):
    usuaria_id: int = Field(foreign_key="usuaria.id", primary_key=True)
    nome: str  # mesmo nome guardado em usuaria.foto (ex.: 3_ab12cd34.jpg)
    tipo: str  # image/jpeg, image/png ou image/webp
    conteudo: bytes  # os bytes da imagem
