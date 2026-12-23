import fs from 'node:fs/promises'
import path from 'node:path'
import config, { saveSettings } from '../config/config.mjs'
import { isArchived } from '../lib/archivedName.mjs'
import { httpError } from '../lib/httpError.mjs'
import { currentJob, startJob } from '../lib/job.mjs'
import { freeSpace } from '../load/planLoad.mjs'
import { markInstalled } from '../plugins/installedPlugins.mjs'
import { findSets, getArchive } from '../sync/archive.mjs'
import { setArchived } from '../sync/setArchived.mjs'
import { readMac } from '../sync/readMac.mjs'
import { driveConnected, syncDrive } from '../sync/syncDrive.mjs'
import { setCleanFolder } from '../send/cleanFolder.mjs'
import { setMacFolder } from '../load/macFolder.mjs'
import { forList } from './shared.mjs'

// GET /api/archive: the project list and the drive's state.
export async function listArchive() {
  const archive = await getArchive()
  const current = archive?.driveFolder === config.driveFolder ? archive : null
  return {
    driveFolder: config.driveFolder,
    macFolder: config.macFolder,
    connected: await driveConnected(),
    free: await freeSpace(config.macFolder),
    syncedAt: current?.syncedAt ?? null,
    unreadable: current?.unreadable.length ?? 0,
    projects: (current?.projects ?? []).map((project) => ({ ...forList(project), archived: isArchived(project.folder) })),
    job: currentJob(),
  }
}

// GET /api/plugins?project=&set=&on= (on=mac for a project on the Mac)
export async function setPlugins({ query }) {
  const list = query.get('on') === 'mac' ? await readMac() : await getArchive()
  const { sets } = findSets(list, query.get('project'), query.get('set'))
  if (!sets?.length) throw httpError(404, "That set isn't in the list anymore. Sync the drive or reload the page.")
  return { plugins: await markInstalled(sets[0].plugins) }
}

// POST /api/sync
export async function startSync() {
  return { job: startJob('sync', syncDrive) }
}

// POST /api/archived { projectId, archived }: hide a project, or put it back.
export async function changeArchived({ body }) {
  await setArchived(String(body.projectId ?? ''), body.archived === true)
  return { ok: true }
}

// PUT /api/settings { driveFolder }, { cleanFolder } or { macFolder }
export async function changeSettings({ body }) {
  if (currentJob()?.status === 'running') throw httpError(409, 'Wait for the current sync or copy to finish first.')
  if (body.cleanFolder !== undefined) {
    await setCleanFolder(body.cleanFolder)
    return { cleanFolder: config.cleanFolder }
  }
  if (body.macFolder !== undefined) {
    await setMacFolder(body.macFolder)
    return { macFolder: config.macFolder }
  }
  const folder = path.resolve(String(body.driveFolder ?? '').trim())
  const stat = await fs.stat(folder).catch(() => null)
  if (!stat?.isDirectory()) throw httpError(400, `Can't find ${folder}. Check that the drive is plugged in and the path is right.`)
  saveSettings({ driveFolder: folder })
  return { driveFolder: folder }
}
