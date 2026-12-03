import Image from "next/image"
import Link from "next/link"
import { Suspense } from "react"
import { MenuLateral, MenuLateralComLinkAtivo } from "./MenuLateral"
import styles from "./BarraLateral.module.css"

export function BarraLateral() {
  return (
    <aside className={styles.barra}>
      <Link href="/" className={styles.logo}>
        <span className={styles.logoTexto}>
          LER <span aria-hidden="true">°</span> Livros, Estrelas e Reinos
        </span>
        <Image src="/logo.jpg" alt="" width={56} height={56} className={styles.logoImagem} />
      </Link>

      {/* Enquanto o Next.js descobre a pagina atual, mostra o menu sem destaque */}
      <Suspense fallback={<MenuLateral paginaAtual="" />}>
        <MenuLateralComLinkAtivo />
      </Suspense>
    </aside>
  )
}