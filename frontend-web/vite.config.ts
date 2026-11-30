import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Sitio público de UpMarket. En producción nginx sirve `dist/` y hace de puerta única
// (mismo origen). En desarrollo reenviamos /api como nginx: /api/auth → AuthCore (8081),
// el resto → dominio (8084). El orden importa: la ruta más específica va primero.
export default defineConfig({
  base: '/',
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api/auth': {
        target: 'http://localhost:8081',
        changeOrigin: true,
      },
      '/api': {
        target: 'http://localhost:8084',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
  },
})
