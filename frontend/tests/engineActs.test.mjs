// The fight as the battlefield engine shows it (src/engine/present.js, fight.js, poses.js, fx/): the moves, the scores and their times are
// the ones of always, and whatever becomes of who shows them the match gets its result once and on time. In Node, with a page and a
// renderer that only take notes and a clock of its own: two seconds of a fight take no time, and always go the same way.
import assert from 'node:assert/strict'
import test from 'node:test'
import React from 'react'
import { load } from './bundle.mjs'

/** The very same thing. Never assert.equal on what the engine is made of: to say what differs, it writes the whole scene down, in gigabytes. */
const same = (one, other, said = 'not the same one') => assert.ok(one === other, said)

/* ── The clock: nothing here waits for the real one ── */
const real = { date: Date.now, now: performance.now.bind(performance), timeout: setTimeout, clear: clearTimeout, soon: setImmediate }
const clock = { on: false, now: 5000, timers: [], frames: [], ids: 0, stalled: false }
Date.now = () => (clock.on ? 1.9e12 + clock.now : real.date())
performance.now = () => (clock.on ? clock.now : real.now())
globalThis.setTimeout = (what, ms = 0, ...rest) => (clock.on ? (clock.timers.push({ id: ++clock.ids, at: clock.now + Math.max(1, ms || 0), what: () => what(...rest) }), clock.ids) : real.timeout(what, ms, ...rest))
globalThis.clearTimeout = (id) => { if (typeof id !== 'number') real.clear(id); else clock.timers = clock.timers.filter(t => t.id !== id) }
globalThis.requestAnimationFrame = (what) => { clock.frames.push({ id: ++clock.ids, what }); return clock.ids }
globalThis.cancelAnimationFrame = (id) => { clock.frames = clock.frames.filter(f => f.id !== id) }
/** So many ms go by, a frame at a time. */
async function pass(ms, each = null) {
  for (const end = clock.now + ms; clock.now < end;) {
    clock.now = Math.min(end, clock.now + 16)
    for (let due; (due = clock.timers.filter(t => t.at <= clock.now).sort((a, b) => a.at - b.at || a.id - b.id)[0]);) {
      clock.timers = clock.timers.filter(t => t !== due)
      due.what()
    }
    if (!clock.stalled) { const { frames } = clock; clock.frames = []; for (const { what } of frames) what(clock.now) }
    await new Promise(done => real.soon(done))
    each?.()
  }
}

