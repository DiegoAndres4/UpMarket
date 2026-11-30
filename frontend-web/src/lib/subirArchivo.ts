import { leerSesion } from './api'
import type { FotoSubida } from './tipos'

/**
 * Subida con progreso real: `fetch` no informa el avance de subida, `XMLHttpRequest` sí.
 * Portado de `subirArchivo` del sitio vainilla.
 */
export function subirArchivo(
  archivo: File,
  ruta: string,
  alProgreso?: (porcentaje: number) => void,
): Promise<FotoSubida> {
  return new Promise((resolve, reject) => {
    const sesion = leerSesion()
    const xhr = new XMLHttpRequest()
    xhr.open('POST', ruta)
    if (sesion) xhr.setRequestHeader('Authorization', 'Bearer ' + sesion.token)
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && alProgreso) {
        alProgreso(Math.round((ev.loaded / ev.total) * 100))
      }
    }
    xhr.onload = () => {
      let datos: unknown = null
      try {
        datos = JSON.parse(xhr.responseText)
      } catch {
        datos = null
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(datos as FotoSubida)
      } else {
        const cuerpo = datos as { mensaje?: string; message?: string; error?: string } | null
        reject(
          new Error(
            cuerpo?.mensaje ?? cuerpo?.message ?? cuerpo?.error ?? 'No se pudo subir la imagen',
          ),
        )
      }
    }
    xhr.onerror = () => reject(new Error('No hay conexión con el servidor'))
    xhr.onabort = () => reject(new Error('La subida se canceló'))
    const fd = new FormData()
    fd.append('archivo', archivo)
    xhr.send(fd)
  })
}
