import Link from "next/link"

export default function NaoEncontrado() {
  return (
    <main style={{ textAlign: "center", padding: "3rem 1rem" }}>
      <p style={{ fontSize: "3rem", margin: 0 }} aria-hidden="true">
        🔍
      </p>
      <h1 style={{ fontFamily: "var(--fonte-titulo)", fontSize: "2rem" }}>Página não encontrada</h1>
      <p>O livro ou a página que você procurou não existe ou foi removido.</p>
      <Link href="/livros">Voltar ao catálogo</Link>
    </main>
  )
}
