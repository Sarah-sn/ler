"use client"

import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import { buscarLivros, buscarPedidos, ErroApi, juntarPedido, type Livro, type Pedido } from "@/services/api"
import { avisarPedidosMudaram } from "@/services/avisos"
import { pegarSessao } from "@/services/sessao"
import styles from "./ListaAdmin.module.css"

export function ListaPedidos() {
  const [pedidos, setPedidos] = useState<Pedido[] | null>(null)
  const [catalogo, setCatalogo] = useState<Livro[]>([])
  const [destinos, setDestinos] = useState<Record<number, string>>({})
  const [mensagem, setMensagem] = useState("")
  const [erro, setErro] = useState("")
  const [ocupado, setOcupado] = useState(false)

  const carregar = useCallback(async () => {
    const sessao = pegarSessao()
    if (!sessao) return
    try {
      const [lista, livros] = await Promise.all([buscarPedidos(sessao.token), buscarLivros()])
      setPedidos(lista)
      setCatalogo(livros)
    } catch {
      setErro("Não foi possível carregar os pedidos. Tente recarregar a página.")
    }
  }, [])

  useEffect(() => {
    let ativo = true
    const sessao = pegarSessao()
    if (!sessao) return
    Promise.all([buscarPedidos(sessao.token), buscarLivros()])
      .then(([lista, livros]) => {
        if (!ativo) return
        setPedidos(lista)
        setCatalogo(livros)
      })
      .catch(() => ativo && setErro("Não foi possível carregar os pedidos. Tente recarregar a página."))
    return () => {
      ativo = false
    }
  }, [])

  async function juntar(pedido: Pedido) {
    const destino = Number(destinos[pedido.id])
    const sessao = pegarSessao()
    if (!sessao) return
    if (!destino) return setErro(`Escolha com qual livro do catálogo juntar "${pedido.titulo}".`)
    setOcupado(true)
    setErro("")
    setMensagem("")
    try {
      const livro = await juntarPedido(pedido.id, destino, sessao.token)
      setMensagem(`Os posts de "${pedido.titulo}" agora estão em "${livro.titulo}".`)
      avisarPedidosMudaram()
      await carregar()
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : "Não foi possível juntar. Tente de novo.")
    } finally {
      setOcupado(false)
    }
  }

  if (pedidos === null) return <p className={styles.vazio}>{erro || "Carregando pedidos..."}</p>

  return (
    <div>
      {mensagem && (
        <p className={styles.sucesso} role="status">
          {mensagem}
        </p>
      )}
      {erro && (
        <p className={styles.erro} role="alert">
          {erro}
        </p>
      )}

      {pedidos.length === 0 ? (
        <p className={styles.vazio}>Nenhum pedido no momento. Quando alguém postar sobre um livro fora do catálogo, ele aparece aqui. ✨</p>
      ) : (
        <ul className={styles.lista}>
          {pedidos.map((pedido) => (
            <li key={pedido.id} className={styles.cartao}>
              <div className={styles.cabecalho}>
                <span className={styles.icone} aria-hidden="true">
                  📚
                </span>
                <div>
                  <h2 className={styles.nome}>{pedido.titulo}</h2>
                  <p className={styles.detalhe}>
                    {pedido.autora} · sugerido por{" "}
                    <Link href={`/perfil/${pedido.sugerido_por}`}>{pedido.sugerido_por}</Link> ·{" "}
                    {pedido.total_posts} {pedido.total_posts === 1 ? "post" : "posts"}
                  </p>
                </div>
              </div>

              <div className={styles.acoes}>
                <Link href={`/admin/livros/${pedido.id}`} className={styles.botaoPrincipal}>
                  ✏️ Revisar e adicionar ao catálogo
                </Link>
                <Link href={`/livros/${pedido.id}`} className={styles.botaoContorno}>
                  Ver posts
                </Link>
              </div>

              {catalogo.length > 0 && (
                <div className={styles.juntar}>
                  <label>
                    <span>Já existe no catálogo com outro nome? Juntar com:</span>
                    <select
                      value={destinos[pedido.id] ?? ""}
                      onChange={(e) => {
                        setDestinos({ ...destinos, [pedido.id]: e.target.value })
                        setErro("")
                      }}
                    >
                      <option value="">Escolha o livro</option>
                      {catalogo.map((livro) => (
                        <option key={livro.id} value={livro.id}>
                          {livro.titulo} — {livro.autora}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button type="button" className={styles.botaoContorno} onClick={() => juntar(pedido)} disabled={ocupado}>
                    Juntar
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
