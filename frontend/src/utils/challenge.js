import { HERO_PASSIVE_OPTIONS } from './constants.js'
import { isSpell } from './cards.js'

/*
 * The Challenge mode: one rival after the other, each with more life, more mana (from the start
 * and at each turn), more passives, a better brain (see SKILLS in ai.js; 0 is the AI of the solo duel)
 * and powers the player does not have.
 * After the last one they come back stronger, without end.
 */

const POWERS = {
  bite:       { id: 'rival_bite',       name: 'Mordida',           art: 'presa', cost: 1, effect: 'damage',             amount: 2, requiresTarget: true, description: 'Causa 2 de dano a um alvo' },
  bones:      { id: 'rival_bones',      name: 'Escudo de Ossos',   art: 'ossos', cost: 0, effect: 'armor',              amount: 3, description: 'Ganha 3 de armadura' },
  impulse:    { id: 'rival_impulse',    name: 'Ímpeto',            art: 'raio', cost: 3, effect: 'charge_melee',       amount: 1, description: 'As unidades corpo a corpo podem atacar neste turno' },
  venom:      { id: 'rival_venom',      name: 'Veneno',            art: 'teia', cost: 1, effect: 'damage',             amount: 3, requiresTarget: true, description: 'Causa 3 de dano a um alvo' },
  brood:      { id: 'rival_brood',      name: 'Ninhada',           art: 'ovo', cost: 2, effect: 'summon',             unit: 'p2_005', description: 'Põe uma Aranha Tecelã em campo' },
  warCry:     { id: 'rival_war_cry',    name: 'Grito de Guerra',   art: 'trompa', cost: 2, effect: 'buff_all',           amount: 1, description: '+1/+1 a todas as unidades dele' },
  drain:      { id: 'rival_drain',      name: 'Drenar Vida',       art: 'sangue', cost: 2, effect: 'drain',              amount: 3, description: 'Tira 3 de vida do seu herói e cura a mesma quantia' },
  bats:       { id: 'rival_bats',       name: 'Nuvem de Morcegos', art: 'morcego', cost: 2, effect: 'damage_all_enemies', amount: 1, description: 'Causa 1 de dano a todas as suas unidades' },
  raiseDead:  { id: 'rival_raise_dead', name: 'Erguer os Mortos',  art: 'caixao', cost: 2, effect: 'summon',             unit: 'p2_004', description: 'Põe um Zumbi Arrastado, com Taunt, em campo' },
  recall:     { id: 'rival_recall',     name: 'Chamado do Túmulo', art: 'tumba', cost: 1, effect: 'draw_from_graveyard', amount: 1, description: 'Devolve à mão a unidade morta mais antiga' },
  quake:      { id: 'rival_quake',      name: 'Terremoto',         art: 'vulcao', cost: 3, effect: 'damage_all_enemies', amount: 2, description: 'Causa 2 de dano a todas as suas unidades' },
  stoneSkin:  { id: 'rival_stone_skin', name: 'Pele de Pedra',     art: 'escudoPedra', cost: 1, effect: 'armor',              amount: 6, description: 'Ganha 6 de armadura' },
  regrow:     { id: 'rival_regrow',     name: 'Regeneração',       art: 'serpente', cost: 1, effect: 'heal',               amount: 6, description: 'Cura 6 de vida do herói dele' },
  acid:       { id: 'rival_acid',       name: 'Jato Ácido',        art: 'frasco', cost: 3, effect: 'damage',             amount: 5, requiresTarget: true, description: 'Causa 5 de dano a um alvo' },
  fireBreath: { id: 'rival_breath',     name: 'Sopro de Fogo',     art: 'chama', cost: 3, effect: 'damage_all_enemies', amount: 2, description: 'Causa 2 de dano a todas as suas unidades' },
  hoard:      { id: 'rival_hoard',      name: 'Tesouro do Dragão', art: 'moedas', cost: 1, effect: 'draw',               amount: 2, description: 'Compra 2 cartas' },
  knights:    { id: 'rival_knights',    name: 'Guarda Real',       art: 'escudo', cost: 6, effect: 'summon',             unit: 'p2_010', description: 'Põe um Cavaleiro do Breu em campo' },
  soulRend:   { id: 'rival_soul_rend',  name: 'Rasgar Almas',      art: 'almas', cost: 3, effect: 'drain',              amount: 4, description: 'Tira 4 de vida do seu herói e cura a mesma quantia' },
}

