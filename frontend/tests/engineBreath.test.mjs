// How a hero breathes while they wait (src/engine/breath.js), how tired they stand (stances.js, tire) and who tells it (field.js, budget.js): numbers only.
import assert from 'node:assert/strict'
import test from 'node:test'
import { load } from './bundle.mjs'

const { Breath, LATE, lungs, wayOf, KINDS, wait, tire, budgetOf, fieldOf, restPose, VERT } = await load(`
export * from './engine/breath.js'
export { KINDS, wait, tire } from './engine/stances.js'
export { budgetOf } from './engine/budget.js'
export { fieldOf } from './engine/field.js'
export { restPose } from './holograms/body.js'
import { sceneMaterial } from './holograms/model/material.js'
export const VERT = sceneMaterial({}, '').vertexShader
`)
const STEP = 1 / 60
const HEROES = ['guerreiro', 'mago', 'arqueiro']
const LINKS = Object.keys(LATE)
const of = (portrait, more = {}, id = 'hero:player1') => Object.assign(new Breath({ portrait }, id), more)
/** So many seconds of it, `each` after every step. */
const go = (breath, seconds, { much = 1, busy = false, over = false } = {}, each = () => {}) => {
  for (let t = STEP; t <= seconds; t += STEP) { breath.step(STEP, much, busy, over); each(t) }
  return breath
}
/** Breaths a second, and how far the shoulders go, over a while. */
const measure = (breath, much = 1, seconds = 20) => {
  const from = breath.at, chest = { set(x, y) { this.y = y } }
  let far = 0
  go(breath, seconds, { much }, () => { breath.rise(chest); far = Math.max(far, chest.y) })
  return { rate: (breath.at - from) / seconds, far }
}
const pose = (breath) => { const p = breath.stand(restPose()); return [...p.left, ...p.right, p.shift, p.dip, p.tilt, p.nod, breath.bend] }

test('a breath goes in, holds, goes out and rests, with nothing sudden, and each link of the body follows the one before it', () => {
  for (const portrait of HEROES) {
    const { takes, rests } = wayOf({ portrait })
    let last = lungs(0, takes, rests)
    for (let at = 0; at < 2; at += 0.002) {
      const now = lungs(at, takes, rests)
      assert.ok(now >= 0 && now <= 1 && Math.abs(now - last) < 0.02, `${portrait} at ${at}`)
      last = now
    }
    for (const health of [1, 0.15]) {
      const breath = go(of(portrait, { health }), 6), half = {}
      let was = null
      go(breath, 12, {}, (t) => {
        for (const link of LINKS) if (was && !(link in half) && (link === 'chest' || 'chest' in half) && was[link] < 0.5 && breath[link] >= 0.5) half[link] = t
        was = Object.fromEntries(LINKS.map(link => [link, breath[link]]))
      })
      LINKS.slice(1).forEach((link, i) => {
        const late = half[link] - half[LINKS[i]]
        assert.ok(late > 0 && late < 0.6, `${portrait}, ${health}: the ${link} come ${late.toFixed(3)} s after the ${LINKS[i]}`)
      })
    }
  }
})

test('the feet stay where they are, the weight goes slowly over them, and no joint jumps', () => {
  for (const portrait of [...HEROES, 'golem', 'dragao', 'nobody']) for (const health of [1, 0.1]) {
    const breath = of(portrait, { health }), p = restPose()
    let last = null, least = 0, most = 0, crossings = 0, side = 0
    go(breath, 30, {}, () => {
      breath.stand(p)
      assert.deepEqual([...p.legs], [0, 0])
      assert.ok(p.dip >= 0, 'the feet leave the ground')
      least = Math.min(least, p.shift); most = Math.max(most, p.shift)
      if (Math.sign(p.shift) !== side) { crossings++; side = Math.sign(p.shift) }
      const now = pose(breath)
      if (last) now.forEach((v, i) => assert.ok(Math.abs(v - last[i]) < 0.03, `${portrait}: joint ${i} jumps ${v - last[i]}`))
      last = now
    })
    assert.ok(least < -0.015 && most > 0.015 && crossings < 9, `${portrait}: ${least} to ${most}, ${crossings} times`)
  }
  // In the skeleton only what stands over the hips rises (material.js)
  const legs = VERT.indexOf('bone >= 6 && bone <= 9'), trunk = VERT.indexOf('bone != 12 && (bone < 6 || bone > 9)')
  assert.ok(legs > 0 && trunk > legs && VERT.slice(trunk).includes('uChest.x') && !VERT.slice(VERT.indexOf('void main'), trunk).includes('uChest'))
})

