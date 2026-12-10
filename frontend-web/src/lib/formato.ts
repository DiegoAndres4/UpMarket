const PESOS = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
})

const FECHA = new Intl.DateTimeFormat('es-CO', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

const FECHA_CORTA = new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium' })

const HORA = new Intl.DateTimeFormat('es-CO', { hour: '2-digit', minute: '2-digit' })

const NUMERO = new Intl.NumberFormat('es-CO')

export const precio = (valor: number): string => PESOS.format(valor)

export const fecha = (iso: string): string => FECHA.format(new Date(iso))

/** Solo la hora, como en el pie de cada burbuja del chat. */
export const hora = (iso: string): string => HORA.format(new Date(iso))

/**
 * Etiqueta del día para los separadores del chat: «Hoy», «Ayer» o la fecha corta. Se compara por
 * día local, no por diferencia de horas, para que un mensaje de ayer a las 23:00 no caiga en «Hoy».
 */
export const dia = (iso: string): string => {
  const d = new Date(iso)
  const hoy = new Date()
  const ayer = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - 1)
  const mismoDia = (a: Date, b: Date): boolean =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  if (mismoDia(d, hoy)) return 'Hoy'
  if (mismoDia(d, ayer)) return 'Ayer'
  return FECHA_CORTA.format(d)
}

/** Fecha sin hora para columnas estrechas del panel. */
export const fechaCorta = (iso: string): string => FECHA_CORTA.format(new Date(iso))

/** «hace 3 min» para la última conexión del chat; en tiempos largos, la fecha corta. */
export const haceCuanto = (iso: string): string => {
  const minutos = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000)
  if (minutos < 1) return 'hace un momento'
  if (minutos < 60) return `hace ${minutos} min`
  const horas = Math.floor(minutos / 60)
  if (horas < 24) return `hace ${horas} h`
  const dias = Math.floor(horas / 24)
  if (dias < 7) return `hace ${dias} d`
  return fechaCorta(iso)
}

/**
 * Tiempo relativo de las notificaciones del chat, sin el «hace»: «ahora», «1 min», «2 min»…
 * Se actualiza mientras el aviso sigue en pantalla.
 */
export const haceCuantoMensaje = (iso: string, ahora: number = Date.now()): string => {
  const minutos = Math.max(0, Math.floor((ahora - new Date(iso).getTime()) / 60_000))
  if (minutos < 1) return 'ahora'
  if (minutos < 60) return `${minutos} min`
  const horas = Math.floor(minutos / 60)
  if (horas < 24) return `${horas} h`
  const dias = Math.floor(horas / 24)
  if (dias < 7) return `${dias} d`
  return fechaCorta(iso)
}

export const numero = (valor: number): string => NUMERO.format(valor)

/** «1 vista» / «N vistas» como en la cartelera. */
export const vistasTexto = (n: number): string =>
  Number(n) + (Number(n) === 1 ? ' vista' : ' vistas')
