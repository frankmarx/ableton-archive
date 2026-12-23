// The two ways a project travels. Both find, copy, relink and check samples
// with the same code; this is everything that differs.

import path from 'node:path'
import config from '../config/config.mjs'
import { httpError } from '../lib/httpError.mjs'
import { LOADED, SENT } from '../lib/notes.mjs'
import { isInside } from '../lib/paths.mjs'
import { olderVersions, requireCleanFolder } from '../send/cleanFolder.mjs'
import { getArchive } from '../sync/archive.mjs'
import { readMac } from '../sync/readMac.mjs'
import { driveConnected } from '../sync/syncDrive.mjs'

//   from, to   the folder projects come from, and the one they go in
//   list()     what's in `from`
//   ready()    throws if it can't start
//   allow()    throws if a finished copy may not go there
export const toMacBook = () => ({
  id: 'load',
  from: config.driveFolder,
  to: config.macFolder,
  list: getArchive,
  async ready() {
    if (!(await driveConnected())) throw httpError(409, 'Plug the drive in to load a project.')
  },
  allow(target) {
    // Loading never writes to the drive, whatever the settings say.
    if (isInside(path.resolve(config.driveFolder), target)) throw httpError(400, "Projects can't be loaded onto the drive itself.")
  },
  building: '.loading-',
  note: LOADED,
  gone: "That project isn't in the list anymore. Sync the drive again.",
  full: "There isn't enough room on your Mac. Free up some space, or load one set instead of the whole project.",
  retry: 'Check that the drive is still plugged in, sync it, then try again.',
})

export const toDrive = () => ({
  id: 'send',
  from: config.macFolder,
  to: config.cleanFolder,
  list: readMac,
  ready: requireCleanFolder,
  allow(target) {
    // Sending only ever writes inside the clean folder.
    const clean = path.resolve(config.cleanFolder)
    if (target === clean || !isInside(clean, target)) throw httpError(400, 'Projects can only be sent to the clean folder.')
    if (isInside(olderVersions(), target)) throw httpError(400, `${config.olderVersionsFolder} is where updates keep what they replace. Pick another folder.`)
  },
  building: '.sending-',
  note: SENT,
  gone: "That project isn't on your Mac anymore. Reload the page.",
  full: "There isn't enough room on the drive. Free up some space, or send one set instead of the whole project.",
  retry: 'Check that the drive is still plugged in, then try again.',
})
