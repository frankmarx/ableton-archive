// `npm start`: serves the built app and its API at http://localhost:8799.
// Only this Mac can reach it.

import fs from 'node:fs/promises'
import http from 'node:http'
import path from 'node:path'
import config from './src/config/config.mjs'
import { isInside } from './src/lib/paths.mjs'
import { handleRequest } from './src/router.mjs'

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' }

async function serveApp(req, res) {
  const { pathname } = new URL(req.url, 'http://localhost')
  const file = path.join(config.distDir, pathname === '/' ? 'index.html' : path.normalize(decodeURIComponent(pathname)))
  try {
    if (!isInside(config.distDir, file)) throw new Error('outside')
    const body = await fs.readFile(file)
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream' })
    res.end(body)
  } catch {
    res.writeHead(404)
    res.end('Not found')
  }
}

const server = http.createServer((req, res) => {
  const answer = req.url.startsWith('/api/') ? handleRequest : serveApp
  answer(req, res).catch(() => res.destroy())
})

server.on('error', (error) => {
  console.error(error.code === 'EADDRINUSE' ? `Ableton Archive is already running: http://localhost:${config.port}` : error)
  process.exit(1)
})

server.listen(config.port, '127.0.0.1', () => {
  console.log(`Ableton Archive: http://localhost:${config.port}`)
  console.log(`Drive folder: ${config.driveFolder}`)
})
