import test from 'node:test'
import assert from 'node:assert/strict'
import { load } from './bundle.mjs'

// The area spells of 19 December 2026 (p1_056, p1_057, p2_056, p2_057). The same cases on the
// server: AreaSpellsTest.
const { reducer, ai, CARD_OPTIONS, autoCast } = await load(`
  export { reducer } from './context/GameContext.jsx'
  export * as ai from './utils/ai.js'
  export { worthCasting as autoCast } from './utils/ai.js'
  export { CARD_OPTIONS } from './utils/constants.js'
`)
const catalog = (id) => structuredClone([...CARD_OPTIONS.P1, ...CARD_OPTIONS.P2].find(c => c.id === id))
const LAST_WORDS = { type: 'DEATHRATTLE', trigger: 'ON_DEATH', effect: 'DAMAGE_TARGET_ENEMY', value: 3 }
const unit = (id, lane, defense, extra = {}) => ({
  id, name: id, attack: 2, defense, effects: [], canAttack: true, mana: 1,
  type: { lane, name: lane === 'melee' ? 'Guerreiro' : 'Arqueiro' }, ...extra,
})
const field = (units) => ({ melee: units.filter(u => u.type.lane === 'melee'), ranged: units.filter(u => u.type.lane === 'ranged') })
function match({ mine = [], theirs = [], hand = [], passives = [], hp = 30, turn = 1, deck } = {}) {
  const start = reducer(undefined, { type: '@@test' })
  const caster = { hp: 30, armor: 0, mana: 10, maxMana: 10, hand, field: field(mine), graveyard: [], heroPowers: [], passiveSkills: passives, ...(deck && { deck }) }
  const other = { hp, armor: 0, mana: 10, maxMana: 10, hand: [], field: field(theirs), graveyard: [], heroPowers: [], passiveSkills: [] }
  const [one, two] = turn === 1 ? [caster, other] : [other, caster]
  return { ...start, gamePhase: 'PLAYING', turn, turnCount: 5, challenge: { level: 5 },
    player1: { ...start.player1, ...one }, player2: { ...start.player2, ...two } }
}
const cast = (state, card, playerKey = 'player1') => reducer(state, { type: 'PLAY_CARD', payload: { cardId: card.id, playerKey } })
const units = (p) => [...p.field.melee, ...p.field.ranged].map(u => `${u.id}:${u.defense}`)

const both = () => [unit('front', 'melee', 9), unit('back', 'ranged', 9)]

test('each one hits only who it should', () => {
  const run = (id) => {
    const spell = catalog(id)
    return cast(match({ hand: [spell], mine: [unit('mine', 'melee', 9), unit('mine2', 'ranged', 9)], theirs: both() }), spell)
  }
  const arrows = run('p1_056') // 4 to the back line, 2 to the hero
  assert.deepEqual(units(arrows.player2), ['front:9', 'back:5'])
  assert.equal(arrows.player2.hp, 28)
  assert.deepEqual(units(arrows.player1), ['mine:9', 'mine2:9'])

  const sun = run('p1_057') // 5 to all of theirs, 2 to the hero
  assert.deepEqual(units(sun.player2), ['front:4', 'back:4'])
  assert.equal(sun.player2.hp, 28)
  assert.deepEqual(units(sun.player1), ['mine:9', 'mine2:9'])

  const mist = run('p2_056') // 3 to everyone, draws 1
  assert.deepEqual(units(mist.player2), ['front:6', 'back:6'])
  assert.deepEqual(units(mist.player1), ['mine:6', 'mine2:6'])
  assert.deepEqual([mist.player1.hp, mist.player2.hp], [30, 30])
  assert.equal(mist.player1.hand.length, 1)

  const hands = run('p2_057') // 6 to the front line, 2 armor
  assert.deepEqual(units(hands.player2), ['front:3', 'back:9'])
  assert.equal(hands.player1.armor, 2)
  assert.equal(hands.player2.hp, 30)
})

