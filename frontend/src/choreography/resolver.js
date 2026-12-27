import { CUES } from './cues/index.js'

/*
 * Which score a move plays: the card's own first, then its kind or school, then the plain one.
 * Only reads what the move is (the payload of INITIATE_ANIMATION, see utils/combatAnimation.js).
 */

/** The first id that has a score, of those given from the most to the least specific. */
export const firstOf = (...ids) => ids.find(id => id && CUES[id]) || null

/** The score of a move with a target. */
export function resolveMove(move) {
  const { holo, projectile, heroPowerEffect: effect } = move
  if (effect) {
    if (move.heroCast) return firstOf(move.heroCast.strike ? 'power.holo-strike' : 'power.holo')
    if (effect === 'strike') return 'power.headbutt'
    if (effect === 'double_shot') return 'power.bow'
    return 'power.cast'
  }
  if (projectile === 'healglow') return holo ? 'heal.holo' : 'heal.unit'
  if (holo) return holo.kind === 'melee' ? 'attack.melee-holo' : 'attack.shot-holo'
  if (projectile) return firstOf(`attack.shot-${projectile}`, 'attack.shot-spark')
  return 'attack.melee'
}
