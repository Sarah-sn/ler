/* eslint-disable @next/next/no-img-element -- a foto vem do backend (porta 8000); o <img> comum e o mais simples */
import { urlArquivo } from "@/services/api"
import styles from "./Avatar.module.css"

/** Foto redonda da leitora. Sem foto, mostra a primeira letra do nome. */
export function Avatar({ nome, foto, tamanho = 44 }: { nome: string; foto: string; tamanho?: number }) {
  const medida = { width: tamanho, height: tamanho, fontSize: tamanho * 0.45 }
  if (foto) {
    return <img src={urlArquivo(foto)} alt={`Foto de ${nome}`} className={styles.avatar} style={medida} />
  }
  return (
    <span className={`${styles.avatar} ${styles.letra}`} style={medida} role="img" aria-label={`Foto de ${nome}`}>
      {nome.charAt(0).toUpperCase()}
    </span>
  )
}
