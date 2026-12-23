import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { gzipSync } from 'node:zlib'
import { drive, mac, newRef, put, setXml } from './fixtures.mjs'
import config from '../src/config/config.mjs'
import { listMac } from '../src/routes/mac.mjs'
import { backupState, whatToSend } from '../src/send/backupState.mjs'
import { setCleanFolder } from '../src/send/cleanFolder.mjs'
import { backupFolder, checkBackup, runBackup } from '../src/send/fullBackup.mjs'

const clean = path.join(drive, 'Clean')
const quiet = () => {}
const run = async (into = '', stopping = () => false) => runBackup(await backupFolder(into), quiet, stopping)
const states = async () => Object.fromEntries((await listMac()).projects.map((project) => [project.name, project.backup]))
const names = (list) => list.map((entry) => entry.name).sort()

function save(name, minutes = 0, parts = {}, set = name) {
  const file = path.join(mac, `${name} Project/${set}.als`)
  fs.mkdirSync(path.join(path.dirname(file), 'Ableton Project Info'), { recursive: true })
  fs.writeFileSync(file, gzipSync(setXml(parts)))
  const when = new Date(Date.now() + minutes * 60_000)
  fs.utimesSync(file, when, when)
}

test('says whether a project is backed up, and what would get it there', () => {
  const project = { sets: [{ id: 'a' }, { id: 'b' }] }
  const copy = (setId, changed, modified = 1) => ({ setId, changed, modified })
  const check = (copies, state, send) => {
    assert.equal(backupState(project, copies), state)
    assert.deepEqual(whatToSend(project, copies), send)
  }
  const [whole, old, older] = [copy('', false), copy('', true, 5), copy('', true, 2)]
  const [a, b, oldB] = [copy('a', false), copy('b', false), copy('b', true)]
  check([], 'none', [null])
  check([whole], 'done', [])
  check([old, whole], 'done', [])
  check([older, old], 'changed', [old])
  check([a], 'partly', [null])
  check([a, b], 'done', [])
  check([a, oldB], 'changed', [oldB])
  check([oldB], 'changed', [null])
})

test('backs up everything that needs it, into one folder', async () => {
  put('Old/keep.txt')
  for (const name of ['One', 'Two', 'Three']) save(name)
  save('Lost', 0, { heard: [newRef({ relative: 'Samples/Gone.wav', saved: '/x/Gone.wav', content: 'gone' })] })
  save('Broken')
  fs.writeFileSync(path.join(mac, 'Broken Project/Broken.als'), 'not a set')
  await assert.rejects(checkBackup(), /Pick a clean folder/)
  await setCleanFolder(clean)

  const check = await checkBackup()
  assert.deepEqual(names(check.projects), ['Lost', 'One', 'Three', 'Two'])
  assert.deepEqual(names(check.failed), ['Broken'])
  assert.equal(check.size, check.projects.reduce((sum, project) => sum + project.size, 0))
  assert.deepEqual(check.projects.find((project) => project.name === 'Lost').missing, ['Gone.wav'])
  assert.deepEqual(fs.readdirSync(clean), ['About this folder.txt'])

  // A new folder, which only exists from the second project on.
  const result = await run('My backup')
  assert.deepEqual(names(result.sent), ['Lost', 'One', 'Three', 'Two'])
  assert.deepEqual(names(result.failed), ['Broken'])
  assert.deepEqual(result.sent.find((project) => project.name === 'Lost').missing, ['Gone.wav'])
  assert.deepEqual(fs.readdirSync(path.join(clean, 'My backup')).sort(), ['Lost Project', 'One Project', 'Three Project', 'Two Project'])
  assert.deepEqual(await states(), { Broken: 'none', Lost: 'done', One: 'done', Three: 'done', Two: 'done' })
  assert.deepEqual((await run()).sent, [])
  assert.deepEqual(fs.readdirSync(path.join(drive, 'Old')), ['keep.txt'])
  fs.rmSync(path.join(mac, 'Broken Project'), { recursive: true })
})

test('updates out of date copies where they are, and keeps what they replace', async () => {
  save('One', 10)
  save('Four')
  assert.equal((await states()).One, 'changed')
  const { projects } = await checkBackup()
  assert.deepEqual(projects.map((project) => [project.name, project.updates]).sort(), [['Four', ''], ['One', 'My backup/One Project']])
  const { sent } = await run('Second/')
  assert.deepEqual(names(sent), ['Four', 'One'])
  assert.deepEqual(fs.readdirSync(path.join(clean, 'Second')), ['Four Project'])
  assert.equal(fs.readdirSync(path.join(clean, 'Older versions')).length, 1)
  assert.equal((await states()).One, 'done')
})

test('never puts an older save over a newer one', async () => {
  save('Two', -60)
  const { projects, newer } = await checkBackup()
  assert.deepEqual([projects, newer], [[], ['Two']])
  const before = fs.statSync(path.join(clean, 'My backup/Two Project/Two.als')).mtimeMs
  assert.deepEqual(await run(), { sent: [], failed: [], newer: ['Two'], left: 0 })
  assert.equal(fs.statSync(path.join(clean, 'My backup/Two Project/Two.als')).mtimeMs, before)
  save('Two', 20)
  await run()
})

test('stops between projects, and when the drive is gone', async () => {
  save('One', 30)
  save('Two', 30)
  save('Three', 30)
  let asked = 0
  const stopped = await run('', () => (asked += 1) > 1)
  assert.deepEqual([stopped.sent.length, stopped.left], [1, 2])

  const away = path.join(path.dirname(drive), 'unplugged')
  const into = await backupFolder('')
  const gone = await runBackup(into, ({ message }) => message.startsWith('1 of 2') && fs.existsSync(drive) && fs.renameSync(drive, away), () => false)
  fs.renameSync(away, drive)
  assert.deepEqual([gone.sent.length, gone.failed.length, gone.left], [0, 1, 1])
  assert.equal((await run()).sent.length, 2)
})

test('the folder is checked before anything starts', async () => {
  await assert.rejects(backupFolder('../Old'), /Pick a folder inside/)
  await assert.rejects(backupFolder('Older versions/'), /Pick another folder/)
  await assert.rejects(backupFolder('My backup'), /already exists/)
  config.keepFreeBytes = Infinity
  save('One', 40)
  assert.equal((await checkBackup()).fits, false)
  const { sent, failed } = await run()
  config.keepFreeBytes = 0
  assert.deepEqual([sent.length, failed.length], [0, 1])
  assert.match(failed[0].reason, /isn't enough room/)
})