// The same passives the player can have, described from the other side
const VIGOR = { id: 'passive_hp_boost_p2', description: 'As unidades dele têm +1 de vida' }
const FURY = { id: 'passive_atk_boost_p2', description: 'As unidades dele têm +1 de ataque' }
const CARDS = { id: 'passive_card_draw_p2', description: 'Começa com 2 cartas a mais' }
const ARMOR = { id: 'passive_armor_start_p2', description: 'Começa com 10 de armadura' }
const CHARGE = { id: 'passive_charge_melee_p2', description: 'As unidades corpo a corpo dele atacam assim que entram em campo' }
const SNIPER = { id: 'passive_ranged_damage_p2', description: 'As unidades de longa distância dele têm +2 de ataque' }
const LIFE = { id: 'passive_hp_hero_p2', description: '+12 de vida, já somados acima' }
const MANA = { id: 'passive_mana_regen_p2', description: '+1 de mana inicial, já somado acima' }
const DIVINE = { id: 'passive_hero_power_cheap_p2', description: 'Os poderes dele custam 1 a menos (mín. 0)' }

export const PASSIVES = { VIGOR, FURY, CARDS, ARMOR, CHARGE, SNIPER, LIFE, MANA, DIVINE }

// On 25 December 2026, measured with the owner's own decks (scripts/balance/decks), the rivals of the
// Challenge, the Story and the Dungeon got smarter and their cards stronger, never more life: those decks
// win in three or four rounds, before any life counts. Each rival thinks one level higher (SKILLS in ai.js;
// the 4 also weighs the race), and on top of the table every unit of his hits POWER_EDGE harder
// (ATTACK_CUT) and every power that deals damage deals POWER_EDGE more.
export const POWER_EDGE = 1
const SMARTER = 1, MOST_SKILL = 4

/** A row of the rivals' table with its passives, powers and cards complete, and the edge above. */
export const dressRival = (rival, powers) => ({
  ...rival,
  skill: Math.min(MOST_SKILL, rival.skill + SMARTER),
  attackCut: rival.attackCut ?? ATTACK_CUT,
  talents: { ...rival.talents, powerDamage: (rival.talents?.powerDamage || 0) + POWER_EDGE },
  passives: rival.passives.map(p => ({ ...HERO_PASSIVE_OPTIONS.P2.find(option => option.id === p.id), ...p })),
  powers: rival.powers.map(key => powers[key]),
  deck: rival.deck.map(n => (typeof n === 'string' ? n : `p2_${String(n).padStart(3, '0')}`)),
})

