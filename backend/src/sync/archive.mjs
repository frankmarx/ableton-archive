// The saved list of everything on the drive (data/archive.json), kept in
// memory while the app runs so it can be browsed with the drive unplugged.

import fs from 'node:fs/promises'
import path from 'node:path'
import config from '../config/config.mjs'

const file = () => path.join(config.dataDir, 'archive.json')
const VERSION = 1

let archive

export async function getArchive() {
  if (archive === undefined) {
    try {
      const saved = JSON.parse(await fs.readFile(file(), 'utf8'))
      archive = saved.version === VERSION ? saved : null
    } catch {
      archive = null
    }
  }
  return archive
}

export async function saveArchive(next) {
  archive = { version: VERSION, ...next }
  await fs.mkdir(config.dataDir, { recursive: true })
  await fs.writeFile(`${file()}.new`, JSON.stringify(archive))
  await fs.rename(`${file()}.new`, file())
  return archive
}

export function findSets(archive, projectId, setId) {
  const project = archive?.projects.find((entry) => entry.id === projectId)
  if (!project) return {}
  const sets = setId ? project.sets.filter((set) => set.id === setId) : project.sets
  return { project, sets }
}
