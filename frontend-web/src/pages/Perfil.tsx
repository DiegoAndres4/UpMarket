import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Avatar } from '../components/Avatar'
import { Boton, CampoCelular } from '../components/acceso'
import { api, CLAVE_TOKEN, leerSesion } from '../lib/api'
import { aviso } from '../lib/aviso'
import { cerrarSesion } from '../lib/sesion'
import { subirArchivo } from '../lib/subirArchivo'
import { esCelularCO, formatoCel, MSG_CEL, soloDigitos, telParaApi } from '../lib/telefono'
import type { Perfil as PerfilTipo } from '../lib/tipos'

/** Mi perfil (`#/perfil`). Portado de `vistaPerfil`. */
export default function Perfil() {
  const [sesion] = useState(() => leerSesion())
  const [cargando, setCargando] = useState(true)
  const [errorCarga, setErrorCarga] = useState<string | null>(null)
  const [perfil, setPerfil] = useState<PerfilTipo | null>(null)

  const [nombre, setNombre] = useState('')
  const [telefono, setTelefono] = useState('')
  const [fotoUrl, setFotoUrl] = useState<string | null>(null)
  const [subiendo, setSubiendo] = useState<number | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [quitando, setQuitando] = useState(false)
  const [borrando, setBorrando] = useState(false)

  const [error, setError] = useState<string | null>(null)
  const [errorFoto, setErrorFoto] = useState<string | null>(null)
  const [confirmacion, setConfirmacion] = useState('')

  const inputFoto = useRef<HTMLInputElement>(null)
  const errorFotoRef = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    if (!sesion) window.location.hash = '#/login'
  }, [sesion])

  useEffect(() => {
    if (!sesion) return
    let vivo = true
    setCargando(true)
    setErrorCarga(null)
    api<PerfilTipo>('GET', '/api/perfil')
      .then((p) => {
        if (!vivo) return
        setPerfil(p)
        setNombre(p.nombre)
        setTelefono(p.telefono ? formatoCel(p.telefono) : '')
        setFotoUrl(p.fotoUrl)
        setCargando(false)
      })
      .catch((e: unknown) => {
        if (!vivo) return
        setErrorCarga(e instanceof Error ? e.message : 'No pudimos cargar tu perfil.')
        setCargando(false)
      })
    return () => {
      vivo = false
    }
  }, [sesion])

  useEffect(() => {
    if (errorFoto) errorFotoRef.current?.focus()
  }, [errorFoto])

  if (!sesion) return null

  if (cargando) {
    return (
      <>
        <h1>Mi perfil</h1>
        <p className="sub">Cargando tu perfil…</p>
        <div className="perfil-esqueleto" aria-hidden="true">
          <div className="avatar esqueleto-avatar" />
          <div className="perfil-esqueleto__campos">
            <span className="hueso" />
            <span className="hueso corto" />
            <span className="hueso" />
            <span className="hueso mini" />
          </div>
        </div>
      </>
    )
  }

  if (errorCarga || !perfil) {
    return (
      <>
        <h1>Mi perfil</h1>
        <div className="panel">
          <p>{errorCarga || 'No pudimos cargar tu perfil.'}</p>
          <div className="acciones">
            <button className="btn" type="button" onClick={() => setCargando(true)}>
              Reintentar
            </button>
            <a className="btn sec" href="#/">
              Volver al catálogo
            </a>
          </div>
        </div>
      </>
    )
  }

  const nombreVisible = nombre.trim() || perfil.nombre
  const digitos = soloDigitos(telefono)

  async function cambiarFoto(ev: ChangeEvent<HTMLInputElement>) {
    const archivo = ev.target.files?.[0]
    ev.target.value = ''
    if (!archivo) return
    setErrorFoto(null)
    if (archivo.size > 5 * 1024 * 1024) {
      setErrorFoto('La foto pesa más de 5 MB.')
      return
    }
    const anterior = fotoUrl
    setSubiendo(0)
    try {
      const r = await subirArchivo<PerfilTipo>(archivo, '/api/perfil/foto', (p) => setSubiendo(p))
      setFotoUrl(r.fotoUrl)
      setPerfil(r)
      setSubiendo(null)
      aviso('Foto de perfil actualizada')
    } catch (e) {
      setFotoUrl(anterior)
      setSubiendo(null)
      setErrorFoto(e instanceof Error ? e.message : 'No pudimos subir la foto. Intenta de nuevo.')
    }
  }

  async function quitarFoto() {
    setQuitando(true)
    try {
      const p = await api<PerfilTipo>('DELETE', '/api/perfil/foto')
      setPerfil(p)
      setFotoUrl(p.fotoUrl)
      aviso('Foto de perfil eliminada')
    } catch (e) {
      aviso(e instanceof Error ? e.message : 'No se pudo quitar la foto', true)
    } finally {
      setQuitando(false)
    }
  }

  async function guardar(ev: FormEvent) {
    ev.preventDefault()
    setError(null)
    if (nombre.trim().length < 2) {
      setError('Escribe tu nombre')
      return
    }
    if (soloDigitos(telefono) && !esCelularCO(telefono)) {
      setError(MSG_CEL)
      return
    }
    setGuardando(true)
    try {
      const p = await api<PerfilTipo>('PUT', '/api/perfil', {
        nombre: nombre.trim(),
        telefono: telParaApi(telefono),
        fotoUrl,
      })
      setPerfil(p)
      setFotoUrl(p.fotoUrl)
      aviso('Perfil actualizado')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar')
    } finally {
      setGuardando(false)
    }
  }

  async function eliminarCuenta() {
    setBorrando(true)
    try {
      await api('DELETE', '/api/perfil')
      localStorage.removeItem(CLAVE_TOKEN)
      window.location.hash = '#/login'
      aviso('Tu cuenta fue eliminada')
    } catch (e) {
      aviso(e instanceof Error ? e.message : 'No se pudo eliminar la cuenta', true)
      setBorrando(false)
    }
  }

  const puedeBorrar = confirmacion.trim() === 'ELIMINAR' && !borrando

  return (
    <>
      <h1>Mi perfil</h1>
      <p className="sub">Personaliza cómo te ven los demás estudiantes.</p>

      <div className="ajustes">
        <section className="ajustes-seccion">
          <div className="ajustes-info">
            <h2>Perfil público</h2>
            <p>
              Tu nombre y tu foto aparecen en cada publicación. Si pides el contacto de un vendedor,
              él también verá tu celular para responderte.
            </p>
            <div className="perfil-previa">
              <p className="perfil-previa-titulo">Así te ven los demás</p>
              <div className="vendedor">
                <Avatar url={fotoUrl} nombre={nombreVisible} clase="mediano" />
                <div>
                  <span className="nombre-previa">{nombreVisible}</span>
                  <span className="meta">
                    {digitos ? '+57 ' + formatoCel(digitos) : 'Sin celular público'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <form className="ajustes-panel" noValidate onSubmit={guardar}>
            <div className="perfil-cab">
              <div className="perfil-foto">
                {subiendo === null ? (
                  <Avatar
                    url={fotoUrl}
                    nombre={nombreVisible}
                    clase="grande"
                    alt={'Foto de perfil de ' + nombreVisible}
                  />
                ) : (
                  <span className="avatar-envoltura">
                    <Avatar url={fotoUrl} nombre={nombreVisible} clase="grande" />
                    <span className="carga-overlay carga-overlay--avatar" role="status">
                      <span className="spinner" aria-hidden="true" />
                      <span>Subiendo imagen…</span>
                      <span className="carga-overlay__pct">{subiendo}%</span>
                    </span>
                  </span>
                )}
              </div>
              <div className="acciones" style={{ margin: 0 }}>
                <button className="btn sec" type="button" onClick={() => inputFoto.current?.click()}>
                  Cambiar foto
                </button>
                <button className="btn sec" type="button" disabled={quitando} onClick={quitarFoto}>
                  {quitando ? 'Eliminando…' : 'Quitar foto'}
                </button>
                <input
                  ref={inputFoto}
                  id="pf"
                  type="file"
                  accept="image/jpeg,image/png"
                  hidden
                  onChange={cambiarFoto}
                />
              </div>
            </div>
            <p className="ayuda">JPG o PNG, hasta 5 MB. La foto se aplica de inmediato.</p>
            <p className="error" role="alert" tabIndex={-1} ref={errorFotoRef} hidden={!errorFoto}>
              {errorFoto}
            </p>

            <label htmlFor="pn">Nombre</label>
            <input
              id="pn"
              required
              minLength={2}
              maxLength={60}
              autoComplete="name"
              aria-describedby="perfil-error"
              value={nombre}
              onChange={(e) => {
                setNombre(e.target.value)
                setError(null)
              }}
            />

            <label htmlFor="pc">Correo</label>
            <input
              id="pc"
              value={sesion.usuario}
              readOnly
              aria-readonly="true"
              aria-describedby="ayuda-correo"
            />
            <p className="ayuda" id="ayuda-correo">
              Es tu usuario en UPMarket; no se puede cambiar aquí.
            </p>

            <label htmlFor="pt">
              Celular <small>(opcional)</small>
            </label>
            <CampoCelular
              id="pt"
              value={telefono}
              onChange={(v) => {
                setTelefono(v)
                setError(null)
              }}
            />
            <p className="ayuda" id="ayuda-cel">
              Se muestra al vendedor cuando pides su contacto en una publicación.
            </p>

            <p className="error" id="perfil-error" role="alert" hidden={!error}>
              {error}
            </p>

            <div className="acciones" style={{ justifyContent: 'flex-end' }}>
              <Boton type="submit" cargando={guardando} etiquetaCargando="Guardando…">
                Guardar cambios
              </Boton>
            </div>
          </form>
        </section>

        <section className="ajustes-seccion">
          <div className="ajustes-info">
            <h2>Sesión y contraseña</h2>
            <p>
              La contraseña la administra el servicio de autenticación (AuthCore), que todavía no
              ofrece cambiarla desde aquí.
            </p>
          </div>
          <div className="ajustes-panel">
            <p className="ayuda">Puedes cerrar sesión en este dispositivo cuando quieras.</p>
            <div className="acciones">
              <button className="btn sec" type="button" onClick={cerrarSesion}>
                Cerrar sesión
              </button>
            </div>
          </div>
        </section>

        <section className="ajustes-seccion">
          <div className="ajustes-info">
            <h2>Eliminar cuenta</h2>
            <p>
              Se borrarán todas tus publicaciones, tus fotos y tu perfil. No se puede deshacer. Tu
              correo no podrá volver a registrarse.
            </p>
          </div>
          <div className="ajustes-panel">
            <label htmlFor="conf">Escribe ELIMINAR para confirmar</label>
            <input
              id="conf"
              autoComplete="off"
              placeholder="ELIMINAR"
              aria-describedby="ayuda-conf"
              value={confirmacion}
              onChange={(e) => setConfirmacion(e.target.value)}
            />
            <p className="ayuda" id="ayuda-conf">
              Esta acción elimina tu cuenta de forma definitiva.
            </p>
            <div className="acciones">
              <button
                className="btn peligro"
                type="button"
                disabled={!puedeBorrar}
                onClick={eliminarCuenta}
              >
                {borrando ? 'Eliminando…' : 'Eliminar mi cuenta definitivamente'}
              </button>
            </div>
          </div>
        </section>
      </div>
    </>
  )
}
