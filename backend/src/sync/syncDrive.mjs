import fs from 'node:fs/promises'
import config from '../config/config.mjs'
import { httpError } from '../lib/httpError.mjs'
import { getArchive, saveArchive } from './archive.mjs'
import { readFolder } from './readFolder.mjs'

export const driveConnected = () =>
  fs.stat(config.driveFolder).then((stat) => stat.isDirectory(), () => false)

// Reads the drive and saves the list. The clean folder is left out: it only
// belongs to the Mac's view. Never writes to the drive.
export async function syncDrive(progress) {
  if (!(await driveConnected())) {
    throw httpError(409, `Can't find ${config.driveFolder}. Plug the drive in, then sync again.`)
  }

  progress({ message: 'Looking through the drive' })
  const saved = await getArchive()
  const before = saved?.driveFolder === config.driveFolder ? saved.projects : []
  const { unreadable, projects, audio } = await readFolder(config.driveFolder, { before, skip: config.cleanFolder, progress })

  await saveArchive({
    driveFolder: config.driveFolder,
    syncedAt: new Date().toISOString(),
    unreadable,
    projects,
    audio,
  })
  return { projects: projects.length, sets: projects.reduce((sum, project) => sum + project.sets.length, 0) }
}
