/*
 * The card effects by what they do, for the deck filter and the deck preview: a spell, a battlecry and
 * a last word that do the same thing are one idea to the player. No imports, so node --test reads it.
 * The names are in the translations (setup.effectNames); `icon` is the effect whose emblem stands for all.
 */
export const EFFECT_GROUPS = [
  { id: 'taunt', icon: 'TAUNT', effects: ['TAUNT', 'SPELL_GUARD'] },
  { id: 'charge', icon: 'CHARGE', effects: ['CHARGE', 'SPELL_READY'] },
  { id: 'lifesteal', icon: 'LIFESTEAL', effects: ['LIFESTEAL', 'SPELL_LIFESTEAL'] },
  { id: 'immune', icon: 'IMMUNE_FIRST_TURN', effects: ['IMMUNE_FIRST_TURN'] },
  { id: 'area', icon: 'DAMAGE_ALL_ENEMIES', effects: ['DAMAGE_ALL_ENEMIES', 'DEATH_DAMAGE_ALL', 'SPELL_DAMAGE_ALL', 'SPELL_DAMAGE_RANGED', 'SPELL_DAMAGE_MELEE', 'SPELL_DAMAGE_EVERYONE'] },
  { id: 'strike', icon: 'STRIKE_STRONGEST', effects: ['STRIKE_STRONGEST', 'DAMAGE_TARGET_ENEMY', 'DAMAGE_RANDOM_ENEMY', 'SPELL_DAMAGE', 'SPELL_STRIKE'] },
  { id: 'face', icon: 'DAMAGE_ENEMY_HERO', effects: ['DAMAGE_ENEMY_HERO', 'DRAIN_ENEMY_HERO', 'SPELL_FACE', 'SPELL_DRAIN'] },
  { id: 'destroy', icon: 'DESTROY_STRONGEST', effects: ['DESTROY_STRONGEST', 'SPELL_DESTROY', 'SPELL_DESTROY_ALL'] },
  { id: 'freeze', icon: 'FROZEN', effects: ['FROZEN', 'FREEZE_ALL_ENEMIES', 'FREEZE_STRONGEST', 'SPELL_FREEZE', 'SPELL_FREEZE_ALL'] },
  { id: 'weaken', icon: 'WEAKEN_ENEMIES', effects: ['WEAKEN_ENEMIES', 'SPELL_WEAKEN_ALL', 'SPELL_SILENCE'] },
  { id: 'control', icon: 'SPELL_STEAL', effects: ['SPELL_BOUNCE', 'SPELL_STEAL'] },
  { id: 'heal', icon: 'HEAL_TARGET', effects: ['HEAL_HERO', 'HEAL_TARGET', 'HEAL_ALL_ALLIES', 'SPELL_HEAL', 'SPELL_HEAL_ALL'] },
  { id: 'armor', icon: 'GAIN_ARMOR', effects: ['GAIN_ARMOR', 'SPELL_ARMOR'] },
  { id: 'shield', icon: 'SHIELD_ALLIES', effects: ['SHIELD_ALLIES', 'SPELL_SHIELD', 'SHIELDED'] },
  { id: 'buff', icon: 'BUFF_ALL_ALLIES', effects: ['BUFF_ALL_ALLIES', 'SPELL_BUFF', 'SPELL_RALLY', 'SPELL_DOUBLE'] },
  { id: 'summon', icon: 'SUMMON_ALLIES', effects: ['SUMMON_ALLIES', 'DEATH_SUMMON', 'SPELL_SUMMON', 'SPELL_COPY'] },
  { id: 'revive', icon: 'RAISE_FALLEN', effects: ['RAISE_FALLEN', 'SPELL_RAISE', 'DEATH_REBORN'] },
  { id: 'draw', icon: 'DRAW_CARD', effects: ['DRAW_CARD', 'SPELL_DRAW'] },
  { id: 'self', icon: 'SPELL_SELF', effects: ['SPELL_SELF'] },
]

const GROUP_OF = Object.fromEntries(EFFECT_GROUPS.flatMap(group => group.effects.map(effect => [effect, group.id])))
export const groupOfEffect = (effect) => GROUP_OF[effect] || null
export const hasGroup = (card, id) => !!card.effects?.some(e => GROUP_OF[e.effect] === id)

/** The groups found in these cards, with how many cards have each (a card counts once per group). */
export const groupCounts = (cards) => EFFECT_GROUPS
  .map(group => ({ ...group, count: cards.filter(card => hasGroup(card, group.id)).length }))
  .filter(group => group.count)
