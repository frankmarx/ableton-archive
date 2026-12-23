import path from 'node:path'
import config from '../config/config.mjs'
import { readOrigin } from '../lib/notes.mjs'
import { currentJob, startJob } from '../lib/job.mjs'
import { cleanName, resolveFolder } from '../load/destination.mjs'
import { toDrive } from '../load/directions.mjs'
import { loadProject } from '../load/loadProject.mjs'
import { compareCopy, updateChoice } from '../send/compareCopy.mjs'
import { cleanFolderState, requireCleanFolder } from '../send/cleanFolder.mjs'
import { matchCopies } from '../send/copies.mjs'
import { findOrigin } from '../sync/origin.mjs'
import { readMac } from '../sync/readMac.mjs'
import { driveConnected } from '../sync/syncDrive.mjs'
import { choice, describePlan, forList } from './shared.mjs'

// GET /api/mac: the projects on this Mac, where each was cloned from, and
// its copies in the clean folder.
export async function listMac() {
  const { projects, unreadable } = await readMac()
  const { ready: connected, problem } = await cleanFolderState()
  const copies = await matchCopies(projects)
  return {
    macFolder: config.macFolder,
    cleanFolder: config.cleanFolder,
    connected,
    cleanProblem: problem,
    drivePluggedIn: connected || (await driveConnected()),
    unreadable: unreadable.length,
    projects: await Promise.all(
      projects.map(async (project) => ({
        ...forList(project),
        // Only the drive has an archived list.
        archived: false,
        origin: await findOrigin(await readOrigin(path.join(config.macFolder, project.folder))),
        // null = the drive isn't there to look.
        copies: connected ? copies.get(project.id) : null,
      })),
    ),
    job: currentJob(),
  }
}

// A copy's folder in place of a set means "update that copy".
const sendChoice = (body) => (body.copy ? updateChoice(String(body.projectId ?? ''), String(body.copy)) : choice(body))

// POST /api/send/check { projectId, setId } or { projectId, copy }
export async function checkSend({ body }) {
  return describePlan(toDrive(), await sendChoice(body))
}

// POST /api/send { projectId, setId, into, name } or { projectId, copy }
export async function startSend({ body }) {
  await requireCleanFolder()
  const into = String(body.into ?? '')
  const name = cleanName(String(body.name ?? ''))
  if (!body.copy) await resolveFolder(into, config.cleanFolder)
  const wanted = { into, name, ...(await sendChoice(body)) }
  return { job: startJob('send', (progress) => loadProject(toDrive(), wanted, progress)) }
}

// POST /api/compare { projectId, copy }: what an update would change.
export async function compare({ body }) {
  return compareCopy(String(body.projectId ?? ''), String(body.copy ?? ''))
}
