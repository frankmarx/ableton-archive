import fs from 'node:fs/promises'
import path from 'node:path'
import { inBatches } from '../lib/inBatches.mjs'
import { isAudio, isJunk } from '../lib/paths.mjs'

// Lists every set and audio file under a folder, plus which folders are
// Ableton projects. Paths come back relative to the folder. `skip` is a full
// path to leave out. Reads only.
export async function scanFolder(root, onProgress = () => {}, skip = '') {
  const found = { sets: [], audio: [], projectFolders: [], unreadable: [] }
  let queue = ['']

  while (queue.length) {
    const deeper = []
    await inBatches(queue, 24, async (folder) => {
      let entries
      try {
        entries = await fs.readdir(path.join(root, folder), { withFileTypes: true })
      } catch (error) {
        if (!folder) throw error
        found.unreadable.push(folder)
        return
      }
      const files = []
      for (const entry of entries) {
        if (isJunk(entry.name)) continue
        const relative = folder ? `${folder}/${entry.name}` : entry.name
        if (entry.isDirectory()) {
          if (entry.name === 'Ableton Project Info') found.projectFolders.push(folder)
          else if (path.join(root, relative) !== skip) deeper.push(relative)
        } else if (entry.isFile()) {
          // Ableton's own Backup folder holds older saves of the same set.
          const isSet = entry.name.toLowerCase().endsWith('.als') && path.basename(folder) !== 'Backup'
          if (isSet) files.push([found.sets, relative])
          else if (isAudio(entry.name)) files.push([found.audio, relative])
        }
      }
      await inBatches(files, 16, async ([list, relative]) => {
        try {
          const { size, mtimeMs } = await fs.stat(path.join(root, relative))
          list.push({ path: relative, size, modified: Math.round(mtimeMs) })
        } catch {
          found.unreadable.push(relative)
        }
      })
    })
    queue = deeper
    onProgress(found.audio.length + found.sets.length)
  }
  return found
}
