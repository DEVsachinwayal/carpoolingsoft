import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const GATEWAY_TARGET = process.env.VITE_API_PROXY_TARGET || 'http://localhost:8080'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    strictPort: true,
    // Single-origin dev proxy: browser calls /api and /ws on localhost:5173
    proxy: {
      '/api': {
        target: GATEWAY_TARGET,
        changeOrigin: true,
      },
      '/ws': {
        target: GATEWAY_TARGET,
        ws: true,
        changeOrigin: true,
      },
    },
  },
})
