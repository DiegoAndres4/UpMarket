import {
  api,
  CLAVE_PERFIL_PENDIENTE,
  CLAVE_VOLVER,
  CLAVE_CORREO_PENDIENTE,
  ErrorApi,
  guardarToken,
} from './api'
import { obtenerDispositivo } from './dispositivo'
import { suspenderPush } from './push'

type PerfilPendiente = { usuario: string; nombre: string; telefono: string | null }

export type ResultadoAcceso =
  | { tipo: 'token'; token: string }
  | { tipo: 'codigo'; challengeId: string }

/**
 * Inicia sesión enviando el id del dispositivo. Si la cuenta ya tiene una
 * sesión activa en otro dispositivo, el backend responde con un reto en lugar
 * de un token.
 */
export async function solicitarAcceso(correo: string, clave: string): Promise<ResultadoAcceso> {
  const r = await api<{ token?: string; requiereCodigo?: boolean; challengeId?: string }>(
    'POST',
    '/api/auth/login',
    { username: correo, password: clave, deviceId: obtenerDispositivo() },
  )
  if (r.requiereCodigo && r.challengeId) return { tipo: 'codigo', challengeId: r.challengeId }
  if (!r.token) throw new ErrorApi('No pudimos ingresar.', 0)
  return { tipo: 'token', token: r.token }
}

/** Valida el código enviado al correo y devuelve el JWT del dispositivo. */
export async function verificarCodigoAcceso(challengeId: string, codigo: string): Promise<string> {
  const r = await api<{ token: string }>('POST', '/api/auth/login/verificar-dispositivo', {
    challengeId,
    deviceId: obtenerDispositivo(),
    code: codigo,
  })
  return r.token
}

/** Guarda el token, carga el perfil y navega al destino pendiente. */
export async function completarAcceso(token: string, correo: string): Promise<void> {
  guardarToken(token)
  try {
    await api('GET', '/api/perfil')
  } catch (e) {
    try {
      localStorage.removeItem('upmarket.token')
    } catch {
      /* sin localStorage */
    }
    throw e
  }
  await aplicarPerfilPendiente(correo)
  window.location.hash = destinoPendiente()
}

/** El registro no crea sesión: el perfil se aplica en el primer ingreso. */
async function aplicarPerfilPendiente(usuario: string): Promise<void> {
  let pendiente: PerfilPendiente | null = null
  try {
    pendiente = JSON.parse(localStorage.getItem(CLAVE_PERFIL_PENDIENTE) || 'null') as
      | PerfilPendiente
      | null
  } catch {
    pendiente = null
  }
  if (!pendiente || pendiente.usuario !== usuario) return
  try {
    await api('PUT', '/api/perfil', {
      nombre: pendiente.nombre,
      telefono: pendiente.telefono,
      fotoUrl: null,
    })
  } catch {
    /* si falla, se completa desde Mi perfil */
  }
  try {
    localStorage.removeItem(CLAVE_PERFIL_PENDIENTE)
  } catch {
    /* sin localStorage */
  }
}

/** Desde la landing se recuerda a dónde volver después de ingresar. */
export function irAIngreso(destino: string): void {
  try {
    sessionStorage.setItem(CLAVE_VOLVER, destino)
  } catch {
    /* sin sessionStorage */
  }
  window.location.hash = '#/login'
}

export function destinoPendiente(): string {
  let destino: string | null = null
  try {
    destino = sessionStorage.getItem(CLAVE_VOLVER)
    sessionStorage.removeItem(CLAVE_VOLVER)
  } catch {
    /* sin sessionStorage */
  }
  return destino && destino.startsWith('#/') ? destino : '#/'
}

export async function cerrarSesion(): Promise<void> {
  // Primero se da de baja el navegador de los avisos: después ya no hay token para hacerlo.
  // Se recuerda la preferencia para reactivarlos solos al volver a entrar.
  // Con un tope de tiempo, un servidor lento no puede dejar la salida colgada.
  try {
    await Promise.race([
      suspenderPush(),
      new Promise<void>((resolver) => window.setTimeout(resolver, 1500)),
    ])
  } catch {
    /* la salida no puede quedar bloqueada por los avisos */
  }
  api('POST', '/api/auth/logout', { deviceId: obtenerDispositivo() }).catch(() => {
    /* si falla, el token local se borra igual */
  })
  try {
    localStorage.removeItem('upmarket.token')
  } catch {
    /* sin localStorage */
  }
  window.location.hash = '#/login'
}

/* Correo pendiente de confirmar: se recuerda entre pantallas de acceso. */
export function guardarCorreoPendiente(correo: string): void {
  try {
    sessionStorage.setItem(CLAVE_CORREO_PENDIENTE, correo)
  } catch {
    /* sin sessionStorage */
  }
}

export function leerCorreoPendiente(): string {
  try {
    return sessionStorage.getItem(CLAVE_CORREO_PENDIENTE) || ''
  } catch {
    return ''
  }
}

export function olvidarCorreoPendiente(): void {
  try {
    sessionStorage.removeItem(CLAVE_CORREO_PENDIENTE)
  } catch {
    /* sin sessionStorage */
  }
}

/* Marca que el correo se acaba de enviar (tras el registro) para arrancar la cuenta atrás
   del botón «Reenviar» al llegar a la pantalla de confirmación. */
let correoRecienEnviado = false

export function marcarCorreoRecienEnviado(): void {
  correoRecienEnviado = true
}

export function consumirCorreoRecienEnviado(): boolean {
  const valor = correoRecienEnviado
  correoRecienEnviado = false
  return valor
}
