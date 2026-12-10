import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Search } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { Avatar } from '../components/Avatar'
import { BotonNotificaciones } from '../components/BotonNotificaciones'
import { api, leerSesion } from '../lib/api'
import { hora } from '../lib/formato'
import type { Chat } from '../lib/tipos'
import Hilo from './Hilo'

const INTERVALO_MENSAJES = 4000

/** Texto en minúsculas y sin tildes, para comparar búsquedas. */
const sinTildes = (texto: string): string =>
  texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

/**
 * Mensajería estilo WhatsApp: a la izquierda las personas que escriben, a la derecha la conversación.
 * Una sola ruta para `#/mensajes` y `#/mensajes/:id`; el id decide qué hilo se muestra.
 */
export default function Conversaciones() {
  const { id } = useParams()
  const [sesion] = useState(() => leerSesion())
  const [chats, setChats] = useState<Chat[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [filtro, setFiltro] = useState('')
  const firma = useRef<string | null>(null)
  const buscadorRef = useRef<HTMLInputElement>(null)
  const listaChatsRef = useRef<HTMLUListElement>(null)

  // Solo en la lista de contactos (sin conversación abierta) y solo en móvil (lo decide el
  // CSS): al bajar se pliega la cabecera del sitio y al subir vuelve.
  useEffect(() => {
    const lista = listaChatsRef.current
    if (!lista || id) return
    const cuerpo = document.body
    let ultimo = lista.scrollTop
    let acumulado = 0
    const alDesplazar = () => {
      const y = lista.scrollTop
      acumulado = Math.max(-60, Math.min(60, acumulado + (y - ultimo)))
      ultimo = y
      if (y <= 8) {
        acumulado = 0
        cuerpo.classList.remove('chats-cabecera-oculta')
        return
      }
      if (acumulado >= 12) {
        acumulado = 0
        cuerpo.classList.add('chats-cabecera-oculta')
      } else if (acumulado <= -12) {
        acumulado = 0
        cuerpo.classList.remove('chats-cabecera-oculta')
      }
    }
    lista.addEventListener('scroll', alDesplazar, { passive: true })
    return () => {
      lista.removeEventListener('scroll', alDesplazar)
      cuerpo.classList.remove('chats-cabecera-oculta')
    }
  }, [id, chats])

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

  // Filtro por nombre: sin distinguir mayúsculas ni tildes («josue» encuentra «Josué»).
  const buscar = sinTildes(filtro.trim())
  const visibles = chats
    ? chats.filter(
        (c) => !buscar || sinTildes(c.interlocutor).includes(buscar) || sinTildes(c.interlocutorUsuario).includes(buscar),
      )
    : []

  return (
    <div className="mensajes-app" data-activo={id ? 'true' : 'false'}>
      <aside className="mensajes-lista" aria-label="Conversaciones">
        <div className="mensajes-lista__cab">
          <div className="mensajes-lista__titulo">
            <h1>Chats</h1>
            <BotonNotificaciones />
          </div>
          <div className="mensajes-lista__campo">
            {filtro.trim() ? (
              <button
                type="button"
                className="mensajes-lista__atras"
                onClick={() => {
                  setFiltro('')
                  buscadorRef.current?.focus()
                }}
                title="Volver a todos los chats"
                aria-label="Volver a todos los chats"
              >
                <ArrowLeft size={16} aria-hidden="true" />
              </button>
            ) : (
              <span className="mensajes-lista__lupa" aria-hidden="true">
                <Search size={16} />
              </span>
            )}
            <input
              ref={buscadorRef}
              className="mensajes-lista__buscar"
              type="search"
              placeholder="Buscar chats…"
              aria-label="Buscar chats"
              autoComplete="off"
              value={filtro}
              onChange={(e) => setFiltro(e.target.value)}
            />
          </div>
        </div>
        {error ? (
          <p className="meta mensajes-lista__nota">{error}</p>
        ) : chats === null ? (
          <p className="meta mensajes-lista__nota">Cargando…</p>
        ) : chats.length === 0 ? (
          <p className="meta mensajes-lista__nota">Aún no tienes conversaciones.</p>
        ) : visibles.length === 0 ? (
          <p className="meta mensajes-lista__nota">Ningún chat coincide con «{filtro.trim()}».</p>
        ) : (
          <ul className="mensajes-lista__items" ref={listaChatsRef}>
            {visibles.map((c) => (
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
                      <span className="chat-fila__fecha">{hora(c.ultimaVez)}</span>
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
