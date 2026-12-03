"use client"

import { useRouter } from "next/navigation"
import { useState, type FormEvent } from "react"
import { criarLivro, editarLivro, ErroApi, type Livro, type NovoLivro } from "@/services/api"
import { CapaLivro } from "./CapaLivro"
import { pegarSessao } from "@/services/sessao"
import styles from "./FormLivro.module.css"

const vazio: NovoLivro = { titulo: "", autora: "", genero: "", sinopse: "", capa_url: "" }

/**
 * Formulario de livro. Sem "livro": cadastra um novo.
 * Com "livro": vem preenchido e salva as alteracoes desse livro (editar).
 */
export function FormLivro({ livro }: { livro?: Livro } = {}) {
  const router = useRouter()
  const editando = Boolean(livro)
  const [dados, setDados] = useState<NovoLivro>(
    livro
      ? { titulo: livro.titulo, autora: livro.autora, genero: livro.genero, sinopse: livro.sinopse, capa_url: livro.capa_url }
      : vazio,
  )
  const [erro, setErro] = useState("")
  const [sucesso, setSucesso] = useState("")
  const [enviando, setEnviando] = useState(false)

  // Atualiza um campo do formulario sem apagar os outros
  function mudar(campo: keyof NovoLivro, valor: string) {
    setDados({ ...dados, [campo]: valor })
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault() // impede a pagina de recarregar
    setErro("")
    setSucesso("")

    if (!dados.titulo.trim() || !dados.autora.trim()) {
      setErro("Preencha o título e a autora do livro.")
      return
    }

    const sessao = pegarSessao()
    if (!sessao) {
      setErro("Entre como administradora para salvar livros.")
      return
    }

    setEnviando(true)
    try {
      const limpos: NovoLivro = {
        titulo: dados.titulo.trim(),
        autora: dados.autora.trim(),
        genero: dados.genero.trim(),
        sinopse: dados.sinopse.trim(),
        capa_url: dados.capa_url.trim(),
      }
      if (livro) {
        const salvo = await editarLivro(livro.id, limpos, sessao.token)
        setDados(limpos)
        setSucesso(`Alterações de "${salvo.titulo}" salvas!`)
      } else {
        const novo = await criarLivro(limpos, sessao.token)
        setDados(vazio)
        setSucesso(`"${novo.titulo}" foi cadastrado no catálogo!`)
      }
      router.refresh() // atualiza os dados da pagina
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : "Não foi possível salvar. Verifique se o backend está ligado.")
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form onSubmit={enviar} className={styles.form} noValidate>
      <h2 className={styles.titulo}>{editando ? "Dados do livro" : "Cadastrar livro"}</h2>

      <label className={styles.campo}>
        <span>Título *</span>
        <input value={dados.titulo} onChange={(e) => mudar("titulo", e.target.value)} maxLength={200} required />
      </label>

      <label className={styles.campo}>
        <span>Autora *</span>
        <input value={dados.autora} onChange={(e) => mudar("autora", e.target.value)} maxLength={120} required />
      </label>

      <label className={styles.campo}>
        <span>Gênero</span>
        <input
          value={dados.genero}
          onChange={(e) => mudar("genero", e.target.value)}
          maxLength={60}
          placeholder="Ex.: Fantasia, Romance, Suspense"
        />
      </label>

      <label className={styles.campo}>
        <span>Sinopse</span>
        <textarea
          value={dados.sinopse}
          onChange={(e) => mudar("sinopse", e.target.value)}
          maxLength={2000}
          rows={editando ? 8 : 5}
        />
      </label>

      <div className={styles.linhaCapa}>
        <label className={styles.campo}>
          <span>Link da capa (opcional)</span>
          <input
            type="url"
            value={dados.capa_url}
            onChange={(e) => mudar("capa_url", e.target.value)}
            maxLength={500}
            placeholder="https://covers.openlibrary.org/b/isbn/..."
          />
          <span className={styles.dica}>
            Na página da imagem, clique com o botão direito → &quot;Copiar endereço da imagem&quot; e cole aqui.
          </span>
        </label>
        {/* Previa: mostra como a capa vai ficar antes de salvar */}
        <div className={styles.previa}>
          <CapaLivro
            key={dados.capa_url}
            titulo={dados.titulo || "Prévia"}
            capaUrl={dados.capa_url.trim()}
          />
        </div>
      </div>

      {erro && (
        <p className={styles.erro} role="alert">
          {erro}
        </p>
      )}
      {sucesso && (
        <p className={styles.sucesso} role="status">
          {sucesso}
        </p>
      )}

      <button type="submit" className={styles.botao} disabled={enviando}>
        {enviando ? "Salvando..." : editando ? "Salvar alterações" : "Cadastrar livro"}
      </button>
    </form>
  )
}
