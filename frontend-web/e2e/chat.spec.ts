import { test, expect } from '@playwright/test'
import { mockApi, seedSesion } from './helpers'

const AHORA = '2026-12-05T12:00:00Z'
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])

/** El chat con imágenes: subir una y enviarla con Enter desde la barra. */
test.describe('chat', () => {
  test.beforeEach(async ({ page }) => {
    await seedSesion(page)
  })

  test('al subir una imagen, Enter la envía sin tocar el botón', async ({ page }) => {
    await mockApi(page, (method, url) => {
      if (url.pathname === '/api/conversaciones') {
        return {
          body: [
            {
              id: 1,
              interlocutorUsuario: 'carlos@x.co',
              interlocutor: 'Carlos',
              interlocutorFoto: null,
              ultimoMensaje: 'Hola',
              ultimaVez: AHORA,
              sinLeer: 0,
              interlocutorEnLinea: true,
              interlocutorUltimaConexion: AHORA,
            },
          ],
        }
      }
      if (url.pathname === '/api/conversaciones/1/mensajes' && method === 'GET') return { body: [] }
      if (url.pathname === '/api/conversaciones/1/leido') return { body: { marcados: 0 } }
      if (url.pathname === '/api/fotos' && method === 'POST') {
        return { status: 201, body: { url: '/api/fotos/foto.png', tipo: 'image/png', tamanoBytes: 12 } }
      }
      if (url.pathname === '/api/conversaciones/1/mensajes' && method === 'POST') {
        return {
          body: { id: 9, cuerpo: '', adjunto: '/api/fotos/foto.png', enviadoEn: AHORA, mio: true, leido: false },
        }
      }
      if (url.pathname === '/api/conversaciones/no-leidos') return { body: { total: 0 } }
      return { body: {} }
    })

    await page.goto('/#/mensajes/1')
    const campo = page.getByRole('textbox', { name: 'Mensaje' })
    await expect(campo).toBeVisible()

    const [selector] = await Promise.all([
      page.waitForEvent('filechooser'),
      page.getByLabel('Adjuntar imagen').click(),
    ])
    await selector.setFiles({ name: 'foto.png', mimeType: 'image/png', buffer: PNG })

    await expect(page.getByText('Imagen lista para enviar')).toBeVisible()
    // El foco vuelve al campo: Enter dispara el envío aunque el mensaje no lleve texto.
    await expect(campo).toBeFocused()

    const envio = page.waitForRequest(
      (r) => r.url().includes('/api/conversaciones/1/mensajes') && r.method() === 'POST',
    )
    await page.keyboard.press('Enter')

    expect((await envio).postDataJSON()).toEqual({ cuerpo: '', adjunto: '/api/fotos/foto.png' })
    await expect(page.getByRole('button', { name: 'Ampliar la imagen del mensaje' })).toBeVisible()
  })
})
