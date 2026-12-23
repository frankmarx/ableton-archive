import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { drive, mac } from './fixtures.mjs'
import config, { settingsFile } from '../src/config/config.mjs'
import { DEFAULTS, resolveSettings, shorten } from '../src/config/settings.mjs'
import { setMacFolder } from '../src/load/macFolder.mjs'

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const read = (raw) => resolveSettings(raw, '/Users/me')

test('folders are inside the named drive, unless they are full paths', () => {
  const found = read({ driveName: 'Loud', driveFolder: 'Old/Music', cleanFolder: 'Clean' })
  assert.equal(found.driveFolder, '/Volumes/Loud/Old/Music')
  assert.equal(found.cleanFolder, '/Volumes/Loud/Clean')
  assert.equal(found.macFolder, '/Users/me/Music/Ableton/Ableton Projects')
  assert.equal(read({ driveName: 'Loud', driveFolder: '' }).driveFolder, '/Volumes/Loud')
  assert.equal(read({ driveFolder: '/Volumes/Other/x' }).driveFolder, '/Volumes/Other/x')
  assert.equal(read({}).cleanFolder, '')
  assert.equal(read({}).keepOlderVersions, Infinity)
  assert.equal(read({ keepOlderVersions: 3 }).keepOlderVersions, 3)
})

test('the example file is the defaults', () => {
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(repo, 'settings.example.json'), 'utf8')), DEFAULTS)
})

test('says what is wrong instead of guessing', () => {
  for (const [raw, message] of [
    [{ drivName: 'x' }, /"drivName".*isn't a setting/],
    [{ driveName: 'a/b' }, /driveName/],
    [{ driveFolder: '../x' }, /can't have \.\./],
    [{ macFolder: 'Music' }, /start with/],
    [{ olderVersionsFolder: 'a/b' }, /folder name/],
    [{ keepOlderVersions: 0 }, /1 or more/],
    [{ keepOlderVersions: '3' }, /1 or more/],
    [{ keepFreeGB: 'lots' }, /has to be a number/],
  ]) assert.throws(() => read(raw), message)
})

test('paths are written short, so a renamed drive is one line to change', () => {
  assert.equal(shorten('driveFolder', '/Volumes/Loud/Music', 'Loud', '/Users/me'), 'Music')
  assert.equal(shorten('driveFolder', '/Volumes/Loud', 'Loud', '/Users/me'), '')
  assert.equal(shorten('cleanFolder', '/Volumes/Louder/Clean', 'Loud', '/Users/me'), '/Volumes/Louder/Clean')
  assert.equal(shorten('macFolder', '/Users/me/Beats', 'Loud', '/Users/me'), '~/Beats')
})

test("picking a folder in the app keeps the file's other settings", async () => {
  fs.mkdirSync(path.dirname(settingsFile), { recursive: true })
  fs.writeFileSync(settingsFile, JSON.stringify({ keepOlderVersions: 4 }))
  await assert.rejects(setMacFolder(path.join(drive, 'x')), /not on the drive/)
  await assert.rejects(setMacFolder(`${mac}/no/where`), /Can't find/)
  const next = `${mac} 2`
  await setMacFolder(next)
  assert.equal(config.macFolder, next)
  assert.deepEqual(JSON.parse(fs.readFileSync(settingsFile, 'utf8')), { keepOlderVersions: 4, macFolder: next })

  fs.writeFileSync(settingsFile, '{ oops')
  await assert.rejects(setMacFolder(mac), /can't be read/)
  assert.equal(fs.readFileSync(settingsFile, 'utf8'), '{ oops')
})

// A copy of just the config code, to run as someone's own install would.
test('folders picked before settings.json move into it, once', () => {
  const install = fs.mkdtempSync(path.join(os.tmpdir(), 'archive-install-'))
  try {
    for (const file of ['backend/src/config/config.mjs', 'backend/src/config/settings.mjs', 'backend/src/lib/httpError.mjs']) {
      fs.mkdirSync(path.join(install, path.dirname(file)), { recursive: true })
      fs.copyFileSync(path.join(repo, file), path.join(install, file))
    }
    fs.mkdirSync(path.join(install, 'data'))
    fs.writeFileSync(path.join(install, 'data/settings.json'), JSON.stringify({ driveFolder: '/Volumes/Loud/Music', cleanFolder: '/Volumes/Loud/Clean' }))
    fs.copyFileSync(path.join(repo, 'settings.example.json'), path.join(install, 'settings.json'))
    const env = { ...process.env, ARCHIVE_CONFIG: '' }
    const args = [path.join(install, 'backend/src/config/config.mjs')]
    execFileSync('node', args, { env })
    const file = path.join(install, 'settings.json')
    assert.deepEqual(JSON.parse(fs.readFileSync(file, 'utf8')), { ...DEFAULTS, driveName: 'Loud', cleanFolder: 'Clean' })
    assert.ok(!fs.existsSync(path.join(install, 'data/settings.json')))

    // It's made again if it's deleted.
    fs.rmSync(file)
    execFileSync('node', args, { env })
    assert.deepEqual(JSON.parse(fs.readFileSync(file, 'utf8')), DEFAULTS)

    // As TextEdit can leave it.
    fs.writeFileSync(file, '{ “driveName”: “Loud”, "driveFolder": "Music" }')
    execFileSync('node', args, { env })

    fs.writeFileSync(file, '{ "driveName": "Loud", }')
    const run = spawnSync('node', args, { env, encoding: 'utf8' })
    assert.equal(run.status, 1)
    assert.match(run.stderr, /missing comma or quote/)
    assert.equal(fs.readFileSync(file, 'utf8'), '{ "driveName": "Loud", }')
  } finally {
    fs.rmSync(install, { recursive: true })
  }
})
