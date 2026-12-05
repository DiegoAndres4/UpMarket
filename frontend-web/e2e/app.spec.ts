import { test, expect } from '@playwright/test'
import { mockApi, seedSesion } from './helpers'

test.describe('con sesión', () => {
  test.beforeEach(async ({ page }) => {
    await seedSesion(page, 'ana@unipamplona.edu.co')
  })

  test('catálogo muestra publicaciones', async ({ page }) => {
    await mockApi(page, (method, url) => {
      if (url.pathname === '/api/publicaciones') {
        return {
          body: [
            {
              id: 1,
              titulo: 'Bicicleta',
              precio: 300000,
              categoria: 'Otros',
              vendedor: 'carlos@x.co',
              estadoPublicacion: 'DISPONIBLE',
              estadoArticulo: 'USADO',
              publicadaEn: '2026-01-01T00:00:00Z',
              fotos: [],
            },
          ],
        }
      }
      if (url.pathname === '/api/categorias') return { body: [{ id: 1, nombre: 'Otros' }] }
      if (url.pathname === '/api/conversaciones/no-leidos') return { body: { total: 0 } }
      return { body: {} }
    })

    await page.goto('/#/')
    await expect(page.getByRole('heading', { name: 'Catálogo' })).toBeVisible()
    await expect(page.getByText('Bicicleta')).toBeVisible()
    await expect(page.getByText('1 publicación')).toBeVisible()
  })

  test('detalle muestra datos y ofrece escribir al vendedor', async ({ page }) => {
    await mockApi(page, (method, url) => {
      if (url.pathname === '/api/publicaciones/1') {
        return {
          body: {
            id: 1,
            titulo: 'Bicicleta',
            descripcion: 'Muy buena, poco uso',
            precio: 300000,
            categoria: 'Otros',
            vendedor: 'carlos@x.co',
            estadoPublicacion: 'DISPONIBLE',
            estadoArticulo: 'USADO',
            estadoPago: 'APROBADO',
            publicadaEn: '2026-01-01T00:00:00Z',
            fotos: [{ url: '/api/fotos/a.png' }],
          },
        }
      }
      if (url.pathname === '/api/perfil/publico') {
        return { body: { nombre: 'Carlos', fotoUrl: null } }
      }
      if (url.pathname.endsWith('/resenas')) {
        return { body: { promedio: 0, total: 0, resenas: [] } }
      }
      if (url.pathname === '/api/conversaciones/no-leidos') return { body: { total: 0 } }
      return { body: {} }
    })

    await page.goto('/#/p/1')
    await expect(page.getByRole('heading', { name: 'Bicicleta' })).toBeVisible()
    await expect(page.getByText('Muy buena, poco uso')).toBeVisible()

    await expect(page.getByRole('button', { name: 'Escribir al vendedor' })).toBeVisible()
    // El contacto directo se retiró: el chat interno lo reemplaza.
    await expect(
      page.getByRole('button', { name: 'Ver WhatsApp o correo del vendedor' }),
    ).toHaveCount(0)
  })

  test('formulario de publicar renderiza', async ({ page }) => {
    await mockApi(page, (method, url) => {
      if (url.pathname === '/api/categorias') return { body: [{ id: 1, nombre: 'Libros' }] }
      if (url.pathname === '/api/perfil') {
        return { body: { usuario: 'ana@unipamplona.edu.co', nombre: 'Ana', telefono: null, fotoUrl: null } }
      }
      if (url.pathname === '/api/conversaciones/no-leidos') return { body: { total: 0 } }
      return { body: {} }
    })

    await page.goto('/#/publicar')
    await expect(page.getByRole('heading', { name: 'Publicar un artículo' })).toBeVisible()
    await expect(page.locator('#t')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Publicar' })).toBeVisible()
  })

  test('publicar exige al menos una foto', async ({ page }) => {
    await mockApi(page, (method, url) => {
      if (url.pathname === '/api/categorias') return { body: [{ id: 1, nombre: 'Libros' }] }
      if (url.pathname === '/api/perfil') {
        return { body: { usuario: 'ana@unipamplona.edu.co', nombre: 'Ana', telefono: null, fotoUrl: null } }
      }
      if (url.pathname === '/api/conversaciones/no-leidos') return { body: { total: 0 } }
      return { body: {} }
    })

    const creaciones: unknown[] = []
    page.on('request', (req) => {
      if (req.method() === 'POST' && new URL(req.url()).pathname === '/api/publicaciones') {
        creaciones.push(req.postDataJSON())
      }
    })

    await page.goto('/#/publicar')
    await page.locator('#t').fill('Bicicleta')
    await page.locator('#d').fill('Buen estado, poco uso')
    await page.locator('#pr').fill('300000')
    await page.locator('#c').selectOption('Libros')
    await page.getByRole('button', { name: 'Publicar' }).click()

    await expect(page.locator('#error-publicar')).toHaveText('Sube al menos una foto para publicar')
    expect(creaciones).toHaveLength(0)
  })

  test('al editar y agregar una foto se conservan los datos de las fotos existentes', async ({ page }) => {
    await mockApi(page, (method, url) => {
      if (url.pathname === '/api/categorias') return { body: [{ id: 1, nombre: 'Libros' }] }
      if (url.pathname === '/api/publicaciones/1' && method === 'GET') {
        return {
          body: {
            id: 1,
            titulo: 'Álgebra de Baldor',
            descripcion: 'Buen estado, sin marcas',
            precio: 45000,
            categoria: 'Libros',
            vendedor: 'ana@unipamplona.edu.co',
            estadoPublicacion: 'DISPONIBLE',
            estadoArticulo: 'USADO',
            estadoPago: 'APROBADO',
            publicadaEn: '2026-01-01T00:00:00Z',
            fotos: [{ url: '/api/fotos/a.jpg', tipo: 'image/jpeg', tamanoBytes: 1234 }],
          },
        }
      }
      if (url.pathname === '/api/fotos' && method === 'POST') {
        return { body: { url: '/api/fotos/nueva.png', tipo: 'image/png', tamanoBytes: 2048 } }
      }
      if (url.pathname === '/api/perfil') {
        return { body: { usuario: 'ana@unipamplona.edu.co', nombre: 'Ana', telefono: null, fotoUrl: null } }
      }
      if (url.pathname === '/api/conversaciones/no-leidos') return { body: { total: 0 } }
      return { body: {} }
    })

    const ediciones: unknown[] = []
    page.on('request', (req) => {
      if (req.method() === 'PUT' && new URL(req.url()).pathname === '/api/publicaciones/1') {
        ediciones.push(req.postDataJSON())
      }
    })

    await page.goto('/#/editar/1')
    await expect(page.getByRole('heading', { name: 'Editar publicación' })).toBeVisible()

    await page.locator('#f').setInputFiles({
      name: 'nueva.png',
      mimeType: 'image/png',
      buffer: Buffer.from('png-de-prueba'),
    })
    await expect(page.getByText('2 de 5')).toBeVisible()

    await page.getByRole('button', { name: 'Guardar cambios' }).click()
    await expect.poll(() => ediciones.length).toBe(1)

    const cuerpo = ediciones[0] as { fotos: { url: string; tipo?: string; tamanoBytes?: number }[] }
    expect(cuerpo.fotos).toEqual([
      { url: '/api/fotos/a.jpg', tipo: 'image/jpeg', tamanoBytes: 1234 },
      { url: '/api/fotos/nueva.png', tipo: 'image/png', tamanoBytes: 2048 },
    ])
  })

  test('el icono de chats muestra la palabra Chats al lado', async ({ page }) => {
    await mockApi(page, (method, url) => {
      if (url.pathname === '/api/conversaciones/no-leidos') return { body: { total: 0 } }
      return { body: {} }
    })

    await page.goto('/#/')
    const enlace = page.locator('header').getByRole('link', { name: /Chats/ })
    await expect(enlace).toBeVisible()
    await expect(enlace).toHaveCSS('text-decoration-line', 'none')
    // Texto visible de verdad, no el «sr-only» de 1 px que solo leen los lectores de pantalla.
    const texto = enlace.getByText('Chats', { exact: true })
    const caja = await texto.boundingBox()
    expect(caja?.width ?? 0).toBeGreaterThan(20)
  })
})
