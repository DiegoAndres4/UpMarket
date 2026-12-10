import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { Avatar } from './Avatar'
import { api } from '../lib/api'
import { haceCuantoMensaje } from '../lib/formato'
import { mostrarNotificacion, prepararNotificaciones } from '../lib/notificaciones'
import { preferenciaNotificaciones, pushActivo, sincronizarPush } from '../lib/push'
import type { Chat } from '../lib/tipos'

/** Mismo ritmo que el contador de no leídos de la barra. */
const INTERVALO = 15_000
/** Avisos visibles a la vez; los más viejos ceden su lugar. */
const MAXIMOS = 4

type Aviso = {
  conversacionId: number
  autor: string
  foto?: string | null
  texto: string
  enviadoEn: string
}

/**
 * Avisos de mensajes nuevos, en cualquier pantalla: una tarjeta con quién escribió, qué dijo y
 * hace cuánto, más el aviso del sistema si la pestaña queda en segundo plano. Montado una sola
 * vez en el Layout.
 */
export function NotificadorChat({ haySesion }: { haySesion: boolean }) {
  const { pathname } = useLocation()
  const [avisos, setAvisos] = useState<Aviso[]>([])
  // Solo sirve de latido: obliga a recalcular «hace cuánto» mientras los avisos sigan en pantalla.
  const [, latido] = useState(0)
  const previos = useRef<Map<number, number> | null>(null)
  const ruta = useRef(pathname)
  ruta.current = pathname

  useEffect(() => {
    void prepararNotificaciones()
    if (haySesion) void sincronizarPush()
  }, [haySesion])

  useEffect(() => {
    if (!avisos.length) return
    const id = window.setInterval(() => latido((n) => n + 1), INTERVALO)
    return () => window.clearInterval(id)
  }, [avisos.length])

  useEffect(() => {
    if (!haySesion) {
      previos.current = null
      setAvisos([])
      return
    }
    let vivo = true

    async function revisar() {
      try {
        const lista = await api<Chat[]>('GET', '/api/conversaciones')
        if (!vivo) return
        const anterior = previos.current
        const siguiente = new Map<number, number>()
        for (const chat of lista) {
          const sinLeer = Number(chat.sinLeer) || 0
          siguiente.set(chat.id, sinLeer)
          if (!anterior || sinLeer <= (anterior.get(chat.id) ?? 0)) continue
          // Lo que se está leyendo en pantalla no se anuncia.
          if (document.visibilityState === 'visible' && ruta.current === `/mensajes/${chat.id}`) continue
          const texto = chat.ultimoMensaje || 'Imagen'
          // Con Web Push activo el aviso del sistema lo manda el backend; aquí no se duplica.
          // Si el usuario desactivó los avisos, tampoco se muestra el local.
          if (!pushActivo() && preferenciaNotificaciones() !== 'desactivado') {
            void mostrarNotificacion(chat.interlocutor, {
              body: `${texto} · ${haceCuantoMensaje(chat.ultimaVez)}`,
              tag: `chat-${chat.id}`,
              icon: '/favicon-upmarket.png',
              data: { conversacionId: chat.id },
            })
          }
          const nuevo: Aviso = {
            conversacionId: chat.id,
            autor: chat.interlocutor,
            foto: chat.interlocutorFoto,
            texto,
            enviadoEn: chat.ultimaVez,
          }
          setAvisos((actuales) =>
            [nuevo, ...actuales.filter((a) => a.conversacionId !== chat.id)].slice(0, MAXIMOS),
          )
        }
        previos.current = siguiente
      } catch {
        /* el siguiente ciclo reintenta */
      }
    }

    void revisar()
    const id = window.setInterval(revisar, INTERVALO)
    return () => {
      vivo = false
      window.clearInterval(id)
    }
  }, [haySesion])

  // Al abrir la conversación, su aviso ya no tiene sentido.
  useEffect(() => {
    const deLaRuta = /^\/mensajes\/(\d+)$/.exec(pathname)?.[1]
    if (!deLaRuta) return
    setAvisos((actuales) => actuales.filter((a) => String(a.conversacionId) !== deLaRuta))
  }, [pathname])

  if (!haySesion || !avisos.length) return null

  return createPortal(
    <section className="notificador-chat" aria-label="Mensajes nuevos" aria-live="polite">
      {avisos.map((aviso) => (
        <div className="notificacion-chat" key={aviso.conversacionId}>
          <a
            className="notificacion-chat__enlace"
            href={'#/mensajes/' + aviso.conversacionId}
            onClick={() =>
              setAvisos((actuales) => actuales.filter((a) => a.conversacionId !== aviso.conversacionId))
            }
          >
            <Avatar url={aviso.foto} nombre={aviso.autor} alt={aviso.autor} />
            <span className="notificacion-chat__cuerpo">
              <span className="notificacion-chat__cab">
                <strong className="notificacion-chat__autor">{aviso.autor}</strong>
                <span className="notificacion-chat__tiempo">{haceCuantoMensaje(aviso.enviadoEn)}</span>
              </span>
              <span className="notificacion-chat__texto">{aviso.texto}</span>
            </span>
          </a>
          <button
            type="button"
            className="notificacion-chat__cerrar"
            aria-label={'Descartar aviso de ' + aviso.autor}
            onClick={() =>
              setAvisos((actuales) => actuales.filter((a) => a.conversacionId !== aviso.conversacionId))
            }
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      ))}
    </section>,
    document.body,
  )
}
