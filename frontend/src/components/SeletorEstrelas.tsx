"use client"

import styles from "./SeletorEstrelas.module.css"

export function SeletorEstrelas({ nota, onMudar }: { nota: number; onMudar: (nota: number) => void }) {
  return (
    <fieldset className={styles.grupo}>
      <legend className={styles.legenda}>Sua nota *</legend>
      <div className={styles.estrelas}>
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className={n <= nota ? `${styles.estrela} ${styles.cheia}` : styles.estrela}>
            <input
              type="radio"
              name="nota"
              value={n}
              checked={nota === n}
              onChange={() => onMudar(n)}
              className="visually-hidden"
            />
            <span
              aria-hidden="true"
              key={n <= nota ? `acesa-${nota}` : "apagada"}
              className={n <= nota ? styles.acesa : undefined}
              style={{ animationDelay: `${(n - 1) * 0.09}s` }}
            >
              ★
            </span>
            <span className="visually-hidden">{n === 1 ? "1 estrela" : `${n} estrelas`}</span>
          </label>
        ))}
        <span className={styles.valor} aria-hidden="true">
          {nota > 0 ? `${nota}/5` : ""}
        </span>
      </div>
    </fieldset>
  )
}
