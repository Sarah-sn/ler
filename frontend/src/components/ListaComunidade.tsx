"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { buscarContas, type Conta } from "@/services/api"
import { pegarSessao } from "@/services/sessao"
import { Avatar } from "./Avatar"
import styles from "./ListaAdmin.module.css"

export function ListaComunidade() {
  const [contas, setContas] = useState<Conta[] | null>(null)
  const [busca, setBusca] = useState("")
  const [erro, setErro] = useState("")

  useEffect(() => {
    let ativo = true
    const sessao = pegarSessao()
    if (!sessao) return
    buscarContas(sessao.token)
      .then((lista) => ativo && setContas(lista))
      .catch(() => ativo && setErro("Não foi possível carregar as contas. Tente recarregar a página."))
    return () => {
      ativo = false
    }
  }, [])

  if (contas === null) return <p className={styles.vazio}>{erro || "Carregando contas..."}</p>

  const termo = busca.trim().toLowerCase()
  const filtradas = termo ? contas.filter((c) => c.nome_usuario.toLowerCase().includes(termo)) : contas

  return (
    <div>
      <p className={styles.resumo}>
        <strong>{contas.length}</strong> {contas.length === 1 ? "conta criada" : "contas criadas"} no LER
      </p>

      <label className={styles.busca}>
        <span className="visually-hidden">Buscar pelo nome de usuário</span>
        <input
          type="search"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar pelo nome de usuário"
        />
      </label>

      {filtradas.length === 0 ? (
        <p className={styles.vazio}>Nenhuma conta com esse nome.</p>
      ) : (
        <ul className={styles.lista}>
          {filtradas.map((conta) => (
            <li key={conta.id} className={`${styles.cartao} ${styles.linha}`}>
              <Avatar nome={conta.nome_usuario} foto={conta.foto_url} tamanho={44} />
              <div className={styles.dados}>
                <Link href={`/perfil/${conta.nome_usuario}`} className={styles.nome}>
                  {conta.nome_usuario}
                </Link>
                {conta.perfil === "admin" && <span className={styles.selo}>👑 Administração</span>}
                <p className={styles.detalhe}>
                  Conta criada em {new Date(conta.criada_em).toLocaleDateString("pt-BR")} · {conta.total_posts}{" "}
                  {conta.total_posts === 1 ? "post" : "posts"}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
