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

  test('el mensaje sugerido de una publicación se ve completo en la barra', async ({ page }) => {
    const HILO = {
      id: 5,
      interlocutorUsuario: 'carlos@x.co',
      interlocutor: 'Carlos',
      interlocutorFoto: null,
      ultimoMensaje: '',
      ultimaVez: AHORA,
      sinLeer: 0,
      interlocutorEnLinea: true,
      interlocutorUltimaConexion: AHORA,
    }
    await mockApi(page, (method, url) => {
      if (url.pathname === '/api/publicaciones/1') {
        return {
          body: {
            id: 1,
            titulo: 'Bicicleta',
            descripcion: 'Muy buena',
            precio: 300000,
            categoria: 'Otros',
            vendedor: 'carlos@x.co',
            estadoPublicacion: 'DISPONIBLE',
            estadoArticulo: 'USADO',
            estadoPago: 'APROBADO',
            publicadaEn: AHORA,
            fotos: [],
          },
        }
      }
      if (url.pathname === '/api/publicaciones/1/conversacion' && method === 'POST') {
        return { body: { id: HILO.id } }
      }
      if (url.pathname === '/api/perfil/publico') return { body: { nombre: 'Carlos', fotoUrl: null } }
      if (url.pathname.endsWith('/resenas')) return { body: { promedio: 0, total: 0, resenas: [] } }
      if (url.pathname === '/api/conversaciones') return { body: [HILO] }
      if (url.pathname === '/api/conversaciones/5/mensajes' && method === 'GET') return { body: [] }
      if (url.pathname === '/api/conversaciones/5/leido') return { body: { marcados: 0 } }
      if (url.pathname === '/api/conversaciones/no-leidos') return { body: { total: 0 } }
      return { body: {} }
    })

    // En escritorio el mensaje puede caber en una línea; en celular se parte y se recortaba.
    for (const ancho of [1280, 390]) {
      await page.setViewportSize({ width: ancho, height: 800 })
      await page.goto('/#/p/1')
      await page.getByRole('button', { name: 'Escribir al vendedor' }).click()

      const campo = page.getByRole('textbox', { name: 'Mensaje' })
      await expect(campo).toHaveValue(/Hola, me interesa tu producto: Bicicleta/)
      // La barra crece con el mensaje: nada de texto recortado dentro del campo.
      const medidas = await campo.evaluate((el: HTMLTextAreaElement) => ({
        visible: el.clientHeight,
        contenido: el.scrollHeight,
      }))
      expect(medidas.contenido, `ancho ${ancho}`).toBeGreaterThan(0)
      expect(medidas.visible, `ancho ${ancho}`).toBeGreaterThanOrEqual(medidas.contenido - 1)
    }
  })
})
