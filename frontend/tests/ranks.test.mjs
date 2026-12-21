import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { load } from './bundle.mjs'

const { RANKS, STEPS, stepAfter, stepOf } = await load(`export * from './utils/ranks.js'`)

test('each rank goes from division 5 to 1 and the Challenger has only the points', () => {
  assert.equal(STEPS.length, (RANKS.length - 1) * 5 + 1)
  assert.deepEqual(STEPS.slice(0, 6).map(s => s.name), ['Never Lucky 5', 'Never Lucky 4', 'Never Lucky 3', 'Never Lucky 2', 'Never Lucky 1', 'Lucky Never 5'])
  assert.equal(stepOf(0).name, 'Never Lucky 5')
  assert.equal(stepOf(59).name, 'Never Lucky 5')
  assert.equal(stepOf(60).name, 'Never Lucky 4')
  assert.equal(stepOf(1199).name, 'Lucky 1')
  assert.equal(stepAfter(stepOf(1199)).name, 'Challenger')
  assert.equal(stepOf(9000).division, null)
  assert.equal(stepAfter(stepOf(9000)), undefined)
})

test('the steps start at whole points, each one longer than those of the rank below', () => {
  assert.ok(STEPS.every(s => Number.isInteger(s.from)))
  const sizes = STEPS.slice(1).map((s, i) => s.from - STEPS[i].from)
  assert.ok(sizes.every((size, i) => !i || size >= sizes[i - 1]))
})

test('the ranks are the ones of the server', () => {
  const java = readFileSync(new URL('../../backend/src/main/java/com/neverlucky/login/model/Rank.java', import.meta.url), 'utf8')
  assert.deepEqual([...java.matchAll(/([A-Z_]+)\((\d+)\)/g)].map(([, id, from]) => [id, Number(from)]), RANKS.map(r => [r.id, r.from]))
})
