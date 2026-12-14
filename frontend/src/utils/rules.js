/** Same limit as MAX_LANE_SIZE in the backend's GameService. */
export const MAX_LANE_SIZE = 7

/** Same as INITIAL_HAND in the backend's GameService. */
export const INITIAL_HAND = 4

/** Same limits as in the backend's GameService. The solo duel has none. */
export const MAX_ARMOR = 30
export const MAX_LIFESTEAL_HP = 45

export const unitsOf = (player) => [...player.field.melee, ...player.field.ranged]

const hasTaunt = (card) => !!card.effects?.some(e => e.effect === 'TAUNT')

/**
 * Why `attacker` cannot attack `target` (null for the hero), or null if it can.
 *
 * The solo duel has always let the player ignore Taunt and the first-round immunity; every other
 * mode enforces them (`cardRules`), as the server does in the online matches.
 */
export function attackObstacle(attacker, target, enemy, cardRules) {
  if (cardRules) {
    const tauntUp = unitsOf(enemy).some(hasTaunt)
    if (tauntUp && !(target && hasTaunt(target))) return 'taunt'
    if (target?.immuneFirstTurn) return 'immune'
    if (tauntUp) return null
  }

  // Melee only reaches the hero and the ranged units when there is no melee unit in the way
  const blocked = attacker.type.lane === 'melee' && enemy.field.melee.length > 0
  return blocked && target?.type.lane !== 'melee' ? 'meleeFirst' : null
}
