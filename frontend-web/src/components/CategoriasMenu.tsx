import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'
import type { Categoria } from '../lib/tipos'
import { Icono } from './Icono'

/** Desplegable de categorías del encabezado. Cada opción deja la categoría en la URL. */
export function CategoriasMenu() {
  const [abierto, setAbierto] = useState(false)
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [cargando, setCargando] = useState(false)
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const activa = params.get('categoria') || ''

  async function abrir() {
    setAbierto(true)
    if (categorias.length || cargando) return
    setCargando(true)
    try {
      // Endpoint público: la cartelera de bienvenida también ofrece este menú y, sin
      // sesión, `/api/categorias` responde 401 y el cliente mandaba a iniciar sesión.
      const nombres = await api<string[]>('GET', '/api/publico/categorias')
      setCategorias(nombres.map((nombre, i) => ({ id: i + 1, nombre })))
    } catch {
      /* el menú sigue funcionando sin categorías */
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    if (!abierto) return
    const fuera = (e: MouseEvent) => {
      const objetivo = e.target as HTMLElement
      if (!objetivo.closest('.categorias-menu')) setAbierto(false)
    }
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAbierto(false)
    }
    document.addEventListener('click', fuera, true)
    document.addEventListener('keydown', tecla)
    return () => {
      document.removeEventListener('click', fuera, true)
      document.removeEventListener('keydown', tecla)
    }
  }, [abierto])

  function elegir(valor: string) {
    setAbierto(false)
    navigate(valor ? { pathname: '/', search: '?categoria=' + encodeURIComponent(valor) } : '/')
  }

  return (
    <div className="perfil-menu categorias-menu">
      <button
        type="button"
        className="categorias-menu__boton"
        aria-haspopup="menu"
        aria-expanded={abierto}
        onClick={() => (abierto ? setAbierto(false) : abrir())}
      >
        <span>Categorías</span>
        <Icono d="M6 9l6 6 6-6" />
      </button>
      <div className="perfil-menu__panel categorias-menu__panel" role="menu" hidden={!abierto}>
        <button
          type="button"
          role="menuitem"
          className={'perfil-menu__item' + (!activa ? ' activo' : '')}
          onClick={() => elegir('')}
        >
          <span>Todas las categorías</span>
        </button>
        {cargando && <p className="meta categorias-menu__nota">Cargando categorías…</p>}
        {categorias.map((c) => (
          <button
            type="button"
            role="menuitem"
            key={c.id}
            className={'perfil-menu__item' + (activa === c.nombre ? ' activo' : '')}
            onClick={() => elegir(c.nombre)}
          >
            <span>{c.nombre}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
