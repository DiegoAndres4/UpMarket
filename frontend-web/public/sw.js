/* Service worker de UPMarket: muestra los avisos del chat que llegan por Web Push y los abre al
   tocarlos. Sin caché ni intercepción de red: no cambia cómo se sirve la aplicación. */
self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

/* El backend envía { titulo, cuerpo, conversacionId }. Si la app está visible y con el foco, no se
   muestra la notificación del sistema: la tarjeta dentro de la app ya avisa sin duplicar. */
self.addEventListener('push', (event) => {
  let datos = {}
  try {
    datos = event.data ? event.data.json() : {}
  } catch {
    datos = { cuerpo: event.data ? event.data.text() : '' }
  }
  event.waitUntil(
    (async () => {
      const ventanas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      const appVisible = ventanas.some(
        (ventana) => ventana.visibilityState === 'visible' && ventana.focused,
      )
      // Sin sesión el aviso es genérico: la app no puede mostrar su tarjeta, así que se muestra
      // aunque el inicio de sesión esté visible.
      if (appVisible && !datos.sinSesion) return
      await self.registration.showNotification(datos.titulo || 'UPMarket', {
        body: datos.cuerpo || 'Tienes un mensaje nuevo',
        tag: 'chat-' + (datos.conversacionId || 'nuevo'),
        icon: '/favicon-upmarket.png',
        badge: '/favicon-upmarket.png',
        data: { conversacionId: datos.conversacionId },
      })
    })(),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const datos = event.notification.data || {}
  const destino = datos.conversacionId ? '/#/mensajes/' + datos.conversacionId : '/#/mensajes'
  event.waitUntil(
    (async () => {
      const ventanas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      for (const ventana of ventanas) {
        if ('focus' in ventana) {
          await ventana.focus()
          if ('navigate' in ventana) await ventana.navigate(destino)
          return
        }
      }
      if (self.clients.openWindow) await self.clients.openWindow(destino)
    })(),
  )
})
