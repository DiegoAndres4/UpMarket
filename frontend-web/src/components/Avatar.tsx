import { urlFoto } from '../lib/url'

/** Avatar: foto si existe, si no la inicial con fondo de marca. */
export function Avatar({
  url,
  nombre,
  clase,
  alt,
}: {
  url?: string | null
  nombre: string
  clase?: string
  alt?: string
}) {
  const inicial = (String(nombre || '?').trim()[0] || '?').toUpperCase()
  const etiqueta = alt || ''
  const className = 'avatar ' + (clase || '')
  if (url) return <img className={className} src={urlFoto(url)} alt={etiqueta} />
  return (
    <span
      className={className}
      role={etiqueta ? 'img' : undefined}
      aria-label={etiqueta || undefined}
      aria-hidden={etiqueta ? undefined : true}
    >
      {inicial}
    </span>
  )
}
