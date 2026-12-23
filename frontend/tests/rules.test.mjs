import test from 'node:test'
import assert from 'node:assert/strict'
import { load } from './bundle.mjs'

// Spells that can only be cast once (19 Dec 2026) and last words that always hit the enemy with the
// least life (MatchRules.triggerDeathrattle on the server; the same cases in MatchRulesTest)
const m = await load(`
  export { reducer } from './context/GameContext.jsx'
  export { CARD_OPTIONS } from './utils/constants.js'
  export { flightKey } from './hooks/useOnlineMatch.js'
`)
const { reducer, CARD_OPTIONS, flightKey } = m
const catalog = (id) => structuredClone(CARD_OPTIONS.P1.find(c => c.id === id) || CARD_OPTIONS.P2.find(c => c.id === id))

const LAST_WORDS = (value) => ({ type: 'DEATHRATTLE', trigger: 'ON_DEATH', effect: 'DAMAGE_TARGET_ENEMY', value })
const unit = (id, lane, attack, defense, effects = []) => ({
  id, name: id, attack, defense, effects, canAttack: true,
  type: { lane, name: lane === 'melee' ? 'Guerreiro' : 'Arqueiro' },
})
const field = (units) => ({ melee: units.filter(u => u.type.lane === 'melee'), ranged: units.filter(u => u.type.lane === 'ranged') })

function match({ mine = [], theirs = [], hand = [], mana = 10 } = {}) {
  const start = reducer(undefined, { type: '@@test' })
  return {
    ...start, gamePhase: 'GAME', turn: 1, turnCount: 5,
    player1: { ...start.player1, hp: 30, mana, maxMana: 10, hand, field: field(mine), graveyard: [] },
    player2: { ...start.player2, hp: 30, mana: 10, maxMana: 10, hand: [], field: field(theirs), graveyard: [] },
  }
}
const ids = (player) => [...player.field.melee, ...player.field.ranged].map(u => `${u.id}:${u.defense}`)
const aim = (card) => ({ type: 'AIM_SPELL', payload: { id: card.id, spellCardId: card.id, name: card.name, aim: 'enemyUnit', side: 'enemy', unitsOnly: true } })
const cast = (card, targetCardId) => ({ type: 'PLAY_CARD', payload: { cardId: card.id, playerKey: 'player1', targetCardId, targetIsHero: false } })

/* ── C. A spell is cast once ─────────────────────────────────── */

test('a spell on its way stops aiming, and the second click casts nothing', () => {
  const strike = catalog('p1_042') // 4 to an enemy unit
  let state = match({ hand: [strike], theirs: [unit('a', 'melee', 1, 9), unit('b', 'ranged', 1, 9)] })
  state = reducer(state, aim(strike))
  assert.equal(state.targeting.active, true)

  // The board animates the spell with the move inside: from that moment nothing waits for a target
  state = reducer(state, { type: 'INITIATE_ANIMATION', payload: { callbackAction: cast(strike, 'a') } })
  assert.equal(state.targeting.active, false)
  assert.equal(reducer(state, aim(strike)), state, 'no aiming again while it resolves')

  state = reducer(reducer(state, { type: 'END_ANIMATION' }), cast(strike, 'a'))
  assert.deepEqual(ids(state.player2), ['a:5', 'b:9'])
  assert.equal(state.player1.mana, 10 - strike.mana)
  assert.equal(state.player1.hand.length, 0)

  // Again, at another target: the card is gone, nothing happens and nothing is paid
  assert.equal(reducer(state, cast(strike, 'b')), state)
})

test('a spell cast while still aimed clears the aim', () => {
  const strike = catalog('p1_042')
  let state = reducer(match({ hand: [strike], theirs: [unit('a', 'melee', 1, 9)] }), aim(strike))
  state = reducer(state, cast(strike, 'a'))
  assert.equal(state.targeting.active, false)
  assert.equal(state.targeting.power, null)
})

test('aiming needs the card in the hand, its mana and no move on its way', () => {
  const strike = catalog('p1_042')
  const enemies = [unit('a', 'melee', 1, 9)]
  assert.equal(reducer(match({ hand: [], theirs: enemies }), aim(strike)).targeting.active, false)
  assert.equal(reducer(match({ hand: [strike], theirs: enemies, mana: 0 }), aim(strike)).targeting.active, false)
  const busy = { ...match({ hand: [strike], theirs: enemies }), animation: { active: true } }
  assert.equal(reducer(busy, aim(strike)).targeting.active, false)
})

test('a spell without a target is cast once', () => {
  const draw = catalog('p1_041') // draws 1, 2 armor
  let state = match({ hand: [draw] })
  const deck = state.player1.deck.length
  const play = { type: 'PLAY_CARD', payload: { cardId: draw.id, playerKey: 'player1' } }
  state = reducer(state, play)
  assert.equal(state.player1.armor, 2)
  assert.equal(state.player1.deck.length, deck - 1)
  assert.equal(reducer(state, play), state)
})

test('the AI still casts its aimed spells, choosing the target itself', () => {
  const p2Strike = { ...catalog('p1_042'), id: 'p2_strike' }
  let state = { ...match({ mine: [unit('x', 'melee', 1, 9)] }), turn: 2 }
  state = { ...state, player2: { ...state.player2, hand: [p2Strike] } }
  state = reducer(state, { type: 'PLAY_CARD', payload: { cardId: p2Strike.id, playerKey: 'player2' } })
  assert.equal(state.player2.hand.length, 0)
  assert.ok(state.player1.field.melee[0].defense < 9)
})

