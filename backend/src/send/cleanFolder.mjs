// The clean folder: one folder on the drive that only holds projects this
// app has sent there. It's the only place on the drive the app creates files.

import fs from 'node:fs/promises'
import path from 'node:path'
import config, { saveSettings } from '../config/config.mjs'
import { isProject } from '../load/destination.mjs'
import { httpError } from '../lib/httpError.mjs'
import { isInside, isJunk } from '../lib/paths.mjs'

// Where an update puts the version it replaces. Never emptied by the app.
export const OLDER = 'Older versions'
const MARKER = 'About this folder.txt'
const ABOUT = `Ableton Archive keeps cleaned projects here. Everything in this folder was sent from the app.

When a project is updated, the version it replaces moves to "${OLDER}". The app never deletes anything from there, so clear it out yourself when you need the space.
`

export const olderVersions = () => (config.cleanFolder ? path.join(config.cleanFolder, OLDER) : '')

const isFolder = (folder) => fs.stat(folder).then((stat) => stat.isDirectory(), () => false)

export const cleanFolderReady = async () => Boolean(config.cleanFolder) && isFolder(config.cleanFolder)

export async function requireCleanFolder() {
  if (!config.cleanFolder) throw httpError(409, 'Pick a clean folder on the drive first.')
  if (!(await isFolder(config.cleanFolder))) throw httpError(409, `Can't find ${config.cleanFolder}. Plug the drive in first.`)
}

// Checks a folder, makes it if it's new, and remembers it.
export async function setCleanFolder(typed) {
  const text = String(typed ?? '').trim()
  if (!path.isAbsolute(text)) throw httpError(400, 'Type the full path, starting with /Volumes/.')
  const folder = path.resolve(text)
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

  try {
    const inside = await fs.readdir(folder).catch((error) => {
      if (error.code === 'ENOENT') return null
      throw error
    })
    if (inside?.some((name) => !isJunk(name)) && !inside.includes(MARKER)) {
      throw httpError(400, `${path.basename(folder)} already has other things in it. Pick a new or empty folder.`)
    }
    if (!inside) await fs.mkdir(folder)
    if (!inside?.includes(MARKER)) await fs.writeFile(path.join(folder, MARKER), ABOUT, { flag: 'wx' })
  } catch (error) {
    if (error.code === 'ENOTDIR') throw httpError(400, `${path.basename(folder)} is a file, not a folder.`)
    if (['EROFS', 'EPERM', 'EACCES'].includes(error.code)) throw httpError(403, "Your Mac isn't allowed to write to that drive, so nothing was changed.")
    throw error
  }
  saveSettings({ cleanFolder: folder })
}
