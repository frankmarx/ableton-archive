import assert from 'node:assert/strict'
import { test } from 'node:test'
import { landing, nestedIn, openDirectory, within } from './directories.js'

const project = (folder, more = {}) => ({ id: folder, name: folder.split('/').pop(), folder, size: 10, modified: 1, sets: [{}], within: null, ...more })
const projects = [
  project('Ableton/Projects/Gus/One Project', { modified: 5 }),
  project('Ableton/Projects/Gus/EP/Two Project', { sets: [{}, {}] }),
  project('Ableton/Projects/New/Ableton Projects/Beats/Three Project'),
  project('Ableton/Projects/New/Ableton Projects/Sketches/Four Project'),
  project('Ableton/Projects/New/Ableton Projects/Sketches/Four Project/Inner Project', { within: 'Four' }),
  project('Ableton/Projects/New York Project'),
]

test('starts where the folders first branch', () => {
  const top = openDirectory(projects, '')
  assert.equal(top.path, 'Ableton/Projects')
  assert.deepEqual(top.directories.map((entry) => entry.name), ['Gus', 'New'])
  assert.deepEqual(top.projects.map((entry) => entry.name), ['New York Project'])
})

test('totals cover everything below a directory', () => {
  const gus = openDirectory(projects, '').directories[0]
  assert.deepEqual([gus.projects, gus.sets, gus.size, gus.modified], [2, 3, 20, 5])
})

test('skips a folder that only leads to one other', () => {
  assert.equal(landing(projects, 'Ableton/Projects/New'), 'Ableton/Projects/New/Ableton Projects')
  assert.equal(landing(projects, 'Ableton/Projects/Gus'), 'Ableton/Projects/Gus')
})

test('a nested project shows inside its parent, not beside it', () => {
  const sketches = openDirectory(projects, 'Ableton/Projects/New/Ableton Projects/Sketches')
  assert.deepEqual(sketches.projects.map((entry) => entry.name), ['Four Project'])
  assert.deepEqual(nestedIn(projects, sketches.projects[0]).map((entry) => entry.name), ['Inner Project'])
})

test('similar names stay separate', () => {
  assert.equal(within(projects, 'Ableton/Projects/New').length, 3)
})
