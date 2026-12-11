import { useEffect, useRef, useState, type FormEvent } from 'react'
import { api } from '../lib/api'
import { esCorreoInstitucional, MSG_CORREO_INSTITUCIONAL } from '../lib/telefono'
import { useTransicionAcceso } from '../lib/transicionAcceso'
import { Boton, PanelMarca, ReenviarCorreo, VolverInicio } from '../components/acceso'
import { Icono, ICONO_SOBRE } from '../components/Icono'

/** Solicitud del enlace de recuperación de contraseña. */
export default function Recuperar() {
  const [correo, setCorreo] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [cargando, setCargando] = useState(false)
  const [enviado, setEnviado] = useState(false)
  const correoRef = useRef<HTMLInputElement>(null)
  const tarjetaRef = useRef<HTMLDivElement>(null)
  useTransicionAcceso(tarjetaRef)

  useEffect(() => {
    if (window.matchMedia('(pointer:fine)').matches) correoRef.current?.focus()
  }, [])

  async function enviar(e: FormEvent) {
    e.preventDefault()
    const c = correo.trim().toLowerCase()
    const problema = !c
      ? 'Escribe el correo de la cuenta.'
      : !esCorreoInstitucional(c)
        ? MSG_CORREO_INSTITUCIONAL
        : null

    if (problema) {
      setError(problema)
      correoRef.current?.focus()
      return
    }

    setError(null)
    setCargando(true)
    try {
      await api('POST', '/api/auth/forgot-password', { username: c })
      setEnviado(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos enviar el correo. Intenta de nuevo.')
    } finally {
      setCargando(false)
    }
  }

  if (enviado) {
    return (
      <div className="acceso acceso--login" ref={tarjetaRef}>
        <PanelMarca />
        <div className="acceso__form">
          <VolverInicio />
          <span className="acceso__icono">
            <Icono d={ICONO_SOBRE} tamano={32} />
          </span>
          <h1>Revisa tu correo</h1>
          <p className="acceso__sub">
            Si el correo está registrado, te enviamos un enlace para cambiar la contraseña.
          </p>
          <ul className="acceso__pistas">
            <li>Revisa también la carpeta de spam o promociones.</li>
            <li>El enlace vence en 1 hora.</li>
            <li>Puedes pedir otro correo cada 60 segundos.</li>
          </ul>
          <ReenviarCorreo
            obtenerCorreo={() => correo}
            esCampo={false}
            ruta="/api/auth/forgot-password"
            mensajeExito="Te enviamos otro enlace si la cuenta existe."
            iniciarEspera
          />
          <p className="acceso__pie">
            <a href="#/login">Volver a ingresar</a> ·{' '}
            <a
              href="#/recuperar"
              onClick={(e) => {
                e.preventDefault()
                setEnviado(false)
                setCorreo('')
                setError(null)
              }}
            >
              Usar otro correo
            </a>
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="acceso acceso--login" ref={tarjetaRef}>
      <PanelMarca />
      <form className="acceso__form" noValidate onSubmit={enviar}>
        <VolverInicio />
        <h1>Recupera tu contraseña</h1>
        <p className="acceso__sub">
          Escribe el correo de la cuenta y te enviaremos un enlace para cambiarla.
        </p>
        <label htmlFor="correo-recuperar">Correo de la cuenta a recuperar</label>
        <input
          ref={correoRef}
          id="correo-recuperar"
          type="email"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          required
          autoComplete="username"
          maxLength={120}
          placeholder="tucorreo@unipamplona.edu.co"
          aria-describedby="error-recuperar"
          value={correo}
          onChange={(e) => {
            setCorreo(e.target.value)
            setError(null)
          }}
        />
        <p className="error" id="error-recuperar" role="alert" hidden={!error}>
          {error}
        </p>
        <div className="acciones">
          <Boton type="submit" cargando={cargando} etiquetaCargando="Enviando…">
            Enviar correo de recuperación
          </Boton>
        </div>
        <p className="acceso__pie">
          <a href="#/login">¿Ya la recordaste? Ingresa</a>
        </p>
      </form>
    </div>
  )
}
