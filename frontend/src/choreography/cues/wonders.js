/*
 * Which magic each spell and each power is (vfx/wonders.js): only names. A spell with a target and a power
 * with a target get a score of their own from here (spells.js); what falls on a whole side is drawn over
 * each of those it hits (hooks/boardMagic.js), at the times it always had. Whatever is not here keeps the
 * look of its school.
 */

/** The spells and powers aimed at somebody. school: for its circle at the caster and the dark round it. */
export const AIMED = {
  // Light
  p1_042: { of: 'lance', school: 'holy' }, // Seta Abençoada
  p1_043: { of: 'anvil', school: 'fire' }, // Bênção do Ferreiro
  p1_044: { of: 'oath', school: 'holy' }, // Juramento do Escudo
  p1_045: { of: 'judgement', school: 'lightning' }, // Julgamento
  p1_048: { of: 'wrath', school: 'holy', dim: 0.6 }, // Ira Divina
  p1_061: { of: 'anathema', school: 'holy', dim: 0.4 }, // Excomunhão
  p1_062: { of: 'double', school: 'arcane' }, // Dublê do Rei
  p1_063: { of: 'crown', school: 'holy' }, // Coroação
  p1_073: { of: 'humble', school: 'holy', dim: 0.4 }, // Lição de Humildade
  p1_083: { of: 'lionheart', school: 'holy' }, // Coração de Leão
  // Darkness
  p2_042: { of: 'frost', school: 'ice' }, // Toque Gélido
  p2_044: { of: 'whisper', school: 'shadow' }, // Sussurro do Abismo
  p2_045: { of: 'bloodbond', school: 'shadow' }, // Vínculo Profano
  p2_048: { of: 'death', school: 'shadow', dim: 0.6 }, // Toque da Morte
  p2_060: { of: 'gag', school: 'shadow' }, // Mordaça Tumular
  p2_065: { of: 'strings', school: 'arcane', dim: 0.5 }, // Dominação
  p2_070: { of: 'sacrifice', school: 'shadow', dim: 0.5 }, // Faca Ritual
  p2_073: { of: 'chain', school: 'shadow' }, // Corrente de Almas
  // The powers of the heroes (what somebody really throws, or shoots, or strikes with the head, is not here)
  p1_divine_healing: { of: 'cure', school: 'holy' }, p2_divine_healing: { of: 'gravecure', school: 'shadow' },
  p1_empower: { of: 'grace', school: 'holy' }, p2_empower: { of: 'bloodbond', school: 'shadow' },
  hero_warrior_headsman: { of: 'axe', school: 'shadow', dim: 0.5 },
  hero_mage_sunray: { of: 'sunray', school: 'holy', dim: 0.4 },
  hero_mage_prism: { of: 'prism', school: 'arcane' },
  hero_mage_winter: { of: 'hail', school: 'ice' },
  hero_archer_fate: { of: 'fate', school: 'holy', dim: 0.6 },
  hero_priestess: { of: 'cure', school: 'holy' },
  hero_priestess_penance: { of: 'lance', school: 'holy' },
  hero_priestess_anoint: { of: 'grace', school: 'holy' },
  hero_enchantress: { of: 'serenade', school: 'arcane' },
  hero_enchantress_duet: { of: 'serenade', school: 'arcane' },
  hero_enchantress_highnote: { of: 'shriek', school: 'arcane' },
  hero_enchantress_pause: { of: 'hush', school: 'arcane', dim: 0.5 },
  hero_enchantress_farewell: { of: 'farewell', school: 'arcane' },
}

/** What falls on many: over each one it hits. */
export const AREA = {
  p1_046: 'hallowed', p1_056: 'arrows', p1_057: 'sunray', p1_067: 'judgement',
  p2_046: 'hail', p2_056: 'plague', p2_057: 'hands', p2_063: 'plague', p2_064: 'hail', p2_067: 'meteor',
  p1_damage_all: 'thunder', p2_damage_all: 'thunder',
  hero_mage_meteor: 'meteor', hero_mage_firerain: 'firerain', hero_warrior_avalanche: 'steelfall', hero_warrior_shout: 'cleave', hero_archer_trap: 'frost',
  hero_priestess_judgment: 'sunray', hero_enchantress_crescendo: 'shriek',
}

const base = (id) => String(id || '').slice(0, 6)
export const aimedOf = ({ spellCardId, powerId }) => (spellCardId ? base(spellCardId) : powerId in AIMED ? powerId : null)
/** The id of its score: 'spell.card-p1-045', 'power.id-hero-mage-sunray'. */
export const wonderCue = (id) => (id ? `${/^p\d_\d+$/.test(id) ? 'spell.card' : 'power.id'}-${id.replaceAll('_', '-')}` : null)
