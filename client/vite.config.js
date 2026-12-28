import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      "/api": "http://localhost:8000",
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const modulePath = id.replace(/\\/g, "/")
          if (modulePath.includes("/node_modules/jspdf")) return "pdf-report"
          if (modulePath.includes("/node_modules/recharts/") || /\/node_modules\/d3-[^/]+\//.test(modulePath)) {
            return "charts"
          }
        },
      },
    },
  },
})
