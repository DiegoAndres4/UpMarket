import { leerSesion } from '../lib/api'

/** Pie de página (mismo contenido que `pintarPie`). */
export function Footer() {
  const sesion = leerSesion()
  const esAdmin = Boolean(sesion && sesion.esAdmin)
  const anio = new Date().getFullYear()

  return (
    <footer id="pie" className="pie">
      <div className="pie__interior">
        <div className="pie__destacado">
          <a className="marca pie__marca" href="#/">
            UP<span>Market</span>
          </a>
          <p className="pie__lema">
            El mercado de los estudiantes de la Universidad de Pamplona, sede Villa del Rosario.
          </p>
          <a
            className="btn pie__accion"
            href={esAdmin ? '/admin/' : sesion ? '#/publicar' : '#/registro'}
          >
            {esAdmin
              ? 'Ir al panel de administración'
              : sesion
                ? 'Publicar un artículo'
                : 'Crear cuenta'}
          </a>
        </div>
        <nav className="pie__nav" aria-label="Pie de página">
          <div className="pie__grupo">
            <h2 className="pie__grupo-titulo">Mercado</h2>
            <ul className="pie__lista">
              <li>
                <a href="#/">Buscar</a>
              </li>
              {sesion && !esAdmin && (
                <li>
                  <a href="#/publicar">Publicar</a>
                </li>
              )}
              {sesion && !esAdmin && (
                <li>
                  <a href="#/mias">Mis publicaciones</a>
                </li>
              )}
              {esAdmin && (
                <li>
                  <a href="/admin/">Panel de administración</a>
                </li>
              )}
            </ul>
          </div>
          <div className="pie__grupo">
            <h2 className="pie__grupo-titulo">Ayuda</h2>
            <ul className="pie__lista">
              {!esAdmin && (
                <li>
                  <span className="pie__dato">Publicar cuesta $3.000.</span>
                </li>
              )}
            </ul>
          </div>
        </nav>
        <div className="pie__credito">
          <img
            src="/escudo-128.png"
            alt="Escudo de la Universidad de Pamplona"
            width={128}
            height={167}
            loading="lazy"
            decoding="async"
          />
          <span>Proyecto Integrador · Universidad de Pamplona · {anio}</span>
        </div>
        <img
          className="pie__mascota"
          src="/mascota-upmarket.png"
          alt=""
          width={241}
          height={360}
          aria-hidden="true"
        />
      </div>
    </footer>
  )
}