/* ── A page and a renderer that take notes ── */
const ears = () => {
  const list = []
  return {
    list,
    addEventListener(name, what) { list.push([name, what]) },
    removeEventListener(name, what) { const i = list.findIndex(([n, w]) => n === name && w === what); if (i >= 0) list.splice(i, 1) },
    say(name) { for (const [n, what] of [...list]) if (n === name) what({ preventDefault() {} }) },
  }
}
const brush = () => new Proxy({}, {
  get: (own, name) => own[name] ?? (name === 'measureText' ? () => ({ actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 0 }) : /^create/.test(String(name)) ? () => ({ addColorStop() {} }) : () => {}),
  set: (own, name, value) => { own[name] = value; return true },
})
/** An element of the board: what it stands for is all that is asked of it. Its card is not on the page: whoever moves one here is seen. */
const el = (id) => {
  const hero = id.startsWith('hero:'), own = { dataset: hero ? { hero: id.slice(5) } : { cardId: id }, getBoundingClientRect() { throw new Error('the page was asked where something is') } }
  own.closest = (what) => (what === (hero ? '[data-hero]' : '[data-card-id]') ? own : null)
  return own
}
const page = Object.assign(ears(), {
  hidden: false, body: { appendChild() {} },
  createElement: () => ({ width: 0, height: 0, style: { setProperty() {} }, getContext: brush, setAttribute() {}, remove() {} }),
  querySelector(what) { const hero = what.match(/^\[data-hero="(\w+)"\]$/), card = what.match(/^\[data-card-id="([^"]+)"\]$/); return hero ? el(`hero:${hero[1]}`) : card ? el(card[1]) : null },
  querySelectorAll: () => [],
})
let calm = false
globalThis.window = Object.assign(globalThis.window || {}, ears(), { location: new URL('http://localhost/'), devicePixelRatio: 1, innerWidth: 1366, innerHeight: 768, dispatchEvent() {}, matchMedia: () => ({ matches: calm }) })
globalThis.document = page
globalThis.CSS ||= { escape: String }
globalThis.Path2D ||= class {}
globalThis.Event ||= class {}
globalThis.Image = class { constructor() { this.naturalWidth = 400; this.naturalHeight = 40 } async decode() {} }

const {
  Engine, present, presenter, holograms, places, director, sceneOf, CUES, cueOf, CARD_OPS, DEATH_CARD_OPS, OPS, attackAnimation, healAnimation, heroPowerAnimation, deathOf, noteArea,
  fieldOf, layout: L, budget: B, poses: P, restPose, particles, painters, combatFX, quality, reducer, useBoardFX,
  voices,
} = await load(`
export { Engine } from './engine/index.js'
export { present } from './engine/present.js'
export { fieldOf } from './engine/field.js'
export * as layout from './engine/layout.js'
export * as budget from './engine/budget.js'
export * as poses from './engine/poses.js'
export { restPose } from './holograms/body.js'
export { holograms } from './holograms/index.js'
export { presenter } from './choreography/presenter.js'
export { places } from './choreography/places.js'
export { director } from './choreography/director.js'
export { sceneOf } from './choreography/scene.js'
export { CUES, cueOf } from './choreography/cues/index.js'
export { CARD_OPS } from './choreography/ops/card.js'
export { DEATH_CARD_OPS } from './choreography/ops/death.js'
export { OPS } from './choreography/ops/index.js'
export { deathOf, noteArea } from './choreography/causes.js'
export { attackAnimation, healAnimation, heroPowerAnimation } from './utils/combatAnimation.js'
export { particles, painters } from './vfx/target.js'
export { combatFX } from './vfx/combat.js'
export { quality } from './utils/quality.js'
export { voices } from './audio/voices.js'
export { reducer } from './context/GameContext.jsx'
export { default as useBoardFX } from './hooks/useBoardFX.js'
`)
clock.on = true

const VIEW = { width: 1185, height: 565, area: { x: 258, y: 13, width: 808, height: 544 }, page: { left: 90, top: 60 } }
const LANE = { melee: 'Guerreiro', ranged: 'Arqueiro' }
const unit = (id, lane = 'melee', more = {}) => ({ id, name: id, attack: 3, defense: 4, mana: 1, effects: [], canAttack: true, hasAttacked: false, turnPlayed: 1, type: { lane, name: LANE[lane] }, ...more })
const rows = (list) => ({ melee: list.filter(u => u.type.lane === 'melee'), ranged: list.filter(u => u.type.lane === 'ranged') })
const match = (mine, theirs, more = {}) => ({ gameId: 'g', turn: 1, turnCount: 5, player1: { hp: 30, hand: [], field: rows(mine) }, player2: { hp: 30, hand: [], field: rows(theirs) }, ...more })
/** The same match with some of them changed (null: gone). */
const with_ = (state, changes) => {
  const next = { ...state }
  for (const side of ['player1', 'player2']) next[side] = { ...state[side], field: rows(['melee', 'ranged'].flatMap(lane => state[side].field[lane]).flatMap(u => (changes[u.id] === null ? [] : [{ ...u, ...changes[u.id] }]))) }
  return next
}
const [A, B2, C, D, E2] = [unit('p1_001_a'), unit('p1_002_b', 'ranged'), unit('p2_001_c'), unit('p2_004_d'), unit('p2_002_e', 'ranged')]
const START = match([A, B2], [C, D, E2])

/** The engine showing the fight, with that match on the screen. */
async function fighting(state = START, more = {}) {
  clock.stalled = page.hidden = false
  quality.floor = 0
  quality.forced = null
  const canvas = Object.assign(ears(), { width: 0, height: 0, asked: 0, getBoundingClientRect() { this.asked++; return { left: 0, top: 0 } } })
  const renderer = {
    info: { render: { calls: 0, triangles: 0 }, memory: { geometries: 0, textures: 0 }, programs: [], reset() {} }, debug: {}, capabilities: { getMaxAnisotropy: () => 4 }, drawn: 0,
    render(scene) { if (scene === engine?.scene) this.drawn++ }, setPixelRatio(r) { this.ratio = r }, getPixelRatio() { return this.ratio },
    setSize() {}, setClearColor() {}, getRenderTarget: () => null, setRenderTarget() {}, dispose() {}, forceContextLoss() {},
  }
  let engine = null, field = null
  engine = new Engine({ canvas, view: VIEW, calm, parts: { renderer: () => renderer, texture: async () => null }, ...more })
  const follow = (next) => { field = fieldOf(next, { before: field }); return engine.setField(field) }
  follow(state)
  await engine.loading
  await pass(200)
  const leave = present(engine)
  await pass(200)
  assert.ok(engine.field && engine.fx.ready, 'it did not come on screen')
  return { engine, renderer, canvas, leave, follow }
}
/** Plays a move as the board does (components/AnimationLayer.jsx). landed: when its result was applied, in ms from its start. */
function play(animation, apply = null) {
  const scene = sceneOf(animation), cue = cueOf(animation.cue), landed = [], began = clock.now
  scene.duration = cue.impactMs
  const run = director.play(cue, scene, { onImpact: () => { landed.push(clock.now - began); apply?.() } })
  return { run, cue, scene, landed }
}
const blow = (from = A, to = C) => attackAnimation(from, el(from.id), el(to.id), to)
/** Runs with console.error taking notes: what it says of the choreography is a drawing that failed. */
async function listening(what) {
  const said = [], { error, warn } = console
  console.error = (...all) => said.push(all.map(String).join(' '))
  console.warn = () => {}
  try { await what() } finally { Object.assign(console, { error, warn }) }
  return said
}

/* ── The contract with the match ── */
test('a blow in person: the weapon touches when the match counts it, once, and who struck comes home', async () => {
  const { engine, follow } = await fighting()
  let touching = null
  const said = await listening(async () => {
    const { landed, cue } = play(blow(), () => { const { body } = engine.minis.get(A.id).actor; touching = { way: body.way, to: body.to } })
    assert.equal(cue.id, 'attack.crush-holo')
    await pass(cue.impactMs + 40)
    assert.equal(landed.length, 1)
    assert.ok(Math.abs(landed[0] - cue.impactMs) <= 17, `at ${landed[0]} ms instead of ${cue.impactMs}`)
    assert.deepEqual(touching, { way: 1, to: 'target' })
    const [striker, struck] = [A, C].map(({ id }) => engine.bodies.find(b => b.id === id))
    assert.ok(Math.abs(striker.x - struck.x) < struck.h, 'it is not beside whom it strikes')
    follow(with_(START, { [A.id]: { defense: 1, hasAttacked: true, canAttack: false }, [C.id]: { defense: 1 } }))
    await pass(2200)
    assert.equal(landed.length, 1)
  })
  assert.deepEqual(said, [])
  same(engine.minis.get(A.id).actor, null, 'it is still at it')
  assert.equal(engine.fight.awayFor(A.id), 0)
  assert.ok(engine.minis.get(A.id).now.down > 0.9, 'who has struck kneels')
  engine.dispose()
})

const MISHAPS = {
  'the page is hidden halfway': () => { page.hidden = true; page.say('visibilitychange') },
  'the frames stop': () => { clock.stalled = true },
  'the engine leaves halfway': ({ engine }) => engine.dispose(),
  'its context is lost': ({ canvas }) => canvas.say('webglcontextlost'),
  'every figure fails': ({ engine }) => { engine.minis.get(A.id).actor.play = () => { throw new Error('no') } },
}
for (const [what, happens] of Object.entries(MISHAPS)) {
  test(`the result arrives once, and in time: ${what}`, async () => {
    const all = await fighting()
    await listening(async () => {
      const { landed, cue, run } = play(blow())
      await pass(300)
      assert.deepEqual(landed, [])
      happens(all)
      // (nobody waits for a blow that cannot be seen)
      if (page.hidden) assert.equal(landed.length, 1, 'the hidden page still holds the result')
      await pass(3000)
      assert.equal(landed.length, 1)
      assert.ok(landed[0] <= cue.impactMs + 170, `${landed[0]} ms, for ${cue.impactMs}`)
      assert.ok(run.done)
    })
    all.engine.dispose()
    same(presenter.current, null)
  })
}

test('hidden from the start, or with everything it draws failing, the result still arrives once', async () => {
  const { engine } = await fighting()
  page.hidden = true
  const { landed } = play(blow())
  assert.deepEqual(landed, [0])
  page.hidden = false
  const { figures, places: seen } = presenter.current
  presenter.take({ ...presenter.current, figures: { ...figures, act() { throw new Error('no figure') } }, places: { ...seen, unit() { throw new Error('no place') } } })
  engine.fx.emit = engine.fx.ribbon = engine.fx.number = () => { throw new Error('no drawing') }
  const said = await listening(async () => {
    const { landed: other, cue } = play({ ...blow(), startRect: { left: 0, top: 0, width: 9, height: 9 }, endRect: { left: 50, top: 0, width: 9, height: 9 } })
    await pass(2500)
    assert.equal(other.length, 1)
    assert.ok(Math.abs(other[0] - cue.impactMs) <= 17)
  })
  assert.ok(said.some(line => /no figure/.test(line)))
  presenter.take(null)
  engine.dispose()
})

test('a state that arrives is shown at once, wherever the blow is, and nobody is drawn away from the match', async () => {
  for (const at of [40, 400, 700, 760, 1100]) {
    const { engine, follow } = await fighting()
    play(blow())
    await pass(at)
    follow(with_(START, { [C.id]: { defense: 1 }, [B2.id]: { attack: 7 } }))
    assert.equal(engine.field.units.find(u => u.id === C.id).life, 1, `${at} ms`)
    assert.equal(engine.field.units.find(u => u.id === B2.id).left.value, 7)
    await pass(2600)
    assert.deepEqual(engine.field.units.map(u => u.id).sort(), [A, B2, C, D, E2].map(u => u.id).sort())
    assert.ok([...engine.minis.values()].every(mini => !mini.actor && !mini.moving))
    engine.dispose()
  }
})

test('the same moves end in the same match, whatever is drawn, and drawing it changes nothing of it', async () => {
  const frozen = (o) => { if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); Object.values(o).forEach(frozen) } return o }
  const start = reducer(undefined, { type: '@@test' }), side = (list) => ({ hp: 30, armor: 0, mana: 10, maxMana: 10, hand: [], field: rows(list), graveyard: [], heroPowers: [], passiveSkills: [] })
  const begin = frozen({ ...start, gamePhase: 'PLAYING', turn: 1, turnCount: 5, challenge: { level: 5 }, player1: { ...start.player1, ...side([A, B2]) }, player2: { ...start.player2, ...side([{ ...C, defense: 3 }, D, E2]) } })
  const strike = (from, to) => ({ type: 'APPLY_ATTACK_DAMAGE', payload: { attackerId: from.id, targetId: to?.id ?? null, targetIsHero: !to, damage: from.attack, playerKey: 'player1' } })
  /** What the rules say: not what is on its way on the screen, nor the hour each move was written down at. */
  const only = ({ animation, ...state }) => JSON.parse(JSON.stringify(state, (key, value) => (key === 'timestamp' ? undefined : value)))
  const moves = [[A, C], [B2, D]], plain = moves.map(([a, b]) => strike(a, b)).reduce(reducer, begin)
  const { random } = Math
  const seen = async (luck, level) => {
    let state = begin
    const { engine, follow } = await fighting(state)
    Math.random = luck
    quality.forced = level
    for (const [from, to] of moves) {
      const act = strike(from, to), move = attackAnimation(from, el(from.id), el(to.id), to)
      state = frozen(reducer(state, { type: 'INITIATE_ANIMATION', payload: { ...move, callbackAction: act } }))
      follow(state)
      play(move, () => { state = frozen(reducer(reducer(state, { type: 'END_ANIMATION' }), act)); follow(state) })
      await pass(1500)
    }
    Math.random = random
    quality.forced = null
    engine.dispose()
    return only(state)
  }
  const rules = only(plain)
  assert.deepEqual(await seen(() => 0.01, 0), rules)
  assert.deepEqual(await seen(() => 0.99, 2), rules)
  assert.notDeepEqual(rules.player2, begin.player2)
})

