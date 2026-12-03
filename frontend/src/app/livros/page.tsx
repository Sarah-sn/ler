import Link from "next/link"
import { CapaLivro } from "@/components/CapaLivro"
import { buscarLivros } from "@/services/api"
import styles from "./livros.module.css"

export default async function Livros() {
  const livros = await buscarLivros()

  return (
    <main>
      <h1 className={styles.titulo}>Catálogo</h1>
      <p className={styles.subtitulo}>Escolha um livro e veja o que as leitoras estão achando.</p>

      {livros.length === 0 ? (
        <p className={styles.vazio}>O catálogo ainda está vazio. Em breve, novos livros por aqui!</p>
      ) : (
        <ul className={styles.grade}>
          {livros.map((livro) => (
            <li key={livro.id}>
              <Link href={`/livros/${livro.id}`} className={styles.card}>
                {/* Ao passar o mouse, o livro "sai da estante" em 3D */}
                <div className={styles.estante}>
                  <div className={styles.livro3d}>
                    <CapaLivro titulo={livro.titulo} capaUrl={livro.capa_url} />
                  </div>
                </div>
                <h2 className={styles.nomeLivro}>{livro.titulo}</h2>
                <p className={styles.autora}>{livro.autora}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
