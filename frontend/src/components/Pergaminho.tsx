import styles from "./Pergaminho.module.css"

/** Area de escrita em formato de pergaminho, com o "Disserte aqui". */
export function Pergaminho({ valor, onMudar }: { valor: string; onMudar: (texto: string) => void }) {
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
      />
    </div>
  )
}
