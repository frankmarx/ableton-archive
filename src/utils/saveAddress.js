// The address bar in the load window. An address is inside the main projects
// folder: '' is that folder, 'Beats/' is Beats, and 'Beats/New' is a new
// folder called New in Beats.

// Mac folder names ignore case and can store é two ways.
const key = (path) => path.normalize('NFC').toLowerCase()

const parentOf = (path) => path.slice(0, path.lastIndexOf('/') + 1)

// 'Beats/New' -> { at: 'Beats/', name: 'New' }
export const splitAddress = (address) => ({ at: parentOf(address), name: address.slice(parentOf(address).length).trim() })

export const upFrom = (address) => parentOf(splitAddress(address).at.slice(0, -1))

// Typed or pasted text as an address. A full path loses the main folder.
export function toAddress(text, root) {
  const inside = root && key(`${text}/`).startsWith(key(`${root}/`)) ? text.slice(root.length) : text
  return inside.replace(/^\s*\/+/, '').replace(/\/{2,}/g, '/')
}

// What's directly in a folder: folders first, then projects.
export function contentsOf(folders, at) {
  const inside = folders.filter(({ path }) => key(parentOf(path)) === key(at))
  return [...inside.filter((entry) => !entry.project), ...inside.filter((entry) => entry.project)]
}

// Why this address can't be saved to, or ''. The backend checks again.
export function addressProblem(folders, address) {
  const { at, name } = splitAddress(address)
  const project = folders.find((entry) => entry.project && key(at).startsWith(key(`${entry.path}/`)))
  if (project) return `${project.path.split('/').pop()} already exists here.`
  if (name && folders.some((entry) => key(entry.path) === key(at + name))) return `${name} already exists here.`
  return ''
}

// Why the copy can't have this new name at this address, or ''.
export function nameProblem(folders, address, name) {
  if (!name) return ''
  if (/[/:]/.test(name) || name.startsWith('.')) return "Names can't have / or : in them, or start with a dot."
  const { at, name: folder } = splitAddress(address)
  const target = `${at}${folder && `${folder}/`}${name.replace(/ Project$/, '')} Project`
  return folders.some((entry) => key(entry.path) === key(target)) ? `${name} already exists here.` : ''
}