test('each hero breathes as they are, always the same, and never two at once', () => {
  const [warrior, mage, archer] = HEROES.map(portrait => measure(go(of(portrait), 4)))
  assert.ok(warrior.rate < archer.rate && archer.rate < mage.rate, 'the mage is the shortest of breath, the warrior the slowest')
  assert.ok(warrior.far > archer.far && archer.far > 0 && warrior.far > mage.far, 'and the warrior the deepest')
  assert.ok(of('mago').sag > 0 && of('guerreiro').sag === 0, 'the mage is tired before it begins')
  assert.deepEqual(wayOf({ portrait: 'guerreiro-solar' }), wayOf({ portrait: 'guerreiro' }))
  assert.equal(of('mago').at, of('mago').at)
  const apart = Math.abs(of('mago').at - of('mago', {}, 'hero:player2').at)
  assert.ok(apart > 0.15 && apart < 0.85, `${apart} of a breath apart`)
  assert.ok(wayOf({ portrait: 'arqueiro' }).mist && !wayOf({ portrait: 'esqueleto' }).mist && !wayOf({ portrait: 'golem' }).mist)
})

test('the less life they have, the quicker and the deeper they breathe, and the lower they stand', () => {
  for (const portrait of HEROES) {
    let last = null
    for (const health of [1, 0.5, 0.3, 0.1]) {
      const breath = go(of(portrait, { health }), 6), now = { ...measure(breath), sag: breath.sag }
      if (last) for (const what of ['rate', 'far', 'sag']) assert.ok(now[what] > last[what], `${portrait} at ${health}: ${what}`)
      last = now
    }
    assert.ok(last.rate > 0.55 && last.rate < 1.15)
    const once = go(of(portrait, { beaten: 1 }), 4), twice = go(of(portrait, { beaten: 2 }), 4)
    assert.ok(twice.pant > once.pant && twice.sag > once.sag && once.sag > of(portrait).sag)
  }
})

test('what they do takes their breath, and it comes back by itself in a few seconds', () => {
  for (const portrait of HEROES) {
    const breath = go(of(portrait), 3), calm = breath.pant
    breath.spends(0.9)
    go(breath, 0.6, { busy: true })
    assert.ok(breath.pant > calm + 0.35 && breath.tired)
    go(breath, 2)
    assert.ok(breath.pant > calm + 0.12, 'it was gone too soon')
    go(breath, 6)
    assert.ok(breath.pant < calm + 0.06 && !breath.tired, 'it does not calm down')
  }
})

test('an action has every joint it needs at once, and the breath goes on under it', () => {
  const breath = go(of('guerreiro', { health: 0.3 }), 5), chest = { set(...v) { this.v = v } }
  go(breath, 0.4, { busy: true })
  let far = 0
  go(breath, 3, { busy: true }, () => {
    assert.ok(pose(breath).every(v => Math.abs(v) < 0.002), 'it still moves what the action has')
    breath.rise(chest); far = Math.max(far, chest.v[1])
  })
  assert.ok(far > 0.03, 'the chest stopped')
  let last = pose(breath)
  go(breath, 2, {}, () => { const now = pose(breath); now.forEach((v, i) => assert.ok(Math.abs(v - last[i]) < 0.03)); last = now })
  assert.ok(breath.free > 0.95)
  go(breath, 2, { over: true })
  breath.rise(chest)
  assert.ok(chest.v.every(v => Math.abs(v) < 0.001) && !breath.exhales, 'who dies breathes no more')
})

