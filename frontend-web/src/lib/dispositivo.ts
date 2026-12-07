/** Identificador estable del navegador para detectar inicios de sesión desde otro dispositivo. */

const CLAVE = 'upmarket.dispositivo'

let enMemoria: string | null = null

function generar(): string {
  const c = globalThis.crypto
  if (c && typeof c.randomUUID === 'function') return c.randomUUID()
  return 'dev-' + Math.random().toString(36).slice(2) + Date.now().toString(36)
}

/** Devuelve el id del dispositivo, creándolo en localStorage la primera vez. */
export function obtenerDispositivo(): string {
  if (enMemoria) return enMemoria
  try {
    let id = localStorage.getItem(CLAVE)
    if (!id || id.length < 8) {
      id = generar()
      localStorage.setItem(CLAVE, id)
    }
    enMemoria = id
    return id
  } catch {
    enMemoria = enMemoria || generar()
    return enMemoria
  }
}
