// Where everything is. Yours to change in settings.json, which starts out the
// same as settings.example.json. The app writes to it too, when a folder is
// picked there.

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { httpError } from '../lib/httpError.mjs'
import { DEFAULTS, resolveSettings, shorten } from './settings.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')
const home = os.homedir()

// Tests, or trying the app by hand: settings and anything in `fixed`, from
// another file. The real settings.json is then left alone.
const overrides = process.env.ARCHIVE_CONFIG ? JSON.parse(fs.readFileSync(process.env.ARCHIVE_CONFIG, 'utf8')) : null
const isSetting = ([key]) => key in DEFAULTS
const given = Object.entries(overrides ?? {})

const fixed = {
  // The launcher expects this port too.
  port: 8799,
  // The saved project lists.
  dataDir: path.join(root, 'data'),
  distDir: path.join(root, 'dist'),
  // Tests only: [{ mac, local }] when paths inside sets aren't this machine's.
  pathMap: [],
  ...Object.fromEntries(given.filter((entry) => !isSetting(entry))),
}

export const settingsFile = path.join(overrides ? fixed.dataDir : root, 'settings.json')

function readFile(file) {
  let text
  try {
    text = fs.readFileSync(file, 'utf8')
  } catch (error) {
    if (error.code === 'ENOENT') return null
    throw error
  }
  // TextEdit can turn typed quotes into curly ones. Those are only straightened
  // when the file doesn't read as it is, since a folder's name can have them.
  for (const attempt of [text, text.replace(/[“”„]/g, '"')]) {
    try {
      const raw = JSON.parse(attempt)
      if (raw && typeof raw === 'object' && !Array.isArray(raw)) return raw
    } catch {
      // Said below.
    }
  }
  throw new Error(`${file} can't be read. Look for a missing comma or quote, or copy settings.example.json over it to start again.`)
}

function writeFile(raw) {
  fs.mkdirSync(path.dirname(settingsFile), { recursive: true })
  fs.writeFileSync(`${settingsFile}.new`, `${JSON.stringify(raw, null, 2)}\n`)
  fs.renameSync(`${settingsFile}.new`, settingsFile)
}

// Folders used to be picked in the app only, and kept in data/. They move to
// settings.json while it's still untouched. null = nothing to move.
const oldFile = path.join(fixed.dataDir, 'settings.json')

function moveOldSettings(current) {
  const untouched = !current || JSON.stringify({ ...DEFAULTS, ...current }) === JSON.stringify(DEFAULTS)
  const before = untouched && readFile(oldFile)
  if (!before) return null
  const driveName = before.driveFolder?.match(/^\/Volumes\/([^/]+)/)?.[1] ?? DEFAULTS.driveName
  const raw = { ...DEFAULTS, driveName }
  for (const key of ['driveFolder', 'cleanFolder']) if (before[key]) raw[key] = shorten(key, before[key], driveName, home)
  return raw
}

function start() {
  let raw = readFile(settingsFile)
  if (overrides) raw = { ...Object.fromEntries(given.filter(isSetting)), ...raw }
  else {
    const moved = moveOldSettings(raw)
    if (moved || !raw) {
      raw = moved ?? DEFAULTS
      writeFile(raw)
    }
    if (moved) fs.rmSync(oldFile)
  }
  return { ...resolveSettings(raw, home), ...fixed }
}

let config
try {
  config = start()
} catch (error) {
  // A guess could point the app at the wrong folder, so it doesn't start.
  console.error(`\n${error.message}\n`)
  process.exit(1)
}

// Changes folders ({ driveFolder, cleanFolder, macFolder }, full paths) and
// remembers them. Everything else in the file stays as it was typed.
export function saveSettings(changes) {
  try {
    const raw = readFile(settingsFile) ?? {}
    const driveName = raw.driveName ?? DEFAULTS.driveName
    for (const [key, folder] of Object.entries(changes)) raw[key] = shorten(key, folder, driveName, home)
    resolveSettings(raw, home)
    writeFile(raw)
  } catch (error) {
    throw httpError(400, `That wasn't saved. ${error.message}`)
  }
  Object.assign(config, changes)
}

export default config
