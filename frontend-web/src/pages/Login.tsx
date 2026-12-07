import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ErrorApi } from '../lib/api'
import { guardarCorreoPendiente, iniciarSesion } from '../lib/sesion'
import { esUsuarioLogin } from '../lib/telefono'
import { useTransicionAcceso } from '../lib/transicionAcceso'
import { Boton, CampoClave, PanelMarca, VolverInicio } from '../components/acceso'

export default function Login() {
  const [correo, setCorreo] = useState('')
  const [clave, setClave] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [cargando, setCargando] = useState(false)
  const correoRef = useRef<HTMLInputElement>(null)
  const claveRef = useRef<HTMLInputElement>(null)
  const tarjetaRef = useRef<HTMLDivElement>(null)
  useTransicionAcceso(tarjetaRef)

  useEffect(() => {
    if (window.matchMedia('(pointer:fine)').matches) correoRef.current?.focus()
  }, [])

  async function enviar(e: FormEvent) {
    e.preventDefault()
    const c = correo.trim().toLowerCase()
    const problema = !c
      ? 'Escribe tu correo o usuario'
      : !esUsuarioLogin(c)
        ? 'Escribe un correo válido o el usuario admin'
        : !clave
          ? 'Escribe tu contraseña'
          : clave.length < 6
            ? 'La contraseña debe tener al menos 6 caracteres'
            : null

    if (problema) {
      setError(problema)
      const campo = !c || !esUsuarioLogin(c) ? correoRef : claveRef
      campo.current?.focus()
      return
    }

    setError(null)
    setCargando(true)
    try {
      await iniciarSesion(c, clave)
    } catch (e) {
      if (e instanceof ErrorApi && e.estado === 403 && e.codigo === 'EMAIL_NO_VERIFICADO') {
        guardarCorreoPendiente(c)
        window.location.hash = '#/confirma-tu-correo'
      } else if (e instanceof ErrorApi && e.estado === 403 && e.codigo === 'CUENTA_BLOQUEADA') {
        setError('Tu cuenta está bloqueada. Escríbenos si crees que es un error.')
        claveRef.current?.focus()
      } else {
        setError(e instanceof Error ? e.message : 'No pudimos ingresar.')
        claveRef.current?.focus()
      }
    } finally {
      setCargando(false)
    }
  }

  return (
    <div className="acceso acceso--login" ref={tarjetaRef}>
      <PanelMarca />
      <form className="acceso__form" noValidate onSubmit={enviar}>
        <VolverInicio />
        <h1>Ingresar a UPMarket</h1>
        <p className="acceso__sub">Tus publicaciones, tus ventas y tus mensajes.</p>
        <label htmlFor="correo">Correo o usuario</label>
        <input
          ref={correoRef}
          id="correo"
          type="text"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          required
          autoComplete="username"
          maxLength={120}
          placeholder="tucorreo@ejemplo.com o admin"
          aria-describedby="error-login"
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
        />
        <CampoClave
          id="clave"
          etiqueta="Contraseña"
          autoComplete="current-password"
          ariaDescribedBy="error-login"
          value={clave}
          onChange={setClave}
          inputRef={claveRef}
        />
        <p className="acceso__pie acceso__olvide">
          <a href="#/recuperar">¿Has olvidado tu contraseña?</a>
        </p>
        <p className="error" id="error-login" role="alert" hidden={!error}>
          {error}
        </p>
        <div className="acciones">
          <Boton type="submit" cargando={cargando} etiquetaCargando="Ingresando…">
            Ingresar
          </Boton>
        </div>
        <p className="acceso__pie">
          ¿No tienes cuenta? <a href="#/registro">Crea tu cuenta</a>
        </p>
      </form>
    </div>
  )
}
