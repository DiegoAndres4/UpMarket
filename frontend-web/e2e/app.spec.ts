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

  test('detalle muestra datos y revela el contacto', async ({ page }) => {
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
      if (url.pathname === '/api/publicaciones/1/contacto') {
        return { body: { whatsapp: '3001234567', correo: 'carlos@x.co' } }
      }
      if (url.pathname === '/api/conversaciones/no-leidos') return { body: { total: 0 } }
      return { body: {} }
    })

    await page.goto('/#/p/1')
    await expect(page.getByRole('heading', { name: 'Bicicleta' })).toBeVisible()
    await expect(page.getByText('Muy buena, poco uso')).toBeVisible()

    const boton = page.getByRole('button', { name: 'Ver WhatsApp o correo del vendedor' })
    await expect(boton).toBeVisible()
    await boton.click()
    await expect(page.getByText('+57 300 123 4567')).toBeVisible()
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

  test('el icono de mensajes muestra la palabra Mensajes al lado', async ({ page }) => {
    await mockApi(page, (method, url) => {
      if (url.pathname === '/api/conversaciones/no-leidos') return { body: { total: 0 } }
      return { body: {} }
    })

    await page.goto('/#/')
    const enlace = page.locator('header').getByRole('link', { name: /Mensajes/ })
    await expect(enlace).toBeVisible()
    await expect(enlace).toHaveCSS('text-decoration-line', 'none')
    // Texto visible de verdad, no el «sr-only» de 1 px que solo leen los lectores de pantalla.
    const texto = enlace.getByText('Mensajes', { exact: true })
    const caja = await texto.boundingBox()
    expect(caja?.width ?? 0).toBeGreaterThan(20)
  })
})
