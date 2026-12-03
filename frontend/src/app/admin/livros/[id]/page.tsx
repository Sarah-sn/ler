import Link from "next/link"
import { notFound } from "next/navigation"
import { AreaAdmin } from "@/components/AreaAdmin"
import { FormLivro } from "@/components/FormLivro"
import { GerenciarFrases } from "@/components/GerenciarFrases"
import { buscarFrases, buscarLivro } from "@/services/api"
import styles from "../admin.module.css"

export default async function EditarLivro({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const livro = await buscarLivro(id)
  if (!livro) notFound()

  const frases = await buscarFrases(livro.id)

  return (
    <main>
      <Link href="/admin/livros" className={styles.voltar}>
        ← Voltar para a lista de livros
      </Link>
      <h1 className={styles.titulo}>Editar livro</h1>
      <p className={styles.subtitulo}>
        Mudando: <Link href={`/livros/${livro.id}`}>{livro.titulo}</Link>. As avaliações e os posts das leitoras
        continuam iguais.
      </p>

      <AreaAdmin>
        {/* key: se o livro mudar, o formulario recomeca com os dados salvos */}
        <FormLivro key={livro.id} livro={livro} />
        <GerenciarFrases livroId={livro.id} frases={frases} />
      </AreaAdmin>
    </main>
  )
}
