// Finds the file a set means when it names a sample.

import fs from 'node:fs/promises'
import path from 'node:path'
import config from '../config/config.mjs'
import { isArchived, unmarked } from '../lib/archivedName.mjs'
import { abletonCrc, contentHash } from '../lib/fingerprint.mjs'
import { isInside, nameKey, onDrive, toLocal } from '../lib/paths.mjs'

// How many folders two paths share, counting back from the file. Two
// "Kick 1.wav" files are told apart by which one's folders look right.
function sharedEnding(a, b) {
  const [x, y] = [a, b].map((entry) => nameKey(unmarked(entry)).split('/').reverse())
  let same = 0
  while (same < x.length && same < y.length && x[same] === y[same]) same += 1
  return same
}

const sizeFits = (sample, size) => !sample.size || sample.size === size

// files: archive.audio, [path on the drive, size] pairs.
export function createFinder({ audio }) {
  const byPath = new Map()
  // Where files were before their project was archived. Sets still use those.
  const byOldPath = new Map()
  const byName = new Map()
  for (const [file, size] of audio) {
    byPath.set(nameKey(file), { path: file, size })
    if (isArchived(file)) byOldPath.set(nameKey(unmarked(file)), { path: file, size })
    const name = nameKey(path.basename(file))
    if (!byName.has(name)) byName.set(name, [])
    byName.get(name).push({ path: file, size })
  }

  const at = (file) => byPath.get(nameKey(file)) ?? byOldPath.get(nameKey(unmarked(file))) ?? byPath.get(nameKey(unmarked(file)))

  // Exactly where the set says, on the drive.
  function atSavedPlace(projectFolder, sample) {
    if (sample.relative && (sample.relativeType === 1 || sample.relativeType === 3)) {
      const hit = at(path.posix.join(projectFolder, sample.relative))
      if (hit && isInside(projectFolder, hit.path)) return { ...hit, inside: true }
      if (hit && sizeFits(sample, hit.size)) return hit
    }
    const local = sample.path && toLocal(sample.path)
    if (local && isInside(config.driveFolder, local)) {
      const hit = at(path.relative(config.driveFolder, local))
      if (hit && sizeFits(sample, hit.size)) return hit
    }
    return null
  }

  const sameName = (sample) => byName.get(nameKey(sample.name)) ?? []

  // Best first: the most matching folders, then the shortest path.
  const closest = (sample, files) =>
    files.toSorted(
      (a, b) =>
        sharedEnding(b.path, sample.path || sample.relative) - sharedEnding(a.path, sample.path || sample.relative) ||
        a.path.length - b.path.length,
    )

  // A guess from names and sizes alone, for the project list.
  function quick(projectFolder, sample) {
    const saved = atSavedPlace(projectFolder, sample)
    if (saved) return saved
    return closest(sample, sameName(sample).filter((file) => sizeFits(sample, file.size)))[0] ?? null
  }

  // The careful version, for loading. Returns one of:
  //   { status: 'found', file, inside }
  //   { status: 'review', file, others, reason }   more than one real candidate
  //   { status: 'missing', possible }              possible: same name, other size
  async function find(projectFolder, sample) {
    const saved = atSavedPlace(projectFolder, sample)
    if (saved) return { status: 'found', inside: Boolean(saved.inside), file: driveFile(saved) }

    const onMac = await stillOnMac(sample)
    if (onMac) return { status: 'found', inside: false, file: onMac }

    const named = sameName(sample)
    const sized = closest(sample, named.filter((file) => sizeFits(sample, file.size)))
    if (!sized.length) return { status: 'missing', possible: closest(sample, named).slice(0, 3).map((file) => file.path) }

    // Ableton's own checksum settles most ties.
    let candidates = sized
    let confirmed = false
    if (sample.crc) {
      const matching = []
      for (const file of sized) if ((await abletonCrc(onDrive(file.path))) === sample.crc) matching.push(file)
      if (matching.length) {
        candidates = matching
        confirmed = true
      }
    }
    const [best, ...others] = await dropCopies(candidates)
    if (others.length) {
      return { status: 'review', reason: 'different', file: driveFile(best), others: others.slice(0, 4).map(driveFile) }
    }
    // One candidate, but nothing proves it's the same recording.
    if (!confirmed && (sample.crc || !sample.size)) {
      return { status: 'review', reason: 'unsure', file: driveFile(best), others: [] }
    }
    return { status: 'found', inside: false, file: driveFile(best) }
  }

  return { quick, find }
}

const driveFile = ({ path: file, size }) => ({ source: onDrive(file), label: file, size, where: 'drive' })

// The exact file the set last used, if it's still on this Mac.
async function stillOnMac(sample) {
  if (!sample.path) return null
  const local = toLocal(sample.path)
  if (isInside(config.driveFolder, local)) return null
  try {
    const stat = await fs.stat(local)
    if (!stat.isFile() || !sizeFits(sample, stat.size)) return null
    if (sample.crc && (await abletonCrc(local)) !== sample.crc) return null
    return { source: local, label: sample.path, size: stat.size, where: 'mac' }
  } catch {
    return null
  }
}

// Keeps one of each distinct recording, in order. Plain copies of the same
// file in two folders aren't a choice worth asking about.
async function dropCopies(files) {
  if (files.length < 2) return files
  const seen = new Set()
  const distinct = []
  for (const file of files) {
    const hash = await contentHash(onDrive(file.path))
    if (seen.has(hash)) continue
    seen.add(hash)
    distinct.push(file)
  }
  return distinct
}
