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

  return (
    <form className="buscar-form" role="search" onSubmit={enviar}>
      <div className="buscar-campo">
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
        <button className="buscar-campo__lupa" type="submit" title="Buscar" aria-label="Buscar">
          <Lupa />
        </button>
      </div>
    </form>
  )
}
