import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { CarteleraAviso } from '../components/CarteleraAviso'
import { api } from '../lib/api'
import { irAIngreso } from '../lib/sesion'
import type { PublicacionCartelera } from '../lib/tipos'

function LupaCartelera() {
  return (
    <svg
      viewBox="0 0 24 24"
      width={20}
      height={20}
      focusable="false"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth={2} />
      <path
        d="M16.5 16.5 21 21"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
      />
    </svg>
  )
}

/** Cartelera pública (`#/` sin sesión). Portada de `vistaLanding`. */
export default function Landing() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const q = params.get('q') || ''
  const categoria = params.get('categoria') || ''

  const [texto, setTexto] = useState(q)
  const [categorias, setCategorias] = useState<string[]>([])
  const [avisos, setAvisos] = useState<PublicacionCartelera[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(false)
  const turno = useRef(0)
  const raizRef = useRef<HTMLDivElement>(null)
  const [refresco, setRefresco] = useState(0)

  useEffect(() => {
    if (document.activeElement?.id !== 'cartelera-texto') setTexto(q)
  }, [q])

  // Categorías para los chips (endpoint público: lista de nombres).
  useEffect(() => {
    api<string[]>('GET', '/api/publico/categorias')
      .then((lista) => setCategorias(Array.isArray(lista) ? lista : []))
      .catch(() => {
        /* la cartelera sigue funcionando sin chips */
      })
  }, [])

  // Avisos según filtros aplicados (q, categoria) de la URL.
  useEffect(() => {
    const miTurno = ++turno.current
    setCargando(true)
    setError(false)
    const ps = new URLSearchParams({ limite: '12' })
    if (q) ps.set('texto', q)
    if (categoria) ps.set('categoria', categoria)
    api<PublicacionCartelera[]>('GET', '/api/publico/cartelera?' + ps.toString())
      .then((lista) => {
        if (miTurno !== turno.current) return
        setAvisos(Array.isArray(lista) ? lista : [])
      })
      .catch(() => {
        if (miTurno !== turno.current) return
        setError(true)
        setAvisos([])
      })
      .finally(() => {
        if (miTurno === turno.current) setCargando(false)
      })
  }, [q, categoria, refresco])

  // Aparición de las secciones una sola vez.
  useEffect(() => {
    const raiz = raizRef.current
    if (!raiz) return
    const secciones = Array.from(raiz.querySelectorAll<HTMLElement>('.cartelera-seccion'))
    const sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!sinMovimiento && 'IntersectionObserver' in window) {
      raiz.classList.add('animar')
      const observador = new IntersectionObserver(
        (entradas) => {
          for (const e of entradas) {
            if (e.isIntersecting) {
              e.target.classList.add('entra')
              observador.unobserve(e.target)
            }
          }
        },
        { threshold: 0.2 },
      )
      secciones.forEach((s) => observador.observe(s))
      return () => observador.disconnect()
    }
    secciones.forEach((s) => s.classList.add('entra'))
  }, [])

  function hashConFiltros(): string {
    const ps = new URLSearchParams()
    if (q) ps.set('q', q)
    if (categoria) ps.set('categoria', categoria)
    return ps.toString() ? '#/?' + ps.toString() : '#/'
  }

  function buscar(ev: FormEvent) {
    ev.preventDefault()
    const limpio = texto.trim().slice(0, 80)
    const ps = new URLSearchParams()
    if (limpio) ps.set('q', limpio)
    if (categoria) ps.set('categoria', categoria)
    navigate(ps.toString() ? { pathname: '/', search: '?' + ps.toString() } : '/')
  }

  function elegirCategoria(valor: string) {
    const ps = new URLSearchParams()
    if (q) ps.set('q', q)
    if (valor) ps.set('categoria', valor)
    navigate(ps.toString() ? { pathname: '/', search: '?' + ps.toString() } : '/')
  }

  const opciones = ['Todo', ...categorias]
  const filtrando = Boolean(q || categoria)
  const cuenta = cargando
    ? 'Cargando avisos…'
    : error
      ? '0 avisos'
      : avisos.length + (avisos.length === 1 ? ' aviso' : ' avisos')

  return (
    <div className="cartelera" ref={raizRef}>
      <section className="cartelera-hero">
        <div className="cartelera-ancho">
          <h1>La cartelera de la sede.</h1>
          <p className="cartelera-hero__bajada">
            Compra y vende entre estudiantes de la Universidad de Pamplona, sede Villa del Rosario.
            Cada aviso queda ordenado por categoría y no se pierde en el chat.
          </p>
          <form className="cartelera-buscar" role="search" onSubmit={buscar}>
            <label htmlFor="cartelera-texto">Buscar en la cartelera</label>
            <div className="cartelera-buscar__fila">
              <div className="buscar-campo">
                <span className="cartelera-buscar__lupa" aria-hidden="true">
                  <LupaCartelera />
                </span>
                <input
                  id="cartelera-texto"
                  type="search"
                  maxLength={80}
                  placeholder="Busca un libro, un portátil, unas arepas…"
                  autoComplete="off"
                  aria-describedby="cartelera-ayuda"
                  value={texto}
                  onChange={(e) => setTexto(e.target.value)}
                />
              </div>
              <button className="btn" type="submit">
                Buscar
              </button>
            </div>
            <p className="cartelera-buscar__ayuda" id="cartelera-ayuda">
              Puedes buscar por palabra y filtrar por categoría.
            </p>
          </form>
          <div className="cartelera__chips" role="group" aria-label="Categorías de la cartelera">
            {opciones.map((nombre) => {
              const valor = nombre === 'Todo' ? '' : nombre
              const activa = categoria === valor
              return (
                <button
                  key={nombre}
                  type="button"
                  className="chip"
                  aria-pressed={activa}
                  onClick={() => elegirCategoria(valor)}
                >
                  {nombre}
                </button>
              )
            })}
          </div>
        </div>
      </section>

      <section className="cartelera-tablero" aria-labelledby="cartelera-titulo">
        <div className="cartelera-ancho">
          <div className="cartelera-tablero__cab">
            <h2 id="cartelera-titulo">Lo que hay en la cartelera</h2>
            <p className="cartelera__cuenta" aria-live="polite">
              {cuenta}
            </p>
          </div>

          <ul className="cartelera__avisos">
            {cargando && avisos.length === 0 && !error && (
              <>
                {Array.from({ length: 8 }).map((_, i) => (
                  <li
                    key={'h' + i}
                    className="cartelera__aviso cartelera__aviso--hueso"
                    aria-hidden="true"
                  >
                    <span className="cartelera__foto cartelera__foto--vacia" />
                    <span className="cartelera__papel">
                      <span className="cartelera__hueso cartelera__hueso--precio" />
                      <span className="cartelera__hueso cartelera__hueso--titulo" />
                      <span className="cartelera__hueso cartelera__hueso--meta" />
                    </span>
                  </li>
                ))}
              </>
            )}

            {!cargando && error && (
              <li className="cartelera__vacio cartelera__vacio--error">
                <p>No pudimos cargar la cartelera.</p>
                <button
                  className="btn sec"
                  type="button"
                  onClick={() => setRefresco((v) => v + 1)}
                >
                  Reintentar
                </button>
              </li>
            )}

            {!cargando && !error && avisos.length === 0 && (
              <li className="cartelera__vacio">
                {!filtrando ? (
                  <>
                    <p>La cartelera está vacía por ahora. Sé el primero en publicar.</p>
                    <a className="btn" href="#/registro">
                      Crear cuenta
                    </a>
                  </>
                ) : (
                  <p>
                    {q
                      ? 'No hay avisos con «' +
                        q +
                        '»' +
                        (categoria ? ' en ' + categoria : '') +
                        '. Prueba con otra palabra o categoría.'
                      : 'No hay avisos en ' +
                        categoria +
                        '. Prueba con otra palabra o categoría.'}
                  </p>
                )}
              </li>
            )}

            {!error &&
              avisos.map((a, i) => <CarteleraAviso key={a.id} a={a} indice={i} />)}
          </ul>

          <p className="cartelera-tablero__pie">
            <a
              className="cartelera__ver"
              href="#/login"
              onClick={(e) => {
                e.preventDefault()
                irAIngreso(hashConFiltros())
              }}
            >
              Ver todo el catálogo
            </a>
          </p>
        </div>
      </section>

      <section className="cartelera-seccion cartelera-como">
        <div className="cartelera-ancho">
          <h2>Así funciona</h2>
          <div className="cartelera-rol">
            <article className="cartelera-rol__aviso">
              <span className="cartelera-rol__chincheta" aria-hidden="true" />
              <span className="cartelera-rol__tab cartelera-rol__tab--gratis">Gratis</span>
              <h3>Si buscas algo</h3>
              <p>
                Buscar es gratis. Filtra por categoría, precio o estado, abre el aviso y escríbele al
                vendedor por WhatsApp o correo. La compra la acuerdan entre ustedes.
              </p>
            </article>
            <article className="cartelera-rol__aviso">
              <span className="cartelera-rol__chincheta" aria-hidden="true" />
              <span className="cartelera-rol__tab">$3.000</span>
              <h3>Si vendes algo</h3>
              <p>
                Publicar cuesta $3.000 por aviso. Tu aviso queda visible hasta que lo marques como
                vendido, y ves cuántas personas lo abrieron.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section className="cartelera-seccion cartelera-porque">
        <div className="cartelera-ancho">
          <h2>Por qué no el grupo de WhatsApp</h2>
          <ul className="cartelera-motivos">
            <FilaMotivo frase="En el grupo, tu oferta se hunde entre saludos y memes en pocas horas. Aquí se queda hasta que la vendas." />
            <FilaMotivo frase="En el grupo no hay categorías. Aquí buscas por categoría, precio o palabra." />
            <FilaMotivo frase="En el grupo tienes que preguntar si alguien vende algo. Aquí lo buscas tú, cuando quieras." />
          </ul>
        </div>
      </section>

      <section className="cartelera-seccion cartelera-final">
        <div className="cartelera-ancho">
          <div className="cartelera-cierre">
            <img
              className="cartelera-cierre__mascota"
              src="/mascota-upmarket.png"
              alt=""
              width={241}
              height={360}
              loading="lazy"
              aria-hidden="true"
            />
            <div className="cartelera-cierre__texto">
              <h2>¿Algo que ya no usas?</h2>
              <p>Publícalo por $3.000 y deja que lo encuentre quien lo necesita.</p>
              <div className="cartelera-cierre__acciones">
                <a className="btn" href="#/registro">
                  Crear cuenta
                </a>
                <a className="cartelera-cierre__enlace" href="#/login">
                  Ya tengo cuenta
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

/** Cada motivo se parte exactamente en «Aquí» para las dos columnas. */
function FilaMotivo({ frase }: { frase: string }) {
  const corte = frase.indexOf('Aquí')
  return (
    <li className="cartelera-motivos__fila">
      <span className="cartelera-motivos__grupo">{frase.slice(0, corte)}</span>
      <span className="cartelera-motivos__aqui">{frase.slice(corte)}</span>
    </li>
  )
}
