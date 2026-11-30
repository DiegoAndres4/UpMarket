import { Fragment } from 'react'

/** Estrella de trazo (rellena o vacía) para resúmenes y selector de reseña. */
export function EstrellaIcono({ llena = true, tamano = 16 }: { llena?: boolean; tamano?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={tamano}
      height={tamano}
      fill={llena ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={1.4}
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8L3.6 9.7l5.8-.8z" />
    </svg>
  )
}

/** Cinco estrellas con `n` llenas (para listar una reseña). */
export function EstrellasDe({ n }: { n: number }) {
  const llenas = Math.max(0, Math.min(5, Math.round(Number(n) || 0)))
  return (
    <>
      {Array.from({ length: 5 }, (_, i) => (
        <EstrellaIcono key={i} llena={i < llenas} />
      ))}
    </>
  )
}

/** Selector de 1 a 5 estrellas (radios accesibles + etiquetas). */
export function SelectorEstrellas({
  valor,
  onChange,
}: {
  valor: number
  onChange: (n: number) => void
}) {
  return (
    <fieldset className="estrellas-picker">
      <legend>Tu calificación</legend>
      <div className="estrellas-picker__fila">
        {[1, 2, 3, 4, 5].map((n) => (
          <Fragment key={n}>
            <input
              className="estrella__radio"
              type="radio"
              name="estrellas"
              id={'estrella-' + n}
              value={n}
              checked={valor === n}
              onChange={() => onChange(n)}
            />
            <label
              htmlFor={'estrella-' + n}
              className={valor >= n ? 'llena' : ''}
              aria-label={`${n} de 5 estrellas`}
            >
              <EstrellaIcono llena={valor >= n} tamano={30} />
            </label>
          </Fragment>
        ))}
      </div>
      <p className="estrellas-picker__valor">
        {valor ? valor + ' de 5' : 'Elige de 1 a 5 estrellas'}
      </p>
    </fieldset>
  )
}
