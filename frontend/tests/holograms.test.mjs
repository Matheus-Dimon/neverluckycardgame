import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { load } from './bundle.mjs'

const { GAITS } = await load(`export { GAITS } from './holograms/gaits.js'`)
const { CARD_OPTIONS, TOKENS } = await load(`export { CARD_OPTIONS, TOKENS } from './utils/cards.js'`)

/** The size of a drawing, from the header of its lossless WebP (VP8L: 14 bits of width - 1, then of height - 1). */
const size = (name) => { // a hero's picture, kept for the screens without holograms
  const webp = readFileSync(new URL(`../public/holo/${name}.webp`, import.meta.url))
  assert.equal(webp.toString('ascii', 12, 16), 'VP8L', `${name} is not a lossless WebP`)
  const bits = webp.readUInt32LE(21)
  return { w: ((bits & 0x3fff) + 1) / 2, h: ((bits >>> 14) & 0x3fff) + 1 }
}
const PORTRAIT = 224 // the height of what the portrait shows, in pixels

const model = await load(`
export { specOf, buildBody } from './holograms/model/build.js'
export { ROSTER } from './holograms/model/roster.js'
`)

test('every unit has a figure of its own, built from code', () => {
  const units = [...CARD_OPTIONS.P1, ...CARD_OPTIONS.P2, TOKENS.P1, TOKENS.P2].filter(c => c.kind !== 'spell')
  for (const card of units) assert.equal(model.specOf(card), card.id.slice(0, 6), card.id)
  // A unit the catalog does not know takes its side's recruit
  assert.equal(model.specOf({ id: 'p2_999_x' }), 'p2_t01')
})

test('a figure comes out whole: finite, on the ground or over it, and light enough for the board', () => {
  // One of each kind of body: a person, a ghost, bones, a beast on four legs, a dragon and a floating eye
  for (const key of ['p1_001', 'p2_028', 'p2_001', 'p2_052', 'p2_023', 'p2_020', 'hero-trevo']) {
    const body = model.buildBody(key, 1)
    assert.ok(body.position.every(Number.isFinite), key)
    assert.ok(body.triangles > 500 && body.triangles <= 3600, `${key}: ${body.triangles}`)
    assert.ok(body.height >= 0.9 && body.height <= 1.65, `${key}: ${body.height}`)
    assert.equal(body.shatter.length, 420, key)
  }
})

test('every hero, character and rival has a body from the head to the ground', () => {
  const heroes = Object.keys(GAITS).filter(name => name.startsWith('hero-'))
  assert.ok(heroes.length >= 28, String(heroes.length))
  for (const name of heroes) {
    const { w, h } = size(name)
    assert.ok(h > PORTRAIT * 2, `${name}: ${h}`)
    assert.equal(`${w}/${h}`, '272/464', name) // the picture without holograms counts on it (hero-stage.css)
  }
})

const body = await load(`export * from './holograms/body.js'`)

test('standing is never still and never leaves the ground', () => {
  const seen = new Set()
  for (let t = 0; t < 30; t += 0.5) {
    const p = body.standing(t, 1)
    for (const n of [...p.left, ...p.right, ...p.legs, p.shift, p.dip, p.tilt, p.nod]) assert.ok(Number.isFinite(n) && Math.abs(n) < 0.4, String(n))
    assert.ok(p.dip >= 0)
    seen.add(p.left[0].toFixed(3))
  }
  assert.ok(seen.size > 30)
})

test('running swings each arm against the leg of its side, and a blow is raised before it falls', () => {
  const p = body.running(Math.PI / 2, body.restPose())
  assert.ok(p.right[0] < 0 && p.left[0] > 0) // the right leg is the one ahead at this phase
  const joints = { left: 1, right: 1 }
  const raised = body.striking('melee', { drawn: 1 }, body.restPose(), joints)
  const fallen = body.striking('melee', { drawn: 1, thrown: 1 }, body.restPose(), joints)
  assert.ok(raised.right[0] > 1.8 && fallen.right[0] < 0.6)
})
