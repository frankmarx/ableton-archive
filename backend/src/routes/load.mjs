import { execFile } from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import config from '../config/config.mjs'
import { previewAudio } from '../audio/previewAudio.mjs'
import { httpError } from '../lib/httpError.mjs'
import { currentJob, startJob, stopJob } from '../lib/job.mjs'
import { isInside } from '../lib/paths.mjs'
import { cleanName, listFolders, resolveFolder } from '../load/destination.mjs'
import { loadProject } from '../load/loadProject.mjs'
import { toMacBook } from '../load/directions.mjs'
import { inCopies } from '../load/planLoad.mjs'
import { cleanFolderState } from '../send/cleanFolder.mjs'
import { choice, describePlan } from './shared.mjs'

// POST /api/check { projectId, setId }: what a load would do.
export async function checkLoad({ body }) {
  return describePlan(toMacBook(), choice(body))
}

// GET /api/folders?for=: where a load can go, or with for=send, a send.
export async function getFolders({ query }) {
  if (query.get('for') !== 'send') return { root: config.macFolder, folders: await listFolders(config.macFolder) }
  const folders = (await cleanFolderState()).ready ? await listFolders(config.cleanFolder) : []
  return { root: config.cleanFolder, folders: folders.filter((entry) => !isInside(config.olderVersionsFolder, entry.path)) }
}

// POST /api/load { projectId, setId, into, name }: into = a folder inside
// the main one, name = a new name for the copy. Both can be empty.
export async function startLoad({ body }) {
  const into = String(body.into ?? '')
  await resolveFolder(into, config.macFolder)
  const name = cleanName(String(body.name ?? ''))
  return { job: startJob('load', (progress) => loadProject(toMacBook(), { ...choice(body), into, name }, progress)) }
}

// GET /api/job
export async function getJob() {
  return { job: currentJob() }
}

// POST /api/job/stop: a full backup stops after the project it's on.
export async function requestStop() {
  return { job: stopJob() }
}

async function loadedFile(target) {
  const real = await fs.realpath(String(target ?? '')).catch(() => null)
  if (!real || !inCopies(real)) throw httpError(404, "That file isn't in your projects.")
  return real
}

// POST /api/open { file, reveal }: open a set in Ableton or show it in Finder.
export async function openFile({ body }) {
  const file = await loadedFile(body.file)
  if (!body.reveal && path.extname(file).toLowerCase() !== '.als') throw httpError(400, 'Only Ableton sets can be opened from here.')
  await new Promise((resolve, reject) => {
    execFile('open', body.reveal ? ['-R', file] : [file], (error) =>
      error ? reject(httpError(500, `Your Mac couldn't open ${path.basename(file)}.`)) : resolve(),
    )
  })
  return { ok: true }
}

// GET /api/audio?file=: play a loaded sample, to compare lookalikes.
export async function playAudio({ query }) {
  const { type, body } = await previewAudio(await loadedFile(query.get('file')))
  if (!body) throw httpError(415, "This kind of audio can't be played here. Open it in Finder instead.")
  return { type, bytes: body }
}