// Balanced with simulated matches, so that each rival is harder than the one before and the last ones
// can be beaten, but rarely: a single mana point, draw or passive moves the curve a lot, and the life of
// the hero little. On 25 December 2026 all of them got units with more life, more mana a turn and decks
// of 22 to 30 cards (they had 15), and the first six draw two a turn: most matches last four to eight
// rounds, so at one a turn the new cards hardly come up. In exchange some lost a passive or a point of
// their units' attack and the last four still draw one, or nobody would beat them. Measured that day with
// 200 matches a level (scripts/balance, the "strong" player with any setup): 34% of victories at level 1,
// 5% at level 5 and 1.5% at level 10; before, 62%, 22% and 3.5%.
// mana: what he begins with; growth: how much he gains each turn (the player gains 1); maxMana: where
// it stops (player: 10). unitLife: how much more life his units have than the cards say (see asRivals).
// draw: cards a turn (player: 1). talents: his own, in the same numbers as the player's (talents.js).
// deck: numbers of the dark cards (p2_xxx), or the id of a light one that is shared, in the order they are drawn.
const RIVALS = [
  { name: 'Esqueleto Errante', portrait: 'esqueleto', hp: 40, mana: 3, growth: 2, maxMana: 14, unitLife: 2, draw: 2, skill: 2, passives: [VIGOR], powers: ['bones', 'impulse'], deck: [1, 3, 4, 68, 69, 9, 71, 4, 1, 6, 10, 3, 32, 47, 6, 9, 13, 10, 16, 51, 62, 19] },
  { name: 'Horda Zumbi',       portrait: 'zumbis', hp: 40, mana: 2, growth: 3, maxMana: 16, unitLife: 2, draw: 2, skill: 2, passives: [VIGOR, CARDS], powers: ['bite', 'bones'], deck: [4, 1, 32, 4, 59, 6, 68, 72, 4, 32, 47, 16, 6, 13, 51, 10, 62, 52, 16, 19, 10, 66] },
  { name: 'Rainha Aranha',     portrait: 'aranha', hp: 54, mana: 3, growth: 3, maxMana: 16, unitLife: 3, draw: 2, skill: 2, talents: { unitAtk: 1 }, passives: [VIGOR], powers: ['venom', 'brood'], deck: [5, 3, 50, 2, 49, 69, 33, 11, 'p1_070', 42, 6, 58, 5, 14, 33, 56, 11, 17, 46, 20, 'p1_076', 63, 25] },
  { name: 'Senhor Orc',        portrait: 'orc', hp: 54, mana: 3, growth: 3, maxMana: 18, unitLife: 3, draw: 2, skill: 2, talents: { unitAtk: 1 }, passives: [VIGOR, ARMOR, DIVINE], powers: ['warCry', 'impulse'], deck: [31, 6, 4, 'p1_071', 2, 13, 52, 6, 72, 36, 34, 14, 13, 45, 52, 16, 31, 36, 'p1_074', 19, 34, 39, 'p1_079', 27] },
  { name: 'Conde Vampiro',     portrait: 'vampiro', hp: 62, mana: 5, growth: 3, maxMana: 18, unitLife: 4, draw: 2, skill: 2, talents: { unitAtk: 1 }, passives: [VIGOR, CARDS, ARMOR, DIVINE], powers: ['drain', 'bats'], deck: [5, 3, 11, 4, 70, 11, 12, 6, 73, 14, 5, 22, 17, 8, 45, 20, 25, 71, 43, 21, 77, 55, 65, 48, 26] },
  { name: 'Necromante',        portrait: 'necromante', hp: 66, mana: 3, growth: 3, maxMana: 20, unitLife: 4, draw: 2, skill: 3, talents: { unitAtk: 1 }, passives: [VIGOR, CARDS, ARMOR], powers: ['raiseDead', 'recall'], deck: [9, 42, 12, 57, 70, 18, 62, 3, 60, 76, 15, 47, 48, 9, 20, 12, 62, 46, 18, 53, 19, 60, 30, 78, 66, 82] },
  { name: 'Golem Ancestral',   portrait: 'golem', hp: 84, mana: 5, growth: 3, maxMana: 22, unitLife: 4, draw: 1, skill: 3, talents: { unitAtk: 2 }, passives: [VIGOR, ARMOR, DIVINE, LIFE], powers: ['quake', 'stoneSkin'], deck: [6, 10, 6, 15, 13, 6, 72, 19, 16, 19, 15, 24, 51, 81, 24, 57, 19, 21, 'p1_075', 'p1_076', 78, 10, 64, 39, 22, 12, 67] },
  { name: 'Hidra',             portrait: 'hidra', hp: 82, mana: 4, growth: 3, maxMana: 24, unitLife: 5, draw: 1, skill: 3, talents: { unitAtk: 2 }, passives: [VIGOR, FURY, CARDS, ARMOR, DIVINE, LIFE], powers: ['regrow', 'acid'], deck: [25, 63, 23, 11, 20, 60, 28, 37, 17, 48, 56, 25, 74, 8, 38, 12, 36, 43, 79, 69, 61, 63, 75, 25, 17, 11, 8, 67] },
  { name: 'Dragão Negro',      portrait: 'dragao', hp: 90, mana: 4, growth: 3, maxMana: 26, unitLife: 5, draw: 1, skill: 3, talents: { unitAtk: 1 }, passives: [VIGOR, ARMOR, LIFE, MANA], powers: ['fireBreath', 'hoard'], deck: [31, 6, 2, 11, 61, 10, 52, 8, 33, 14, 73, 34, 13, 36, 17, 23, 52, 11, 75, 38, 39, 64, 19, 22, 'p1_081', 'p1_079', 39, 27, 67] },
  { name: 'Rei Lich',          portrait: 'lich', hp: 112, mana: 6, growth: 4, maxMana: 30, unitLife: 6, draw: 1, skill: 3, talents: { unitAtk: 2, powerDamage: 1 }, passives: [VIGOR, FURY, SNIPER, ARMOR, DIVINE, LIFE, MANA], powers: ['knights', 'soulRend'], deck: [10, 14, 'p1_074', 3, 16, 11, 19, 65, 51, 17, 76, 23, 71, 'p1_080', 57, 25, 62, 81, 24, 12, 48, 27, 22, 64, 47, 'p1_072', 30, 40, 80, 67] },
]

