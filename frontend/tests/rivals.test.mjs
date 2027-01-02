// The rivals of the Challenge, the Story and the Dungeon since 25 December 2026: units with more life,
// more mana a turn and decks of 22 to 30 cards, drawn faster.
import test, { beforeEach } from 'node:test'
import assert from 'node:assert/strict'

const store = new Map()
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) }
const { load } = await import('./bundle.mjs')

const m = await load(`
  export { reducer } from './context/GameContext.jsx'
  export { rivalOf } from './utils/challenge.js'
  export { CHAPTERS, chapterRival } from './utils/story.js'
  export { newRun, rogueRival } from './utils/rogue.js'
  export { CARD_OPTIONS, DECK_MIN, PASSIVE } from './utils/constants.js'
  export { TOKENS, isSpell } from './utils/cards.js'
  export { INITIAL_HAND, unitsOf } from './utils/rules.js'
`)
const { reducer } = m
beforeEach(() => store.clear())

const levels = Array.from({ length: 10 }, (_, i) => i + 1)
const CURVES = {
  Challenge: levels.map(m.rivalOf),
  Story: levels.map(m.chapterRival),
  Dungeon: Array.from({ length: 20 }, (_, i) => m.rogueRival(i + 1)),
}
const printed = (id) => m.CARD_OPTIONS.P2.find(card => card.id === id)

test('the thirty cards shared with the players are all in the deck of some rival', () => {
  const held = new Set(['Challenge', 'Story'].flatMap(mode => CURVES[mode].flatMap(rival => rival.deck)))
  const missing = m.CARD_OPTIONS.P2.filter(card => Number(card.id.slice(3)) >= 68 && !held.has(card.id)).map(card => card.name)
  assert.deepEqual(missing, [])
})

test('along each mode the units live longer, the mana comes faster and the decks grow', () => {
  assert.equal(m.CHAPTERS, 10)
  for (const [mode, rivals] of Object.entries(CURVES)) rivals.forEach((rival, i) => {
    const where = `${mode} ${i + 1}`
    assert.ok(rival.unitLife >= 1, `${where}: life of the units`)
    assert.ok(rival.growth >= 2, `${where}: mana a turn`)
    assert.ok(rival.maxMana >= 10, `${where}: most mana`)
    assert.ok(rival.draw >= 1, `${where}: draws`)
    assert.ok(rival.deck.length >= 22 && rival.deck.length <= 30, `${where}: ${rival.deck.length} cards`)
    for (const id of rival.deck) {
      assert.ok(printed(id), `${where}: ${id}`)
      assert.ok(rival.deck.filter(other => other === id).length <= 3, `${where}: too many ${id}`)
    }
    // The Dungeon goes through the ten rivals again below the tenth floor
    const before = rivals[i - 1]
    if (before && i < 10) for (const lever of ['unitLife', 'growth', 'maxMana']) assert.ok(rival[lever] >= before[lever], `${where}: ${lever}`)
    if (before && i < 10) assert.ok(rival.deck.length >= before.deck.length, `${where}: cards`)
  })
})

// What they had until that day, level by level: starting mana, mana a turn, most mana and extra life of the units
const BEFORE = {
  Challenge: [[3, 1, 10, 1], [2, 2, 12, 0], [3, 2, 12, 2], [3, 2, 14, 1], [5, 2, 14, 2], [3, 2, 16, 2], [5, 2, 16, 2], [4, 2, 18, 2], [4, 2, 20, 2], [6, 3, 24, 3]],
  Story: [[3, 1, 10, 1], [3, 1, 10, 1], [3, 2, 12, 1], [2, 2, 12, 2], [3, 2, 12, 2], [3, 2, 14, 2], [3, 2, 14, 2], [3, 2, 14, 2], [3, 2, 16, 2], [3, 2, 16, 2]],
}
// The Dungeon took the Challenge's, with 1 mana a turn on the first two floors and a life more on each one below the sixth
BEFORE.Dungeon = BEFORE.Challenge.map(([mana, growth, most, life], i) => [mana, i < 2 ? 1 : growth, most, life + Math.max(0, i - 5)])