test('many deaths at once: the late ones play faster, and none is left out', async () => {
  const mine = Array.from({ length: 7 }, (_, i) => unit(`p1_00${1 + (i % 5)}_m${i}`)), theirs = Array.from({ length: 7 }, (_, i) => unit(`p2_00${1 + (i % 5)}_t${i}`))
  const all = [...mine, ...theirs], state = match(mine, theirs), { engine, follow } = await fighting(state)
  const died = new Map(), speeds = []
  const dies = engine.fight.dies.bind(engine.fight)
  engine.fight.dies = (id, ...rest) => { died.set(id, (died.get(id) || 0) + 1); dies(id, ...rest) }
  const spots = new Map(all.map(({ id }) => [id, places.unit(id)]))
  assert.ok([...spots.values()].every(Boolean), 'a full field, still being made when the engine took the fight, has nobody in it')
  follow(with_(state, Object.fromEntries(all.map(u => [u.id, null]))))
  const landed = []
  for (const { id } of all) {
    const scene = { id, key: `card:${id}`, place: spots.get(id), angle: 0 }
    director.queue(deathOf(id).cue, scene, { gap: 60, onImpact: (run) => { landed.push(id); speeds.push(run.speed) } })
  }
  await pass(2600)
  assert.deepEqual(landed, all.map(u => u.id), 'each one, in its order')
  assert.ok(all.every(({ id }) => died.get(id) === 1))
  assert.ok(Math.max(...speeds) > 1.5 * Math.min(...speeds), `${speeds}`)
  assert.equal(engine.field.units.length, 0, 'the field was not left empty')
  assert.equal(engine.minis.size, 2)
  engine.dispose()
})

