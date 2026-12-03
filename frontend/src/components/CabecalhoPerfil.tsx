"use client"

/* eslint-disable @next/next/no-img-element -- a previa usa um link temporario do navegador (blob:) */
import { useRouter } from "next/navigation"
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react"
import { enviarFoto, ErroApi, removerFoto, salvarBio, type Perfil } from "@/services/api"
import { limparSessao, pegarSessao, useSessao } from "@/services/sessao"
import { Avatar } from "./Avatar"
import styles from "./CabecalhoPerfil.module.css"

const LIMITE_BIO = 160
const TIPOS_ACEITOS = ["image/jpeg", "image/png", "image/webp"]

/** Topo do perfil: foto, nome, bio e numeros. A propria leitora pode editar (RF05). */
export function CabecalhoPerfil({ perfil }: { perfil: Perfil }) {
  const router = useRouter()
  const sessao = useSessao()
  const ehMeuPerfil = sessao?.usuaria.id === perfil.id

  const [editando, setEditando] = useState(false)
  const [bio, setBio] = useState(perfil.bio)
  const [novaFoto, setNovaFoto] = useState<File | null>(null)
  const [previa, setPrevia] = useState("")
  const [tirarFoto, setTirarFoto] = useState(false)
  const [erro, setErro] = useState("")
  const [salvando, setSalvando] = useState(false)

  // A previa da foto escolhida e um link temporario (blob:); apagamos quando ela e trocada
  useEffect(() => {
    return () => {
      if (previa) URL.revokeObjectURL(previa)
    }
  }, [previa])

  const desde = new Date(perfil.criada_em).toLocaleDateString("pt-BR", { month: "long", year: "numeric" })

  function escolherFoto(evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0]
    setErro("")
    if (!arquivo) return
    if (!TIPOS_ACEITOS.includes(arquivo.type)) return setErro("Escolha uma imagem JPG, PNG ou WEBP.")
    if (arquivo.size > 2 * 1024 * 1024) return setErro("A foto pode ter no máximo 2 MB.")
    setNovaFoto(arquivo)
    setPrevia(URL.createObjectURL(arquivo))
    setTirarFoto(false)
  }

  function cancelar() {
    setEditando(false)
    setBio(perfil.bio)
    setNovaFoto(null)
    setPrevia("")
    setTirarFoto(false)
    setErro("")
  }

  async function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const atual = pegarSessao()
    if (!atual) return
    setSalvando(true)
    setErro("")
    try {
      if (novaFoto) await enviarFoto(novaFoto, atual.token)
      else if (tirarFoto) await removerFoto(atual.token)
      if (bio.trim() !== perfil.bio) await salvarBio(bio.trim(), atual.token)
      setEditando(false)
      setNovaFoto(null)
      setPrevia("")
      router.refresh() // busca o perfil atualizado no backend
    } catch (e) {
      if (e instanceof ErroApi && e.status === 401) {
        limparSessao()
        setErro("Sua sessão expirou. Entre novamente.")
      } else {
        setErro(e instanceof ErroApi ? e.message : "Não foi possível salvar. O backend está ligado?")
      }
    } finally {
      setSalvando(false)
    }
  }

  // Foto que aparece na tela durante a edicao
  const fotoAtual = tirarFoto ? "" : perfil.foto_url

  return (
    <section className={styles.cartao} aria-label={`Perfil de ${perfil.nome_usuario}`}>
      {!editando ? (
        <>
          <div className={styles.topo}>
            <Avatar nome={perfil.nome_usuario} foto={perfil.foto_url} tamanho={104} />
            <div className={styles.identidade}>
              <h1 className={styles.nome}>{perfil.nome_usuario}</h1>
              {perfil.perfil === "admin" && <span className={styles.selo}>👑 Administradora</span>}
              <p className={styles.desde}>Leitora desde {desde}</p>
            </div>
          </div>

          {perfil.bio ? (
            <p className={styles.bio}>{perfil.bio}</p>
          ) : (
            ehMeuPerfil && <p className={`${styles.bio} ${styles.semBio}`}>Você ainda não escreveu sua bio.</p>
          )}

          <p className={styles.numeros}>
            <strong>{perfil.total_posts}</strong> {perfil.total_posts === 1 ? "post" : "posts"}
          </p>

          {ehMeuPerfil && (
            <button type="button" className={styles.botaoSecundario} onClick={() => setEditando(true)}>
              ✏️ Editar perfil
            </button>
          )}
        </>
      ) : (
        <form onSubmit={salvar} className={styles.form} noValidate>
          <h1 className={styles.nome}>Editar perfil</h1>

          <div className={styles.linhaFoto}>
            {previa ? (
              <img src={previa} alt="Prévia da nova foto" className={styles.previa} />
            ) : (
              <Avatar nome={perfil.nome_usuario} foto={fotoAtual} tamanho={104} />
            )}
            <div className={styles.botoesFoto}>
              <label className={styles.botaoSecundario}>
                📷 Escolher foto
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={escolherFoto}
                  className="visually-hidden"
                />
              </label>
              {(perfil.foto_url || novaFoto) && !tirarFoto && (
                <button
                  type="button"
                  className={styles.botaoTexto}
                  onClick={() => {
                    setTirarFoto(true)
                    setNovaFoto(null)
                    setPrevia("")
                  }}
                >
                  Remover foto
                </button>
              )}
              <small>JPG, PNG ou WEBP, até 2 MB.</small>
            </div>
          </div>

          <label className={styles.campo}>
            Bio
            <textarea
              value={bio}
              onChange={(e) => {
                setBio(e.target.value)
                setErro("")
              }}
              maxLength={LIMITE_BIO}
              rows={3}
              placeholder="Conte um pouco sobre você e seus gêneros favoritos"
            />
            <small className={styles.contador}>
              {bio.length}/{LIMITE_BIO}
            </small>
          </label>

          {erro && (
            <p className={styles.erro} role="alert">
              {erro}
            </p>
          )}

          <div className={styles.acoes}>
            <button type="button" className={styles.botaoTexto} onClick={cancelar} disabled={salvando}>
              Cancelar
            </button>
            <button type="submit" className={styles.botaoPrincipal} disabled={salvando}>
              {salvando ? "Salvando..." : "Salvar"}
            </button>
          </div>
        </form>
      )}
    </section>
  )
}
