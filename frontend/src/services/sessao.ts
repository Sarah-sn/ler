import { useSyncExternalStore } from "react"
import type { Sessao } from "./api"

const CHAVE = "ler.sessao"
const ouvintes = new Set<() => void>()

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

export function pegarSessao(): Sessao | null {
  return typeof window === "undefined" ? null : lerSessao()
}

function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte)
  window.addEventListener("storage", ouvinte)
  return () => {
    ouvintes.delete(ouvinte)
    window.removeEventListener("storage", ouvinte)
  }
}

export function useSessao(): Sessao | null {
  return useSyncExternalStore(assinar, lerSessao, () => null)
}
