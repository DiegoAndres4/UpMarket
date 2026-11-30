/** Cliente HTTP del sitio público. Mismo contrato que `frontend/js/app.js:api()`. */

export const CLAVE_TOKEN = 'upmarket.token'
export const CLAVE_PERFIL_PENDIENTE = 'upmarket.perfilPendiente'
export const CLAVE_CORREO_PENDIENTE = 'upmarket.correoPendiente'
export const CLAVE_VOLVER = 'upmarket.volverA'

export type Sesion = {
  token: string
  usuario: string
  roles: string[]
  esAdmin: boolean
}

function decodificarBase64Url(texto: string): string {
  const normalizado = texto.replace(/-/g, '+').replace(/_/g, '/')
  const relleno = normalizado.padEnd(Math.ceil(normalizado.length / 4) * 4, '=')
  const binario = atob(relleno)
  const bytes = Uint8Array.from(binario, (caracter) => caracter.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

/** Lee la sesión del token JWT que guarda el sitio en localStorage; mismo token que usa el panel. */
export function leerSesion(): Sesion | null {
  let token: string | null = null
  try {
    token = localStorage.getItem(CLAVE_TOKEN)
  } catch {
    return null
  }
  if (!token) return null
  try {
    const partes = token.split('.')
    if (partes.length < 2) return null
    const datos = JSON.parse(decodificarBase64Url(partes[1])) as {
      sub?: string
      roles?: string[]
      exp?: number
    }
    if (datos.exp && datos.exp * 1000 < Date.now()) {
      localStorage.removeItem(CLAVE_TOKEN)
      return null
    }
    if (!datos.sub) return null
    const roles = (datos.roles ?? []).map((rol) => String(rol).replace(/^ROLE_/, ''))
    return { token, usuario: datos.sub, roles, esAdmin: roles.includes('ADMIN') }
  } catch {
    localStorage.removeItem(CLAVE_TOKEN)
    return null
  }
}

export function guardarToken(token: string): void {
  try {
    localStorage.setItem(CLAVE_TOKEN, token)
  } catch {
    /* almacenamiento no disponible */
  }
}

/** Error con el mensaje ya redactado por el backend y su código de negocio. */
export class ErrorApi extends Error {
  readonly estado: number
  readonly codigo?: string

  constructor(mensaje: string, estado: number, codigo?: string) {
    super(mensaje)
    this.name = 'ErrorApi'
    this.estado = estado
    this.codigo = codigo
  }
}

type CuerpoError = {
  mensaje?: string
  message?: string
  error?: string
  code?: string
  detalles?: string[]
  errors?: Record<string, string>
}

function mensajeDeError(estado: number, d: CuerpoError | null, ruta: string): string {
  if (ruta === '/api/auth/register' && estado === 409) return 'Ese correo ya está registrado.'
  if (estado === 401) return 'Correo o contraseña incorrectos.'
  if (estado === 403) return 'No tienes permiso para esto.'
  if (estado === 404) return 'No se encontró.'
  if (d && Array.isArray(d.detalles) && d.detalles.length) return d.detalles.join('. ')
  if (d && d.mensaje) return d.mensaje
  if (d && d.error) return d.error
  if (d && d.message) return d.message
  if (d && d.errors) return Object.values(d.errors).join('. ')
  return estado === 409 ? 'Ese dato ya existe.' : 'No pudimos completar la acción. Intenta de nuevo.'
}

/**
 * Llamada a la API por rutas relativas (nginx/el proxy de Vite reparten /api/auth → AuthCore
 * y el resto → dominio). `esFormulario=true` envía FormData sin fijar Content-Type.
 */
export async function api<T = unknown>(
  metodo: string,
  ruta: string,
  cuerpo?: unknown,
  esFormulario = false,
): Promise<T> {
  const sesion = leerSesion()
  const cabeceras: Record<string, string> = {}
  if (sesion) cabeceras.Authorization = 'Bearer ' + sesion.token

  let body: BodyInit | undefined
  if (cuerpo !== undefined) {
    if (esFormulario) {
      body = cuerpo as BodyInit
    } else {
      cabeceras['Content-Type'] = 'application/json'
      body = JSON.stringify(cuerpo)
    }
  }

  let respuesta: Response
  try {
    respuesta = await fetch(ruta, { method: metodo, headers: cabeceras, body })
  } catch {
    throw new ErrorApi('No hay conexión con el servidor', 0)
  }

  let datos: CuerpoError | null = null
  if (respuesta.status !== 204) {
    try {
      datos = (await respuesta.json()) as CuerpoError
    } catch {
      datos = null
    }
  }

  if (respuesta.status === 401 && !ruta.startsWith('/api/auth/')) {
    localStorage.removeItem(CLAVE_TOKEN)
    window.location.hash = '#/login'
    const mensaje =
      datos && datos.mensaje && /eliminada/.test(datos.mensaje)
        ? datos.mensaje
        : 'Tu sesión venció, ingresa de nuevo'
    throw new ErrorApi(mensaje, 401)
  }

  if (!respuesta.ok) {
    throw new ErrorApi(mensajeDeError(respuesta.status, datos, ruta), respuesta.status, datos?.code)
  }

  return datos as T
}
