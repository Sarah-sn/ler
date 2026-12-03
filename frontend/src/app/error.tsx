"use client" // Telas de erro precisam rodar no navegador

import { useEffect } from "react"
import styles from "./error.module.css"

export default function Erro({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    // Mostra o erro tecnico no console (F12), para quem esta desenvolvendo
    console.error(error)
  }, [error])

  return (
    <main className={styles.erro}>
      <p className={styles.icone} aria-hidden="true">
        📕
      </p>
      <h1 className={styles.titulo}>Ops! Esta página não carregou</h1>
      <p>Não conseguimos buscar as informações agora. Tente novamente em alguns instantes.</p>
      <button type="button" className={styles.botao} onClick={() => retry()}>
        Tentar novamente
      </button>
    </main>
  )
}
