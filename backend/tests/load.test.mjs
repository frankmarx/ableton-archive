import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { before, test } from 'node:test'
import { gunzipSync } from 'node:zlib'
import { drive, mac, newRef, oldRef, put, putSet } from './fixtures.mjs'
import { getArchive } from '../src/sync/archive.mjs'
import { syncDrive } from '../src/sync/syncDrive.mjs'
import { setArchived } from '../src/sync/setArchived.mjs'
import { listFolders, resolveFolder } from '../src/load/destination.mjs'
import { toMacBook } from '../src/load/directions.mjs'
import { loadProject } from '../src/load/loadProject.mjs'
import { sampleRefs } from '../src/sync/setXml.mjs'

const quiet = () => {}
const everyFile = (folder) =>
  fs.readdirSync(folder, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => {
    const file = path.join(e.parentPath, e.name)
    return `${path.relative(folder, file)} ${fs.statSync(file).size} ${fs.statSync(file).mtimeMs}`
  }).sort()
const project = async (name) => (await getArchive()).projects.find((entry) => entry.name === name)
const load = async (name, setName) => {
  const found = await project(name)
  return loadProject(toMacBook(), { projectId: found.id, setId: setName && found.sets.find((set) => set.name === setName).id }, quiet)
}
const refsOf = (file) => sampleRefs(gunzipSync(fs.readFileSync(file)).toString())

let untouched

before(async () => {
  const kick = put('Old/dance Project/Samples/Recorded/Kick.aif', 'kick audio')
  put('Old/dance Project/Samples/Recorded/Take 1.aif', 'an old take')
  const snare = put('Old/orc Project/Samples/Recorded/Snare $& "x".wav', 'snare audio')
  putSet('Old/orc Project/orc.als', {})
  putSet('Old/dance Project/dance.als', {
    heard: [
      newRef({ relative: 'Samples/Recorded/Kick.aif', saved: '/Users/old/dance Project/Samples/Recorded/Kick.aif', content: kick }),
      newRef({ type: 1, relative: '../orc Project/Samples/Recorded/Snare $& "x".wav', saved: '/Users/old/Sketches/orc Project/Samples/Recorded/Snare $& "x".wav', content: snare }),
      newRef({ type: 5, relative: 'Samples/Conga.aif', saved: '/Applications/Ableton Live 11 Standard.app/Conga.aif', pack: 'Core Library' }),
    ],
    takes: [newRef({ relative: 'Samples/Recorded/Take 1.aif', content: 'an old take' })],
    plugin: '<PluginDesc><Vst3PluginInfo Id="0"><Preset><Vst3Preset><Name Value="wrong" /></Vst3Preset></Preset><Name Value="Pigments" /></Vst3PluginInfo></PluginDesc>',
  })
  putSet('Old/dance Project/Need Me.als', { heard: [newRef({ relative: 'Samples/Recorded/Gone.wav', saved: '/x/Gone.wav', content: 'never found' })] })
  put('Old/dance Project/Backup/dance [2025-01-01 101010].als', 'not a real set')

  // Same name and size, different audio, and no checksum to settle it.
  put('Packs/A/Clap.wav', 'clap one')
  put('Packs/B/Clap.wav', 'clap two')
  put('Packs/Copy of B/Clap.wav', 'clap two')
  const unknown = newRef({ type: 0, saved: '/Users/old/B/Clap.wav', content: 'clap two' }).replace(/OriginalCrc Value="\d+"/, 'OriginalCrc Value="0"')
  putSet('Old/twins Project/twins.als', { heard: [unknown] })
  // The checksum picks the right one.
  putSet('Old/settled Project/settled.als', { heard: [newRef({ type: 0, saved: '/elsewhere/Clap.wav', content: 'clap one' })] })

  const tom = put('Live 10/ten Project/Samples/Imported/Tom.wav', 'tom audio')
  const bass = put('Audio/Bass.wav', 'bass audio')
  putSet('Live 10/ten Project/ten.als', {
    heard: [
      oldRef({ relative: ['Samples', 'Imported'], hint: ['Volumes', 'X', 'Samples', 'Imported'], name: 'Tom.wav', content: tom }),
      oldRef({ type: 1, relative: ['', '', 'Audio'], hint: ['Users', 'gusma', 'Audio'], name: 'Bass.wav', content: bass }),
    ],
  })
  putSet('Old/dance Project/inner Project/inner.als', {})

  untouched = everyFile(drive)
  await syncDrive(quiet)
})

