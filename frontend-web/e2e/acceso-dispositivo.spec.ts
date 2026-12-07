import { test, expect } from '@playwright/test'
import { fakeToken, mockApi } from './helpers'

function catalogo(handler?: (method: string, url: URL) => unknown) {
  return (method: string, url: URL) => {
    const propio = handler?.(method, url)
    if (propio) return propio as { body: unknown }
    if (url.pathname === '/api/perfil') {
      return { body: { usuario: 'ana@x.co', nombre: 'Ana', telefono: null, fotoUrl: null } }
    }
    if (url.pathname === '/api/publicaciones') return { body: [] }
    if (url.pathname === '/api/categorias') return { body: [] }
    if (url.pathname === '/api/conversaciones/no-leidos') return { body: { total: 0 } }
    return { body: {} }
  }
}

test('login desde otro dispositivo pide el código, lo envía y entra', async ({ page }) => {
  await mockApi(
    page,
    catalogo((method, url) => {
      if (url.pathname === '/api/auth/login' && method === 'POST') {
        return { status: 202, body: { requiereCodigo: true, challengeId: 'reto-123' } }
      }
      if (url.pathname === '/api/auth/login/verificar-dispositivo' && method === 'POST') {
        return { body: { token: fakeToken('ana@x.co') } }
      }
    }),
  )

  await page.goto('/#/login')
  await page.locator('#correo').fill('ana@x.co')
  await page.locator('#clave').fill('secret123')
  await page.getByRole('button', { name: 'Ingresar' }).click()

  await expect(page.getByRole('heading', { name: 'Verifica tu acceso' })).toBeVisible()
  await expect(page.locator('#codigo-acceso')).toBeVisible()
  await page.locator('#codigo-acceso').fill('123456')
  await page.getByRole('button', { name: 'Verificar código' }).click()

  await expect(page.getByRole('heading', { name: 'Catálogo' })).toBeVisible()
})

test('el código incorrecto muestra el error y deja reintentar', async ({ page }) => {
  await mockApi(
    page,
    catalogo((method, url) => {
      if (url.pathname === '/api/auth/login' && method === 'POST') {
        return { status: 202, body: { requiereCodigo: true, challengeId: 'reto-123' } }
      }
      if (url.pathname === '/api/auth/login/verificar-dispositivo' && method === 'POST') {
        return {
          status: 400,
          body: { code: 'CODIGO_INVALIDO', mensaje: 'El codigo no es correcto' },
        }
      }
    }),
  )

  await page.goto('/#/login')
  await page.locator('#correo').fill('ana@x.co')
  await page.locator('#clave').fill('secret123')
  await page.getByRole('button', { name: 'Ingresar' }).click()
  await page.locator('#codigo-acceso').fill('000000')
  await page.getByRole('button', { name: 'Verificar código' }).click()

  await expect(page.getByText('El código no es correcto.')).toBeVisible()
  await expect(page.locator('#codigo-acceso')).toBeVisible()
})

test('el código vencido vuelve a las credenciales', async ({ page }) => {
  await mockApi(
    page,
    catalogo((method, url) => {
      if (url.pathname === '/api/auth/login' && method === 'POST') {
        return { status: 202, body: { requiereCodigo: true, challengeId: 'reto-123' } }
      }
      if (url.pathname === '/api/auth/login/verificar-dispositivo' && method === 'POST') {
        return {
          status: 400,
          body: { code: 'CODIGO_EXPIRADO', mensaje: 'El codigo ha expirado' },
        }
      }
    }),
  )

  await page.goto('/#/login')
  await page.locator('#correo').fill('ana@x.co')
  await page.locator('#clave').fill('secret123')
  await page.getByRole('button', { name: 'Ingresar' }).click()
  await page.locator('#codigo-acceso').fill('123456')
  await page.getByRole('button', { name: 'Verificar código' }).click()

  await expect(page.getByRole('heading', { name: 'Ingresar a UPMarket' })).toBeVisible()
  await expect(page.getByText('El código venció. Vuelve a ingresar.')).toBeVisible()
})

test('el login envía un deviceId estable', async ({ page }) => {
  await mockApi(page, catalogo())
  let enviado: { deviceId?: string } | null = null
  await page.route('**/api/auth/login', async (route) => {
    enviado = JSON.parse(route.request().postData() || '{}') as { deviceId?: string }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ token: fakeToken('ana@x.co') }),
    })
  })

  await page.goto('/#/login')
  await page.locator('#correo').fill('ana@x.co')
  await page.locator('#clave').fill('secret123')
  await page.getByRole('button', { name: 'Ingresar' }).click()
  await expect(page.getByRole('heading', { name: 'Catálogo' })).toBeVisible()

  expect(enviado).not.toBeNull()
  expect(typeof enviado!.deviceId).toBe('string')
  expect(enviado!.deviceId!.length).toBeGreaterThanOrEqual(8)
})

test('al volver desde el código se conservan las credenciales', async ({ page }) => {
  await mockApi(
    page,
    catalogo((method, url) => {
      if (url.pathname === '/api/auth/login' && method === 'POST') {
        return { status: 202, body: { requiereCodigo: true, challengeId: 'reto-123' } }
      }
    }),
  )

  await page.goto('/#/login')
  await page.locator('#correo').fill('ana@x.co')
  await page.locator('#clave').fill('secret123')
  await page.getByRole('button', { name: 'Ingresar' }).click()
  await page.getByRole('link', { name: 'Volver a ingresar' }).click()

  await expect(page.getByRole('heading', { name: 'Ingresar a UPMarket' })).toBeVisible()
  await expect(page.locator('#correo')).toHaveValue('ana@x.co')
})
