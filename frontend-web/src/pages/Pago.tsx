import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api, leerSesion } from '../lib/api'
import { aviso } from '../lib/aviso'
import { precio } from '../lib/formato'
import { cargarPaypalSdk } from '../lib/paypal'
import { abrirRecibo, descargarRecibo } from '../lib/recibo'
import { useTema } from '../lib/tema'
import type { PublicacionDetalle } from '../lib/tipos'
import { urlFoto } from '../lib/url'

type PagoConfig = {
  proveedor: 'paypal' | 'simulado' | string
  montoUsd?: number
  sandbox?: boolean
  clientId?: string
}

function AvisoPublicacion({ p }: { p: PublicacionDetalle }) {
  const rotacion = ((((Number(p.id) % 7) + 7) % 7) - 3) * 0.5
  const estadoTexto = p.estadoArticulo === 'NUEVO' ? 'Nuevo' : 'Usado'
  const foto = p.fotos && p.fotos[0]
  const estilo = { '--rot': rotacion + 'deg' } as CSSProperties
  return (
    <div className="pago__aviso cartelera__aviso" style={estilo}>
      <div className="cartelera__enlace">
        <span className="cartelera__chincheta" aria-hidden="true" />
        {foto ? (
          <img
            className="cartelera__foto"
            src={urlFoto(foto.url)}
            alt={p.titulo}
            width={480}
            height={320}
            decoding="async"
          />
        ) : (
          <span className="cartelera__foto cartelera__foto--vacia">
            <span>{p.categoria}</span>
          </span>
        )}
        <span className="cartelera__papel">
          <span className="cartelera__precio">{precio(p.precio)}</span>
          <span className="cartelera__aviso-titulo">{p.titulo}</span>
          <span className="cartelera__aviso-meta">
            {p.categoria} · {estadoTexto}
          </span>
        </span>
      </div>
    </div>
  )
}

function ReciboBotones({ id }: { id: number }) {
  const [cargando, setCargando] = useState<'ver' | 'descargar' | null>(null)
  return (
    <div className="acciones recibo-acciones">
      <button
        className="btn sec"
        type="button"
        disabled={cargando !== null}
        onClick={async () => {
          setCargando('ver')
          try {
            await abrirRecibo(id)
          } catch (e) {
            aviso(e instanceof Error ? e.message : 'No se pudo abrir el recibo', true)
          } finally {
            setCargando(null)
          }
        }}
      >
        {cargando === 'ver' ? 'Abriendo…' : 'Ver recibo'}
      </button>
      <button
        className="btn sec"
        type="button"
        disabled={cargando !== null}
        onClick={async () => {
          setCargando('descargar')
          try {
            await descargarRecibo(id)
          } catch (e) {
            aviso(e instanceof Error ? e.message : 'No se pudo descargar el recibo', true)
          } finally {
            setCargando(null)
          }
        }}
      >
        {cargando === 'descargar' ? 'Descargando…' : 'Descargar'}
      </button>
    </div>
  )
}

