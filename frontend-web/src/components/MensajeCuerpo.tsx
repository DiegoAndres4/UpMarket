import { Fragment, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api } from '../lib/api'
import { precio } from '../lib/formato'
import type { PublicacionDetalle } from '../lib/tipos'

const REGEX_ENLACE = /(https?:\/\/[^\s<>"']+|#\/p\/\d+)/g
const REGEX_PRODUCTO = /#\/p\/(\d+)(?:[/?#]|$)/

const cacheProductos = new Map<string, Promise<PublicacionDetalle | null>>()

function cargarProducto(id: string): Promise<PublicacionDetalle | null> {
  const existente = cacheProductos.get(id)
  if (existente) return existente
  const promesa = api<PublicacionDetalle>('GET', `/api/publicaciones/${id}`).catch(() => null)
  cacheProductos.set(id, promesa)
  return promesa
}

function separarPuntuacionFinal(url: string): { limpia: string; cola: string } {
  let limpia = url
  let cola = ''
  while (/[.,;:!?)}\]]$/.test(limpia)) {
    cola = limpia.slice(-1) + cola
    limpia = limpia.slice(0, -1)
  }
  return { limpia, cola }
}

function TarjetaProductoChat({ id }: { id: string }) {
  const [producto, setProducto] = useState<PublicacionDetalle | null>(null)

  useEffect(() => {
    let vivo = true
    void cargarProducto(id).then((p) => {
      if (vivo) setProducto(p)
    })
    return () => {
      vivo = false
    }
  }, [id])

  if (!producto) return null

  const foto = producto.fotos?.[0]?.url ?? null
  const vendida = producto.estadoPublicacion === 'VENDIDA'

  return (
    <a className="burbuja-producto" href={`#/p/${producto.id}`}>
      {foto ? (
        <img
          className="burbuja-producto__foto"
          src={foto}
          alt={producto.titulo}
          loading="lazy"
        />
      ) : (
        <span className="burbuja-producto__foto burbuja-producto__foto--vacia" aria-hidden="true">
          🛍️
        </span>
      )}
      <span className="burbuja-producto__info">
        <strong className="burbuja-producto__titulo">{producto.titulo}</strong>
        <span className="burbuja-producto__precio">{precio(producto.precio)}</span>
        <span className="burbuja-producto__meta">
          <span className={'burbuja-producto__estado' + (vendida ? ' burbuja-producto__estado--vendida' : '')}>
            {vendida ? 'Vendida' : 'Disponible'}
          </span>
          <span>Ver publicación →</span>
        </span>
      </span>
    </a>
  )
}

/**
 * Renderiza el cuerpo de un mensaje de chat con enlaces clickeables y, si incluye un enlace
 * a una publicación de UPMarket (`#/p/:id`), muestra una tarjeta con su foto y precio.
 */
export default function MensajeCuerpo({ texto }: { texto: string }) {
  const { nodos, productos } = useMemo(() => {
    const partes: ReactNode[] = []
    const idsProductos: string[] = []
    let cursor = 0
    let clave = 0

    for (const coincidencia of texto.matchAll(REGEX_ENLACE)) {
      const inicio = coincidencia.index ?? 0
      if (inicio > cursor) {
        partes.push(<Fragment key={clave++}>{texto.slice(cursor, inicio)}</Fragment>)
      }

      const { limpia, cola } = separarPuntuacionFinal(coincidencia[0])
      const matchProducto = limpia.match(REGEX_PRODUCTO)

      if (matchProducto) {
        const idProd = matchProducto[1]
        if (!idsProductos.includes(idProd)) idsProductos.push(idProd)
        partes.push(
          <a key={clave++} className="burbuja__enlace" href={`#/p/${idProd}`}>
            {limpia}
          </a>,
        )
      } else {
        partes.push(
          <a
            key={clave++}
            className="burbuja__enlace"
            href={limpia}
            target="_blank"
            rel="noopener noreferrer"
          >
            {limpia}
          </a>,
        )
      }

      if (cola) {
        partes.push(<Fragment key={clave++}>{cola}</Fragment>)
      }
      cursor = inicio + coincidencia[0].length
    }

    if (cursor < texto.length) {
      partes.push(<Fragment key={clave++}>{texto.slice(cursor)}</Fragment>)
    }

    return { nodos: partes, productos: idsProductos }
  }, [texto])

  return (
    <>
      <p className="burbuja__texto">{nodos}</p>
      {productos.map((id) => (
        <TarjetaProductoChat key={id} id={id} />
      ))}
    </>
  )
}
