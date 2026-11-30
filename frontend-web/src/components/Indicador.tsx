import { Fragment, type ReactNode } from 'react'
import { vistasTexto } from '../lib/formato'
import type { PublicacionResumen } from '../lib/tipos'
import { Icono } from './Icono'

const ICONO_OJO =
  'M2.5 12S6 6.5 12 6.5 21.5 12 21.5 12 18 17.5 12 17.5 2.5 12 2.5 12zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z'

export function Indicador({
  texto,
  tipo,
  icono,
}: {
  texto: string
  tipo?: string
  icono?: ReactNode
}) {
  return (
    <span className={'indicador' + (tipo ? ' indicador--' + tipo : '')}>
      {icono || <span className="indicador__punto" aria-hidden="true" />}
      {texto}
    </span>
  )
}

export function LineaIndicadores({ items }: { items: ReactNode[] }) {
  return (
    <span className="linea-indicadores">
      {items.map((item, i) => (
        <Fragment key={i}>
          {i ? (
            <span className="separador" aria-hidden="true">
              {' '}
              ·{' '}
            </span>
          ) : null}
          {item}
        </Fragment>
      ))}
    </span>
  )
}

/** Estado de una publicación con el mismo lenguaje visual en catálogo y otras vistas. */
export function IndicadoresPublicacion({
  p,
  estado = true,
  articulo = false,
  categoria = false,
  pago = false,
}: {
  p: PublicacionResumen
  estado?: boolean
  articulo?: boolean
  categoria?: boolean
  pago?: boolean
}) {
  const items: ReactNode[] = []
  if (estado) {
    items.push(
      p.estadoPublicacion === 'VENDIDA' ? (
        <Indicador texto="Vendido" tipo="vendido" />
      ) : (
        <Indicador texto="Disponible" tipo="disponible" />
      ),
    )
  }
  if (articulo) {
    items.push(
      <Indicador texto={p.estadoArticulo === 'USADO' ? 'Usado' : 'Nuevo'} tipo="neutro" />,
    )
  }
  if (categoria) {
    items.push(
      <span className="indicador indicador--neutro" key="cat">
        {p.categoria}
      </span>,
    )
  }
  if (p.vistas != null) {
    items.push(
      <Indicador texto={vistasTexto(p.vistas)} tipo="neutro" icono={<Icono d={ICONO_OJO} />} />,
    )
  }
  if (pago) {
    if (p.estadoPago === 'PENDIENTE') {
      items.push(<Indicador texto="Pendiente de pago" tipo="alerta" />)
    } else if (p.estadoPago === 'APROBADO') {
      items.push(<Indicador texto="Pagado" tipo="ok" />)
    }
  }
  return <LineaIndicadores items={items} />
}
