/*
 * The scenes of the engine's proof (EngineProof.jsx, tests/engine.test.mjs): copies of a match with some
 * of its units changed, so that every state of the field is seen side by side. No move is made.
 */
import { spellTarget } from '../utils/cards.js'

/** Some of each army having struck already, and one just arrived. */
export function afterSomeBlows(state) {
  const spend = (unit) => ({ ...unit, canAttack: false, hasAttacked: true })
  const fresh = (unit) => ({ ...unit, canAttack: false, hasAttacked: false, turnPlayed: state.turnCount })
  const field = (f, struck, came) => ({
    melee: f.melee.map((u, i) => (struck.includes(i) ? spend(u) : u)),
    ranged: f.ranged.map((u, i) => (struck.includes(i + 7) ? spend(u) : i === came ? fresh(u) : u)),
  })
  return { ...state, player1: { ...state.player1, field: field(state.player1.field, [1, 4, 9, 12], 6) }, player2: { ...state.player2, field: field(state.player2.field, [0, 3, 5, 8, 11], -1) } }
}

/** One of each army that cannot be touched yet, one with a shield, one frozen, and some that draw the blows to themselves. */
export function withStates(state) {
  const add = (unit, effect) => ({ ...unit, effects: [...unit.effects.filter(e => e?.effect !== effect), { effect, description: '' }] })
  const put = (lane, wanted) => lane.map((u, i) => (wanted[i] ? wanted[i](u) : u))
  const immune = (u) => ({ ...add(u, 'IMMUNE_FIRST_TURN'), immuneFirstTurn: true, turnPlayed: state.turnCount, canAttack: false })
  const shielded = (u) => add(u, 'SHIELDED'), frozen = (u) => ({ ...add(u, 'FROZEN'), canAttack: false }), taunt = (u) => add(u, 'TAUNT')
  const { player1: me, player2: them } = state
  return {
    ...state,
    isMultiplayer: true, // the server's rules: a taunt and an immunity refuse whoever aims elsewhere
    player1: { ...me, field: { melee: put(me.field.melee, { 2: shielded, 5: frozen }), ranged: put(me.field.ranged, { 3: immune }) } },
    player2: { ...them, field: { melee: put(them.field.melee, { 1: immune, 3: taunt, 5: (u) => shielded(taunt(u)) }), ranged: put(them.field.ranged, { 2: frozen, 4: (u) => shielded(immune(u)) }) } },
  }
}

/** Somebody of mine choosing a target ('attack', 'heal', 'spell'; anything else: nobody), as the reducer would leave it. from: the unit that acts, if it matters which. */
export function choosing(state, aim, from = null) {
  const units = [...state.player1.field.melee, ...state.player1.field.ranged]
  const nobody = { ...state, selectedCardId: null, targeting: { active: false } }
  if (aim === 'attack') {
    const who = units.find(u => u.id === from) || units.find(u => u.canAttack && !u.healValue)
    return who ? { ...nobody, selectedCardId: who.id } : nobody
  }
  if (aim === 'heal') {
    const who = units.find(u => u.id === from) || units.find(u => u.canAttack && u.healValue)
    return who ? { ...nobody, targeting: { healingActive: true, healerId: who.id, healAmount: who.healValue, playerUsing: 'player1' } } : nobody
  }
  const card = aim === 'spell' && state.player1.hand.find(c => spellTarget(c))
  return card ? { ...nobody, targeting: { active: true, playerUsing: 'player1', power: { spellCardId: card.id, aim: spellTarget(card) } } } : nobody
}
