import { notFound } from "next/navigation"
import { CabecalhoPerfil } from "@/components/CabecalhoPerfil"
import { CardPost } from "@/components/CardPost"
import { NovoPostPerfil } from "@/components/NovoPostPerfil"
import { buscarPerfil, buscarPosts } from "@/services/api"
import styles from "./perfil.module.css"

export default async function Perfil({ params }: { params: Promise<{ usuario: string }> }) {
  const { usuario } = await params
  const nome = decodeURIComponent(usuario)
  const perfil = await buscarPerfil(nome)
  if (!perfil) notFound()

  const posts = await buscarPosts(undefined, perfil.nome_usuario)

  return (
    <main>
      {/* key: quando o perfil muda (foto/bio salvas), o cabecalho recomeca com os dados novos */}
      <CabecalhoPerfil key={`${perfil.bio}|${perfil.foto_url}`} perfil={perfil} />
      <NovoPostPerfil donaId={perfil.id} />

      <h2 className={styles.titulo}>Posts de {perfil.nome_usuario}</h2>
      {posts.length === 0 ? (
        <p className={styles.vazio}>Nenhum post por aqui ainda.</p>
      ) : (
        posts.map((post) => <CardPost key={post.id} post={post} />)
      )}
    </main>
  )
}
