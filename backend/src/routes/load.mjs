import { execFile } from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import config from '../config/config.mjs'
import { previewAudio } from '../audio/previewAudio.mjs'
import { httpError } from '../lib/httpError.mjs'
import { currentJob, startJob } from '../lib/job.mjs'
import { cleanName, listFolders, resolveFolder } from '../load/destination.mjs'
import { loadProject } from '../load/loadProject.mjs'
import { inMacFolder, planLoad } from '../load/planLoad.mjs'
import { markInstalled } from '../plugins/installedPlugins.mjs'

const choice = (body) => ({ projectId: String(body.projectId ?? ''), setId: body.setId ? String(body.setId) : '' })

// POST /api/check { projectId, setId }: what a load would do.
export async function checkLoad({ body }) {
  const plan = await planLoad(choice(body))
  return {
    folderName: plan.folderName,
    size: plan.size,
    free: plan.free,
    fits: plan.free - plan.size >= config.keepFreeBytes,
    samples: plan.linked,
    added: plan.added,
    missing: plan.missing,
    review: plan.review,
    takesLeftOut: plan.takesLeftOut,
    leftOut: plan.leftOut,
    plugins: await markInstalled(plan.plugins),
  }
}

// GET /api/folders: where a load can go.
export async function getFolders() {
  return { root: config.macFolder, folders: await listFolders() }
}

// POST /api/load { projectId, setId, into, name }: into = a folder inside
// the main one, name = a new name for the copy. Both can be empty.
export async function startLoad({ body }) {
  const into = String(body.into ?? '')
  await resolveFolder(into)
  const name = cleanName(String(body.name ?? ''))
  return { job: startJob('load', (progress) => loadProject({ ...choice(body), into, name }, progress)) }
}

// GET /api/job
export async function getJob() {
  return { job: currentJob() }
}

async function loadedFile(target) {
  const real = await fs.realpath(String(target ?? '')).catch(() => null)
  if (!real || !inMacFolder(real)) throw httpError(404, "That file isn't in your loaded projects.")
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
