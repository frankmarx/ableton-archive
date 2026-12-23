import fs from 'node:fs/promises'
import path from 'node:path'
import config from '../config/config.mjs'
import { readSentNote } from '../lib/notes.mjs'
import { nameKey } from '../lib/paths.mjs'
import { olderVersions } from './cleanFolder.mjs'

const today = () => new Date().toLocaleDateString('en-CA')
const NAME = /^(.+), until (\d{4}-\d\d-\d\d)(?: \((\d+)\))?$/

// An older version's folder name, taken apart, or null for any other folder.
export function readOlderName(name) {
  const match = name.match(NAME)
  return match && { base: match[1], date: match[2], n: Number(match[3] ?? 1) }
}

// Moves a copy on the drive to the older versions folder, then puts the new
// one in its place. If that fails, the old one goes back. Returns where it was
// kept.
export async function keepOlder(target, putNew) {
  const folder = olderVersions()
  await fs.mkdir(folder, { recursive: true })
  const base = path.basename(target)
  const date = today()
  // One past the highest number, so a higher number is always newer, even
  // after some were deleted.
  const numbers = (await fs.readdir(folder))
    .map(readOlderName)
    .filter((entry) => entry && nameKey(entry.base) === nameKey(base) && entry.date === date)
    .map((entry) => entry.n)
  const n = Math.max(0, ...numbers) + 1
  const kept = path.join(folder, `${base}, until ${date}${n > 1 ? ` (${n})` : ''}`)

  await fs.rename(target, kept)
  try {
    await putNew()
  } catch (error) {
    await fs.rename(kept, target)
    throw error
  }
  return kept
}

// Deletes the oldest versions past keepOlderVersions. The only thing the app
// ever deletes on the drive, and only once that setting is a number. A folder
// has to have an older version's name and a note saying it's the same project
// as the one just kept. Returns how many were deleted.
export async function removeOldest(kept) {
  if (config.keepOlderVersions === Infinity) return 0
  const folder = olderVersions()
  const { base } = readOlderName(path.basename(kept))
  const note = await readSentNote(kept)
  if (!note.from) return 0

  const versions = []
  for (const entry of await fs.readdir(folder, { withFileTypes: true })) {
    const name = entry.isDirectory() && readOlderName(entry.name)
    if (!name || nameKey(name.base) !== nameKey(base)) continue
    const other = await readSentNote(path.join(folder, entry.name))
    if (other.from === note.from && other.onlySet === note.onlySet) versions.push({ ...name, folder: path.join(folder, entry.name) })
  }
  versions.sort((a, b) => b.date.localeCompare(a.date) || b.n - a.n)
  const extra = versions.slice(config.keepOlderVersions)
  for (const version of extra) await fs.rm(version.folder, { recursive: true })
  return extra.length
}
