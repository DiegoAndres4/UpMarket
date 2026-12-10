import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { api, leerSesion } from '../lib/api'
import { Footer } from './Footer'
import { Header } from './Header'
import { NotificadorChat } from './NotificadorChat'

/** La presencia se refresca cada 30 s: con dos latidos de margen, el chat la da por viva un minuto. */
const INTERVALO_PRESENCIA = 30_000

const TITULOS: Record<string, string> = {
  '/login': 'Ingresar · UPMarket',
  '/registro': 'Crear cuenta · UPMarket',
  '/recuperar': 'Recuperar contraseña · UPMarket',
  '/restablecer': 'Cambiar contraseña · UPMarket',
  '/publicar': 'Publicar · UPMarket',
  '/mias': 'Mis publicaciones · UPMarket',
  '/perfil': 'Mi perfil · UPMarket',
  '/mensajes': 'Chats · UPMarket',
  '/verificar': 'Confirmar correo · UPMarket',
  '/confirma-tu-correo': 'Confirma tu correo · UPMarket',
}

function tituloDe(pathname: string, haySesion: boolean): string {
  if (pathname === '/') {
    return haySesion ? 'Catálogo · UPMarket' : 'UPMarket · La cartelera de la sede'
  }
  if (pathname.startsWith('/p/')) return 'Detalle de publicación · UPMarket'
  if (pathname.startsWith('/editar/')) return 'Editar publicación · UPMarket'
  if (pathname.startsWith('/pagar/')) return 'Pagar publicación · UPMarket'
  if (pathname.startsWith('/interesados/')) return 'Personas interesadas · UPMarket'
  if (pathname.startsWith('/vendedor/')) return 'Vendedor · UPMarket'
  if (pathname.startsWith('/mensajes/')) return 'Conversación · UPMarket'
  return TITULOS[pathname] ?? 'UPMarket · Mercado de estudiantes'
}

export function Layout() {
  const { pathname } = useLocation()
  const sesion = leerSesion()
  const haySesion = Boolean(sesion)

  const acceso =
    pathname === '/login' ||
    pathname === '/registro' ||
    pathname === '/recuperar' ||
    pathname === '/restablecer' ||
    pathname === '/confirma-tu-correo' ||
    pathname === '/verificar'
  const landing = pathname === '/' && !haySesion
  const mensajes = pathname === '/mensajes' || pathname.startsWith('/mensajes/')

  useEffect(() => {
    document.body.classList.toggle('pantalla-acceso', acceso)
    document.body.classList.toggle('pantalla-landing', landing)
    document.body.classList.toggle('pantalla-mensajes', mensajes)
    return () => {
      document.body.classList.remove('pantalla-acceso', 'pantalla-landing', 'pantalla-mensajes')
    }
  }, [acceso, landing, mensajes])

  // El teclado del celular no encoge `100dvh` en iOS (y en Android lo hace a saltos), así
  // que la pantalla de mensajes se ata a la altura visible real del `visualViewport`: el
  // campo de escritura queda siempre justo encima del teclado y no debajo.
  useEffect(() => {
    if (!mensajes) return
    const vv = window.visualViewport
    const raiz = document.documentElement
    const aplicar = () => {
      if (vv) {
        raiz.style.setProperty('--vv-alto', vv.height + 'px')
        raiz.style.setProperty('--vv-arriba', vv.offsetTop + 'px')
      }
      // iOS desplaza la página al enfocar el campo y a veces no vuelve al cerrar el teclado.
      if (window.scrollY !== 0) window.scrollTo(0, 0)
    }
    aplicar()
    vv?.addEventListener('resize', aplicar)
    vv?.addEventListener('scroll', aplicar)
    window.addEventListener('resize', aplicar)
    return () => {
      vv?.removeEventListener('resize', aplicar)
      vv?.removeEventListener('scroll', aplicar)
      window.removeEventListener('resize', aplicar)
      raiz.style.removeProperty('--vv-alto')
      raiz.style.removeProperty('--vv-arriba')
    }
  }, [mensajes])

  useEffect(() => {
    document.title = tituloDe(pathname, haySesion)
    window.scrollTo(0, 0)
    // Al cambiar de vista el foco se pierde: devolverlo al título.
    const h1 = document.querySelector<HTMLElement>('#app h1')
    if (h1) {
      h1.setAttribute('tabindex', '-1')
      h1.focus({ preventScroll: true })
    }
  }, [pathname, haySesion])

  // Latido de presencia: vale para cualquier pantalla, no solo la de mensajes.
  useEffect(() => {
    if (!haySesion) return
    const latir = () => {
      api('POST', '/api/presencia').catch(() => {
        /* si falla, el siguiente latido reintenta */
      })
    }
    latir()
    const intervalo = window.setInterval(latir, INTERVALO_PRESENCIA)
    const alVolver = () => {
      if (document.visibilityState === 'visible') latir()
    }
    document.addEventListener('visibilitychange', alVolver)
    return () => {
      window.clearInterval(intervalo)
      document.removeEventListener('visibilitychange', alVolver)
    }
  }, [haySesion])

  return (
    <>
      <a
        className="salto"
        href="#app"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('app')?.focus()
        }}
      >
        Saltar al contenido
      </a>
      <Header />
      <main id="app" className="contenedor" tabIndex={-1}>
        <Outlet />
      </main>
      <div id="aviso" className="aviso" role="status" aria-atomic="true" hidden />
      <NotificadorChat haySesion={haySesion} />
      {!mensajes && <Footer />}
    </>
  )
}
