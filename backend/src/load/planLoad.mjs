// Works out everything a load would do, without copying anything: which
// files, where they'd go, and what's missing or needs a second look.

import fs from 'node:fs/promises'
import path from 'node:path'
import config from '../config/config.mjs'
import { unmarked } from '../lib/archivedName.mjs'
import { httpError } from '../lib/httpError.mjs'
import { isNote } from '../lib/notes.mjs'
import { isAudio, isInside, isJunk, nameKey } from '../lib/paths.mjs'
import { findSets } from '../sync/archive.mjs'
import { createFinder } from './findSample.mjs'

export const sampleKey = (sample) => `${sample.path}|${sample.relative}`

// One set or the whole project, by id, going one way (see directions.mjs).
// setId empty = every set. `folder` is
// where the new project folder goes, and `name` renames it. A set loaded by
// itself gets the new name too; several keep their own.
export async function planLoad(way, { projectId, setId, folder = way.to, name = '' }) {
  const archive = await way.list()
  const source = (relative) => path.join(way.from, relative)
  const { project, sets } = findSets(archive, projectId, setId)
  if (!project || !sets.length) throw httpError(404, way.gone)
  await way.ready()
  const broken = sets.find((set) => set.unreadable)
  if (broken) throw httpError(422, `${broken.name} can't be read, so it can't be copied.`)

  const finder = createFinder(archive, way.from)
  const targets = createTargets()
  const plan = { files: [], links: new Map(), missing: new Map(), review: new Map(), takes: new Set() }
  const others = await otherFiles(project, archive, source)
  // Everything in the project keeps its place, so added files work around it.
  for (const file of others) targets.reserve(file.to)

  for (const set of sets) {
    for (const sample of set.samples) {
      if (sample.ableton) continue
      const key = sampleKey(sample)
      if (!sample.heard) {
        plan.takes.add(key)
        continue
      }
      const seen = plan.links.has(key) || plan.missing.has(key)
      const known = plan.review.get(key) ?? plan.missing.get(key)
      if (seen) {
        if (known && !known.sets.includes(set.name)) known.sets.push(set.name)
        continue
      }

      const match = await finder.find(project.folder, sample)
      if (match.status === 'missing') {
        plan.missing.set(key, { name: sample.name, lastSeen: sample.path || sample.relative, possible: match.possible, sets: [set.name] })
        continue
      }
      const to = match.inside
        ? targets.keep(match.file, path.posix.relative(project.folder, match.file.label))
        : targets.add(match.file, `Samples/Imported/${path.basename(match.file.label)}`)
      plan.links.set(key, to)
      if (match.status === 'review') {
        plan.review.set(key, {
          name: sample.name,
          reason: match.reason,
          used: { from: match.file.label, to },
          others: match.others.map((file) => ({ from: file.label, to: targets.add(file, reviewName(file)) })),
          sets: [set.name],
        })
      }
    }
  }

  const samples = targets.files()
  const wantedSets = sets.map((set) => {
    const to = path.posix.relative(project.folder, set.path)
    const renamed = name && sets.length === 1
    return {
      source: source(set.path),
      to: renamed ? path.posix.join(path.posix.dirname(to), `${name}.als`) : to,
      name: renamed ? name : set.name,
      size: set.size,
      set,
    }
  })
  const ownFolder = setId && project.sets.length > 1 ? `${sets[0].name} Project` : unmarked(path.basename(project.folder))
  const extras = others.filter((file) => file.extra)
  const size = [...samples, ...wantedSets, ...extras].reduce((sum, file) => sum + file.size, 0)

  const heard = new Set(plan.links.keys())
  for (const key of plan.missing.keys()) heard.add(key)
  const takes = [...plan.takes].filter((key) => !heard.has(key))
  const leftOut = unusedAudio(project, archive, samples, source)

  return {
    project,
    sets: wantedSets,
    samples,
    extras,
    links: plan.links,
    linked: new Set(plan.links.values()).size,
    folderName: await freeFolderName(folder, name ? `${name} Project` : ownFolder),
    size,
    free: await freeSpace(way.to),
    missing: [...plan.missing.values()],
    review: [...plan.review.values()],
    takesLeftOut: takes.length,
    leftOut,
    added: samples.filter((file) => file.added && !file.to.startsWith('Samples/Needs Review/')).length,
    plugins: mergePlugins(sets),
  }
}

