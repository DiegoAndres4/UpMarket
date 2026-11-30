import { useEffect, useRef, useState } from 'react'
import { api, leerSesion } from '../lib/api'
import { fecha } from '../lib/formato'
import type { Chat } from '../lib/tipos'

const INTERVALO_MENSAJES = 4000

/** Bandeja de conversaciones (`#/mensajes`). Portado de `vistaMensajes`. */
export default function Mensajes() {
  const [sesion] = useState(() => leerSesion())
  const [chats, setChats] = useState<Chat[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const firma = useRef('')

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
          .map((c) => [c.id, c.sinLeer, c.ultimaVez, c.ultimoMensaje].join('|'))
          .join(';')
        if (nueva === firma.current) return
        firma.current = nueva
        setChats(lista)
        setError(null)
      } catch (e) {
        if (!vivo) return
        // Si el refresco falla, se conserva lo que ya se está viendo.
        if (!firma.current) {
          setError(e instanceof Error ? e.message : 'No se pudieron cargar tus conversaciones.')
        }
      }
    }
    void refrescar()
    const id = window.setInterval(refrescar, INTERVALO_MENSAJES)
    return () => {
      vivo = false
      window.clearInterval(id)
    }
  }, [sesion])

  if (!sesion) return null

  return (
    <>
      <header className="detalle-cab">
        <div className="detalle-cab__texto">
          <h1 className="detalle-titulo" tabIndex={-1}>
            Mensajes
          </h1>
          <p className="sub">Tus conversaciones sobre publicaciones.</p>
        </div>
      </header>

      <section className="panel" aria-label="Conversaciones">
        <div className="chats" role="status" aria-busy={chats === null && !error}>
          {error ? (
            <p className="meta">{error}</p>
          ) : chats === null ? (
            <p className="meta">Cargando tus conversaciones…</p>
          ) : chats.length === 0 ? (
            <div className="vacio">
              <p>Todavía no tienes conversaciones.</p>
              <p className="meta">
                Abre una publicación y pulsa «Escribir al vendedor» para empezar.
              </p>
              <a className="btn sec" href="#/">
                Ver el catálogo
              </a>
            </div>
          ) : (
            <ul className="chats__items">
              {chats.map((c) => (
                <li key={c.id}>
                  <a className={'chat-fila' + (c.sinLeer > 0 ? ' chat-fila--nuevo' : '')} href={'#/mensajes/' + c.id}>
                    <span className="chat-fila__cab">
                      <strong className="chat-fila__nombre">{c.interlocutor}</strong>
                      <span className="chat-fila__fecha">{fecha(c.ultimaVez)}</span>
                      {c.sinLeer > 0 && (
                        <span
                          className="chat-fila__badge"
                          aria-label={c.sinLeer + ' mensajes sin leer'}
                        >
                          {c.sinLeer}
                        </span>
                      )}
                    </span>
                    <span className="chat-fila__aviso">{c.tituloPublicacion}</span>
                    <span className="chat-fila__ultimo">
                      {c.ultimoMensaje || 'Sin mensajes todavía'}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  )
}
