// The clean folder: one folder on the drive that only holds projects this
// app has sent there. It's the only place on the drive the app creates files.

import fs from 'node:fs/promises'
import path from 'node:path'
import config, { saveSettings } from '../config/config.mjs'
import { isProject } from '../load/destination.mjs'
import { httpError } from '../lib/httpError.mjs'
import { isInside, isJunk } from '../lib/paths.mjs'

const MARKER = 'About this folder.txt'
const ABOUT = `Ableton Archive keeps cleaned projects here. Everything in this folder was sent from the app.

When a project is updated, the version it replaces moves to a folder for older versions in here. They're all kept unless keepOlderVersions in the app's settings.json says how many.

Leave this file here. It's how the app knows the folder is its own.
`

export const olderVersions = () => (config.cleanFolder ? path.join(config.cleanFolder, config.olderVersionsFolder) : '')

const isFolder = (folder) => fs.stat(folder).then((stat) => stat.isDirectory(), () => false)

// Checks that a folder may be the clean one, without changing anything.
// Returns { made, marked }: whether it exists, and whether it's been set up.
// It's checked before every use, since settings.json can be edited by hand.
async function checkFolder(folder) {
  const drive = path.resolve(config.driveFolder)
  const mac = path.resolve(config.macFolder)
  if (isInside(folder, drive)) throw httpError(400, 'Pick a new folder, not the one your old projects are in.')
  if (isInside(folder, mac) || isInside(mac, folder)) throw httpError(400, 'Pick a folder on the drive, not on your Mac.')

  const parent = path.dirname(folder)
  if (!(await isFolder(parent))) throw httpError(400, `Can't find ${parent}. Check that the drive is plugged in and the path is right.`)
  const driveStat = await fs.stat(drive).catch(() => null)
  if (!driveStat) throw httpError(409, 'Plug the drive in first.')
  if ((await fs.stat(parent)).dev !== driveStat.dev) throw httpError(400, `${folder} isn't on the same drive as ${drive}.`)
  for (let at = parent; at !== path.dirname(at); at = path.dirname(at)) {
    const entries = await fs.readdir(at, { withFileTypes: true }).catch(() => [])
    if (isInside(drive, at) && at !== drive && isProject(entries)) throw httpError(400, `${path.basename(at)} is a project. Pick a folder outside it.`)
  }

  const inside = await fs.readdir(folder).catch((error) => {
    if (error.code === 'ENOENT') return null
    if (error.code === 'ENOTDIR') throw httpError(400, `${path.basename(folder)} is a file, not a folder.`)
    throw blocked(error)
  })
  const marked = Boolean(inside?.includes(MARKER))
  if (!marked && inside?.some((name) => !isJunk(name))) {
    throw httpError(400, `${path.basename(folder)} already has other things in it. Pick a new or empty folder.`)
  }
  return { made: Boolean(inside), marked }
}

const blocked = (error) =>
  ['EROFS', 'EPERM', 'EACCES'].includes(error.code)
    ? httpError(403, "Your Mac isn't allowed to use that folder on the drive, so nothing was changed.")
    : error

// Checks a folder, and makes it if it's new.
async function setUp(folder) {
  const { made, marked } = await checkFolder(folder)
  try {
    if (!made) await fs.mkdir(folder)
    if (!marked) await fs.writeFile(path.join(folder, MARKER), ABOUT, { flag: 'wx' })
  } catch (error) {
    throw blocked(error)
  }
}

// For the app to show: { ready, problem }. A new folder that isn't there yet
// is fine; the first send makes it.
export async function cleanFolderState() {
  if (!config.cleanFolder) return { ready: false, problem: '' }
  try {
    await checkFolder(config.cleanFolder)
    return { ready: true, problem: '' }
  } catch (error) {
    return { ready: false, problem: error.message }
  }
}

export async function requireCleanFolder() {
  if (!config.cleanFolder) throw httpError(409, 'Pick a clean folder on the drive first.')
  await setUp(config.cleanFolder)
}

// Sets up a folder typed in the app, and remembers it.
export async function setCleanFolder(typed) {
  const text = String(typed ?? '').trim()
  if (!path.isAbsolute(text)) throw httpError(400, 'Type the full path, starting with /Volumes/.')
  const folder = path.resolve(text)
  await setUp(folder)
  saveSettings({ cleanFolder: folder })
}
