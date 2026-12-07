import { useEffect, useRef, useState, type FormEvent } from 'react'
import { api, ErrorApi } from '../lib/api'
import { Boton, CampoClave, PanelAcceso } from '../components/acceso'

type Vista = 'formulario' | 'exito' | 'expirado' | 'invalido' | 'sinToken'

/** Formulario para cambiar la contraseña con el token que llega por correo. */
export default function Restablecer() {
  const [token, setToken] = useState('')
  const [listo, setListo] = useState(false)
  const [vista, setVista] = useState<Vista>('formulario')
  const [clave, setClave] = useState('')
  const [clave2, setClave2] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [cargando, setCargando] = useState(false)
  const claveRef = useRef<HTMLInputElement>(null)
  const ejecutado = useRef(false)

  useEffect(() => {
    if (ejecutado.current) return
    ejecutado.current = true

    const hash = window.location.hash || ''
    const indice = hash.indexOf('?')
    const parametros = new URLSearchParams(indice >= 0 ? hash.slice(indice + 1) : '')
    const valor = parametros.get('token') || ''

    // Nunca se registra el token y se quita de la barra de direcciones antes de usarlo.
    try {
      window.history.replaceState(
        window.history.state,
        '',
        window.location.pathname + window.location.search + '#/restablecer',
      )
    } catch {
      /* sin history */
    }

    setToken(valor)
    setVista(valor ? 'formulario' : 'sinToken')
    setListo(true)
  }, [])

  useEffect(() => {
    if (listo && vista === 'formulario' && window.matchMedia('(pointer:fine)').matches) {
      claveRef.current?.focus()
    }
  }, [listo, vista])

  async function enviar(e: FormEvent) {
    e.preventDefault()
    const problema = !clave
      ? 'Escribe tu nueva contraseña.'
      : clave.length < 6
        ? 'Usa al menos 6 caracteres.'
        : !clave2
          ? 'Repite la contraseña.'
          : clave !== clave2
            ? 'Las contraseñas no coinciden.'
            : null

    if (problema) {
      setError(problema)
      claveRef.current?.focus()
      return
    }

    setError(null)
    setCargando(true)
    try {
      await api('POST', '/api/auth/reset-password', { token, password: clave })
      setVista('exito')
    } catch (e) {
      if (e instanceof ErrorApi && e.codigo === 'TOKEN_EXPIRADO') setVista('expirado')
      else if (e instanceof ErrorApi && e.codigo === 'TOKEN_INVALIDO') setVista('invalido')
      else setError(e instanceof Error ? e.message : 'No pudimos cambiar la contraseña. Intenta de nuevo.')
    } finally {
      setCargando(false)
    }
  }

  if (!listo) {
    return (
      <PanelAcceso>
        <h1>Preparando el cambio…</h1>
      </PanelAcceso>
    )
  }

  if (vista === 'exito') {
    return (
      <PanelAcceso>
        <h1>¡Contraseña actualizada!</h1>
        <p className="acceso__sub">Ya puedes ingresar con tu nueva contraseña.</p>
        <div className="acciones">
          <Boton onClick={() => (window.location.hash = '#/login')}>Ingresar</Boton>
        </div>
      </PanelAcceso>
    )
  }

  if (vista === 'expirado') {
    return (
      <PanelAcceso>
        <h1>El enlace venció.</h1>
        <p className="acceso__sub">Por seguridad, los enlaces duran una hora. Solicita uno nuevo.</p>
        <p className="acceso__pie">
          <a href="#/recuperar">Solicitar un enlace nuevo</a>
        </p>
      </PanelAcceso>
    )
  }

  if (vista === 'invalido' || vista === 'sinToken') {
    return (
      <PanelAcceso>
        <h1>Este enlace no es válido o ya se usó.</h1>
        <p className="acceso__pie">
          <a href="#/recuperar">Solicitar un enlace nuevo</a> · <a href="#/login">Ir a ingresar</a>
        </p>
      </PanelAcceso>
    )
  }

  return (
    <PanelAcceso>
      <h1>Cambia tu contraseña</h1>
      <p className="acceso__sub">Escribe y confirma tu nueva contraseña.</p>
      <form noValidate onSubmit={enviar}>
        <CampoClave
          id="nueva-clave"
          etiqueta="Nueva contraseña"
          ayuda="(mínimo 6 caracteres)"
          ariaDescribedBy="error-restablecer"
          value={clave}
          onChange={(v) => {
            setClave(v)
            setError(null)
          }}
          inputRef={claveRef}
        />
        <CampoClave
          id="confirmar-clave"
          etiqueta="Confirmar contraseña"
          ariaDescribedBy="error-restablecer"
          value={clave2}
          onChange={(v) => {
            setClave2(v)
            setError(null)
          }}
        />
        <p className="error" id="error-restablecer" role="alert" hidden={!error}>
          {error}
        </p>
        <div className="acciones">
          <Boton type="submit" cargando={cargando} etiquetaCargando="Cambiando…">
            Confirmar
          </Boton>
        </div>
      </form>
      <p className="acceso__pie">
        <a href="#/login">Volver a ingresar</a>
      </p>
    </PanelAcceso>
  )
}