/* ── Who shows it ── */
test('whatever moves a card or a portrait has its own way here, and every score of the game can be played', async () => {
  const { engine } = await fighting()
  const own = presenter.current.ops
  assert.deepEqual([...Object.keys(CARD_OPS), ...Object.keys(DEATH_CARD_OPS)].filter(op => !own[op]), [], 'these would look for a card on the page')
  for (const op of Object.keys(own)) assert.ok(op in OPS.any, `${op} is of no score`)
  const said = await listening(async () => {
    for (const cue of Object.values(CUES)) {
      const from = places.unit(A.id), to = places.unit(C.id), body = { x: to.x, y: to.y }
      const scene = { id: D.id, side: 'player2', key: `card:${D.id}`, place: places.unit(D.id), from, to, ends: [{ ...to, key: `card:${C.id}`, at: body }], damage: 4, angle: 1, school: 'fire', caster: 'player1', animation: { damage: 4 }, duration: cue.impactMs, title: 'x', start: { height: 90 }, end: { height: 90 } }
      let landed = 0
      director.play(cue, scene, { onImpact: () => landed++, speed: 4 })
      await pass(cue.totalMs / 4 + 32)
      assert.equal(landed, 1, cue.id)
      engine.settle()
    }
  })
  assert.deepEqual(said, [])
  engine.dispose()
})

test('it takes the fight and gives it back to whoever had it, once', async () => {
  const cards = { ready: true, emit() {}, number() {} }, back = [particles.take(cards), painters.take(cards)]
  const { engine, leave } = await fighting()
  same(particles.current, engine.fx)
  same(painters.current, engine.fx)
  assert.ok(holograms.has(A.id) && holograms.hasHero('player2'), 'the moves ask for the figures of the engine')
  leave()
  same(particles.current, cards)
  same(painters.current, cards)
  same(presenter.current, null)
  const again = present(engine)
  same(particles.current, engine.fx)
  engine.dispose()
  again()
  same(particles.current, cards)
  same(painters.current, cards)
  same(presenter.current, null)
  back.forEach(give => give())
  same(particles.current, null)
})

test('with less motion asked for, nobody goes anywhere: the wound shows, and the match goes on', async () => {
  calm = true
  try {
    const { engine } = await fighting()
    const { landed, cue } = play(blow())
    await pass(cue.impactMs + 40, () => assert.ok([...engine.minis.values()].every(mini => !mini.actor)))
    assert.equal(landed.length, 1)
    assert.equal(engine.fx.sprites.list.length, 1, 'the number of the wound')
    engine.dispose()
  } finally { calm = false }
})

test('a fight asks nothing of the page, which would have to lay itself out for it', async () => {
  const { engine, canvas, follow } = await fighting()
  const power = { id: 'hero_mage', effect: 'damage', amount: 4, name: 'x' }
  await pass(20)
  play(blow())
  await pass(1200)
  play(attackAnimation(B2, el(B2.id), el(E2.id), E2))
  await pass(1200)
  play(heroPowerAnimation(power, 'player1', el(D.id)))
  await pass(1200)
  follow(with_(START, { [D.id]: null }))
  await pass(1200)
  assert.equal(canvas.asked, 0) // (an element asked for its place throws: see el)
  // Told that the page has scrolled, what is asked for in its px goes with it
  const before = places.unit(A.id)
  engine.stay({ left: 90, top: 20 })
  assert.deepEqual([places.unit(A.id).x, Math.round(before.y - places.unit(A.id).y)], [before.x, 40])
  engine.dispose()
})