test('online, a card in flight is one move whatever its target', () => {
  const at = (targetCardId) => ({ type: 'PLAY_CARD', payload: { cardId: 'p1_042_x', playerKey: 'player1', targetCardId } })
  assert.equal(flightKey(at('a')), flightKey(at('b')))
  const heal = (targetCardId) => ({ type: 'APPLY_HEAL_WITH_TARGET', payload: { healerId: 'h', fromHand: true, targetCardId } })
  assert.equal(flightKey(heal('a')), flightKey(heal('b')))
  assert.equal(flightKey(heal('a')), flightKey(at('a')).replace('p1_042_x', 'h'))
  const hit = (targetId) => ({ type: 'APPLY_ATTACK_DAMAGE', payload: { attackerId: 'u', targetId } })
  assert.notEqual(flightKey(hit('a')), flightKey(hit('b')))
})

/* ── E. Last words hit the enemy with the least life ─────────── */

const attack = (attackerId, targetId, damage) => ({ type: 'APPLY_ATTACK_DAMAGE', payload: { attackerId, targetId, targetIsHero: false, damage, playerKey: 'player1' } })

test('last words hit the enemy unit with the least life', () => {
  const state = match({
    mine: [unit('archer', 'ranged', 5, 3), unit('big', 'melee', 1, 9), unit('small', 'melee', 1, 4)],
    theirs: [unit('dying', 'ranged', 1, 2, [LAST_WORDS(2)])],
  })
  const next = reducer(state, attack('archer', 'dying', 5))
  assert.deepEqual(ids(next.player1), ['big:9', 'small:4', 'archer:1'])
  assert.equal(next.player2.graveyard.at(-1).id, 'dying')
})

test('on a tie of life, melee before ranged', () => {
  const state = match({
    mine: [unit('archer', 'ranged', 5, 3), unit('guard', 'melee', 1, 3)],
    theirs: [unit('dying', 'ranged', 1, 2, [LAST_WORDS(1)])],
  })
  const next = reducer(state, attack('archer', 'dying', 5))
  assert.deepEqual(ids(next.player1), ['guard:2', 'archer:3'])
})

test('with no unit left, the hero is hit', () => {
  const strike = catalog('p1_042')
  const state = match({ hand: [strike], theirs: [unit('dying', 'ranged', 1, 2, [LAST_WORDS(3)])] })
  const next = reducer(state, cast(strike, 'dying'))
  assert.equal(next.player1.hp, 27)
})

test('two last words in a chain: each picks again, never the dead', () => {
  const state = match({
    mine: [unit('archer', 'ranged', 5, 6), unit('frail', 'melee', 1, 2, [LAST_WORDS(4)])],
    theirs: [unit('dying', 'ranged', 1, 2, [LAST_WORDS(2)]), unit('tough', 'melee', 1, 7)],
  })
  const next = reducer(state, attack('archer', 'dying', 5))
  // dying hits frail (2 life), frail dies and hits the weakest one left: tough
  assert.deepEqual(ids(next.player1), ['archer:6'])
  assert.deepEqual(ids(next.player2), ['tough:3'])
})

test('a destroyed unit still says its last words', () => {
  const destroy = catalog('p1_048')
  const state = match({ hand: [destroy], mine: [unit('mine', 'melee', 1, 5)], theirs: [unit('dying', 'melee', 1, 20, [LAST_WORDS(2)])] })
  const next = reducer(state, cast(destroy, 'dying'))
  assert.deepEqual(ids(next.player2), [])
  assert.deepEqual(ids(next.player1), ['mine:3'])
})

test('a unit killed by the counterattack says its last words too', () => {
  const state = match({
    mine: [unit('bold', 'melee', 1, 2, [LAST_WORDS(3)])],
    theirs: [unit('wall', 'melee', 4, 9), unit('weak', 'ranged', 1, 3)],
  })
  const next = reducer(state, attack('bold', 'wall', 1))
  assert.deepEqual(ids(next.player1), [])
  assert.deepEqual(ids(next.player2), ['wall:8'], 'weak (3 life) took the 3')
})

test('area damage kills without last words, as on the server', () => {
  const storm = catalog('p1_046') // 3 to every enemy unit, 3 to the hero
  const state = match({ hand: [storm], mine: [unit('mine', 'melee', 1, 5)], theirs: [unit('dying', 'melee', 1, 2, [LAST_WORDS(2)])] })
  const next = reducer(state, { type: 'PLAY_CARD', payload: { cardId: storm.id, playerKey: 'player1' } })
  assert.deepEqual(ids(next.player2), [])
  assert.equal(next.player2.graveyard.at(-1).id, 'dying')
  assert.deepEqual(ids(next.player1), ['mine:5'])
})

test('immunity of the first turn does not stop last words (nor on the server)', () => {
  const shield = { ...unit('fresh', 'melee', 1, 4), immuneFirstTurn: true, turnPlayed: 5 }
  const state = match({ mine: [unit('archer', 'ranged', 5, 9), shield], theirs: [unit('dying', 'ranged', 1, 2, [LAST_WORDS(2)])] })
  const next = reducer(state, attack('archer', 'dying', 5))
  assert.deepEqual(ids(next.player1), ['fresh:2', 'archer:9'])
})

test('the text says who is hit', () => {
  const card = CARD_OPTIONS.P1.find(c => c.effects?.some(e => e.effect === 'DAMAGE_TARGET_ENEMY' && e.type === 'DEATHRATTLE'))
  const words = card.effects.find(e => e.type === 'DEATHRATTLE')
  assert.match(words.description, /inimigo com menos vida/)
  assert.equal(words.requiresTarget, undefined)
})
