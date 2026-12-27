/*
 * What an effect needs to know about who is in it, from the catalog: how the attacker strikes, what
 * the target is made of and which element flies. Anything unknown gives the plain one.
 */
import { CARD_OPTIONS, TOKENS } from '../utils/cards.js'
import { MATERIAL, schoolOfPower, schoolOfSpell, schoolOfVoice } from '../utils/soundContext.js'

const CATALOG = new Map([...CARD_OPTIONS.P1, ...CARD_OPTIONS.P2, TOKENS.P1, TOKENS.P2].map(card => [card.id, card]))
/** The catalog card behind an id on the board ('p1_012_xy' → p1_012). */
export const cardOf = (id) => (id ? CATALOG.get(String(id).slice(0, 6)) || CATALOG.get(String(id)) : null)

/** How a melee unit strikes, by its name first and its voice after. */
export function blowOfCard(card, damage = 0) {
  const name = card?.name || '', voice = card?.voice
  if (/lanceir|goblin|adaga/i.test(name)) return 'stab'
  if (/lobisomem|zumbi/i.test(name)) return 'claw'
  if (/lobo|devorador|serpe|aranha|hidra|dragão/i.test(name)) return 'bite'
  if (/quebra|titã|abomina|berserker/i.test(name) || voice === 'troll' || voice === 'rock' || damage >= 7) return 'heavy'
  if (voice === 'beast') return 'claw'
  return 'slash'
}

/** The kind of physical hit of a queued animation. */
export function blowOf(animation) {
  if (animation.projectile === 'arrow') return 'arrow'
  if (animation.projectile === 'stone') return 'stone'
  if (animation.heroPowerEffect === 'strike') return 'heavy' // the headbutt
  if (animation.projectile && animation.projectile !== 'default') return 'blunt'
  return blowOfCard(cardOf(animation.attackerId), animation.damage || 0)
}

/*
 * What the creatures that shoot without a bow throw (holograms/figures.js SHOTS), as the element of what
 * flies and lands. An arrow, like the shot of whoever holds a bow, has none.
 */
const SHOT_SCHOOL = { fire: 'fire', breath: 'fire', feather: 'fire', thunder: 'lightning', magic: 'arcane', curse: 'shadow', goo: 'poison', web: 'web' }
export const schoolOfShot = (shot) => SHOT_SCHOOL[shot] || null

/** What is hit: heroes are armoured; a unit is what its voice says. key: 'card:<id>' or 'hero:<key>'. */
export function materialOf(key) {
  if (key?.startsWith('hero:')) return 'armor'
  return MATERIAL[cardOf(key?.slice(5))?.voice] || 'flesh'
}

/** The element of a queued animation: a spell's school, a power's, or the voice of who casts. */
export function schoolOf(animation) {
  if (animation.spellCardId) return schoolOfSpell(animation.spellCardId)
  if (animation.heroPowerEffect) return schoolOfPower(animation.heroPowerEffect, animation.powerId)
  if (animation.projectile === 'healglow') return 'heal'
  const caster = cardOf(animation.holo?.attackerId || animation.attackerId)
  const school = schoolOfVoice(caster?.voice)
  if (school !== 'arcane') return school
  if (caster?.voice === 'slime') return 'nature'
  if (caster?.voice === 'magic') return 'arcane'
  return caster?.id?.startsWith('p2_') ? 'shadow' : 'holy'
}
