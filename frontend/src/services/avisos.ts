const EVENTO_PEDIDOS = "ler:pedidos-mudaram"

export function avisarPedidosMudaram() {
  window.dispatchEvent(new Event(EVENTO_PEDIDOS))
}

export function aoMudarPedidos(callback: () => void): () => void {
  window.addEventListener(EVENTO_PEDIDOS, callback)
  return () => window.removeEventListener(EVENTO_PEDIDOS, callback)
}
