"use client"

import Link from "next/link"
import { useState, type FormEvent } from "react"
import { ErroApi, redefinirSenha } from "@/services/api"
import { limparSessao } from "@/services/sessao"
import styles from "./Formulario.module.css"

/** Passo 2: aberta pelo link do e-mail; a leitora escolhe a nova senha. */
export function FormRedefinirSenha({ codigo }: { codigo: string }) {
  const [senha, setSenha] = useState("")
  const [confirmacao, setConfirmacao] = useState("")
  const [erro, setErro] = useState("")
  const [linkInvalido, setLinkInvalido] = useState(!codigo)
  const [pronto, setPronto] = useState(false)
  const [enviando, setEnviando] = useState(false)

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setErro("")
    if (senha.length < 8 || !/[A-Za-z]/.test(senha) || !/\d/.test(senha))
      return setErro("A senha precisa ter ao menos 8 caracteres, com letras e números.")
    if (senha !== confirmacao) return setErro("As duas senhas não são iguais.")
    setEnviando(true)
    try {
      await redefinirSenha(codigo, senha)
      limparSessao() // o backend desconectou a conta de todos os aparelhos
      setPronto(true)
    } catch (e) {
      if (e instanceof ErroApi && e.campo === "codigo") setLinkInvalido(true)
      else setErro(e instanceof ErroApi ? e.message : "Não foi possível salvar. Tente de novo.")
    } finally {
      setEnviando(false)
    }
  }

  if (pronto) {
    return (
      <div className={styles.cartao}>
        <h1 className={styles.titulo}>Senha criada!</h1>
        <p className={styles.sucesso} role="status">
          Sua nova senha foi salva. Por segurança, sua conta foi desconectada de todos os aparelhos.
        </p>
        <Link href="/entrar" className={styles.botao} style={{ textAlign: "center", textDecoration: "none" }}>
          Entrar com a nova senha
        </Link>
      </div>
    )
  }

  if (linkInvalido) {
    return (
      <div className={styles.cartao}>
        <h1 className={styles.titulo}>Link inválido</h1>
        <p className={styles.erro} role="alert">
          Este link é inválido, já foi usado ou expirou (ele vale por 30 minutos).
        </p>
        <Link href="/esqueci-senha" className={styles.botao} style={{ textAlign: "center", textDecoration: "none" }}>
          Pedir um novo link
        </Link>
      </div>
    )
  }

  return (
    <form onSubmit={enviar} className={styles.cartao} noValidate>
      <h1 className={styles.titulo}>Criar nova senha</h1>
      <p className={styles.subtitulo}>Use pelo menos 8 caracteres, com letras e números.</p>

      <label className={styles.campo}>
        Nova senha
        <input
          type="password"
          autoComplete="new-password"
          value={senha}
          onChange={(e) => {
            setSenha(e.target.value)
            setErro("")
          }}
        />
      </label>

      <label className={styles.campo}>
        Repita a nova senha
        <input
          type="password"
          autoComplete="new-password"
          value={confirmacao}
          onChange={(e) => {
            setConfirmacao(e.target.value)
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
        {enviando ? "Salvando..." : "Salvar nova senha"}
      </button>
    </form>
  )
}
