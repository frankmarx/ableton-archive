import fs from 'node:fs/promises'
import path from 'node:path'
import { inBatches } from '../lib/inBatches.mjs'
import { createFinder } from '../load/findSample.mjs'
import { groupProjects, makeId } from './groupProjects.mjs'
import { readSet } from './readSet.mjs'
import { scanFolder } from './scanFolder.mjs'

// Lists every project under a folder, for the drive and the Mac alike. Sets
// that haven't changed since `before` aren't opened again. Reads only.
//   skip          a full path to leave out
//   checkOutside  look for samples outside the folder too, by their full path
export async function readFolder(root, { before = [], skip = '', checkOutside = false, progress = () => {} } = {}) {
  const found = await scanFolder(root, (count) => progress({ message: `Found ${count.toLocaleString('en-US')} files` }), skip)
  const known = new Map(before.flatMap((project) => project.sets).map((set) => [set.path, set]))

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
        Object.assign(set, await readSet(await fs.readFile(path.join(root, set.path))))
      } catch (error) {
        Object.assign(set, { unreadable: error.message, tracks: [], plugins: [], samples: [], tempo: 0, live: '' })
      }
    }
    done += 1
    progress({ message: `Reading ${set.name}`, done, total: sets.length })
  })

  progress({ message: 'Checking samples', done: 0, total: 0 })
  const audio = found.audio.map(({ path: file, size }) => [file, size])
  const finder = createFinder({ audio }, root)
  for (const project of projects) {
    for (const set of project.sets) {
      const played = set.samples.filter((sample) => sample.heard && !sample.ableton)
      const files = new Map()
      set.missing = 0
      for (const sample of played) {
        const match = finder.quick(project.folder, sample) ?? (checkOutside ? await finder.outside(sample) : null)
        if (match) files.set(match.path ?? match.source, match.size)
        else set.missing += 1
      }
      set.playedSize = [...files.values()].reduce((sum, size) => sum + size, set.size)
    }
  }
  return { unreadable: found.unreadable, projects, audio }
}
