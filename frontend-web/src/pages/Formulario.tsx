import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Avatar } from '../components/Avatar'
import { Boton, CampoCelular } from '../components/acceso'
import { Icono } from '../components/Icono'
import { api, leerSesion } from '../lib/api'
import { aviso } from '../lib/aviso'
import { precio } from '../lib/formato'
import { subirArchivo } from '../lib/subirArchivo'
import { esCelularCO, esCorreo, formatoCel, MSG_CEL, nombreCorto, telParaApi } from '../lib/telefono'
import type { Categoria, FotoSubida, Perfil, PublicacionDetalle } from '../lib/tipos'
import { urlFoto } from '../lib/url'

type Subida = { id: number; nombre: string; progreso: number }

const ICONO_FOTO =
  'M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5zM4 16l4.5-4.5 3.5 3.5 2.5-2.5L20 17M9.5 8.5h.01'

function Req() {
  return (
    <span className="req" aria-hidden="true">
      *
    </span>
  )
}

function PanelSoloEstudiantes() {
  return (
    <div className="panel vacio">
      <p>Solo los estudiantes publican. Un administrador no publica.</p>
      <div className="acciones">
        <a className="btn sec" href="/admin/">
          Ir al panel
        </a>
      </div>
    </div>
  )
}

/** Publicar (`#/publicar`) y editar (`#/editar/:id`). Portado de `vistaFormulario`. */
export default function Formulario() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [sesion] = useState(() => leerSesion())

  const [listo, setListo] = useState(false)
  const [errorCarga, setErrorCarga] = useState<string | null>(null)
  const [cats, setCats] = useState<Categoria[]>([])
  const [actual, setActual] = useState<PublicacionDetalle | null>(null)
  const [perfil, setPerfil] = useState<Perfil | null>(null)

  const [titulo, setTitulo] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [precioTexto, setPrecioTexto] = useState('')
  const [estado, setEstado] = useState<'NUEVO' | 'USADO'>('USADO')
  const [categoria, setCategoria] = useState('')

  const [fotos, setFotos] = useState<FotoSubida[]>([])
  const [subidas, setSubidas] = useState<Subida[]>([])
  const idSubida = useRef(0)

  const [usarTel, setUsarTel] = useState(false)
  const [usarMail, setUsarMail] = useState(true)
  const [telefono, setTelefono] = useState('')
  const [mail, setMail] = useState(() =>
    sesion && sesion.usuario.includes('@') ? sesion.usuario : '',
  )

  const [error, setError] = useState<string | null>(null)
  const [cargando, setCargando] = useState(false)
  const [sobre, setSobre] = useState(false)
  const errorRef = useRef<HTMLParagraphElement>(null)

  const correoFijo = Boolean(sesion && sesion.usuario.includes('@'))

  useEffect(() => {
    if (!sesion) window.location.hash = '#/login'
  }, [sesion])

  useEffect(() => {
    if (!sesion) return
    let vivo = true
    Promise.all([
      api<Categoria[]>('GET', '/api/categorias'),
      id ? api<PublicacionDetalle>('GET', '/api/publicaciones/' + id) : Promise.resolve(null),
      api<Perfil>('GET', '/api/perfil').catch(() => null),
    ])
      .then(([listaCats, pub, pf]) => {
        if (!vivo) return
        if (pub && pub.vendedor !== sesion.usuario) {
          setErrorCarga('Solo el autor puede editar esta publicación')
          return
        }
        setCats(listaCats)
        setActual(pub)
        setPerfil(pf)
        if (pub) {
          setTitulo(pub.titulo)
          setDescripcion(pub.descripcion)
          setPrecioTexto(String(pub.precio))
          setEstado(pub.estadoArticulo)
          setCategoria(pub.categoria)
          setFotos((pub.fotos || []).map(({ url }) => ({ url })))
        } else {
          setUsarTel(Boolean(pf?.telefono))
          setTelefono(pf?.telefono ? formatoCel(pf.telefono) : '')
        }
        setListo(true)
      })
      .catch((e: unknown) => {
        if (vivo) setErrorCarga(e instanceof Error ? e.message : 'No se pudo cargar')
      })
    return () => {
      vivo = false
    }
  }, [id, sesion])

  useEffect(() => {
    if (error) errorRef.current?.focus()
  }, [error])

  async function subirArchivos(lista: FileList | File[]) {
    let conteo = fotos.length + subidas.length
    for (const a of Array.from(lista)) {
      if (conteo >= 5) {
        aviso('Máximo 5 fotos por publicación', true)
        break
      }
      if (!/^image\/(jpeg|png)$/.test(a.type)) {
        aviso(a.name + ': usa JPG o PNG', true)
        continue
      }
      if (a.size > 5 * 1024 * 1024) {
        aviso(a.name + ' pesa más de 5 MB', true)
        continue
      }
      conteo += 1
      const codigo = ++idSubida.current
      setSubidas((s) => [...s, { id: codigo, nombre: a.name, progreso: 0 }])
      try {
        const foto = await subirArchivo(a, '/api/fotos', (p) =>
          setSubidas((s) => s.map((x) => (x.id === codigo ? { ...x, progreso: p } : x))),
        )
        setSubidas((s) => s.filter((x) => x.id !== codigo))
        setFotos((f) => [...f, foto])
      } catch (e) {
        setSubidas((s) => s.filter((x) => x.id !== codigo))
        conteo -= 1
        aviso(e instanceof Error ? e.message : 'No se pudo subir la imagen', true)
      }
    }
  }

  function quitarFoto(indice: number) {
    setFotos((f) => f.filter((_, i) => i !== indice))
  }

  async function enviar(ev: FormEvent) {
    ev.preventDefault()
    setError(null)
    if (subidas.length) {
      setError('Espera a que terminen de subir las fotos antes de guardar.')
      return
    }
    const base = {
      titulo: titulo.trim(),
      descripcion: descripcion.trim(),
      precio: precioTexto,
      estado,
      categoria,
    }
    if (base.titulo.length < 3) {
      setError('El título debe tener al menos 3 caracteres')
      return
    }
    if (base.descripcion.length < 5) {
      setError('La descripción debe tener al menos 5 caracteres')
      return
    }
    if (!(Number(base.precio) > 0)) {
      setError('Escribe un precio mayor que cero')
      return
    }
    if (Number(base.precio) > 999999999.99) {
      setError('El precio máximo es $999.999.999,99')
      return
    }
    if (!base.categoria) {
      setError('Elige una categoría')
      return
    }
    if (!actual) {
      if (!usarTel && !usarMail) {
        setError('Elige al menos una forma de contacto: celular o correo')
        return
      }
      if (usarTel && !esCelularCO(telefono)) {
        setError(MSG_CEL)
        return
      }
      if (usarMail && !esCorreo(mail.trim())) {
        setError('Escribe un correo de contacto válido')
        return
      }
    }

    setCargando(true)
    try {
      if (actual) {
        await api('PUT', '/api/publicaciones/' + id, { ...base, fotos })
        aviso('Cambios guardados')
        navigate('/p/' + id)
      } else {
        const nueva = await api<{ id: number }>('POST', '/api/publicaciones', {
          ...base,
          fotos,
          whatsapp: usarTel ? telParaApi(telefono) : null,
          correo: usarMail ? mail.trim() : null,
        })
        aviso('¡Publicación creada!')
        navigate('/pagar/' + nueva.id)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar')
      setCargando(false)
    }
  }

  if (!sesion) return null
  if (sesion.esAdmin) return <PanelSoloEstudiantes />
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
  if (!listo) {
    return (
      <div className="panel vacio">
        <p>Cargando…</p>
      </div>
    )
  }

  const total = fotos.length + subidas.length
  const llena = total >= 5
  const precioNumero = Number(precioTexto)
  const nombreVendedor = perfil?.nombre || nombreCorto(sesion.usuario)

  return (
    <div className="publicar">
      <form className="panel publicar__form" noValidate onSubmit={enviar}>
        <h1>{actual ? 'Editar publicación' : 'Publicar un artículo'}</h1>
        <p className="publicar__sub">
          {actual
            ? 'Actualiza los datos de tu publicación; la vista previa cambia mientras escribes.'
            : 'Completa los datos; la vista previa te muestra cómo la verán los compradores.'}
        </p>

        <h2>Artículo</h2>
        <p className="publicar__nota">
          Los campos con <Req /> son obligatorios.
        </p>

        <div>
          <div className="campo-cab">
            <label htmlFor="t">
              Título <Req />
            </label>
            <span className="contador">{titulo.length}/100</span>
          </div>
          <input
            id="t"
            required
            minLength={3}
            maxLength={100}
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
          />
        </div>

        <div>
          <div className="campo-cab">
            <label htmlFor="d">
              Descripción <Req />
            </label>
            <span className="contador">{descripcion.length}/2000</span>
          </div>
          <textarea
            id="d"
            required
            minLength={5}
            maxLength={2000}
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
          />
        </div>

        <div className="fila">
          <div>
            <label htmlFor="pr">
              Precio (COP) <Req />
            </label>
            <input
              id="pr"
              type="number"
              inputMode="decimal"
              required
              min={1}
              max={999999999.99}
              step="any"
              value={precioTexto}
              onChange={(e) => setPrecioTexto(e.target.value)}
            />
            <p className="ayuda">Hasta $999.999.999,99</p>
          </div>
          <div>
            <label htmlFor="e">Estado del artículo</label>
            <select id="e" value={estado} onChange={(e) => setEstado(e.target.value as 'NUEVO' | 'USADO')}>
              <option value="NUEVO">Nuevo</option>
              <option value="USADO">Usado</option>
            </select>
          </div>
          <div>
            <label htmlFor="c">
              Categoría <Req />
            </label>
            <select id="c" required value={categoria} onChange={(e) => setCategoria(e.target.value)}>
              <option value="" disabled>
                Elige categoría
              </option>
              {cats.map((c) => (
                <option key={c.id} value={c.nombre}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </div>
        </div>

        <h2>Fotos</h2>
        <p className="publicar__nota">
          {actual
            ? 'Puedes agregar o quitar fotos. La primera se usa como portada en el catálogo.'
            : 'Opcional. La primera foto se usa como portada en el catálogo.'}
        </p>

        <label
          className={'subida' + (llena ? ' llena' : '') + (sobre ? ' sobre' : '')}
          htmlFor="f"
          onDragOver={(e: DragEvent) => {
            e.preventDefault()
            setSobre(true)
          }}
          onDragLeave={() => setSobre(false)}
          onDrop={(e: DragEvent) => {
            e.preventDefault()
            setSobre(false)
            if (e.dataTransfer.files.length) void subirArchivos(e.dataTransfer.files)
          }}
        >
          <input
            id="f"
            type="file"
            accept="image/jpeg,image/png"
            multiple
            className="subida__input"
            disabled={llena}
            onChange={(e) => {
              if (e.target.files) void subirArchivos(e.target.files)
              e.target.value = ''
            }}
          />
          <span className="subida__icono">
            <Icono d={ICONO_FOTO} tamano={28} />
          </span>
          <span className="subida__titulo">
            {llena ? 'Máximo 5 fotos alcanzado' : 'Arrastra tus fotos aquí o elige archivos'}
          </span>
          <span className="subida__ayuda">
            {llena ? 'Quita una foto para agregar otra' : 'JPG o PNG · máximo 5 MB cada una · hasta 5 fotos'}
          </span>
        </label>

        <div className="previas">
          {fotos.map((f, i) => (
            <figure key={'f' + i}>
              <img src={urlFoto(f.url)} alt={'Foto ' + (i + 1)} />
              <button type="button" aria-label={'Quitar foto ' + (i + 1)} onClick={() => quitarFoto(i)}>
                <Icono d="M6 6l12 12M18 6L6 18" tamano={14} />
              </button>
            </figure>
          ))}
          {subidas.map((s) => (
            <figure className="previa-carga" key={'s' + s.id}>
              <div className="previa-carga__marco">
                <span className="hueso previa-carga__hueso" />
                <span className="carga-overlay" role="status">
                  <span className="spinner" aria-hidden="true" />
                  <span>Subiendo imagen…</span>
                  <span className="carga-overlay__pct">{s.progreso}%</span>
                </span>
              </div>
            </figure>
          ))}
        </div>
        <p className="previas__cuenta" role="status">
          <strong>{total} de 5</strong>
          {subidas.length
            ? ' · subiendo ' + subidas.length + (subidas.length === 1 ? ' foto' : ' fotos')
            : fotos.length === 1
              ? ' · foto agregada'
              : ' · fotos agregadas'}
        </p>

        {actual ? (
          <p className="publicar__nota">El contacto no se edita desde aquí.</p>
        ) : (
          <>
            <h2>Contacto</h2>
            <p className="ayuda">
              Elige una o las dos formas. Solo se muestran a quien pida tu contacto mientras el
              artículo esté disponible.
            </p>
            <fieldset className="contacto-opciones">
              <legend className="sr-only">Medios de contacto</legend>

              <div className={'opcion' + (usarTel ? ' on' : '')}>
                <label className="opcion__cab" htmlFor="usarTel">
                  <input
                    id="usarTel"
                    type="checkbox"
                    checked={usarTel}
                    onChange={(e) => setUsarTel(e.target.checked)}
                  />
                  <span className="opcion__texto">
                    <span className="opcion__titulo">Celular / WhatsApp</span>
                    <span className="opcion__nota">Te escriben por WhatsApp o llamada</span>
                  </span>
                </label>
                <div className="campo" hidden={!usarTel}>
                  <label htmlFor="ws">Número de celular</label>
                  <CampoCelular id="ws" value={telefono} onChange={setTelefono} />
                </div>
              </div>

              <div className={'opcion' + (usarMail ? ' on' : '')}>
                <label className="opcion__cab" htmlFor="usarMail">
                  <input
                    id="usarMail"
                    type="checkbox"
                    checked={usarMail}
                    onChange={(e) => setUsarMail(e.target.checked)}
                  />
                  <span className="opcion__texto">
                    <span className="opcion__titulo">Correo</span>
                    <span className="opcion__nota">Te escriben a tu correo</span>
                  </span>
                </label>
                <div className="campo" hidden={!usarMail}>
                  <label htmlFor="mail">Correo electrónico</label>
                  <input
                    id="mail"
                    type="email"
                    maxLength={120}
                    autoComplete="email"
                    placeholder="tucorreo@ejemplo.com"
                    readOnly={correoFijo}
                    aria-readonly={correoFijo}
                    value={mail}
                    onChange={(e) => setMail(e.target.value)}
                  />
                  {correoFijo && (
                    <p className="ayuda">
                      Es el correo con el que ingresaste; no se puede cambiar.
                    </p>
                  )}
                </div>
              </div>
            </fieldset>
          </>
        )}

        <p className="error" id="error-publicar" role="alert" tabIndex={-1} ref={errorRef} hidden={!error}>
          {error}
        </p>

        <div className="acciones">
          <Boton type="submit" cargando={cargando} etiquetaCargando={actual ? 'Guardando…' : 'Publicando…'}>
            {actual ? 'Guardar cambios' : 'Publicar'}
          </Boton>
          <a className="btn sec" href={actual ? '#/p/' + id : '#/'}>
            Cancelar
          </a>
        </div>
      </form>

      <aside className="vista-previa" aria-label="Vista previa de la publicación">
        <div className="vista-previa__cab">
          <p>Vista previa</p>
          <span className="meta">Como la ve un comprador</span>
        </div>
        <div className="vista-previa__foto">
          {fotos[0] ? (
            <img
              src={urlFoto(fotos[0].url)}
              alt={titulo ? 'Portada de ' + titulo : 'Foto de portada'}
              loading="lazy"
            />
          ) : (
            'Sin fotos todavía'
          )}
        </div>
        <p className={'vista-previa__titulo' + (titulo.trim() ? '' : ' texto-vacio')}>
          {titulo.trim() || 'Título de tu artículo'}
        </p>
        <p className={'vista-previa__precio' + (precioNumero > 0 ? '' : ' texto-vacio')}>
          {precioNumero > 0 ? precio(precioNumero) : 'Precio por definir'}
        </p>
        <div className="etiquetas">
          <span className="etiqueta">{estado === 'USADO' ? 'Usado' : 'Nuevo'}</span>
          {categoria ? (
            <span className="etiqueta cat">{categoria}</span>
          ) : (
            <span className="etiqueta vendida">Sin categoría</span>
          )}
        </div>
        <p className={'vista-previa__desc' + (descripcion.trim() ? '' : ' texto-vacio')}>
          {descripcion.trim() || 'Aquí aparecerá la descripción que escribas.'}
        </p>
        {!actual && (
          <div className="vista-previa__contacto">
            {usarTel || usarMail ? (
              <>
                {usarTel && (
                  <p>
                    <strong>WhatsApp: </strong>
                    {telefono.trim() ? '+57 ' + formatoCel(telefono) : 'sin número'}
                  </p>
                )}
                {usarMail && (
                  <p>
                    <strong>Correo: </strong>
                    {mail.trim() || 'sin correo'}
                  </p>
                )}
              </>
            ) : (
              <p className="meta">Sin medio de contacto elegido.</p>
            )}
          </div>
        )}
        <div className="vendedor">
          <Avatar url={perfil?.fotoUrl} nombre={nombreVendedor} clase="mediano" />
          <div>
            <strong className="nombre-previa">{nombreVendedor}</strong>
            <span className="meta">Vendedor</span>
          </div>
        </div>
      </aside>
    </div>
  )
}
