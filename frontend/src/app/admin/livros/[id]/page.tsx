import Link from "next/link"
import { notFound } from "next/navigation"
import { AreaAdmin } from "@/components/AreaAdmin"
import { BotaoAprovarLivro } from "@/components/BotaoAprovarLivro"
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
      <AreaAdmin>
        <Link href={livro.no_catalogo ? "/admin/livros" : "/admin/pedidos"} className={styles.voltar}>
          {livro.no_catalogo ? "← Voltar para a lista de livros" : "← Voltar para os pedidos de livros"}
        </Link>
        <h1 className={styles.titulo}>{livro.no_catalogo ? "Editar livro" : "Revisar pedido de livro"}</h1>
        <p className={styles.subtitulo}>
          Mudando: <Link href={`/livros/${livro.id}`}>{livro.titulo}</Link>. As avaliações e os posts da comunidade
          continuam iguais.
        </p>
        {!livro.no_catalogo && <BotaoAprovarLivro id={livro.id} />}
        <FormLivro key={livro.id} livro={livro} />
        <GerenciarFrases livroId={livro.id} frases={frases} />
      </AreaAdmin>
    </main>
  )
}
