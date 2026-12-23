import fs from 'node:fs/promises'
import config from '../config/config.mjs'
import { httpError } from '../lib/httpError.mjs'
import { inBatches } from '../lib/inBatches.mjs'
import { onDrive } from '../lib/paths.mjs'
import { createFinder } from '../load/findSample.mjs'
import { getArchive, saveArchive } from './archive.mjs'
import { groupProjects, makeId } from './groupProjects.mjs'
import { readSet } from './readSet.mjs'
import { scanFolder } from './scanFolder.mjs'

export const driveConnected = () =>
  fs.stat(config.driveFolder).then((stat) => stat.isDirectory(), () => false)

// Reads the drive and saves the list. Sets that haven't changed since the
// last sync aren't opened again. Never writes to the drive.
export async function syncDrive(progress) {
  if (!(await driveConnected())) {
    throw httpError(409, `Can't find ${config.driveFolder}. Plug the drive in, then sync again.`)
  }

  progress({ message: 'Looking through the drive' })
  const found = await scanFolder(config.driveFolder, (count) => progress({ message: `Found ${count.toLocaleString('en-US')} files` }))

  const before = await getArchive()
  const known = new Map()
  if (before?.driveFolder === config.driveFolder) {
    for (const project of before.projects) for (const set of project.sets) known.set(set.path, set)
  }

  const projects = groupProjects(found)
  const sets = projects.flatMap((project) => project.sets)
  let done = 0
  progress({ message: 'Reading sets', done, total: sets.length })
  await inBatches(sets, 3, async (set) => {
    const saved = known.get(set.path)
    set.id = makeId(set.path)
    set.name = set.path.split('/').pop().replace(/\.als$/i, '')
    if (saved && saved.size === set.size && saved.modified === set.modified && !saved.unreadable) {
      Object.assign(set, saved)
    } else {
      try {
        Object.assign(set, await readSet(await fs.readFile(onDrive(set.path))))
      } catch (error) {
        Object.assign(set, { unreadable: error.message, tracks: [], plugins: [], samples: [], tempo: 0, live: '' })
      }
    }
    done += 1
    progress({ message: `Reading ${set.name}`, done, total: sets.length })
  })

  progress({ message: 'Checking samples', done: 0, total: 0 })
  const audio = found.audio.map(({ path, size }) => [path, size])
  const finder = createFinder({ audio })
  for (const project of projects) {
    for (const set of project.sets) {
      const played = set.samples.filter((sample) => sample.heard && !sample.ableton)
      const files = new Map()
      set.missing = 0
      for (const sample of played) {
        const match = finder.quick(project.folder, sample)
        if (match) files.set(match.path, match.size)
        else set.missing += 1
      }
      set.playedSize = [...files.values()].reduce((sum, size) => sum + size, set.size)
    }
  }

  await saveArchive({
    driveFolder: config.driveFolder,
    syncedAt: new Date().toISOString(),
    unreadable: found.unreadable,
    projects,
    audio,
  })
  return { projects: projects.length, sets: sets.length }
}
