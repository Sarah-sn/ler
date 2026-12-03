import styles from "./Pergaminho.module.css"

/**
 * Area de escrita em formato de pergaminho, com o "Disserte aqui".
 * Ao aparecer, o pergaminho se desenrola de cima para baixo.
 * Com "selado", um selo de cera e carimbado no canto (depois de publicar).
 */
export function Pergaminho({
  valor,
  onMudar,
  selado = false,
}: {
  valor: string
  onMudar: (texto: string) => void
  selado?: boolean
}) {
  return (
    <div className={styles.pergaminho}>
      <label htmlFor="texto-post" className="visually-hidden">
        Sua experiência com o livro
      </label>
      <textarea
        id="texto-post"
        className={styles.texto}
        placeholder="Disserte aqui"
        value={valor}
        onChange={(e) => onMudar(e.target.value)}
        maxLength={5000}
        rows={10}
        readOnly={selado}
      />
      {selado && (
        <span className={styles.selo} aria-hidden="true">
          <span className={styles.letraSelo}>L</span>
        </span>
      )}
    </div>
  )
}
