import test, { beforeEach } from 'node:test'
import assert from 'node:assert/strict'

const store = new Map()
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) }
const { load } = await import('./bundle.mjs')

// The Dungeon since 20 December 2026: improvements, relics, forging and spoils (rogue.js, boons.js)
const m = await load(`
  export { reducer } from './context/GameContext.jsx'
  export * as rogue from './utils/rogue.js'
  export { rivalOf } from './utils/challenge.js'
  export * as boons from './utils/boons.js'
  export { gameText } from './utils/gameText.js'
  export { CARD_OPTIONS } from './utils/constants.js'
`)
const { reducer, rogue, boons, gameText, CARD_OPTIONS } = m
const DECK = ['p1_001', 'p1_002', 'p1_003', 'p1_004', 'p1_005', 'p1_006', 'p1_008', 'p1_009', 'p1_010', 'p1_012', 'p1_013', 'p1_016', 'p1_019', 'p1_024', 'p1_045']
const run = (more = {}) => ({ ...rogue.newRun({ hero: 'WARRIOR', powers: ['p1_fireblast', 'p1_draw', 'p1_armor'], passives: ['passive_spell_power', 'passive_taunt_guard', 'passive_charge_fury'], deck: DECK, build: {} }), offline: true, ...more })
beforeEach(() => store.clear())
const start = (r) => reducer(reducer(undefined, { type: '@@test' }), { type: 'START_ROGUE', payload: { run: r } })

test('each floor offers one for the hero, one for the units and one of tactics, always the same', () => {
  for (let floor = 1; floor < 30; floor++) {
    const offers = boons.boonOffers(floor, []).map(boons.boonOf)
    assert.equal(offers.length, 3)
    assert.deepEqual(offers.map(b => b.kind), floor % 5 ? ['hero', 'units', 'tactics'] : ['relic', 'relic', 'relic'])
    assert.deepEqual(boons.boonOffers(floor, []), boons.boonOffers(floor, []))
  }
})

test('nothing is offered beyond its most, and there is always something until all is taken', () => {
  let taken = []
  for (let floor = 1; floor < 200; floor++) {
    const offers = boons.boonOffers(floor, taken)
    assert.equal(new Set(offers).size, offers.length)
    for (const id of offers) assert.ok(boons.boonCount(taken, id) < boons.boonOf(id).max)
    if (offers.length) taken = [...taken, offers[0]]
  }
  for (const b of boons.BOONS) assert.ok(boons.boonCount(taken, b.id) <= b.max)
  assert.ok(boons.BOONS.every(b => b.kind === 'relic' || boons.boonCount(taken, b.id) === b.max))
})

test('winning a floor gives one reward: an improvement, a card or a forging, never two', async () => {
  const { run: won } = await rogue.finishFloor(run(), { won: true, life: 20, rounds: 5, fullHp: 30 })
  assert.equal(won.floor, 2)
  assert.equal(won.wounds, 6)
  const { spoils } = won.reward
  const forge = spoils.findIndex(s => s.type === 'forge'), card = spoils.findIndex(s => s.type === 'card')
  const taken = (r) => [r.boons.length, r.deck.length - DECK.length, Object.keys(r.forged).length, r.reward]
  // Whatever is tried after the first choice, nothing else comes
  const all = (r) => rogue.takeSpoil(rogue.takeSpoil(rogue.takeBoon(r, 'mana'), forge, 'p1_006'), card)

  assert.deepEqual(taken(all(rogue.takeBoon(won, won.reward.boons[2]))), [1, 0, 0, null])
  rogue.saveRun(won)
  assert.ok(rogue.takeSpoil(won, forge, 'p1_045').reward, 'a spell cannot be forged')
  assert.deepEqual(taken(all(rogue.takeSpoil(won, forge, 'p1_006'))), [0, 0, 1, null])
  rogue.saveRun(won)
  assert.deepEqual(taken(all(rogue.takeSpoil(won, card))), [0, 1, 0, null])
})

test('a run saved between the two choices there used to be still takes its spoil', () => {
  const r = run({ boons: ['mana'], reward: { boons: null, spoils: [{ type: 'rest' }] }, wounds: 9 })
  rogue.saveRun(r)
  const after = rogue.takeSpoil(rogue.loadRun(), 0)
  assert.deepEqual([after.wounds, after.boons, after.reward], [0, ['mana'], null])
})

