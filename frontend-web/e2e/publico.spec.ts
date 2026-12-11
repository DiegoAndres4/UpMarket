import { test, expect } from '@playwright/test'
import { fakeToken, mockApi, seedSesion } from './helpers'

test('landing pública sin sesión', async ({ page }) => {
  await mockApi(page, (method, url) => {
    if (url.pathname === '/api/publico/cartelera') {
      return {
        body: [
          {
            id: 1,
            titulo: 'Libro de Cálculo',
            precio: 25000,
            categoria: 'Libros',
            estadoArticulo: 'USADO',
            fotoUrl: null,
          },
          {
            id: 2,
            titulo: 'Portátil',
            precio: 900000,
            categoria: 'Tecnología',
            estadoArticulo: 'NUEVO',
            fotoUrl: null,
          },
        ],
      }
    }
    if (url.pathname === '/api/publico/categorias') return { body: ['Libros', 'Tecnología'] }
    if (url.pathname === '/api/conversaciones/no-leidos') return { body: { total: 0 } }
    return { body: {} }
  })

  await page.goto('/#/')
  await expect(page.getByRole('heading', { name: 'La cartelera de la sede.' })).toBeVisible()
  await expect(page.getByText('Libro de Cálculo')).toBeVisible()
  await expect(page.getByText('Portátil')).toBeVisible()
  // El buscador y las categorías viven en el header (sin duplicar en la portada).
  await expect(page.locator('#q-nav')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Categorías' })).toBeVisible()
})

test('en móvil, Ingresar y Crear cuenta quedan junto a la marca y el tema, sin menú hamburguesa', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await mockApi(page, (method, url) => {
    if (url.pathname === '/api/publico/cartelera') return { body: [] }
    if (url.pathname === '/api/conversaciones/no-leidos') return { body: { total: 0 } }
    return { body: {} }
  })

  await page.goto('/#/')
  const header = page.locator('header.barra')
  const ingresar = header.getByRole('link', { name: 'Ingresar' })
  const crear = header.getByRole('link', { name: 'Crear cuenta' })
  const tema = header.getByRole('button', { name: /Cambiar a modo/ })

  await expect(ingresar).toBeVisible()
  await expect(crear).toBeVisible()
  await expect(tema).toBeVisible()
  await expect(page.getByRole('button', { name: 'Abrir menú' })).toHaveCount(0)

  const marca = await header.getByRole('link', { name: 'UPMarket' }).boundingBox()
  const cajaIngresar = await ingresar.boundingBox()
  const cajaCrear = await crear.boundingBox()
  const cajaTema = await tema.boundingBox()
  expect(marca!.x).toBeLessThan(cajaIngresar!.x)
  expect(cajaIngresar!.x).toBeLessThan(cajaCrear!.x)
  expect(cajaCrear!.x).toBeLessThan(cajaTema!.x)
  expect(cajaTema!.width).toBeLessThanOrEqual(40)
  // Los accesos quedan pegados al botón de tema, no junto a la marca.
  expect(cajaTema!.x - (cajaCrear!.x + cajaCrear!.width)).toBeLessThanOrEqual(8)
})

test('login renderiza y oculta la barra', async ({ page }) => {
  await mockApi(page, () => ({ body: {} }))
  await page.goto('/#/login')
  await expect(page.getByRole('heading', { name: 'Ingresar a UPMarket' })).toBeVisible()
  await expect(page.locator('header.barra')).toBeHidden()
})

test('sin sesión, /mias redirige a login', async ({ page }) => {
  await mockApi(page, () => ({ body: {} }))
  await page.goto('/#/mias')
  await expect(page.getByRole('heading', { name: 'Ingresar a UPMarket' })).toBeVisible()
  await expect(page).toHaveURL(/#\/login/)
})

test('login exitoso navega al catálogo', async ({ page }) => {
  await mockApi(page, (method, url) => {
    if (url.pathname === '/api/auth/login' && method === 'POST') {
      return { body: { token: fakeToken('ana@x.co') } }
    }
    if (url.pathname === '/api/perfil' && method === 'GET') {
      return { body: { usuario: 'ana@x.co', nombre: 'Ana', telefono: null, fotoUrl: null } }
    }
    if (url.pathname === '/api/publicaciones') return { body: [] }
    if (url.pathname === '/api/categorias') return { body: [] }
    if (url.pathname === '/api/conversaciones/no-leidos') return { body: { total: 0 } }
    return { body: {} }
  })

  await page.goto('/#/login')
  await page.locator('#correo').fill('ana@x.co')
  await page.locator('#clave').fill('secret123')
  await page.getByRole('button', { name: 'Ingresar' }).click()
  await expect(page.getByRole('heading', { name: 'Catálogo' })).toBeVisible()
})

test('el registro rechaza un celular ya registrado', async ({ page }) => {
  let registroLlamado = false
  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url())
    if (url.pathname === '/api/publico/telefono-disponible') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ disponible: false }),
      })
      return
    }
    if (url.pathname === '/api/auth/register') {
      registroLlamado = true
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{}' })
      return
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{}' })
  })

  await page.goto('/#/registro')
  await page.locator('#nombre').fill('Ana')
  await page.locator('#correo').fill('ana@unipamplona.edu.co')
  await page.locator('#clave').fill('secret123')
  await page.locator('#clave2').fill('secret123')
  await page.locator('#tel').fill('3001234567')
  await page.getByRole('button', { name: 'Crear cuenta' }).click()

  await expect(page.getByText('Ese celular ya está registrado en otra cuenta.')).toBeVisible()
  expect(registroLlamado).toBe(false)
})
