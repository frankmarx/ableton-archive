// Whether a project on the Mac is backed up in the drive's clean folder, from
// the copies the backend found. null = the drive isn't there to look.

export const BACKUP = {
  done: { label: 'Backed up', tone: 'good' },
  changed: { label: 'Changed since backup', tone: 'warn' },
  partly: { label: 'Partly backed up', tone: 'warn' },
  none: { label: 'Not backed up', tone: 'warn' },
}

export function backupState({ copies, sets }) {
  if (!copies) return null
  if (copies.length === 0) return 'none'
  const current = copies.filter((copy) => !copy.changed)
  // One copy of everything, or a copy of each set by itself.
  if (current.some((copy) => !copy.setId)) return 'done'
  if (sets.every((set) => current.some((copy) => copy.setId === set.id))) return 'done'
  return copies.some((copy) => copy.changed) ? 'changed' : 'partly'
}
