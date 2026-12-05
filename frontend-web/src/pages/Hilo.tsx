import { Fragment, useEffect, useRef, useState, type FormEvent } from 'react'
import { useLocation } from 'react-router-dom'
import { Avatar } from '../components/Avatar'
import MensajeCuerpo from '../components/MensajeCuerpo'
import { api, leerSesion } from '../lib/api'
import { aviso } from '../lib/aviso'
import { dia, haceCuanto, hora } from '../lib/formato'
import type { Chat, Mensaje } from '../lib/tipos'

const INTERVALO_MENSAJES = 4000

/** Conversación embebida en el panel derecho (lista a la izquierda, mensajes a la derecha). */
export default function Hilo({ conversacionId, chat }: { conversacionId: string; chat?: Chat }) {
  const location = useLocation()
  const [sesion] = useState(() => leerSesion())
  const [mensajes, setMensajes] = useState<Mensaje[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [cuerpo, setCuerpo] = useState('')
  const [enviando, setEnviando] = useState(false)
  const ultimoVisto = useRef(0)
  const listaRef = useRef<HTMLDivElement>(null)
  const campoRef = useRef<HTMLTextAreaElement>(null)

  // La lista de conversaciones del panel ya sondea cada 4 s: de ahí sale la presencia del interlocutor.
  const titulo = chat?.interlocutor || 'Conversación'
  const usuario = chat?.interlocutorUsuario || ''
  const foto = chat?.interlocutorFoto ?? null
  const enLinea = chat?.interlocutorEnLinea ?? false
  const ultimaConexion = chat?.interlocutorUltimaConexion ?? null
  const estado = !chat
    ? null
    : enLinea
      ? 'En línea'
      : ultimaConexion
        ? 'Última conexión ' + haceCuanto(ultimaConexion)
        : 'Desconectado'

  useEffect(() => {
    if (!sesion) window.location.hash = '#/login'
  }, [sesion])

  useEffect(() => {
    if (!sesion) return
    let vivo = true
    let cargado = false

    const marcarLeido = () => {
      api('POST', `/api/conversaciones/${conversacionId}/leido`).catch(() => {
        /* se reintenta en el siguiente ciclo */
      })
    }

    api<Mensaje[]>('GET', `/api/conversaciones/${conversacionId}/mensajes?desde=0`)
      .then((msgs) => {
        if (!vivo) return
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
    const intervalo = window.setInterval(async () => {
      if (!cargado) return
      try {
        const nuevos = await api<Mensaje[]>(
          'GET',
          `/api/conversaciones/${conversacionId}/mensajes?desde=${ultimoVisto.current}`,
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
      window.clearInterval(intervalo)
    }
  }, [conversacionId, sesion])

  // Autoscroll al final cuando llegan mensajes.
  useEffect(() => {
    if (listaRef.current) listaRef.current.scrollTop = listaRef.current.scrollHeight
  }, [mensajes])

  // Mensaje inicial sugerido (producto + enlace) al venir desde una publicación.
  useEffect(() => {
    const sugerencia = (location.state as { sugerencia?: string } | null)?.sugerencia
    if (sugerencia) setCuerpo(sugerencia)
  }, [location.key])

  async function enviarMensaje() {
    const texto = cuerpo.trim()
    if (!texto || enviando) return // el vacío no se envía
    setEnviando(true)
    try {
      const m = await api<Mensaje>('POST', `/api/conversaciones/${conversacionId}/mensajes`, {
        cuerpo: texto,
      })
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

  function enviar(ev: FormEvent) {
    ev.preventDefault()
    void enviarMensaje()
  }

  if (!sesion) return null

  const identidad = (
    <>
      <Avatar url={foto} nombre={titulo} clase="mediano" alt={titulo} />
      <span className="mensajes-hilo__identidad">
        <h2 className="mensajes-hilo__nombre">{titulo}</h2>
        {estado && (
          <span className={'presencia' + (enLinea ? ' presencia--linea' : '')}>
            {enLinea && <span className="presencia-punto" aria-hidden="true" />}
            {estado}
          </span>
        )}
      </span>
    </>
  )

  return (
    <>
      <header className="mensajes-hilo__cab">
        <a className="volver mensajes-volver" href="#/mensajes" aria-label="Volver a conversaciones">
          ←
        </a>
        {usuario ? (
          <a
            className="mensajes-hilo__persona"
            href={'#/vendedor/' + encodeURIComponent(usuario)}
            title={'Ver perfil de ' + titulo}
          >
            {identidad}
          </a>
        ) : (
          <span className="mensajes-hilo__persona">{identidad}</span>
        )}
      </header>

      <section className="panel hilo-pagina" aria-label={'Conversación con ' + titulo}>
        <div className="hilo" role="log" aria-live="polite" aria-busy={cargando} ref={listaRef}>
          {error ? (
            <p className="meta">{error}</p>
          ) : cargando ? (
            <p className="meta">Cargando…</p>
          ) : mensajes.length === 0 ? (
            <p className="meta hilo__vacio">Todavía no hay mensajes. Escribe el primero.</p>
          ) : (
            mensajes.map((m, i) => {
              const etiqueta = dia(m.enviadoEn)
              const anterior = i > 0 ? dia(mensajes[i - 1].enviadoEn) : null
              return (
                <Fragment key={m.id}>
                  {etiqueta !== anterior && (
                    <div className="hilo__dia">
                      <span>{etiqueta}</span>
                    </div>
                  )}
                  <div className={'burbuja' + (m.mio ? ' burbuja--mia' : '')}>
                    <MensajeCuerpo texto={m.cuerpo} />
                    <p className="burbuja__meta">
                      {hora(m.enviadoEn)}
                      {m.mio && m.leido ? ' · leído' : ''}
                    </p>
                  </div>
                </Fragment>
              )
            })
          )}
        </div>
        <form className="hilo__form" onSubmit={enviar}>
          <textarea
            className="hilo__campo"
            rows={1}
            maxLength={2000}
            placeholder="Escribe tu mensaje…"
            aria-label="Mensaje"
            value={cuerpo}
            onChange={(e) => setCuerpo(e.target.value)}
            onKeyDown={(e) => {
              // Enter envía el mensaje; Shift+Enter inserta un salto de línea.
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault()
                void enviarMensaje()
              }
            }}
            ref={campoRef}
          />
          <button
            type="submit"
            className="btn hilo__enviar"
            aria-label="Enviar mensaje"
            aria-busy={enviando}
            disabled={enviando || !cuerpo.trim()}
          >
            {enviando ? (
              <span className="spinner" aria-hidden="true" />
            ) : (
              <svg
                viewBox="0 0 24 24"
                width="20"
                height="20"
                aria-hidden="true"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M22 2 11 13" />
                <path d="M22 2 15 22l-4-9-9-4 20-7Z" />
              </svg>
            )}
          </button>
        </form>
      </section>
    </>
  )
}
