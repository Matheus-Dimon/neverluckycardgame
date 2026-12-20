import test from 'node:test'
import assert from 'node:assert/strict'
import { load } from './bundle.mjs'

// 20 Dec 2026: Ressurreição puts the last dead unit back on the field (MatchRules "resurrect"), and a
// deck made because the ranked queue asked for one leads back to the queue
const { reducer, CARD_OPTIONS, HERO_POWER_OPTIONS, TOKENS, isReady } = await load(`
  export { reducer } from './context/GameContext.jsx'
  export { CARD_OPTIONS, HERO_POWER_OPTIONS } from './utils/constants.js'
  export { TOKENS } from './utils/cards.js'
  export { isReady } from './hooks/usePresets.js'
`)
const dead = (id) => ({ ...structuredClone(CARD_OPTIONS.P1.find(c => c.id === id)), id: `${id}_9`, defense: 1 })
const power = HERO_POWER_OPTIONS.P1.find(p => p.id === 'p1_resurrect')

function match(graveyard, melee = []) {
  const start = reducer(undefined, { type: '@@test' })
  return {
    ...start, gamePhase: 'GAME', turn: 1, turnCount: 5,
    player1: { ...start.player1, hp: 30, mana: 5, maxMana: 5, hand: [], heroPowers: [power], usedHeroPowers: [], graveyard, field: { melee, ranged: [] } },
  }
}
const use = (state) => reducer(state, { type: 'HERO_POWER_CLICK', payload: { player: 'player1', powerId: power.id } })
const units = ({ field }) => [...field.melee, ...field.ranged]

test('the last unit to die comes back to the field, whole, past soldiers and spells', () => {
  const token = { ...structuredClone(TOKENS.P1), id: 'p1_t01_9' }
  const { player1 } = use(match([dead('p1_001'), dead('p1_012'), dead('p1_042'), token]))
  assert.equal(units(player1).length, 1)
  const [back] = units(player1), printed = CARD_OPTIONS.P1.find(c => c.id === 'p1_012')
  assert.equal(back.name, printed.name)
  assert.equal(back.defense, printed.defense)
  assert.deepEqual(player1.hand, [])
  assert.deepEqual(player1.graveyard.map(c => c.id), ['p1_001_9', 'p1_042_9', 'p1_t01_9'])
  assert.equal(player1.mana, 5 - power.cost)
})

test('with nobody to bring back, or no room, nothing is spent', () => {
  const full = Array.from({ length: 7 }, (_, i) => ({ ...dead('p1_004'), id: `p1_004_${i}` }))
  for (const state of [match([]), match([dead('p1_042')]), match([dead('p1_004')], full)]) assert.equal(use(state), state)
})

test('a deck made for the ranked queue leads back to it; any other, to the decks', () => {
  const after = (payload) => reducer(reducer(match([]), { type: 'EDIT_PRESET', payload }), { type: 'GO_TO_PRESETS' }).gamePhase
  assert.equal(after({ slot: 1, ranked: true }), 'RANKED')
  assert.equal(after({ slot: 1 }), 'PRESETS')
})

test('a deck is ready with 3 powers and from 15 to 20 cards', () => {
  const deck = (powers, cards) => ({ heroPowers: Array(powers).fill('x'), deckCards: Array(cards).fill('y') })
  assert.ok(isReady(deck(3, 15)) && isReady(deck(3, 20)))
  assert.ok(!isReady(deck(2, 15)) && !isReady(deck(3, 14)) && !isReady(deck(3, 21)) && !isReady(undefined))
})
