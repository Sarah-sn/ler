/**
 * Endereco do backend.
 * - No computador: http://localhost:8000 (padrao).
 * - Online: vem da variavel NEXT_PUBLIC_API_URL, configurada no Vercel
 *   (ex.: https://ler-api.onrender.com). A barra do final, se houver, e removida.
 */
const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/+$/, "")

// ===================== Tipos =====================

export type Livro = {
  id: number
  titulo: string
  autora: string
  genero: string
  sinopse: string
  capa_url: string // link de uma imagem da internet ("" = sem capa)
  media: number
  total_leitoras: number
}

// Dados do formulario de cadastro de livro (o banco cria o id e a media)
export type NovoLivro = {
  titulo: string
  autora: string
  genero: string
  sinopse: string
  capa_url: string
}

export type Frase = {
  id: number
  livro_id: number
  texto: string
  referencia: string // quem disse, capitulo ou pagina ("" = sem referencia)
}

export type NovaFrase = {
  texto: string
  referencia: string
}

export type Post = {
  id: number
  autora: string
  autora_foto: string // caminho da foto de perfil ("" = sem foto)
  livro: string
  livro_id: number
  nota: number
  texto: string
  spoiler: boolean
  curtidas: number
  curtido_por: number[] // ids de quem curtiu
  comentarios: number
  criado_em: string // data e hora no formato ISO
}

export type Comentario = {
  id: number
  autora: string
  texto: string
  citacao: { id: number; autora: string; texto: string } | null // comentario respondido
  curtidas: number
  curtido_por: number[]
  criado_em: string
}

export type Curtida = {
  curtido: boolean
  curtidas: number
}

export type NovoPost = {
  livro_id: number
  nota: number
  texto: string
  spoiler: boolean
}

export type Usuaria = {
  id: number
  nome_usuario: string
  perfil: "leitora" | "admin"
}

export type Perfil = {
  id: number
  nome_usuario: string
  perfil: "leitora" | "admin"
  bio: string
  foto_url: string
  criada_em: string
  total_posts: number
}

export type Sessao = {
  token: string
  usuaria: Usuaria
}

/** Erro da API com o codigo HTTP (ex.: 401) e o campo do formulario, quando houver. */
export class ErroApi extends Error {
  constructor(
    public status: number,
    mensagem: string,
    public campo?: string,
  ) {
    super(mensagem)
  }
}

// ===================== Funcoes auxiliares =====================

function cabecalhos(token?: string): HeadersInit {
  const h: Record<string, string> = { "Content-Type": "application/json" }
  if (token) h.Authorization = `Bearer ${token}`
  return h
}

/** Faz a requisicao e transforma respostas de erro em ErroApi. */
async function pedir<T>(caminho: string, opcoes: RequestInit = {}): Promise<T> {
  const resposta = await fetch(`${API_URL}${caminho}`, opcoes)
  if (!resposta.ok) {
    const corpo = await resposta.json().catch(() => null)
    const detalhe = corpo?.detail
    if (detalhe && typeof detalhe === "object" && "mensagem" in detalhe) {
      throw new ErroApi(resposta.status, detalhe.mensagem, detalhe.campo)
    }
    throw new ErroApi(resposta.status, typeof detalhe === "string" ? detalhe : "Algo deu errado")
  }
  if (resposta.status === 204) return undefined as T
  return resposta.json()
}

// ===================== Livros =====================

export function buscarLivros(): Promise<Livro[]> {
  return pedir("/livros")
}

/** Devolve o livro, ou null se ele nao existir. */
export async function buscarLivro(id: string): Promise<Livro | null> {
  try {
    return await pedir<Livro>(`/livros/${id}`)
  } catch (erro) {
    if (erro instanceof ErroApi && erro.status === 404) return null
    throw erro
  }
}

export function criarLivro(dados: NovoLivro, token: string): Promise<Livro> {
  return pedir("/livros", { method: "POST", headers: cabecalhos(token), body: JSON.stringify(dados) })
}

/** Troca os dados de um livro que ja esta no catalogo (so administradora). */
export function editarLivro(id: number, dados: NovoLivro, token: string): Promise<Livro> {
  return pedir(`/livros/${id}`, { method: "PUT", headers: cabecalhos(token), body: JSON.stringify(dados) })
}

export function apagarLivro(id: number, token: string): Promise<void> {
  return pedir(`/livros/${id}`, { method: "DELETE", headers: cabecalhos(token) })
}

// ===================== Frases marcantes =====================

export function buscarFrases(livroId: number): Promise<Frase[]> {
  return pedir(`/livros/${livroId}/frases`)
}

export function criarFrase(livroId: number, dados: NovaFrase, token: string): Promise<Frase> {
  return pedir(`/livros/${livroId}/frases`, { method: "POST", headers: cabecalhos(token), body: JSON.stringify(dados) })
}

