import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Icono } from '../components/Icono'
import { CatalogoEsqueleto, PublicacionCard } from '../components/PublicacionCard'
import { api } from '../lib/api'
import { leerSesion } from '../lib/api'
import { precio } from '../lib/formato'
import type { PublicacionResumen } from '../lib/tipos'

const MILES = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 })
const soloNumero = (valor: string) => (valor || '').replace(/\D/g, '')
const num = (valor: string) => {
  const d = soloNumero(valor)
  return d ? Number(d) : null
}
const miles = (valor: string) => {
  const d = soloNumero(valor)
  return d ? MILES.format(Number(d)) : ''
}

const ORDEN_HASH: Record<string, string> = {
  recientes: 'recientes',
  menor: 'precio-asc',
  mayor: 'precio-desc',
}
const ORDEN_ESTADO: Record<string, 'recientes' | 'menor' | 'mayor'> = {
  recientes: 'recientes',
  'precio-asc': 'menor',
  'precio-desc': 'mayor',
}

/** Catálogo (`#/` con sesión). Portado de `vistaCatalogo`, con filtros en la URL. */
export default function Catalogo() {
  const [params, setParams] = useSearchParams()
  const texto = params.get('q') || ''
  const categoria = params.get('categoria') || ''
  const minParam = params.get('min') || ''
  const maxParam = params.get('max') || ''
  const estadoArt = (params.get('estado') || '').toUpperCase()
  const ordenHash = params.get('orden') || 'recientes'
  const orden = ORDEN_ESTADO[ordenHash] || 'recientes'

  const [minTexto, setMinTexto] = useState(minParam ? miles(minParam) : '')
  const [maxTexto, setMaxTexto] = useState(maxParam ? miles(maxParam) : '')
  const [lista, setLista] = useState<PublicacionResumen[]>([])
  const [cargando, setCargando] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [errorFiltros, setErrorFiltros] = useState<string | null>(null)
  const [panelAbierto, setPanelAbierto] = useState(false)
  const [refresco, setRefresco] = useState(0)
  const turno = useRef(0)
  const minRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setMinTexto(minParam ? miles(minParam) : '')
  }, [minParam])
  useEffect(() => {
    setMaxTexto(maxParam ? miles(maxParam) : '')
  }, [maxParam])

  // Panel de filtros móvil: bloquea el scroll y cierra con Escape.
  useEffect(() => {
    if (!panelAbierto) return
    document.body.classList.add('filtros-abiertos')
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPanelAbierto(false)
    }
    document.addEventListener('keydown', tecla)
    return () => {
      document.body.classList.remove('filtros-abiertos')
      document.removeEventListener('keydown', tecla)
    }
  }, [panelAbierto])

  useEffect(() => {
    const miTurno = ++turno.current
    setCargando(true)
    setErrorMsg(null)
    const ps = new URLSearchParams()
    if (texto) ps.set('texto', texto)
    if (categoria) ps.set('categoria', categoria)
    const minV = minParam ? Number(minParam) : null
    const maxV = maxParam ? Number(maxParam) : null
    if (minV !== null) ps.set('precioMin', String(minV))
    if (maxV !== null) ps.set('precioMax', String(maxV))
    if (estadoArt === 'NUEVO' || estadoArt === 'USADO') ps.set('estado', estadoArt)
    const hay = ps.toString() !== ''
    api<PublicacionResumen[]>('GET', '/api/publicaciones' + (hay ? '?' + ps.toString() : ''))
      .then((l) => {
        if (miTurno !== turno.current) return
        setLista(Array.isArray(l) ? l : [])
      })
      .catch((e: unknown) => {
        if (miTurno !== turno.current) return
        setErrorMsg(e instanceof Error ? e.message : 'No se pudieron cargar las publicaciones.')
        setLista([])
      })
      .finally(() => {
        if (miTurno === turno.current) setCargando(false)
      })
  }, [texto, categoria, minParam, maxParam, estadoArt, refresco])

  const ordenadas = useMemo(() => {
    const copia = [...lista]
    if (orden === 'menor') copia.sort((a, b) => Number(a.precio) - Number(b.precio))
    else if (orden === 'mayor') copia.sort((a, b) => Number(b.precio) - Number(a.precio))
    else copia.sort((a, b) => new Date(b.publicadaEn).getTime() - new Date(a.publicadaEn).getTime())
    return copia
  }, [lista, orden])

  function actualizar(cambios: Record<string, string | null>) {
    const ps = new URLSearchParams(params)
    for (const [clave, valor] of Object.entries(cambios)) {
      if (valor === null || valor === '') ps.delete(clave)
      else ps.set(clave, valor)
    }
    setParams(ps)
  }

  function aplicarPrecio() {
    const minV = num(minTexto)
    const maxV = num(maxTexto)
    if (minV !== null && maxV !== null && minV > maxV) {
      setErrorFiltros('El precio mínimo no puede ser mayor que el máximo.')
      minRef.current?.focus()
      return
    }
    setErrorFiltros(null)
    const ps = new URLSearchParams(params)
    if (minV !== null) ps.set('min', String(minV))
    else ps.delete('min')
    if (maxV !== null) ps.set('max', String(maxV))
    else ps.delete('max')
    setParams(ps)
  }

  function limpiar() {
    setParams(new URLSearchParams())
    setMinTexto('')
    setMaxTexto('')
    setErrorFiltros(null)
  }

  const sesion = leerSesion()
  const activos = [texto, categoria, minParam, maxParam, estadoArt].filter(Boolean).length

  const chips: { texto: string; quitar: () => void }[] = []
  if (texto) chips.push({ texto: '«' + texto + '»', quitar: () => actualizar({ q: null }) })
  if (categoria) chips.push({ texto: categoria, quitar: () => actualizar({ categoria: null }) })
  if (minParam && num(minParam) !== null) {
    chips.push({
      texto: 'Desde ' + precio(num(minParam) as number),
      quitar: () => actualizar({ min: null }),
    })
  }
  if (maxParam && num(maxParam) !== null) {
    chips.push({
      texto: 'Hasta ' + precio(num(maxParam) as number),
      quitar: () => actualizar({ max: null }),
    })
  }
  if (estadoArt) {
    chips.push({
      texto: estadoArt === 'NUEVO' ? 'Nuevo' : 'Usado',
      quitar: () => actualizar({ estado: null }),
    })
  }

  const hayFiltros = chips.length > 0

  return (
    <>
      <h1>Catálogo</h1>
      <p className="sub">Lo que tus compañeros están vendiendo, ordenado y en un solo lugar.</p>

      <button
        className="btn sec catalogo-filtros__toggle"
        type="button"
        aria-expanded={panelAbierto}
        aria-controls="filtros-catalogo"
        onClick={() => setPanelAbierto(true)}
      >
        Filtros{activos ? ' (' + activos + ')' : ''}
      </button>

      <div
        className={'catalogo-panel' + (panelAbierto ? ' abierto' : '')}
        id="filtros-catalogo"
        role={panelAbierto ? 'dialog' : undefined}
        aria-modal={panelAbierto ? 'true' : undefined}
        aria-labelledby={panelAbierto ? 'filtros-titulo' : undefined}
      >
        <div className="filtros-hoja__cab">
          <h2 id="filtros-titulo">Filtros</h2>
          <button
            className="filtros-hoja__cerrar"
            type="button"
            aria-label="Cerrar filtros"
            onClick={() => setPanelAbierto(false)}
          >
            <Icono d="M6 6l12 12M18 6L6 18" tamano={20} />
          </button>
        </div>

        <div className="filtro-grupo filtro-grupo--precio">
          <span className="filtro-grupo__titulo">Precio</span>
          <div className="filtro-precio">
            <span className="precio-campo">
              <span className="prefijo" aria-hidden="true">
                $
              </span>
              <input
                ref={minRef}
                id="min"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                placeholder="0"
                aria-label="Precio mínimo"
                aria-describedby="error-filtros"
                value={minTexto}
                onChange={(e) => {
                  setMinTexto(e.target.value)
                  setErrorFiltros(null)
                }}
                onBlur={aplicarPrecio}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    ;(e.target as HTMLInputElement).blur()
                  }
                }}
              />
            </span>
            <span className="precio-campo">
              <span className="prefijo" aria-hidden="true">
                $
              </span>
              <input
                id="max"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                placeholder="Sin tope"
                aria-label="Precio máximo"
                aria-describedby="error-filtros"
                value={maxTexto}
                onChange={(e) => {
                  setMaxTexto(e.target.value)
                  setErrorFiltros(null)
                }}
                onBlur={aplicarPrecio}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    ;(e.target as HTMLInputElement).blur()
                  }
                }}
              />
            </span>
          </div>
        </div>

        <div className="filtro-grupo">
          <span className="filtro-grupo__titulo">Estado</span>
          <div className="segmentado" role="group" aria-label="Estado del artículo">
            {[
              { valor: '', texto: 'Cualquiera' },
              { valor: 'NUEVO', texto: 'Nuevo' },
              { valor: 'USADO', texto: 'Usado' },
            ].map((op) => (
              <button
                key={op.valor}
                type="button"
                className="segmentado__op"
                aria-pressed={estadoArt === op.valor}
                onClick={() => actualizar({ estado: op.valor })}
              >
                {op.texto}
              </button>
            ))}
          </div>
        </div>

        <div className="filtro-grupo">
          <label htmlFor="orden">Ordenar</label>
          <select
            id="orden"
            value={orden}
            onChange={(e) => actualizar({ orden: ORDEN_HASH[e.target.value] })}
          >
            <option value="recientes">Más recientes</option>
            <option value="menor">Menor precio</option>
            <option value="mayor">Mayor precio</option>
          </select>
        </div>

        <div className="filtro-grupo filtro-grupo--fin">
          {activos > 0 && (
            <button className="enlace-filtro" type="button" onClick={limpiar}>
              Limpiar filtros
            </button>
          )}
        </div>

        {errorFiltros && (
          <p className="error" id="error-filtros" role="alert">
            {errorFiltros}
          </p>
        )}

        <div className="filtros-hoja__pie">
          <button className="enlace-filtro" type="button" onClick={limpiar}>
            Limpiar
          </button>
          <button className="btn" type="button" onClick={() => setPanelAbierto(false)}>
            Aplicar
          </button>
        </div>
      </div>

      <div className="chips-activos" aria-label="Filtros activos" hidden={!chips.length}>
        {chips.map((chip) => (
          <button key={chip.texto} className="chip-activo" type="button" onClick={chip.quitar}>
            {chip.texto}
            <Icono d="M6 6l12 12M18 6L6 18" tamano={12} />
          </button>
        ))}
      </div>

      <p className="catalogo-cuenta" role="status" aria-live="polite">
        {cargando
          ? 'Cargando publicaciones…'
          : ordenadas.length === 1
            ? '1 publicación'
            : ordenadas.length + ' publicaciones'}
      </p>

      <div aria-busy={cargando}>
        {cargando ? (
          <CatalogoEsqueleto />
        ) : errorMsg ? (
          <div className="panel vacio">
            <p>No se pudieron cargar las publicaciones.</p>
            <p className="meta">{errorMsg}</p>
            <div className="acciones">
              <button className="btn" type="button" onClick={() => setRefresco((v) => v + 1)}>
                Reintentar
              </button>
            </div>
          </div>
        ) : ordenadas.length ? (
          <div className="rejilla catalogo-rejilla">
            {ordenadas.map((p) => (
              <PublicacionCard key={p.id} p={p} />
            ))}
          </div>
        ) : (
          <div className="panel vacio">
            <p>
              {hayFiltros
                ? 'No encontramos publicaciones con esos filtros.'
                : 'Todavía no hay publicaciones. ¡Sé el primero en publicar!'}
            </p>
            <div className="acciones">
              {hayFiltros && (
                <button className="btn sec" type="button" onClick={limpiar}>
                  Limpiar filtros
                </button>
              )}
              {sesion && !sesion.esAdmin && (
                <a className="btn" href="#/publicar">
                  Publicar un artículo
                </a>
              )}
            </div>
          </div>
        )}
      </div>

      {panelAbierto && <div className="filtros-scrim" onClick={() => setPanelAbierto(false)} />}
    </>
  )
}
