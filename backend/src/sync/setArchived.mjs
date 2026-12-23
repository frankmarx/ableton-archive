import fs from 'node:fs/promises'
import path from 'node:path'
import { isMarked, mark, unmarked } from '../lib/archivedName.mjs'
import { httpError } from '../lib/httpError.mjs'
import { currentJob } from '../lib/job.mjs'
import { isInside, onDrive } from '../lib/paths.mjs'
import { findSets, getArchive, saveArchive } from './archive.mjs'
import { makeId } from './groupProjects.mjs'
import { driveConnected } from './syncDrive.mjs'

// Archives a project or puts it back, by renaming its folder where it is.
// This is the only thing the app ever changes on the drive. No file inside
// the folder is touched.
export async function setArchived(projectId, archived) {
  const archive = await getArchive()
  const { project } = findSets(archive, projectId)
  if (!project) throw httpError(404, "That project isn't in the list anymore. Sync the drive again.")
  if (currentJob()?.status === 'running') throw httpError(409, 'Wait for the current sync or load to finish first.')
  if (!(await driveConnected())) throw httpError(409, 'Plug the drive in first.')
  const from = project.folder
  if (isMarked(from) === archived) return

  const to = archived ? mark(from) : path.posix.join(path.posix.dirname(from), unmarked(path.posix.basename(from)))
  if (await fs.lstat(onDrive(to)).catch(() => null)) {
    throw httpError(409, `There's already a folder called ${path.basename(to)} next to it, so nothing was changed.`)
  }
  try {
    await fs.rename(onDrive(from), onDrive(to))
  } catch (error) {
    if (error.code === 'ENOENT') throw httpError(404, "That folder isn't on the drive anymore. Sync the drive again.")
    if (['EROFS', 'EPERM', 'EACCES'].includes(error.code)) throw httpError(403, "Your Mac isn't allowed to change this drive, so nothing was renamed.")
    throw error
  }
  await saveArchive(renamed(archive, from, to))
}

// The saved list with one folder's new name, so it needn't sync again.
function renamed(archive, from, to) {
  const move = (target) => (isInside(from, target) ? to + target.slice(from.length) : target)
  return {
    ...archive,
    projects: archive.projects.map((project) =>
      isInside(from, project.folder)
        ? {
            ...project,
            folder: move(project.folder),
            id: makeId(move(project.folder)),
            sets: project.sets.map((set) => ({ ...set, path: move(set.path), id: makeId(move(set.path)) })),
          }
        : project,
    ),
    audio: archive.audio.map(([file, size]) => [move(file), size]),
  }
}
