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

const LIVRO_NOVO = "novo"

export function FormPost({ aoPublicar }: { aoPublicar?: () => void } = {}) {
  const Titulo = aoPublicar ? "h2" : "h1"
  const router = useRouter()
  const sessao = useSessao()
  const [livros, setLivros] = useState<Livro[] | null>(null)
  const [livroId, setLivroId] = useState("")
  const [tituloNovo, setTituloNovo] = useState("")
  const [autoraNova, setAutoraNova] = useState("")
  const livroNovo = livroId === LIVRO_NOVO
  const [nota, setNota] = useState(0)
  const [texto, setTexto] = useState("")
  const [spoiler, setSpoiler] = useState(false)
  const [erro, setErro] = useState("")
  const [enviando, setEnviando] = useState(false)
  const [selado, setSelado] = useState(false)

  useEffect(() => {
    buscarLivros()
      .then(setLivros)
      .catch(() => setErro("Não foi possível carregar os livros. O backend está ligado?"))
  }, [])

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
    if (livroNovo && !tituloNovo.trim()) return setErro("Escreva o título do livro.")
    if (livroNovo && !autoraNova.trim()) return setErro("Escreva a autoria do livro.")
    if (nota === 0) return setErro("Escolha uma nota de 1 a 5 estrelas.")
    if (!texto.trim()) return setErro("Escreva sua experiência no pergaminho.")
    if (!sessao) return

    setEnviando(true)
    try {
      const livro = livroNovo
        ? { livro_id: null, titulo_novo: tituloNovo.trim(), autora_nova: autoraNova.trim() }
        : { livro_id: Number(livroId) }
      await criarPost({ ...livro, nota, texto: texto.trim(), spoiler }, sessao.token)

      buscarPosts(undefined, sessao.usuaria.nome_usuario)
        .then((meusPosts) => {
          if (meusPosts.length === 1) soltarEstrelas()
        })
        .catch(() => {})

      setSelado(true)
      await esperar(menosMovimento() ? 300 : 1100)
      setSelado(false)
      if (aoPublicar) {
        setLivroId("")
        setTituloNovo("")
        setAutoraNova("")
        setNota(0)
        setTexto("")
        setSpoiler(false)
        setEnviando(false)
        aoPublicar()
        router.refresh()
      } else {
        router.push("/")
        router.refresh()
      }
    } catch (e) {
      if (e instanceof ErroApi && e.status === 401) {
        limparSessao()
        setErro("Sua sessão expirou. Entre novamente para publicar.")
      } else if (e instanceof ErroApi && e.status === 422) {
        setErro(e.message)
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
          {livros !== null && <option value={LIVRO_NOVO}>📚 Meu livro não está no catálogo</option>}
        </select>
      </label>

      {livroNovo && (
        <fieldset className={styles.livroNovo}>
          <legend>Livro fora do catálogo</legend>
          <label className={styles.campo}>
            Título do livro *
            <input
              value={tituloNovo}
              onChange={(e) => {
                setTituloNovo(e.target.value)
                setErro("")
              }}
              maxLength={200}
            />
          </label>
          <label className={styles.campo}>
            Autoria *
            <input
              value={autoraNova}
              onChange={(e) => {
                setAutoraNova(e.target.value)
                setErro("")
              }}
              maxLength={120}
            />
          </label>
          <p className={styles.dicaLivroNovo}>
            Seu post é publicado na hora, e o livro entra no catálogo depois de revisado.
          </p>
        </fieldset>
      )}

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
