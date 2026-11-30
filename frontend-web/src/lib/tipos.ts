/** Tipos compartidos del sitio público. Se amplían a medida que se migran las vistas. */

export type Pagina<T> = {
  contenido: T[]
  pagina: number
  tamano: number
  total: number
}

export type Categoria = {
  id: number
  nombre: string
}

export type Perfil = {
  usuario: string
  nombre: string
  telefono: string | null
  fotoUrl: string | null
}

export type EstadoPublicacion = 'DISPONIBLE' | 'VENDIDA'
