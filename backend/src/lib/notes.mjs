// The text file the app leaves in each project it makes. It's for people to
// read, and it's also how the app knows where a copy came from.

import fs from 'node:fs/promises'
import path from 'node:path'

export const LOADED = 'Loaded from drive.txt'
export const SENT = 'Sent to drive.txt'

// These describe one copy, so they're never copied along to the next.
export const isNote = (name) => name === LOADED || name === SENT

const read = (folder, name) => fs.readFile(path.join(folder, name), 'utf8').catch(() => '')
const line = (text, label) => text.match(new RegExp(`^${label}: (.*)$`, 'm'))?.[1].trim() ?? ''

// A cleaned project on the drive. Empty strings when there's no note.
export async function readSentNote(folder) {
  const text = await read(folder, SENT)
  return {
    from: line(text, 'From the Mac'),
    onlySet: line(text, 'Only this set'),
    newName: line(text, 'New name'),
  }
}

// The original a project on the Mac was cloned from, or ''. One copied back
// from the clean folder by hand only has the other note.
export const readOrigin = async (folder) => line(await read(folder, LOADED), 'From the drive') || line(await read(folder, SENT), 'Cloned from')
