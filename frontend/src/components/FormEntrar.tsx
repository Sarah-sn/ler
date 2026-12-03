"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, type FormEvent } from "react"
import { entrar, ErroApi } from "@/services/api"
import { salvarSessao } from "@/services/sessao"
import styles from "./Formulario.module.css"

export function FormEntrar() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [senha, setSenha] = useState("")
  const [erro, setErro] = useState("")
  const [enviando, setEnviando] = useState(false)

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setErro("")
    if (!email.trim() || !senha) {
      setErro("Preencha o e-mail e a senha.")
      return
    }
    setEnviando(true)
    try {
      const sessao = await entrar({ email: email.trim(), senha })
      salvarSessao(sessao)
      router.push("/") // vai para o feed
    } catch (e) {
      setErro(e instanceof ErroApi && e.status === 401 ? e.message : "Não foi possível entrar. O backend está ligado?")
      setEnviando(false)
    }
  }

  return (
    <form onSubmit={enviar} className={styles.cartao} noValidate>
      <h1 className={styles.titulo}>Entrar</h1>
      <p className={styles.subtitulo}>Que bom te ver de novo, leitora!</p>

      <label className={styles.campo}>
        E-mail
        <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>

      <label className={styles.campo}>
        Senha
        <input
          type="password"
          autoComplete="current-password"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
        />
      </label>

      <p className={styles.linhaEsqueci}>
        <Link href="/esqueci-senha">Esqueci minha senha</Link>
      </p>

      {erro && (
        <p className={styles.erro} role="alert">
          {erro}
        </p>
      )}

      <button type="submit" className={styles.botao} disabled={enviando}>
        {enviando ? "Entrando..." : "Entrar"}
      </button>

      <p className={styles.rodape}>
        Ainda não tem conta? <Link href="/cadastro">Criar conta</Link>
      </p>
    </form>
  )
}
