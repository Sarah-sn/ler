"use client"

import Link from "next/link"
import { useState } from "react"
import { Estrelas } from "@/components/Estrelas"
import { curtirPost, type Post } from "@/services/api"
import { Avatar } from "./Avatar"
import { BotaoCurtir } from "./BotaoCurtir"
import styles from "./CardPost.module.css"

/** Transforma a data do post em "agora", "30min", "5h" ou "2d". */
function tempoDesde(dataIso: string): string {
  const minutos = Math.floor((Date.now() - new Date(dataIso).getTime()) / 60000)
  if (minutos < 1) return "agora"
  if (minutos < 60) return `${minutos}min`
  const horas = Math.floor(minutos / 60)
  if (horas < 24) return `${horas}h`
  return `${Math.floor(horas / 24)}d`
}

export function CardPost({ post }: { post: Post }) {
  // O texto com spoiler comeca escondido
  const [mostrarSpoiler, setMostrarSpoiler] = useState(false)
  const escondido = post.spoiler && !mostrarSpoiler

  return (
    <article className={styles.card}>
      <header className={styles.cabecalho}>
        <Link href={`/perfil/${post.autora}`} aria-hidden="true" tabIndex={-1}>
          <Avatar nome={post.autora} foto={post.autora_foto} tamanho={44} />
        </Link>
        <div>
          <h2 className={styles.autora}>
            <Link href={`/perfil/${post.autora}`} className={styles.linkAutora}>
              {post.autora}
            </Link>{" "}
            <span className={styles.tempo} suppressHydrationWarning>
              {tempoDesde(post.criado_em)}
            </span>
          </h2>
          <p className={styles.aviso}>{post.spoiler ? "Contém spoilers" : "Sem spoilers"}</p>
        </div>
      </header>

      <p className={styles.livro}>
        Livro: <Link href={`/livros/${post.livro_id}`}>{post.livro}</Link> <Estrelas nota={post.nota} />
      </p>

      {escondido ? (
        <button type="button" className={styles.botaoSpoiler} onClick={() => setMostrarSpoiler(true)}>
          Mostrar spoiler
        </button>
      ) : (
        <p className={styles.texto}>{post.texto}</p>
      )}

      <footer className={styles.acoes}>
        <BotaoCurtir id={post.id} curtidas={post.curtidas} curtidoPor={post.curtido_por} acao={curtirPost} />
        <Link
          href={`/posts/${post.id}#comentarios`}
          className={styles.acao}
          aria-label={`Comentários (${post.comentarios})`}
        >
          <span aria-hidden="true">💬</span> {post.comentarios}
        </Link>
      </footer>
    </article>
  )
}