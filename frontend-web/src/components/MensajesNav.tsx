import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { api, leerSesion } from '../lib/api'
import { Icono } from './Icono'

const ICONO_MENSAJES = 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z'
const INTERVALO_NO_LEIDOS = 15000

/** Icono de Mensajes de la barra con contador de no leídos (sondeo cada 15 s). */
export function MensajesNav() {
  const { pathname } = useLocation()
  const [noLeidos, setNoLeidos] = useState(0)

  useEffect(() => {
    let vivo = true
    async function actualizar() {
      if (!leerSesion()) {
        if (vivo) setNoLeidos(0)
        return
      }
      try {
        const { total } = await api<{ total: number }>('GET', '/api/conversaciones/no-leidos')
        if (vivo) setNoLeidos(Number(total) || 0)
      } catch {
        /* conserva el último valor conocido */
      }
    }
    void actualizar()
    const id = window.setInterval(actualizar, INTERVALO_NO_LEIDOS)
    return () => {
      vivo = false
      window.clearInterval(id)
    }
  }, [])

  const activo = pathname === '/mensajes' || pathname.startsWith('/mensajes/')
  return (
    <a
      className={'nav-icono' + (activo ? ' activo' : '')}
      href="#/mensajes"
      title="Mensajes"
      aria-label={noLeidos > 0 ? `Mensajes, ${noLeidos} sin leer` : 'Mensajes'}
    >
      <span className="nav-icono__icono">
        <Icono d={ICONO_MENSAJES} tamano={20} />
        {noLeidos > 0 && (
          <span className="nav-icono__badge" aria-hidden="true">
            {noLeidos > 9 ? '9+' : noLeidos}
          </span>
        )}
      </span>
      <span className="nav-icono__texto">Mensajes</span>
    </a>
  )
}
