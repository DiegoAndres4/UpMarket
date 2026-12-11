/** Validaciones y formateo de teléfono/correo. Portado de `frontend/js/app.js`. */

export const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

export const MSG_CEL =
  'Escribe los 10 dígitos de tu celular; debe empezar por 3 (ej. 300 123 4567)'

/** Deja solo dígitos; si pegan +57, lo quita; recorta a 10. */
export const soloDigitos = (t: string): string => {
  let d = String(t || '').replace(/\D/g, '')
  if (d.length > 10 && d.startsWith('57')) d = d.slice(2)
  return d.slice(0, 10)
}

export const esCelularCO = (t: string): boolean => /^3\d{9}$/.test(soloDigitos(t))

export const formatoCel = (t: string): string => {
  const d = soloDigitos(t)
  return [d.slice(0, 3), d.slice(3, 6), d.slice(6)].filter(Boolean).join(' ')
}

export const telParaApi = (t: string): string | null => {
  const d = soloDigitos(t)
  return d ? '+57' + d : null
}

export const esCorreo = (c: string): boolean => c.length <= 120 && EMAIL_RE.test(c)

/** Solo se aceptan cuentas con el correo institucional de la Universidad de Pamplona. */
export const DOMINIO_INSTITUCIONAL = 'unipamplona.edu.co'
export const MSG_CORREO_INSTITUCIONAL =
  'Usa tu correo institucional: debe terminar en @unipamplona.edu.co.'
export const esCorreoInstitucional = (c: string): boolean =>
  c.length <= 120 && /^[^@\s]+@unipamplona\.edu\.co$/i.test(c)

export const nombreCorto = (usuario: string): string => String(usuario || '').split('@')[0]

export const enlaceWhatsApp = (t: string): string => 'https://wa.me/57' + soloDigitos(t)

/** El usuario de login: sin espacios y, si tiene @, debe ser un correo válido (el admin no tiene @). */
export const esUsuarioLogin = (valor: string): boolean =>
  !/\s/.test(valor) && (!valor.includes('@') || esCorreo(valor))
