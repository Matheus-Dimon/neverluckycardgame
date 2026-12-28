import { CUES } from './cues/index.js'
import { CARD_LOOKS } from './cues/cards.js'
import { aimedOf, wonderCue } from './cues/wonders.js'
import { blowOfCard, cardOf, schoolOf } from '../vfx/traits.js'
import { schoolOfSpell } from '../utils/soundContext.js'

/*
 * Which score a move plays: the card's own first, then its look (cues/cards.js), its kind or school,
 * then the plain one. Only reads what the move is (the payload of INITIATE_ANIMATION, see
 * utils/combatAnimation.js); called once per move, as it is made.
 */

/** The first id that has a score, of those given from the most to the least specific. */
export const firstOf = (...ids) => ids.find(id => id && CUES[id]) || null

/** A legendary spell is shown at length once in a match: the instances already shown. */
const told = new Set()
const TOLD_MAX = 200

/** short for the spells of 1 to 3 mana; long for a legendary, the first time; normal otherwise. */
export function lengthOfSpell(card, instanceId) {
  if (card?.rarity?.toLowerCase() === 'legendary' && !told.has(instanceId)) {
    told.add(instanceId)
    if (told.size > TOLD_MAX) told.delete(told.values().next().value)
    return 'long'
  }
  return (card?.mana ?? card?.cost ?? 0) <= 3 ? 'short' : 'normal'
}

/** How a unit strikes in person: its look, else its voice (a mage's, the dead's), else its weapon. */
export function archetypeOf(card, damage = 0) {
  if (!card) return null
  const look = CARD_LOOKS[card.id]?.attack
  if (look) return look
  if (card.voice === 'magic') return 'arcane'
  if (card.id.startsWith('p2_') && (card.voice === 'undead' || card.voice === 'bones')) return 'shadow'
  return { stab: 'thrust', heavy: 'crush', claw: 'claw', bite: 'claw' }[blowOfCard(card, damage)] || 'slash'
}

/** The score of a move with a target. */
export function resolveMove(move) {
  const { holo, projectile, heroPowerEffect: effect } = move
  if (move.spellCardId) {
    const card = cardOf(move.spellCardId)
    const school = schoolOfSpell(move.spellCardId)
    return firstOf(wonderCue(aimedOf(move)), `spell.${school}.${lengthOfSpell(card, move.spellCardId)}`, 'power.cast')
  }
  if (effect) {
    if (effect === 'strike') return move.heroCast ? 'power.holo-strike' : 'power.headbutt'
    if (effect === 'double_shot') return move.heroCast ? 'power.holo' : 'power.bow'
    // By school: the hologram or the hero casts it, and the acts of the school are drawn over
    return firstOf(wonderCue(aimedOf(move)), move.powerId && `power.${schoolOf(move)}`) || (move.heroCast ? 'power.holo' : 'power.cast')
  }
  const card = cardOf(holo?.attackerId || move.attackerId || move.actorId)
  const id = card?.id
  const look = CARD_LOOKS[id] || {}
  if (projectile === 'healglow') return firstOf(card && `heal.${card.id.startsWith('p2_') ? 'gravecure' : 'cure'}${holo ? '-holo' : ''}`) || (holo ? 'heal.holo' : 'heal.unit')
  const archetype = archetypeOf(card, move.damage || 0)
  if (holo) {
    if (holo.kind === 'melee') return firstOf(archetype && `attack.${archetype}-holo`, 'attack.melee-holo')
    return firstOf(look.shot && `attack.shot-${look.shot}`, 'attack.shot-holo')
  }
  if (projectile) return firstOf(look.shot && `attack.shot-${look.shot}`, `attack.shot-${projectile}`, 'attack.shot-spark')
  return firstOf(id && `attack.card-${id}`, archetype && move.lethal && `attack.${archetype}-lethal`, archetype && `attack.${archetype}`, 'attack.melee')
}
