import { AreaAdmin } from "@/components/AreaAdmin"
import { ListaPedidos } from "@/components/ListaPedidos"
import styles from "../livros/admin.module.css"

export default function PedidosDeLivros() {
  return (
    <main>
      <AreaAdmin>
        <h1 className={styles.titulo}>Pedidos de livros</h1>
        <p className={styles.subtitulo}>
          Livros comentados pela comunidade que ainda não estão no catálogo. Revise os dados e adicione, ou junte com um
          livro que já existe.
        </p>
        <ListaPedidos />
      </AreaAdmin>
    </main>
  )
}
