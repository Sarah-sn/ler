"use client"

import { useRouter } from "next/navigation"
import { useState, type FormEvent } from "react"
import { apagarFrase, criarFrase, editarFrase, ErroApi, type Frase, type NovaFrase } from "@/services/api"
import { pegarSessao } from "@/services/sessao"
import styles from "./GerenciarFrases.module.css"

const vazia: NovaFrase = { texto: "", referencia: "" }

/** Campos de uma frase (usados para adicionar e para editar). */
function CamposFrase({ dados, onMudar }: { dados: NovaFrase; onMudar: (d: NovaFrase) => void }) {
  return (
    <>
      <label className={styles.campo}>
        <span>Frase *</span>
        <textarea
          value={dados.texto}
          onChange={(e) => onMudar({ ...dados, texto: e.target.value })}
          maxLength={600}
          rows={3}
          placeholder="Escreva a frase exatamente como está no livro"
        />
      </label>
      <label className={styles.campo}>
        <span>Quem disse / capítulo (opcional)</span>
        <input
          value={dados.referencia}
          onChange={(e) => onMudar({ ...dados, referencia: e.target.value })}
          maxLength={120}
          placeholder="Ex.: Rhysand, capítulo 55"
        />
      </label>
    </>
  )
}

/** Area da administradora para adicionar, editar e apagar as frases marcantes de um livro (RF06). */
export function GerenciarFrases({ livroId, frases }: { livroId: number; frases: Frase[] }) {
  const router = useRouter()
  const [nova, setNova] = useState<NovaFrase>(vazia)
  const [editandoId, setEditandoId] = useState<number | null>(null)
  const [edicao, setEdicao] = useState<NovaFrase>(vazia)
  const [erro, setErro] = useState("")
  const [ocupado, setOcupado] = useState(false)

  /** Roda uma acao na API com o token, mostrando erro se der errado. */
  async function executar(acao: (token: string) => Promise<unknown>): Promise<boolean> {
    const sessao = pegarSessao()
    if (!sessao) {
      setErro("Entre como administradora para continuar.")
      return false
    }
    setOcupado(true)
    setErro("")
    try {
      await acao(sessao.token)
      router.refresh() // busca a lista atualizada
      return true
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : "Não foi possível salvar. O backend está ligado?")
      return false
    } finally {
      setOcupado(false)
    }
  }

  async function adicionar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (!nova.texto.trim()) return setErro("Escreva a frase antes de adicionar.")
    const ok = await executar((token) =>
      criarFrase(livroId, { texto: nova.texto.trim(), referencia: nova.referencia.trim() }, token),
    )
    if (ok) setNova(vazia)
  }

  async function salvarEdicao(evento: FormEvent<HTMLFormElement>, fraseId: number) {
    evento.preventDefault()
    if (!edicao.texto.trim()) return setErro("A frase não pode ficar vazia.")
    const ok = await executar((token) =>
      editarFrase(livroId, fraseId, { texto: edicao.texto.trim(), referencia: edicao.referencia.trim() }, token),
    )
    if (ok) setEditandoId(null)
  }

  async function apagar(frase: Frase) {
    if (!window.confirm(`Apagar a frase "${frase.texto.slice(0, 60)}"?`)) return
    await executar((token) => apagarFrase(livroId, frase.id, token))
  }

  return (
    <section className={styles.secao} aria-labelledby="titulo-gerenciar-frases">
      <h2 id="titulo-gerenciar-frases" className={styles.titulo}>
        Frases marcantes ({frases.length})
      </h2>

      {frases.length === 0 ? (
        <p className={styles.vazio}>Nenhuma frase cadastrada para este livro.</p>
      ) : (
        <ul className={styles.lista}>
          {frases.map((frase) =>
            editandoId === frase.id ? (
              <li key={frase.id} className={styles.item}>
                <form onSubmit={(e) => salvarEdicao(e, frase.id)} className={styles.formEditar} noValidate>
                  <CamposFrase dados={edicao} onMudar={setEdicao} />
                  <div className={styles.acoes}>
                    <button type="button" className={styles.botaoTexto} onClick={() => setEditandoId(null)}>
                      Cancelar
                    </button>
                    <button type="submit" className={styles.botao} disabled={ocupado}>
                      Salvar frase
                    </button>
                  </div>
                </form>
              </li>
            ) : (
              <li key={frase.id} className={styles.item}>
                <blockquote className={styles.frase}>“{frase.texto}”</blockquote>
                {frase.referencia && <p className={styles.referencia}>— {frase.referencia}</p>}
                <div className={styles.acoes}>
                  <button
                    type="button"
                    className={styles.botaoContorno}
                    onClick={() => {
                      setEditandoId(frase.id)
                      setEdicao({ texto: frase.texto, referencia: frase.referencia })
                      setErro("")
                    }}
                  >
                    ✏️ Editar
                  </button>
                  <button
                    type="button"
                    className={styles.botaoApagar}
                    onClick={() => apagar(frase)}
                    disabled={ocupado}
                  >
                    Apagar
                  </button>
                </div>
              </li>
            ),
          )}
        </ul>
      )}

      <form onSubmit={adicionar} className={styles.formNova} noValidate>
        <h3 className={styles.tituloForm}>Adicionar frase</h3>
        <CamposFrase
          dados={nova}
          onMudar={(d) => {
            setNova(d)
            setErro("")
          }}
        />
        {erro && (
          <p className={styles.erro} role="alert">
            {erro}
          </p>
        )}
        <button type="submit" className={styles.botao} disabled={ocupado}>
          {ocupado ? "Salvando..." : "Adicionar frase"}
        </button>
      </form>
    </section>
  )
}
