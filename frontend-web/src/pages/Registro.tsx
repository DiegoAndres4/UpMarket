import { useRef, useState, type FormEvent, type RefObject } from 'react'
import { api, CLAVE_PERFIL_PENDIENTE, ErrorApi } from '../lib/api'
import { guardarCorreoPendiente, marcarCorreoRecienEnviado } from '../lib/sesion'
import { esCelularCO, esCorreoInstitucional, MSG_CEL, MSG_CORREO_INSTITUCIONAL, soloDigitos, telParaApi } from '../lib/telefono'
import { useTransicionAcceso } from '../lib/transicionAcceso'
import { Boton, CampoCelular, CampoClave, PanelMarca, VolverInicio } from '../components/acceso'

type Errores = { nombre?: string; correo?: string; clave?: string; clave2?: string; tel?: string }

function CampoError({ id, mensaje }: { id: string; mensaje?: string }) {
  return (
    <p className="campo-error" id={id} hidden={!mensaje}>
      {mensaje}
    </p>
  )
}

export default function Registro() {
  const [nombre, setNombre] = useState('')
  const [correo, setCorreo] = useState('')
  const [clave, setClave] = useState('')
  const [clave2, setClave2] = useState('')
  const [tel, setTel] = useState('')
  const [errores, setErrores] = useState<Errores>({})
  const [error, setError] = useState<string | null>(null)
  const [cargando, setCargando] = useState(false)

  const nombreRef = useRef<HTMLInputElement>(null)
  const correoRef = useRef<HTMLInputElement>(null)
  const claveRef = useRef<HTMLInputElement>(null)
  const clave2Ref = useRef<HTMLInputElement>(null)
  const errorRef = useRef<HTMLDivElement>(null)
  const tarjetaRef = useRef<HTMLDivElement>(null)
  useTransicionAcceso(tarjetaRef)

  const limpiar = (campo: keyof Errores) =>
    setErrores((prev) => (prev[campo] ? { ...prev, [campo]: undefined } : prev))

  async function enviar(ev: FormEvent) {
    ev.preventDefault()
    setError(null)
    setErrores({})

    const c = correo.trim().toLowerCase()
    const nuevos: Errores = {}
    const orden: { ref: RefObject<HTMLInputElement> | null }[] = []
    if (nombre.trim().length < 2) {
      nuevos.nombre = 'Escribe tu nombre.'
      orden.push({ ref: nombreRef })
    }
    if (!c) {
      nuevos.correo = 'Escribe tu correo.'
      orden.push({ ref: correoRef })
    } else if (!esCorreoInstitucional(c)) {
      nuevos.correo = MSG_CORREO_INSTITUCIONAL
      orden.push({ ref: correoRef })
    }
    if (!clave) {
      nuevos.clave = 'Escribe una contraseña.'
      orden.push({ ref: claveRef })
    } else if (clave.length < 6) {
      nuevos.clave = 'Usa al menos 6 caracteres.'
      orden.push({ ref: claveRef })
    }
    if (!clave2) {
      nuevos.clave2 = 'Repite la contraseña.'
      orden.push({ ref: clave2Ref })
    } else if (clave !== clave2) {
      nuevos.clave2 = 'Las contraseñas no coinciden.'
      orden.push({ ref: clave2Ref })
    }
    if (soloDigitos(tel) && !esCelularCO(tel)) {
      nuevos.tel = MSG_CEL
      orden.push({ ref: null })
    }

    if (orden.length) {
      setErrores(nuevos)
      const primero = orden[0]
      if (primero.ref) primero.ref.current?.focus()
      else errorRef.current?.focus()
      return
    }

    // El celular es opcional, pero si se escribe debe estar libre antes de crear la cuenta.
    const telLimpio = soloDigitos(tel)
    if (telLimpio) {
      setCargando(true)
      try {
        const { disponible } = await api<{ disponible: boolean }>(
          'GET',
          '/api/publico/telefono-disponible?telefono=' + encodeURIComponent(telLimpio),
        )
        if (!disponible) {
          setErrores({ tel: 'Ese celular ya está registrado en otra cuenta.' })
          setCargando(false)
          return
        }
      } catch {
        // Si la comprobación falla, continuamos: el backend vuelve a validar al guardar el perfil.
      }
      setCargando(false)
    }

    setCargando(true)
    try {
      await api('POST', '/api/auth/register', { username: c, password: clave })
    } catch (e) {
      setCargando(false)
      if (e instanceof ErrorApi && e.estado === 409) {
        setErrores({ correo: 'Ese correo ya está registrado. Ingresa o usa otro.' })
        correoRef.current?.focus()
      } else if (e instanceof ErrorApi && e.estado === 400) {
        setError('Hay un dato que no cumple el formato. Revísalo e intenta de nuevo.')
        errorRef.current?.focus()
      } else {
        setError(e instanceof Error ? e.message : 'No pudimos crear la cuenta.')
        errorRef.current?.focus()
      }
      return
    }

    // Sin sesión todavía no se puede crear el perfil: se guarda hasta el primer ingreso.
    try {
      localStorage.setItem(
        CLAVE_PERFIL_PENDIENTE,
        JSON.stringify({ usuario: c, nombre: nombre.trim(), telefono: telParaApi(tel) }),
      )
    } catch {
      /* sin localStorage: el perfil se completa después */
    }
    marcarCorreoRecienEnviado()
    guardarCorreoPendiente(c)
    window.location.hash = '#/confirma-tu-correo'
  }

  return (
    <div className="acceso acceso--registro" ref={tarjetaRef}>
      <PanelMarca />
      <form className="acceso__form" noValidate onSubmit={enviar}>
        <VolverInicio />
        <h1>Crea tu cuenta</h1>
        <p className="acceso__sub">
          Compra y vende artículos con estudiantes de la Universidad de Pamplona.
        </p>

        <label htmlFor="nombre">Nombre</label>
        <input
          ref={nombreRef}
          id="nombre"
          required
          minLength={2}
          maxLength={60}
          autoComplete="name"
          aria-describedby="error-nombre"
          value={nombre}
          onChange={(e) => {
            setNombre(e.target.value)
            limpiar('nombre')
          }}
        />
        <CampoError id="error-nombre" mensaje={errores.nombre} />

        <label htmlFor="correo">
          Correo <small>Con este correo ingresarás</small>
        </label>
        <input
          ref={correoRef}
          id="correo"
          type="email"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          required
          autoComplete="username"
          maxLength={120}
          placeholder="tucorreo@unipamplona.edu.co"
          aria-describedby="error-correo"
          value={correo}
          onChange={(e) => {
            setCorreo(e.target.value)
            limpiar('correo')
          }}
        />
        <CampoError id="error-correo" mensaje={errores.correo} />

        <CampoClave
          id="clave"
          etiqueta="Contraseña"
          ayuda="(mínimo 6 caracteres)"
          ariaDescribedBy="error-clave"
          value={clave}
          onChange={(v) => {
            setClave(v)
            limpiar('clave')
          }}
          inputRef={claveRef}
        />
        <CampoError id="error-clave" mensaje={errores.clave} />

        <CampoClave
          id="clave2"
          etiqueta="Repite la contraseña"
          ariaDescribedBy="error-clave2"
          value={clave2}
          onChange={(v) => {
            setClave2(v)
            limpiar('clave2')
          }}
          inputRef={clave2Ref}
        />
        <CampoError id="error-clave2" mensaje={errores.clave2} />

        <label htmlFor="tel">
          Celular <small>(opcional, Colombia +57)</small>
        </label>
        <CampoCelular
          id="tel"
          value={tel}
          onChange={(v) => {
            setTel(v)
            limpiar('tel')
          }}
        />
        <CampoError id="error-tel" mensaje={errores.tel} />

        <div className="error" role="alert" tabIndex={-1} hidden={!error} ref={errorRef}>
          {error}
        </div>

        <div className="acciones">
          <Boton type="submit" cargando={cargando} etiquetaCargando="Creando cuenta…">
            Crear cuenta
          </Boton>
        </div>
        <p className="acceso__pie">
          ¿Ya tienes cuenta? <a href="#/login">Ingresa</a>
        </p>
      </form>
    </div>
  )
}
