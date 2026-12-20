import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { load } from './bundle.mjs'

const { GAITS } = await load(`export { GAITS } from './holograms/gaits.js'`)
const { CARD_OPTIONS, TOKENS } = await load(`export { CARD_OPTIONS, TOKENS } from './utils/cards.js'`)

const size = (name) => {
  const png = readFileSync(new URL(`../public/holo/${name}.png`, import.meta.url))
  return { w: png.readUInt32BE(16) / 2, h: png.readUInt32BE(20) }
}
const CARD = 180, PORTRAIT = 224 // the height of what the card and the portrait show, in pixels

test('every unit has a whole body: something below what its card shows, or a drawing with nothing missing', () => {
  const units = [...CARD_OPTIONS.P1, ...CARD_OPTIONS.P2, TOKENS.P1, TOKENS.P2].filter(c => c.kind !== 'spell')
  for (const { id } of units) {
    assert.ok(GAITS[id], `${id} has no gait`)
    const { h } = size(id)
    if (GAITS[id] === 'whole') assert.equal(h, CARD, id)
    else assert.ok(h > CARD * 1.5, `${id}: ${h}`)
  }
  // The spiders and the moth are drawn whole on their cards
  assert.deepEqual(units.map(c => c.id).filter(id => GAITS[id] === 'whole'), ['p2_005', 'p2_033', 'p2_050'])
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

test('the joints go down the arm and above the legs, for heroes and cards', () => {
  for (const picture of [{ w: 272, h: 464, hero: true }, { w: 184, h: 296, hero: false }]) {
    const { arm: [inner, outer, shoulder, elbow], wrist, left, right } = body.jointsOf(picture)
    assert.ok(inner < outer && shoulder > elbow && elbow > wrist && wrist > 0)
    assert.equal(left, right)
  }
  // A staff planted on the ground at the right holds that arm, and only that one
  const staff = body.jointsOf({ w: 272, h: 464, hero: true, solid: (x) => x > 210 && x < 222 })
  assert.ok(staff.right < staff.left)
  // What is drawn whole has no arms to move
  assert.equal(body.jointsOf({ w: 128, h: 180, hero: false, gait: 'whole' }).left, 0)
})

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
  const joints = body.jointsOf({ w: 272, h: 464, hero: true })
  const raised = body.striking('melee', { drawn: 1 }, body.restPose(), joints)
  const fallen = body.striking('melee', { drawn: 1, thrown: 1 }, body.restPose(), joints)
  assert.ok(raised.right[0] > 1.8 && fallen.right[0] < 0.6)
})
