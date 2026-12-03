"use client"

import Link from "next/link"
import { useState } from "react"
import { Estrelas } from "@/components/Estrelas"
import { curtirPost, type Post } from "@/services/api"
import { menosMovimento } from "@/services/animacoes"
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
  // O texto com spoiler comeca escondido atras de uma nevoa magica
  const [spoiler, setSpoiler] = useState<"escondido" | "dissolvendo" | "visivel">(
    post.spoiler ? "escondido" : "visivel",
  )

  function revelarSpoiler() {
    if (menosMovimento()) return setSpoiler("visivel")
    setSpoiler("dissolvendo") // a nevoa se desfaz...
    setTimeout(() => setSpoiler("visivel"), 900) // ...e depois sai da pagina
  }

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

      {spoiler === "visivel" ? (
        <p className={`${styles.texto} ${post.spoiler ? styles.textoRevelado : ""}`}>{post.texto}</p>
      ) : (
        <div className={styles.caixaSpoiler}>
          {/* O texto fica borrado por baixo da nevoa; leitores de tela so o recebem depois do clique */}
          <p className={`${styles.texto} ${styles.textoBorrado}`} aria-hidden="true">
            {post.texto}
          </p>
          <div className={spoiler === "dissolvendo" ? `${styles.nevoa} ${styles.dissolvendo}` : styles.nevoa}>
            <button
              type="button"
              className={styles.botaoSpoiler}
              onClick={revelarSpoiler}
              disabled={spoiler === "dissolvendo"}
            >
              <span aria-hidden="true">✨ </span>Mostrar spoiler
            </button>
          </div>
        </div>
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