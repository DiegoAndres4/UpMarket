import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Avatar } from '../components/Avatar'
import { EstrellaIcono, EstrellasDe } from '../components/Estrellas'
import { FormularioResena } from '../components/FormularioResena'
import { api, leerSesion } from '../lib/api'
import { fecha } from '../lib/formato'
import { nombreCorto } from '../lib/telefono'
import type { DatosResenas, PerfilPublico } from '../lib/tipos'

/** Perfil de vendedor (`#/vendedor/:usuario`): datos, reseñas y calificación. */
export default function Vendedor() {
  const { usuario } = useParams()
  const [sesion] = useState(() => leerSesion())
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [perfil, setPerfil] = useState<PerfilPublico | null>(null)
  const [datos, setDatos] = useState<DatosResenas | null>(null)
  const [recarga, setRecarga] = useState(0)

  const nombreVisible = perfil?.nombre || (usuario ? nombreCorto(usuario) : 'Vendedor')

  useEffect(() => {
    if (!sesion) window.location.hash = '#/login'
  }, [sesion])

  useEffect(() => {
    if (!usuario || !sesion) return
    let vivo = true
    setCargando(true)
    setError(null)
    Promise.all([
      api<PerfilPublico>('GET', '/api/perfil/publico?usuario=' + encodeURIComponent(usuario)),
      api<DatosResenas>('GET', `/api/perfil/${encodeURIComponent(usuario)}/resenas`),
    ])
      .then(([pf, d]) => {
        if (!vivo) return
        setPerfil(pf)
        setDatos(d)
      })
      .catch((e: unknown) => {
        if (vivo) setError(e instanceof Error ? e.message : 'No se pudo cargar el perfil')
      })
      .finally(() => {
        if (vivo) setCargando(false)
      })
    return () => {
      vivo = false
    }
  }, [usuario, sesion, recarga])

  useEffect(() => {
    document.title = nombreVisible + ' · UPMarket'
  }, [nombreVisible])

  if (!sesion) return null
  if (cargando) {
    return (
      <div className="panel vacio">
        <p>Cargando…</p>
      </div>
    )
  }
  if (error || !datos || !usuario) {
    return (
      <div className="panel vacio">
        <p>{error || 'No se pudo cargar el perfil'}</p>
        <div className="acciones">
          <a className="btn sec" href="#/">
            Volver al catálogo
          </a>
        </div>
      </div>
    )
  }

  const esMio = Boolean(sesion.usuario === usuario)
  const mia = datos.resenas.find((r) => r.autor === sesion.usuario)

  return (
    <>
      <a className="volver" href="#/">
        ← Volver al catálogo
      </a>

      <header className="vendedor-cab">
        <Avatar url={perfil?.fotoUrl} nombre={nombreVisible} clase="grande" />
        <div>
          <h1>{nombreVisible}</h1>
          <p className="vendedor-resumen">
            {datos.total ? (
              <span
                className="estrellas"
                aria-label={'Promedio ' + datos.promedio.toFixed(1) + ' de 5'}
              >
                <EstrellaIcono /> {datos.promedio.toFixed(1)} · {datos.total}
                {datos.total === 1 ? ' reseña' : ' reseñas'}
              </span>
            ) : (
              <span className="meta">Sin reseñas todavía</span>
            )}
          </p>
        </div>
      </header>

      <div className="panel">
        <h2 className="detalle-sub">Reseñas</h2>
        {esMio ? (
          <p className="meta">Este es tu perfil: no puedes calificarte a ti mismo.</p>
        ) : mia ? (
          <p className="meta">Ya calificaste a este vendedor. Tu reseña es definitiva.</p>
        ) : (
          <FormularioResena usuario={usuario} onPublicada={() => setRecarga((v) => v + 1)} />
        )}

        {datos.resenas.length ? (
          <ul className="resenas">
            {datos.resenas.map((r, i) => (
              <li className="resena" key={i}>
                <div className="resena__cab">
                  <strong>{r.autorNombre || nombreCorto(r.autor)}</strong>
                  <span className="estrellas" aria-label={r.estrellas + ' de 5 estrellas'}>
                    <EstrellasDe n={r.estrellas} />
                  </span>
                  <span className="resena__fecha">{fecha(r.creadaEn)}</span>
                </div>
                <p className="resena__texto">{r.comentario}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="meta">Este vendedor todavía no tiene reseñas.</p>
        )}
      </div>
    </>
  )
}
