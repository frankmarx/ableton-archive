// Searching and sorting the project list.

export const SORTS = [
  { value: 'newest', label: 'Newest' },
  { value: 'name', label: 'Name' },
  { value: 'largest', label: 'Largest' },
]

const ORDER = {
  newest: (a, b) => b.modified - a.modified,
  name: (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }),
  largest: (a, b) => b.size - a.size,
}

const plain = (text) => text.normalize('NFC').toLowerCase()

// Projects where every search word appears somewhere: the name, folder, or
// one set's name, tracks or plugins. `hits` holds the ids of the sets that
// matched when the project's own name didn't, so the list can open them.
export function searchProjects(projects, search, sort) {
  const words = plain(search).split(/\s+/).filter(Boolean)
  const has = (text) => words.every((word) => text.includes(word))
  const found = []
  for (const project of projects) {
    const own = plain(`${project.name} ${project.folder}`)
    if (has(own)) {
      found.push({ project, hits: null })
      continue
    }
    const hits = project.sets.filter((set) => has(`${own} ${plain([set.name, ...set.tracks, ...set.plugins].join(' '))}`))
    if (hits.length) found.push({ project, hits: new Set(hits.map((set) => set.id)) })
  }
  return found.toSorted((a, b) => ORDER[sort](a.project, b.project))
}

// Directories sort by the same choices: newest project, name or total size.
export const sortDirectories = (directories, sort) => directories.toSorted(ORDER[sort])