// The units of the rivals hit this much less than the card says (never below 1), or more when negative.
// It was 2 until the talents came to outgrow the rivals (23 December 2026), 0 until 25 December 2026
// (see POWER_EDGE); the Story uses it too, and the Dungeon counts from here.
export const ATTACK_CUT = -POWER_EDGE

/**
 * The card as the rival plays it. cut: the attack it loses (see ATTACK_CUT), or gains when negative
 * (only in the Dungeon, rogue.js); life: how much more life it has (the unitLife of the rival).
 */
export const asRivals = (card, cut = 0, life = 0) => isSpell(card) || (!cut && !life) ? card : {
  ...card,
  ...(card.attack > 0 && { attack: Math.max(1, card.attack - cut) }),
  defense: card.defense + life,
}

const LAST = RIVALS[RIVALS.length - 1]
const ROMAN = ['', ' II', ' III', ' IV', ' V', ' VI', ' VII', ' VIII', ' IX', ' X']

/** The rival of a level, from 1 on. */
export function rivalOf(level) {
  const rival = RIVALS[(level - 1) % RIVALS.length]
  const extra = Math.max(0, level - RIVALS.length)
  const round = Math.floor((level - 1) / RIVALS.length)
  const { skill, passives, deck, growth, maxMana, talents, unitLife, draw } = extra > 0 ? LAST : rival
  return dressRival({
    level,
    name: rival.name + (ROMAN[round] ?? ` ${round + 1}`),
    portrait: rival.portrait,
    hp: extra > 0 ? LAST.hp + 7 * extra : rival.hp,
    mana: extra > 0 ? Math.min(maxMana, LAST.mana + Math.floor(extra / 3)) : rival.mana,
    growth,
    maxMana,
    skill,
    attackCut: ATTACK_CUT,
    unitLife: unitLife + Math.ceil(extra / 3),
    draw,
    talents,
    passives,
    powers: rival.powers,
    deck,
  }, POWERS)
}

export const MAX_SKILL = Math.min(MOST_SKILL, Math.max(...RIVALS.map(r => r.skill)) + SMARTER)
/** The brain of the solo duel, which did not get harder with the rivals. */
export const SOLO_SKILL = 3
