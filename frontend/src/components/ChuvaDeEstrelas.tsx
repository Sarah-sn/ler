"use client"

import { useEffect, useState } from "react"
import { aoSoltarEstrelas } from "@/services/animacoes"
import styles from "./ChuvaDeEstrelas.module.css"

type Estrela = {
  id: number
  simbolo: string
  esquerda: number
  atraso: number
  duracao: number
  tamanho: number
  cor: string
  giro: number
}

const SIMBOLOS = ["★", "✦", "✧", "⭐", "✨"]
const CORES = ["#f4c2d7", "#c8a2c8", "#0a5c55", "#a3306a", "#ffd86b"]
const DURACAO_TOTAL = 4500

function sortearEstrelas(): Estrela[] {
  return Array.from({ length: 45 }, (_, i) => ({
    id: Date.now() + i,
    simbolo: SIMBOLOS[i % SIMBOLOS.length],
    esquerda: Math.random() * 100,
    atraso: Math.random() * 1.2,
    duracao: 2.2 + Math.random() * 1.6,
    tamanho: 0.9 + Math.random() * 1.4,
    cor: CORES[Math.floor(Math.random() * CORES.length)],
    giro: Math.random() * 720 - 360,
  }))
}

export function ChuvaDeEstrelas() {
  const [estrelas, setEstrelas] = useState<Estrela[]>([])

  useEffect(() => {
    let temporizador: ReturnType<typeof setTimeout>
    const parar = aoSoltarEstrelas(() => {
      setEstrelas(sortearEstrelas())
      clearTimeout(temporizador)
      temporizador = setTimeout(() => setEstrelas([]), DURACAO_TOTAL)
    })
    return () => {
      parar()
      clearTimeout(temporizador)
    }
  }, [])

  if (estrelas.length === 0) return null

  return (
    <>
      <div className={styles.ceu} aria-hidden="true">
        {estrelas.map((e) => (
          <span
            key={e.id}
            className={styles.estrela}
            style={
              {
                left: `${e.esquerda}%`,
                fontSize: `${e.tamanho}rem`,
                color: e.cor,
                animationDelay: `${e.atraso}s`,
                animationDuration: `${e.duracao}s`,
                "--giro": `${e.giro}deg`,
              } as React.CSSProperties
            }
          >
            {e.simbolo}
          </span>
        ))}
      </div>
      <p className={styles.mensagem} role="status">
        ✨ Seu primeiro post! Boas-vindas ao reino ✨
      </p>
    </>
  )
}
