"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, type FormEvent } from "react"
import { comentar, curtirComentario, ErroApi, type Comentario } from "@/services/api"
import { limparSessao, pegarSessao, useSessao } from "@/services/sessao"
import { BotaoCurtir } from "./BotaoCurtir"
import styles from "./SecaoComentarios.module.css"

/** Lista de comentarios do post + campo para comentar e responder (RF17, RF18, RF23). */
export function SecaoComentarios({ postId, comentarios }: { postId: number; comentarios: Comentario[] }) {
  const router = useRouter()
  const sessao = useSessao()
  const [texto, setTexto] = useState("")
  const [respondendo, setRespondendo] = useState<Comentario | null>(null)
  const [erro, setErro] = useState("")
  const [enviando, setEnviando] = useState(false)

  function responder(comentario: Comentario) {
    setRespondendo(comentario)
    setErro("")
    document.getElementById("campo-comentario")?.focus() // leva o cursor para o campo de texto
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const atual = pegarSessao()
    if (!atual) return
    if (!texto.trim()) {
      setErro("Escreva o seu comentário.")
      return
    }
    setEnviando(true)
    setErro("")
    try {
      await comentar(postId, { texto: texto.trim(), responde_a: respondendo?.id ?? null }, atual.token)
      setTexto("")
      setRespondendo(null)
      router.refresh() // recarrega a lista de comentarios
    } catch (e) {
      if (e instanceof ErroApi && e.status === 401) {
        limparSessao()
        setErro("Sua sessão expirou. Entre novamente para comentar.")
      } else {
        setErro("Não foi possível enviar. O backend está ligado?")
      }
    } finally {
      setEnviando(false)
    }
  }

  return (
    <section id="comentarios" className={styles.secao} aria-labelledby="titulo-comentarios">
      <h2 id="titulo-comentarios" className={styles.titulo}>
        Comentários ({comentarios.length})
      </h2>

      {comentarios.length === 0 ? (
        <p className={styles.vazio}>Ninguém comentou ainda. Comece a conversa!</p>
      ) : (
        <ul className={styles.lista}>
          {comentarios.map((c) => (
            <li key={c.id} className={styles.comentario}>
              {/* Trecho citado, como nas respostas do WhatsApp */}
              {c.citacao && (
                <blockquote className={styles.citacao}>
                  <strong>{c.citacao.autora}</strong>
                  <span>{c.citacao.texto}</span>
                </blockquote>
              )}
              <p className={styles.autora}>{c.autora}</p>
              <p className={styles.texto}>{c.texto}</p>
              <div className={styles.acoes}>
                <BotaoCurtir id={c.id} curtidas={c.curtidas} curtidoPor={c.curtido_por} acao={curtirComentario} />
                {sessao && (
                  <button type="button" className={styles.responder} onClick={() => responder(c)}>
                    ↩ Responder
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {sessao ? (
        <form onSubmit={enviar} className={styles.form}>
          {respondendo && (
            <div className={styles.respondendo}>
              <blockquote className={styles.citacao}>
                <strong>Respondendo a {respondendo.autora}</strong>
                <span>{respondendo.texto.slice(0, 140)}</span>
              </blockquote>
              <button
                type="button"
                className={styles.cancelar}
                onClick={() => setRespondendo(null)}
                aria-label="Cancelar resposta"
              >
                ✕
              </button>
            </div>
          )}
          <label htmlFor="campo-comentario" className="visually-hidden">
            Seu comentário
          </label>
          <textarea
            id="campo-comentario"
            className={styles.campo}
            value={texto}
            onChange={(e) => {
              setTexto(e.target.value)
              setErro("")
            }}
            placeholder={respondendo ? "Escreva sua resposta" : "Escreva um comentário"}
            maxLength={1000}
            rows={3}
          />
          {erro && (
            <p className={styles.erro} role="alert">
              {erro}
            </p>
          )}
          <button type="submit" className={styles.enviar} disabled={enviando}>
            {enviando ? "Enviando..." : respondendo ? "Responder" : "Comentar"}
          </button>
        </form>
      ) : (
        <p className={styles.vazio}>
          <Link href="/entrar">Entre na sua conta</Link> para comentar e curtir.
        </p>
      )}
    </section>
  )
}
