// Whether a project on the Mac is backed up, and what a full backup would send
// for it, from its copies in the clean folder (see copies.mjs).

const newest = (copies) => copies.reduce((best, copy) => (!best || copy.modified > best.modified ? copy : best), null)

export function backupState({ sets }, copies) {
  if (copies.length === 0) return 'none'
  const current = copies.filter((copy) => !copy.changed)
  // One copy of everything, or a copy of each set by itself.
  if (current.some((copy) => !copy.setId)) return 'done'
  if (sets.every((set) => current.some((copy) => copy.setId === set.id))) return 'done'
  return copies.some((copy) => copy.changed) ? 'changed' : 'partly'
}

// The least that gets a project to 'done': the copies to update, or [null] for
// a new copy of the whole project. A copy of everything is updated where it is.
// So are copies of single sets, if every set has one.
export function whatToSend(project, copies) {
  if (backupState(project, copies) === 'done') return []
  const whole = newest(copies.filter((copy) => !copy.setId))
  if (whole) return [whole]
  const bySet = project.sets.map((set) => copies.filter((copy) => copy.setId === set.id))
  if (bySet.some((mine) => mine.length === 0)) return [null]
  return bySet.filter((mine) => mine.every((copy) => copy.changed)).map(newest)
}
