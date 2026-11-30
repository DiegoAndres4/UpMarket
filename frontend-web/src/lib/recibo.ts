import { leerSesion } from './api'

/** Recibo de pago: token en la cabecera, nunca en la URL. Portado de `solicitarRecibo`. */
export async function solicitarRecibo(
  publicacionId: number,
  descargar: boolean,
): Promise<{ blob: Blob; nombre: string }> {
  const sesion = leerSesion()
  const ruta =
    '/api/publicaciones/' + publicacionId + '/recibo' + (descargar ? '?descargar=true' : '')
  let respuesta: Response
  try {
    respuesta = await fetch(ruta, {
      headers: sesion ? { Authorization: 'Bearer ' + sesion.token } : {},
    })
  } catch {
    throw new Error('No hay conexión con el servidor')
  }
  if (!respuesta.ok) {
    throw new Error('No pudimos obtener el recibo. Intenta de nuevo.')
  }
  const cabecera = respuesta.headers.get('Content-Disposition') || ''
  const encontrado = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(cabecera)
  const nombre = encontrado ? decodeURIComponent(encontrado[1]) : 'recibo.pdf'
  return { blob: await respuesta.blob(), nombre }
}

export function descargarArchivo(blob: Blob, nombre: string): void {
  const url = URL.createObjectURL(blob)
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = nombre || 'recibo.pdf'
  document.body.append(enlace)
  enlace.click()
  enlace.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Diálogo nativo con el PDF; al cerrar libera el Blob y vuelve el foco. */
export async function abrirRecibo(publicacionId: number): Promise<void> {
  const { blob } = await solicitarRecibo(publicacionId, false)
  const url = URL.createObjectURL(blob)

  const dialogo = document.createElement('dialog')
  dialogo.className = 'recibo-dialogo'
  dialogo.setAttribute('aria-labelledby', 'recibo-titulo')

  const cab = document.createElement('div')
  cab.className = 'recibo-dialogo__cab'
  const titulo = document.createElement('h2')
  titulo.id = 'recibo-titulo'
  titulo.textContent = 'Recibo de pago'

  const acciones = document.createElement('div')
  acciones.className = 'acciones recibo-dialogo__acciones'
  const btnDescargar = document.createElement('button')
  btnDescargar.className = 'btn sec'
  btnDescargar.type = 'button'
  btnDescargar.textContent = 'Descargar'
  btnDescargar.addEventListener('click', () => {
    void descargarRecibo(publicacionId)
  })
  const btnCerrar = document.createElement('button')
  btnCerrar.className = 'btn sec'
  btnCerrar.type = 'button'
  btnCerrar.textContent = 'Cerrar'
  btnCerrar.addEventListener('click', () => dialogo.close())
  acciones.append(btnDescargar, btnCerrar)
  cab.append(titulo, acciones)

  const marco = document.createElement('iframe')
  marco.className = 'recibo-dialogo__marco'
  marco.title = 'Recibo de pago'
  marco.src = url

  dialogo.append(cab, marco)
  dialogo.addEventListener('close', () => {
    URL.revokeObjectURL(url)
    dialogo.remove()
  })
  document.body.append(dialogo)
  dialogo.showModal()
}

export async function descargarRecibo(publicacionId: number): Promise<void> {
  const { blob, nombre } = await solicitarRecibo(publicacionId, true)
  descargarArchivo(blob, nombre)
}
