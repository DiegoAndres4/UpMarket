/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  // El sitio público reutiliza `src/styles.css` (clases ya existentes). Desactivamos el preflight
  // de Tailwind para que no pise esos estilos base; Tailwind queda disponible para componentes nuevos.
  corePlugins: { preflight: false },
  theme: { extend: {} },
  plugins: [],
}
