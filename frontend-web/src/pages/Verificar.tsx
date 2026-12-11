import { useEffect, useRef, useState, type FormEvent } from 'react'
import { api, ErrorApi } from '../lib/api'
import { guardarCorreoPendiente } from '../lib/sesion'
import { esCorreoInstitucional, MSG_CORREO_INSTITUCIONAL } from '../lib/telefono'
import { Boton, PanelAcceso } from '../components/acceso'

type Estado = 'cargando' | 'ok' | 'expirado' | 'invalido' | 'error' | 'sinToken'

export default function Verificar() {
  const [estado, setEstado] = useState<Estado>('cargando')
  const [correo, setCorreo] = useState('')
  const [errorNuevo, setErrorNuevo] = useState<string | null>(null)
  const ejecutado = useRef(false)

  useEffect(() => {
    if (ejecutado.current) return
    ejecutado.current = true

    const hash = window.location.hash || ''
    const indice = hash.indexOf('?')
    const parametros = new URLSearchParams(indice >= 0 ? hash.slice(indice + 1) : '')
    const token = parametros.get('token') || ''

    // Nunca se registra el token y se quita de la barra de direcciones antes de usarlo.
    try {
      window.history.replaceState(
        window.history.state,
        '',
        window.location.pathname + window.location.search + '#/verificar',
      )
    } catch {
      /* sin history */
    }

    if (!token) {
      setEstado('sinToken')
      return
    }

    api('POST', '/api/auth/verify-email', { token })
      .then(() => setEstado('ok'))
      .catch((e: unknown) => {
        if (e instanceof ErrorApi && e.codigo === 'TOKEN_EXPIRADO') setEstado('expirado')
        else if (e instanceof ErrorApi && e.codigo === 'TOKEN_INVALIDO') setEstado('invalido')
        else setEstado('error')
      })
  }, [])

  function irAIngresar() {
    window.location.hash = '#/login'
  }

  function enviarNuevo(ev: FormEvent) {
    ev.preventDefault()
    const c = correo.trim().toLowerCase()
    if (!esCorreoInstitucional(c)) {
      setErrorNuevo(MSG_CORREO_INSTITUCIONAL)
      return
    }
    guardarCorreoPendiente(c)
    window.location.hash = '#/confirma-tu-correo'
  }

  return (
    <PanelAcceso>
      {estado === 'cargando' && (
        <>
          <h1>Confirmando tu correo…</h1>
          <p className="acceso__sub">Espera un momento.</p>
        </>
      )}

      {estado === 'ok' && (
        <>
          <h1>¡Correo confirmado!</h1>
          <div className="acciones">
            <Boton onClick={irAIngresar}>Ingresar</Boton>
          </div>
        </>
      )}

      {estado === 'sinToken' && (
        <>
          <h1>Este enlace no es válido o ya se usó.</h1>
          <p className="acceso__pie">
            <a href="#/login">Ir a ingresar</a>
          </p>
        </>
      )}

      {estado === 'invalido' && (
        <>
          <h1>Este enlace no es válido o ya se usó.</h1>
          <p className="acceso__pie">
            <a href="#/login">Ir a ingresar</a>
          </p>
        </>
      )}

      {estado === 'error' && (
        <>
          <h1>No pudimos confirmar tu correo.</h1>
          <p className="acceso__sub">Revisa tu conexión e intenta de nuevo.</p>
          <p className="acceso__pie">
            <a href="#/login">Ir a ingresar</a>
          </p>
        </>
      )}

      {estado === 'expirado' && (
        <>
          <h1>El enlace venció.</h1>
          <form noValidate onSubmit={enviarNuevo}>
            <label htmlFor="correo-verificar">Correo</label>
            <input
              id="correo-verificar"
              type="email"
              inputMode="email"
              autoCapitalize="none"
              spellCheck={false}
              required
              autoComplete="username"
              maxLength={120}
              placeholder="tucorreo@unipamplona.edu.co"
              aria-describedby="error-verificar"
              value={correo}
              onChange={(e) => {
                setCorreo(e.target.value)
                setErrorNuevo(null)
              }}
            />
            <p className="error" id="error-verificar" role="alert" hidden={!errorNuevo}>
              {errorNuevo}
            </p>
            <div className="acciones">
              <Boton type="submit">Enviar un enlace nuevo</Boton>
            </div>
          </form>
          <p className="acceso__pie">
            <a href="#/login">Ir a ingresar</a>
          </p>
        </>
      )}
    </PanelAcceso>
  )
}
