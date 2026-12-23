import config from './config/config.mjs'
import { changeArchived, changeSettings, listArchive, setPlugins, startSync } from './routes/archive.mjs'
import { checkFullBackup, checkSend, compare, listMac, startBackup, startSend } from './routes/mac.mjs'
import { checkLoad, getFolders, getJob, openFile, playAudio, requestStop, startLoad } from './routes/load.mjs'

const ROUTES = {
  'GET /api/archive': listArchive,
  'GET /api/mac': listMac,
  'GET /api/plugins': setPlugins,
  'GET /api/job': getJob,
  'GET /api/folders': getFolders,
  'GET /api/audio': playAudio,
  'POST /api/sync': startSync,
  'POST /api/archived': changeArchived,
  'PUT /api/settings': changeSettings,
  'POST /api/check': checkLoad,
  'POST /api/load': startLoad,
  'POST /api/send/check': checkSend,
  'POST /api/send': startSend,
  'POST /api/compare': compare,
  'POST /api/backup/check': checkFullBackup,
  'POST /api/backup': startBackup,
  'POST /api/job/stop': requestStop,
  'POST /api/open': openFile,
}

const LOCAL_HOST = /^(localhost|127\.0\.0\.1)(:\d+)?$/

async function readBody(req) {
  let text = ''
  for await (const chunk of req) {
    text += chunk
    if (text.length > 100_000) return null
  }
  try {
    return text ? JSON.parse(text) : {}
  } catch {
    return null
  }
}

// The API behind both `npm run dev` and `npm start`.
export async function handleRequest(req, res) {
  const send = (status, data) => {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
    res.end(JSON.stringify(data))
  }

  // Other websites open in the same browser must not reach this: only
  // localhost addresses, and changes only with the app's own header.
  if (!LOCAL_HOST.test(req.headers.host ?? '')) return send(403, { error: 'Open the app at localhost.' })
  if (req.method !== 'GET' && req.headers['x-ableton-archive'] !== '1') return send(403, { error: 'Use the app to do that.' })

  const url = new URL(req.url, `http://localhost:${config.port}`)
  const route = ROUTES[`${req.method} ${url.pathname}`]
  if (!route) return send(404, { error: 'Not found.' })
  try {
    const body = req.method === 'GET' ? {} : await readBody(req)
    if (!body || typeof body !== 'object') return send(400, { error: "That request couldn't be read." })
    const result = await route({ body, query: url.searchParams })
    if (result.bytes) {
      res.writeHead(200, { 'Content-Type': result.type, 'Content-Length': result.bytes.length })
      return res.end(result.bytes)
    }
    return send(200, result)
  } catch (error) {
    if (!error.status) console.error(error)
    return send(error.status ?? 500, { error: error.status ? error.message : `Something went wrong: ${error.message}` })
  }
}
