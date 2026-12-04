import { AreaAdmin } from "@/components/AreaAdmin"
import { ListaComunidade } from "@/components/ListaComunidade"
import styles from "../livros/admin.module.css"

export default function Comunidade() {
  return (
    <main>
      <AreaAdmin>
        <h1 className={styles.titulo}>Comunidade</h1>
        <p className={styles.subtitulo}>Todas as contas criadas no LER, das mais novas para as mais antigas.</p>
        <ListaComunidade />
      </AreaAdmin>
    </main>
  )
}
