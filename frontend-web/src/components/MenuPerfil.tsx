import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { LogOut, Moon, Package, Sun, User } from 'lucide-react'
import { Avatar } from './Avatar'
import { api, leerSesion } from '../lib/api'
import { cerrarSesion } from '../lib/sesion'
import { alternarTema, useTema } from '../lib/tema'
import { nombreCorto } from '../lib/telefono'
import type { Perfil } from '../lib/tipos'

/** Avatar con menú desplegable de cuenta (Mi perfil, Mis publicaciones, tema, cerrar sesión). */
export function MenuPerfil() {
  const { pathname } = useLocation()
  const sesion = leerSesion()
  const tema = useTema()
  const oscuro = tema === 'oscuro'
  const [abierto, setAbierto] = useState(false)
  const [perfil, setPerfil] = useState<Perfil | null>(null)
  const contenedor = useRef<HTMLDivElement>(null)

  // Foto y nombre para el avatar; se refresca al cambiar de ruta (por si editaste el perfil).
  useEffect(() => {
    if (!sesion) return
    let vivo = true
    api<Perfil>('GET', '/api/perfil')
      .then((p) => {
        if (vivo) setPerfil(p)
      })
      .catch(() => {
        /* se mantiene el nombre corto */
      })
    return () => {
      vivo = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  useEffect(() => {
    setAbierto(false)
  }, [pathname])

  useEffect(() => {
    if (!abierto) return
    const fuera = (e: MouseEvent) => {
      if (contenedor.current && !contenedor.current.contains(e.target as Node)) setAbierto(false)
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

  // Mientras el menú está abierto, la barra no debe recortarlo: en el celular la fila
  // superior se pliega con `overflow:hidden` y el desplegable cae por debajo de ella.
  useEffect(() => {
    if (!abierto) return
    document.body.classList.add('perfil-menu-abierto')
    return () => document.body.classList.remove('perfil-menu-abierto')
  }, [abierto])

  if (!sesion) return null

  const nombre = perfil?.nombre || nombreCorto(sesion.usuario)
  const esAdmin = sesion.esAdmin

  const claseItem = (ruta: string) =>
    'perfil-menu__item' + (pathname === ruta ? ' activo' : '')

  return (
    <div className="perfil-menu" ref={contenedor}>
      <button
        type="button"
        className="perfil-menu__boton"
        aria-haspopup="menu"
        aria-expanded={abierto}
        aria-label="Mi cuenta"
        title="Mi cuenta"
        onClick={() => setAbierto((v) => !v)}
      >
        <Avatar url={perfil?.fotoUrl} nombre={nombre} clase="mediano" />
      </button>
      <div className="perfil-menu__panel" role="menu" hidden={!abierto}>
        <a href="#/perfil" role="menuitem" className={claseItem('/perfil')}>
          <User size={16} className="icono" />
          <span>Mi perfil</span>
        </a>
        {!esAdmin && (
          <a href="#/mias" role="menuitem" className={claseItem('/mias')}>
            <Package size={16} className="icono" />
            <span>Mis publicaciones</span>
          </a>
        )}
        <button
          type="button"
          role="menuitem"
          className="perfil-menu__item perfil-menu__tema"
          onClick={alternarTema}
        >
          {oscuro ? <Sun size={16} className="icono" /> : <Moon size={16} className="icono" />}
          <span className="boton-tema__texto">{oscuro ? 'Modo claro' : 'Modo oscuro'}</span>
        </button>
        <button
          type="button"
          role="menuitem"
          className="perfil-menu__item perfil-menu__salir"
          onClick={cerrarSesion}
        >
          <LogOut size={16} className="icono" />
          <span>Cerrar sesión</span>
        </button>
      </div>
    </div>
  )
}
