import fs from 'node:fs/promises'
import path from 'node:path'
import config from '../config/config.mjs'
import { httpError } from '../lib/httpError.mjs'
import { inBatches } from '../lib/inBatches.mjs'
import { isInside, toMac } from '../lib/paths.mjs'
import { closeSet, isAbletonContent, openSet, sampleRefs } from '../sync/setXml.mjs'
import { cleanName, resolveFolder } from './destination.mjs'
import { planLoad, sampleKey } from './planLoad.mjs'
import { relinkSet } from './relinkSet.mjs'
import { writeReport } from './writeReport.mjs'

// Copies a set or project to the Mac, ready to open. Everything is built in
// a hidden folder first and only appears under its real name once it's
// complete, so a failed or unplugged copy never looks like a finished one.
export async function loadProject(choice, progress) {
  progress({ message: 'Finding every sample' })
  const into = await resolveFolder(choice.into)
  const plan = await planLoad({ ...choice, folder: into, name: cleanName(choice.name) })
  if (plan.free - plan.size < config.keepFreeBytes) {
    throw httpError(507, "There isn't enough room on your Mac. Free up some space, or load one set instead of the whole project.")
  }

  const target = path.join(into, plan.folderName)
  const building = path.join(config.macFolder, `.loading-${Date.now()}`)
  // The drive is never written to, whatever the settings say.
  if (isInside(path.resolve(config.driveFolder), path.resolve(target))) {
    throw httpError(400, "Projects can't be loaded onto the drive itself.")
  }

  try {
    await fs.mkdir(path.join(building, 'Ableton Project Info'), { recursive: true })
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
    const result = summary(plan, target)
    await writeReport(path.join(building, 'Loaded from drive.txt'), result)
    await fs.mkdir(into, { recursive: true })
    await fs.rename(building, target)
    return result
  } catch (error) {
    await fs.rm(building, { recursive: true, force: true }).catch(() => {})
    if (['ENOENT', 'EIO', 'ENXIO', 'ENODEV'].includes(error.code)) {
      throw httpError(502, `Couldn't copy ${path.basename(error.path ?? 'a file')}. Check that the drive is still plugged in, sync it, then try again.`)
    }
    if (error.code === 'EPERM' || error.code === 'EACCES') {
      throw httpError(403, `Your Mac blocked access to ${error.path}. Allow your terminal app in System Settings > Privacy & Security > Files & Folders.`)
    }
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
      if (!ref.heard) throw httpError(500, 'An old take was left in the copy, so the load was stopped.')
      if (!ref.name || isAbletonContent(ref)) continue
      const there = ref.relativeType === 3 && (await fs.stat(path.join(building, ref.relative)).then(() => true, () => false))
      if (!there) lost.add(sampleKey(ref))
    }
  }
  if (lost.size > missing) throw httpError(500, `${lost.size - missing} samples didn't link up, so the load was stopped. Nothing was changed.`)
}

function summary(plan, target) {
  return {
    folder: target,
    name: plan.folderName,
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