test('reduced motion: nothing moves, and how hurt they are is still seen in how they stand', () => {
  const breath = of('guerreiro', { health: 0.2 }), chest = { set(...v) { this.v = v } }
  breath.step(STEP, 0)
  const first = pose(breath), { sag } = breath
  breath.spends(1)
  go(breath, 5, { much: 0 }, () => {
    breath.rise(chest)
    assert.deepEqual(pose(breath), first)
    assert.ok(chest.v.every(v => v === 0) && first.every(v => v === 0) && !breath.exhales && breath.sag === sag)
  })
  assert.ok(sag > 0.4)
})

test('the lightest level breathes less deeply and draws fewer frames, and what tells a hurt hero stays the same', () => {
  const [high, medium, low] = ['high', 'medium', 'low'].map(budgetOf)
  assert.ok(low.breath > 0 && low.breath < medium.breath && medium.breath <= high.breath)
  assert.ok(low.rest < medium.rest && low.motes === 0 && medium.motes > 0)
  const full = go(of('mago', { health: 0.2 }), 5), less = go(of('mago', { health: 0.2 }), 5, { much: low.breath })
  assert.equal(full.sag, less.sag)
  assert.ok(measure(less, low.breath).far < measure(full).far * 0.7)
})

test('one breath leaves the mouth at a time, when the chest is full', () => {
  const breath = go(of('arqueiro'), 2), from = breath.at
  let out = 0
  go(breath, 30, {}, () => { if (breath.exhales) { out++; assert.ok(breath.chest > 0.9) } })
  assert.ok(Math.abs(out - (breath.at - from)) <= 1, `${out} for ${breath.at - from}`)
})

test('worn out, the guard comes down in every stance, and none of it goes further than a joint can', () => {
  for (const kind of KINDS) {
    const guard = wait(kind, 0), half = tire(kind, wait(kind, 0), 0.5), worn = tire(kind, wait(kind, 0), 1)
    assert.deepEqual(tire(kind, wait(kind, 0), 0), guard)
    assert.ok(worn.bend > half.bend && half.bend > guard.bend && worn.nod > guard.nod && worn.dip > guard.dip, kind)
    assert.ok(worn.bend <= 0.45 && worn.dip <= 0.12 && worn.drawn === 1 && worn.hop === 0, kind)
  }
})

test('the field says how much of each hero is left, against the life they began with', () => {
  const side = (hp) => ({ hp, hand: [], field: { melee: [], ranged: [] } })
  const match = (mine, theirs, more = {}) => ({ gameId: 'g', turn: 1, turnCount: 3, player1: side(mine), player2: side(theirs), ...more })
  const left = (field) => field.heroes.map(h => Math.round(h.health * 100) / 100)
  const first = fieldOf(match(40, 112))
  assert.deepEqual(left(first), [1, 1])
  const later = fieldOf(match(20, 28), { before: first })
  assert.deepEqual(left(later), [0.5, 0.25])
  // More life than they began with is no reason to look tired when it is gone
  const healed = fieldOf(match(60, 28), { before: later })
  assert.deepEqual(left(fieldOf(match(40, 28), { before: healed })), [1, 0.25])
  assert.deepEqual(left(fieldOf(match(20, 20, { tutorialMode: true }))), [1, 1])
  assert.deepEqual(left(fieldOf(match(20, 40, { challenge: { fullHp: 40 } }))), [0.5, 1])
  assert.deepEqual(left(fieldOf(match(40, 60, { gameId: 'other' }), { before: later })), [1, 1])
})
