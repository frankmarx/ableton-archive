import assert from 'node:assert/strict'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { after, before, test } from 'node:test'
import { mac } from './fixtures.mjs'
import { handleRequest } from '../src/router.mjs'
import { aiffPreview } from '../src/audio/previewAudio.mjs'

const server = http.createServer(handleRequest)
let base
before(async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  base = { port: server.address().port, host: '127.0.0.1' }
})
after(() => server.close())

const call = (method, url, headers = {}) =>
  new Promise((resolve, reject) => {
    const req = http.request({ ...base, method, path: url, headers }, (res) => {
      res.resume()
      res.on('end', () => resolve(res.statusCode))
    })
    req.on('error', reject)
    req.end()
  })

test('other websites are turned away', async () => {
  assert.equal(await call('GET', '/api/job', { host: 'evil.example' }), 403)
  assert.equal(await call('POST', '/api/sync'), 403)
  assert.equal(await call('GET', '/api/job'), 200)
})

test('only loaded projects can be played', async () => {
  assert.equal(await call('GET', `/api/audio?file=${encodeURIComponent('/etc/hosts')}`), 404)
  assert.equal(await call('GET', `/api/audio?file=${encodeURIComponent(`${mac}/../config.json`)}`), 404)
})

test('turns a 24-bit AIFF into a WAV Chrome can play', async () => {
  const chunk = (id, body) => {
    const head = Buffer.alloc(8)
    head.write(id)
    head.writeUInt32BE(body.length, 4)
    return Buffer.concat([head, body])
  }
  const comm = Buffer.from([0, 1, 0, 0, 0, 2, 0, 24, 0x40, 0x0e, 0xbb, 0x80, 0, 0, 0, 0, 0, 0])
  const sound = Buffer.concat([Buffer.alloc(8), Buffer.from([1, 2, 3, 4, 5, 6])])
  const body = Buffer.concat([Buffer.from('AIFF'), chunk('COMM', comm), chunk('SSND', sound)])
  fs.mkdirSync(mac, { recursive: true })
  const file = path.join(mac, 'tone.aif')
  fs.writeFileSync(file, chunk('FORM', body))
  const wav = await aiffPreview(file)
  assert.equal(wav.readUInt32LE(24), 48000)
  assert.deepEqual([...wav.subarray(44)], [3, 2, 1, 6, 5, 4])
})
