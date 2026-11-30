import {
  api,
  CLAVE_PERFIL_PENDIENTE,
  CLAVE_VOLVER,
  CLAVE_CORREO_PENDIENTE,
  guardarToken,
} from './api'

type PerfilPendiente = { usuario: string; nombre: string; telefono: string | null }

/** Inicia sesión: guarda el token, carga el perfil y aplica el perfil pendiente del registro. */
export async function iniciarSesion(correo: string, clave: string): Promise<void> {
  const r = await api<{ token: string }>('POST', '/api/auth/login', {
    username: correo,
    password: clave,
  })
  guardarToken(r.token)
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

export function cerrarSesion(): void {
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
