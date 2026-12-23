import path from 'node:path'
import { createHash } from 'node:crypto'
import { unmarked } from '../lib/archivedName.mjs'

export const makeId = (text) => createHash('sha1').update(text).digest('hex').slice(0, 12)

const projectName = (folder) => unmarked(path.basename(folder)).replace(/ Project$/, '')

const parentOf = (folder) => (folder.includes('/') ? folder.slice(0, folder.lastIndexOf('/')) : '')

// The nearest folder at or above `folder` that's in the set, or null.
function nearest(folder, folders) {
  for (let at = folder; at; at = parentOf(at)) if (folders.has(at)) return at
  return null
}

const newestFirst = (tie) => (a, b) => b.modified - a.modified || a[tie].localeCompare(b[tie])

// Puts sets into project folders. A project is a folder Ableton marked with
// "Ableton Project Info", or failing that the folder the set is in.
export function groupProjects({ sets, audio, projectFolders }) {
  const marked = new Set(projectFolders.filter((folder) => folder && path.basename(folder) !== 'User Library'))
  const library = new Set(projectFolders.filter((folder) => path.basename(folder) === 'User Library'))
  const projects = new Map()

  for (const set of sets) {
    const folder = parentOf(set.path)
    if (!folder || nearest(folder, library)) continue
    const root = nearest(folder, marked) ?? folder
    if (!projects.has(root)) projects.set(root, { folder: root, sets: [], size: 0 })
    projects.get(root).sets.push(set)
  }

  const roots = new Set(projects.keys())
  for (const file of [...audio, ...sets]) {
    const root = nearest(parentOf(file.path), roots)
    if (root) projects.get(root).size += file.size
  }

  const list = [...projects.values()].map((project) => {
    const within = nearest(parentOf(project.folder), roots)
    return {
      id: makeId(project.folder),
      name: projectName(project.folder),
      folder: project.folder,
      size: project.size,
      modified: Math.max(...project.sets.map((set) => set.modified)),
      within: within && projectName(within),
      sets: project.sets.sort(newestFirst('path')),
    }
  })
  return list.sort(newestFirst('folder'))
}
