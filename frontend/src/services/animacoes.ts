/**
 * "Avisos" entre componentes para disparar animacoes.
 * O formulario de post avisa; a chuva de estrelas (que fica no layout) escuta.
 * Assim a animacao continua mesmo quando a pagina muda para o feed.
 */
const EVENTO_ESTRELAS = "ler:chuva-de-estrelas"

export function soltarEstrelas() {
  window.dispatchEvent(new Event(EVENTO_ESTRELAS))
}

export function aoSoltarEstrelas(callback: () => void): () => void {
  window.addEventListener(EVENTO_ESTRELAS, callback)
  return () => window.removeEventListener(EVENTO_ESTRELAS, callback)
}
