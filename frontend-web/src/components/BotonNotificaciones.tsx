import { useEffect, useState } from 'react'
import { Bell, BellOff } from 'lucide-react'
import { aviso } from '../lib/aviso'
import { estadoNotificaciones } from '../lib/notificaciones'
import {
  activarPush,
  desactivarPush,
  preferenciaNotificaciones,
  pushActivo,
  sincronizarPush,
} from '../lib/push'
import type { EstadoNotificaciones } from '../lib/notificaciones'

/**
 * Botón para activar o desactivar los avisos del sistema. La elección se recuerda: al volver a
 * entrar se reactivan solos si el navegador conserva el permiso. El aviso dentro de la app funciona
 * siempre, con permiso o sin él.
 */
export function BotonNotificaciones() {
  const [estado, setEstado] = useState<EstadoNotificaciones>(() => estadoNotificaciones())
  const [activo, setActivo] = useState(() => pushActivo())
  const [ocupado, setOcupado] = useState(false)

  // Si ya los había activado, se vuelven a registrar sin pedir nada al entrar.
  useEffect(() => {
    if (preferenciaNotificaciones() !== 'activado' || estadoNotificaciones() !== 'granted') return
    let vivo = true
    void sincronizarPush().then((quedoActivo) => {
      if (!vivo) return
      setEstado(estadoNotificaciones())
      setActivo(quedoActivo)
    })
    return () => {
      vivo = false
    }
  }, [])

  if (estado === 'no-soportado') return null
  if (estado === 'denied') {
    return (
      <span className="mensajes-lista__notificaciones" title="El navegador bloqueó los avisos del sistema">
        <BellOff size={15} aria-hidden="true" /> Bloqueadas
      </span>
    )
  }
  if (estado === 'granted' && activo) {
    return (
      <button
        type="button"
        className="mensajes-lista__notificaciones activo"
        title="Desactivar notificaciones"
        aria-pressed="true"
        aria-busy={ocupado}
        disabled={ocupado}
        onClick={async () => {
          setOcupado(true)
          try {
            await desactivarPush()
            setEstado(estadoNotificaciones())
            setActivo(false)
            aviso('Notificaciones desactivadas')
          } finally {
            setOcupado(false)
          }
        }}
      >
        <Bell size={15} aria-hidden="true" /> Activadas
      </button>
    )
  }
  return (
    <button
      type="button"
      className="mensajes-lista__notificaciones"
      aria-pressed="false"
      aria-busy={ocupado}
      disabled={ocupado}
      onClick={async () => {
        setOcupado(true)
        try {
          const resultado = await activarPush()
          setEstado(estadoNotificaciones())
          setActivo(pushActivo())
          if (resultado === 'activo') aviso('Notificaciones activadas')
          else if (resultado === 'sin-servidor')
            aviso('Avisos dentro de la app activados; el push del sistema no está configurado')
          else if (resultado === 'sin-permiso') aviso('El navegador no dio permiso para las notificaciones', true)
          else if (resultado === 'error-push')
            aviso('Este navegador no pudo activar el push; los avisos dentro de la app siguen activos', true)
          else aviso('Este navegador no admite avisos del sistema', true)
        } finally {
          setOcupado(false)
        }
      }}
    >
      <Bell size={15} aria-hidden="true" /> Activar notificaciones
    </button>
  )
}