/* ── Who falls, who comes in ── */
test('who has fallen is seen in its place until its death is over, and cannot be chosen; then the row closes', async () => {
  const { engine, follow } = await fighting()
  const box = engine.rectOf(C.id), at = [(box.left + box.right) / 2, (box.top + box.bottom) / 2], beside = engine.minis.get(D.id).now.x
  assert.equal(engine.at(...at), C.id)
  const { stays, cue } = deathOf(C.id), place = places.unit(C.id)
  follow(with_(START, { [C.id]: null }))
  director.play(cue, { id: C.id, key: `card:${C.id}`, place, angle: 0 })
  assert.deepEqual(engine.field.units.filter(u => u.row === 'theirs.melee').map(u => [u.id, !!u.fallen]), [[C.id, true], [D.id, false]])
  assert.notEqual(engine.at(...at), C.id)
  await pass(stays / 2)
  assert.equal(engine.minis.get(D.id).now.x, beside, 'the row closed over who was dying')
  await pass(stays / 2 + 400)
  assert.equal(engine.minis.has(C.id), false)
  await pass(300)
  assert.equal(engine.minis.get(D.id).now.x, L.slotOf(engine.arrangement, 'theirs.melee', 0, 1).x)
  engine.dispose()
})

test('a blow that is answered: the wound of who struck shows with the answer, before it goes home', async () => {
  const { engine, follow } = await fighting()
  const { cue } = play(blow(), () => follow(with_(START, { [A.id]: { defense: 1 }, [C.id]: { defense: 1 } })))
  await pass(cue.impactMs + 20)
  const answer = engine.fight.answerIn(A.id), away = engine.fight.awayFor(A.id)
  assert.ok(answer > 60 && answer < 260, `${answer} ms`)
  assert.ok(away > answer + 200, 'it left before it was struck back')
  assert.ok(engine.minis.get(C.id).actor.back, 'nobody strikes back')
  engine.dispose()
  // Who shoots takes no answer
  const other = await fighting()
  const shot = play(attackAnimation(B2, el(B2.id), el(E2.id), E2), () => other.follow(with_(START, { [E2.id]: { defense: 1 } })))
  await pass(shot.cue.impactMs + 60)
  assert.equal(other.engine.fight.answerIn(B2.id), null)
  assert.equal(other.engine.minis.get(E2.id).actor?.back ?? null, null)
  other.engine.dispose()
})

test('who comes in lands on its base, and is chosen from the first moment', async () => {
  const { engine, follow } = await fighting()
  const N = unit('p1_010_n')
  follow({ ...START, player1: { ...START.player1, field: rows([A, N, B2]) } })
  let highest = 0
  await pass(260, () => { highest = Math.max(highest, engine.minis.get(N.id)?.feet.y ?? 0) })
  const mini = engine.minis.get(N.id)
  assert.ok(highest > 0.5, 'it did not come from above')
  const box = engine.rectOf(N.id)
  assert.equal(engine.at((box.left + box.right) / 2, box.bottom - 4), N.id)
  await pass(900)
  assert.ok(!mini.actor && Math.abs(mini.feet.y - L.LIFT) < 0.01)
  engine.dispose()
})

/* ── The board above it (hooks/useBoardFX.js): what follows from a move ── */
/** Told of each state as React tells it: once the field inside it knows (Battlefield.jsx). Only its hook, without a page to draw. */
function boardOver(follow) {
  const { ReactCurrentDispatcher: react } = React.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED, kept = []
  return (state) => {
    follow(state)
    const effects = [], old = react.current
    let at = 0
    const keep = (first) => { const i = at++; return (kept[i] ??= first()) }
    const effect = (what, on) => { const own = keep(() => ({ on: null })); if (!own.on || on.some((o, i) => o !== own.on[i])) effects.push(what); own.on = on }
    react.current = { useRef: (value) => keep(() => ({ current: value })), useLayoutEffect: effect, useEffect: effect, useContext: () => ({ t: (key) => key }) }
    try { useBoardFX(state) } finally { react.current = old }
    effects.forEach(what => what())
  }
}
/** Takes note of every call of a method while `what` goes on. */
async function noting(owner, method, what) {
  const calls = [], own = owner[method]
  owner[method] = function (...all) { calls.push(all); return own.apply(this, all) }
  try { await what() } finally { owner[method] = own }
  return calls
}

test('an area spell falls on each one where they stand now, though the field was framed again since the match last changed', async () => {
  const { engine, follow } = await fighting(), tell = boardOver(follow), spots = {}
  tell(START)
  engine.setView({ ...VIEW, area: { x: 300, y: 60, width: 700, height: 440 }, page: { left: 90, top: 10 } })
  await pass(200)
  for (const { id } of [C, D, E2]) spots[id] = places.unit(id)
  const said = []
  const drawn = await noting(combatFX, 'wonder', async () => {
    said.push(...await listening(async () => {
      tell({ ...with_(START, { [C.id]: null, [D.id]: { defense: 1 }, [E2.id]: { defense: 1 } }), lastSpell: { n: 1, player: 'player1', cardId: 'p1_046', effects: ['SPELL_DAMAGE_ALL'] } })
      await pass(1600)
    }))
  })
  // (coming: from where it falls; the same ones land after)
  const holy = drawn.filter(([, , , coming]) => coming).map(([, { x, y }]) => [Math.round(x), Math.round(y)])
  assert.deepEqual(holy, Object.values(spots).map(({ x, y }) => [Math.round(x), Math.round(y)]))
  assert.deepEqual(said, [])
  engine.dispose()
})

