import Link from "next/link"
import styles from "./BotaoPostar.module.css"

/** Botao flutuante no canto inferior direito para escrever um post. */
export function BotaoPostar() {
  return (
    <Link href="/postar" className={styles.botao} aria-label="Escrever um post" title="Escrever um post">
      <span className={styles.pergaminho} aria-hidden="true">
        📜
      </span>
      <span className={styles.pena} aria-hidden="true">
        🪶
      </span>
    </Link>
  )
}
