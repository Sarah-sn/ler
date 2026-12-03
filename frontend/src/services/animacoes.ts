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

/** true se a pessoa pediu ao sistema "reduzir movimento" (enjoo, labirintite...). */
export function menosMovimento(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

/** Espera alguns milissegundos (usado para dar tempo de uma animacao terminar). */
export function esperar(ms: number): Promise<void> {
  return new Promise((resolver) => setTimeout(resolver, ms))
}