test('who a unit strikes as it comes in is hurt, and falls, when what it brings lands', async () => {
  await pass(5000) // (how the ones of the last test died is forgotten)
  const N = unit('p1_020_n', 'ranged', { voice: 'thunder', effects: [{ type: 'BATTLECRY', effect: 'DAMAGE_ALL_ENEMIES', value: 4 }] })
  const start = { ...START, player1: { ...START.player1, hand: [N] } }
  const { engine, follow } = await fighting(start), tell = boardOver(follow)
  tell(start)
  noteArea('lightning', 380) // (as useMatchVoices notes it, before the board is drawn)
  const next = with_(start, { [C.id]: null, [D.id]: { defense: 1 } })
  next.player1 = { ...next.player1, hand: [], field: rows([A, B2, N]) }
  let numbers, begun = null
  const died = [], { dies } = engine.fight
  engine.fight.dies = function (...all) { died.push(all); return dies.apply(this, all) }
  {
    numbers = await noting(combatFX, 'floatNumber', async () => {
      tell(next)
      await pass(300)
      begun = died.length
      await pass(1500)
    })
  }
  assert.equal(begun, 0, 'it fell before it was struck')
  assert.deepEqual(died.map(([id]) => id), [C.id])
  const wound = numbers.find(([, , , , { key }]) => key === `card:${D.id}`)
  assert.ok(wound?.[4].delay > 0.3 && wound[4].delay < 0.5, 'its number does not wait')
  await pass(2500) // (the area is forgotten)
  engine.dispose()
})

test('each blow shakes a hero more; the third throws them to the floor until their turn, and then they get up', async () => {
  const { engine, follow } = await fighting(), hero = () => engine.minis.get('hero:player1')
  const height = () => { const r = engine.rectOf('hero:player1'); return r.bottom - r.top }
  const grunts = [], { grunt } = voices
  voices.grunt = async (key) => { grunts.push([key, clock.now]) }
  let state = { ...START, turn: 2 }
  follow(state)
  await pass(300)
  const tall = height(), low = [] // how badly each blow took them
  for (const hp of [26, 22, 18]) {
    state = { ...state, player1: { ...state.player1, hp } }
    follow(state)
    holograms.hurt('player1')
    low.push(engine.fight.beaten.get('hero:player1'))
    await pass(2200)
  }
  await pass(1000) // (they fall, bounce, and try to get up)
  assert.deepEqual(low, [1, 2, 3])
  assert.deepEqual(grunts.map(([key]) => key), ['player1'], 'the grunt is of the third blow, once')
  voices.grunt = grunt
  assert.ok(hero().actor?.lies, 'they are still on their feet')
  assert.ok(!engine.fight.busy, 'lying down keeps the field awake')
  await pass(4000)
  assert.ok(hero().actor?.lies, 'they got up before their turn')
  follow({ ...state, turn: 1, turnCount: 6 })
  await pass(600)
  assert.ok(hero().actor?.fall, 'they got up at once')
  await pass(3200)
  assert.ok(!hero().actor?.fall && !engine.fight.beaten.get('hero:player1'), 'they are still down')
  assert.ok(Math.abs(height() - tall) < 2)
  engine.dispose()
})

test('who falls dies once, who comes in lands once, and the last blow is seen on the hero who lost', async () => {
  const { engine, follow } = await fighting(), tell = boardOver(follow), N = unit('p2_003_n')
  tell(START)
  const next = with_(START, { [C.id]: null })
  next.player2.field.melee.push(N)
  let landed, fell
  const died = await noting(engine.fight, 'dies', async () => {
    landed = await noting(combatFX, 'arrive', async () => { tell(next); await pass(2000) })
  })
  assert.deepEqual(died.map(([id]) => id), [C.id])
  assert.equal(landed.length, 1)
  const at = places.unit(N.id)
  assert.ok(Math.hypot(landed[0][0].x - at.x, landed[0][0].y - at.y) < 60, 'it did not land where it stands')
  fell = await noting(engine.fight, 'fall', async () => {
    tell({ ...next, player2: { ...next.player2, hp: 0 }, gameOver: true, winner: 'player1' })
    await pass(400)
    assert.ok(engine.minis.get('hero:player2').actor?.death, 'nothing is seen of it')
    await pass(1500)
  })
  assert.deepEqual(fell, [['player2']])
  engine.dispose()
})

/* ── What is drawn ── */
test('the effects are told of each one where its figure is seen, on the page', async () => {
  const { engine } = await fighting()
  for (const { id } of [A, B2, C, D, E2]) {
    const told = places.unit(id), seen = engine.bodies.find(b => b.id === id), rect = places.rect(el(id))
    // (as tall as it is, but for one so big that what goes round it would cover its neighbours)
    assert.ok(Math.hypot(told.x - seen.x, told.y - seen.y) < 3 && told.h < seen.h + 4 && told.h > seen.h * 0.75, `${id}: ${JSON.stringify(told)} / ${seen.x}, ${seen.y}, ${seen.h}`)
    assert.ok(Math.abs(rect.left + rect.width / 2 - told.x) < 0.01 && Math.abs(rect.height - told.h) < 0.01)
  }
  for (const key of ['player1', 'player2']) assert.ok(places.hero(key).h > places.unit(A.id).h, 'a hero is bigger')
  const lane = places.lane('player2', 'melee'), one = places.unit(C.id)
  assert.ok(Math.abs(lane.x - lane.w / 2 - VIEW.page.left) > 0 && one.y > lane.y - lane.h / 2 && one.y < lane.y + lane.h / 2)
  engine.dispose()
})

