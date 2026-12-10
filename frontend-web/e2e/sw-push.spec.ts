import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

/** Service worker del chat: decide si muestra el aviso y qué abre al tocarlo. */
const codigo = readFileSync('public/sw.js', 'utf8')

type Cliente = { visibilityState: string; focused: boolean }

function cargar(clientes: Cliente[]) {
  const oyentes: Record<string, Function[]> = {}
  const mostradas: { titulo: string; opciones: Record<string, unknown> }[] = []
  const abiertas: string[] = []
  const navegadas: string[] = []
  const self = {
    addEventListener: (tipo: string, handler: Function) => (oyentes[tipo] ||= []).push(handler),
    skipWaiting: async () => {},
    clients: {
      matchAll: async () =>
        clientes.map((c) => ({
          visibilityState: c.visibilityState,
          focused: c.focused,
          focus: async () => {},
          navigate: async (url: string) => {
            navegadas.push(url)
            return {}
          },
        })),
      openWindow: async (url: string) => {
        abiertas.push(url)
      },
    },
    registration: {
      showNotification: async (titulo: string, opciones: Record<string, unknown>) => {
        mostradas.push({ titulo, opciones })
      },
    },
  }
  vm.runInNewContext(codigo, { self, console })
  return { oyentes, mostradas, abiertas, navegadas }
}

async function disparar(oyentes: Record<string, Function[]>, tipo: string, evento: unknown) {
  const esperas: Promise<unknown>[] = []
  for (const handler of oyentes[tipo] || []) {
    handler({ ...(evento as object), waitUntil: (p: Promise<unknown>) => esperas.push(p) })
  }
  await Promise.all(esperas)
}

const push = (datos: Record<string, unknown>) => ({
  data: { json: () => datos, text: () => JSON.stringify(datos) },
})

test('con la app visible y enfocada no se duplica; oculta sí muestra el aviso', async () => {
  const visible = cargar([{ visibilityState: 'visible', focused: true }])
  await disparar(visible.oyentes, 'push', push({ titulo: 'Carlos', cuerpo: 'Hola', conversacionId: 7 }))
  expect(visible.mostradas).toHaveLength(0)

  const oculta = cargar([{ visibilityState: 'hidden', focused: false }])
  await disparar(oculta.oyentes, 'push', push({ titulo: 'Carlos', cuerpo: 'Hola', conversacionId: 7 }))
  expect(oculta.mostradas[0].titulo).toBe('Carlos')
  expect(oculta.mostradas[0].opciones).toMatchObject({
    body: 'Hola',
    data: { conversacionId: 7 },
  })
})

test('sin sesión el aviso genérico se muestra aunque la app esté enfocada', async () => {
  const visible = cargar([{ visibilityState: 'visible', focused: true }])
  await disparar(
    visible.oyentes,
    'push',
    push({ titulo: 'UPMarket', cuerpo: 'Tienes mensajes nuevos', conversacionId: 7, sinSesion: true }),
  )
  expect(visible.mostradas[0].titulo).toBe('UPMarket')
  expect(visible.mostradas[0].opciones.body).toBe('Tienes mensajes nuevos')
})

test('tocar el aviso abre la conversación y el worker no intercepta la red', async () => {
  const vacio = cargar([])
  await disparar(vacio.oyentes, 'notificationclick', {
    notification: { close() {}, data: { conversacionId: 42 } },
  })
  expect(vacio.abiertas).toContain('/#/mensajes/42')

  const conVentana = cargar([{ visibilityState: 'hidden', focused: false }])
  await disparar(conVentana.oyentes, 'notificationclick', {
    notification: { close() {}, data: { conversacionId: 9 } },
  })
  expect(conVentana.navegadas).toContain('/#/mensajes/9')

  expect(vacio.oyentes.fetch).toBeUndefined()
})
