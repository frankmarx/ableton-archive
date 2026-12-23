import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addressProblem, contentsOf, nameProblem, splitAddress, toAddress, upFrom } from './saveAddress.js'

const folders = [
  { path: 'Beats', project: false },
  { path: 'Beats/Old', project: false },
  { path: 'Jan23 Project', project: true },
  { path: 'Live', project: false },
]

test('a trailing slash is a folder, the rest is a new name', () => {
  assert.deepEqual(splitAddress('Beats/New'), { at: 'Beats/', name: 'New' })
  assert.deepEqual(splitAddress('Beats/'), { at: 'Beats/', name: '' })
  assert.deepEqual(['Beats/Old/', 'Beats/', 'Beats/New', ''].map(upFrom), ['Beats/', '', '', ''])
})

test('shows folders, then projects', () => {
  assert.deepEqual(contentsOf(folders, '').map((entry) => entry.path), ['Beats', 'Live', 'Jan23 Project'])
  assert.deepEqual(contentsOf(folders, 'beats/').map((entry) => entry.path), ['Beats/Old'])
})

test('says when a name is taken', () => {
  for (const fine of ['', 'Beats/', 'Beats/New', 'New/', 'New/Newer', 'Jan23']) assert.equal(addressProblem(folders, fine), '')
  assert.equal(addressProblem(folders, 'Beats/old'), 'old already exists here.')
  assert.equal(addressProblem(folders, 'Jan23 Project'), 'Jan23 Project already exists here.')
  assert.equal(addressProblem(folders, 'Jan23 Project/Samples/'), 'Jan23 Project already exists here.')
})

test('takes a pasted full path', () => {
  assert.equal(toAddress('/Users/me/Projects/Beats/New', '/Users/me/Projects'), 'Beats/New')
  assert.equal(toAddress('/Users/me/Projects', '/Users/me/Projects'), '')
  assert.equal(toAddress('Beats//New', '/Users/me/Projects'), 'Beats/New')
})

test('checks a new name', () => {
  for (const fine of ['', 'Jan 24', 'A.B']) assert.equal(nameProblem(folders, '', fine), '')
  assert.equal(nameProblem(folders, '', 'jan23'), 'jan23 already exists here.')
  assert.equal(nameProblem(folders, '', 'Jan23 Project'), 'Jan23 Project already exists here.')
  assert.equal(nameProblem(folders, 'Beats/', 'Jan23'), '')
  for (const bad of ['a/b', 'a:b', '.a']) assert.match(nameProblem(folders, '', bad), /can't have/)
})
