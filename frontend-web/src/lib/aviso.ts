/** Aviso flotante (`#aviso`), equivalente a `aviso()` del sitio vainilla. */
let temporizador: number | null = null

export function aviso(texto: string, mal = false): void {
  const el = document.getElementById('aviso')
  if (!el) return
  el.textContent = texto
  el.className = 'aviso' + (mal ? ' mal' : '')
  el.hidden = false
  el.setAttribute('role', mal ? 'alert' : 'status')
  el.setAttribute('aria-live', mal ? 'assertive' : 'polite')
  if (temporizador) window.clearTimeout(temporizador)
  temporizador = window.setTimeout(() => {
    el.hidden = true
  }, 4500)
}
