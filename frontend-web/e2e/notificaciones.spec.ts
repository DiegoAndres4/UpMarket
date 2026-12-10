import { test, expect } from '@playwright/test'
import { mockApi, seedSesion } from './helpers'

/** Aviso de mensaje nuevo: quién escribió, qué dijo y hace cuánto, en vivo. */
test.describe('notificaciones del chat', () => {
  test('muestra autor, mensaje y «ahora», y luego «1 min» sin repetirse', async ({ page }) => {
    await page.clock.install()
    await seedSesion(page)
    const enviadoEn = new Date().toISOString()
    let sinLeer = 0
    let ultimoMensaje = 'Hola'

    await mockApi(page, (method, url) => {
      if (url.pathname === '/api/conversaciones') {
        return {
          body: [
            {
              id: 7,
              interlocutorUsuario: 'carlos@x.co',
              interlocutor: 'Carlos',
              interlocutorFoto: null,
              ultimoMensaje,
              ultimaVez: enviadoEn,
              sinLeer,
              interlocutorEnLinea: false,
              interlocutorUltimaConexion: enviadoEn,
            },
          ],
        }
      }
      if (url.pathname === '/api/conversaciones/no-leidos') return { body: { total: sinLeer } }
      return { body: {} }
    })

    await page.goto('/#/mensajes')
    // La semilla del notificador ocurre en la primera lectura; después llega el mensaje nuevo.
    await expect(page.getByText('Carlos')).toBeVisible()
    await page.waitForTimeout(300)

    sinLeer = 1
    ultimoMensaje = '¿Sigue disponible?'
    await page.clock.runFor(16_000)

    const region = page.getByRole('region', { name: 'Mensajes nuevos' })
    await expect(region.getByText('Carlos')).toBeVisible()
    await expect(region.getByText('¿Sigue disponible?')).toBeVisible()
    await expect(region.getByText('ahora')).toBeVisible()

    // El tiempo transcurrido se refresca solo y el aviso no se duplica.
    await page.clock.runFor(60_000)
    await expect(region.getByText('1 min')).toBeVisible()
    await expect(region.getByText('¿Sigue disponible?')).toHaveCount(1)
  })

  test('sin claves VAPID activa los avisos de la app sin romper', async ({ page, context }) => {
    await context.grantPermissions(['notifications'], { origin: 'http://localhost:5199' })
    await seedSesion(page)
    await mockApi(page, (method, url) => {
      if (url.pathname === '/api/conversaciones') return { body: [] }
      if (url.pathname === '/api/conversaciones/no-leidos') return { body: { total: 0 } }
      if (url.pathname === '/api/push/clave') return { body: { clavePublica: '' } }
      return { body: {} }
    })

    await page.goto('/#/mensajes')
    await page.getByRole('button', { name: /Activar notificaciones/ }).click()

    await expect(
      page.getByText('Avisos dentro de la app activados; el push del sistema no está configurado'),
    ).toBeVisible()
  })

  test('pulsar «Activadas» desactiva los avisos y no se reactivan solos', async ({ page, context }) => {
    await context.grantPermissions(['notifications'], { origin: 'http://localhost:5199' })
    await seedSesion(page)
    await page.addInitScript(() => {
      localStorage.setItem('upmarket.pushActivo', '1')
    })
    await mockApi(page, (method, url) => {
      if (url.pathname === '/api/conversaciones') return { body: [] }
      if (url.pathname === '/api/conversaciones/no-leidos') return { body: { total: 0 } }
      return { body: {} }
    })

    await page.goto('/#/mensajes')
    await page.getByRole('button', { name: /Activadas/ }).click()

    await expect(page.getByText('Notificaciones desactivadas')).toBeVisible()
    await expect(page.getByRole('button', { name: /Activar notificaciones/ })).toBeVisible()
    expect(
      await page.evaluate(() => localStorage.getItem('upmarket.notificaciones')),
    ).toBe('desactivado')
  })
})