test('a cure shows one number, whether the match says it with the gesture or late', async () => {
  const healer = unit('p1_003_h', 'ranged', { healValue: 3, attack: 0 }), state = match([{ ...A, defense: 1 }, healer], [C]), { engine } = await fighting(state)
  const { cue } = play(healAnimation(3, el(healer.id), el(A.id)))
  await pass(cue.impactMs + 30)
  const at = places.unit(A.id), shown = () => engine.fx.sprites.list.filter(s => s.key === `card:${A.id}`).length
  assert.equal(shown(), 1)
  // The board counts it when the state arrives (hooks/useBoardFX.js): it has been shown already, then and when the server corrects it
  assert.equal(combatFX.marked(at.x, at.y, 'heal', 900, `card:${A.id}`), true)
  await pass(2500)
  assert.equal(combatFX.marked(at.x, at.y, 'heal', 900, `card:${A.id}`), true)
  assert.equal(shown(), 0, 'it stays only to be read')
  engine.dispose()
})

test('a whole row struck at once: no number hides another, and each one is read', async () => {
  const row = Array.from({ length: 7 }, (_, i) => unit(`p2_00${1 + (i % 5)}_t${i}`)), { engine } = await fighting(match([A], row))
  for (const { id } of row) { const at = places.unit(id); combatFX.floatNumber(at.x, at.y, 12, 'damage', { key: `card:${id}`, counted: true }) }
  const { sprites } = engine.fx
  await pass(900, () => {
    const boxes = Array.from({ length: sprites.mesh.geometry.instanceCount }, (_, i) => ({ x: sprites.box.getX(i), y: sprites.box.getY(i), w: sprites.box.getZ(i), h: sprites.box.getW(i) })).sort((a, b) => a.x - b.x)
    if (!boxes.length) return
    assert.equal(boxes.length, 21, 'a sign and two digits each')
    boxes.forEach((b, i) => {
      assert.ok(b.h >= 18, `${b.h} px tall`)
      if (boxes[i + 1]) assert.ok(b.x + b.w / 2 <= boxes[i + 1].x - boxes[i + 1].w / 2 + b.w * 0.25, `${i}: ${b.x} and ${boxes[i + 1].x}, of ${b.w}`)
    })
  })
  engine.dispose()
})

test('however much happens at once, no level draws more than its own', async () => {
  for (const [level, name] of B.LEVELS.entries()) {
    const { engine } = await fighting(), { fx } = engine, budget = B.budgetOf(name)
    quality.forced = level
    await pass(60)
    assert.equal(engine.diagnostics().level, name)
    const at = places.unit(C.id), most = { sparks: 0, marks: 0, chunks: 0, ribbon: 0, lamps: 0 }
    for (let i = 0; i < 60; i++) for (const kind of ['explosion', 'storm', 'holy', 'slash', 'legendary']) combatFX.play(kind, at.x + (i % 9) * 30, at.y, { size: 150 })
    fx.shatter(Array.from({ length: 2000 }, () => ({ x: 0, y: 1, z: 0, color: [1, 1, 1] })), { size: 0.1, tint: [1, 1, 1] })
    await pass(1200, () => {
      const { ground, mid, top } = fx.pools
      const now = { sparks: Math.max(mid.top, top.top), marks: ground.top, chunks: fx.chunks.top, ribbon: fx.strips.drawn, lamps: engine.light.nlBlast.value.filter(b => b.w > 0).length }
      for (const key of Object.keys(most)) most[key] = Math.max(most[key], now[key])
    })
    assert.ok(most.sparks > 100 && most.sparks <= budget.sparks && most.marks <= budget.marks && most.chunks <= budget.chunks && most.ribbon <= budget.ribbon && most.lamps <= budget.blasts, `${name}: ${JSON.stringify(most)}`)
    await pass(4000)
    assert.equal(fx.busy, false, 'something stays in the air')
    engine.dispose()
  }
  quality.forced = null
})

/* ── The gestures (poses.js): only numbers ── */
const JOINTS = { left: 1, right: 1, nod: 1 }
/** A gesture from its start to its end, `step` ms at a time: the whole body at each moment. */
function moments(gesture, ends, step = 4) {
  const all = []
  for (let e = 0; e <= ends; e += step) { const b = P.body(), p = restPose(), l = P.look(); gesture(e, b, p, l); all.push({ e, ...b, look: { ...l } }) }
  return all
}
const JUMPS = { way: 0.09, hop: 0.09, bend: 0.12, twist: 0.2, sx: 0.05, sy: 0.05, turn: 0.12, push: 0.06, tip: 0.05 } // the most each may change in 4 ms
/** hurry: how much less time than usual it has. */
const smooth = (name, all, hurry = 1) => all.forEach((now, i) => {
  if (!i) return
  for (const [key, most] of Object.entries(JUMPS)) assert.ok(Math.abs(now[key] - all[i - 1][key]) <= most * hurry, `${name}: ${key} jumps from ${all[i - 1][key].toFixed(2)} to ${now[key].toFixed(2)} at ${now.e} ms`)
})

