/*
 * What a sound of the match needs to know about who is in it: what the target is made of, how big
 * the attacker is, how strong the blow was, which school a spell belongs to and where on the screen
 * it happens. Only tables and sums, no audio (that is sfx.js). Anything unknown gives undefined,
 * and the sound is then the plain one.
 */

/** What a creature is made of, by its voice: the surface a blow lands on. */
export const MATERIAL = {
  iron: 'armor', rock: 'stone', bones: 'bone', bug: 'bone', undead: 'bone', slime: 'slime',
  magic: 'spirit', fire: 'spirit', thunder: 'spirit', dragon: 'hide', troll: 'hide', beast: 'hide',
  old: 'flesh', kid: 'flesh', man: 'flesh', woman: 'flesh', horn: 'flesh', horse: 'flesh', choir: 'flesh',
  bird: 'flesh', goblin: 'flesh', orc: 'flesh',
}

/** How heavy a creature is: above 1 its blows are lower and fuller, below 1 higher and lighter. */
export const WEIGHT = {
  kid: 0.78, goblin: 0.82, bird: 0.8, bug: 0.85, slime: 0.9, bones: 0.9, magic: 0.9, woman: 0.95, old: 0.95,
  choir: 1, man: 1, fire: 1, thunder: 1.05, undead: 1.05, horn: 1.05, beast: 1.12, orc: 1.18, horse: 1.2, iron: 1.2,
  troll: 1.28, rock: 1.3, dragon: 1.35,
}

/** 0 a graze, 1 a blow, 2 a heavy one, 3 the one that kills. */
export function band(damage, left) {
  if (left !== undefined && damage >= left) return 3
  return damage <= 2 ? 0 : damage <= 5 ? 1 : 2
}

/* The school of each spell, by its catalog id */
const SPELL_SCHOOL = {
  p1_041: 'arcane', p1_042: 'holy', p1_043: 'holy', p1_044: 'holy', p1_045: 'lightning', p1_046: 'holy', p1_047: 'holy', p1_048: 'holy',
  p1_056: 'nature', p1_057: 'holy', p1_072: 'nature', p1_073: 'holy', p1_080: 'lightning', p1_082: 'holy', p1_083: 'holy',
  p1_058: 'holy', p1_059: 'holy', p1_060: 'holy', p1_061: 'holy', p1_062: 'arcane', p1_063: 'holy', p1_064: 'holy', p1_065: 'holy', p1_066: 'holy', p1_067: 'lightning',
  p2_041: 'shadow', p2_042: 'ice', p2_043: 'shadow', p2_044: 'shadow', p2_045: 'shadow', p2_046: 'ice', p2_047: 'shadow', p2_048: 'shadow',
  p2_056: 'nature', p2_057: 'shadow', p2_070: 'shadow', p2_073: 'lightning', p2_077: 'shadow', p2_082: 'shadow',
  p2_058: 'shadow', p2_059: 'shadow', p2_060: 'shadow', p2_061: 'shadow', p2_062: 'shadow', p2_063: 'nature', p2_064: 'ice', p2_065: 'arcane', p2_066: 'shadow', p2_067: 'fire',
}
export const schoolOfSpell = (cardId) => SPELL_SCHOOL[String(cardId).slice(0, 6)] || 'arcane'

/** The school of a hero power, by what it does. */
const POWER_SCHOOL = { damage: 'fire', heal_target: 'holy', heal: 'holy', frost: 'ice', destroy: 'shadow', drain: 'shadow', damage_all_enemies: 'lightning', empower: 'holy', revive_last: 'holy', face: 'fire', fortify: 'holy', freeze_strongest: 'ice', heal_all: 'holy', shield_all: 'holy', raise: 'holy' }
/*
 * The powers whose effect says nothing of their element: Zebedelfo's meteor and rain of fire are fire,
 * his sun ray is light (December 2026: they sounded and looked like lightning and fire). By id first.
 */
const POWER_ID_SCHOOL = {
  hero_warrior_avalanche: 'arcane', // (falling steel, not lightning)
  hero_mage: 'lightning', hero_mage_frost: 'ice', hero_mage_meteor: 'fire', hero_mage_sunray: 'holy', hero_mage_firerain: 'fire',
  hero_mage_servants: 'arcane', hero_mage_blessing: 'holy', hero_mage_aegis: 'arcane', hero_mage_prism: 'arcane', hero_mage_winter: 'ice', hero_mage_flux: 'arcane',
}
/* Two heroes have one school for all they do: the priestess's is light, and the enchantress's is music (the closest thing to it is arcane) */
const HERO_SCHOOL = { priestess: 'holy', enchantress: 'arcane' }
export const schoolOfPower = (effect, id) => POWER_ID_SCHOOL[id] || HERO_SCHOOL[signatureOf(id)] || POWER_SCHOOL[effect] || 'arcane'

/** The school of the bolt a unit throws, by its voice. */
const VOICE_SCHOOL = { fire: 'fire', thunder: 'lightning', choir: 'holy', undead: 'shadow', bones: 'shadow' }
export const schoolOfVoice = (voice) => VOICE_SCHOOL[voice] || 'arcane'

/** Which hero a power belongs to, when it is the hero's own: 'warrior', 'mage', 'archer', 'priestess' or 'enchantress'. */
export const signatureOf = (powerId) => /^hero_(warrior|mage|archer|priestess|enchantress)/.exec(powerId || '')?.[1]

/** Where a point of the screen is heard from: pan −1..1, far 0 (the player's side) to 1 (the top). */
export function heardAt(x, y, width, height) {
  if (![x, y].every(Number.isFinite) || !width || !height) return {}
  const within = (v) => Math.max(0, Math.min(1, v))
  return { pan: (within(x / width) * 2 - 1) * 0.65, far: (1 - within(y / height)) * 0.7 }
}
