"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { aprovarPedido, ErroApi } from "@/services/api"
import { avisarPedidosMudaram } from "@/services/avisos"
import { pegarSessao } from "@/services/sessao"
import styles from "./ListaAdmin.module.css"

export function BotaoAprovarLivro({ id }: { id: number }) {
  const router = useRouter()
  const [erro, setErro] = useState("")
  const [enviando, setEnviando] = useState(false)

  async function aprovar() {
    const sessao = pegarSessao()
    if (!sessao) return
    setEnviando(true)
    setErro("")
    try {
      await aprovarPedido(id, sessao.token)
      avisarPedidosMudaram()
      router.refresh()
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : "Não foi possível adicionar. Tente de novo.")
      setEnviando(false)
    }
  }

  return (
    <div className={styles.cartao} style={{ marginBottom: "1.5rem" }}>
      <p style={{ margin: "0 0 0.75rem" }}>
        <strong>📬 Este livro foi sugerido em um post</strong> e ainda não aparece no catálogo. Complete os dados
        abaixo (sinopse, gênero, capa), clique em <em>Salvar alterações</em> e depois adicione ao catálogo.
      </p>
      <button type="button" className={styles.botaoPrincipal} onClick={aprovar} disabled={enviando}>
        {enviando ? "Adicionando..." : "✅ Adicionar ao catálogo"}
      </button>
      {erro && (
        <p className={styles.erro} role="alert">
          {erro}
        </p>
      )}
    </div>
  )
}