export function editarFrase(livroId: number, fraseId: number, dados: NovaFrase, token: string): Promise<Frase> {
  return pedir(`/livros/${livroId}/frases/${fraseId}`, {
    method: "PUT",
    headers: cabecalhos(token),
    body: JSON.stringify(dados),
  })
}

export function apagarFrase(livroId: number, fraseId: number, token: string): Promise<void> {
  return pedir(`/livros/${livroId}/frases/${fraseId}`, { method: "DELETE", headers: cabecalhos(token) })
}

// ===================== Posts =====================

/** Lista posts. Filtros opcionais: de um livro (livroId) ou de uma leitora (usuario). */
export function buscarPosts(livroId?: number, usuario?: string): Promise<Post[]> {
  const filtros = new URLSearchParams()
  if (livroId) filtros.set("livro_id", String(livroId))
  if (usuario) filtros.set("usuario", usuario)
  const busca = filtros.toString()
  return pedir(busca ? `/posts?${busca}` : "/posts")
}

/** Devolve o post, ou null se ele nao existir. */
export async function buscarPost(id: string): Promise<Post | null> {
  try {
    return await pedir<Post>(`/posts/${id}`)
  } catch (erro) {
    if (erro instanceof ErroApi && erro.status === 404) return null
    throw erro
  }
}

export function criarPost(dados: NovoPost, token: string): Promise<Post> {
  return pedir("/posts", { method: "POST", headers: cabecalhos(token), body: JSON.stringify(dados) })
}

/** Curte o post, ou desfaz a curtida se ja estava curtido. */
export function curtirPost(id: number, token: string): Promise<Curtida> {
  return pedir(`/posts/${id}/curtir`, { method: "POST", headers: cabecalhos(token) })
}

// ===================== Comentarios =====================

export function buscarComentarios(postId: number): Promise<Comentario[]> {
  return pedir(`/posts/${postId}/comentarios`)
}

export function comentar(
  postId: number,
  dados: { texto: string; responde_a: number | null },
  token: string,
): Promise<Comentario> {
  return pedir(`/posts/${postId}/comentarios`, {
    method: "POST",
    headers: cabecalhos(token),
    body: JSON.stringify(dados),
  })
}

export function curtirComentario(id: number, token: string): Promise<Curtida> {
  return pedir(`/comentarios/${id}/curtir`, { method: "POST", headers: cabecalhos(token) })
}

// ===================== Login =====================

export function cadastrar(dados: { nome_usuario: string; email: string; senha: string }): Promise<Sessao> {
  return pedir("/auth/cadastro", { method: "POST", headers: cabecalhos(), body: JSON.stringify(dados) })
}

export function entrar(dados: { email: string; senha: string }): Promise<Sessao> {
  return pedir("/auth/entrar", { method: "POST", headers: cabecalhos(), body: JSON.stringify(dados) })
}

export function sair(token: string): Promise<void> {
  return pedir("/auth/sair", { method: "POST", headers: cabecalhos(token) })
}

// ===================== Perfil =====================

/** Transforma o caminho guardado no backend (/uploads/...) num link completo. */
export function urlArquivo(caminho: string): string {
  return caminho ? `${API_URL}${caminho}` : ""
}

/** Devolve o perfil, ou null se a leitora nao existir. */
export async function buscarPerfil(nomeUsuario: string): Promise<Perfil | null> {
  try {
    return await pedir<Perfil>(`/perfis/${encodeURIComponent(nomeUsuario)}`)
  } catch (erro) {
    if (erro instanceof ErroApi && erro.status === 404) return null
    throw erro
  }
}

export function salvarBio(bio: string, token: string): Promise<Perfil> {
  return pedir("/perfis/eu", { method: "PUT", headers: cabecalhos(token), body: JSON.stringify({ bio }) })
}

/** Envia a foto do computador/celular. Usa FormData (formato de envio de arquivos), e nao JSON. */
export function enviarFoto(arquivo: File, token: string): Promise<Perfil> {
  const dados = new FormData()
  dados.append("arquivo", arquivo)
  return pedir("/perfis/eu/foto", { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: dados })
}

export function removerFoto(token: string): Promise<Perfil> {
  return pedir("/perfis/eu/foto", { method: "DELETE", headers: cabecalhos(token) })
}

// ===================== Esqueci minha senha =====================

/** Pede o e-mail com o link de nova senha. A resposta e sempre a mesma mensagem. */
export function esqueciSenha(email: string): Promise<{ mensagem: string }> {
  return pedir("/auth/esqueci-senha", { method: "POST", headers: cabecalhos(), body: JSON.stringify({ email }) })
}

/** Cria a nova senha usando o codigo que veio no link do e-mail. */
export function redefinirSenha(codigo: string, senha: string): Promise<void> {
  return pedir("/auth/redefinir-senha", {
    method: "POST",
    headers: cabecalhos(),
    body: JSON.stringify({ codigo, senha }),
  })
}