test('a blow goes, touches at its instant, holds there and comes back, with nothing that jumps', () => {
  // A unit's blow lands in 720 ms, or 480 with the fights asked to be fast; a hero's headbutt in as little as 300
  for (const [D, hero] of [[720, false], [480, false], [720, true], [300, true]]) for (const damage of [1, 5, 12]) {
    const plan = P.blowOf(D, damage), name = `${D} ms, ${damage}${hero ? ', hero' : ''}`
    const all = moments((e, b, p) => P.blow(plan, e, b, p, JOINTS, e / 62), P.homeAt(plan) + 200)
    smooth(name, all, Math.max(1, 480 / D))
    const at = (e) => all.find(m => m.e >= e)
    assert.equal(at(D - 8).way, 1, `${name}: it is not there when it touches`)
    assert.ok(at(D).to === 'target' && at(D + plan.hold - 8).way === 1)
    assert.ok(all.filter(m => m.e > D && m.e < D + plan.hold - 4).every(m => Math.abs(m.bend - at(D + 8).bend) < 0.02), `${name}: it does not hold as it lands`)
    assert.ok(all.at(-1).way < 0.001 && all.at(-1).hop < 0.001, `${name}: it is not home`)
    assert.ok(P.blowOf(D, 12).hold >= P.blowOf(D, 1).hold)
    assert.ok(all.every(m => m.hop === 0), `${name}: it leaps`)
    assert.ok(all.filter(m => m.way > 0.02 && m.way < 0.98).every(m => m.step === 1), `${name}: it goes without running`)
  }
})

test('mine look at the enemy, on their feet and on their knee, and go and come back running, past the others', async () => {
  const { engine, follow } = await fighting(), looks = (id) => { const mini = engine.minis.get(id); return Math.cos(mini.yaw.rotation.y + (mini.shared.body.yaw || 0)) }
  const all = () => { for (const { id } of [A, B2]) assert.ok(looks(id) < -0.8, `${id} turns its back on the enemy: ${looks(id)}`); for (const { id } of [C, D, E2]) assert.ok(looks(id) > 0.8, `${id} does not look at mine`) }
  all()
  const floor = [], ahead = []
  const { cue } = play(blow(A, D))
  await pass(cue.impactMs - 40, () => { const { actor, now, ground } = engine.minis.get(A.id); if (actor?.body.way > 0.3 && actor.body.way < 0.9) { floor.push(ground + now.lift + actor.off.y); ahead.push(looks(A.id)) } })
  assert.ok(floor.length > 5 && Math.max(...floor) < 0.03, `it leaves the floor: ${Math.max(...floor)}`)
  assert.ok(ahead.every(v => v < 0.3), 'it runs backwards')
  follow(with_(START, { [A.id]: { hasAttacked: true, canAttack: false }, [D.id]: { defense: 1 } }))
  await pass(2400)
  assert.ok(engine.minis.get(A.id).now.down > 0.9)
  all()
  engine.dispose()
})

test('what is let go leaves the hand in time to land at its instant', () => {
  for (const style of ['bow', 'cast', 'slam']) for (const [hero, floats] of [[false, false], [true, false], [false, true]]) {
    const plan = P.shotOf(style, 720, 260, { hero, floats }), all = moments((e, b, p) => P.shot(plan, e, b, p, JOINTS), plan.ends)
    assert.equal(plan.release, 460)
    smooth(`${style}${hero ? ' hero' : ''}${floats ? ' floating' : ''}`, all)
    assert.ok(Math.abs(all.at(-1).bend) < 0.05 && Math.abs(all.at(-1).twist) < 0.05)
  }
})

test('the answer, the wound and the landing begin and end as it stands', () => {
  smooth('answer', moments((e, b, p) => P.answer({ D: 200 }, e, b, p, JOINTS), 640))
  for (const front of [1, -1]) smooth('wound', moments((e, b, p) => P.wound({ force: 1.4, front, aside: 0.5 }, Math.min(1, e / P.WOUND), b, p), P.WOUND))
  const land = moments((e, b, p, l) => P.landing({ weight: 1 }, e, b, p, l), 620)
  smooth('landing', land)
  assert.ok(land[0].hop > 1 && land.at(-1).hop === 0 && Math.abs(land.at(-1).sy - 1) < 0.01)
  const before = P.look()
  P.landing({ weight: 1 }, -20, P.body(), restPose(), before)
  assert.equal(before.gone, true, 'it is seen before its turn')
})

test('every way of dying ends with the figure gone inside its score, each in its own way', () => {
  const kinds = { 'die.stone': 'stone', 'die.freeze': 'ice', 'die.silhouette': 'lightning', 'die.melt': 'melt', 'die.ascend': 'holy', 'die.burn': 'fire', 'die.thrown': 'thrown', 'die.fail': 'machine', 'die.legend': 'legendary' }
  assert.deepEqual(Object.values(kinds).sort(), [...P.KINDS].sort())
  const ways = new Set()
  for (const cue of Object.values(CUES).filter(c => c.id.startsWith('death.') && c.tracks.card)) {
    const { op, params, dur } = cue.tracks.card[0], kind = kinds[op]
    assert.ok(kind, `${cue.id}: ${op}`)
    const all = moments((e, b, p, l) => P.dying({ kind, q: { ...params, dur } }, e, b, p, l), cue.totalMs)
    assert.ok(!all[0].look.gone && all.at(-1).look.gone, `${cue.id}: it is still there`)
    if (cue.params?.crumbleAt) assert.ok(Math.abs(all.find(m => m.look.gone).e - cue.params.crumbleAt) <= 4, 'it breaks when its dust rises')
    ways.add([all.find(m => m.look.gone).e, ...(all[20].look.tint || [])].join())
    const still = moments((e, b, p, l) => P.dying({ kind, q: { ...params, dur }, calm: true }, e, b, p, l), cue.totalMs)
    assert.ok(still.every(m => m.push === 0 && m.shake === 0 && m.sy === 1) && still.at(-1).look.gone, `${cue.id}: it moves with less motion asked for`)
  }
  assert.equal(ways.size, P.KINDS.length, 'two of them look the same')
})
