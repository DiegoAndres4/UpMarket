import { precio } from '../lib/formato'
import { nombreCorto } from '../lib/telefono'
import type { PublicacionResumen } from '../lib/tipos'
import { urlFoto } from '../lib/url'
import { IndicadoresPublicacion } from './Indicador'

/** Tarjeta del catálogo (`tarjeta(p)` del sitio vainilla). */
export function PublicacionCard({ p }: { p: PublicacionResumen }) {
  const foto = p.fotos && p.fotos[0]
  return (
    <a className="tarjeta item" href={'#/p/' + p.id}>
      {foto ? (
        <img className="foto" src={urlFoto(foto.url)} alt="" loading="lazy" decoding="async" />
      ) : (
        <div className="foto">Sin foto</div>
      )}
      <div className="cuerpo">
        <span className="precio">{precio(p.precio)}</span>
        <h3>{p.titulo}</h3>
        <span className="meta">
          {p.categoria} · {nombreCorto(p.vendedor)}
        </span>
        <div className="item__estado">
          <IndicadoresPublicacion p={p} articulo />
        </div>
      </div>
    </a>
  )
}

export function CatalogoEsqueleto() {
  return (
    <div className="rejilla" aria-hidden="true">
      {Array.from({ length: 6 }).map((_, i) => (
        <div className="tarjeta esqueleto" key={i}>
          <div className="foto-esq" />
          <div className="cuerpo">
            <span className="hueso" />
            <span className="hueso corto" />
            <span className="hueso mini" />
          </div>
        </div>
      ))}
    </div>
  )
}
