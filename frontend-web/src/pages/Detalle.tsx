import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Avatar } from '../components/Avatar'
import { Boton } from '../components/acceso'
import { EstrellaIcono, SelectorEstrellas } from '../components/Estrellas'
import { IndicadoresPublicacion } from '../components/Indicador'
import { api, leerSesion } from '../lib/api'
import { aviso } from '../lib/aviso'
import { fecha, precio } from '../lib/formato'
import { enlaceWhatsApp, formatoCel, nombreCorto, soloDigitos } from '../lib/telefono'
import type {
  Contacto,
  DatosResenas,
  PerfilPublico,
  PublicacionDetalle,
} from '../lib/tipos'
import { urlFoto } from '../lib/url'

function EsqueletoDetalle() {
  return (
    <div className="detalle-esqueleto" aria-hidden="true">
      <span className="hueso detalle-esqueleto__titulo" />
      <span className="hueso detalle-esqueleto__linea" />
      <div className="detalle">
        <span className="hueso detalle-esqueleto__foto" />
        <div className="panel">
          <span className="hueso" />
          <span className="hueso" />
          <span className="hueso corto" />
          <span className="hueso detalle-esqueleto__bloque" />
        </div>
      </div>
    </div>
  )
}

/** Detalle de publicación (`#/p/:id`). Portado de `vistaDetalle`. */
export default function Detalle() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [p, setP] = useState<PublicacionDetalle | null>(null)
  const [errorCarga, setErrorCarga] = useState<string | null>(null)
  const [perfil, setPerfil] = useState<PerfilPublico | null>(null)
  const [resenas, setResenas] = useState<DatosResenas | null>(null)
  const [fotoActual, setFotoActual] = useState(0)
  const [contacto, setContacto] = useState<Contacto | null>(null)
  const [mostrarForm, setMostrarForm] = useState(false)
  const [accion, setAccion] = useState<string | null>(null)
  const [refresco, setRefresco] = useState(0)
  const [recargaResenas, setRecargaResenas] = useState(0)
  const sesion = leerSesion()

  useEffect(() => {
    let vivo = true
    setErrorCarga(null)
    api<PublicacionDetalle>('GET', '/api/publicaciones/' + id)
      .then((data) => {
        if (!vivo) return
        setP(data)
        setFotoActual(0)
      })
      .catch((e: unknown) => {
        if (vivo) setErrorCarga(e instanceof Error ? e.message : 'No se pudo cargar la publicación')
      })
    return () => {
      vivo = false
    }
  }, [id, refresco])

  useEffect(() => {
    if (!p) return
    let vivo = true
    document.title = p.titulo + ' · UPMarket'
    api<PerfilPublico>('GET', '/api/perfil/publico?usuario=' + encodeURIComponent(p.vendedor))
      .then((x) => {
        if (vivo) setPerfil(x)
      })
      .catch(() => {
        /* se mantiene el nombre corto */
      })
    return () => {
      vivo = false
    }
  }, [p])

  useEffect(() => {
    if (!p) return
    let vivo = true
    api<DatosResenas>('GET', `/api/perfil/${encodeURIComponent(p.vendedor)}/resenas`)
      .then((r) => {
        if (vivo) setResenas(r)
      })
      .catch(() => {
        if (vivo) setResenas(null)
      })
    return () => {
      vivo = false
    }
  }, [p, recargaResenas])

  if (!p && !errorCarga) return <EsqueletoDetalle />

  if (errorCarga) {
    return (
      <div className="panel vacio">
        <p>{errorCarga}</p>
        <div className="acciones">
          <a className="btn sec" href="#/">
            Volver al catálogo
          </a>
        </div>
      </div>
    )
  }

  if (!p) return null

  const fotos = p.fotos ?? []
  const total = fotos.length
  const disponible = p.estadoPublicacion === 'DISPONIBLE'
  const esMia = Boolean(sesion && sesion.usuario === p.vendedor)
  const nombreVendedor = perfil?.nombre || nombreCorto(p.vendedor)
  const yaResene = Boolean(sesion && resenas?.resenas.some((r) => r.autor === sesion.usuario))

  async function verContacto() {
    if (!p) return
    setAccion('contacto')
    try {
      setContacto(await api<Contacto>('GET', `/api/publicaciones/${p.id}/contacto`))
    } catch (e) {
      aviso(e instanceof Error ? e.message : 'No se pudo obtener el contacto', true)
    } finally {
      setAccion(null)
    }
  }

  async function escribir() {
    if (!p) return
    setAccion('chat')
    try {
      const hilo = await api<{ id: number }>('POST', `/api/publicaciones/${p.id}/conversacion`)
      const enlace = window.location.origin + window.location.pathname + '#/p/' + p.id
      const sugerencia = 'Hola, me interesa tu producto: ' + p.titulo + ', ' + enlace
      navigate('/mensajes/' + hilo.id, { state: { sugerencia } })
    } catch (e) {
      aviso(e instanceof Error ? e.message : 'No se pudo abrir el chat', true)
      setAccion(null)
    }
  }

  async function ejecutar(nombre: string, fn: () => Promise<unknown>, exito: string) {
    setAccion(nombre)
    try {
      await fn()
      aviso(exito)
      setRefresco((v) => v + 1)
    } catch (e) {
      aviso(e instanceof Error ? e.message : 'No se pudo completar', true)
    } finally {
      setAccion(null)
    }
  }

  return (
    <>
      <a className="volver" href="#/">
        ← Volver al catálogo
      </a>

      <header className="detalle-cab">
        <div className="detalle-cab__texto">
          <h1 className="detalle-titulo" tabIndex={-1}>
            {p.titulo}
          </h1>
          <div className="detalle-estado">
            <IndicadoresPublicacion p={p} articulo categoria />
          </div>
        </div>
        <div className={'detalle-precio' + (disponible ? '' : ' vendido')}>
          {precio(p.precio)}
        </div>
      </header>

      <div className="detalle">
        {total ? (
          <figure className={'galeria' + (disponible ? '' : ' vendida')}>
            <img
              className="grande"
              src={urlFoto(fotos[fotoActual]?.url)}
              alt={'Foto ' + (fotoActual + 1) + ' de ' + total + ' de ' + p.titulo}
              decoding="async"
            />
            <figcaption className="contador-fila">
              <span className="contador" role="status">
                {fotoActual + 1} / {total}
              </span>
            </figcaption>
            {total > 1 && (
              <div
                className="miniaturas"
                role="group"
                aria-label="Fotos de la publicación"
                onKeyDown={(e) => {
                  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
                  e.preventDefault()
                  setFotoActual((actual) =>
                    e.key === 'ArrowRight' ? (actual + 1) % total : (actual - 1 + total) % total,
                  )
                }}
              >
                {fotos.map((f, i) => (
                  <button
                    key={i}
                    type="button"
                    className="mini"
                    aria-pressed={i === fotoActual}
                    aria-label={'Ver foto ' + (i + 1) + ' de ' + total}
                    onClick={() => setFotoActual(i)}
                  >
                    <img src={urlFoto(f.url)} alt="" loading="lazy" decoding="async" />
                  </button>
                ))}
              </div>
            )}
          </figure>
        ) : (
          <div className="sin-fotos">
            <p className="sin-fotos__titulo">Sin fotos</p>
            <p className="sin-fotos__nota">El vendedor no subió imágenes de este artículo.</p>
          </div>
        )}

        <div className="panel">
          <h2 className="detalle-sub">Descripción</h2>
          <p className="detalle-desc">{p.descripcion}</p>

          <h2 className="detalle-sub">Vendedor</h2>
          <div className="vendedor">
            <Avatar url={perfil?.fotoUrl} nombre={nombreVendedor} clase="mediano" />
            <div>
              <strong>
                <a
                  className="vendedor__enlace"
                  href={'#/vendedor/' + encodeURIComponent(p.vendedor)}
                >
                  {nombreVendedor}
                </a>
              </strong>
              <div className="meta vendedor__resumen">
                {resenas && resenas.total > 0 ? (
                  <>
                    <span
                      className="estrellas"
                      aria-label={'Promedio ' + resenas.promedio.toFixed(1) + ' de 5'}
                    >
                      <EstrellaIcono /> {resenas.promedio.toFixed(1)}
                    </span>{' '}
                    · {resenas.total}
                    {resenas.total === 1 ? ' reseña' : ' reseñas'}
                  </>
                ) : (
                  'Sin reseñas todavía'
                )}
              </div>
              <div className="meta">Publicado el {fecha(p.publicadaEn)}</div>
            </div>
          </div>

          <div className="vendedor-acciones">
            {disponible && (
              <Boton
                onClick={verContacto}
                cargando={accion === 'contacto'}
                etiquetaCargando="Cargando…"
              >
                Ver WhatsApp o correo del vendedor
              </Boton>
            )}
            {disponible && sesion && !esMia && (
              <Boton
                className="sec"
                onClick={escribir}
                cargando={accion === 'chat'}
                etiquetaCargando="Abriendo…"
              >
                Escribir al vendedor
              </Boton>
            )}
          </div>

          {contacto && (
            <div className="contacto">
              <strong className="contacto__titulo">Contacta a {nombreVendedor}</strong>
              {contacto.whatsapp && (
                <>
                  <p>
                    <strong>Celular: </strong>
                    <a href={'tel:+57' + soloDigitos(contacto.whatsapp)}>
                      +57 {formatoCel(contacto.whatsapp)}
                    </a>
                  </p>
                  <p className="contacto__accion">
                    <a
                      className="btn sec"
                      href={enlaceWhatsApp(contacto.whatsapp)}
                      target="_blank"
                      rel="noopener"
                    >
                      Abrir WhatsApp
                    </a>
                    <span className="meta">Se abre en una pestaña nueva.</span>
                  </p>
                </>
              )}
              {contacto.correo && (
                <p>
                  <strong>Correo: </strong>
                  <a href={'mailto:' + contacto.correo}>{contacto.correo}</a>
                </p>
              )}
              {!contacto.whatsapp && !contacto.correo && (
                <p>El vendedor no registró datos de contacto.</p>
              )}
              <p className="confianza">
                Acuerden la entrega en un lugar público del campus y revisen el artículo antes de
                pagar.
              </p>
            </div>
          )}

          <div className="zona-resena">
            {!esMia && !yaResene && !mostrarForm && (
              <button
                className="btn sec"
                type="button"
                onClick={() => {
                  if (!sesion) {
                    window.location.hash = '#/login'
                    return
                  }
                  setMostrarForm(true)
                }}
              >
                Dejar reseña al vendedor
              </button>
            )}
            {mostrarForm && (
              <FormularioResena
                usuario={p.vendedor}
                onPublicada={() => {
                  setMostrarForm(false)
                  setRecargaResenas((v) => v + 1)
                }}
                onCancelar={() => setMostrarForm(false)}
              />
            )}
          </div>

          {!disponible && (
            <div className="estado-vendido" role="status">
              <strong>Esta publicación ya se vendió</strong>
              <p>El vendedor ya no recibe consultas por este artículo.</p>
            </div>
          )}

          {esMia && p.estadoPago === 'PENDIENTE' && (
            <p className="meta pago-nota" role="status">
              Publicar cuesta $3.000.
            </p>
          )}

          {esMia && (
            <div className="detalle-acciones">
              <a className="btn sec" href={'#/interesados/' + p.id}>
                Ver personas interesadas
              </a>
              {p.estadoPago === 'PENDIENTE' && (
                <Boton
                  onClick={() =>
                    ejecutar('pagar', () => api('POST', `/api/publicaciones/${p.id}/pago`), 'Pago aprobado')
                  }
                  cargando={accion === 'pagar'}
                  etiquetaCargando="Pagando…"
                >
                  Pagar
                </Boton>
              )}
              {disponible && (
                <Boton
                  className="sec"
                  onClick={() =>
                    ejecutar(
                      'vender',
                      () => api('POST', `/api/publicaciones/${p.id}/sold`),
                      'Marcada como vendida',
                    )
                  }
                  cargando={accion === 'vender'}
                  etiquetaCargando="Guardando…"
                >
                  Marcar como vendido
                </Boton>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  )
}

function FormularioResena({
  usuario,
  onPublicada,
  onCancelar,
}: {
  usuario: string
  onPublicada: () => void
  onCancelar: () => void
}) {
  const [estrellas, setEstrellas] = useState(0)
  const [comentario, setComentario] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [cargando, setCargando] = useState(false)

  async function enviar(ev: FormEvent) {
    ev.preventDefault()
    if (!estrellas) {
      setError('Elige de 1 a 5 estrellas.')
      return
    }
    const texto = comentario.trim()
    if (texto.length < 3) {
      setError('El comentario debe tener al menos 3 caracteres.')
      return
    }
    setError(null)
    setCargando(true)
    try {
      await api('POST', '/api/perfil/' + encodeURIComponent(usuario) + '/resenas', {
        estrellas,
        comentario: texto,
      })
      aviso('Gracias por tu reseña')
      onPublicada()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo publicar la reseña')
      setCargando(false)
    }
  }

  return (
    <form className="resena-form" onSubmit={enviar}>
      <h3>Califica a este vendedor</h3>
      <SelectorEstrellas valor={estrellas} onChange={setEstrellas} />
      <label htmlFor="comentario">Comentario</label>
      <textarea
        id="comentario"
        required
        minLength={3}
        maxLength={500}
        rows={3}
        placeholder="Cuenta cómo fue tu experiencia con este vendedor"
        value={comentario}
        onChange={(e) => setComentario(e.target.value)}
      />
      <div className="contador-fila">
        <span className="contador">{comentario.length}/500</span>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="acciones">
        <Boton type="submit" cargando={cargando} etiquetaCargando="Publicando…">
          Publicar reseña
        </Boton>
        <button type="button" className="btn sec" onClick={onCancelar}>
          Cancelar
        </button>
      </div>
      <p className="meta">
        Solo puedes calificar una vez y la reseña no se puede editar después.
      </p>
    </form>
  )
}
