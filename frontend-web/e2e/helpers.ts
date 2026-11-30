import type { Page } from '@playwright/test'

export type MockResult = { status?: number; body?: unknown; contentType?: string }
export type MockHandler = (method: string, url: URL) => MockResult | undefined

/** JWT de prueba con payload decodificable por `leerSesion` del sitio. */
export function fakeToken(
  usuario = 'ana@unipamplona.edu.co',
  roles: string[] = ['ESTUDIANTE'],
): string {
  const payload = Buffer.from(
    JSON.stringify({ sub: usuario, roles, exp: Math.floor(Date.now() / 1000) + 3600 }),
  ).toString('base64url')
  return `h.${payload}.s`
}

/** Siembra la sesión en localStorage antes de que cargue la app. */
export async function seedSesion(
  page: Page,
  usuario?: string,
  roles?: string[],
): Promise<void> {
  const token = fakeToken(usuario, roles)
  await page.addInitScript((t) => {
    try {
      localStorage.setItem('upmarket.token', t)
    } catch {
      /* sin almacenamiento */
    }
  }, token)
}

/** Intercepta todos los /api/** y responde según el handler; 404 si no hay match. */
export async function mockApi(page: Page, handler: MockHandler): Promise<void> {
  await page.route('**/api/**', async (route) => {
    const req = route.request()
    const url = new URL(req.url())
    const res = handler(req.method(), url)
    if (!res) {
      await route.fulfill({ status: 404, contentType: 'application/json', body: '{}' })
      return
    }
    const body = typeof res.body === 'string' ? res.body : JSON.stringify(res.body ?? {})
    await route.fulfill({
      status: res.status ?? 200,
      contentType: res.contentType ?? 'application/json',
      body,
    })
  })
}
