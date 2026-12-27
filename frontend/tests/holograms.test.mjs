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

/* ── Who stands and who kneels ─────────────────────────────── */

const { readLane, combatState } = await load(`export * from './utils/combatState.js'`)
const ICE = { effect: 'FROZEN' }, CHARGE = { effect: 'CHARGE' }

/** Shows a lane the states of one unit, one after the other, and tells whether it kneels in each. */
const kneelsIn = (states, { mine = true, live = true } = {}) => {
  let units = live ? readLane([], null, { turnCount: 1, mine }) : null
  return states.map((unit) => {
    const { turnCount = unit.currentTurn ?? 1, ...card } = { id: 'u', effects: [], ...unit }
    units = readLane([card], units, { turnCount, mine })
    // React may render the same state twice
    assert.deepEqual(readLane([card], units, { turnCount, mine }), units)
    return units.get('u').spent
  })
}

test('a unit kneels only once it has struck, and gets up when it may strike again', () => {
  // As the matches on this device tell it. The turn count goes up at each player's turn
  const came = { canAttack: false, hasAttacked: false, turnPlayed: 1, currentTurn: 1 }
  const able = { canAttack: true, hasAttacked: false, turnPlayed: 1, currentTurn: 3 }
  const struck = { ...able, canAttack: false, hasAttacked: true }
  const next = { ...able, currentTurn: 5 }
  assert.deepEqual(kneelsIn([came, { ...came, turnCount: 2 }, able, struck, { ...struck, turnCount: 4 }, next]), [false, false, false, true, true, false])
  // One that does not strike stays on its feet through the other's turn
  assert.deepEqual(kneelsIn([able, { ...able, turnCount: 4 }, next]), [false, false, false])
  // Readied again in the same turn, it gets up and can strike once more
  assert.deepEqual(kneelsIn([able, struck, able, struck]), [false, true, false, true])
  assert.deepEqual(kneelsIn([able, struck, { ...struck, canAttack: true }, struck]), [false, true, false, true]) // charge_melee keeps hasAttacked
})

test('one that comes into the field unable to strike (the yellow aura) is down until it may strike', () => {
  const down = (states, mine = true) => {
    let units = readLane([], null, { turnCount: 1, mine })
    return states.map((unit) => {
      units = readLane([{ id: 'u', effects: [], ...unit }], units, { turnCount: unit.currentTurn, mine })
      return units.get('u').kneels
    })
  }
  const came = { canAttack: false, hasAttacked: false, turnPlayed: 1, currentTurn: 1 }
  const able = { ...came, canAttack: true, currentTurn: 3 }
  const struck = { ...able, canAttack: false, hasAttacked: true }
  for (const mine of [true, false]) assert.deepEqual(down([came, came, able, struck], mine), [true, true, false, true])
  // With Charge it may strike at once: it comes standing
  assert.deepEqual(down([{ ...came, canAttack: true, effects: [CHARGE] }]), [false])
  // The ice alone, on one that was already there, does not put it down
  assert.deepEqual(down([able, { ...able, canAttack: false, effects: [ICE] }]), [false, false])
})

test('ice alone puts nobody on their knee, nor gets up who had already struck', () => {
  const able = { canAttack: true, hasAttacked: false, turnPlayed: 1, currentTurn: 3 }
  const struck = { ...able, canAttack: false, hasAttacked: true }
  // At its owner's next turn the ice is gone and the unit still cannot strike: it sits the turn out
  const sits = { canAttack: false, hasAttacked: false, turnPlayed: 1, currentTurn: 5 }
  const back = { ...sits, canAttack: true, currentTurn: 7 }
  const iced = (unit) => ({ ...unit, canAttack: false, effects: [ICE] })
  assert.deepEqual(kneelsIn([able, iced(able), sits, back]), [false, false, false, false])
  assert.deepEqual(kneelsIn([able, struck, iced(struck), sits, back]), [false, true, true, true, false])
  assert.deepEqual(kneelsIn([able, sits]), [false, false]) // the ice came and went between two renders
})

