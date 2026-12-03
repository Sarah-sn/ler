"use client"

import { useState } from "react"
import { useSessao } from "@/services/sessao"
import { FormPost } from "./FormPost"
import styles from "./NovoPostPerfil.module.css"

/** Botao "Escrever novo post" que aparece so no perfil da propria leitora. */
export function NovoPostPerfil({ donaId }: { donaId: number }) {
  const sessao = useSessao()
  const [aberto, setAberto] = useState(false)
  const [publicado, setPublicado] = useState(false)

  if (sessao?.usuaria.id !== donaId) return null

  if (!aberto) {
    return (
      <div className={styles.caixa}>
        {publicado && (
          <p className={styles.sucesso} role="status">
            Post publicado! ✨
          </p>
        )}
        <button
          type="button"
          className={styles.botao}
          onClick={() => {
            setAberto(true)
            setPublicado(false)
          }}
        >
          <span aria-hidden="true">📜🪶</span> Escrever novo post
        </button>
      </div>
    )
  }

  return (
    <div className={styles.caixa}>
      <FormPost
        aoPublicar={() => {
          setAberto(false)
          setPublicado(true)
        }}
      />
      <button type="button" className={styles.fechar} onClick={() => setAberto(false)}>
        Fechar
      </button>
    </div>
  )
}
