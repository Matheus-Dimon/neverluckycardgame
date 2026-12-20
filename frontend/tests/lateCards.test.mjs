import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { load } from './bundle.mjs'

// The cards from 7 mana on (20 December 2026). The same cases on the server: LateCardsTest.
const { reducer, CARD_OPTIONS, TOKENS } = await load(`
  export { reducer } from './context/GameContext.jsx'
  export { CARD_OPTIONS } from './utils/constants.js'
  export { TOKENS } from './utils/cards.js'
`)
const ALL = [...CARD_OPTIONS.P1, ...CARD_OPTIONS.P2]
const catalog = (id) => structuredClone(ALL.find(c => c.id === id))
const unit = (id, lane, attack, defense, extra = {}) => ({
  id, name: id, attack, defense, effects: [], canAttack: true, mana: 1,
  type: { lane, name: lane === 'melee' ? 'Guerreiro' : 'Arqueiro' }, ...extra,
})
const field = (units) => ({ melee: units.filter(u => u.type.lane === 'melee'), ranged: units.filter(u => u.type.lane === 'ranged') })
function match({ mine = [], theirs = [], hand = [], graveyard = [], hp = 30 } = {}) {
  const start = reducer(undefined, { type: '@@test' })
  const bare = { armor: 0, mana: 10, maxMana: 10, hand: [], graveyard: [], heroPowers: [], passiveSkills: [], hero: null, talents: {} }
  return { ...start, gamePhase: 'PLAYING', turn: 1, turnCount: 5, challenge: { level: 5 },
    player1: { ...start.player1, ...bare, hp: 30, hand, field: field(mine), graveyard },
    player2: { ...start.player2, ...bare, hp, field: field(theirs) } }
}
const play = (id, setup = {}) => {
  const card = catalog(id)
  return reducer(match({ hand: [card], ...setup }), { type: 'PLAY_CARD', payload: { cardId: card.id, playerKey: 'player1' } })
}
const hit = (state, attackerId, targetId, damage) =>
  reducer(state, { type: 'APPLY_ATTACK_DAMAGE', payload: { attackerId, targetId, targetIsHero: false, damage, playerKey: 'player1' } })
const units = (p) => [...p.field.melee, ...p.field.ranged].map(u => `${u.id.slice(0, 6)}:${u.attack}/${u.defense}`)
const foes = () => [unit('weak', 'melee', 2, 9), unit('brute', 'ranged', 6, 9)]

test('it strikes, or destroys, the enemy unit with most attack', () => {
  assert.deepEqual(units(play('p1_038', { theirs: foes() }).player2), ['weak:2/9', 'brute:6/4'])
  assert.deepEqual(units(play('p1_039', { theirs: foes() }).player2), ['weak:2/9'])
  assert.deepEqual(units(play('p1_039').player2), [], 'nobody to destroy: it just arrives')
  const tied = [unit('thin', 'melee', 6, 3), unit('thick', 'ranged', 6, 9)]
  assert.deepEqual(units(play('p1_039', { theirs: tied }).player2), ['thin:6/3'], 'on a tie of attack, the more defense')
})

test('it freezes every enemy unit', () => {
  const next = play('p2_020', { theirs: foes() })
  for (const u of [...next.player2.field.melee, ...next.player2.field.ranged]) assert.ok(u.effects.some(e => e.effect === 'FROZEN'))
})

test('it hits the enemy hero, and can end the match', () => {
  assert.equal(play('p2_029').player2.hp, 26)
  const won = play('p2_029', { hp: 4 })
  assert.equal(won.gameOver, true)
  assert.equal(won.winner, 'player1')
})

test('armor, healing for all and soldiers that the rally also reaches', () => {
  assert.equal(play('p1_040').player1.armor, 10)
  const healed = play('p1_026', { mine: [unit('friend', 'melee', 2, 2)] })
  assert.equal(healed.player1.hp, 34)
  assert.deepEqual(units(healed.player1), ['friend:2/6', 'p1_026:0/10'])
  const king = play('p1_027')
  assert.deepEqual(units(king.player1), ['p1_027:8/9', 'p1_t01:3/3', 'p1_t01:3/3'])
})

test('it raises the costliest of the fallen, as printed, and never a soldier or a spell', () => {
  const graveyard = ['p1_001', 'p1_016', 'p1_048', 'p1_012'].map(id => ({ ...catalog(id), id: `${id}_9`, defense: 1 }))
  graveyard.push({ ...structuredClone(TOKENS.P1), id: 'p1_t01_9' })
  const next = play('p1_030', { graveyard })
  assert.deepEqual(units(next.player1), ['p1_016:7/9', 'p1_030:0/9', 'p1_012:0/8'], 'raised first, then healed for 2')
  assert.deepEqual(next.player1.graveyard.map(c => c.id), ['p1_001_9', 'p1_048_9', 'p1_t01_9'])
})

const dying = (id) => ({ ...catalog(id), id: `${id}_7`, defense: 1, canAttack: false })

test('last words over the whole enemy field, or with soldiers left behind', () => {
  const titan = hit(match({ mine: [unit('archer', 'ranged', 5, 9), unit('frail', 'melee', 1, 4)], theirs: [dying('p2_024')] }), 'archer', 'p2_024_7', 5)
  assert.deepEqual(units(titan.player1), ['archer:5/5'])
  const colossus = hit(match({ mine: [unit('archer', 'ranged', 5, 9)], theirs: [dying('p1_024')] }), 'archer', 'p1_024_7', 5)
  assert.deepEqual(units(colossus.player2), ['p1_t01:2/2', 'p1_t01:2/2'])
})

test('it is reborn once, and only once', () => {
  let state = hit(match({ mine: [unit('a', 'ranged', 5, 9), unit('b', 'ranged', 5, 9)], theirs: [dying('p1_025')] }), 'a', 'p1_025_7', 5)
  const [again] = state.player2.field.ranged
  assert.equal(again.defense, 5)
  assert.equal(again.canAttack, false)
  assert.equal(state.player2.graveyard.length, 0)
  state = hit(state, 'b', again.id, 5)
  assert.deepEqual(units(state.player2), [])
  assert.equal(state.player2.graveyard.length, 1)
})

test('every card has the same numbers and effects on the server', () => {
  const java = readFileSync(new URL('../../backend/src/main/java/com/neverlucky/login/service/CardCatalogService.java', import.meta.url), 'utf8')
  const server = Object.fromEntries([...java.matchAll(/add\("(p[12]_\w+)",\s*"([^"]+)",\s*"\w+",\s*(\d+),\s*(\d+),\s*(\d+),\s*(\d+),\s*"(\w+)"(.*?)\);/g)]
    .map(([, id, name, mana, atk, def, heal, rarity, effects]) => [id, [name, +mana, +atk, +def, +heal, rarity, (effects.match(/"/g) || []).length / 2]]))
  for (const c of [...ALL, TOKENS.P1, TOKENS.P2])
    assert.deepEqual([c.name, c.mana, c.attack, c.defense, c.healValue || 0, c.rarity, c.effects.length], server[c.id], c.id)
})

test('from 7 mana on, every unit changes the board beyond itself', () => {
  for (const c of ALL.filter(c => c.mana >= 7)) assert.ok(c.effects.some(e => e.type !== 'PASSIVE'), c.id)
})
