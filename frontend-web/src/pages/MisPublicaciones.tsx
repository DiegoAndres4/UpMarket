import { useEffect, useState } from 'react'
import { IndicadoresPublicacion } from '../components/Indicador'
import { api, leerSesion } from '../lib/api'
import { aviso } from '../lib/aviso'
import { fecha, precio } from '../lib/formato'
import { abrirRecibo, descargarRecibo } from '../lib/recibo'
import type { PublicacionResumen } from '../lib/tipos'
import { urlFoto } from '../lib/url'

function EsqueletoMias() {
  return (
    <ul className="mias-esqueleto" aria-hidden="true">
      {Array.from({ length: 3 }).map((_, i) => (
        <li key={i}>
          <span className="bloque bloque--foto" />
          <span>
            <span className="bloque bloque--titulo" />
            <span className="bloque bloque--meta" />
            <span className="bloque bloque--estado" />
          </span>
          <span className="bloque bloque--precio" />
        </li>
      ))}
    </ul>
  )
}

function ReciboBotones({ id }: { id: number }) {
  const [cargando, setCargando] = useState<'ver' | 'descargar' | null>(null)
  return (
    <>
      <button
        className="btn-mini"
        type="button"
        disabled={cargando !== null}
        onClick={async () => {
          setCargando('ver')
          try {
            await abrirRecibo(id)
          } catch (e) {
            aviso(e instanceof Error ? e.message : 'No se pudo abrir el recibo', true)
          } finally {
            setCargando(null)
          }
        }}
      >
        {cargando === 'ver' ? 'Abriendo…' : 'Ver recibo'}
      </button>
      <button
        className="btn-mini"
        type="button"
        disabled={cargando !== null}
        onClick={async () => {
          setCargando('descargar')
          try {
            await descargarRecibo(id)
          } catch (e) {
            aviso(e instanceof Error ? e.message : 'No se pudo descargar el recibo', true)
          } finally {
            setCargando(null)
          }
        }}
      >
        {cargando === 'descargar' ? 'Descargando…' : 'Descargar'}
      </button>
    </>
  )
}

function FilaMia({ p, onCambio }: { p: PublicacionResumen; onCambio: () => void }) {
  const [accion, setAccion] = useState<string | null>(null)
  const vendida = p.estadoPublicacion === 'VENDIDA'
  const foto = p.fotos && p.fotos[0]
  const cuando = vendida && p.vendidaEn
    ? 'Vendida el ' + fecha(p.vendidaEn)
    : 'Publicada el ' + fecha(p.publicadaEn)

  async function ejecutar(nombre: string, fn: () => Promise<unknown>, exito: string) {
    setAccion(nombre)
    try {
      await fn()
      aviso(exito)
      onCambio()
    } catch (e) {
      aviso(e instanceof Error ? e.message : 'No se pudo completar', true)
    } finally {
      setAccion(null)
    }
  }

  return (
    <li className={'mias-fila' + (vendida ? ' mias-fila--vendida' : '')}>
      <a className="mias-fila__principal" href={'#/p/' + p.id}>
        {foto ? (
          <img className="mias-fila__foto" src={urlFoto(foto.url)} alt="" loading="lazy" />
        ) : (
          <span className="mias-fila__foto mias-fila__foto--vacia">Sin foto</span>
        )}
        <span className="mias-fila__texto">
          <span className="mias-fila__titulo">{p.titulo}</span>
          <span className="mias-fila__meta">
            {[p.categoria, cuando].join(' · ')}
          </span>
          <span className="mias-fila__estado">
            <IndicadoresPublicacion p={p} pago />
          </span>
        </span>
      </a>
      <div className="mias-fila__cifras">
        <span className="mias-fila__precio">{precio(p.precio)}</span>
      </div>
      <div className="mias-fila__acciones">
        {p.estadoPago === 'PENDIENTE' ? (
          <button
            className="btn-mini btn-mini--primario"
            type="button"
            disabled={accion !== null}
            onClick={() =>
              ejecutar('pagar', () => api('POST', `/api/publicaciones/${p.id}/pago`), 'Pago aprobado')
            }
          >
            {accion === 'pagar' ? 'Pagando…' : 'Pagar'}
          </button>
        ) : (
          <a className="btn-mini btn-mini--primario" href={'#/p/' + p.id}>
            Ver
          </a>
        )}
        {p.estadoPago === 'PENDIENTE' && p.tieneOrdenPaypal && (
          <button
            className="btn-mini"
            type="button"
            disabled={accion !== null}
            onClick={() =>
              ejecutar(
                'paypal',
                () => api('POST', `/api/publicaciones/${p.id}/pago/paypal/verificar`),
                'Pago aprobado',
              )
            }
          >
            {accion === 'paypal' ? 'Verificando…' : 'Ya pagué en PayPal, verificar'}
          </button>
        )}
        <a className="btn-mini" href={'#/interesados/' + p.id}>
          Ver personas interesadas
        </a>
        {!vendida && (
          <button
            className="btn-mini"
            type="button"
            onClick={() => {
              window.location.hash = '#/editar/' + p.id
            }}
          >
            Editar
          </button>
        )}
        {!vendida && (
          <button
            className="btn-mini"
            type="button"
            disabled={accion !== null}
            onClick={() =>
              ejecutar(
                'vender',
                () => api('POST', `/api/publicaciones/${p.id}/sold`),
                'Publicación marcada como vendida',
              )
            }
          >
            {accion === 'vender' ? 'Guardando…' : 'Marcar como vendido'}
          </button>
        )}
        {p.estadoPago === 'APROBADO' && <ReciboBotones id={p.id} />}
        <button
          className="btn-mini btn-mini--peligro"
          type="button"
          disabled={accion !== null}
          onClick={() => {
            if (!confirm(`¿Eliminar «${p.titulo}»? Esta acción no se puede deshacer.`)) return
            void ejecutar(
              'eliminar',
              () => api('DELETE', `/api/publicaciones/${p.id}`),
              'Publicación eliminada',
            )
          }}
        >
          {accion === 'eliminar' ? 'Eliminando…' : 'Eliminar'}
        </button>
      </div>
    </li>
  )
}

