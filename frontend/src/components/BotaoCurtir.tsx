"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { ErroApi, type Curtida } from "@/services/api"
import { limparSessao, pegarSessao, useSessao } from "@/services/sessao"
import styles from "./BotaoCurtir.module.css"

/**
 * Botao de coracao usado nos posts e nos comentarios (RF22 e RF23).
 * Recebe a funcao que fala com a API (curtirPost ou curtirComentario).
 */
export function BotaoCurtir({
  id,
  curtidas,
  curtidoPor,
  acao,
}: {
  id: number
  curtidas: number
  curtidoPor: number[]
  acao: (id: number, token: string) => Promise<Curtida>
}) {
  const router = useRouter()
  const sessao = useSessao()
  const [total, setTotal] = useState(curtidas)
  const [lista, setLista] = useState(curtidoPor)
  const [enviando, setEnviando] = useState(false)

  // O coracao fica "cheio" se a leitora logada esta na lista de quem curtiu
  const curtido = sessao ? lista.includes(sessao.usuaria.id) : false

  async function clicar() {
    const atual = pegarSessao()
    if (!atual) {
      router.push("/entrar") // precisa estar logada para curtir
      return
    }
    // Atualiza a tela na hora (antes da resposta do backend), para parecer instantaneo
    const eu = atual.usuaria.id
    setLista(curtido ? lista.filter((x) => x !== eu) : [...lista, eu])
    setTotal(curtido ? total - 1 : total + 1)
    setEnviando(true)
    try {
      const resposta = await acao(id, atual.token)
      setTotal(resposta.curtidas) // confirma com o numero real do backend
    } catch (e) {
      // Deu errado: volta como estava
      setLista(lista)
      setTotal(total)
      if (e instanceof ErroApi && e.status === 401) {
        limparSessao()
        router.push("/entrar")
      }
    } finally {
      setEnviando(false)
    }
  }

  return (
    <button
      type="button"
      className={curtido ? `${styles.botao} ${styles.curtido}` : styles.botao}
      onClick={clicar}
      disabled={enviando}
      aria-pressed={curtido}
      aria-label={`${curtido ? "Descurtir" : "Curtir"} (${total} ${total === 1 ? "curtida" : "curtidas"})`}
    >
      <span aria-hidden="true">{curtido ? "💜" : "🤍"}</span> {total}
    </button>
  )
}
