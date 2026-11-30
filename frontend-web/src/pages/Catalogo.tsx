import { leerSesion } from '../lib/api'

/** Catálogo (`#/` con sesión): búsqueda, filtros y categorías. Migración completa en T6. */
export default function Catalogo() {
  const sesion = leerSesion()
  return (
    <div className="panel vacio">
      <h1>Catálogo</h1>
      <p>
        {sesion ? `Hola, ${sesion.usuario}. ` : ''}
        La búsqueda y los filtros se están migrando a React.
      </p>
      <div className="acciones">
        <a className="btn sec" href="#/">
          Volver al inicio
        </a>
      </div>
    </div>
  )
}
