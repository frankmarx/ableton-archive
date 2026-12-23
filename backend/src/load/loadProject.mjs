import fs from 'node:fs/promises'
import path from 'node:path'
import config from '../config/config.mjs'
import { httpError } from '../lib/httpError.mjs'
import { inBatches } from '../lib/inBatches.mjs'
import { readOrigin } from '../lib/notes.mjs'
import { toMac } from '../lib/paths.mjs'
import { closeSet, isAbletonContent, openSet, sampleRefs } from '../sync/setXml.mjs'
import { cleanName, resolveFolder } from './destination.mjs'
import { keepOlder, removeOldest } from '../send/keepOlder.mjs'
import { findOrigin } from '../sync/origin.mjs'
import { planLoad, sampleKey } from './planLoad.mjs'
import { relinkSet } from './relinkSet.mjs'
import { writeReport } from './writeReport.mjs'

// Copies a set or project one way (see directions.mjs), ready to open.
// Everything is built in a hidden folder first and only appears under its real
// name once it's complete, so a failed or unplugged copy never looks like a
// finished one.
//   choice.replace  the full path of the copy to update, for a send. The
//                   version there is kept (see keepOlder.mjs).
export async function loadProject(way, choice, progress) {
  progress({ message: 'Finding every sample' })
  await way.ready()
  const { replace } = choice
  const into = replace ? path.dirname(replace) : await resolveFolder(choice.into ?? '', way.to)
  const plan = await planLoad(way, { ...choice, folder: into, name: cleanName(choice.name) })
  if (plan.free - plan.size < config.keepFreeBytes) throw httpError(507, way.full)

  const target = replace ?? path.join(into, plan.folderName)
  const building = path.join(way.to, `${way.building}${Date.now()}`)
  way.allow(path.resolve(target))

  try {
    if (way.id === 'load') await fs.mkdir(way.to, { recursive: true })
    // Not recursive: with the drive gone, this must fail, not make its folder.
    await fs.mkdir(building)
    await fs.mkdir(path.join(building, 'Ableton Project Info'))
    const files = [...plan.samples, ...plan.extras]
    let done = 0
    progress({ message: 'Copying', done, total: plan.size })
    await inBatches(files, 4, async (file) => {
      await copyFile(file, path.join(building, file.to))
      done += file.size
      progress({ message: `Copying ${path.basename(file.to)}`, done, total: plan.size })
    })

    progress({ message: 'Updating sample links', done: 0, total: 0 })
    const folder = toMac(target)
    for (const { source, to, set } of plan.sets) {
      const xml = await openSet(await fs.readFile(source))
      const next = relinkSet(xml, { folder, linkFor: (ref) => plan.links.get(sampleKey(ref)) })
      const file = path.join(building, to)
      await fs.mkdir(path.dirname(file), { recursive: true })
      await fs.writeFile(file, await closeSet(next))
      await fs.utimes(file, new Date(), new Date(set.modified))
    }

    progress({ message: 'Checking the copy' })
    await checkCopy(building, plan)
    const origin = way.id === 'send' && await findOrigin(await readOrigin(path.join(way.from, plan.project.folder)))
    const onlySet = choice.setId && plan.project.sets.length > 1 ? path.posix.relative(plan.project.folder, plan.sets[0].set.path) : ''
    const result = { ...summary(plan, target), origin, onlySet, newName: cleanName(choice.name) }
    await writeReport(path.join(building, way.note), way, result)
    if (replace) {
      result.older = await keepOlder(target, () => fs.rename(building, target))
      // The update is done by now, so trouble here doesn't undo it.
      result.olderRemoved = await removeOldest(result.older).catch(() => null)
    } else {
      await fs.mkdir(into, { recursive: true })
      await fs.rename(building, target)
    }
    return result
  } catch (error) {
    await fs.rm(building, { recursive: true, force: true }).catch(() => {})
    if (['ENOENT', 'EIO', 'ENXIO', 'ENODEV'].includes(error.code)) {
      throw httpError(502, `Couldn't copy ${path.basename(error.path ?? 'a file')}. ${way.retry}`)
    }
    if (error.code === 'EPERM' || error.code === 'EACCES') {
      throw httpError(403, `Your Mac blocked access to ${error.path}. Allow your terminal app in System Settings > Privacy & Security > Files & Folders.`)
    }
    if (error.code === 'EINVAL') throw httpError(400, `The drive can't store the name ${path.basename(error.dest ?? error.path ?? '')}. Rename it, then try again.`)
    throw error
  }
}

async function copyFile(file, to) {
  await fs.mkdir(path.dirname(to), { recursive: true })
  await fs.copyFile(file.source, to)
  const { size, mtime, atime } = await fs.stat(file.source)
  if ((await fs.stat(to)).size !== size) throw httpError(502, `${path.basename(to)} didn't copy completely. Try again.`)
  await fs.utimes(to, atime, mtime)
  // Ableton's analysis file (warp markers and waveform), when there is one.
  await fs.copyFile(`${file.source}.asd`, `${to}.asd`).catch(() => {})
}

// Opens the finished sets again and makes sure every sample they play is
// really in the new folder.
async function checkCopy(building, plan) {
  const missing = plan.missing.length
  const lost = new Set()
  for (const { to } of plan.sets) {
    const xml = await openSet(await fs.readFile(path.join(building, to)))
    for (const ref of sampleRefs(xml)) {
      if (!ref.heard) throw httpError(500, 'An old take was left in the copy, so nothing was saved.')
      if (!ref.name || isAbletonContent(ref)) continue
      const there = ref.relativeType === 3 && (await fs.stat(path.join(building, ref.relative)).then(() => true, () => false))
      if (!there) lost.add(sampleKey(ref))
    }
  }
  if (lost.size > missing) throw httpError(500, `${lost.size - missing} samples didn't link up, so nothing was saved.`)
}

function summary(plan, target) {
  return {
    folder: target,
    name: path.basename(target),
    from: plan.project.folder,
    size: plan.size,
    sets: plan.sets.map((entry) => ({ name: entry.name, original: entry.set.name, file: path.join(target, entry.to) })),
    samples: plan.linked,
    added: plan.added,
    missing: plan.missing,
    review: plan.review,
    takesLeftOut: plan.takesLeftOut,
    leftOut: plan.leftOut,
    plugins: plan.plugins,
  }
}
