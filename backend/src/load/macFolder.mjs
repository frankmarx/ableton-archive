import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import config, { saveSettings } from '../config/config.mjs'
import { httpError } from '../lib/httpError.mjs'
import { isInside } from '../lib/paths.mjs'

// Changes the projects folder on the Mac. Projects already in the old one
// stay there; they just aren't listed.
export async function setMacFolder(typed) {
  const text = String(typed ?? '').trim().replace(/^~(?=\/|$)/, os.homedir())
  if (!path.isAbsolute(text)) throw httpError(400, 'Type the full path, or start with ~/ for your home folder.')
  const folder = path.resolve(text)
  for (const drive of [config.driveFolder, config.cleanFolder].filter(Boolean)) {
    if (isInside(drive, folder) || isInside(folder, drive)) throw httpError(400, 'Pick a folder on your Mac, not on the drive.')
  }
  const stat = await fs.stat(folder).catch(() => null)
  if (stat && !stat.isDirectory()) throw httpError(400, `${path.basename(folder)} is a file, not a folder.`)
  // The first load makes the folder, but a typo higher up shouldn't.
  const parent = await fs.stat(path.dirname(folder)).catch(() => null)
  if (!stat && !parent?.isDirectory()) throw httpError(400, `Can't find ${path.dirname(folder)}. Check the path.`)
  saveSettings({ macFolder: folder })
}
