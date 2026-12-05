import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

function Lupa() {
  return (
    <svg
      viewBox="0 0 24 24"
      width={18}
      height={18}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="M16.5 16.5 21 21" />
    </svg>
  )
}

function FlechaAtras() {
  return (
    <svg
      viewBox="0 0 24 24"
      width={18}
      height={18}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M19 12H5" />
      <path d="m12 19-7-7 7-7" />
    </svg>
  )
}

/** Barra de búsqueda (encabezado y menú móvil). Al enviar navega a `#/?q=…`. */
export function Busqueda({ sufijo }: { sufijo: string }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const q = params.get('q') || ''
  const [texto, setTexto] = useState(q)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (document.activeElement !== inputRef.current) setTexto(q)
  }, [q])

  function enviar(ev: FormEvent) {
    ev.preventDefault()
    const limpio = texto.trim().slice(0, 100)
    navigate(limpio ? { pathname: '/', search: '?q=' + encodeURIComponent(limpio) } : '/')
  }

  // La flecha de la izquierda limpia la búsqueda y vuelve al catálogo completo.
  function volver() {
    setTexto('')
    navigate('/')
    inputRef.current?.focus({ preventScroll: true })
  }

  const hayTexto = texto.trim().length > 0

  return (
    <form className="buscar-form" role="search" onSubmit={enviar}>
      <div className="buscar-campo">
        {hayTexto ? (
          <button
            type="button"
            className="buscar-campo__atras"
            onClick={volver}
            title="Volver al catálogo"
            aria-label="Volver al catálogo"
          >
            <FlechaAtras />
          </button>
        ) : (
          <span className="buscar-campo__lupa" aria-hidden="true">
            <Lupa />
          </span>
        )}
        <input
          ref={inputRef}
          id={'q-' + sufijo}
          type="search"
          maxLength={100}
          placeholder="Buscar productos…"
          autoComplete="off"
          aria-label="Buscar productos"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
        />
      </div>
    </form>
  )
}
