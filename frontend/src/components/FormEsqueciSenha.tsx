"use client"

import Link from "next/link"
import { useState, type FormEvent } from "react"
import { esqueciSenha } from "@/services/api"
import styles from "./Formulario.module.css"

/** Passo 1: a leitora informa o e-mail e recebe um link para criar nova senha. */
export function FormEsqueciSenha() {
  const [email, setEmail] = useState("")
  const [erro, setErro] = useState("")
  const [mensagem, setMensagem] = useState("")
  const [enviando, setEnviando] = useState(false)

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setErro("")
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) return setErro("Informe um e-mail válido.")
    setEnviando(true)
    try {
      const resposta = await esqueciSenha(email.trim())
      setMensagem(resposta.mensagem)
    } catch {
      setErro("Não foi possível enviar agora. Tente de novo em alguns instantes.")
    } finally {
      setEnviando(false)
    }
  }

  if (mensagem) {
    return (
      <div className={styles.cartao}>
        <h1 className={styles.titulo}>Confira seu e-mail</h1>
        <p className={styles.sucesso} role="status">
          {mensagem}
        </p>
        <p className={styles.subtitulo}>
          O link vale por 30 minutos. Não chegou? Olhe a caixa de spam ou peça de novo daqui a 1 minuto.
        </p>
        <p className={styles.rodape}>
          <Link href="/entrar">Voltar para Entrar</Link>
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={enviar} className={styles.cartao} noValidate>
      <h1 className={styles.titulo}>Esqueci minha senha</h1>
      <p className={styles.subtitulo}>Informe o e-mail da sua conta e enviaremos um link para criar uma nova senha.</p>

      <label className={styles.campo}>
        E-mail
        <input
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value)
            setErro("")
          }}
        />
      </label>

      {erro && (
        <p className={styles.erro} role="alert">
          {erro}
        </p>
      )}

      <button type="submit" className={styles.botao} disabled={enviando}>
        {enviando ? "Enviando..." : "Enviar link"}
      </button>

      <p className={styles.rodape}>
        Lembrou? <Link href="/entrar">Voltar para Entrar</Link>
      </p>
    </form>
  )
}
