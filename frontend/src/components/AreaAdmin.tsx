"use client"

import Link from "next/link"
import type { ReactNode } from "react"
import { useSessao } from "@/services/sessao"

/**
 * Mostra o conteudo so para a administradora.
 * Atencao: isto controla apenas a TELA. Quem protege de verdade e o backend,
 * que recusa cadastrar ou apagar livros sem o login da administradora.
 */
export function AreaAdmin({ children }: { children: ReactNode }) {
  const sessao = useSessao()

  if (!sessao) {
    return (
      <p>
        Esta área é só da administradora. <Link href="/entrar">Entre na sua conta</Link> para continuar.
      </p>
    )
  }
  if (sessao.usuaria.perfil !== "admin") {
    return <p>Você não tem permissão para acessar esta área.</p>
  }
  return <>{children}</>
}
