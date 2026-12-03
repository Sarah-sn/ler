"use client"

/* eslint-disable @next/next/no-img-element -- capas vem de sites variados; o <img> comum aceita qualquer link */
import { useState } from "react"
import styles from "./CapaLivro.module.css"

/**
 * Mostra a capa do livro a partir de um link da internet.
 * Se nao houver link, ou se a imagem nao carregar, mostra a capa ilustrativa
 * em degrade (rosa e lilas) com o titulo.
 */
export function CapaLivro({ titulo, capaUrl, className }: { titulo: string; capaUrl: string; className?: string }) {
  const [falhou, setFalhou] = useState(false)
  const classes = [styles.capa, className].filter(Boolean).join(" ")

  if (capaUrl && !falhou) {
    return (
      <img
        src={capaUrl}
        alt={`Capa do livro ${titulo}`}
        className={`${classes} ${styles.imagem}`}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFalhou(true)}
      />
    )
  }

  return (
    <div className={`${classes} ${styles.ilustrativa}`} role="img" aria-label={`Capa do livro ${titulo}`}>
      <span aria-hidden="true">{titulo}</span>
    </div>
  )
}
