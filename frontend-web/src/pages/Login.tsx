import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ErrorApi } from '../lib/api'
import {
  completarAcceso,
  guardarCorreoPendiente,
  solicitarAcceso,
  verificarCodigoAcceso,
} from '../lib/sesion'
import { esUsuarioLogin } from '../lib/telefono'
import { useTransicionAcceso } from '../lib/transicionAcceso'
import { Boton, CampoClave, PanelMarca, VolverInicio } from '../components/acceso'

export default function Login() {
  const [correo, setCorreo] = useState('')
  const [clave, setClave] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [cargando, setCargando] = useState(false)
  const [desafio, setDesafio] = useState<string | null>(null)
  const [correoAcceso, setCorreoAcceso] = useState('')
  const [codigo, setCodigo] = useState('')
  const correoRef = useRef<HTMLInputElement>(null)
  const claveRef = useRef<HTMLInputElement>(null)
  const codigoRef = useRef<HTMLInputElement>(null)
  const tarjetaRef = useRef<HTMLDivElement>(null)
  useTransicionAcceso(tarjetaRef)

  useEffect(() => {
    if (desafio) codigoRef.current?.focus()
    else if (window.matchMedia('(pointer:fine)').matches) correoRef.current?.focus()
  }, [desafio])

  async function entrarConToken(token: string, usuario: string) {
    try {
      await completarAcceso(token, usuario)
    } catch (e) {
      setDesafio(null)
      setError(e instanceof Error ? e.message : 'No pudimos ingresar.')
    }
  }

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
      const resultado = await solicitarAcceso(c, clave)
      if (resultado.tipo === 'codigo') {
        setCorreoAcceso(c)
        setDesafio(resultado.challengeId)
        setCodigo('')
        return
      }
      await entrarConToken(resultado.token, c)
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

  async function verificarCodigo(e: FormEvent) {
    e.preventDefault()
    if (!desafio) return
    const limpio = codigo.replace(/\D/g, '')
    if (limpio.length !== 6) {
      setError('Escribe el código de 6 dígitos.')
      codigoRef.current?.focus()
      return
    }

    setError(null)
    setCargando(true)
    try {
      const token = await verificarCodigoAcceso(desafio, limpio)
      await entrarConToken(token, correoAcceso)
    } catch (e) {
      if (e instanceof ErrorApi && e.codigo === 'CODIGO_INVALIDO') {
        setError('El código no es correcto.')
        codigoRef.current?.focus()
      } else if (e instanceof ErrorApi && e.codigo === 'CODIGO_EXPIRADO') {
        setDesafio(null)
        setError('El código venció. Vuelve a ingresar.')
      } else if (e instanceof ErrorApi && e.codigo === 'DEMASIADOS_INTENTOS') {
        setDesafio(null)
        setError('Demasiados intentos. Espera un minuto y vuelve a ingresar.')
      } else {
        setError(e instanceof Error ? e.message : 'No pudimos verificar el código.')
        codigoRef.current?.focus()
      }
    } finally {
      setCargando(false)
    }
  }

  function volverACredenciales() {
    setDesafio(null)
    setCodigo('')
    setError(null)
    setCargando(false)
  }

  return (
    <div className="acceso acceso--login" ref={tarjetaRef}>
      <PanelMarca />
      {desafio ? (
        <form className="acceso__form" noValidate onSubmit={verificarCodigo}>
          <VolverInicio />
          <h1>Verifica tu acceso</h1>
          <p className="acceso__sub">
            Enviamos un código de 6 dígitos a {correoAcceso}. Ingrésalo para continuar.
          </p>
          <label htmlFor="codigo-acceso">Código de verificación</label>
          <input
            ref={codigoRef}
            id="codigo-acceso"
            className="acceso__codigo"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]*"
            maxLength={6}
            required
            aria-describedby="error-login"
            value={codigo}
            onChange={(e) => {
              setCodigo(e.target.value.replace(/\D/g, '').slice(0, 6))
              setError(null)
            }}
          />
          <p className="error" id="error-login" role="alert" hidden={!error}>
            {error}
          </p>
          <div className="acciones">
            <Boton type="submit" cargando={cargando} etiquetaCargando="Verificando…">
              Verificar código
            </Boton>
          </div>
          <p className="acceso__pie">
            <a
              href="#/login"
              onClick={(e) => {
                e.preventDefault()
                volverACredenciales()
              }}
            >
              Volver a ingresar
            </a>
          </p>
        </form>
      ) : (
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
      )}
    </div>
  )
}