test('lists projects with their sets, and says when one is inside another', async () => {
  const dance = await project('dance')
  assert.deepEqual(dance.sets.map((set) => set.name).sort(), ['Need Me', 'dance'])
  assert.equal((await project('inner')).within, 'dance')
  const set = dance.sets.find((entry) => entry.name === 'dance')
  assert.equal(set.tempo, 81)
  assert.deepEqual(set.tracks, ['Kick & Snare'])
  assert.deepEqual(set.plugins, [{ name: 'Pigments', format: 'VST3', tracks: ['Kick & Snare'] }])
  assert.equal(set.missing, 0)
  assert.equal(dance.sets.find((entry) => entry.name === 'Need Me').missing, 1)
})

test('loads one set with only the audio it plays, linked to its own folder', async () => {
  const result = await load('dance', 'dance')
  assert.equal(result.name, 'dance Project')
  assert.equal(result.takesLeftOut, 1)
  assert.deepEqual(result.missing, [])
  assert.equal(result.added, 1)
  const refs = refsOf(result.sets[0].file)
  assert.equal(refs.length, 3)
  for (const ref of refs.filter((entry) => !entry.pack)) {
    assert.equal(ref.relativeType, 3)
    assert.equal(ref.path, path.join(result.folder, ref.relative))
    assert.ok(fs.existsSync(ref.path), ref.path)
  }
  assert.ok(!fs.existsSync(path.join(result.folder, 'Samples/Recorded/Take 1.aif')))
  assert.ok(!fs.existsSync(path.join(result.folder, 'Need Me.als')))
  const xml = gunzipSync(fs.readFileSync(result.sets[0].file)).toString()
  assert.match(xml, /<TakeLanes><TakeLanes \/><AreTakeLanesFolded Value="true" \/><\/TakeLanes>/)
})

test('loading again never replaces the first copy', async () => {
  const result = await load('dance')
  assert.equal(result.name, 'dance (2) Project')
  assert.equal(result.sets.length, 2)
  assert.deepEqual(result.missing.map((sample) => sample.name), ['Gone.wav'])
  assert.ok(fs.existsSync(path.join(mac, 'dance Project')))
})

test('real lookalikes come along for review, plain copies do not', async () => {
  const result = await load('twins')
  assert.equal(result.review.length, 1)
  const [clap] = result.review
  assert.equal(clap.used.from, 'Packs/B/Clap.wav')
  assert.deepEqual(clap.others.map((other) => other.to), ['Samples/Needs Review/Clap ALT.wav'])
  assert.equal(fs.readFileSync(path.join(result.folder, clap.others[0].to), 'utf8'), 'clap one')
})

test("Ableton's checksum picks the right lookalike without asking", async () => {
  const result = await load('settled')
  assert.deepEqual(result.review, [])
  assert.equal(fs.readFileSync(path.join(result.folder, 'Samples/Imported/Clap.wav'), 'utf8'), 'clap one')
})

test('loads and relinks Live 10 sets', async () => {
  const result = await load('ten')
  assert.deepEqual(result.missing, [])
  const [tom, bass] = refsOf(result.sets[0].file)
  assert.equal(tom.relative, 'Samples/Imported/Tom.wav')
  assert.equal(bass.relative, 'Samples/Imported/Bass.wav')
  assert.equal(bass.path, path.join(result.folder, 'Samples/Imported/Bass.wav'))
})

test('nothing on the drive changes', () => {
  assert.deepEqual(everyFile(drive), untouched)
})

test('a second sync gives the same list', async () => {
  const first = JSON.stringify((await getArchive()).projects)
  await syncDrive(quiet)
  assert.ok(JSON.stringify((await getArchive()).projects) === first)
})

