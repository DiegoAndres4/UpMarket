import { useEffect, useRef, useState } from 'react'
import { Home, Moon, Sun } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { leerSesion } from '../lib/api'
import { alternarTema, useTema } from '../lib/tema'
import { Busqueda } from './Busqueda'
import { CategoriasMenu } from './CategoriasMenu'
import { MenuPerfil } from './MenuPerfil'
import { MensajesNav } from './MensajesNav'

export function Header() {
  const { pathname } = useLocation()
  const sesion = leerSesion()
  const esAdmin = Boolean(sesion && sesion.esAdmin)
  const tema = useTema()
  const oscuro = tema === 'oscuro'
  const [compacto, setCompacto] = useState(false)
  const barraRef = useRef<HTMLElement>(null)

  // En el chat no hay búsqueda ni desplazamiento: la barra nunca se compacta ahí.
  const enMensajes = pathname === '/mensajes' || pathname.startsWith('/mensajes/')

  // En móvil, al deslizar hacia abajo se oculta la fila superior (marca, accesos e
  // iconos) y al deslizar hacia arriba vuelve. Se exige un recorrido mínimo para que
  // no parpadee con el movimiento fino del dedo.
  useEffect(() => {
    if (enMensajes) {
      setCompacto(false)
      return
    }
    let ultimo = window.scrollY
    let acumulado = 0
    const alDesplazar = () => {
      const y = Math.max(0, window.scrollY)
      acumulado = Math.max(-60, Math.min(60, acumulado + (y - ultimo)))
      ultimo = y
      if (y < 40) {
        acumulado = 0
        setCompacto(false)
        return
      }
      if (acumulado >= 12) {
        acumulado = 0
        setCompacto(true)
      } else if (acumulado <= -12) {
        acumulado = 0
        setCompacto(false)
      }
    }
    window.addEventListener('scroll', alDesplazar, { passive: true })
    return () => window.removeEventListener('scroll', alDesplazar)
  }, [enMensajes])

  // La altura real de la barra alimenta `--barra-alto` (posición del menú móvil) y
  // `--barra-normal` (tope del plegado en la lista de chats). `--fila-alto` es el alto
  // de la fila superior: el catálogo la pliega por altura, así que el buscador y el
  // botón de categorías nunca pueden quedar cortados.
  useEffect(() => {
    let altoNormal = 0
    let altoFila = 0
    const medir = () => {
      const barra = barraRef.current
      if (!barra) return
      const raiz = document.documentElement
      const alto = barra.offsetHeight
      raiz.style.setProperty('--barra-alto', alto + 'px')
      // Durante las animaciones el ResizeObserver reporta alturas intermedias: se guarda
      // el mayor valor medido para que el tope no recorte la barra al volver.
      if (alto > altoNormal) {
        altoNormal = alto
        raiz.style.setProperty('--barra-normal', alto + 'px')
      }
      const fila = barra.querySelector<HTMLElement>('.barra__fila')
      if (!fila) return
      // `scrollHeight` da el alto real aunque el plegado la esté recortando; con
      // `display:contents` (escritorio) vale 0 y se ignora.
      const altoFilaActual = Math.max(fila.scrollHeight, fila.offsetHeight)
      if (altoFilaActual > altoFila) {
        altoFila = altoFilaActual
        raiz.style.setProperty('--fila-alto', altoFila + 'px')
      }
    }
    medir()
    const observador = new ResizeObserver(medir)
    if (barraRef.current) observador.observe(barraRef.current)
    window.addEventListener('resize', medir)
    return () => {
      observador.disconnect()
      window.removeEventListener('resize', medir)
    }
  }, [])

  const activo = (ruta: string) => (pathname === ruta ? 'activo' : undefined)

  return (
    <>
      <header className={'barra' + (compacto ? ' barra--compacta' : '')} ref={barraRef}>
        <div className="barra__fila">
          <a className="marca" href="#/">
            UP<span>Market</span>
          </a>
          {sesion && (
            <div className="barra__accesos">
              <a href="#/" className={'barra__acceso' + (pathname === '/' ? ' activo' : '')}>
                <Home size={12} aria-hidden="true" />
                Inicio
              </a>
              {esAdmin ? (
                <a href="/admin/" className="barra__acceso barra__acceso--cta">
                  Admin
                </a>
              ) : (
                <a href="#/publicar" className="barra__acceso barra__acceso--cta">
                  Publicar
                </a>
              )}
            </div>
          )}
          <div className={'barra__fin' + (sesion ? '' : ' barra__fin--invitado')}>
            <nav id="nav" aria-label="Principal" className={sesion ? undefined : 'nav-invitado'}>
              {sesion ? (
                <>
                  <a href="#/" className={activo('/')}>
                    <Home size={16} aria-hidden="true" />
                    Inicio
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
            </div>
          </div>
        </div>
        <div className="barra__busqueda">
          <div id="buscar-nav">
            <Busqueda sufijo="nav" />
          </div>
          <div id="categorias-nav">
            <CategoriasMenu />
          </div>
        </div>
      </header>
    </>
  )
}
