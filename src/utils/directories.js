// The drive's folders, worked out from where its projects are. A folder with
// no projects anywhere inside it never appears.

import { count } from './format.js'

export const parentOf = (folder) => (folder.includes('/') ? folder.slice(0, folder.lastIndexOf('/')) : '')

const isUnder = (folder, path) => !path || folder.startsWith(`${path}/`)

// Projects nested in another project live inside it, not beside it.
const topLevel = (projects) => projects.filter((project) => !project.within)

export const nestedIn = (projects, project) =>
  projects.filter((other) => other.within && other.id !== project.id && isUnder(other.folder, project.folder))

function look(projects, path) {
  const here = []
  const inside = new Map()
  for (const project of topLevel(projects)) {
    if (!isUnder(project.folder, path)) continue
    const rest = path ? project.folder.slice(path.length + 1) : project.folder
    const slash = rest.indexOf('/')
    if (slash < 0) {
      here.push(project)
      continue
    }
    const name = rest.slice(0, slash)
    if (!inside.has(name)) inside.set(name, [])
    inside.get(name).push(project)
  }
  return { here, inside }
}

// Folders that only lead to one other folder are skipped, so opening
// "Jul2026throughDec2026" lands on its projects, not on another single card.
export function landing(projects, path) {
  let at = path
  for (;;) {
    const { here, inside } = look(projects, at)
    if (here.length || inside.size !== 1) return at
    const [name] = inside.keys()
    at = at ? `${at}/${name}` : name
  }
}

// What's in one folder: { path, directories, projects }. `path` is where it
// landed. Each directory carries the totals its card shows.
export function openDirectory(projects, path) {
  const at = landing(projects, path)
  const { here, inside } = look(projects, at)
  const directories = [...inside].map(([name, within]) => ({
    name,
    path: at ? `${at}/${name}` : name,
    projects: within.length,
    sets: within.reduce((sum, project) => sum + project.sets.length, 0),
    size: within.reduce((sum, project) => sum + project.size, 0),
    modified: Math.max(...within.map((project) => project.modified)),
  }))
  return { path: at, directories, projects: here }
}

export const within = (projects, path) => projects.filter((project) => isUnder(project.folder, path))

export const directoryCounts = (directory) => `${count(directory.projects, 'project')}, ${count(directory.sets, 'set')}`