test('no rival has less mana than before on any turn, whoever plays first, nor units with as little life', () => {
  // gains: how many times his mana has grown by then (none on his first turn when he plays first)
  const manaAfter = (gains, [mana, growth, most]) => Math.min(most, mana + growth * gains)
  for (const [mode, rows] of Object.entries(BEFORE)) rows.forEach((before, i) => {
    const { mana, growth, maxMana, unitLife } = CURVES[mode][i], where = `${mode} ${i + 1}`
    assert.ok(mana >= before[0], `${where}: starts with ${mana} of mana`)
    for (let gains = 1; gains <= 12; gains++) {
      assert.ok(manaAfter(gains, [mana, growth, maxMana]) > manaAfter(gains, before), `${where}: mana after ${gains} gains`)
    }
    assert.ok(unitLife > before[3], `${where}: ${unitLife} more life`)
  })
})

/* ── In a match ── */
const POWERS = ['p1_fireblast', 'p1_draw', 'p1_armor'], PASSIVES = ['passive_spell_power', 'passive_taunt_guard', 'passive_charge_fury']
const DECK = m.CARD_OPTIONS.P1.slice(0, 15).map(card => card.id)
const setup = reducer(reducer(undefined, { type: '@@test' }), {
  type: 'APPLY_PRESET', payload: { hero: 'WARRIOR', passiveSkills: PASSIVES, deckCards: DECK, heroPowers: POWERS },
})
const begin = {
  Challenge: (level) => reducer(setup, { type: 'START_CHALLENGE', payload: { level } }),
  Story: (level) => reducer(setup, { type: 'START_CHALLENGE', payload: { level, story: true } }),
  Dungeon: (floor) => reducer(setup, { type: 'START_ROGUE', payload: { run: { ...m.newRun({ hero: 'WARRIOR', powers: POWERS, passives: PASSIVES, deck: DECK, build: {} }), floor } } }),
}
const byId = (list) => new Map(list.map(card => [card.id, card]))

test('a player starts a match with a deck of the cards that were only of the rivals', () => {
  const deckCards = Array.from({ length: 15 }, (_, i) => `p2_0${68 + i}`)
  const mine = reducer(setup, { type: 'APPLY_PRESET', payload: { hero: 'PRIESTESS', passiveSkills: PASSIVES, deckCards, heroPowers: POWERS } })
  const { player1 } = reducer(mine, { type: 'START_GAME' })
  assert.deepEqual([...player1.hand, ...player1.deck].map(card => card.id.slice(0, 6)).sort(), deckCards)
})

test('every unit of the deck has the extra life, and no spell has', () => {
  for (const [mode, start] of Object.entries(begin)) for (const level of [1, 5, 10]) {
    const { player2 } = start(level)
    const { unitLife, deck } = CURVES[mode][level - 1]
    assert.equal(player2.deck.length, deck.length)
    for (const [id, card] of byId(player2.deck)) {
      assert.equal(card.defense, printed(id).defense + (m.isSpell(card) ? 0 : unitLife), `${mode} ${level}: ${id}`)
    }
  }
})

test('the solo duel keeps the cards as printed, one draw and one mana a turn', () => {
  const start = reducer(setup, { type: 'START_GAME' })
  for (const card of start.player2.deck) assert.equal(card.defense, printed(card.id).defense)
  const playing = reducer(reducer(start, { type: 'CHOOSE_TURN', payload: { playsFirst: true } }), { type: 'START_FIRST_TURN' })
  const next = reducer(playing, { type: 'END_TURN' })
  assert.equal(next.player2.hand.length, playing.player2.hand.length + 1)
  assert.equal(next.player2.maxMana, playing.player2.maxMana + 1)
})

