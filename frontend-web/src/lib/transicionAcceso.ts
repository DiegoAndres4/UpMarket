import { useEffect, useLayoutEffect, type RefObject } from 'react'

/**
 * Transición entre las tarjetas de acceso (login ⇄ registro). Replica `montarFormularioAcceso`
 * del sitio vanilla: al navegar, los paneles se deslizan desde su posición anterior y la tarjeta
 * anima su altura. Respeta `prefers-reduced-motion`.
 */
type Snapshot = { marca: number; form: number; alto: number; t: number }

let previo: Snapshot | null = null

const TIEMPO: KeyframeAnimationOptions = {
  duration: 400,
  easing: 'cubic-bezier(.22,.72,.18,1)',
}

/** Guarda la posición de los paneles de acceso actuales antes de navegar. */
export function capturarAccesoAnterior(): void {
  const anterior = document.querySelector<HTMLElement>('.acceso--login, .acceso--registro')
  if (!anterior) {
    previo = null
    return
  }
  const marca = anterior.querySelector<HTMLElement>('.acceso__marca')
  const form = anterior.querySelector<HTMLElement>('.acceso__form')
  if (!marca || !form) {
    previo = null
    return
  }
  previo = {
    marca: marca.getBoundingClientRect().left,
    form: form.getBoundingClientRect().left,
    alto: anterior.getBoundingClientRect().height,
    t: Date.now(),
  }
}

/** Anima la tarjeta recién montada desde la posición de la tarjeta anterior. */
export function animarEntradaAcceso(tarjeta: HTMLElement | null): void {
  const snap = previo
  previo = null
  if (!tarjeta || !snap) return
  if (Date.now() - snap.t > 1000) return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  if (typeof tarjeta.animate !== 'function') return

  const registro = tarjeta.classList.contains('acceso--registro')
  const altoFinal = tarjeta.getBoundingClientRect().height
  tarjeta.animate([{ height: snap.alto + 'px' }, { height: altoFinal + 'px' }], TIEMPO)

  const paneles: [string, number][] = [
    ['.acceso__marca', snap.marca],
    ['.acceso__form', snap.form],
  ]
  for (const [selector, origen] of paneles) {
    const panel = tarjeta.querySelector<HTMLElement>(selector)
    if (!panel || panel.getClientRects().length === 0) continue
    const delta = origen - panel.getBoundingClientRect().left
    const x = delta || (registro ? 18 : -18)
    panel.animate([{ transform: `translateX(${x}px)` }, { transform: 'translateX(0)' }], TIEMPO)
  }
}

/**
 * Hook para la tarjeta de acceso: captura el clic hacia login/registro (para conocer la posición
 * anterior) y anima la entrada de la tarjeta montada.
 */
export function useTransicionAcceso(ref: RefObject<HTMLElement>): void {
  useLayoutEffect(() => {
    animarEntradaAcceso(ref.current)
  }, [ref])

  useEffect(() => {
    const alClic = (e: MouseEvent) => {
      const objetivo = e.target as HTMLElement | null
      const enlace = objetivo?.closest?.(
        'a[href="#/login"], a[href="#/registro"]',
      ) as HTMLAnchorElement | null
      if (!enlace) return
      if (enlace.getAttribute('href') === window.location.hash) return
      capturarAccesoAnterior()
    }
    document.addEventListener('click', alClic, true)
    return () => document.removeEventListener('click', alClic, true)
  }, [])
}
