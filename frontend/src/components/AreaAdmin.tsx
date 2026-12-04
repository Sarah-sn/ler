"use client"

import Link from "next/link"
import { useSyncExternalStore, type ReactNode } from "react"
import { useSessao } from "@/services/sessao"

const semAssinatura = () => () => {}

export function AreaAdmin({ children }: { children: ReactNode }) {
  const sessao = useSessao()
  const noNavegador = useSyncExternalStore(semAssinatura, () => true, () => false)

  if (!noNavegador) return null
  if (sessao?.usuaria.perfil !== "admin") {
    return (
      <div style={{ textAlign: "center", padding: "3rem 1rem" }}>
        <p style={{ fontSize: "3rem", margin: 0 }} aria-hidden="true">
          🔍
        </p>
        <h1 style={{ fontFamily: "var(--fonte-titulo)", fontSize: "2rem" }}>Página não encontrada</h1>
        <p>A página que você procurou não existe ou foi removida.</p>
        <Link href="/">Voltar ao início</Link>
      </div>
    )
  }
  return <>{children}</>
}