test('stolen and reborn units arrive standing, whatever their old body did', () => {
  const stolen = { canAttack: false, hasAttacked: false, turnPlayed: 6, currentTurn: 5, effects: [CHARGE], turnCount: 6 }
  const reborn = { ...stolen, hasAttacked: true }
  assert.deepEqual(kneelsIn([stolen, stolen]), [false, false])
  assert.deepEqual(kneelsIn([reborn, reborn, { ...reborn, canAttack: true, hasAttacked: false, currentTurn: 7 }]), [false, false, false])
})

test('online, where the server never says who has struck, the rule is the same', () => {
  // The turn count goes up once per round, and `hasAttacked` does not come
  const came = { canAttack: false, turnPlayed: 2, currentTurn: 2 }
  const able = { canAttack: true, turnPlayed: 2, currentTurn: 3 }
  const struck = { ...able, canAttack: false }
  const iced = { ...struck, effects: [ICE] }
  const sits = { canAttack: false, turnPlayed: 2, currentTurn: 4 }
  const next = { ...able, currentTurn: 4 }
  for (const mine of [true, false]) {
    assert.deepEqual(kneelsIn([came, came, able, struck, struck, next], { mine }), [false, false, false, true, true, false])
    assert.deepEqual(kneelsIn([able, iced, sits, { ...next, currentTurn: 5 }], { mine }), [false, false, false, false])
    assert.deepEqual(kneelsIn([able, struck, iced, sits], { mine }), [false, true, true, true])
    // Stolen and reborn with Charge: they came now and have not struck
    assert.deepEqual(kneelsIn([{ canAttack: false, turnPlayed: 4, currentTurn: 4, effects: [CHARGE] }], { mine }), [false])
    // Readied the turn it came and struck
    assert.deepEqual(kneelsIn([came, { ...came, canAttack: true }, came], { mine }), [false, false, true])
  }
  // A move of this player's: shown first as this device foresees it, then as the server answers
  assert.deepEqual(kneelsIn([able, { ...struck, hasAttacked: true }, struck]), [false, true, true])
  assert.deepEqual(kneelsIn([able, { ...struck, hasAttacked: true }, able]), [false, true, false]) // refused: it is taken back
  // Two states that came together, of which only the newest is shown: frozen as the other's turn ended,
  // this player's unit sits out its own; the rival's that cannot strike in its new turn has struck
  assert.deepEqual(kneelsIn([able, sits], { mine: true }), [false, false])
  assert.deepEqual(kneelsIn([able, sits], { mine: false }), [false, true])
})

test('a match loaded halfway puts on their knee those who have struck, as far as can be told', () => {
  const first = (unit) => kneelsIn([unit], { live: false })[0]
  // The state of this device says it
  assert.equal(first({ canAttack: false, hasAttacked: true, turnPlayed: 1, currentTurn: 3 }), true)
  assert.equal(first({ canAttack: false, hasAttacked: false, turnPlayed: 3, currentTurn: 3 }), false)
  // The server's does not: who may strike, who has just come and who is under the ice stand
  assert.equal(first({ canAttack: true, turnPlayed: 1, currentTurn: 3 }), false)
  assert.equal(first({ canAttack: false, turnPlayed: 3, currentTurn: 3 }), false)
  assert.equal(first({ canAttack: false, turnPlayed: 1, currentTurn: 3, effects: [ICE] }), false)
  assert.equal(first({ canAttack: false, turnPlayed: 1, currentTurn: 3 }), true)
  assert.equal(first({ canAttack: false, turnPlayed: 3, currentTurn: 3, effects: [CHARGE] }), true)
})

