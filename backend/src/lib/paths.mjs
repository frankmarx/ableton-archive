import path from 'node:path'
import config from '../config/config.mjs'

// Mac filenames can store é two ways; compare names in one form, ignoring case.
export const nameKey = (name) => name.normalize('NFC').toLowerCase()

export const isInside = (folder, target) => target === folder || target.startsWith(folder.endsWith('/') ? folder : `${folder}/`)

const swap = (target, from, to) => {
  const match = config.pathMap.find((entry) => isInside(entry[from], target))
  return match ? match[to] + target.slice(match[from].length) : target
}

// Paths inside a set <-> paths on this machine. The same, except in tests.
export const toLocal = (macPath) => swap(macPath, 'mac', 'local')
export const toMac = (localPath) => swap(localPath, 'local', 'mac')

export const onDrive = (relative) => path.join(config.driveFolder, relative)

const AUDIO = new Set(['.wav', '.aif', '.aiff', '.aifc', '.mp3', '.flac', '.ogg', '.m4a', '.mp4', '.w64', '.rx2'])
export const isAudio = (name) => AUDIO.has(path.extname(name).toLowerCase())

// macOS and exFAT leftovers, and copies this app didn't get to finish.
export const isJunk = (name) => name === '.DS_Store' || name.startsWith('._') || name.startsWith('.loading-') || name.startsWith('.sending-')