/** Mis publicaciones (`#/mias`). Portado de `vistaMias` + `filaMia`. */
export default function MisPublicaciones() {
  const [sesion] = useState(() => leerSesion())
  const [lista, setLista] = useState<PublicacionResumen[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [filtro, setFiltro] = useState<'todas' | 'disponibles' | 'vendidas'>('todas')
  const [refresco, setRefresco] = useState(0)

  useEffect(() => {
    if (!sesion) window.location.hash = '#/login'
  }, [sesion])

  useEffect(() => {
    if (!sesion || sesion.esAdmin) return
    let vivo = true
    setError(null)
    api<PublicacionResumen[]>('GET', '/api/publicaciones/mias')
      .then((l) => {
        if (vivo) setLista(Array.isArray(l) ? l : [])
      })
      .catch((e: unknown) => {
        if (!vivo) return
        setLista([])
        setError(e instanceof Error ? e.message : 'No se pudieron cargar tus publicaciones.')
      })
    return () => {
      vivo = false
    }
  }, [sesion, refresco])

  if (!sesion) return null
  if (sesion.esAdmin) {
    return (
      <div className="panel vacio">
        <h1>El administrador no publica artículos.</h1>
        <p className="sub">
          Desde el panel puedes moderar el catálogo, revisar pagos y generar reportes.
        </p>
        <a className="btn" href="/admin/">
          Ir al panel de administración
        </a>
      </div>
    )
  }

  return (
    <>
      <h1>Mis publicaciones</h1>

      {error ? (
        <div className="panel mias-error" role="alert">
          <p className="mias-error__texto">No se pudieron cargar tus publicaciones. {error}</p>
          <button className="btn sec" type="button" onClick={() => setRefresco((v) => v + 1)}>
            Reintentar
          </button>
        </div>
      ) : lista === null ? (
        <>
          <p className="sub" role="status">
            Cargando tus publicaciones…
          </p>
          <EsqueletoMias />
        </>
      ) : lista.length === 0 ? (
        <div className="mias-vacio">
          <p className="mias-vacio__titulo">Todavía no has publicado nada.</p>
          <p className="mias-vacio__nota">
            Publica lo que ya no uses y adminístralo desde aquí: edita el precio, márcalo como
            vendido o elimínalo.
          </p>
          <a className="btn" href="#/publicar">
            Publicar un artículo
          </a>
        </div>
      ) : (
        <CuerpoFiltrado lista={lista} filtro={filtro} setFiltro={setFiltro} onCambio={() => setRefresco((v) => v + 1)} />
      )}
    </>
  )
}

function CuerpoFiltrado({
  lista,
  filtro,
  setFiltro,
  onCambio,
}: {
  lista: PublicacionResumen[]
  filtro: 'todas' | 'disponibles' | 'vendidas'
  setFiltro: (f: 'todas' | 'disponibles' | 'vendidas') => void
  onCambio: () => void
}) {
  const opciones = [
    { id: 'todas' as const, texto: 'Todas', items: lista },
    {
      id: 'disponibles' as const,
      texto: 'Disponibles',
      items: lista.filter((p) => p.estadoPublicacion === 'DISPONIBLE'),
    },
    {
      id: 'vendidas' as const,
      texto: 'Vendidas',
      items: lista.filter((p) => p.estadoPublicacion === 'VENDIDA'),
    },
  ]
  const items = (opciones.find((o) => o.id === filtro) || opciones[0]).items

  return (
    <>
      <div className="mias-filtros" role="group" aria-label="Filtrar por estado">
        {opciones.map((o) => (
          <button
            key={o.id}
            className="chip"
            type="button"
            aria-pressed={filtro === o.id}
            onClick={() => setFiltro(o.id)}
          >
            {o.texto}
            <span className="cuenta">{o.items.length}</span>
          </button>
        ))}
      </div>
      {items.length ? (
        <ul className="mias-lista">
          {items.map((p) => (
            <FilaMia key={p.id} p={p} onCambio={onCambio} />
          ))}
        </ul>
      ) : (
        <div className="mias-vacio">
          <p className="mias-vacio__titulo">
            {filtro === 'vendidas'
              ? 'No tienes publicaciones vendidas.'
              : 'No tienes publicaciones disponibles.'}
          </p>
          <button className="btn sec" type="button" onClick={() => setFiltro('todas')}>
            Ver todas
          </button>
        </div>
      )}
    </>
  )
}
