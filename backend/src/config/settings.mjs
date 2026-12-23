// What settings.json can hold, and what it means. docs/setup.md explains each
// one; settings.example.json has the starting values.

import path from 'node:path'

export const DEFAULTS = {
  driveName: 'My Drive',
  driveFolder: 'Music',
  cleanFolder: '',
  macFolder: '~/Music/Ableton/Ableton Projects',
  olderVersionsFolder: 'Older versions',
  keepOlderVersions: 'all',
  keepFreeGB: 5,
  warnBelowGB: 20,
}

const wrong = (key, need) => new Error(`"${key}" in settings.json ${need}`)

const isName = (value) => typeof value === 'string' && value.trim() !== '' && !/[/:\0]/.test(value) && !value.startsWith('.')

// A folder on the drive: inside it, or a full path to ignore driveName.
const onDrive = (driveName, folder) => (folder.startsWith('/') ? path.resolve(folder) : path.join('/Volumes', driveName, folder))

// Settings as the app uses them, with full paths and bytes. Throws a plain
// message for anything that doesn't make sense, since a wrong guess here
// could point the app at the wrong folder.
export function resolveSettings(raw, home) {
  for (const key of Object.keys(raw)) if (!(key in DEFAULTS)) throw wrong(key, "isn't a setting. Check the spelling.")
  const settings = { ...DEFAULTS, ...raw }
  const { driveName, driveFolder, cleanFolder, macFolder, olderVersionsFolder, keepOlderVersions } = settings

  if (!isName(driveName)) throw wrong('driveName', "has to be the drive's name as Finder shows it, without slashes.")
  for (const key of ['driveFolder', 'cleanFolder', 'macFolder']) {
    if (typeof settings[key] !== 'string') throw wrong(key, 'has to be a folder in quotes.')
    if (settings[key].split('/').includes('..')) throw wrong(key, "can't have .. in it.")
  }
  if (!/^(~\/|\/)/.test(macFolder)) throw wrong('macFolder', 'has to start with ~/ or /.')
  if (!isName(olderVersionsFolder)) throw wrong('olderVersionsFolder', "has to be a folder name, without slashes. It's always inside the clean folder.")
  if (keepOlderVersions !== 'all' && !(Number.isInteger(keepOlderVersions) && keepOlderVersions >= 1)) {
    throw wrong('keepOlderVersions', 'has to be "all" or a whole number, 1 or more.')
  }
  for (const key of ['keepFreeGB', 'warnBelowGB']) {
    if (!Number.isFinite(settings[key]) || settings[key] < 0) throw wrong(key, 'has to be a number, 0 or more.')
  }

  return {
    driveFolder: onDrive(driveName, driveFolder),
    cleanFolder: cleanFolder && onDrive(driveName, cleanFolder),
    macFolder: path.resolve(macFolder.replace(/^~(?=\/)/, home)),
    olderVersionsFolder: olderVersionsFolder.trim(),
    keepOlderVersions: keepOlderVersions === 'all' ? Infinity : keepOlderVersions,
    keepFreeBytes: settings.keepFreeGB * 1e9,
    warnFreeBytes: settings.warnBelowGB * 1e9,
  }
}

// A full path the way it's written in the file: from the drive's top when
// it's on the drive, so renaming the drive means changing one line.
export function shorten(key, folder, driveName, home) {
  const [root, start] = key === 'macFolder' ? [home, '~/'] : [`/Volumes/${driveName}`, '']
  if (folder.startsWith(`${root}/`)) return start + folder.slice(root.length + 1)
  // The whole drive. An empty clean folder means there isn't one, so no.
  return key === 'driveFolder' && folder === root ? '' : folder
}
