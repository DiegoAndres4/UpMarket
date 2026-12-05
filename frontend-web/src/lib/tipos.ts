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
  vendidaEn?: string | null
  tieneOrdenPaypal?: boolean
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

/** Detalle (`GET /api/publicaciones/:id`). */
export type PublicacionDetalle = PublicacionResumen & {
  descripcion: string
  fotos: FotoSubida[]
}

export type PerfilPublico = {
  usuario?: string
  nombre?: string | null
  fotoUrl?: string | null
}

export type Perfil = {
  usuario: string
  nombre: string
  telefono: string | null
  fotoUrl: string | null
}

export type FotoSubida = {
  url: string
  tipo?: string
  tamanoBytes?: number
}

export type Resena = {
  autor: string
  autorNombre?: string
  estrellas: number
  comentario: string
  creadaEn: string
}

export type DatosResenas = {
  promedio: number
  total: number
  resenas: Resena[]
}

export type Contacto = {
  whatsapp?: string | null
  correo?: string | null
}

export type Interesado = {
  nombre?: string | null
  telefono?: string | null
  interesId: number
  ultimaVez: string
  veces: number
}

export type Chat = {
  id: number
  interlocutorUsuario: string
  interlocutor: string
  interlocutorFoto?: string | null
  ultimoMensaje?: string | null
  ultimaVez: string
  sinLeer: number
  /** Verdadero si el último latido del interlocutor tiene menos de un minuto. */
  interlocutorEnLinea: boolean
  /** Último latido conocido; nulo si esa persona nunca abrió la aplicación. */
  interlocutorUltimaConexion?: string | null
}

export type Mensaje = {
  id: number
  cuerpo: string
  /** URL de la imagen adjunta; nula o vacía en los mensajes de solo texto. */
  adjunto?: string | null
  enviadoEn: string
  mio: boolean
  leido: boolean
}
