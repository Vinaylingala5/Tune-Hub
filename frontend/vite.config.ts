import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Same-origin in dev too: the browser talks to :5173, Vite forwards /api to Spring Boot.
    proxy: { '/api': 'http://localhost:8080' },
  },
})
