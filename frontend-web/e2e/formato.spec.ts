import { test, expect } from '@playwright/test'
import { haceCuantoMensaje } from '../src/lib/formato'

/** Tiempo relativo de las notificaciones del chat: «ahora», «1 min», «2 min»… */
test.describe('haceCuantoMensaje', () => {
  const BASE = Date.parse('2026-12-05T12:00:00Z')
  const hace = (segundos: number): string =>
    haceCuantoMensaje(new Date(BASE - segundos * 1000).toISOString(), BASE)

  test('el mensaje recién enviado dice «ahora»', () => {
    expect(hace(0)).toBe('ahora')
    expect(hace(59)).toBe('ahora')
  })

  test('los minutos se cuentan hacia atrás', () => {
    expect(hace(60)).toBe('1 min')
    expect(hace(119)).toBe('1 min')
    expect(hace(120)).toBe('2 min')
    expect(hace(59 * 60)).toBe('59 min')
  })

  test('después de una hora se cuentan horas y luego días', () => {
    expect(hace(60 * 60)).toBe('1 h')
    expect(hace(25 * 60 * 60)).toBe('1 d')
  })
})