test('archiving only renames the folder, and borrowed samples are still found', async () => {
  const orc = await project('orc')
  const inside = everyFile(path.join(drive, orc.folder))
  await setArchived(orc.id, true)
  assert.ok(!fs.existsSync(path.join(drive, orc.folder)))
  assert.deepEqual(everyFile(path.join(drive, `${orc.folder} (archived)`)), inside)

  const result = await load('dance', 'dance')
  assert.deepEqual([result.missing, result.review], [[], []])
  const copy = await load('orc')
  assert.match(copy.name, /^orc Project$/)

  // The list it kept is the one a fresh sync would make.
  const kept = JSON.stringify((await getArchive()).projects)
  await syncDrive(quiet)
  assert.equal(JSON.stringify((await getArchive()).projects), kept)
})

test("an archived project can be put back, but never over another folder", async () => {
  const orc = await project('orc')
  fs.mkdirSync(path.join(drive, 'Old/orc Project'))
  await assert.rejects(setArchived(orc.id, false), /already a folder/)
  fs.rmdirSync(path.join(drive, 'Old/orc Project'))
  await setArchived(orc.id, false)
  await syncDrive(quiet)
  assert.deepEqual(everyFile(drive), untouched)
})

test('saves into a folder you pick or type, and never into a project', async () => {
  const { id } = await project('twins')
  const into = (folder) => loadProject(toMacBook(), { projectId: id, setId: '', into: folder }, quiet)
  const first = await into('Beats/Old ones')
  assert.equal(first.folder, path.join(mac, 'Beats/Old ones/twins Project'))
  assert.equal(refsOf(first.sets[0].file)[0].path, path.join(first.folder, 'Samples/Imported/Clap.wav'))
  assert.equal((await into(`${mac}/Beats/Old ones/`)).name, 'twins (2) Project')
  assert.deepEqual(await listFolders(mac).then((all) => all.filter((entry) => entry.path.startsWith('Beats'))), [
    { path: 'Beats', project: false },
    { path: 'Beats/Old ones', project: false },
    { path: 'Beats/Old ones/twins (2) Project', project: true },
    { path: 'Beats/Old ones/twins Project', project: true },
  ])

  await assert.rejects(resolveFolder('Beats/Old ones', mac), /^Error: Old ones already exists here\.$/)
  await assert.rejects(resolveFolder('Beats/Old ones/twins Project/', mac), /twins Project already exists here/)
  await assert.rejects(resolveFolder('Beats/Old ones/twins Project/Samples/New', mac), /twins Project already exists here/)
  assert.equal(await resolveFolder('Beats/Brand new/', mac), path.join(mac, 'Beats/Brand new'))
  for (const outside of ['..', '../elsewhere', '/tmp', '~', `${mac}-other`]) await assert.rejects(resolveFolder(outside, mac), /Pick a folder inside/)
  await assert.rejects(into('../elsewhere'), /Pick a folder inside/)
  assert.equal(await resolveFolder(' ', mac), mac)
})

test('a new name goes on the project and its set, but not on several sets', async () => {
  const dance = await project('dance')
  const rename = (setId, name) => loadProject(toMacBook(), { projectId: dance.id, setId, name }, quiet)
  const one = await rename(dance.sets.find((set) => set.name === 'dance').id, ' Money $& "x" ')
  assert.equal(one.folder, path.join(mac, 'Money $& "x" Project'))
  assert.equal(one.sets[0].file, path.join(one.folder, 'Money $& "x".als'))
  for (const ref of refsOf(one.sets[0].file).filter((entry) => !entry.pack)) assert.ok(fs.existsSync(ref.path), ref.path)
  assert.match(fs.readFileSync(path.join(one.folder, 'Loaded from drive.txt'), 'utf8'), /\(dance on the drive\)/)

  const all = await rename('', 'Everything Project')
  assert.equal(all.name, 'Everything Project')
  assert.deepEqual(fs.readdirSync(all.folder).filter((name) => name.endsWith('.als')).sort(), ['Need Me.als', 'dance.als'])
  await assert.rejects(rename('', '../out'), /can't have/)
})
