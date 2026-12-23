// Puts each drive's music on the other one. Only adds files: anything already
// there is left alone, and nothing is ever deleted. Safe to stop and run
// again; it carries on where it stopped.

import fs from 'node:fs/promises'
import path from 'node:path'

// drives.json, beside this file: { "main": "/Volumes/...", "old": "/Volumes/..." }
// main = the music folder on the drive in use. old = the older drive, with
// "Ableton Projects" and "Audio" folders. See drives.example.json.
const settings = process.env.DRIVES ?? path.join(import.meta.dirname, 'drives.json')
const drives = await fs.readFile(settings, 'utf8').then(JSON.parse, () => null)
if (!drives?.main || !drives?.old) {
  console.log(`Copy drives.example.json to drives.json, and put your two drives in it.`)
  process.exit(1)
}
const { main: MAIN, old: OLD } = drives
const FROM_OLD = 'Old Drive'
// "/Volumes/Blue/Music" is copied to a folder called "Blue Music".
const MAIN_COPY = MAIN.split('/').filter((name) => name && name !== 'Volumes').join(' ')

const JOBS = [
  // First, because the main drive has the current projects.
  { name: 'Main drive to old drive', from: MAIN, to: `${OLD}/${MAIN_COPY}`, skip: FROM_OLD },
  { name: 'Old projects to main drive', from: `${OLD}/Ableton Projects`, to: `${MAIN}/${FROM_OLD}/Ableton Projects` },
  { name: 'Old audio to main drive', from: `${OLD}/Audio`, to: `${MAIN}/${FROM_OLD}/Audio` },
]

const isJunk = (name) => name === '.DS_Store' || name.startsWith('._') || name.endsWith('.copying')
const gb = (bytes) => `${(bytes / 1e9).toFixed(1)} GB`
const LOST = ['EIO', 'ENXIO', 'ENODEV', 'ENOSPC', 'EROFS']
const problems = []

async function list(root, skip) {
  const files = []
  async function look(folder) {
    let entries
    try {
      entries = await fs.readdir(path.join(root, folder), { withFileTypes: true })
    } catch (error) {
      if (!folder) throw error
      problems.push(`${path.join(root, folder)}: ${error.message}`)
      return
    }
    for (const entry of entries) {
      const relative = path.join(folder, entry.name)
      if (isJunk(entry.name) || relative === skip) continue
      if (entry.isDirectory()) await look(relative)
      else if (entry.isFile()) files.push(relative)
    }
  }
  await look('')
  return files
}

async function copy(from, to) {
  const source = await fs.stat(from)
  const there = await fs.stat(to).catch(() => null)
  if (there) {
    if (there.size !== source.size) problems.push(`${to}: already there with a different size, so it was left alone`)
    return source.size
  }
  await fs.mkdir(path.dirname(to), { recursive: true })
  // Built under another name, so a half copy never looks like a whole one.
  await fs.copyFile(from, `${to}.copying`)
  if ((await fs.stat(`${to}.copying`)).size !== source.size) throw new Error("didn't copy completely")
  await fs.utimes(`${to}.copying`, source.atime, source.mtime)
  await fs.rename(`${to}.copying`, to)
  return source.size
}

for (const drive of [MAIN, OLD]) {
  if (!(await fs.stat(drive).catch(() => null))) {
    console.log(`Can't find ${drive}. Plug in both drives, then open this again.`)
    process.exit(1)
  }
}

for (const [i, job] of JOBS.entries()) {
  console.log(`\n${i + 1} of ${JOBS.length}: ${job.name}`)
  process.stdout.write('  Listing files...')
  const files = await list(job.from, job.skip)
  let bytes = 0
  let shown = 0
  for (const [n, file] of files.entries()) {
    try {
      bytes += await copy(path.join(job.from, file), path.join(job.to, file))
    } catch (error) {
      if (LOST.includes(error.code)) {
        console.log(`\n\nStopped: ${error.message}\nCheck both drives are plugged in, then open this again to carry on.`)
        process.exit(1)
      }
      problems.push(`${path.join(job.from, file)}: ${error.message}`)
    }
    if (Date.now() - shown > 500 || n === files.length - 1) {
      shown = Date.now()
      process.stdout.write(`\r  ${(n + 1).toLocaleString('en-US')} of ${files.length.toLocaleString('en-US')} files, ${gb(bytes)}      `)
    }
  }
}

console.log(`\n\n${problems.length ? `Finished, but ${problems.length} files need a look:` : 'All done. Your projects and audio are on both drives.'}`)
for (const problem of problems.slice(0, 40)) console.log(`- ${problem}`)
process.exit(problems.length ? 2 : 0)
