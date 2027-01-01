/** Same limit as MAX_LANE_SIZE in the backend's GameService. */
export const MAX_LANE_SIZE = 7

/** Same as INITIAL_HAND in the backend's GameService. */
export const INITIAL_HAND = 4

/** Same limits as in the backend's GameService. The solo duel has none. */
export const MAX_ARMOR = 30
export const MAX_LIFESTEAL_HP = 55

export const unitsOf = (player) => [...player.field.melee, ...player.field.ranged]

const hasTaunt = (card) => !!card.effects?.some(e => e?.effect === 'TAUNT')

/**
 * Why `attacker` cannot attack `target` (null for the hero), or null if it can. Mirrors
 * MatchRules.requireReachable.
 *
 * While it is immune a unit cannot be attacked, and neither its Taunt nor its place on the melee
 * line stops anyone: otherwise there would be nobody left to attack.
 *
 * The solo duel has always let the player ignore Taunt and the first-round immunity; every other
 * mode enforces them, as the server does in the online matches. Its rival minds them (`enforced`).
 */
export function attackObstacle(attacker, target, enemy, state, enforced = strictRules(state)) {
  const inTheWay = (card) => !isImmune(card, state)
  if (enforced) {
    const tauntUp = unitsOf(enemy).some(c => hasTaunt(c) && inTheWay(c))
    if (target && isImmune(target, state)) return tauntUp && !hasTaunt(target) ? 'taunt' : 'immune'
    if (tauntUp) return target && hasTaunt(target) ? null : 'taunt'
  }

  // Melee only reaches the hero and the ranged units when there is no melee unit in the way
  const blocked = attacker.type.lane === 'melee' && enemy.field.melee.some(inTheWay)
  return blocked && target?.type.lane !== 'melee' ? 'meleeFirst' : null
}

// The Challenge, the Story and the online matches follow the server's rules; the solo duel is looser
export const strictRules = (state) => state.isMultiplayer || !!state.challenge

/** The effects of a hero power that wound who they are aimed at: an immune unit refuses them (and `destroy`) in the strict modes. */
export const POWERS_WITH_DAMAGE = ['damage', 'double_shot', 'strike', 'smite', 'frost', 'pierce']

/** Immunity lasts until its owner's next turn; in the solo duel, only the turn the card was played. */
export const isImmune = (card, state) => !!card.immuneFirstTurn && (strictRules(state) || card.turnPlayed === state.turnCount)

export const isFrozen = (card) => !!card.effects?.some(e => e?.effect === 'FROZEN')

/** Takes no damage until its owner's next turn (it can still be destroyed, and it still taunts). */
export const isShielded = (card) => !!card.effects?.some(e => e?.effect === 'SHIELDED')

/** The catalog id of a card in play: "p1_012" for "p1_012_1734..._7". */
export const baseId = (card) => card.cardId || String(card.id).slice(0, 6)

/** The last unit of the player to have died, as MatchRules.lastFallen: tokens and spells do not come back. */
export const lastFallen = (player) => (player.graveyard || []).findLast(c => c.kind !== 'spell' && !/_t\d/.test(baseId(c) + String(c.id))) || null

/** Whether Ressurreição has somebody to bring back, and room for them. */
export function canRevive(player) {
  const fallen = lastFallen(player)
  return !!fallen && player.field[fallen.type.lane].length < MAX_LANE_SIZE
}

/**
 * Who a spell of `key` can be aimed at now: [{ cardId } | { hero: 'player1' | 'player2' }].
 * Empty when there is nobody; null when the spell is aimed at nobody (see spellTarget in cards.js).
 * card: a spell that copies or takes a unit only aims where its own side has room for it.
 */
export function spellTargets(state, key, target, card) {
  if (!target) return null
  const enemyKey = key === 'player1' ? 'player2' : 'player1'
  const own = unitsOf(state[key]), theirs = unitsOf(state[enemyKey])
  const brings = card?.effects?.some(e => e?.effect === 'SPELL_COPY' || e?.effect === 'SPELL_STEAL')
  const units = (list) => (brings ? list.filter(c => state[key].field[c.type.lane].length < MAX_LANE_SIZE) : list).map(c => ({ cardId: c.id }))
  switch (target) {
    case 'enemy': return [...units(theirs.filter(c => !isImmune(c, state))), { hero: enemyKey }]
    case 'enemyUnit': return units(theirs.filter(c => !isImmune(c, state)))
    case 'ally': return [...units(own), { hero: key }]
    case 'allyUnit': return units(own)
    case 'allyFighter': return units(own.filter(c => !c.healValue))
    case 'allyMelee': return units(state[key].field.melee)
    default: return []
  }
}

/** The unit of `player` with most attack, as MatchRules.strongest: the more defense on a tie, then the first. */
export function strongest(player) {
  return unitsOf(player).reduce((max, c) => !max || (c.attack || 0) > (max.attack || 0)
    || ((c.attack || 0) === (max.attack || 0) && c.defense > max.defense) ? c : max, null)
}
