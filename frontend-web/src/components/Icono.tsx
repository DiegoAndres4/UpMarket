/** Icono de trazo único (mismo estilo que `iconoSvg` del sitio vainilla). */
export function Icono({ d, tamano = 16 }: { d: string; tamano?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={tamano}
      height={tamano}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="icono"
      aria-hidden="true"
      focusable="false"
    >
      <path d={d} />
    </svg>
  )
}

/** Ojo para mostrar/ocultar la contraseña. */
export const ICONO_VISTA =
  'M2.5 12S6 6.5 12 6.5 21.5 12 21.5 12 18 17.5 12 17.5 2.5 12 2.5 12zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z'

/** Sobre para la pantalla de «confirma tu correo». */
export const ICONO_SOBRE = 'M3.5 5.5h17v13h-17zM3.5 6.5l8.5 6.5 8.5-6.5'
