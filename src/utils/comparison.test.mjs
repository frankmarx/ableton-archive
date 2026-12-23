import assert from 'node:assert/strict'
import { test } from 'node:test'
import { describeSet, newerOnDrive } from './comparison.js'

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