test('each turn the rival draws and gains the mana its card says', () => {
  for (const [mode, start] of Object.entries(begin)) for (const level of [1, 5, 10]) {
    const rival = CURVES[mode][level - 1]
    const playing = reducer(reducer(start(level), { type: 'CHOOSE_TURN', payload: { playsFirst: true } }), { type: 'START_FIRST_TURN' })
    const next = reducer(playing, { type: 'END_TURN' })
    const more = rival.passives.reduce((sum, passive) => sum + (passive.perTurn?.cards || 0), 0)
    assert.equal(next.player2.hand.length, playing.player2.hand.length + rival.draw + more, `${mode} ${level}`)
    assert.equal(next.player2.mana, Math.min(rival.maxMana, rival.mana + rival.growth), `${mode} ${level}`)
  }
})

// The Necromancer raises, calls back and summons: the whole life of a unit is the printed one, the
// extra of the level, and what its talents and passives give everything that enters the field
const NECROMANCER = 6
const rival = m.rivalOf(NECROMANCER)
const ready = (over) => {
  const start = begin.Challenge(NECROMANCER)
  return { ...start, gamePhase: 'PLAYING', turn: 2, player2: { ...start.player2, mana: 20, hand: [], field: { melee: [], ranged: [] }, graveyard: [], ...over } }
}
const whole = (card) => card.defense + rival.unitLife + (rival.talents.unitHp || 0) + (rival.passives.some(p => p.id === 'passive_hp_boost_p2') ? m.PASSIVE.vigor : 0)
const cast = (number, over = {}, target = {}) => {
  const id = `p2_${number}_spell`
  const state = ready({ ...over, hand: [{ ...printed(`p2_${number}`), id }] })
  return reducer(state, { type: 'PLAY_CARD', payload: { playerKey: 'player2', cardId: id, ...target } }).player2
}
const use = (powerId, over) => {
  const state = ready(over)
  return reducer(state, { type: 'APPLY_HERO_POWER_WITH_TARGET', payload: { playerKey: 'player2', power: state.player2.heroPowers.find(p => p.id === powerId) } }).player2
}
const zombie = printed('p2_004'), token = m.TOKENS.P2
// A unit as it falls: hurt, and with what it had won in the match
const fallen = (card) => ({ ...card, id: `${card.id}_1_1`, attack: card.attack + 3, defense: 1, canAttack: false })

test('the life is there for the units it summons by power and by card, raises, copies and takes back to the hand', () => {
  assert.ok(rival.unitLife > 0)
  const lives = (player) => m.unitsOf(player).map(unit => unit.defense)

  assert.deepEqual(lives(use('rival_raise_dead')), [whole(zombie)])
  assert.deepEqual(lives(cast('047')), [whole(token), whole(token), whole(token)])
  assert.deepEqual(lives(cast('062', { graveyard: [fallen(zombie)] })), [whole(zombie)])

  const field = { melee: [{ ...zombie, id: 'p2_004_2_2', defense: 2 }], ranged: [] }
  // Player 1 has the spell that copies: here the rival casts it
  const copy = { ...m.CARD_OPTIONS.P1.find(card => card.id === 'p1_062'), id: 'p1_062_spell' }
  const copied = reducer(ready({ field, hand: [copy] }), { type: 'PLAY_CARD', payload: { playerKey: 'player2', cardId: copy.id, targetCardId: 'p2_004_2_2' } }).player2
  assert.deepEqual(lives(copied), [2, whole(zombie)])

  const { hand, graveyard } = use('rival_recall', { graveyard: [fallen(zombie), fallen(printed('p2_010'))] })
  assert.deepEqual(hand.map(card => [card.id.slice(0, 6), card.attack, card.defense]), [['p2_004', zombie.attack - rival.attackCut, zombie.defense + rival.unitLife]])
  assert.equal(graveyard.length, 1)
  const again = reducer(ready({ hand }), { type: 'PLAY_CARD', payload: { playerKey: 'player2', cardId: hand[0].id } }).player2
  assert.deepEqual(lives(again), [whole(zombie)])
})
