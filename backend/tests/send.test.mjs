import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { before, test } from 'node:test'
import { gunzipSync, gzipSync } from 'node:zlib'
import { drive, mac, newRef, oldRef, put, putSet, setXml } from './fixtures.mjs'
import config from '../src/config/config.mjs'
import { toDrive, toMacBook } from '../src/load/directions.mjs'
import { loadProject } from '../src/load/loadProject.mjs'
import { setCleanFolder } from '../src/send/cleanFolder.mjs'
import { compareCopy, updateChoice } from '../src/send/compareCopy.mjs'
import { listMac } from '../src/routes/mac.mjs'
import { getArchive } from '../src/sync/archive.mjs'
import { setArchived } from '../src/sync/setArchived.mjs'
import { sampleRefs } from '../src/sync/setXml.mjs'
import { syncDrive } from '../src/sync/syncDrive.mjs'

const quiet = () => {}
const clean = path.join(drive, 'Clean')
const everyFile = (folder) =>
  fs.readdirSync(folder, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => {
    const file = path.join(e.parentPath, e.name)
    return `${path.relative(folder, file)} ${fs.statSync(file).size} ${fs.statSync(file).mtimeMs}`
  }).sort()
const oldFiles = () => everyFile(drive).filter((line) => !line.startsWith('Clean/'))
const onMac = async (name) => (await listMac()).projects.find((entry) => entry.name === name)
const refsOf = (file) => sampleRefs(gunzipSync(fs.readFileSync(file)).toString())
const send = async (name, choice = {}) => loadProject(toDrive(), { projectId: (await onMac(name)).id, setId: '', ...choice }, quiet)
const update = async (name, copy) => loadProject(toDrive(), await updateChoice((await onMac(name)).id, copy), quiet)
const compare = async (name, copy) => compareCopy((await onMac(name)).id, copy)

// Saves a set on the Mac as Live would: new contents, a later date.
function saveOnMac(relative, parts, minutes) {
  const file = path.join(mac, relative)
  fs.mkdirSync(path.join(path.dirname(file), 'Ableton Project Info'), { recursive: true })
  fs.writeFileSync(file, gzipSync(setXml(parts)))
  const when = new Date(Date.now() + minutes * 60_000)
  fs.utimesSync(file, when, when)
}

const kick = newRef({ relative: 'Samples/Recorded/Kick.wav', saved: '/x/Kick.wav', content: 'kick audio' })
let untouched

before(async () => {
  put('Old/song Project/Samples/Recorded/Kick.wav', 'kick audio')
  putSet('Old/song Project/song.als', { heard: [kick] })
  putSet('Old/song Project/other.als', {})
  untouched = oldFiles()
  await syncDrive(quiet)
  const [{ id }] = (await getArchive()).projects
  await loadProject(toMacBook(), { projectId: id, setId: '', into: 'Beats/' }, quiet)
})

