// The projects on this Mac. Unlike the drive, they're read again each time
// they're asked for, since Live may have just saved one. Only changed sets
// are opened, so it's quick.

import fs from 'node:fs/promises'
import path from 'node:path'
import config from '../config/config.mjs'
import { readFolder } from './readFolder.mjs'

const VERSION = 1
const file = () => path.join(config.dataDir, 'mac.json')

let last
let reading = null

async function read() {
  last ??= await fs.readFile(file(), 'utf8').then(JSON.parse).catch(() => ({}))
  const usable = last.version === VERSION && last.macFolder === config.macFolder
  const exists = await fs.stat(config.macFolder).catch(() => null)
  const found = exists
    ? await readFolder(config.macFolder, { before: usable ? last.projects : [], checkOutside: true })
    : { unreadable: [], projects: [], audio: [] }
  const next = { version: VERSION, macFolder: config.macFolder, ...found }
  const text = JSON.stringify(next)
  if (text !== JSON.stringify(last)) {
    await fs.mkdir(config.dataDir, { recursive: true })
    await fs.writeFile(`${file()}.new`, text)
    await fs.rename(`${file()}.new`, file())
  }
  last = next
  return next
}

// Two requests at once share one read.
export function readMac() {
  reading ??= read().finally(() => {
    reading = null
  })
  return reading
}
