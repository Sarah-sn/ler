import Link from "next/link"
import { CardPost } from "@/components/CardPost"
import { buscarPosts } from "@/services/api"
import styles from "./page.module.css"

export default async function Feed() {
  const posts = await buscarPosts()

  // Antes do primeiro post, mostra um convite para escrever
  if (posts.length === 0) {
    return (
      <main className={styles.vazio}>
        <p className={styles.icone} aria-hidden="true">
          🪶
        </p>
        <h1 className={styles.titulo}>Ainda não há posts por aqui</h1>
        <p>Seja a primeira a dissertar sobre um livro!</p>
        <Link href="/postar" className={styles.botao}>
          Escrever o primeiro post
        </Link>
      </main>
    )
  }

  return (
    <main>
      <h1 className="visually-hidden">Feed</h1>
      {posts.map((post) => (
        <CardPost key={post.id} post={post} />
      ))}
    </main>
  )
}
