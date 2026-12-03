"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { apagarLivro } from "@/services/api"
import { pegarSessao } from "@/services/sessao"
import styles from "./FormLivro.module.css"

export function BotaoApagarLivro({ id, titulo }: { id: number; titulo: string }) {
  const router = useRouter()
  const [apagando, setApagando] = useState(false)

  async function apagar() {
    // Pede confirmacao antes de apagar, porque nao da para desfazer
    if (!window.confirm(`Apagar "${titulo}" do catálogo?`)) return
    const sessao = pegarSessao()
    if (!sessao) return
    setApagando(true)
    try {
      await apagarLivro(id, sessao.token)
      router.refresh()
    } catch {
      window.alert("Não foi possível apagar. Verifique se o backend está ligado.")
      setApagando(false)
    }
  }

  return (
    <button type="button" className={styles.apagar} onClick={apagar} disabled={apagando}>
      {apagando ? "Apagando..." : "Apagar"}
      <span className="visually-hidden"> {titulo}</span>
    </button>
  )
}
