import Link from "next/link"
import { notFound } from "next/navigation"
import { CapaLivro } from "@/components/CapaLivro"
import { BotaoEditarLivro } from "@/components/BotaoEditarLivro"
import { CardPost } from "@/components/CardPost"
import { Estrelas } from "@/components/Estrelas"
import { buscarFrases, buscarLivro, buscarPosts } from "@/services/api"
import styles from "./livro.module.css"

export default async function Livro({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const livro = await buscarLivro(id)

  if (!livro) notFound()

  const [posts, frases] = await Promise.all([buscarPosts(livro.id), buscarFrases(livro.id)])

  return (
    <main>
      {!livro.no_catalogo && (
        <p className={styles.foraDoCatalogo} role="status">
          📬 Este livro ainda não está no catálogo, mas você já pode ler e escrever posts sobre ele.
        </p>
      )}
      <article className={styles.livro}>
        <CapaLivro titulo={livro.titulo} capaUrl={livro.capa_url} className={styles.capa} />

        <div className={styles.info}>
          <h1 className={styles.titulo}>{livro.titulo}</h1>
          <p className={styles.autora}>{livro.autora}</p>
          {livro.genero && <p className={styles.genero}>{livro.genero}</p>}

          <div className={styles.media}>
            {livro.total_leitoras > 0 ? (
              <>
                <Estrelas nota={Math.round(livro.media)} />
                <span>
                  {livro.media.toFixed(1).replace(".", ",")} ({livro.total_leitoras}{" "}
                  {livro.total_leitoras === 1 ? "avaliação" : "avaliações"})
                </span>
              </>
            ) : (
              <span>Ainda sem avaliações</span>
            )}
          </div>

          <h2 className={styles.subtitulo}>Sinopse</h2>
          <p className={styles.sinopse}>{livro.sinopse || "Sinopse ainda não cadastrada."}</p>

          <BotaoEditarLivro id={livro.id} />
        </div>
      </article>

      {frases.length > 0 && (
        <section className={styles.frases} aria-labelledby="titulo-frases">
          <h2 id="titulo-frases" className={styles.tituloPosts}>
            Frases marcantes
          </h2>
          <ul>
            {frases.map((frase) => (
              <li key={frase.id}>
                <figure className={styles.frase}>
                  <blockquote>“{frase.texto}”</blockquote>
                  {frase.referencia && <figcaption>— {frase.referencia}</figcaption>}
                </figure>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={styles.posts}>
        <h2 className={styles.tituloPosts}>O que a comunidade achou</h2>
        {posts.length === 0 ? (
          <p className={styles.semPosts}>
            Ninguém dissertou sobre este livro ainda. <Link href="/postar">Seja a primeira!</Link>
          </p>
        ) : (
          posts.map((post) => <CardPost key={post.id} post={post} />)
        )}
      </section>
    </main>
  )
}
