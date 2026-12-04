"use client"

import Link from "next/link"
import { useSessao } from "@/services/sessao"

export function BotaoEditarLivro({ id }: { id: number }) {
  const sessao = useSessao()
  if (sessao?.usuaria.perfil !== "admin") return null
  return (
    <p style={{ marginTop: "1.25rem" }}>
      <Link href={`/admin/livros/${id}`}>✏️ Editar livro e frases marcantes</Link>
    </p>
  )
}
