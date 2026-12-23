import fs from 'node:fs/promises'
import path from 'node:path'
import { nameKey } from '../lib/paths.mjs'
import { olderVersions } from './cleanFolder.mjs'

const today = () => new Date().toLocaleDateString('en-CA')

// Moves a copy on the drive to "Older versions", then puts the new one in its
// place. If that fails, the old one goes back. Returns where it was kept.
export async function keepOlder(target, putNew) {
  const folder = olderVersions()
  await fs.mkdir(folder, { recursive: true })
  const taken = new Set((await fs.readdir(folder)).map(nameKey))
  const base = `${path.basename(target)}, until ${today()}`
  let name = base
  for (let n = 2; taken.has(nameKey(name)); n += 1) name = `${base} (${n})`
  const kept = path.join(folder, name)

  await fs.rename(target, kept)
  try {
    await putNew()
  } catch (error) {
    await fs.rename(kept, target)
    throw error
  }
  return kept
}