test('throwing a card away takes one copy', () => {
  const r = run({ reward: { boons: null, spoils: [{ type: 'purge' }] } })
  rogue.saveRun(r)
  assert.equal(rogue.takeSpoil(r, 0, 'p1_001').deck.length, DECK.length - 1)
})

test('cauterizing heals more of what was lost', async () => {
  const { run: won } = await rogue.finishFloor(run({ boons: ['salve', 'salve'] }), { won: true, life: 10, rounds: 5, fullHp: 30 })
  assert.equal(won.wounds, 6) // 20 lost, 70% healed
})

test('the improvements reach the match', () => {
  const plain = start(run({ floor: 3 })), state = start(run({ floor: 3, boons: ['mana', 'crown', 'life', 'plate', 'hand', 'blades', 'colossi', 'horde', 'pact'], forged: { p1_024: 2 } }))
  assert.equal(state.player1.maxMana, plain.player1.maxMana + 3)
  assert.equal(state.player1.mana, state.player1.maxMana)
  assert.equal(state.player1.hp, plain.player1.hp + 6)
  assert.equal(state.player1.armor, plain.player1.armor + 4)
  const opened = reducer(state, { type: 'CHOOSE_TURN', payload: { playsFirst: true } })
  assert.equal(opened.player1.hand.length, 5)

  const play = (from, id) => {
    const hand = [from.player1.deck.find(c => c.id === id)].map(c => ({ ...c, id: `${c.id}_1` }))
    const ready = { ...from, gamePhase: 'PLAYING', turn: 1, player1: { ...from.player1, mana: 10, hand } }
    const { player1 } = reducer(ready, { type: 'PLAY_CARD', payload: { cardId: `${id}_1`, playerKey: 'player1' } })
    const unit = [...player1.field.melee, ...player1.field.ranged][0]
    return [unit.attack, unit.defense, player1.mana]
  }
  const added = (id) => play(state, id).map((v, i) => v - play(plain, id)[i])
  assert.deepEqual(added('p1_024'), [1 + 2 + 4, 2 + 4, 1], 'blades, colossi, two forgings and the pact')
  assert.deepEqual(added('p1_001'), [2, 1, 0], 'blades and horde')
  assert.deepEqual(added('p1_010'), [1, 0, 0], 'only blades')
})

test('the rivals keep up: more of their life on each floor', () => {
  const share = (floor) => rogue.rogueRival(floor).hp
  assert.ok(share(9) > share(1))
})

test('their units start with more attack than in the Challenge and never stop getting stronger', () => {
  const { attackCut, unitLife, growth } = rogue.rogueRival(1)
  assert.deepEqual([attackCut, unitLife, growth], [-2, 2, 2])
  assert.ok(rogue.rogueRival(1).talents.powerDamage > m.rivalOf(1).talents.powerDamage, 'their powers hurt more')
  for (let floor = 2; floor <= 40; floor++) {
    const now = rogue.rogueRival(floor), before = rogue.rogueRival(floor - 1)
    assert.ok(now.attackCut <= before.attackCut, `attack on floor ${floor}`)
    assert.ok(now.unitLife >= before.unitLife, `life on floor ${floor}`)
    assert.ok(now.growth >= before.growth, `mana on floor ${floor}`)
  }
  const deep = start(run({ floor: 20 })).player2
  assert.ok(deep.attackCut < 0 && deep.unitLife > 0)
  const card = CARD_OPTIONS.P2.find(c => c.id === deep.deck[0].id)
  assert.equal(deep.deck[0].attack, card.attack - deep.attackCut)
  assert.equal(deep.deck[0].defense, card.defense + deep.unitLife)
})

test('a run saved before the improvements goes on', () => {
  const old = run({ floor: 4, bonusHp: 8, reward: [{ type: 'card', card: 'p1_013' }, { type: 'rest' }] })
  delete old.boons
  delete old.forged
  rogue.saveRun(old)
  const now = rogue.loadRun()
  assert.deepEqual(now.boons, [])
  assert.equal(now.reward.boons.length, 3)
  assert.ok(now.reward.spoils.length >= 3)
  assert.equal(now.bonusHp, 8)
})

test('every improvement has its English', () => {
  for (const b of boons.BOONS) for (const text of [b.name, b.text]) assert.notEqual(gameText('en', text), text, text)
})
