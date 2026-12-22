import test from 'node:test'
import assert from 'node:assert/strict'
import { Container, Texture } from 'pixi.js'
import { load } from './bundle.mjs'

// The light of the powers without a browser: the scene of Pixi works without a GPU, and the ticker
// is turned by hand (50 ms a step)
globalThis.window ??= { innerWidth: 1366, innerHeight: 768 }
const { spellFX, quality } = await load(`export { spellFX } from './components/SpellFX.js'; export { quality } from './utils/quality.js'`)
const steps = new Set()
spellFX.app = { ticker: { add: (fn) => steps.add(fn), remove: (fn) => steps.delete(fn) }, screen: { width: 1366, height: 768 } }
spellFX.layer = new Container()
spellFX.textures = Object.fromEntries(['glow', 'spark', 'flake', 'leaf', 'beam', 'pixel'].map(shape => [shape, Texture.WHITE]))
spellFX.setLook('player1', 'skin_guerreiro_solar', 'LEGENDARY')
const run = (seconds) => {
  for (let t = 0; t < seconds; t += 0.05) {
    spellFX.tick({ deltaMS: 50 })
    for (const step of [...steps]) step({ deltaMS: 50 })
  }
}
const impact = () => spellFX.impact('player1', 600, 400)

test('the light of the powers keeps no more particles than the quality level allows', () => {
  for (const [level, ceiling] of [[0, 1100], [1, 800], [2, 500]]) {
    quality.level = level
    for (let i = 0; i < 12; i++) impact()
    assert.equal(spellFX.parts.length, ceiling, `level ${level}`)
    run(4)
    assert.equal(spellFX.parts.length, 0)
  }
  // One power at full strength fits under the lowest ceiling: only many at once meet it
  quality.level = 2
  impact()
  assert.ok(spellFX.parts.length > 150 && spellFX.parts.length < 500, String(spellFX.parts.length))
  run(4)
  quality.level = 0
})

test('a particle that dies leaves the canvas and lends its sprite to the next one', () => {
  impact()
  const used = spellFX.parts.map(p => p.sprite)
  run(4)
  assert.equal(spellFX.layer.children.length, 0, 'nothing lit: the canvas can sleep (CombatFX: sleepWhenIdle)')
  assert.ok(used.every(sprite => !sprite.destroyed && spellFX.free.includes(sprite)))
  impact()
  const kept = new Set(used)
  assert.ok(spellFX.parts.every(p => kept.has(p.sprite)), 'a new sprite while old ones waited')
  run(4)
})

test('rings and tints keep their drawings for the next ones, wiped and in place', () => {
  impact()
  const lit = new Set(spellFX.parts.map(p => p.sprite))
  const drawings = spellFX.layer.children.filter(child => !lit.has(child))
  assert.equal(drawings.length, 3) // two rings and the tint over the screen
  run(4)
  assert.ok(drawings.every(g => !g.destroyed && spellFX.spare.includes(g)))
  impact()
  const tint = spellFX.layer.children[0]
  assert.ok(drawings.includes(tint), 'a new drawing while old ones waited')
  assert.deepEqual([tint.position.x, tint.position.y, tint.alpha > 0], [0, 0, true])
  run(4)
})
