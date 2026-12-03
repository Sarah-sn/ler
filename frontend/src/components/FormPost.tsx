"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useState, type FormEvent } from "react"
import { buscarLivros, buscarPosts, criarPost, ErroApi, type Livro } from "@/services/api"
import { esperar, menosMovimento, soltarEstrelas } from "@/services/animacoes"
import { limparSessao, useSessao } from "@/services/sessao"
import { Pergaminho } from "./Pergaminho"
import { SeletorEstrelas } from "./SeletorEstrelas"
import styles from "./Formulario.module.css"

/**
 * Formulario de novo post. Usado na pagina /postar e tambem dentro do perfil.
 * Quando recebe "aoPublicar" (perfil), fica na mesma pagina e limpa o formulario depois de publicar.
 */
export function FormPost({ aoPublicar }: { aoPublicar?: () => void } = {}) {
  const Titulo = aoPublicar ? "h2" : "h1"
  const router = useRouter()
  const sessao = useSessao()
  const [livros, setLivros] = useState<Livro[] | null>(null)
  const [livroId, setLivroId] = useState("")
  const [nota, setNota] = useState(0)
  const [texto, setTexto] = useState("")
  const [spoiler, setSpoiler] = useState(false)
  const [erro, setErro] = useState("")
  const [enviando, setEnviando] = useState(false)
  const [selado, setSelado] = useState(false) // mostra o selo de cera depois de publicar

  // Busca a lista de livros para o campo de escolha
  useEffect(() => {
    buscarLivros()
      .then(setLivros)
      .catch(() => setErro("Não foi possível carregar os livros. O backend está ligado?"))
  }, [])

  // Sem login nao da para postar: mostra um convite para entrar
  if (!sessao) {
    return (
      <div className={styles.cartao}>
        <Titulo className={styles.titulo}>Novo post</Titulo>
        <p className={styles.subtitulo}>Entre na sua conta para dissertar sobre um livro.</p>
        <Link href="/entrar" className={styles.botao} style={{ textAlign: "center", textDecoration: "none" }}>
          Entrar
        </Link>
        <p className={styles.rodape}>
          Ainda não tem conta? <Link href="/cadastro">Criar conta</Link>
        </p>
      </div>
    )
  }

  async function publicar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setErro("")
    if (!livroId) return setErro("Escolha o livro do post.")
    if (nota === 0) return setErro("Escolha uma nota de 1 a 5 estrelas.")
    if (!texto.trim()) return setErro("Escreva sua experiência no pergaminho.")
    if (!sessao) return

    setEnviando(true)
    try {
      await criarPost({ livro_id: Number(livroId), nota, texto: texto.trim(), spoiler }, sessao.token)
      // Se este e o unico post dela, e o primeiro: chuva de estrelas!
      buscarPosts(undefined, sessao.usuaria.nome_usuario)
        .then((meusPosts) => {
          if (meusPosts.length === 1) soltarEstrelas()
        })
        .catch(() => {}) // a animacao e so um enfeite: se falhar, nada acontece

      // Carimba o selo de cera e espera a animacao antes de sair da tela
      setSelado(true)
      await esperar(menosMovimento() ? 300 : 1100)
      setSelado(false)
      if (aoPublicar) {
        setLivroId("")
        setNota(0)
        setTexto("")
        setSpoiler(false)
        setEnviando(false)
        aoPublicar()
        router.refresh() // atualiza a lista de posts do perfil
      } else {
        router.push("/") // volta para o feed, onde o post novo aparece
        router.refresh()
      }
    } catch (e) {
      if (e instanceof ErroApi && e.status === 401) {
        limparSessao() // a sessao expirou: pede para entrar de novo
        setErro("Sua sessão expirou. Entre novamente para publicar.")
      } else {
        setErro("Não foi possível publicar. O backend está ligado?")
      }
      setEnviando(false)
    }
  }

  return (
    <form onSubmit={publicar} className={styles.cartao} style={{ maxWidth: 640 }} noValidate>
      <Titulo className={styles.titulo}>Novo post</Titulo>

      <label className={styles.campo}>
        Livro *
        <select
          value={livroId}
          onChange={(e) => {
            setLivroId(e.target.value)
            setErro("")
          }}
        >
          <option value="">{livros === null ? "Carregando livros..." : "Escolha um livro"}</option>
          {livros?.map((livro) => (
            <option key={livro.id} value={livro.id}>
              {livro.titulo} — {livro.autora}
            </option>
          ))}
        </select>
      </label>

      <SeletorEstrelas
        nota={nota}
        onMudar={(n) => {
          setNota(n)
          setErro("")
        }}
      />

      <Pergaminho
        selado={selado}
        valor={texto}
        onMudar={(t) => {
          setTexto(t)
          setErro("")
        }}
      />

      <label className={styles.caixaMarcar}>
        <input type="checkbox" checked={spoiler} onChange={(e) => setSpoiler(e.target.checked)} />
        <span>Este post contém SPOILER</span>
      </label>

      {erro && (
        <p className={styles.erro} role="alert">
          {erro}
        </p>
      )}

      <button type="submit" className={styles.botao} disabled={enviando}>
        {enviando ? "Publicando..." : "Publicar"}
      </button>
    </form>
  )
}
