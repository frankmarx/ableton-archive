import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// In dev the backend runs inside Vite, so `npm run dev` is the only command.
// `npm start` serves the built site from backend/server.mjs instead.
function backendInDev() {
  return {
    name: 'ableton-archive-backend',
    async configureServer(server) {
      const { handleRequest } = await import('./backend/src/router.mjs')
      server.middlewares.use((req, res, next) => {
        if (!req.url.startsWith('/api/')) return next()
        handleRequest(req, res)
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), backendInDev()],
  server: { host: '127.0.0.1', port: 5180 },
})