test('the lane marks the place of a spent unit, where the figures read it', async () => {
  const { lane, cards } = await load(`
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import BattlefieldLane from './components/BattlefieldLane.jsx'
import { LanguageProvider } from './context/LanguageContext.jsx'
import { CARD_OPTIONS } from './utils/constants.js'
export const cards = CARD_OPTIONS.P1.filter(c => c.kind !== 'spell')
export const lane = (props) => renderToStaticMarkup(React.createElement(LanguageProvider, null, React.createElement(BattlefieldLane, props)))`)
  const able = { ...cards[0], id: 'able', canAttack: true, hasAttacked: false, turnPlayed: 1, currentTurn: 3 }
  const struck = { ...cards[1], id: 'struck', canAttack: false, hasAttacked: true, turnPlayed: 1, currentTurn: 3 }
  for (const isOwnerTurn of [true, false]) { // in the other's turn too, when no card has an aura
    const html = lane({ cards: [able, struck], laneType: 'melee', playerKey: 'player1', isOwnerTurn, turnCount: 3 })
    assert.match(html, /data-card-id="struck" data-spent="true"[^>]*><div data-card-id="struck" class="card nl card-field/)
    assert.equal(html.split('data-spent').length, 2)
    assert.equal(html.includes('unit-attacked'), isOwnerTurn)
  }
})

test('the aura of a card says the same as its figure', () => {
  assert.equal(combatState({ can: true, spent: false }, true), 'ready')
  assert.equal(combatState({ can: false, spent: true }, true), 'attacked')
  assert.equal(combatState({ can: false, spent: false }, true), 'summoned')
  for (const unit of [{ can: true, spent: false }, { can: false, spent: true }]) assert.equal(combatState(unit, false), null)
})

/*
 * The stage itself, without a page or a GPU: its figures are built and posed for real, over cards that
 * are plain objects. Nothing is drawn: each test reads how far down a figure is (0 standing, 1 on its knee).
 */
const { HologramStage, Scene } = await load(`export { HologramStage } from './holograms/stage.js'
export { Scene } from 'three'`)
let clock = 1000

/** A unit's card on the board: `marks` holds what BattlefieldLane says of it (data-spent, selected). */
function cardOnPage(id, marks = {}) {
  const rect = { left: 300, right: 390, top: 400, bottom: 520, width: 90, height: 120 }
  const el = {
    dataset: { cardId: id }, marks, isConnected: true,
    classList: { contains: (name) => name === 'card' || (name === 'selected' && !!marks.selected) },
    closest: (selector) => ((selector === '[data-spent]' && marks.spent) || selector === '.board-bottom' ? el : null),
    querySelector: () => null, contains: () => false, getBoundingClientRect: () => rect,
  }
  return el
}

/** A stage awake over the cards given, with their figures built. */
async function stageOver(...cards) {
  const real = performance.now
  performance.now = () => clock
  globalThis.window = Object.assign(globalThis.window || {}, { innerWidth: 1366, innerHeight: 768 })
  globalThis.document = { hidden: false, querySelector: () => null, querySelectorAll: () => cards, elementFromPoint: () => null }
  const stage = new HologramStage()
  stage.ensureRenderer = () => { stage.scene ||= new Scene(); return true }
  stage.awake = true
  stage.scan()
  for (let i = 0; i < 200 && ![...stage.entries.values()].every(e => e.ready); i++) await new Promise(done => setTimeout(done, 5))
  assert.ok([...stage.entries.values()].every(e => e.ready), 'figures built')
  /** Lets `ms` go by at 50 frames per second, and returns how far down the unit was in each frame. */
  stage.play = (ms, id = cards[0].dataset.cardId) => {
    const seen = []
    for (const end = clock + ms; clock < end;) {
      clock += 20
      stage.update(clock)
      seen.push(stage.entries.get(`c:${id}`).down.k)
    }
    return seen
  }
  stage.done = () => { performance.now = real }
  return stage
}

test('a figure comes out of its card standing, kneels when its unit is spent and gets up when it is not', async () => {
  // One of each way of kneeling: a person, a horse, a dragon, a golem, a spider, a wolf, a ghost and a bird
  for (const id of ['p1_001_a', 'p1_016_a', 'p1_023_a', 'p1_024_a', 'p2_005_a', 'p2_052_a', 'p2_028_a', 'p1_025_a']) {
    const card = cardOnPage(id), stage = await stageOver(card)
    assert.ok(stage.play(2500).every(k => k === 0), `${id} stands`)
    assert.equal(stage.isBusy(clock), false)
    card.marks.spent = true // the same card, no other scan
    assert.equal(stage.isBusy(clock), true, `${id}: the loop goes on even without idle motion`)
    const down = stage.play(700)
    assert.ok(down[0] < 0.1 && down.at(-1) === 1 && down.every((k, i) => !i || k >= down[i - 1]), `${id} goes down on its knee`)
    assert.equal(stage.isBusy(clock), false)
    card.marks.spent = false
    const up = stage.play(700)
    assert.ok(up.at(-1) === 0 && up.every((k, i) => !i || k <= up[i - 1]), `${id} gets up`)
    assert.equal(stage.isBusy(clock), false)
    stage.done()
  }
})

test('it strikes on its feet and goes down once the blow is over', async () => {
  for (const [id, kind, duration] of [['p1_001_a', 'melee', 720], ['p1_005_a', 'arrow', 800], ['p1_003_a', 'heal', 1000]]) {
    const card = cardOnPage(id), stage = await stageOver(card), entry = stage.entries.get(`c:${id}`)
    stage.play(1500)
    assert.ok(stage.act({ attackerId: id, kind, duration, to: { x: 700, y: 200 } }))
    assert.ok(stage.play(duration).every(k => k === 0), kind)
    card.marks.spent = true // the board applies the blow as it lands; the figure still has to go home
    while (entry.action) assert.deepEqual(stage.play(20), [0], kind)
    assert.equal(stage.play(700).at(-1), 1, kind)
    // Told to strike again while it is on its way up, it hurries
    card.marks.spent = false
    stage.play(40)
    assert.ok(stage.act({ attackerId: id, kind, duration, to: { x: 700, y: 200 } }))
    assert.equal(stage.play(160).at(-1), 0, kind)
    stage.done()
  }
})

test('who draws the light and the dust round a blow is told when and where each thing happens', async () => {
  const card = cardOnPage('p1_001_e'), stage = await stageOver(card), entry = stage.entries.get('c:p1_001_e'), to = { x: 700, y: 200 }
  stage.play(1500)
  const strikes = (damage) => { // returns for how long (ms) the figure is at it
    const { jump } = stage.act({ attackerId: 'p1_001_e', kind: 'melee', duration: 720, damage, to })
    assert.ok(jump.leaves > 0 && jump.leaves < jump.lands && jump.lands < 720, 'it leaves the floor and lands, and then the blow falls')
    const far = (p) => Math.hypot(p.x - to.x, p.y - to.y)
    assert.ok(far(jump.stand) < 100 && far(jump.from) > 300, 'from its place to beside the target')
    assert.ok(jump.blade.y < jump.stand.y - 40, 'the weapon is over its head')
    const from = clock
    while (entry.action) stage.play(20)
    return clock - from
  }
  assert.ok(strikes(9) > strikes(1), 'a harder blow holds for longer')
  assert.equal(stage.cueOf('p1_001_e'), null, 'nothing goes on once it is over')
  stage.done()
})

test('what a figure lets go is drawn with the effects of the board, and by the stage only without them', async () => {
  const to = { x: 700, y: 200 }
  for (const [id, kind, shot, D] of [['p1_005_e', 'ranged', 'arrow', 800], ['p2_005_e', 'ranged', 'web', 800], ['p1_003_e', 'heal', 'heal', 1000]]) {
    for (const drawn of [true, false]) {
      const card = cardOnPage(id), stage = await stageOver(card), told = []
      stage.play(1500)
      const begun = clock
      const cue = stage.act({ attackerId: id, kind, duration: D, damage: 4, to, shoot: (s) => { told.push({ ...s, at: clock - begun }); return drawn } })
      assert.equal(cue.shot, shot, id)
      assert.ok(cue.release > 300 && cue.release < D, `${id} readies it first: ${cue.release}`)
      stage.play(cue.release + 40)
      assert.equal(told.length, 1, id)
      const [{ from, flight, over, at, ...rest }] = told
      assert.deepEqual(rest.to, to, id)
      assert.ok(at >= cue.release && at < cue.release + 21 && Math.abs(at + flight - D) < 0.01, `${id}: it lands as the blow does`)
      assert.ok(Math.hypot(from.x - cue.hand.x, from.y - cue.hand.y) < 12, `${id}: from the hand it was said to leave`)
      assert.ok(Math.abs(over - cue.over) < 1 && over > 0 && over < 80, `${id}: over the way it was said to go`)
      assert.equal(stage.shots.filter(s => s.active).length, drawn ? 0 : 1, id)
      stage.play(D)
      assert.equal(told.length, 1, id)
      assert.equal(stage.shots.some(s => s.active), false)
      stage.done()
    }
  }
})

test('what strikes or heals a unit goes to the body of its figure, lower when it is on its knee', async () => {
  const card = cardOnPage('p1_001_f'), stage = await stageOver(card), { top, bottom, left, right } = card.getBoundingClientRect()
  stage.play(1500)
  const standing = stage.bodyOf('card:p1_001_f')
  assert.ok(standing.x > left && standing.x < right && standing.y < (top + bottom) / 2 && standing.y > top - 60, JSON.stringify(standing))
  card.marks.spent = true
  stage.play(1000)
  const kneeling = stage.bodyOf('card:p1_001_f')
  assert.ok(kneeling.y > standing.y + 3 && kneeling.y < bottom)
  for (const nobody of ['card:other', 'hero:player1']) assert.equal(stage.bodyOf(nobody), null)
  stage.done()
})

test('a figure made halfway through a match is at once as its unit is', async () => {
  const spent = cardOnPage('p1_001_b', { spent: true }), ready = cardOnPage('p1_002_b')
  let stage = await stageOver(spent, ready)
  assert.ok(stage.play(1500, 'p1_001_b').every(k => k === 1))
  assert.ok(stage.play(100, 'p1_002_b').every(k => k === 0))
  stage.done()
  // The WebGL context is lost and comes back: everything is built again
  stage = await stageOver(spent, ready)
  stage.play(1500)
  stage.contextBack()
  for (let i = 0; i < 200 && ![...stage.entries.values()].every(e => e.ready); i++) await new Promise(done => setTimeout(done, 5))
  assert.ok(stage.play(200, 'p1_001_b').every(k => k === 1))
  assert.ok(stage.play(200, 'p1_002_b').every(k => k === 0))
  stage.done()
})

test('with reduced motion it changes pose without the way there', async () => {
  const card = cardOnPage('p1_001_c'), stage = await stageOver(card)
  stage.reduced = true
  stage.play(1000)
  card.marks.spent = true
  assert.deepEqual(stage.play(20), [1])
  card.marks.spent = false
  assert.deepEqual(stage.play(20), [0])
  assert.equal(stage.isBusy(clock), false)
  stage.done()
})

test('standing or down, a unit at rest faces one way', async () => {
  const card = cardOnPage('p1_001_d'), stage = await stageOver(card), entry = stage.entries.get('c:p1_001_d')
  stage.play(2000)
  for (const spent of [false, true]) {
    card.marks.spent = spent
    stage.play(1000)
    const yaw = [], twist = []
    // Two of its glances to a side, looked at five times a second
    for (let i = 0; i < 100; i++) { clock += 180; stage.play(20); yaw.push(entry.yaw.rotation.y); twist.push(entry.u.uTwist.value) }
    assert.ok(Math.max(...yaw) - Math.min(...yaw) < 0.001, 'it does not turn')
    assert.ok(twist.every(v => Math.abs(v) < 0.2), 'at most a glance to a side')
  }
  stage.done()
})