/** Pago de publicación (`#/pagar/:id`): simulado o PayPal. Portado de `vistaPago`. */
export default function Pago() {
  const { id } = useParams()
  const navigate = useNavigate()
  const tema = useTema()
  const [sesion] = useState(() => leerSesion())

  const [p, setP] = useState<PublicacionDetalle | null>(null)
  const [config, setConfig] = useState<PagoConfig | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [aprobado, setAprobado] = useState(false)
  const [cargandoSimulado, setCargandoSimulado] = useState(false)
  const [verificando, setVerificando] = useState(false)
  const [ordenReintento, setOrdenReintento] = useState<string | null>(null)
  const zonaRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!sesion) window.location.hash = '#/login'
  }, [sesion])

  useEffect(() => {
    if (!sesion) return
    let vivo = true
    Promise.all([
      api<PublicacionDetalle>('GET', '/api/publicaciones/' + id),
      api<PagoConfig>('GET', '/api/pagos/config'),
    ])
      .then(([pub, cfg]) => {
        if (!vivo) return
        if (pub.estadoPago === 'APROBADO') {
          navigate('/p/' + id, { replace: true })
          return
        }
        setP(pub)
        setConfig(cfg)
      })
      .catch((e: unknown) => {
        if (vivo) setError(e instanceof Error ? e.message : 'No se pudo cargar el pago')
      })
    return () => {
      vivo = false
    }
  }, [id, sesion, navigate])

  // Botones de PayPal (se re-pintan al cambiar de tema).
  useEffect(() => {
    if (!config || config.proveedor !== 'paypal' || !config.clientId || aprobado) return
    const zona = zonaRef.current
    if (!zona) return
    let cancelado = false
    let instancia: { close?: () => void } | null = null

    cargarPaypalSdk(config.clientId)
      .then((paypal) => {
        if (cancelado || !zonaRef.current) return
        zonaRef.current.replaceChildren()
        const botones = paypal.Buttons({
          style: {
            layout: 'vertical',
            shape: 'rect',
            label: 'pay',
            color: tema === 'oscuro' ? 'black' : 'gold',
            height: 45,
          },
          createOrder: async () => {
            const orden = await api<{ orderId: string }>(
              'POST',
              `/api/publicaciones/${id}/pago/paypal/orden`,
            )
            return orden.orderId
          },
          onApprove: async (datos: { orderID: string }) => {
            try {
              await api('POST', `/api/publicaciones/${id}/pago/paypal/captura`, {
                orderId: datos.orderID,
              })
              aviso('Pago aprobado')
              setAprobado(true)
            } catch {
              aviso('No pudimos confirmar tu pago. No pagues otra vez.', true)
              setOrdenReintento(datos.orderID)
            }
          },
          onCancel: () => aviso('Cancelaste el pago. Tu publicación sigue pendiente.'),
          onError: () =>
            aviso('No se pudo completar el pago con PayPal. Intenta de nuevo.', true),
        })
        instancia = botones
        Promise.resolve(botones.render(zonaRef.current)).catch(() =>
          aviso('No se pudo mostrar PayPal. Intenta de nuevo.', true),
        )
      })
      .catch((e: unknown) => {
        aviso(e instanceof Error ? e.message : 'No se pudo cargar PayPal', true)
      })

    return () => {
      cancelado = true
      try {
        instancia?.close?.()
      } catch {
        /* la instancia ya estaba cerrada */
      }
    }
  }, [config, aprobado, tema, id])

  if (!sesion) return null

  if (error) {
    return (
      <div className="panel vacio">
        <p>{error}</p>
        <div className="acciones">
          <a className="btn sec" href="#/mias">
            Volver a mis publicaciones
          </a>
        </div>
      </div>
    )
  }

  if (!p || !config) {
    return (
      <div className="panel vacio">
        <p>Cargando…</p>
      </div>
    )
  }

  const montoUsd = Number(config.montoUsd ?? 0).toLocaleString('es-CO', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  const tarifa = precio(3000)

  async function verificar() {
    setVerificando(true)
    try {
      await api('POST', `/api/publicaciones/${id}/pago/paypal/verificar`)
      aviso('Pago aprobado')
      setAprobado(true)
    } catch (e) {
      aviso(e instanceof Error ? e.message : 'No se pudo verificar', true)
      setVerificando(false)
    }
  }

  async function reintentar() {
    if (!ordenReintento) return
    setVerificando(true)
    try {
      await api('POST', `/api/publicaciones/${id}/pago/paypal/captura`, {
        orderId: ordenReintento,
      })
      aviso('Pago aprobado')
      setAprobado(true)
    } catch (e) {
      aviso(e instanceof Error ? e.message : 'No se pudo confirmar', true)
      setVerificando(false)
    }
  }

  async function pagarSimulado() {
    setCargandoSimulado(true)
    try {
      await api('POST', `/api/publicaciones/${id}/pago`)
      aviso('Pago aprobado')
      setAprobado(true)
    } catch (e) {
      aviso(e instanceof Error ? e.message : 'No se pudo pagar', true)
      setCargandoSimulado(false)
    }
  }

  return (
    <>
      <a className="volver" href="#/mias">
        ← Volver a mis publicaciones
      </a>
      <h1>Pagar publicación</h1>

      <div className="pago">
        <section className="pago__publicacion" aria-labelledby="pago-publicacion">
          <h2 id="pago-publicacion">Lo que vas a publicar</h2>
          <AvisoPublicacion p={p} />
        </section>

        <section className="pago__al-pagar" aria-labelledby="pago-al-pagar">
          <h3 id="pago-al-pagar">Al pagar:</h3>
          <ul className="pago__beneficios">
            <li>Tu aviso aparece en el catálogo y en la cartelera de la sede.</li>
            <li>Puedes ver y descargar tu recibo en PDF.</li>
            <li>Ves cuántas personas abren tu aviso.</li>
          </ul>
        </section>

        <section className="pago__resumen" aria-labelledby="pago-resumen">
          <h2 id="pago-resumen">Resumen del pago</h2>

          {aprobado ? (
            <div className="pago__panel">
              <h2 className="detalle-sub">Pago aprobado</h2>
              <p className="sub">«{p.titulo}» ya está visible en el catálogo.</p>
              <ReciboBotones id={p.id} />
              <div className="acciones">
                <a className="btn sec" href={'#/p/' + p.id}>
                  Ver publicación
                </a>
              </div>
            </div>
          ) : (
            <div className="pago__panel">
              <div className="pago__linea">
                <span>Tarifa de publicación</span>
                <span>{tarifa}</span>
              </div>
              <div className="pago__total">
                <span>Total</span>
                <span>{tarifa} COP</span>
              </div>

              {config.proveedor === 'paypal' ? (
                <>
                  <p className="pago__equivalente">PayPal cobra el equivalente: USD {montoUsd}</p>
                  <div
                    ref={zonaRef}
                    className="pago__pasarela pago__pasarela--paypal"
                  />
                  <div className="pago__verificacion">
                    {p.tieneOrdenPaypal && !ordenReintento && (
                      <>
                        <p className="meta">
                          Si ya pagaste y la publicación sigue pendiente, verifica el pago.
                        </p>
                        <button
                          className="btn sec"
                          type="button"
                          disabled={verificando}
                          onClick={verificar}
                        >
                          {verificando ? 'Verificando…' : 'Ya pagué en PayPal, verificar'}
                        </button>
                      </>
                    )}
                    {ordenReintento && (
                      <>
                        <p className="meta" role="status">
                          No pudimos confirmar tu pago. No pagues otra vez.
                        </p>
                        <button
                          className="btn sec"
                          type="button"
                          disabled={verificando}
                          onClick={reintentar}
                        >
                          {verificando ? 'Verificando…' : 'Reintentar verificación'}
                        </button>
                      </>
                    )}
                  </div>
                  {config.sandbox && (
                    <p className="pago__nota">
                      Pago de prueba (sandbox): no se cobra dinero real.
                    </p>
                  )}
                  {!config.clientId && (
                    <p className="pago__nota">PayPal no está configurado. Intenta más tarde.</p>
                  )}
                </>
              ) : (
                <>
                  <button
                    className="btn pago-btn"
                    type="button"
                    disabled={cargandoSimulado}
                    onClick={pagarSimulado}
                  >
                    {cargandoSimulado ? 'Pagando…' : 'Pagar'}
                  </button>
                  <p className="pago__nota">Pago simulado: no se cobra dinero real.</p>
                </>
              )}
            </div>
          )}
        </section>
      </div>
    </>
  )
}
