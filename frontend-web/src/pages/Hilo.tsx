import { Fragment, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { Paperclip, X } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { Avatar } from '../components/Avatar'
import MensajeCuerpo from '../components/MensajeCuerpo'
import { api, leerSesion } from '../lib/api'
import { aviso } from '../lib/aviso'
import { dia, haceCuanto, hora } from '../lib/formato'
import { subirArchivo } from '../lib/subirArchivo'
import { urlFoto } from '../lib/url'
import type { Chat, FotoSubida, Mensaje } from '../lib/tipos'

const INTERVALO_MENSAJES = 4000
const MAXIMO_BYTES = 5 * 1024 * 1024

/** Conversación embebida en el panel derecho (lista a la izquierda, mensajes a la derecha). */
export default function Hilo({ conversacionId, chat }: { conversacionId: string; chat?: Chat }) {
  const location = useLocation()
  const [sesion] = useState(() => leerSesion())
  const [mensajes, setMensajes] = useState<Mensaje[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [cuerpo, setCuerpo] = useState('')
  const [adjunto, setAdjunto] = useState<string | null>(null)
  const [subiendo, setSubiendo] = useState(false)
  const [progreso, setProgreso] = useState(0)
  const [enviando, setEnviando] = useState(false)
  const [fotoAmpliada, setFotoAmpliada] = useState<{ url: string; alt: string } | null>(null)
  const ultimoVisto = useRef(0)
  const listaRef = useRef<HTMLDivElement>(null)
  const campoRef = useRef<HTMLTextAreaElement>(null)
  const archivoRef = useRef<HTMLInputElement>(null)
  const cerrarFotoRef = useRef<HTMLButtonElement>(null)

  // La lista de conversaciones del panel ya sondea cada 4 s: de ahí sale la presencia del interlocutor.
  const titulo = chat?.interlocutor || 'Conversación'
  const usuario = chat?.interlocutorUsuario || ''
  const foto = chat?.interlocutorFoto ?? null
  const enLinea = chat?.interlocutorEnLinea ?? false
  const ultimaConexion = chat?.interlocutorUltimaConexion ?? null
  const estado = !chat
    ? null
    : enLinea
      ? 'En línea'
      : ultimaConexion
        ? 'Última conexión ' + haceCuanto(ultimaConexion)
        : 'Desconectado'

  useEffect(() => {
    if (!sesion) window.location.hash = '#/login'
  }, [sesion])

  useEffect(() => {
    if (!sesion) return
    let vivo = true
    let cargado = false

    const marcarLeido = () => {
      api('POST', `/api/conversaciones/${conversacionId}/leido`).catch(() => {
        /* se reintenta en el siguiente ciclo */
      })
    }

    api<Mensaje[]>('GET', `/api/conversaciones/${conversacionId}/mensajes?desde=0`)
      .then((msgs) => {
        if (!vivo) return
        setMensajes(msgs)
        msgs.forEach((m) => {
          if (m.id > ultimoVisto.current) ultimoVisto.current = m.id
        })
        setCargando(false)
        cargado = true
        marcarLeido()
      })
      .catch((e: unknown) => {
        if (!vivo) return
        setError(e instanceof Error ? e.message : 'No se pudo abrir la conversación.')
        setCargando(false)
      })

    // Solo lo posterior al último id visto: el sondeo no vuelve a pedir el hilo entero.
    const intervalo = window.setInterval(async () => {
      if (!cargado) return
      try {
        const nuevos = await api<Mensaje[]>(
          'GET',
          `/api/conversaciones/${conversacionId}/mensajes?desde=${ultimoVisto.current}`,
        )
        if (!vivo || !nuevos.length) return
        setMensajes((prev) => {
          const ids = new Set(prev.map((m) => m.id))
          return [...prev, ...nuevos.filter((m) => !ids.has(m.id))]
        })
        nuevos.forEach((m) => {
          if (m.id > ultimoVisto.current) ultimoVisto.current = m.id
        })
        marcarLeido()
      } catch {
        /* si falla, el siguiente ciclo reintenta solo */
      }
    }, INTERVALO_MENSAJES)

    return () => {
      vivo = false
      window.clearInterval(intervalo)
    }
  }, [conversacionId, sesion])

  // Autoscroll al final cuando llegan mensajes.
  useEffect(() => {
    if (listaRef.current) listaRef.current.scrollTop = listaRef.current.scrollHeight
  }, [mensajes])

  // Visor de la foto: al abrir, el foco va al botón de cerrar; Escape también cierra.
  useEffect(() => {
    if (!fotoAmpliada) return
    cerrarFotoRef.current?.focus()
    const alPulsar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFotoAmpliada(null)
    }
    document.addEventListener('keydown', alPulsar)
    return () => document.removeEventListener('keydown', alPulsar)
  }, [fotoAmpliada])

  // Mensaje inicial sugerido (producto + enlace) al venir desde una publicación.
  useEffect(() => {
    const sugerencia = (location.state as { sugerencia?: string } | null)?.sugerencia
    if (sugerencia) setCuerpo(sugerencia)
  }, [location.key])

  // La barra de escribir crece con el mensaje: el texto sugerido y los saltos de línea se
  // ven completos, en escritorio y en celular, sin recortarse. El tope lo pone el CSS
  // (`max-height` de `.hilo__campo`); a partir de ahí el campo hace scroll.
  useLayoutEffect(() => {
    const campo = campoRef.current
    if (!campo) return
    const ajustar = () => {
      // Sin alto propio, `scrollHeight` mide el texto completo; el alto del borde no cuenta.
      campo.style.height = 'auto'
      const bordes = campo.offsetHeight - campo.clientHeight
      const maximo = Number.parseFloat(getComputedStyle(campo).maxHeight)
      campo.style.height = `${Math.min(campo.scrollHeight + bordes, maximo || Infinity)}px`
    }
    ajustar()
    // Al cambiar el ancho (girar el celular, redimensionar) el texto se reparte distinto.
    window.addEventListener('resize', ajustar)
    return () => window.removeEventListener('resize', ajustar)
  }, [cuerpo, location.key])

  async function elegirImagen(archivo: File | undefined) {
    if (!archivo) return
    if (!/^image\/(jpeg|png)$/.test(archivo.type)) {
      aviso('Usa una imagen JPG o PNG', true)
      return
    }
    if (archivo.size > MAXIMO_BYTES) {
      aviso('La imagen pesa más de 5 MB', true)
      return
    }
    setSubiendo(true)
    setProgreso(0)
    try {
      const subida = await subirArchivo<FotoSubida>(archivo, '/api/fotos', setProgreso)
      setAdjunto(subida.url)
      // Al elegir el archivo el foco queda en el botón del clip: devolverlo al campo hace que
      // Enter envíe el mensaje sin tener que hacer clic en la barra.
      campoRef.current?.focus()
    } catch (e) {
      aviso(e instanceof Error ? e.message : 'No se pudo subir la imagen', true)
    } finally {
      setSubiendo(false)
    }
  }

  async function enviarMensaje() {
    const texto = cuerpo.trim()
    if ((!texto && !adjunto) || enviando || subiendo) return // el vacío no se envía
    setEnviando(true)
    try {
      const m = await api<Mensaje>('POST', `/api/conversaciones/${conversacionId}/mensajes`, {
        cuerpo: texto,
        adjunto,
      })
      setMensajes((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]))
      if (m.id > ultimoVisto.current) ultimoVisto.current = m.id
      setCuerpo('')
      setAdjunto(null)
      campoRef.current?.focus()
    } catch (e) {
      aviso(e instanceof Error ? e.message : 'No se pudo enviar el mensaje', true)
    } finally {
      setEnviando(false)
    }
  }

  function enviar(ev: FormEvent) {
    ev.preventDefault()
    void enviarMensaje()
  }

  if (!sesion) return null

  const avatar = <Avatar url={foto} nombre={titulo} clase="mediano" alt={titulo} />
  const nombreYEstado = (
    <span className="mensajes-hilo__identidad">
      <h2 className="mensajes-hilo__nombre">{titulo}</h2>
      {estado && (
        <span className={'presencia' + (enLinea ? ' presencia--linea' : '')}>
          {enLinea && <span className="presencia-punto" aria-hidden="true" />}
          {estado}
        </span>
      )}
    </span>
  )

  return (
    <>
      <header className="mensajes-hilo__cab">
        <a className="volver mensajes-volver" href="#/mensajes" aria-label="Volver a conversaciones">
          ←
        </a>
        <div className="mensajes-hilo__persona">
          {foto ? (
            <button
              type="button"
              className="mensajes-hilo__foto"
              onClick={() => setFotoAmpliada({ url: urlFoto(foto), alt: titulo })}
              title="Ver la foto"
              aria-label={'Ampliar la foto de ' + titulo}
            >
              {avatar}
            </button>
          ) : (
            avatar
          )}
          {usuario ? (
            <a
              className="mensajes-hilo__enlace"
              href={'#/vendedor/' + encodeURIComponent(usuario)}
              title={'Ver perfil de ' + titulo}
            >
              {nombreYEstado}
            </a>
          ) : (
            <span className="mensajes-hilo__enlace">{nombreYEstado}</span>
          )}
        </div>
      </header>

      <section className="panel hilo-pagina" aria-label={'Conversación con ' + titulo}>
        <div className="hilo" role="log" aria-live="polite" aria-busy={cargando} ref={listaRef}>
          {error ? (
            <p className="meta">{error}</p>
          ) : cargando ? (
            <p className="meta">Cargando…</p>
          ) : mensajes.length === 0 ? (
            <p className="meta hilo__vacio">Todavía no hay mensajes. Escribe el primero.</p>
          ) : (
            mensajes.map((m, i) => {
              const etiqueta = dia(m.enviadoEn)
              const anterior = i > 0 ? dia(mensajes[i - 1].enviadoEn) : null
              return (
                <Fragment key={m.id}>
                  {etiqueta !== anterior && (
                    <div className="hilo__dia">
                      <span>{etiqueta}</span>
                    </div>
                  )}
                  <div className={'burbuja' + (m.mio ? ' burbuja--mia' : '')}>
                    {m.adjunto && (
                      <button
                        type="button"
                        className="burbuja__imagen"
                        onClick={() =>
                          setFotoAmpliada({ url: urlFoto(m.adjunto), alt: 'Imagen del mensaje' })
                        }
                        aria-label="Ampliar la imagen del mensaje"
                      >
                        <img src={urlFoto(m.adjunto)} alt="Imagen del mensaje" loading="lazy" />
                      </button>
                    )}
                    {m.cuerpo && <MensajeCuerpo texto={m.cuerpo} />}
                    <p className="burbuja__meta">
                      {hora(m.enviadoEn)}
                      {m.mio && m.leido ? ' · leído' : ''}
                    </p>
                  </div>
                </Fragment>
              )
            })
          )}
        </div>
        <form className="hilo__form" onSubmit={enviar}>
          {(adjunto || subiendo) && (
            <div className="hilo__adjunto" aria-live="polite">
              {adjunto ? (
                <>
                  <img className="hilo__adjunto-imagen" src={urlFoto(adjunto)} alt="Imagen lista para enviar" />
                  <span className="hilo__adjunto-texto">Imagen lista para enviar</span>
                  <button
                    type="button"
                    className="hilo__adjunto-quitar"
                    onClick={() => setAdjunto(null)}
                    aria-label="Quitar la imagen"
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                </>
              ) : (
                <span className="hilo__adjunto-texto">Subiendo imagen… {progreso}%</span>
              )}
            </div>
          )}
          <div className="hilo__fila">
            <textarea
              className="hilo__campo"
              rows={1}
              maxLength={2000}
              enterKeyHint="send"
              placeholder="Escribe tu mensaje…"
              aria-label="Mensaje"
              value={cuerpo}
              onChange={(e) => setCuerpo(e.target.value)}
              onKeyDown={(e) => {
                // Enter envía el mensaje; Shift+Enter inserta un salto de línea.
                // 229 es el código de un IME que todavía está componiendo (no un Enter real).
                if (e.key === 'Enter' && !e.shiftKey && e.nativeEvent.keyCode !== 229) {
                  e.preventDefault()
                  void enviarMensaje()
                }
              }}
              ref={campoRef}
            />
            <input
              type="file"
              accept="image/jpeg,image/png"
              className="hilo__archivo"
              ref={archivoRef}
              onChange={(e) => {
                const archivo = e.target.files?.[0]
                e.target.value = ''
                // El foco vuelve al campo de inmediato: así Enter envía aunque la subida tarde.
                campoRef.current?.focus()
                void elegirImagen(archivo)
              }}
            />
            <button
              type="button"
              className="btn hilo__adjuntar"
              aria-label="Adjuntar imagen"
              title="Adjuntar imagen"
              aria-busy={subiendo}
              disabled={subiendo}
              // No le quita el foco al campo (en celular mantiene el teclado y Enter a mano).
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => archivoRef.current?.click()}
            >
              {subiendo ? (
                <span className="spinner" aria-hidden="true" />
              ) : (
                <Paperclip size={20} aria-hidden="true" />
              )}
            </button>
            <button
              type="submit"
              className="btn hilo__enviar"
              aria-label="Enviar mensaje"
              aria-busy={enviando}
              disabled={enviando || subiendo || (!cuerpo.trim() && !adjunto)}
              // Evita que el toque quite el foco del campo: en Android el teclado se cerraba y
              // volvía a abrir al enviar, y la barra de escribir bajaba bajo el teclado.
              onPointerDown={(e) => e.preventDefault()}
            >
              {enviando ? (
                <span className="spinner" aria-hidden="true" />
              ) : (
                <svg
                  viewBox="0 0 24 24"
                  width="20"
                  height="20"
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M22 2 11 13" />
                  <path d="M22 2 15 22l-4-9-9-4 20-7Z" />
                </svg>
              )}
            </button>
          </div>
        </form>
      </section>

      {/* Foto ampliada: avatar del chat o imagen de un mensaje. */}
      {fotoAmpliada && (
        <div
          className="foto-ampliada"
          role="dialog"
          aria-modal="true"
          aria-label={fotoAmpliada.alt}
          onClick={() => setFotoAmpliada(null)}
        >
          <button
            type="button"
            className="foto-ampliada__cerrar"
            onClick={() => setFotoAmpliada(null)}
            aria-label="Cerrar la imagen"
            ref={cerrarFotoRef}
          >
            <X size={20} aria-hidden="true" />
          </button>
          <img
            className="foto-ampliada__imagen"
            src={fotoAmpliada.url}
            alt={fotoAmpliada.alt}
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  )
}
