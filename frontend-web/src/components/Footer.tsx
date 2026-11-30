/** Pie de página del sitio. Versión base; se completa junto con la landing (T5). */
export function Footer() {
  return (
    <footer id="pie" className="pie">
      <img
        src="/escudo-128.png"
        alt="Escudo de la Universidad de Pamplona"
        width={128}
        height={167}
        loading="lazy"
        decoding="async"
      />
      <span>Proyecto Integrador · Universidad de Pamplona</span>
    </footer>
  )
}
