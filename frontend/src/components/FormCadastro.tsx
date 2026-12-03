"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, type FormEvent } from "react"
import { cadastrar, ErroApi } from "@/services/api"
import { salvarSessao } from "@/services/sessao"
import styles from "./Formulario.module.css"

type Campo = "nome_usuario" | "email" | "senha" | "aceite"

/** Confere os campos no navegador antes de enviar (o backend confere de novo). */
function validar(nome: string, email: string, senha: string, aceite: boolean) {
  const erros: Partial<Record<Campo, string>> = {}
  if (!/^[a-z0-9_.]{3,20}$/.test(nome)) erros.nome_usuario = "Use de 3 a 20 caracteres: letras minúsculas, números, _ ou ."
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) erros.email = "Informe um e-mail válido."
  if (senha.length < 8 || !/[A-Za-z]/.test(senha) || !/\d/.test(senha))
    erros.senha = "A senha precisa ter ao menos 8 caracteres, com letras e números."
  if (!aceite) erros.aceite = "Você precisa aceitar a Política de Privacidade."
  return erros
}

export function FormCadastro() {
  const router = useRouter()
  const [nome, setNome] = useState("")
  const [email, setEmail] = useState("")
  const [senha, setSenha] = useState("")
  const [aceite, setAceite] = useState(false)
  const [erros, setErros] = useState<Partial<Record<Campo, string>>>({})
  const [erroGeral, setErroGeral] = useState("")
  const [enviando, setEnviando] = useState(false)

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setErroGeral("")
    const encontrados = validar(nome, email, senha, aceite)
    setErros(encontrados)
    if (Object.keys(encontrados).length > 0) return

    setEnviando(true)
    try {
      const sessao = await cadastrar({ nome_usuario: nome, email: email.trim(), senha })
      salvarSessao(sessao) // ja entra na conta
      router.push("/")
    } catch (e) {
      if (e instanceof ErroApi && e.campo) setErros({ [e.campo]: e.message })
      else setErroGeral("Não foi possível criar a conta. O backend está ligado?")
      setEnviando(false)
    }
  }

  return (
    <form onSubmit={enviar} className={styles.cartao} noValidate>
      <h1 className={styles.titulo}>Criar conta</h1>
      <p className={styles.subtitulo}>Só precisamos de três informações.</p>

      <label className={styles.campo}>
        Nome de usuário
        <span className={styles.dica}>É como as outras leitoras vão te ver. Ex.: carla.leitora</span>
        <input
          autoComplete="username"
          value={nome}
          onChange={(e) => setNome(e.target.value.toLowerCase())}
          aria-invalid={erros.nome_usuario ? true : undefined}
        />
        {erros.nome_usuario && <span className={styles.erroCampo}>{erros.nome_usuario}</span>}
      </label>

      <label className={styles.campo}>
        E-mail
        <input
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={erros.email ? true : undefined}
        />
        {erros.email && <span className={styles.erroCampo}>{erros.email}</span>}
      </label>

      <label className={styles.campo}>
        Senha
        <span className={styles.dica}>Mínimo de 8 caracteres, com letras e números.</span>
        <input
          type="password"
          autoComplete="new-password"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          aria-invalid={erros.senha ? true : undefined}
        />
        {erros.senha && <span className={styles.erroCampo}>{erros.senha}</span>}
      </label>

      <label className={styles.caixaMarcar}>
        <input type="checkbox" checked={aceite} onChange={(e) => setAceite(e.target.checked)} />
        <span>
          Li e aceito a <Link href="/privacidade">Política de Privacidade</Link>.
        </span>
      </label>
      {erros.aceite && <span className={styles.erroCampo}>{erros.aceite}</span>}

      {erroGeral && (
        <p className={styles.erro} role="alert">
          {erroGeral}
        </p>
      )}

      <button type="submit" className={styles.botao} disabled={enviando}>
        {enviando ? "Criando conta..." : "Criar conta"}
      </button>

      <p className={styles.rodape}>
        Já tem conta? <Link href="/entrar">Entrar</Link>
      </p>
    </form>
  )
}
