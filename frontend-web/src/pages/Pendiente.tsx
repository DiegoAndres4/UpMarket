/** Vista base para las pantallas que todavía no se migran. Se reemplaza en su tarea (T5–T14). */
export function Pendiente({ titulo }: { titulo: string }) {
  return (
    <div className="panel vacio">
      <h1>{titulo}</h1>
      <p>Esta vista se está migrando a React.</p>
      <div className="acciones">
        <a className="btn sec" href="#/">
          Volver al inicio
        </a>
      </div>
    </div>
  )
}
