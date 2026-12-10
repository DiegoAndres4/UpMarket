/** Suscripción Web Push: avisos del sistema aunque la pestaña esté en segundo plano o cerrada. */
import { api } from './api'
import { estadoNotificaciones, pedirPermisoNotificaciones } from './notificaciones'

const CLAVE_PUSH = 'upmarket.pushActivo'
const CLAVE_PREFERENCIA = 'upmarket.notificaciones'

export type PreferenciaNotificaciones = 'activado' | 'desactivado' | null
export type EstadoPush = 'activo' | 'sin-permiso' | 'sin-servidor' | 'error-push' | 'no-soportado'

function leer(clave: string): string | null {
  try {
    return localStorage.getItem(clave)
  } catch {
    return null
  }
}

function escribir(clave: string, valor: string | null): void {
  try {
    if (valor === null) localStorage.removeItem(clave)
    else localStorage.setItem(clave, valor)
  } catch {
    /* sin almacenamiento */
  }
}

/** Lo que el usuario eligió: se recuerda entre visitas e inicios de sesión. */
export function preferenciaNotificaciones(): PreferenciaNotificaciones {
  const valor = leer(CLAVE_PREFERENCIA)
  return valor === 'activado' || valor === 'desactivado' ? valor : null
}

function recordarPreferencia(valor: PreferenciaNotificaciones): void {
  escribir(CLAVE_PREFERENCIA, valor)
}

/** Verdadero si este navegador tiene una suscripción push vigente. */
export function pushActivo(): boolean {
  return leer(CLAVE_PUSH) === '1'
}

function recordarActivo(activo: boolean): void {
  escribir(CLAVE_PUSH, activo ? '1' : null)
}

/** base64url (clave VAPID) → bytes que exige `applicationServerKey`. */
function base64UrlABytes(texto: string): Uint8Array<ArrayBuffer> {
  const normalizado = texto.replace(/-/g, '+').replace(/_/g, '/')
  const relleno = normalizado.padEnd(Math.ceil(normalizado.length / 4) * 4, '=')
  const binario = atob(relleno)
  const bytes = new Uint8Array(new ArrayBuffer(binario.length))
  for (let i = 0; i < binario.length; i += 1) bytes[i] = binario.charCodeAt(i)
  return bytes
}

function soportaPush(): boolean {
  return typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window
}

async function registro(): Promise<ServiceWorkerRegistration | null> {
  if (!soportaPush()) return null
  try {
    const actual = await navigator.serviceWorker.getRegistration()
    if (actual?.active) return actual
    const nuevo = await navigator.serviceWorker.register('/sw.js')
    await navigator.serviceWorker.ready
    return nuevo
  } catch {
    return null
  }
}

async function clavePublica(): Promise<string> {
  try {
    const respuesta = await api<{ clavePublica?: string }>('GET', '/api/push/clave')
    return (respuesta?.clavePublica || '').trim()
  } catch {
    return ''
  }
}

/**
 * Deja lista la suscripción: reutiliza la del navegador o la crea si se perdió. No pide permiso.
 * Devuelve el resultado para que quien llama decida el mensaje.
 */
async function asegurarSuscripcion(): Promise<Exclude<EstadoPush, 'sin-permiso'>> {
  if (!soportaPush()) return 'no-soportado'
  const reg = await registro()
  if (!reg) return 'no-soportado'
  const clave = await clavePublica()
  if (!clave) return 'sin-servidor'
  try {
    let suscripcion = await reg.pushManager.getSubscription()
    if (!suscripcion) {
      suscripcion = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: base64UrlABytes(clave),
      })
    }
    await api('POST', '/api/push/suscripcion', suscripcion.toJSON())
    return 'activo'
  } catch {
    return 'error-push'
  }
}

/**
 * Reactiva en silencio al entrar: si el usuario ya había activado los avisos y el navegador
 * conserva el permiso, se vuelve a registrar sin pedirle nada. Devuelve si quedó activo.
 */
export async function sincronizarPush(): Promise<boolean> {
  if (preferenciaNotificaciones() !== 'activado' || estadoNotificaciones() !== 'granted') return false
  const resultado = await asegurarSuscripcion()
  const activo = resultado === 'activo'
  recordarActivo(activo)
  return activo
}

/** Pide permiso, suscribe este navegador y lo registra. Debe llamarse desde un clic. */
export async function activarPush(): Promise<EstadoPush> {
  if (!soportaPush()) return 'no-soportado'
  const permiso = await pedirPermisoNotificaciones()
  if (permiso === 'no-soportado') return 'no-soportado'
  if (permiso !== 'granted') return 'sin-permiso'

  const resultado = await asegurarSuscripcion()
  if (resultado === 'activo') {
    recordarActivo(true)
    recordarPreferencia('activado')
  }
  return resultado
}

/**
 * Al cerrar sesión se conserva la suscripción, pero se marca sin sesión: el backend seguirá
 * enviando un aviso genérico, sin el nombre ni el mensaje del chat.
 */
export async function suspenderPush(): Promise<void> {
  if (!soportaPush()) return
  try {
    const reg = await navigator.serviceWorker.getRegistration()
    const suscripcion = await reg?.pushManager.getSubscription()
    if (!suscripcion) {
      recordarActivo(false)
      return
    }
    await api('POST', '/api/push/sesion', {
      endpoint: suscripcion.endpoint,
      activa: false,
    }).catch(() => {
      /* si falla, el servidor conserva el último estado; el siguiente cierre lo reintenta */
    })
  } catch {
    /* la salida no puede quedar bloqueada por los avisos */
  }
}

/** Apaga los avisos a petición del usuario: no se reactivan solos en la próxima visita. */
export async function desactivarPush(): Promise<void> {
  recordarPreferencia('desactivado')
  recordarActivo(false)
  if (!soportaPush()) return
  try {
    const reg = await navigator.serviceWorker.getRegistration()
    const suscripcion = await reg?.pushManager.getSubscription()
    if (suscripcion) {
      await api('DELETE', '/api/push/suscripcion', { endpoint: suscripcion.endpoint }).catch(() => {
        /* el servidor la limpia sola si el endpoint vence */
      })
      await suscripcion.unsubscribe()
    }
  } catch {
    /* mejor esfuerzo */
  }
}
