import { useEffect, useRef, useState } from 'react'
import { Menu as MenuIcon, Moon, Sun, X } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { leerSesion } from '../lib/api'
import { cerrarSesion } from '../lib/sesion'
import { alternarTema, useTema } from '../lib/tema'
import { Busqueda } from './Busqueda'
import { CategoriasMenu } from './CategoriasMenu'
import { MenuPerfil } from './MenuPerfil'
import { MensajesNav } from './MensajesNav'

export function Header() {
  const { pathname, search } = useLocation()
  const sesion = leerSesion()
  const esAdmin = Boolean(sesion && sesion.esAdmin)
  const tema = useTema()
  const oscuro = tema === 'oscuro'
  const [abierto, setAbierto] = useState(false)
  const barraRef = useRef<HTMLElement>(null)

  // La altura real de la barra alimenta `--barra-alto` (posición del menú móvil).
  useEffect(() => {
    const medir = () => {
      if (barraRef.current) {
        document.documentElement.style.setProperty('--barra-alto', barraRef.current.offsetHeight + 'px')
      }
    }
    medir()
    window.addEventListener('resize', medir)
    return () => window.removeEventListener('resize', medir)
  }, [])

  // Cerrar el menú al navegar (incluido un cambio de búsqueda con la misma ruta).
  useEffect(() => {
    setAbierto(false)
  }, [pathname, search])

  useEffect(() => {
    document.body.classList.toggle('menu-abierto', abierto)
    const alPulsar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAbierto(false)
    }
    if (abierto) document.addEventListener('keydown', alPulsar)
    return () => {
      document.body.classList.remove('menu-abierto')
      document.removeEventListener('keydown', alPulsar)
    }
  }, [abierto])

  const activo = (ruta: string) => (pathname === ruta ? 'activo' : undefined)

  return (
    <>
      <header className="barra" ref={barraRef}>
        <a className="marca" href="#/">
          UP<span>Market</span>
        </a>
        {sesion && (
          <>
            <div id="buscar-nav">
              <Busqueda sufijo="nav" />
            </div>
            <div id="categorias-nav">
              <CategoriasMenu />
            </div>
          </>
        )}
        <div className="barra__fin">
          <nav id="nav" aria-label="Principal">
            {sesion ? (
              <>
                <a href="#/" className={activo('/')}>
                  Catálogo
                </a>
                {esAdmin ? (
                  <a href="/admin/">Admin</a>
                ) : (
                  <a href="#/publicar" className="cta">
                    Publicar
                  </a>
                )}
              </>
            ) : (
              <>
                <a href="#/login" className={activo('/login')}>
                  Ingresar
                </a>
                <a href="#/registro" className="cta">
                  Crear cuenta
                </a>
              </>
            )}
          </nav>
          <div className="barra__acciones">
            {sesion ? (
              <>
                {!esAdmin && <MensajesNav />}
                <MenuPerfil />
              </>
            ) : (
              <button
                className="boton-tema"
                type="button"
                onClick={alternarTema}
                aria-label={oscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                aria-pressed={oscuro}
                title={oscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              >
                <Moon className="icono-luna" />
                <Sun className="icono-sol" />
              </button>
            )}
            <button
              className="menu"
              type="button"
              aria-label="Abrir menú"
              aria-expanded={abierto}
              aria-controls="menu-panel"
              onClick={() => setAbierto((v) => !v)}
            >
              <MenuIcon className="icono-menu" />
              <X className="icono-cerrar" />
            </button>
          </div>
        </div>
      </header>

      <div className="menu-scrim" hidden={!abierto} onClick={() => setAbierto(false)} />
      <div
        id="menu-panel"
        className={'menu-panel' + (abierto ? ' abierto' : '')}
        role="dialog"
        aria-modal="true"
        aria-label="Menú"
        hidden={!abierto}
      >
        <div className="menu-panel__interior">
          <Busqueda sufijo="movil" />
          {sesion ? (
            <>
              <a href="#/" className={activo('/')}>
                Catálogo
              </a>
              {esAdmin ? (
                <a href="/admin/">Admin</a>
              ) : (
                <a href="#/publicar" className="menu-panel__cta">
                  Publicar
                </a>
              )}
              {!esAdmin && (
                <a href="#/mias" className={activo('/mias')}>
                  Mis publicaciones
                </a>
              )}
              {!esAdmin && (
                <a href="#/mensajes" className={activo('/mensajes')}>
                  Mensajes
                </a>
              )}
              <a href="#/perfil" className={activo('/perfil')}>
                Perfil
              </a>
              <button type="button" className="menu-panel__salir" onClick={cerrarSesion}>
                Cerrar sesión
              </button>
            </>
          ) : (
            <>
              <a href="#/login">Ingresar</a>
              <a href="#/registro" className="menu-panel__cta">
                Crear cuenta
              </a>
            </>
          )}
        </div>
      </div>
    </>
  )
}
