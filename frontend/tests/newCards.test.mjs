import test from 'node:test'
import assert from 'node:assert/strict'
import { load } from './bundle.mjs'

// The effects and spells of 23 December 2026 (the same rules in MatchRules.java), and the units a
// prediction must not bring into being. The pictures are stood in for by their paths
globalThis.__glob = () => new Proxy({}, { get: (_, path) => String(path) })
const m = await load(`
  export { reducer } from './context/GameContext.jsx'
  export { CARD_OPTIONS } from './utils/constants.js'
  export { TOKENS } from './utils/cards.js'
  export { multiplayerView } from './utils/onlineMatch.js'
`)
const { reducer, CARD_OPTIONS } = m
const ALL = [...CARD_OPTIONS.P1, ...CARD_OPTIONS.P2]
const catalog = (id) => structuredClone(ALL.find(c => c.id === id))
/** A unit of the catalog already on the field, as if it had come in a turn ago. */
const onField = (id, tag, extra = {}) => ({ ...catalog(id), id: `${id}_${tag}`, canAttack: true, turnPlayed: 1, ...extra })
const field = (units) => ({ melee: units.filter(u => u.type.lane === 'melee'), ranged: units.filter(u => u.type.lane === 'ranged') })
const units = (player) => [...player.field.melee, ...player.field.ranged]
const has = (unit, effect) => unit.effects.some(e => e.effect === effect)

function match({ mine = [], theirs = [], hand = [], graveyard = [] } = {}) {
  const start = reducer(undefined, { type: '@@test' })
  return {
    ...start, gamePhase: 'GAME', turn: 1, turnCount: 5,
    player1: { ...start.player1, hp: 30, armor: 0, mana: 10, maxMana: 10, hand, field: field(mine), graveyard },
    player2: { ...start.player2, hp: 30, armor: 0, mana: 10, maxMana: 10, hand: [], field: field(theirs), graveyard: [] },
  }
}
const play = (state, card, targetCardId = null) =>
  reducer(state, { type: 'PLAY_CARD', payload: { cardId: card.id, playerKey: 'player1', targetCardId, targetIsHero: false } })
const cast = (id, setup, targetCardId) => {
  const card = catalog(id)
  return play(match({ ...setup, hand: [card] }), card, targetCardId)
}

const weak = () => onField('p2_002', 'weak') // the weaker of the two
const strong = () => onField('p2_013', 'strong')

test('arriving freezes the enemy that hits the hardest, and only that one', () => {
  const next = cast('p1_015', { theirs: [weak(), strong()] })
  const [a, b] = ['p2_002_weak', 'p2_013_strong'].map(id => units(next.player2).find(c => c.id === id))
  assert.equal(has(a, 'FROZEN'), false)
  assert.equal(has(b, 'FROZEN'), true)
})

test('the shield is for the others, and nothing hurts them until the owner plays again', () => {
  const next = cast('p1_055', { mine: [onField('p1_004', 'mate')] })
  const mate = units(next.player1).find(c => c.id === 'p1_004_mate')
  const paladin = units(next.player1).find(c => c.id !== 'p1_004_mate')
  assert.equal(has(mate, 'SHIELDED'), true)
  assert.equal(has(paladin, 'SHIELDED'), false)
  // The other side's turn: a blow does nothing to who is shielded
  const theirs = { ...next, turn: 2, player2: { ...next.player2, field: field([strong()]) } }
  const hit = reducer(theirs, { type: 'APPLY_ATTACK_DAMAGE', payload: { attackerId: 'p2_013_strong', targetId: mate.id, targetIsHero: false, damage: 9, playerKey: 'player2' } })
  assert.equal(units(hit.player1).find(c => c.id === mate.id)?.defense, mate.defense)
  // And it wears off when the owner's turn comes back
  const back = reducer(hit, { type: 'END_TURN' })
  assert.equal(units(back.player1).every(c => !has(c, 'SHIELDED')), true)
})

