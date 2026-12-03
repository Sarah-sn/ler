import Link from "next/link"
import { AreaAdmin } from "@/components/AreaAdmin"
import { BotaoApagarLivro } from "@/components/BotaoApagarLivro"
import { FormLivro } from "@/components/FormLivro"
import { buscarLivros } from "@/services/api"
import styles from "./admin.module.css"

export default async function AdminLivros() {
  const livros = await buscarLivros()

  return (
    <main>
      <h1 className={styles.titulo}>Livros do catálogo</h1>

      {/* So a administradora logada ve o formulario e os botoes de editar e apagar */}
      <AreaAdmin>
        <FormLivro />

        <section className={styles.lista}>
          <h2>Livros cadastrados ({livros.length})</h2>
          {livros.length === 0 ? (
            <p>Nenhum livro cadastrado ainda. Use o formulário acima para adicionar o primeiro.</p>
          ) : (
            <ul>
              {livros.map((livro) => (
                <li key={livro.id} className={styles.item}>
                  <div>
                    <Link href={`/livros/${livro.id}`} className={styles.nome}>
                      {livro.titulo}
                    </Link>
                    <span className={styles.detalhe}>
                      {livro.autora}
                      {livro.genero && ` · ${livro.genero}`}
                    </span>
                  </div>
                  <div className={styles.botoes}>
                    <Link href={`/admin/livros/${livro.id}`} className={styles.editar}>
                      ✏️ Editar<span className="visually-hidden"> {livro.titulo}</span>
                    </Link>
                    <BotaoApagarLivro id={livro.id} titulo={livro.titulo} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </AreaAdmin>
    </main>
  )
}
