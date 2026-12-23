// Every setting in one place. The drive folder can be changed in the app
// (saved to data/settings.json); the rest is edited here.

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')

const defaults = {
  port: 8799,
  // What "Sync drive" reads. Set yours in the app. Never written to, except
  // to rename a project's folder when it's archived.
  driveFolder: '/Volumes/My Drive/Music',
  // Where loaded projects go.
  macFolder: path.join(os.homedir(), 'Music/Ableton/Ableton Projects'),
  // The saved drive list and settings.
  dataDir: path.join(root, 'data'),
  distDir: path.join(root, 'dist'),
  // A load is refused if it would leave less free space than this.
  keepFreeBytes: 5e9,
  // Tests only: [{ mac, local }] when paths inside sets aren't this machine's.
  pathMap: [],
}

const overrides = process.env.ARCHIVE_CONFIG ? JSON.parse(fs.readFileSync(process.env.ARCHIVE_CONFIG, 'utf8')) : {}
const config = { ...defaults, ...overrides }

const settingsFile = path.join(config.dataDir, 'settings.json')
try {
  Object.assign(config, JSON.parse(fs.readFileSync(settingsFile, 'utf8')))
} catch {
  // No saved settings yet.
}

// Points the app at another drive folder and remembers it.
export function saveDriveFolder(folder) {
  fs.mkdirSync(config.dataDir, { recursive: true })
  fs.writeFileSync(settingsFile, JSON.stringify({ driveFolder: folder }, null, 2))
  config.driveFolder = folder
}

export default config
