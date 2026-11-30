import type { CSSProperties } from 'react'
import { precio } from '../lib/formato'
import { irAIngreso } from '../lib/sesion'
import type { PublicacionCartelera } from '../lib/tipos'
import { urlFoto } from '../lib/url'

/** Aviso «de papel» de la cartelera pública. */
export function CarteleraAviso({ a, indice }: { a: PublicacionCartelera; indice: number }) {
  const rotacion = ((((Number(a.id) % 7) + 7) % 7) - 3) * 0.5
  const estadoTexto = a.estadoArticulo === 'NUEVO' ? 'Nuevo' : 'Usado'
  const estilo = {
    '--rot': rotacion + 'deg',
    '--i': String(indice),
  } as CSSProperties

  return (
    <li className="cartelera__aviso" style={estilo}>
      <a
        className="cartelera__enlace"
        href="#/login"
        onClick={(e) => {
          e.preventDefault()
          irAIngreso('#/p/' + a.id)
        }}
      >
        <span className="cartelera__chincheta" aria-hidden="true" />
        {a.fotoUrl ? (
          <img
            className="cartelera__foto"
            src={urlFoto(a.fotoUrl)}
            alt={a.titulo}
            width={480}
            height={320}
            loading="lazy"
            decoding="async"
          />
        ) : (
          <span className="cartelera__foto cartelera__foto--vacia">
            <span>{a.categoria}</span>
          </span>
        )}
        <span className="cartelera__papel">
          <span className="cartelera__precio">{precio(a.precio)}</span>
          <span className="cartelera__aviso-titulo">{a.titulo}</span>
          <span className="cartelera__aviso-meta">
            {a.categoria} · {estadoTexto}
          </span>
        </span>
      </a>
    </li>
  )
}
