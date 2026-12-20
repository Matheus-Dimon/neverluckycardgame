import test from 'node:test'
import assert from 'node:assert/strict'
import { load } from './bundle.mjs'

// While it is immune a unit neither taunts nor holds the line (19 Dec 2026): the others can be
// attacked. The same cases on the server: ImmunityTest.
const { reducer, ai, rules } = await load(`
  export { reducer } from './context/GameContext.jsx'
  export * as ai from './utils/ai.js'
  export * as rules from './utils/rules.js'
`)

const TAUNT = { type: 'PASSIVE', effect: 'TAUNT' }
const LANES = { Guerreiro: 'melee', Arqueiro: 'ranged', 'Clérigo': 'ranged' }
const unit = (id, name, attack, defense, extra = {}) => ({
  id, name: id, attack, defense, effects: [], canAttack: true, mana: 1, type: { lane: LANES[name], name }, ...extra,
})
const warrior = (id, attack, defense, extra) => unit(id, 'Guerreiro', attack, defense, extra)
const archer = (id, attack, defense, extra) => unit(id, 'Arqueiro', attack, defense, extra)
const cleric = (id, heal, defense, extra) => unit(id, 'Clérigo', 0, defense, { healValue: heal, ...extra })
const immune = { immuneFirstTurn: true, turnPlayed: 4 }
const taunt = { effects: [TAUNT] }
const field = (units) => ({ melee: units.filter(u => u.type.lane === 'melee'), ranged: units.filter(u => u.type.lane === 'ranged') })

/** The rival's turn (player2) against `theirs` (player1), in a mode that enforces the rules. */
function match({ mine = [], theirs = [], challenge = { level: 5 } } = {}) {
  const start = reducer(undefined, { type: '@@test' })
  return {
    ...start, gamePhase: 'PLAYING', turn: 2, turnCount: 5, challenge,
    player1: { ...start.player1, hp: 30, armor: 0, mana: 0, heroPowers: [], hand: [], deck: [], field: field(theirs), graveyard: [] },
    player2: { ...start.player2, hp: 30, armor: 0, mana: 0, heroPowers: [], hand: [], deck: [], field: field(mine), graveyard: [] },
  }
}
const targets = (state, attackerId) => ai.possibleMoves(state, 'player2')
  .filter(m => m.type === 'APPLY_ATTACK_DAMAGE' && m.payload.attackerId === attackerId)
  .map(m => m.payload.targetId ?? 'hero')

test('an immune unit with Taunt leaves the others open to attack', () => {
  const state = match({ mine: [warrior('w', 4, 4), archer('a', 4, 4)], theirs: [warrior('colossus', 10, 10, { ...taunt, ...immune }), warrior('other', 2, 3)] })
  assert.deepEqual(targets(state, 'w'), ['other'])
  assert.deepEqual(targets(state, 'a'), ['other', 'hero'])
})

test('alone, the immune unit with Taunt leaves the hero open', () => {
  const state = match({ mine: [warrior('w', 4, 4)], theirs: [warrior('colossus', 10, 10, { ...taunt, ...immune })] })
  assert.deepEqual(targets(state, 'w'), ['hero'])
})

test('of two with Taunt, the one that is not immune still has to be attacked', () => {
  const state = match({ mine: [warrior('w', 4, 4), archer('a', 4, 4)], theirs: [warrior('colossus', 10, 10, { ...taunt, ...immune }), warrior('guard', 2, 7, taunt), archer('back', 2, 2)] })
  assert.deepEqual(targets(state, 'w'), ['guard'])
  assert.deepEqual(targets(state, 'a'), ['guard'])
})

test('a Taunt that is not immune still protects everyone', () => {
  const state = match({ mine: [archer('a', 4, 4)], theirs: [warrior('guard', 2, 7, taunt), warrior('other', 2, 2), archer('back', 2, 2)] })
  assert.deepEqual(targets(state, 'a'), ['guard'])
})

test('a melee line of immune units only does not stop melee', () => {
  const state = match({ mine: [warrior('w', 4, 4)], theirs: [warrior('polished', 6, 6, immune), archer('back', 2, 2)] })
  assert.deepEqual(targets(state, 'w'), ['back', 'hero'])
  const held = match({ mine: [warrior('w', 4, 4)], theirs: [warrior('polished', 6, 6, immune), warrior('plain', 2, 2), archer('back', 2, 2)] })
  assert.deepEqual(targets(held, 'w'), ['plain'])
})

test('a cleric heals as before', () => {
  const state = match({ mine: [cleric('c', 3, 3)], theirs: [warrior('colossus', 10, 10, { ...taunt, ...immune })] })
  assert.deepEqual(targets(state, 'c'), ['c', 'hero'])
})

test('the planned turn attacks instead of passing', async () => {
  for (const theirs of [
    [warrior('colossus', 10, 10, { ...taunt, ...immune }), archer('back', 2, 2)],
    [warrior('polished', 6, 6, immune)],
  ]) {
    for (const skill of [1, 2, 3]) {
      const moves = await ai.planTurn(match({ mine: [warrior('w', 4, 4)], theirs }), reducer, skill)
      const attack = moves.find(m => m.type === 'APPLY_ATTACK_DAMAGE')
      assert.ok(attack, `skill ${skill} attacks`)
      assert.notEqual(attack.payload.targetId, theirs[0].id)
    }
  }
})

test('the simple AI never spends an attack on an immune unit', () => {
  const pick = (mine, theirs, challenge) => ai.simpleAttack(mine, match({ mine: [mine], theirs, challenge })).targetId
  const colossus = warrior('colossus', 10, 10, { ...taunt, ...immune })
  for (const me of [warrior('w', 4, 4), archer('a', 4, 4)]) {
    assert.equal(pick(me, [colossus, warrior('other', 2, 9)], { level: 1 }), 'other')
    assert.equal(pick(me, [colossus], { level: 1 }), null, 'the hero')
    assert.equal(pick(me, [colossus, warrior('guard', 2, 7, taunt), warrior('weak', 1, 1)], { level: 1 }), 'guard')
    assert.equal(pick(me, [warrior('polished', 6, 6, immune), archer('back', 2, 2)], { level: 1 }), 'back')
  }
  // The solo duel: immune only in the turn it was played, so never in the rival's
  assert.equal(pick(warrior('w', 4, 4), [colossus, warrior('weak', 1, 1)], null), 'colossus')
  assert.equal(pick(cleric('c', 3, 3), [colossus], { level: 1 }), 'c')
})

test('the reasons a player is given', () => {
  const colossus = warrior('colossus', 10, 10, { ...taunt, ...immune }), other = warrior('other', 2, 3), me = archer('a', 4, 4)
  const why = (target, theirs, challenge = { level: 1 }) => {
    const state = match({ mine: [me], theirs, challenge })
    return rules.attackObstacle(me, target, state.player1, state)
  }
  assert.equal(why(colossus, [colossus, other]), 'immune')
  assert.equal(why(other, [colossus, other]), null)
  assert.equal(why(null, [colossus]), null)
  assert.equal(why(null, [warrior('guard', 2, 7, taunt)]), 'taunt')
  assert.equal(why(null, [warrior('guard', 2, 7, taunt)], null), null, 'the solo duel stays loose for the player')
})
