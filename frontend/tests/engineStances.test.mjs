// How a hero waits for the fight (src/engine/stances.js): numbers only.
import assert from 'node:assert/strict'
import test from 'node:test'
import { load } from './bundle.mjs'

const { KINDS, stanceOf, armsOf, waiting, wait, loopOf, draw, STAFF_MADE, carried, handAt, HERO_PORTRAITS } = await load(`
export * from './engine/stances.js'
export const HERO_PORTRAITS = ['guerreiro', 'guerreiro-solar', 'arqueiro', 'arqueiro-esmeralda', 'mago', 'mago-astral', 'mago-sombra', 'sacerdotisa', 'sacerdotisa-mares', 'encantadora', 'encantadora-aurora']
`)
const joints = (w) => [...w.l, ...w.r, w.bend, w.twist, w.dip, w.split, w.nod]
const over = (kind, what, step = 1 / 60) => { for (let t = 0; t <= loopOf(kind); t += step) what(wait(kind, t), t) }

test('every loop begins and ends in its guard, and no joint jumps or turns further than it can', () => {
  for (const kind of KINDS) {
    const first = joints(wait(kind, 0)), end = joints(wait(kind, loopOf(kind) - 1e-6))
    first.forEach((v, i) => assert.ok(Math.abs(v - end[i]) < 1e-3, `${kind}: the loop does not close`))
    let last = first
    over(kind, (w, t) => {
      const now = joints(w)
      now.forEach((v, i) => {
        assert.ok(Number.isFinite(v) && Math.abs(v) < 2.7, `${kind} at ${t.toFixed(2)}: ${v}`)
        assert.ok(Math.abs(v - last[i]) < 0.3, // (a punch takes 0.15 s)
          `${kind} at ${t.toFixed(2)}: joint ${i} jumps ${(v - last[i]).toFixed(2)}`)
      })
      assert.ok(w.orb >= 0 && w.orb <= 1 && w.bolt >= 0 && w.bolt <= 1 && w.hop >= 0 && w.hop < 0.05, kind)
      last = now
    })
    assert.ok(first.some((v, i) => i < 6 && Math.abs(v) > 0.3), `${kind}: the arms hang, that is no guard`)
  }
})

test('the warrior raises the shield, swings the sword, puts it away and draws it, with the hand at the hilt', () => {
  let away = 0, changes = [], last = 1, shield = 0, fastest = 0, before = null
  over('sword', (w, t) => {
    if (w.drawn !== last) changes.push([t, last = w.drawn, w.r[0]])
    if (!w.drawn) away += 1 / 60
    shield = Math.max(shield, w.l[0])
    if (before) fastest = Math.max(fastest, Math.abs(w.r[0] - before) * 60)
    before = w.r[0]
  })
  assert.deepEqual(changes.map(c => c[1]), [0, 1])
  for (const [t, , arm] of changes) assert.ok(arm > 2.2, `at ${t.toFixed(2)} the sword changes place with the hand far from the back`)
  assert.ok(away > 1.5 && away < 5 && shield > 1 && fastest > 6)
})

test('the archer hops on the spot, aims with the arm out and lowers it; the mage makes orbs and bolts', () => {
  let hops = 0, up = false, aims = 0, aiming = false
  over('bow', w => {
    if (!up && w.hop > 0.02) hops++
    up = w.hop > 0.02
    const now = w.l[0] > 1.35 && w.l[2] < 0.2
    if (now && !aiming) aims++
    aiming = now
    assert.ok(!(up && now), 'aims in the air')
  })
  assert.ok(hops >= 5, `${hops} hops`)
  assert.equal(aims, 2)
  let orb = 0, bolt = 0
  over('staff', w => { orb = Math.max(orb, w.orb); bolt = Math.max(bolt, w.bolt) })
  assert.ok(orb > 0.95 && bolt > 0.95)
})

test('each hero fights with what is theirs, whatever they wear, and the others have a stance too', () => {
  const kinds = Object.fromEntries(HERO_PORTRAITS.map(portrait => [portrait, stanceOf({ portrait })]))
  assert.deepEqual(kinds, { guerreiro: 'sword', 'guerreiro-solar': 'sword', arqueiro: 'bow', 'arqueiro-esmeralda': 'bow', mago: 'staff', 'mago-astral': 'staff', 'mago-sombra': 'staff', sacerdotisa: 'staff', 'sacerdotisa-mares': 'staff', encantadora: 'strings', 'encantadora-aurora': 'strings' })
  for (const portrait of HERO_PORTRAITS) assert.ok(armsOf({ portrait }), portrait)
  assert.ok(armsOf({ portrait: 'guerreiro' }).sheathes)
  for (const portrait of ['john', 'dragao', 'lich', 'nobody', undefined]) assert.ok(KINDS.includes(stanceOf({ portrait })))
  assert.ok(KINDS.includes(stanceOf(undefined)))
})

test('coming back from a blow, the figure goes to where the loop is without a jump', () => {
  const now = waiting(), target = wait('sword', 4.5)
  let far = Infinity
  for (let i = 0; i < 60; i++) {
    draw(now, target, 0.15)
    const left = Math.abs(now.r[0] - target.r[0])
    assert.ok(left <= far)
    far = left
  }
  assert.ok(far < 0.01 && now.drawn === target.drawn)
})

test('a hand is where the arm puts it, and what it holds turns with it', () => {
  const shoulder = [0.2, 1, 0.24, 0.75]
  const hangs = handAt(shoulder, 1, [0, 0, 0]), ahead = handAt(shoulder, 1, [Math.PI / 2, 0, 0])
  assert.ok(hangs[1] < 0.6 && Math.abs(hangs[2]) < 1e-9 && ahead[2] > 0.4 && Math.abs(ahead[1] - 1) < 0.05)
  assert.ok(Math.abs(handAt(shoulder, -1, [0.4, 0.3, 0.5])[0] + handAt(shoulder, 1, [0.4, 0.3, 0.5])[0]) < 1e-9, 'the two hands are not a mirror')
  const up = carried([0, 1, 0], 1, STAFF_MADE.arm, STAFF_MADE.arm)
  assert.ok(Math.abs(up[0]) < 1e-9 && Math.abs(up[1] - 1) < 1e-9 && Math.abs(up[2]) < 1e-9)
})
