/** Landing pública (`#/` sin sesión): la cartelera de la sede. Migración completa en T5. */
export default function Landing() {
  return (
    <div className="panel vacio">
      <h1>La cartelera de la sede</h1>
      <p>Compra y vende artículos entre estudiantes de la Universidad de Pamplona.</p>
      <div className="acciones">
        <a className="btn" href="#/registro">
          Crear cuenta
        </a>
        <a className="btn sec" href="#/login">
          Ingresar
        </a>
      </div>
      <p>
        <small>Esta vista se está migrando a React.</small>
      </p>
    </div>
  )
}
