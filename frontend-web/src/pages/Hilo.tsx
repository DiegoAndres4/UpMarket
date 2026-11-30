import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useLocation, useParams } from 'react-router-dom'
import { Boton } from '../components/acceso'
import { api, leerSesion } from '../lib/api'
import { aviso } from '../lib/aviso'
import { fecha } from '../lib/formato'
import type { Chat, Mensaje } from '../lib/tipos'

const INTERVALO_MENSAJES = 4000

/** Hilo de una conversación (`#/mensajes/:id`) con sondeo cada 4 s. Portado de `vistaHilo`. */
export default function Hilo() {
  const { id } = useParams()
  const location = useLocation()
  const [sesion] = useState(() => leerSesion())
  const [titulo, setTitulo] = useState('Conversación')
  const [contexto, setContexto] = useState('')
  const [mensajes, setMensajes] = useState<Mensaje[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [cuerpo, setCuerpo] = useState('')
  const [enviando, setEnviando] = useState(false)
  const ultimoVisto = useRef(0)
  const listaRef = useRef<HTMLDivElement>(null)
  const campoRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (!sesion) window.location.hash = '#/login'
  }, [sesion])

  useEffect(() => {
    if (!sesion || !id) return
    let vivo = true
    let cargado = false

    const marcarLeido = () => {
      api('POST', `/api/conversaciones/${id}/leido`).catch(() => {
        /* se reintenta en el siguiente ciclo */
      })
    }

    Promise.all([
      api<Chat[]>('GET', '/api/conversaciones'),
      api<Mensaje[]>('GET', `/api/conversaciones/${id}/mensajes?desde=0`),
    ])
      .then(([chats, msgs]) => {
        if (!vivo) return
        const conversacion = chats.find((c) => String(c.id) === String(id))
        if (conversacion) {
          setContexto('Chat interno')
          setTitulo(conversacion.interlocutor)
        }
        setMensajes(msgs)
        msgs.forEach((m) => {
          if (m.id > ultimoVisto.current) ultimoVisto.current = m.id
        })
        setCargando(false)
        cargado = true
        marcarLeido()
      })
      .catch((e: unknown) => {
        if (!vivo) return
        setError(e instanceof Error ? e.message : 'No se pudo abrir la conversación.')
        setCargando(false)
      })

    // Solo lo posterior al último id visto: el sondeo no vuelve a pedir el hilo entero.
    const interval = window.setInterval(async () => {
      if (!cargado) return
      try {
        const nuevos = await api<Mensaje[]>(
          'GET',
          `/api/conversaciones/${id}/mensajes?desde=${ultimoVisto.current}`,
        )
        if (!vivo || !nuevos.length) return
        setMensajes((prev) => {
          const ids = new Set(prev.map((m) => m.id))
          return [...prev, ...nuevos.filter((m) => !ids.has(m.id))]
        })
        nuevos.forEach((m) => {
          if (m.id > ultimoVisto.current) ultimoVisto.current = m.id
        })
        marcarLeido()
      } catch {
        /* si falla, el siguiente ciclo reintenta solo */
      }
    }, INTERVALO_MENSAJES)

    return () => {
      vivo = false
      window.clearInterval(interval)
    }
  }, [id, sesion])

  // Autoscroll al final cuando llegan mensajes.
  useEffect(() => {
    if (listaRef.current) listaRef.current.scrollTop = listaRef.current.scrollHeight
  }, [mensajes])

  // Mensaje inicial sugerido (producto + enlace) al venir desde una publicación.
  useEffect(() => {
    const sugerencia = (location.state as { sugerencia?: string } | null)?.sugerencia
    if (sugerencia) setCuerpo(sugerencia)
  }, [location.key])

  async function enviar(ev: FormEvent) {
    ev.preventDefault()
    const texto = cuerpo.trim()
    if (!texto) return // el vacío no se envía
    setEnviando(true)
    try {
      const m = await api<Mensaje>('POST', `/api/conversaciones/${id}/mensajes`, { cuerpo: texto })
      setMensajes((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]))
      if (m.id > ultimoVisto.current) ultimoVisto.current = m.id
      setCuerpo('')
      campoRef.current?.focus()
    } catch (e) {
      aviso(e instanceof Error ? e.message : 'No se pudo enviar el mensaje', true)
    } finally {
      setEnviando(false)
    }
  }

  if (!sesion) return null

  return (
    <>
      <a className="volver" href="#/mensajes">
        ← Volver a mensajes
      </a>
      <header className="detalle-cab">
        <div className="detalle-cab__texto">
          <h1 className="detalle-titulo" tabIndex={-1}>
            {titulo}
          </h1>
          <p className="sub">{contexto}</p>
        </div>
      </header>

      <section className="panel hilo-pagina" aria-label="Conversación">
        <div className="hilo" role="log" aria-live="polite" aria-busy={cargando} ref={listaRef}>
          {error ? (
            <p className="meta">{error}</p>
          ) : cargando ? (
            <p className="meta">Cargando…</p>
          ) : mensajes.length === 0 ? (
            <p className="meta hilo__vacio">Todavía no hay mensajes. Escribe el primero.</p>
          ) : (
            mensajes.map((m) => (
              <div className={'burbuja' + (m.mio ? ' burbuja--mia' : '')} key={m.id}>
                <p className="burbuja__texto">{m.cuerpo}</p>
                <p className="burbuja__meta">
                  {fecha(m.enviadoEn)}
                  {m.mio && m.leido ? ' · leído' : ''}
                </p>
              </div>
            ))
          )}
        </div>
        <form className="hilo__form" onSubmit={enviar}>
          <textarea
            className="hilo__campo"
            rows={2}
            maxLength={2000}
            placeholder="Escribe tu mensaje…"
            aria-label="Mensaje"
            value={cuerpo}
            onChange={(e) => setCuerpo(e.target.value)}
            ref={campoRef}
          />
          <Boton type="submit" cargando={enviando} etiquetaCargando="Enviando…">
            Enviar
          </Boton>
        </form>
      </section>
    </>
  )
}
