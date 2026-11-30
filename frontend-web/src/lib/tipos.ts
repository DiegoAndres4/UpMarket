/** Tipos de publicación usados por cartelera y catálogo. */

export type EstadoPublicacion = 'DISPONIBLE' | 'VENDIDA'
export type EstadoArticulo = 'NUEVO' | 'USADO'
export type EstadoPago = 'PENDIENTE' | 'APROBADO' | 'RECHAZADO'

export type Categoria = {
  id: number
  nombre: string
}

export type Pagina<T> = {
  contenido: T[]
  pagina: number
  tamano: number
  total: number
}

/** Item del catálogo (`GET /api/publicaciones`). */
export type PublicacionResumen = {
  id: number
  titulo: string
  precio: number
  categoria: string
  vendedor: string
  estadoPublicacion: EstadoPublicacion
  estadoArticulo: EstadoArticulo
  vistas?: number
  publicadaEn: string
  fotos?: { url: string }[]
  estadoPago?: EstadoPago
}

/** Item de la cartelera pública (`GET /api/publico/cartelera`). */
export type PublicacionCartelera = {
  id: number
  titulo: string
  precio: number
  categoria: string
  estadoArticulo: EstadoArticulo
  fotoUrl?: string | null
}