test('spell power counts once in each effect', () => {
  const passives = ['passive_spell_power']
  const run = (id) => { const spell = catalog(id); return cast(match({ hand: [spell], passives, mine: [unit('mine', 'melee', 9)], theirs: both() }), spell) }
  assert.deepEqual(units(run('p1_056').player2), ['front:9', 'back:4'])
  assert.equal(run('p1_056').player2.hp, 27)
  assert.deepEqual(units(run('p1_057').player2), ['front:3', 'back:3'])
  assert.deepEqual(units(run('p2_056').player2), ['front:5', 'back:5'])
  assert.deepEqual(units(run('p2_056').player1), ['mine:5'])
  assert.deepEqual(units(run('p2_057').player2), ['front:2', 'back:9'])
  assert.equal(run('p2_057').player1.armor, 2)
})

test('an immune unit takes it, and the dead say no last words', () => {
  for (const id of ['p1_056', 'p1_057', 'p2_056', 'p2_057']) {
    const spell = catalog(id), lane = id === 'p1_056' ? 'ranged' : 'melee'
    const state = match({ hand: [spell], mine: [unit('mine', 'melee', 9)], theirs: [
      unit('ghost', lane, 9, { immuneFirstTurn: true, turnPlayed: 5 }), unit('dying', lane, 1, { effects: [LAST_WORDS] })] })
    const next = cast(state, spell)
    assert.equal(units(next.player2).length, 1, id)
    assert.ok(next.player2.field[lane][0].defense < 9, `${id} hurts the immune one`)
    assert.deepEqual(units(next.player1), [id === 'p2_056' ? 'mine:6' : 'mine:9'], `${id}: no last words`)
    assert.equal(next.player2.graveyard.at(-1).id, 'dying')
  }
})

test('it can be cast on an empty line: the mana is spent', () => {
  for (const id of ['p1_056', 'p1_057', 'p2_056', 'p2_057']) {
    const spell = catalog(id)
    const next = cast(match({ hand: [spell] }), spell)
    assert.equal(next.player1.mana, 10 - spell.mana)
    assert.ok(!next.player1.hand.some(c => c.id === spell.id))
  }
})

test('a hero that falls ends the match, and the rest does not resolve', () => {
  const arrows = catalog('p1_056')
  const won = cast(match({ hand: [arrows], theirs: both(), hp: 2 }), arrows)
  assert.equal(won.gameOver, true)
  assert.equal(won.winner, 'player1')

  const mist = catalog('p2_056')
  const spell = { ...mist, effects: [arrows.effects[1], ...mist.effects] } // the hero first, then the mist and the card
  const next = cast(match({ hand: [spell], theirs: both(), hp: 2 }), spell)
  assert.equal(next.gameOver, true)
  assert.deepEqual(units(next.player2), ['front:9', 'back:9'])
  assert.equal(next.player1.hand.length, 0)
})

test('the rivals cast it when it clears the field', async () => {
  const frail = (lane) => [1, 2, 3].map(i => unit(`e${i}`, lane, 3))
  for (const [id, lane] of [['p1_056', 'ranged'], ['p1_057', 'melee'], ['p2_056', 'melee'], ['p2_057', 'melee']]) {
    const spell = catalog(id)
    const state = match({ hand: [spell], theirs: frail(lane), turn: 2 })
    assert.ok(ai.possibleMoves(state, 'player2').some(m => m.payload.cardId === id))
    const plan = await ai.planTurn(state, reducer, 3)
    assert.ok(plan.some(m => m.payload.cardId === id), id)
  }
})

test('the simple AI keeps it until it hurts the enemy more than itself', () => {
  const mist = catalog('p2_056'), hands = catalog('p2_057')
  const worth = (card, mine, theirs) => autoCast(match({ hand: [card], mine, theirs, turn: 2 }), 'player2', card)
  assert.equal(worth(mist, [], both()), true)
  assert.equal(worth(mist, both(), []), false)
  assert.equal(worth(hands, [], [unit('back', 'ranged', 9)]), false)
  assert.equal(worth(hands, [], [unit('front', 'melee', 9)]), true)
  assert.equal(worth(catalog('p2_043'), [], []), true, 'the others as before')
})
