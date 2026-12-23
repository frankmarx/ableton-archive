// What's different between a project on the Mac and its cleaned copy on the
// drive. It compares the drive with what an update would send, so samples
// from outside the project count, and old takes don't.

import fs from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import config from '../config/config.mjs'
import { contentHash } from '../lib/fingerprint.mjs'
import { httpError } from '../lib/httpError.mjs'
import { isNote } from '../lib/notes.mjs'
import { isJunk, nameKey } from '../lib/paths.mjs'
import { toDrive } from '../load/directions.mjs'
import { planLoad } from '../load/planLoad.mjs'
import { relinkSet } from '../load/relinkSet.mjs'
import { findSets } from '../sync/archive.mjs'
import { readMac } from '../sync/readMac.mjs'
import { readSet } from '../sync/readSet.mjs'
import { openSet, sampleRefs } from '../sync/setXml.mjs'
import { requireCleanFolder } from './cleanFolder.mjs'
import { matchCopies, sameDate } from './copies.mjs'

// What loadProject needs to update a copy. Only a copy that belongs to the
// project can be updated.
export async function updateChoice(projectId, folder) {
  await requireCleanFolder()
  const { projects } = await readMac()
  const { project } = findSets({ projects }, projectId)
  const copy = project && (await matchCopies(projects)).get(project.id).find((entry) => entry.folder === folder)
  if (!copy) throw httpError(404, "That copy isn't on the drive anymore. Reload the page.")
  return { projectId, setId: copy.setId, name: copy.newName, replace: path.join(config.cleanFolder, copy.folder) }
}

export async function compareCopy(projectId, folder) {
  const { replace, ...choice } = await updateChoice(projectId, folder)
  const plan = await planLoad(toDrive(), { ...choice, folder: path.dirname(replace) })
  const there = await filesIn(replace)
  const take = (to) => {
    const file = there.get(nameKey(to))
    there.delete(nameKey(to))
    return file
  }

  const sets = { added: [], changed: [], removed: [] }
  for (const { name, to, source, set } of plan.sets) {
    const copy = take(to)
    if (!copy) sets.added.push(name)
    else if (!sameDate(copy.modified, set.modified)) {
      const change = await compareSet(source, set, copy)
      if (change) sets.changed.push({ name, ...change })
    }
  }

  const files = { added: [], changed: [], removed: [] }
  for (const { source, to } of [...plan.samples, ...plan.extras]) {
    const copy = take(to)
    if (!copy) files.added.push(to)
    else if (!(await sameFile(source, copy))) files.changed.push(to)
  }
  for (const { relative } of there.values()) {
    if (relative.toLowerCase().endsWith('.als')) sets.removed.push(relative.replace(/\.als$/i, ''))
    else files.removed.push(relative)
  }

  const same = [sets, files].every((group) => Object.values(group).every((list) => list.length === 0))
  return { same, sets, files }
}

// Everything in a copy that the app would have put there, by nameKey.
async function filesIn(root) {
  const found = new Map()
  async function look(folder) {
    for (const entry of await fs.readdir(path.join(root, folder), { withFileTypes: true })) {
      const relative = path.posix.join(folder, entry.name)
      if (isJunk(entry.name) || isNote(entry.name) || entry.name === 'Backup' || entry.name === 'Ableton Project Info') continue
      if (entry.isDirectory()) await look(relative)
      else if (entry.isFile() && !entry.name.toLowerCase().endsWith('.asd') && !entry.name.startsWith('Icon')) {
        const file = path.join(root, relative)
        const { size, mtimeMs } = await fs.stat(file)
        found.set(nameKey(relative), { relative, file, size, modified: mtimeMs })
      }
    }
  }
  await look('')
  return found
}

async function sameFile(source, copy) {
  const { size, mtimeMs } = await fs.stat(source)
  if (size !== copy.size) return false
  return sameDate(mtimeMs, copy.modified) || (await contentHash(source)) === (await contentHash(copy.file))
}

// A set's contents without what a send changes: take lanes, and where each
// sample is. Two copies of the same song come out the same.
function contentKey(xml) {
  const bare = relinkSet(xml, { linkFor: () => '' })
  const hash = createHash('sha1')
  let at = 0
  for (const ref of sampleRefs(bare)) {
    hash.update(bare.slice(at, ref.start)).update(sampleId(ref))
    at = ref.end
  }
  return hash.update(bare.slice(at)).digest('hex')
}

const sampleId = (sample) => (sample.crc ? `${sample.size}|${sample.crc}` : nameKey(sample.name))

// null = the same song, saved at another time.
async function compareSet(source, set, copy) {
  const bytes = await fs.readFile(copy.file)
  const key = contentKey(await openSet(await fs.readFile(source)))
  if (contentKey(await openSet(bytes)) === key) return null
  const old = await readSet(bytes)
  const heard = (samples) => samples.filter((sample) => sample.heard)
  const plugin = (entry) => `${entry.name} (${entry.format})`
  return {
    savedOnMac: set.modified,
    savedOnDrive: Math.round(copy.modified),
    tempo: set.tempo === old.tempo ? null : { from: old.tempo, to: set.tempo },
    tracks: difference(old.tracks, set.tracks),
    plugins: difference(old.plugins.map(plugin), set.plugins.map(plugin)),
    samples: difference(heard(old.samples), heard(set.samples), sampleId, (sample) => sample.name),
  }
}

// What was added and removed going from one list to another. Counts repeats,
// since two tracks can share a name.
function difference(from, to, id = (item) => item, label = (item) => item) {
  const left = new Map()
  for (const item of from) left.set(id(item), [...(left.get(id(item)) ?? []), item])
  const added = to.filter((item) => !left.get(id(item))?.pop())
  return { added: added.map(label), removed: [...left.values()].flat().map(label) }
}
