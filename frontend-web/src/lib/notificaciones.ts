/** Notificaciones del navegador para los mensajes nuevos del chat interno. */

export type EstadoNotificaciones = 'no-soportado' | NotificationPermission

/** Estado actual del permiso, sin pedirlo. */
export function estadoNotificaciones(): EstadoNotificaciones {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'no-soportado'
  return Notification.permission
}

async function registrarServicio(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null
  try {
    return await navigator.serviceWorker.register('/sw.js')
  } catch {
    return null
  }
}

/** Deja el service worker listo para mostrar avisos en Android, donde `new Notification` no existe. */
export async function prepararNotificaciones(): Promise<void> {
  if (estadoNotificaciones() !== 'granted') return
  await registrarServicio()
}

/** Pide el permiso (solo desde un gesto del usuario) y, si se concede, registra el service worker. */
export async function pedirPermisoNotificaciones(): Promise<EstadoNotificaciones> {
  if (estadoNotificaciones() === 'no-soportado') return 'no-soportado'
  let permiso = Notification.permission
  if (permiso === 'default') {
    try {
      permiso = await Notification.requestPermission()
    } catch {
      return Notification.permission
    }
  }
  if (permiso === 'granted') await registrarServicio()
  return permiso
}

/**
 * Muestra un aviso del sistema si la pestaña está en segundo plano y hay permiso. En escritorio
 * funciona con `new Notification`; en Android solo con el service worker. Si ninguno está
 * disponible no hace nada: el aviso dentro de la aplicación sigue apareciendo.
 */
export async function mostrarNotificacion(
  titulo: string,
  opciones: NotificationOptions & { data?: { conversacionId?: number } },
): Promise<void> {
  if (estadoNotificaciones() !== 'granted') return
  if (typeof document !== 'undefined' && !document.hidden) return

  if ('serviceWorker' in navigator) {
    try {
      const registro =
        (await navigator.serviceWorker.getRegistration()) ?? (await registrarServicio())
      if (registro?.active) {
        await registro.showNotification(titulo, opciones)
        return
      }
    } catch {
      /* cae al constructor clásico */
    }
  }

  try {
    const aviso = new Notification(titulo, opciones)
    aviso.onclick = () => {
      window.focus()
      const id = opciones.data?.conversacionId
      window.location.hash = id ? `/mensajes/${id}` : '/mensajes'
      aviso.close()
    }
  } catch {
    /* navegador móvil sin constructor directo */
  }
}
