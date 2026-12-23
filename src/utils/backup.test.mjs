import assert from 'node:assert/strict'
import { test } from 'node:test'
import { backupState } from './backup.js'
import { describeSet, newerOnDrive } from './comparison.js'

const sets = [{ id: 'a' }, { id: 'b' }]
const state = (copies) => backupState({ sets, copies })

test('says whether a project is backed up', () => {
  assert.equal(state(null), null)
  assert.equal(state([]), 'none')
  assert.equal(state([{ setId: '', changed: false }]), 'done')
  assert.equal(state([{ setId: '', changed: true }]), 'changed')
  assert.equal(state([{ setId: 'a', changed: false }]), 'partly')
  assert.equal(state([{ setId: 'a', changed: false }, { setId: 'b', changed: false }]), 'done')
  assert.equal(state([{ setId: 'a', changed: false }, { setId: 'b', changed: true }]), 'changed')
})

test('describes what changed in a set', () => {
  const none = { added: [], removed: [] }
  const set = { name: 'song', savedOnMac: 1, savedOnDrive: 2, tempo: null, tracks: none, plugins: none, samples: none }
  assert.deepEqual(describeSet(set), ['Edited, with the same tempo, tracks, plugins and samples'])
  assert.deepEqual(describeSet({ ...set, tempo: { from: 81, to: 90 }, tracks: { added: ['Bass', 'Pad'], removed: ['Kick'] } }), [
    'Tempo: 81 to 90 BPM',
    'Added tracks: Bass, Pad',
    'Removed tracks: Kick',
  ])
  assert.deepEqual(newerOnDrive({ sets: { changed: [set, { ...set, savedOnMac: 3 }] } }), ['song'])
})
