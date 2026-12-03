import { useSyncExternalStore } from "react"
import type { Sessao } from "./api"

/**
 * Guarda quem esta logada no navegador (localStorage).
 * Observacao: num site publicado de verdade, o mais seguro e guardar o token
 * num cookie "httpOnly" criado pelo servidor. Para este projeto, o localStorage
 * deixa o codigo mais simples de entender.
 */
const CHAVE = "ler.sessao"
const ouvintes = new Set<() => void>()

// Guardamos a ultima leitura para devolver sempre o MESMO objeto enquanto nada mudar
let textoEmCache: string | null = null
let sessaoEmCache: Sessao | null = null

function lerSessao(): Sessao | null {
  let texto: string | null = null
  try {
    texto = window.localStorage.getItem(CHAVE)
  } catch {
    texto = null
  }
  if (texto !== textoEmCache) {
    textoEmCache = texto
    try {
      sessaoEmCache = texto ? (JSON.parse(texto) as Sessao) : null
    } catch {
      sessaoEmCache = null
    }
  }
  return sessaoEmCache
}

function avisarMudanca() {
  ouvintes.forEach((ouvinte) => ouvinte())
}

export function salvarSessao(sessao: Sessao) {
  window.localStorage.setItem(CHAVE, JSON.stringify(sessao))
  avisarMudanca()
}

export function limparSessao() {
  window.localStorage.removeItem(CHAVE)
  avisarMudanca()
}

/** Para usar fora de componentes (ex.: dentro de uma funcao de clique). */
export function pegarSessao(): Sessao | null {
  return typeof window === "undefined" ? null : lerSessao()
}

function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte)
  window.addEventListener("storage", ouvinte) // login/logout em outra aba
  return () => {
    ouvintes.delete(ouvinte)
    window.removeEventListener("storage", ouvinte)
  }
}

/** Hook: devolve a sessao atual e atualiza o componente quando ela muda. */
export function useSessao(): Sessao | null {
  return useSyncExternalStore(assinar, lerSessao, () => null)
}
