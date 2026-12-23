// Where a copy goes: the main folder (`root`), or a folder inside it. The root
// is the Mac's projects folder for a load and the clean folder for a send. Never
// inside another project, where Ableton would mix the two up.

import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { httpError } from '../lib/httpError.mjs'
import { isInside } from '../lib/paths.mjs'

export const isProject = (entries) =>
  entries.some((entry) => (entry.isDirectory() ? entry.name === 'Ableton Project Info' : entry.name.toLowerCase().endsWith('.als')))

// Every folder inside the main one, { path, project }. Projects are listed so
// the app can show what's there, but not looked inside.
export async function listFolders(root) {
  const found = []
  async function look(relative) {
    const entries = await fs.readdir(path.join(root, relative), { withFileTypes: true }).catch(() => null)
    if (!entries) return
    const project = relative !== '' && isProject(entries)
    if (relative) found.push({ path: relative, project })
    if (project) return
    for (const entry of entries) {
      if (entry.isDirectory() && !entry.name.startsWith('.')) await look(path.posix.join(relative, entry.name))
    }
  }
  await look('')
  return found.sort((a, b) => a.path.localeCompare(b.path, undefined, { numeric: true, sensitivity: 'base' }))
}

// A new name for the copy, without Ableton's " Project". '' = keep its own.
export function cleanName(typed = '') {
  const name = typed.trim().replace(/ Project$/, '')
  if (/[/:\0]/.test(name) || name.startsWith('.')) throw httpError(400, "Names can't have / or : in them, or start with a dot.")
  if (Buffer.byteLength(name) > 200) throw httpError(400, 'That name is too long.')
  return name
}

// An address from the app as a full path. '' = the main folder. Ending in a
// slash means that folder, existing or not; anything after the last slash is
// a new folder's name. New ones are only made once the copy is finished.
export async function resolveFolder(typed, main) {
  const root = path.resolve(main)
  const wanted = typed.trim().replace(/^~(?=\/|$)/, os.homedir())
  const folder = path.resolve(root, wanted)
  if (!isInside(root, folder)) throw httpError(400, `Pick a folder inside ${root}.`)

  const names = path.relative(root, folder).split('/').filter(Boolean)
  if (names.some((name) => name.startsWith('.'))) throw httpError(400, "Folder names can't start with a dot.")
  const isNew = names.length > 0 && !wanted.endsWith('/')
  for (let i = 1; i <= names.length; i += 1) {
    const at = path.join(root, ...names.slice(0, i))
    const stat = await fs.lstat(at).catch(() => null)
    if (!stat) break
    const taken = !stat.isDirectory() || (isNew && i === names.length) || isProject(await fs.readdir(at, { withFileTypes: true }))
    if (taken) throw httpError(400, `${names[i - 1]} already exists here.`)
  }
  return folder
}
