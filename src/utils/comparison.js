// Puts a comparison (backend/src/send/compareCopy.mjs) into words.

import { formatDateTime } from './format.js'

const list = (names) => names.join(', ')

function changes(label, { added, removed }) {
  return [added.length > 0 && `Added ${label}: ${list(added)}`, removed.length > 0 && `Removed ${label}: ${list(removed)}`]
}

// What changed in one set, going from the drive's version to the Mac's.
export function describeSet(set) {
  const lines = [
    set.tempo && `Tempo: ${set.tempo.from} to ${set.tempo.to} BPM`,
    ...changes('tracks', set.tracks),
    ...changes('plugins', set.plugins),
    ...changes('samples', set.samples),
  ].filter(Boolean)
  return lines.length > 0 ? lines : ['Edited, with the same tempo, tracks, plugins and samples']
}

export const savedDates = (set) => `Saved ${formatDateTime(set.savedOnMac)} on your Mac, ${formatDateTime(set.savedOnDrive)} on the drive`

// Sets where updating would put an older save over a newer one.
export const newerOnDrive = ({ sets }) => sets.changed.filter((set) => set.savedOnDrive > set.savedOnMac).map((set) => set.name)
