import { useState, type FormEvent } from 'react'
import { api } from '../lib/api'
import { aviso } from '../lib/aviso'
import { Boton } from './acceso'
import { SelectorEstrellas } from './Estrellas'

/** Formulario para calificar a un vendedor. Portado de `formularioResena`. */
export function FormularioResena({
  usuario,
  onPublicada,
  onCancelar,
}: {
  usuario: string
  onPublicada: () => void
  onCancelar?: () => void
}) {
  const [estrellas, setEstrellas] = useState(0)
  const [comentario, setComentario] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [cargando, setCargando] = useState(false)

  async function enviar(ev: FormEvent) {
    ev.preventDefault()
    if (!estrellas) {
      setError('Elige de 1 a 5 estrellas.')
      return
    }
    const texto = comentario.trim()
    if (texto.length < 3) {
      setError('El comentario debe tener al menos 3 caracteres.')
      return
    }
    setError(null)
    setCargando(true)
    try {
      await api('POST', '/api/perfil/' + encodeURIComponent(usuario) + '/resenas', {
        estrellas,
        comentario: texto,
      })
      aviso('Gracias por tu reseña')
      onPublicada()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo publicar la reseña')
      setCargando(false)
    }
  }

  return (
    <form className="resena-form" onSubmit={enviar}>
      <h3>Califica a este vendedor</h3>
      <SelectorEstrellas valor={estrellas} onChange={setEstrellas} />
      <label htmlFor="comentario">Comentario</label>
      <textarea
        id="comentario"
        required
        minLength={3}
        maxLength={500}
        rows={3}
        placeholder="Cuenta cómo fue tu experiencia con este vendedor"
        value={comentario}
        onChange={(e) => {
          setComentario(e.target.value)
          setError(null)
        }}
      />
      <div className="contador-fila">
        <span className="contador">{comentario.length}/500</span>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="acciones">
        <Boton type="submit" cargando={cargando} etiquetaCargando="Publicando…">
          Publicar reseña
        </Boton>
        {onCancelar && (
          <button type="button" className="btn sec" onClick={onCancelar}>
            Cancelar
          </button>
        )}
      </div>
      <p className="meta">
        Solo puedes calificar una vez y la reseña no se puede editar después.
      </p>
    </form>
  )
}