test('only a new or empty folder on the drive can be the clean folder', async () => {
  await assert.rejects(send('song'), /Pick a clean folder/)
  await assert.rejects(setCleanFolder('Clean'), /full path/)
  await assert.rejects(setCleanFolder(drive), /not the one your old projects/)
  await assert.rejects(setCleanFolder(path.dirname(drive)), /not the one your old projects/)
  await assert.rejects(setCleanFolder(path.join(mac, 'Clean')), /not on your Mac/)
  await assert.rejects(setCleanFolder(path.join(drive, 'Old')), /already has other things/)
  await assert.rejects(setCleanFolder(path.join(drive, 'Old/song Project/Clean')), /is a project/)
  await assert.rejects(setCleanFolder(path.join(drive, 'Nope/Clean')), /Can't find/)
  assert.equal(config.cleanFolder, '')
  assert.deepEqual(oldFiles(), untouched)

  await setCleanFolder(clean)
  // Its own folder can be picked again.
  await setCleanFolder(clean)
  assert.equal(config.cleanFolder, clean)
})

test('lists what is on the Mac, where it was cloned from, and whether it is backed up', async () => {
  const song = await onMac('song')
  assert.equal(song.folder, 'Beats/song Project')
  assert.deepEqual(song.origin, { folder: 'Old/song Project', archived: false })
  assert.deepEqual(song.copies, [])

  const { id } = (await getArchive()).projects[0]
  await setArchived(id, true)
  assert.deepEqual((await onMac('song')).origin, { folder: 'Old/song Project', archived: true })
  await setArchived((await getArchive()).projects[0].id, false)
})

test('sends a project, linked to its new place, and says where it came from', async () => {
  const before = everyFile(mac)
  const result = await send('song')
  assert.equal(result.folder, path.join(clean, 'song Project'))
  const [ref] = refsOf(path.join(result.folder, 'song.als'))
  assert.equal(ref.path, path.join(clean, 'song Project/Samples/Recorded/Kick.wav'))
  assert.ok(fs.existsSync(ref.path))
  const note = fs.readFileSync(path.join(result.folder, 'Sent to drive.txt'), 'utf8')
  assert.match(note, /^From the Mac: Beats\/song Project$/m)
  assert.match(note, /^Cloned from: Old\/song Project$/m)
  assert.match(note, /^Original archived: no$/m)
  assert.ok(!fs.existsSync(path.join(result.folder, 'Loaded from drive.txt')))

  const [copy] = (await onMac('song')).copies
  assert.equal(copy.changed, false)
  assert.deepEqual(await compare('song', 'song Project'), {
    same: true,
    sets: { added: [], changed: [], removed: [] },
    files: { added: [], changed: [], removed: [] },
  })
  assert.deepEqual(everyFile(mac), before)
  assert.deepEqual(oldFiles(), untouched)
})

test('sending again makes a second copy instead of replacing the first', async () => {
  const first = everyFile(path.join(clean, 'song Project'))
  const again = await send('song')
  assert.equal(again.name, 'song (2) Project')
  assert.deepEqual(everyFile(path.join(clean, 'song Project')), first)
  fs.rmSync(again.folder, { recursive: true })
})

test("a set that was only saved again isn't a difference", async () => {
  saveOnMac('Beats/song Project/song.als', { heard: [kick], takes: [newRef({ relative: 'Samples/Recorded/Take.wav', content: 'take' })] }, 5)
  assert.equal((await onMac('song')).copies[0].changed, true)
  assert.equal((await compare('song', 'song Project')).same, true)
})

test('explains what changed, then updates the drive and keeps the old version', async () => {
  // Dragged in from another folder on the Mac, not collected into the project.
  const outside = path.join(path.dirname(mac), 'Downloads/Hat.wav')
  fs.mkdirSync(path.dirname(outside), { recursive: true })
  fs.writeFileSync(outside, 'hat audio')
  const plugin = '<PluginDesc><Vst3PluginInfo Id="0"><Name Value="Pigments" /></Vst3PluginInfo></PluginDesc>'
  saveOnMac('Beats/song Project/song.als', { heard: [kick, newRef({ type: 0, saved: outside, content: 'hat audio' })], plugin }, 10)
  saveOnMac('Beats/song Project/new idea.als', {}, 10)
  fs.rmSync(path.join(mac, 'Beats/song Project/other.als'))
  // Same size, so only its date and contents give it away.
  const recording = path.join(mac, 'Beats/song Project/Samples/Recorded/Kick.wav')
  fs.writeFileSync(recording, 'KICK audio')
  fs.utimesSync(recording, new Date(), new Date(Date.now() + 60_000))

  const { same, sets, files } = await compare('song', 'song Project')
  assert.equal(same, false)
  assert.deepEqual([sets.added, sets.removed], [['new idea'], ['other']])
  const [song] = sets.changed
  assert.equal(song.name, 'song')
  assert.ok(song.savedOnMac > song.savedOnDrive)
  assert.equal(song.tempo, null)
  assert.deepEqual(song.plugins, { added: ['Pigments (VST3)'], removed: [] })
  assert.deepEqual(song.samples, { added: ['Hat.wav'], removed: [] })
  assert.deepEqual(files, { added: ['Samples/Imported/Hat.wav'], changed: ['Samples/Recorded/Kick.wav'], removed: [] })

  const before = everyFile(path.join(clean, 'song Project'))
  const result = await update('song', 'song Project')
  assert.equal(result.folder, path.join(clean, 'song Project'))
  assert.equal(path.dirname(result.older), path.join(clean, 'Older versions'))
  assert.deepEqual(everyFile(result.older), before)
  assert.equal((await compare('song', 'song Project')).same, true)
  assert.equal((await onMac('song')).copies.length, 1)
  assert.deepEqual(oldFiles(), untouched)
})

test('a failed update leaves the drive as it was', async () => {
  const before = everyFile(clean)
  const wanted = await updateChoice((await onMac('song')).id, 'song Project')
  const { rename } = fs.promises
  fs.promises.rename = (from, to) => (path.basename(from).startsWith('.sending-') ? Promise.reject(new Error('unplugged')) : rename(from, to))
  await assert.rejects(loadProject(toDrive(), wanted, quiet), /unplugged/)
  fs.promises.rename = rename
  assert.deepEqual(everyFile(clean), before)
})

test('one set sent under a new name is updated as that set', async () => {
  const song = await onMac('song')
  const setId = song.sets.find((set) => set.name === 'new idea').id
  await send('song', { setId, name: 'Money', into: 'Finished' })
  const find = async () => (await onMac('song')).copies.find((copy) => copy.folder === 'Finished/Money Project')
  assert.deepEqual([(await find()).set, (await find()).changed], ['new idea', false])
  assert.equal((await compare('song', 'Finished/Money Project')).same, true)

  saveOnMac('Beats/song Project/new idea.als', { heard: [kick] }, 20)
  assert.equal((await find()).changed, true)
  const result = await update('song', 'Finished/Money Project')
  assert.deepEqual(fs.readdirSync(result.folder).filter((name) => name.endsWith('.als')), ['Money.als'])
  assert.equal((await find()).changed, false)
})

test('older versions are all kept until settings.json says how many', async () => {
  const older = path.join(clean, 'Older versions')
  const names = () => fs.readdirSync(older).filter((name) => name.startsWith('song Project')).sort()
  let result
  for (let i = 1; i < 4; i += 1) {
    saveOnMac('Beats/song Project/song.als', { heard: [kick] }, 30 + i * 10)
    result = await update('song', 'song Project')
    assert.equal(result.olderRemoved, 0)
  }
  assert.equal(names().length, 4)
  // Same name, but from another project: never touched.
  const stranger = path.join(older, 'song Project, until 2020-01-01')
  fs.mkdirSync(stranger)
  fs.writeFileSync(path.join(stranger, 'Sent to drive.txt'), 'From the Mac: Elsewhere/song Project\n')

  config.keepOlderVersions = 2
  try {
    saveOnMac('Beats/song Project/song.als', { heard: [kick] }, 80)
    result = await update('song', 'song Project')
    assert.equal(result.olderRemoved, 3)
    assert.ok(fs.existsSync(result.older))
    assert.deepEqual(names().map((name) => name.match(/\((\d+)\)$/)?.[1] ?? 'first'), ['first', '4', '5'])
    assert.ok(fs.existsSync(stranger))
    assert.ok(fs.existsSync(path.join(clean, 'Finished/Money Project')))

    // The next one still counts as the newest.
    saveOnMac('Beats/song Project/song.als', { heard: [kick] }, 90)
    assert.match((await update('song', 'song Project')).older, /\(6\)$/)
  } finally {
    config.keepOlderVersions = Infinity
  }
})

test('older versions never count as backups, even after their folder is renamed', async () => {
  const count = (await onMac('song')).copies.length
  config.olderVersionsFolder = 'Past'
  assert.equal((await onMac('song')).copies.length, count)
  config.olderVersionsFolder = 'Older versions'
})

test('a clean folder typed in settings.json gets the same checks', async () => {
  config.cleanFolder = path.join(drive, 'Old')
  await assert.rejects(send('song'), /already has other things/)
  const listed = await listMac()
  assert.equal(listed.connected, false)
  assert.match(listed.cleanProblem, /already has other things/)
  config.cleanFolder = path.join(drive, 'Clean 2')
  assert.equal((await listMac()).connected, true)
  await send('song')
  assert.ok(fs.existsSync(path.join(drive, 'Clean 2/About this folder.txt')))
  fs.rmSync(path.join(drive, 'Clean 2'), { recursive: true })
  config.cleanFolder = clean
  assert.deepEqual(oldFiles(), untouched)
})

test('sends Live 10 sets too', async () => {
  fs.mkdirSync(path.join(mac, 'ten Project/Samples/Imported'), { recursive: true })
  fs.writeFileSync(path.join(mac, 'ten Project/Samples/Imported/Tom.wav'), 'tom audio')
  const bass = path.join(path.dirname(mac), 'Downloads/Bass.wav')
  fs.writeFileSync(bass, 'bass audio')
  saveOnMac('ten Project/ten.als', {
    heard: [
      oldRef({ relative: ['Samples', 'Imported'], hint: ['x'], name: 'Tom.wav', content: 'tom audio' }),
      oldRef({ type: 0, hint: path.dirname(bass).split('/').filter(Boolean), name: 'Bass.wav', content: 'bass audio' }),
    ],
  }, 0)
  assert.equal((await onMac('ten')).origin, null)
  const result = await send('ten')
  assert.deepEqual(result.missing, [])
  assert.deepEqual(refsOf(result.sets[0].file).map((ref) => ref.relative), ['Samples/Imported/Tom.wav', 'Samples/Imported/Bass.wav'])
  assert.equal((await compare('ten', 'ten Project')).same, true)
})

test('nothing can be sent outside the clean folder, or over what it keeps', async () => {
  await assert.rejects(send('song', { into: '../Old' }), /Pick a folder inside/)
  await assert.rejects(send('song', { into: 'Older versions/' }), /Pick another folder/)
  await assert.rejects(update('song', '../Old/song Project'), /isn't on the drive anymore/)
  await assert.rejects(update('song', 'ten Project'), /isn't on the drive anymore/)
  assert.ok(!fs.readdirSync(clean).some((name) => name.startsWith('.sending-')))
  assert.deepEqual(oldFiles(), untouched)
})

test("the drive's own list never includes the clean folder", async () => {
  await syncDrive(quiet)
  const { projects, audio } = await getArchive()
  assert.deepEqual(projects.map((project) => project.folder), ['Old/song Project'])
  assert.ok(!audio.some(([file]) => file.startsWith('Clean/')))
})
