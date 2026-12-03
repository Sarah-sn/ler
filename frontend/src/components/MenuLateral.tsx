"use client"

import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { sair, type Usuaria } from "@/services/api"
import { limparSessao, pegarSessao, useSessao } from "@/services/sessao"
import styles from "./BarraLateral.module.css"

type Item = {
  href: string
  texto: string
  curto: string // nome menor, usado na barra do celular
  icone: string
}

type Secao = {
  titulo: string
  itens: Item[]
}

const descubra: Secao = {
  titulo: "Descubra",
  itens: [
    { href: "/", texto: "Início", curto: "Início", icone: "📜" },
    { href: "/livros?ordem=melhores", texto: "Melhores Avaliações", curto: "Melhores", icone: "🌟" },
    { href: "/livros", texto: "Catálogo", curto: "Catálogo", icone: "📚" },
  ],
}

/** Monta as secoes do menu conforme quem esta logada. */
function montarSecoes(usuaria: Usuaria | null): Secao[] {
  const secoes: Secao[] = [descubra]

  if (usuaria?.perfil === "admin") {
    secoes.push({
      titulo: "Administração",
      itens: [{ href: "/admin/livros", texto: "Livros, frases e fanarts", curto: "Livros", icone: "📖" }],
    })
  }

  secoes.push({
    titulo: "Biblioteca",
    itens: usuaria
      ? [{ href: `/perfil/${usuaria.nome_usuario}`, texto: "Perfil", curto: "Perfil", icone: "🙂" }]
      : [{ href: "/entrar", texto: "Entrar", curto: "Entrar", icone: "🔑" }],
  })

  return secoes
}

export function MenuLateral({ paginaAtual }: { paginaAtual: string }) {
  const router = useRouter()
  const sessao = useSessao()
  const secoes = montarSecoes(sessao?.usuaria ?? null)

  async function sairDaConta() {
    const atual = pegarSessao()
    limparSessao()
    if (atual) await sair(atual.token).catch(() => {}) // avisa o backend; se falhar, tudo bem
    router.push("/")
  }

  return (
    <nav className={styles.menu} aria-label="Menu principal">
      {secoes.map((secao) => (
        <div key={secao.titulo} className={styles.secao}>
          <h2 className={styles.tituloSecao}>{secao.titulo}</h2>
          <ul className={styles.lista}>
            {secao.itens.map((item) => {
              const ativo = paginaAtual === item.href
              return (
                <li key={item.href + item.texto}>
                  <Link
                    href={item.href}
                    className={ativo ? `${styles.item} ${styles.ativo}` : styles.item}
                    aria-current={ativo ? "page" : undefined}
                  >
                    <span className={styles.icone} aria-hidden="true">
                      {item.icone}
                    </span>
                    <span className={styles.textoLongo}>{item.texto}</span>
                    <span className={styles.textoCurto}>{item.curto}</span>
                  </Link>
                </li>
              )
            })}
            {secao.titulo === "Biblioteca" && sessao && (
              <li>
                <button type="button" className={`${styles.item} ${styles.botaoSair}`} onClick={sairDaConta}>
                  <span className={styles.icone} aria-hidden="true">
                    🚪
                  </span>
                  <span className={styles.textoLongo}>Sair ({sessao.usuaria.nome_usuario})</span>
                  <span className={styles.textoCurto}>Sair</span>
                </button>
              </li>
            )}
          </ul>
        </div>
      ))}
    </nav>
  )
}

export function MenuLateralComLinkAtivo() {
  const pathname = usePathname()
  const ordem = useSearchParams().get("ordem")
  const paginaAtual = ordem ? `${pathname}?ordem=${ordem}` : pathname
  return <MenuLateral paginaAtual={paginaAtual} />
}
