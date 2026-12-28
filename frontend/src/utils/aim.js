/*
 * Who the player is choosing a target for, and what each one on the field is to that choice. It is read
 * from the state of the match with the same rules a click goes through (utils/rules.js; components/
 * Board.jsx, onTargetClick), for whoever shows it. Only reading: no move is let through here.
 */
import { POWERS_WITH_DAMAGE, attackObstacle, spellTargets, strictRules, unitsOf } from './rules.js'

const ME = 'player1', RIVAL = 'player2'

/**
 * null when nobody is being chosen. Otherwise:
 * kind: 'attack' | 'heal' | 'power' | 'spell'
 * from: the unit that acts (its id), or null when it is the hero, or a card still in the hand
 * picked: the first of two targets, already chosen: { cardId } or { hero }, or null
 * of({ cardId } | { hero: 'player1' | 'player2' }): 'target' when a click on them goes through, 'barred'
 *   when they are on the side being aimed at but the rules refuse them now, null for everyone else
 */
export function aimOf(state) {
  if (!state?.player1 || (state.turn !== 1 && state.turn !== ME)) return null
  // The heal or the power on its way was that choice: it is made, though the match forgets it only when it lands
  const { active, actorId, powerId } = state.animation || {}
  const made = active && (state.targeting?.healingActive ? actorId === state.targeting.healerId : !!powerId && powerId === state.targeting?.power?.id)
  const targeting = state.targeting?.playerUsing === ME && !made ? state.targeting : null
  const sides = { [ME]: unitsOf(state[ME]), [RIVAL]: unitsOf(state[RIVAL]) }
  const unitOf = ({ cardId }, key) => sides[key].find(c => c.id === cardId)
  const on = (target, key) => (target.hero ? target.hero === key : !!unitOf(target, key))
  const first = targeting?.firstTarget
  const choice = (kind, from, of) => ({ kind, from, of, picked: first ? (first.isHero ? { hero: first.heroKey } : { cardId: first.cardId }) : null })

  if (targeting?.healingActive) return choice('heal', targeting.fromHand ? null : targeting.healerId, (target) => (on(target, ME) ? 'target' : null))

  const power = targeting?.active ? targeting.power : null
  if (power?.spellCardId) {
    const allowed = spellTargets(state, ME, power.aim, state[ME].hand.find(c => c.id === power.spellCardId)) || []
    const side = power.aim.startsWith('ally') ? ME : RIVAL
    return choice('spell', null, (target) => (
      allowed.some(a => (target.hero ? a.hero === target.hero : a.cardId === target.cardId)) ? 'target' : on(target, side) ? 'barred' : null
    ))
  }
  if (power) {
    const helps = power.side === 'ally' || power.effect === 'heal_target', side = helps ? ME : RIVAL
    const wounds = POWERS_WITH_DAMAGE.includes(power.effect) || power.effect === 'destroy'
    return choice('power', null, (target) => {
      if (!on(target, side)) return null
      if (target.hero) return power.unitsOnly ? 'barred' : 'target'
      return !helps && wounds && strictRules(state) && unitOf(target, side).immuneFirstTurn ? 'barred' : 'target'
    })
  }

  const attacker = state.selectedCardId && sides[ME].find(c => c.id === state.selectedCardId && c.canAttack)
  if (!attacker) return null
  return choice('attack', attacker.id, (target) => {
    if (!on(target, RIVAL)) return null
    return attackObstacle(attacker, target.hero ? null : unitOf(target, RIVAL), state[RIVAL], state) ? 'barred' : 'target'
  })
}
