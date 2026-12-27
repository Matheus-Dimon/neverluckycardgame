import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { CUES } from '../src/choreography/cues/index.js'
import { problemsOf, problemsOfAll } from '../src/choreography/schema.js'
import { resolveMove } from '../src/choreography/resolver.js'

const source = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8')

test('every score is sound', () => {
  assert.ok(Object.keys(CUES).length > 10)
  assert.deepEqual(problemsOfAll(CUES), [])
})

test('the schema refuses a broken score', () => {
  assert.ok(problemsOf({ id: 'attack.x', impactMs: 500, totalMs: 300, tracks: {} }).length > 0)
  assert.ok(problemsOf({ id: 'attack.x', impactMs: 100, totalMs: 300, tracks: { card: [{ at: 250, dur: 100, op: 'lunge' }] } }).length > 0)
  assert.ok(problemsOf({ id: 'attack.x', impactMs: 100, totalMs: 300, tracks: { screen: [] } }).length > 0)
  assert.deepEqual(problemsOf({ id: 'attack.x', impactMs: 100, totalMs: 300, tracks: { card: [{ at: 0, dur: 300, op: 'lunge' }] } }), [])
})

test('each move finds its score, and the plain one when nothing more specific exists', () => {
  assert.equal(resolveMove({}), 'attack.melee')
  assert.equal(resolveMove({ holo: { kind: 'melee' } }), 'attack.melee-holo')
  assert.equal(resolveMove({ projectile: 'arrow' }), 'attack.shot-arrow')
  assert.equal(resolveMove({ projectile: 'nothing-like-it' }), 'attack.shot-spark')
  assert.equal(resolveMove({ projectile: 'healglow' }), 'heal.unit')
  assert.equal(resolveMove({ heroPowerEffect: 'strike' }), 'power.headbutt')
  assert.equal(resolveMove({ heroPowerEffect: 'double_shot' }), 'power.bow')
  assert.equal(resolveMove({ heroPowerEffect: 'damage', heroCast: { school: 'fire' } }), 'power.holo')
})

// The durations of a fight are written in the scores only (choreography/cues)
test('the moves take their durations from the scores', () => {
  const moves = source('utils/combatAnimation.js')
  const builders = moves.slice(moves.indexOf('export function attackAnimation'), moves.indexOf('export function opponentAnimation'))
  assert.ok(builders.length > 500 && !/duration:\s*\d/.test(builders), 'a move with a written duration')
  assert.match(moves, /duration: paramOf\('entry\.land', 'settle'\)/)
  for (const name of ['LAUNCH', 'CAST_MS', 'duration: 300', 'duration: 720', 'duration: 800', 'duration: 1000']) assert.ok(!moves.includes(name), name)
  const layer = source('components/AnimationLayer.jsx')
  assert.ok(!/setTimeout|\b\d{3,}\b/.test(layer), 'AnimationLayer keeps a time of its own')
  const board = source('hooks/useBoardFX.js')
  for (const name of ['CRUMBLE_AT = 0', 'LANDING = 0', 'SPELL_DAMAGE_RANGED: 0.']) assert.ok(!board.includes(name), name)
})

test('the studio is only in its own build', () => {
  assert.match(source('studio/flag.js'), /import\.meta\.env\.MODE === 'studio'/)
  assert.match(source('main.jsx'), /if \(STUDIO\) import\('\.\/studio\/mount\.jsx'\)/)
})
