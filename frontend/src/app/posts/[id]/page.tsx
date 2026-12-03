import Link from "next/link"
import { notFound } from "next/navigation"
import { CardPost } from "@/components/CardPost"
import { SecaoComentarios } from "@/components/SecaoComentarios"
import { buscarComentarios, buscarPost } from "@/services/api"

export default async function PaginaPost({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const post = await buscarPost(id)
  if (!post) notFound()

  const comentarios = await buscarComentarios(post.id)

  return (
    <main>
      <p style={{ maxWidth: 560, margin: "0 auto 1rem" }}>
        <Link href="/">← Voltar ao feed</Link>
      </p>
      <CardPost post={post} />
      <SecaoComentarios postId={post.id} comentarios={comentarios} />
    </main>
  )
}
