// A full backup: every project on the Mac that isn't backed up, or is out of
// date, sent one after another with the same code as a single send. New copies
// all go in one folder. Copies already on the drive are updated where they are.

import path from 'node:path'
import config from '../config/config.mjs'
import { resolveFolder } from '../load/destination.mjs'
import { toDrive } from '../load/directions.mjs'
import { loadProject } from '../load/loadProject.mjs'
import { freeSpace, planLoad } from '../load/planLoad.mjs'
import { readMac } from '../sync/readMac.mjs'
import { whatToSend } from './backupState.mjs'
import { cleanFolderState, requireCleanFolder } from './cleanFolder.mjs'
import { updateChoice } from './compareCopy.mjs'
import { matchCopies } from './copies.mjs'

// What to send, and what needs the user to decide: a copy with a later save
// than the Mac's is never updated in bulk, since that puts the older one first.
async function listWork() {
  const mac = await readMac()
  const copies = await matchCopies(mac.projects)
  const work = []
  const newer = []
  for (const project of mac.projects) {
    for (const copy of whatToSend(project, copies.get(project.id))) {
      const name = copy?.set ? `${project.name}: ${copy.set}` : project.name
      if (copy?.newer) newer.push(name)
      else work.push({ project, copy, name })
    }
  }
  return { mac, work, newer }
}

// What a full backup would do. Nothing is copied.
export async function checkBackup() {
  await requireCleanFolder()
  const { mac, work, newer } = await listWork()
  // One reading of the Mac for all of them, instead of one each.
  const way = { ...toDrive(), list: async () => mac }
  const projects = []
  const failed = []
  for (const { project, copy, name } of work) {
    try {
      const plan = await planLoad(way, { projectId: project.id, setId: copy?.setId ?? '' })
      projects.push({
        name,
        updates: copy ? copy.folder : '',
        size: plan.size,
        missing: plan.missing.map((sample) => sample.name),
        review: plan.review.length,
        takesLeftOut: plan.takesLeftOut,
        leftOut: plan.leftOut,
      })
    } catch (error) {
      failed.push({ name, reason: error.message })
    }
  }
  const size = projects.reduce((sum, project) => sum + project.size, 0)
  const free = await freeSpace(config.cleanFolder)
  return {
    projects,
    failed,
    newer,
    size,
    free,
    fits: free - size >= config.keepFreeBytes,
    low: free - size < config.warnFreeBytes,
    // null = every older version is kept.
    keepOlder: config.keepOlderVersions === Infinity ? null : config.keepOlderVersions,
  }
}

// The one folder new copies go in, checked before anything starts. It ends in
// a slash, since a new folder exists from the second project on.
export async function backupFolder(typed) {
  await requireCleanFolder()
  const folder = await resolveFolder(typed, config.cleanFolder)
  toDrive().allow(path.join(folder, 'project'))
  return typed.trim() && !typed.trim().endsWith('/') ? `${typed.trim()}/` : typed
}

// Runs it. One project that fails doesn't stop the rest, but losing the drive
// does. stopping() is asked between projects.
export async function runBackup(into, progress, stopping) {
  progress({ message: 'Looking for what needs backing up' })
  const { work, newer } = await listWork()
  const sent = []
  const failed = []
  let left = 0
  for (const [i, { project, copy, name }] of work.entries()) {
    if (stopping()) {
      left = work.length - i
      break
    }
    const step = ({ message, done = 0, total = 0 }) =>
      progress({ message: `${i + 1} of ${work.length}, ${name}: ${message}`, done: i + (total ? done / total : 0), total: work.length })
    try {
      const choice = copy ? await updateChoice(project.id, copy.folder) : { projectId: project.id, setId: '', into }
      const { folder, size, missing, review, older, olderRemoved } = await loadProject(toDrive(), choice, step)
      sent.push({ name, folder, size, missing: missing.map((sample) => sample.name), review: review.length, older: Boolean(older), olderRemoved })
    } catch (error) {
      if (!error.status) console.error(error)
      failed.push({ name, reason: error.message })
      if (!(await cleanFolderState()).ready) {
        left = work.length - i - 1
        break
      }
    }
  }
  return { sent, failed, newer, left }
}
