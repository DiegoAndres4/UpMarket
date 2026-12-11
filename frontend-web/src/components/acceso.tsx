import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { api } from '../lib/api'
import { esCorreoInstitucional, formatoCel, MSG_CORREO_INSTITUCIONAL } from '../lib/telefono'
import { Icono, ICONO_VISTA } from './Icono'

/* Piezas compartidas por las pantallas de acceso (login, registro, verificación).
   Portadas de `frontend/js/app.js` (panelMarca, campoClave, campoCelular, crearReenviar). */

export function PanelMarca() {
  return (
    <aside className="acceso__marca" aria-label="UPMarket">
      <p className="acceso__logo">
        UP<span>Market</span>
      </p>
      <ul className="acceso__lista">
        <li>Publica lo que quieres vender</li>
        <li>Encuentra artículos de otros estudiantes</li>
        <li>Contacta al vendedor directamente</li>
      </ul>
      <img
        className="acceso__mascota"
        src="/mascota-upmarket.png"
        alt=""
        width={241}
        height={360}
        aria-hidden="true"
      />
      <div>
        <p className="acceso__lema">
          Compra, vende e intercambia entre estudiantes de la Universidad de Pamplona.
        </p>
        <p className="acceso__lugar">Villa del Rosario · Norte de Santander</p>
      </div>
    </aside>
  )
}

export function VolverInicio() {
  return (
    <a className="marca acceso__volver" href="#/" aria-label="UPMarket, volver al inicio">
      UP<span>Market</span>
    </a>
  )
}

/** Variante genérica (confirma correo, verificar): `.acceso` con `.acceso__form`. */
export function PanelAcceso({ children }: { children: ReactNode }) {
  return (
    <div className="acceso">
      <PanelMarca />
      <div className="acceso__form">
        <VolverInicio />
        {children}
      </div>
    </div>
  )
}

type BotonProps = {
  type?: 'button' | 'submit'
  cargando?: boolean
  etiquetaCargando?: string
  className?: string
  disabled?: boolean
  onClick?: () => void
  children: ReactNode
}

/** Botón con el mismo estado de carga que `cargandoEn` (spinner + etiqueta). */
export function Boton({
  type = 'button',
  cargando = false,
  etiquetaCargando = 'Enviando…',
  className,
  disabled,
  onClick,
  children,
}: BotonProps) {
  return (
    <button
      type={type}
      className={'btn' + (className ? ' ' + className : '')}
      disabled={disabled || cargando}
      aria-busy={cargando}
      onClick={onClick}
    >
      {cargando ? (
        <>
          <span className="spinner" aria-hidden="true" />
          <span>{etiquetaCargando}</span>
        </>
      ) : (
        children
      )}
    </button>
  )
}

type CampoClaveProps = {
  id: string
  etiqueta: string
  ayuda?: string
  autoComplete?: string
  ariaDescribedBy?: string
  value: string
  onChange: (valor: string) => void
  inputRef?: RefObject<HTMLInputElement>
}

/** Campo de contraseña con botón de mostrar/ocultar. */
export function CampoClave({
  id,
  etiqueta,
  ayuda,
  autoComplete = 'new-password',
  ariaDescribedBy,
  value,
  onChange,
  inputRef,
}: CampoClaveProps) {
  const [visible, setVisible] = useState(false)
  return (
    <>
      <label htmlFor={id}>
        {etiqueta}
        {ayuda ? <small> {ayuda}</small> : null}
      </label>
      <div className="clave-control">
        <input
          ref={inputRef}
          id={id}
          type={visible ? 'text' : 'password'}
          required
          minLength={6}
          maxLength={72}
          autoComplete={autoComplete}
          aria-describedby={ariaDescribedBy}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <button
          type="button"
          aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          aria-controls={id}
          aria-pressed={visible}
          title={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          onClick={() => setVisible((v) => !v)}
        >
          <Icono d={ICONO_VISTA} />
        </button>
      </div>
    </>
  )
}

/** Celular con el prefijo +57 fijo; formatea al salir del campo. */
export function CampoCelular({
  id,
  value,
  onChange,
}: {
  id: string
  value: string
  onChange: (valor: string) => void
}) {
  return (
    <div className="tel">
      <span className="prefijo" aria-hidden="true">
        +57
      </span>
      <input
        id={id}
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        placeholder="300 123 4567"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={(e) => onChange(formatoCel(e.target.value))}
      />
    </div>
  )
}

type ReenviarProps = {
  obtenerCorreo: () => string
  esCampo: boolean
  mensajeExito?: string
  iniciarEspera?: boolean
  /** Endpoint de reenvío; por defecto, el de verificación de correo. */
  ruta?: string
}

/** Botón «Reenviar correo» con cuenta atrás de 60 s. */
export function ReenviarCorreo({
  obtenerCorreo,
  esCampo,
  mensajeExito,
  iniciarEspera = false,
  ruta = '/api/auth/resend-verification',
}: ReenviarProps) {
  const [restante, setRestante] = useState(0)
  const [estado, setEstado] = useState<string | null>(null)
  const [cargando, setCargando] = useState(false)
  const temporizador = useRef<number | null>(null)

  const esperar = () => {
    setRestante(60)
    if (temporizador.current) window.clearInterval(temporizador.current)
    temporizador.current = window.setInterval(() => {
      setRestante((r) => {
        const siguiente = r - 1
        if (siguiente <= 0) {
          if (temporizador.current) window.clearInterval(temporizador.current)
          temporizador.current = null
          return 0
        }
        return siguiente
      })
    }, 1000)
  }

  useEffect(() => {
    if (iniciarEspera) esperar()
    return () => {
      if (temporizador.current) window.clearInterval(temporizador.current)
    }
    // Solo al montar: la espera inicial depende de si el correo se acaba de enviar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function enviar() {
    if (restante > 0 || cargando) return
    const destino = String(obtenerCorreo() || '').trim().toLowerCase()
    if (esCampo && !esCorreoInstitucional(destino)) {
      setEstado(MSG_CORREO_INSTITUCIONAL)
      return
    }
    setCargando(true)
    try {
      await api('POST', ruta, { username: destino })
      setEstado(mensajeExito || 'Te enviamos otro enlace a ' + destino + '.')
      esperar()
    } catch {
      setEstado('No pudimos reenviar el correo. Intenta de nuevo.')
    } finally {
      setCargando(false)
    }
  }

  return (
    <>
      <div className="acciones">
        <Boton onClick={enviar} cargando={cargando} etiquetaCargando="Enviando…" disabled={restante > 0}>
          {restante > 0 ? `Reenviar en ${restante} s` : 'Reenviar correo'}
        </Boton>
      </div>
      <p className="acceso__pie" role="status" aria-live="polite" hidden={!estado}>
        {estado}
      </p>
    </>
  )
}
