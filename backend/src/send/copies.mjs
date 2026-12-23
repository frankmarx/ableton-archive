// Which cleaned projects on the drive belong to which projects on the Mac.
// Only the clean folder is looked at, never the rest of the drive.

import fs from 'node:fs/promises'
import path from 'node:path'
import config from '../config/config.mjs'
import { isArchived, unmarked } from '../lib/archivedName.mjs'
import { readSentNote } from '../lib/notes.mjs'
import { inBatches } from '../lib/inBatches.mjs'
import { isInside, isJunk, nameKey } from '../lib/paths.mjs'
import { listFolders } from '../load/destination.mjs'
import { cleanFolderState } from './cleanFolder.mjs'
import { readOlderName } from './keepOlder.mjs'

// Live rounds nothing, but some drives only keep dates to 2 seconds.
export const sameDate = (a, b) => Math.abs(a - b) <= 2000

const NO_SETS = new Set(['Samples', 'Backup', 'Ableton Project Info'])

// A copy's sets as [path in the copy, modified] pairs, without going through
// its samples.
async function setsIn(folder, relative = '') {
  const found = []
  for (const entry of await fs.readdir(path.join(folder, relative), { withFileTypes: true })) {
    const at = path.posix.join(relative, entry.name)
    if (isJunk(entry.name)) continue
    if (entry.isDirectory() && !NO_SETS.has(entry.name)) found.push(...(await setsIn(folder, at)))
    if (entry.isFile() && entry.name.toLowerCase().endsWith('.als')) found.push([at, (await fs.stat(path.join(folder, at))).mtimeMs])
  }
  return found
}

async function listCopies() {
  if (!(await cleanFolderState()).ready) return []
  const folders = await listFolders(config.cleanFolder)
  // Older versions aren't backups. They're told apart by name too, in case the
  // folder they're in was called something else before.
  const projects = folders.filter(
    (entry) => entry.project && !isInside(config.olderVersionsFolder, entry.path) && !readOlderName(path.basename(entry.path)),
  )
  return inBatches(projects, 8, async ({ path: folder }) => {
    const full = path.join(config.cleanFolder, folder)
    return { folder, note: await readSentNote(full), sets: await setsIn(full) }
  })
}

const plainName = (folder) => nameKey(unmarked(path.basename(folder)))

// A copy is a project's if its note says it was sent from there. If that
// project has since been moved, the same folder name counts.
function belongs(copy, project, macFolders) {
  if (nameKey(copy.note.from) === nameKey(project.folder)) return true
  return !macFolders.has(nameKey(copy.note.from)) && plainName(copy.folder) === plainName(project.folder)
}

// Every project on the Mac with its copies:
//   { folder, archived, setId, set, newName, changed, newer, modified }
// setId is '' for the whole project. `changed` is a quick look at the dates
// of the sets; compareCopy.mjs has the details. `newer` means a set was saved
// later on the drive than on the Mac.
export async function matchCopies(projects) {
  const copies = await listCopies()
  const macFolders = new Set(projects.map((project) => nameKey(project.folder)))
  const matched = new Map()
  for (const project of projects) {
    const mine = []
    for (const copy of copies) {
      if (!belongs(copy, project, macFolders)) continue
      const inProject = (set) => path.posix.relative(project.folder, set.path)
      const only = copy.note.onlySet && project.sets.find((set) => nameKey(inProject(set)) === nameKey(copy.note.onlySet))
      // It was one set, and that set isn't in the project anymore.
      if (copy.note.onlySet && !only) continue
      const wanted = only ? [only] : project.sets
      const renamed = copy.note.newName && wanted.length === 1
      const dates = new Map(copy.sets.map(([file, modified]) => [nameKey(renamed ? 'renamed' : file), modified]))
      const there = (set) => dates.get(renamed ? 'renamed' : nameKey(inProject(set))) ?? 0
      const same = (set) => sameDate(there(set), set.modified)
      mine.push({
        folder: copy.folder,
        archived: isArchived(copy.folder),
        setId: only ? only.id : '',
        set: only ? only.name : '',
        newName: copy.note.newName,
        changed: copy.sets.length !== wanted.length || !wanted.every(same),
        newer: wanted.some((set) => !same(set) && there(set) > set.modified),
        modified: Math.max(0, ...dates.values()),
      })
    }
    matched.set(project.id, mine)
  }
  return matched
}