test('the weakening takes attack from the enemy units, never below nothing', () => {
  const next = cast('p2_058', { theirs: [weak(), strong()] })
  assert.deepEqual(units(next.player2).map(c => c.attack).sort(), [weak(), strong()].map(c => c.attack - 1).sort())
  assert.equal(next.player2.hp, 28)
})

test('a silenced unit keeps its numbers and loses what it does, and then takes the blow', () => {
  const guard = onField('p2_004', 'guard', { defense: 20 }) // Taunt
  const next = cast('p2_060', { theirs: [guard, weak()] }, guard.id)
  const after = units(next.player2).find(c => c.id === guard.id)
  assert.deepEqual(after.effects, [])
  assert.deepEqual([after.attack, after.defense], [guard.attack, 15])
})

test('a stolen unit changes sides, keeps what it is and waits for the next turn', () => {
  const prey = strong()
  const next = cast('p2_065', { theirs: [prey, weak()] }, prey.id)
  assert.deepEqual(units(next.player2).map(c => c.id), ['p2_002_weak'])
  const taken = units(next.player1).find(c => c.id === prey.id)
  assert.equal(taken.attack, prey.attack)
  assert.equal(taken.canAttack, false)
})

test('the double of a unit, the copy of one, and the end of all of them', () => {
  const squire = onField('p1_004', 'a')
  const doubled = units(cast('p1_063', { mine: [squire] }, squire.id).player1)[0]
  assert.deepEqual([doubled.attack, doubled.defense], [squire.attack * 2, squire.defense * 2])
  assert.equal(has(doubled, 'LIFESTEAL'), true)

  const copied = units(cast('p1_062', { mine: [squire] }, squire.id).player1)
  assert.equal(copied.length, 2)
  assert.equal(copied.filter(c => c.name === squire.name).length, 2)

  const swept = cast('p1_067', { mine: [squire], theirs: [weak(), strong()] })
  assert.equal(units(swept.player2).length, 0)
  assert.deepEqual(units(swept.player1).map(c => c.name), [m.TOKENS.P1.name, m.TOKENS.P1.name])
})

test('healing all, readying all, and calling back the fallen', () => {
  const tired = onField('p1_004', 'a', { canAttack: false, hasAttacked: true })
  const healed = cast('p1_058', { mine: [tired] })
  assert.equal(healed.player1.hp, 33)
  assert.equal(units(healed.player1)[0].defense, tired.defense + 3)

  const ready = cast('p1_059', { mine: [tired] })
  assert.equal(units(ready.player1)[0].canAttack, true)
  assert.equal(ready.player1.armor, 2)

  const raised = cast('p2_062', { graveyard: [onField('p2_013', 'dead')] })
  assert.equal(units(raised.player1).length, 1)
  assert.equal(raised.player2.hp, 27)
})

test('a move shown before the server answers brings in only the card played, never its soldiers', () => {
  const sergeant = catalog('p1_019') // arrives with a soldier
  const state = { ...match({ hand: [sergeant] }), isMultiplayer: true, currentPlayerKey: 'player1' }
  const next = reducer(state, { type: 'PREDICT_MOVE', payload: { type: 'PLAY_CARD', payload: { cardId: sergeant.id, playerKey: 'player1' } } })
  assert.deepEqual(units(next.player1).map(c => c.id), [sergeant.id])
})

test('the soldiers the server sends have their picture and their name', () => {
  const token = m.TOKENS.P1
  const soldier = { cardId: token.id, uniqueId: `${token.id}_s1`, name: token.name, unitType: token.type.name, attack: 2, defense: 2, mana: 1, effects: [] }
  const side = { hp: 30, mana: 1, maxMana: 1, armor: 0, hand: [], deck: [], meleeField: [soldier], rangedField: [], heroPowers: [], usedHeroPowers: [], passiveSkills: [] }
  const view = m.multiplayerView({ id: 1, gamePhase: 'PLAYING', turn: 'PLAYER1', player1State: side, player2State: { ...side, meleeField: [] } }, 'player1')
  const shown = view.player1.field.melee[0]
  assert.ok(shown.image.includes(token.id), shown.image)
  assert.equal(shown.name, token.name)
})
