import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Avatar } from '../components/Avatar'
import { api, leerSesion } from '../lib/api'
import { fecha } from '../lib/formato'
import type { Chat } from '../lib/tipos'
import Hilo from './Hilo'

const INTERVALO_MENSAJES = 4000

/**
 * Mensajería estilo WhatsApp: a la izquierda las personas que escriben, a la derecha la conversación.
 * Una sola ruta para `#/mensajes` y `#/mensajes/:id`; el id decide qué hilo se muestra.
 */
export default function Conversaciones() {
  const { id } = useParams()
  const [sesion] = useState(() => leerSesion())
  const [chats, setChats] = useState<Chat[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const firma = useRef<string | null>(null)

  useEffect(() => {
    if (!sesion) window.location.hash = '#/login'
  }, [sesion])

  useEffect(() => {
    if (!sesion) return
    let vivo = true
    async function refrescar() {
      try {
        const lista = await api<Chat[]>('GET', '/api/conversaciones')
        if (!vivo) return
        // Solo se repinta si algo cambió: repintar cada 4 s robaría el foco y el scroll.
        const nueva = lista
          .map((c) => [c.id, c.sinLeer, c.ultimaVez, c.ultimoMensaje, c.interlocutorEnLinea].join('|'))
          .join(';')
        if (nueva === firma.current) return
        firma.current = nueva
        setChats(lista)
        setError(null)
      } catch (e) {
        if (!vivo) return
        if (firma.current === null) {
          setError(e instanceof Error ? e.message : 'No se pudieron cargar tus conversaciones.')
        }
      }
    }
    void refrescar()
    const intervalo = window.setInterval(refrescar, INTERVALO_MENSAJES)
    return () => {
      vivo = false
      window.clearInterval(intervalo)
    }
  }, [sesion])

  if (!sesion) return null

  return (
    <div className="mensajes-app" data-activo={id ? 'true' : 'false'}>
      <aside className="mensajes-lista" aria-label="Conversaciones">
        <div className="mensajes-lista__cab">
          <h1>Mensajes</h1>
        </div>
        {error ? (
          <p className="meta mensajes-lista__nota">{error}</p>
        ) : chats === null ? (
          <p className="meta mensajes-lista__nota">Cargando…</p>
        ) : chats.length === 0 ? (
          <p className="meta mensajes-lista__nota">Aún no tienes conversaciones.</p>
        ) : (
          <ul className="mensajes-lista__items">
            {chats.map((c) => (
              <li key={c.id}>
                <a
                  className={
                    'chat-fila' +
                    (c.sinLeer > 0 ? ' chat-fila--nuevo' : '') +
                    (String(c.id) === String(id) ? ' chat-fila--activo' : '')
                  }
                  href={'#/mensajes/' + c.id}
                >
                  <Avatar url={c.interlocutorFoto} nombre={c.interlocutor} alt={c.interlocutor} />
                  <span className="chat-fila__cuerpo">
                    <span className="chat-fila__cab">
                      <strong className="chat-fila__nombre">{c.interlocutor}</strong>
                      {c.interlocutorEnLinea && (
                        <span className="presencia-punto" role="img" aria-label="En línea" title="En línea" />
                      )}
                      <span className="chat-fila__fecha">{fecha(c.ultimaVez)}</span>
                      {c.sinLeer > 0 && (
                        <span className="chat-fila__badge" aria-label={c.sinLeer + ' mensajes sin leer'}>
                          {c.sinLeer}
                        </span>
                      )}
                    </span>
                    <span className="chat-fila__ultimo">{c.ultimoMensaje || 'Sin mensajes todavía'}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </aside>

      <section className="mensajes-hilo" aria-label="Conversación">
        {id ? (
          <Hilo
            key={id}
            conversacionId={id}
            chat={chats?.find((c) => String(c.id) === String(id))}
          />
        ) : (
          <div className="mensajes-vacio">
            <p>Elige una conversación</p>
          </div>
        )}
      </section>
    </div>
  )
}
