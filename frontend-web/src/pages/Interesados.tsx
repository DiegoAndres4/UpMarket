import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api, leerSesion } from '../lib/api'
import { aviso } from '../lib/aviso'
import { fecha } from '../lib/formato'
import { enlaceWhatsApp, formatoCel } from '../lib/telefono'
import type { Interesado, PublicacionDetalle } from '../lib/tipos'

/** Personas interesadas de una publicación (`#/interesados/:id`, solo su autor). */
export default function Interesados() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [sesion] = useState(() => leerSesion())
  const [publicacion, setPublicacion] = useState<PublicacionDetalle | null>(null)
  const [personas, setPersonas] = useState<Interesado[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [escribiendo, setEscribiendo] = useState<number | null>(null)

  useEffect(() => {
    if (!sesion) window.location.hash = '#/login'
  }, [sesion])

  useEffect(() => {
    if (!sesion || !id) return
    let vivo = true
    setError(null)
    Promise.all([
      api<PublicacionDetalle>('GET', '/api/publicaciones/' + id),
      api<Interesado[]>('GET', `/api/publicaciones/${id}/interesados`),
    ])
      .then(([pub, per]) => {
        if (!vivo) return
        setPublicacion(pub)
        setPersonas(Array.isArray(per) ? per : [])
      })
      .catch((e: unknown) => {
        if (vivo) setError(e instanceof Error ? e.message : 'No se pudieron cargar las personas interesadas.')
      })
    return () => {
      vivo = false
    }
  }, [id, sesion])

  useEffect(() => {
    if (publicacion) document.title = 'Personas interesadas · UPMarket'
  }, [publicacion])

  async function escribir(interesId: number) {
    setEscribiendo(interesId)
    try {
      // Se envía el identificador de la solicitud, no el usuario del interesado.
      const hilo = await api<{ id: number }>('POST', `/api/publicaciones/${id}/conversacion`, {
        interes: interesId,
      })
      navigate('/mensajes/' + hilo.id)
    } catch (e) {
      aviso(e instanceof Error ? e.message : 'No se pudo abrir el chat', true)
      setEscribiendo(null)
    }
  }

  if (!sesion) return null

  const titulo = publicacion ? '«' + publicacion.titulo + '»' : ''

  return (
    <>
      <a className="volver" href={'#/p/' + id}>
        ← Volver a la publicación
      </a>
      <header className="detalle-cab">
        <div className="detalle-cab__texto">
          <h1 className="detalle-titulo" tabIndex={-1}>
            Personas interesadas
          </h1>
          <p className="sub">{titulo}</p>
        </div>
      </header>

      <section className="panel interesados-pagina" aria-label="Personas interesadas">
        <p className="meta">
          Solo aparecen quienes pidieron tu contacto; las visitas no se registran.
        </p>

        {error ? (
          <p className="meta">{error}</p>
        ) : personas === null ? (
          <p className="meta" role="status">
            Cargando personas interesadas…
          </p>
        ) : personas.length === 0 ? (
          <p className="meta">Todavía no hay personas que hayan pedido tu contacto.</p>
        ) : (
          <ul className="interesados-lista__items">
            {personas.map((persona) => {
              const nombre = persona.nombre || 'Estudiante'
              const telefono = persona.telefono
                ? '+57 ' + formatoCel(persona.telefono)
                : 'Sin celular registrado'
              const url = new URL(
                '#/p/' + id,
                window.location.origin + window.location.pathname,
              ).href
              const mensaje = encodeURIComponent(
                'Hola ' +
                  nombre +
                  ', vi que te interesó mi publicación «' +
                  (publicacion?.titulo || '') +
                  '» en UPMarket.\n' +
                  url,
              )
              return (
                <li className="interesado" key={persona.interesId}>
                  <div className="interesado__datos">
                    <strong className="interesado__nombre">{nombre}</strong>
                    <span
                      className={'interesado__tel' + (persona.telefono ? '' : ' sin-telefono')}
                    >
                      {telefono}
                    </span>
                    <span className="interesado__meta">
                      Última solicitud: {fecha(persona.ultimaVez)}
                      {persona.veces > 1
                        ? ' · ' + persona.veces + ' solicitudes'
                        : ' · 1 solicitud'}
                    </span>
                  </div>
                  {persona.telefono && (
                    <a
                      className="btn sec"
                      href={enlaceWhatsApp(persona.telefono) + '?text=' + mensaje}
                      target="_blank"
                      rel="noopener"
                    >
                      Contactar
                    </a>
                  )}
                  <button
                    className="btn"
                    type="button"
                    disabled={escribiendo !== null}
                    onClick={() => escribir(persona.interesId)}
                  >
                    {escribiendo === persona.interesId ? 'Abriendo…' : 'Escribir'}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </>
  )
}
