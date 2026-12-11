import { test, expect } from '@playwright/test'
import { mockApi } from './helpers'

test('el login enlaza a recuperar la contraseña', async ({ page }) => {
  await mockApi(page, () => ({ body: {} }))

  await page.goto('/#/login')
  await page.getByRole('link', { name: '¿Has olvidado tu contraseña?' }).click()

  await expect(page).toHaveURL(/#\/recuperar/)
  await expect(page.getByRole('heading', { name: 'Recupera tu contraseña' })).toBeVisible()
})

test('solicitar recuperación llama al endpoint y confirma sin revelar la cuenta', async ({ page }) => {
  let llamado = false
  await mockApi(page, (method, url) => {
    if (url.pathname === '/api/auth/forgot-password' && method === 'POST') {
      llamado = true
      return { body: { mensaje: 'Si la cuenta existe, enviamos un enlace.' } }
    }
    return { body: {} }
  })

  await page.goto('/#/recuperar')
  await page.locator('#correo-recuperar').fill('ana@unipamplona.edu.co')
  await page.getByRole('button', { name: 'Enviar correo de recuperación' }).click()

  expect(llamado).toBe(true)
  await expect(page.getByRole('heading', { name: 'Revisa tu correo' })).toBeVisible()
  await expect(
    page.getByText('Si el correo está registrado, te enviamos un enlace para cambiar la contraseña.'),
  ).toBeVisible()
})

test('recuperación exige el correo institucional', async ({ page }) => {
  let llamado = false
  await mockApi(page, (method, url) => {
    if (url.pathname === '/api/auth/forgot-password') llamado = true
    return { body: {} }
  })

  await page.goto('/#/recuperar')
  await page.locator('#correo-recuperar').fill('ana@gmail.com')
  await page.getByRole('button', { name: 'Enviar correo de recuperación' }).click()

  await expect(
    page.getByText('Usa tu correo institucional: debe terminar en @unipamplona.edu.co.'),
  ).toBeVisible()
  expect(llamado).toBe(false)
})

test('restablecer exige que las contraseñas coincidan', async ({ page }) => {
  let llamado = false
  await mockApi(page, (method, url) => {
    if (url.pathname === '/api/auth/reset-password') llamado = true
    return { body: {} }
  })

  await page.goto('/#/restablecer?token=abc123')
  await page.locator('#nueva-clave').fill('secreto1')
  await page.locator('#confirmar-clave').fill('secreto2')
  await page.getByRole('button', { name: 'Confirmar' }).click()

  await expect(page.getByText('Las contraseñas no coinciden.')).toBeVisible()
  expect(llamado).toBe(false)
})

test('restablecer cambia la contraseña y muestra el acceso', async ({ page }) => {
  await mockApi(page, () => ({ body: {} }))
  let cuerpo: { token?: string; password?: string } | null = null
  await page.route('**/api/auth/reset-password', async (route) => {
    cuerpo = JSON.parse(route.request().postData() || '{}') as { token?: string; password?: string }
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{}' })
  })

  await page.goto('/#/restablecer?token=abc123')
  await page.locator('#nueva-clave').fill('nueva-clave')
  await page.locator('#confirmar-clave').fill('nueva-clave')
  await page.getByRole('button', { name: 'Confirmar' }).click()

  expect(cuerpo).toEqual({ token: 'abc123', password: 'nueva-clave' })
  await expect(page.getByRole('heading', { name: '¡Contraseña actualizada!' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Ingresar' })).toBeVisible()
})

test('el correo de recuperación se puede reenviar cada 60 segundos', async ({ page }) => {
  await page.clock.install()
  let envios = 0
  await mockApi(page, (method, url) => {
    if (url.pathname === '/api/auth/forgot-password' && method === 'POST') {
      envios += 1
      return { body: { mensaje: 'ok' } }
    }
    return { body: {} }
  })

  await page.goto('/#/recuperar')
  await page.locator('#correo-recuperar').fill('ana@unipamplona.edu.co')
  await page.getByRole('button', { name: 'Enviar correo de recuperación' }).click()
  await expect(page.getByRole('heading', { name: 'Revisa tu correo' })).toBeVisible()

  const enEspera = page.getByRole('button', { name: /Reenviar en \d+ s/ })
  await expect(enEspera).toBeDisabled()

  await page.clock.runFor(61_000)

  const reenviar = page.getByRole('button', { name: 'Reenviar correo' })
  await expect(reenviar).toBeEnabled()
  await reenviar.click()
  await expect(page.getByText('Te enviamos otro enlace si la cuenta existe.')).toBeVisible()
  expect(envios).toBe(2)
})

test('un enlace vencido ofrece solicitar uno nuevo', async ({ page }) => {
  await mockApi(page, (method, url) => {
    if (url.pathname === '/api/auth/reset-password') {
      return {
        status: 400,
        body: { code: 'TOKEN_EXPIRADO', mensaje: 'El enlace ha expirado; solicita uno nuevo' },
      }
    }
    return { body: {} }
  })

  await page.goto('/#/restablecer?token=abc123')
  await page.locator('#nueva-clave').fill('nueva-clave')
  await page.locator('#confirmar-clave').fill('nueva-clave')
  await page.getByRole('button', { name: 'Confirmar' }).click()

  await expect(page.getByRole('heading', { name: 'El enlace venció.' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Solicitar un enlace nuevo' })).toBeVisible()
})