// The project's own audio that no chosen set plays: old takes, clips that
// were deleted, and samples only another set uses.
function unusedAudio(project, archive, samples, source) {
  const copied = new Set(samples.map((file) => file.source))
  const nested = archive.projects.map((entry) => entry.folder).filter((folder) => folder !== project.folder && isInside(project.folder, folder))
  const unused = archive.audio.filter(
    ([file]) => isInside(project.folder, file) && !copied.has(source(file)) && !nested.some((folder) => isInside(folder, file)),
  )
  return { files: unused.length, size: unused.reduce((sum, [, size]) => sum + size, 0) }
}

const reviewName = (file) => {
  const { name, ext } = path.parse(file.label)
  return `Samples/Needs Review/${name} ALT${ext}`
}

// Hands out places in the new project folder. The same source is only
// copied once, and two different files never share a name.
function createTargets() {
  const bySource = new Map()
  const taken = new Set()

  function place(file, to, added) {
    const known = bySource.get(file.source)
    if (known) return known.to
    const { dir, name, ext } = path.posix.parse(to)
    let free = to
    for (let n = 2; taken.has(nameKey(free)); n += 1) free = `${dir}/${name} (${n})${ext}`
    taken.add(nameKey(free))
    bySource.set(file.source, { source: file.source, to: free, size: file.size, added })
    return free
  }

  return {
    reserve: (to) => taken.add(nameKey(to)),
    // A file already in the project goes back exactly where it was.
    keep(file, to) {
      if (!bySource.has(file.source)) bySource.set(file.source, { source: file.source, to, size: file.size, added: false })
      return bySource.get(file.source).to
    },
    add: (file, to) => place(file, to, true),
    files: () => [...bySource.values()],
  }
}

// What else is in the project folder. Audio is only listed so nothing else
// takes its name; small extras like presets and MIDI clips (`extra`) come
// along. Older saves, other sets and nested projects stay behind.
async function otherFiles(project, archive, source) {
  const nested = new Set(archive.projects.map((entry) => entry.folder).filter((folder) => folder !== project.folder))
  const files = []
  async function look(folder) {
    for (const entry of await fs.readdir(source(folder), { withFileTypes: true })) {
      const relative = `${folder}/${entry.name}`
      if (isJunk(entry.name) || isNote(entry.name) || entry.name === 'Backup' || nested.has(relative)) continue
      if (entry.isDirectory()) {
        await look(relative)
      } else if (entry.isFile()) {
        const lower = entry.name.toLowerCase()
        if (lower.endsWith('.als') || lower.endsWith('.asd')) continue
        const extra = !isAudio(entry.name) && !/\.(mov|avi|mkv|mpg|zip)$/.test(lower) && !entry.name.startsWith('Icon')
        const size = extra ? (await fs.stat(source(relative))).size : 0
        files.push({ source: source(relative), to: path.posix.relative(project.folder, relative), size, extra })
      }
    }
  }
  await look(project.folder)
  return files
}

export async function freeSpace(place) {
  // The folder may not exist yet; ask about the nearest one that does.
  for (let folder = place; ; folder = path.dirname(folder)) {
    try {
      const { bavail, bsize } = await fs.statfs(folder)
      return bavail * bsize
    } catch (error) {
      if (folder === path.dirname(folder)) throw error
    }
  }
}

// Never the name of something already there: a second load gets "(2)".
async function freeFolderName(folder, wanted) {
  const taken = new Set((await fs.readdir(folder).catch(() => [])).map(nameKey))
  const base = wanted.replace(/ Project$/, '')
  let name = wanted
  for (let n = 2; taken.has(nameKey(name)); n += 1) name = `${base} (${n}) Project`
  return name
}

function mergePlugins(sets) {
  const merged = new Map()
  for (const plugin of sets.flatMap((set) => set.plugins)) {
    const key = `${plugin.name}|${plugin.format}`
    const known = merged.get(key) ?? { name: plugin.name, format: plugin.format, tracks: [] }
    known.tracks = [...new Set([...known.tracks, ...plugin.tracks])]
    merged.set(key, known)
  }
  return [...merged.values()].sort((a, b) => a.name.localeCompare(b.name))
}

// Only copies the app made may be opened or played.
export const inCopies = (target) =>
  [config.macFolder, config.cleanFolder].some((folder) => folder && isInside(path.resolve(folder), path.resolve(target)))
