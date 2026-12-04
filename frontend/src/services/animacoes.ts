const EVENTO_ESTRELAS = "ler:chuva-de-estrelas"

export function soltarEstrelas() {
  window.dispatchEvent(new Event(EVENTO_ESTRELAS))
}

export function aoSoltarEstrelas(callback: () => void): () => void {
  window.addEventListener(EVENTO_ESTRELAS, callback)
  return () => window.removeEventListener(EVENTO_ESTRELAS, callback)
}

export function menosMovimento(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

export function esperar(ms: number): Promise<void> {
  return new Promise((resolver) => setTimeout(resolver, ms))
}
