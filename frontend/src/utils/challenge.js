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

/** A row of the rivals' table with its passives, powers and cards complete. */
export const dressRival = (rival, powers) => ({
  ...rival,
  passives: rival.passives.map(p => ({ ...HERO_PASSIVE_OPTIONS.P2.find(option => option.id === p.id), ...p })),
  powers: rival.powers.map(key => powers[key]),
  deck: rival.deck.map(n => `p2_${String(n).padStart(3, '0')}`),
})

// Balanced with simulated matches, so that each rival is clearly harder than the one before and the
// last ones can be beaten, but rarely: a single mana point or passive moves the curve a lot, and the
// life little. talents: the rival's own, in the same numbers as the player's (talents.js). Last measured on 21 December 2026 (scripts/balance), with talents, three powers
// and spells: whoever plays carefully with any setup beats level 1 always, level 5 half of the times
// and level 10 one in ten.
// growth: how much mana he gains each turn (the player gains 1); maxMana: where it stops (player: 10).
// deck: numbers of the dark cards (p2_xxx), in the order they are drawn.
const RIVALS = [
  { name: 'Esqueleto Errante', portrait: 'esqueleto', hp: 40, mana: 3, growth: 1, maxMana: 10, skill: 2, talents: { unitHp: 1 }, passives: [VIGOR, CHARGE], powers: ['bones', 'impulse'], deck: [1, 1, 4, 2, 1, 6, 4, 6, 2, 6, 10, 13, 4, 6, 16] },
  { name: 'Horda Zumbi',       portrait: 'zumbis', hp: 36, mana: 2, growth: 2, maxMana: 12, skill: 2, passives: [VIGOR, CHARGE, CARDS], powers: ['bite', 'bones'], deck: [4, 1, 4, 6, 6, 4, 6, 10, 6, 13, 13, 16, 6, 10, 19] },
  { name: 'Rainha Aranha',     portrait: 'aranha', hp: 54, mana: 3, growth: 2, maxMana: 12, skill: 2, talents: { unitAtk: 1, unitHp: 2 }, passives: [VIGOR, SNIPER], powers: ['venom', 'brood'], deck: [5, 2, 5, 6, 11, 5, 58, 14, 11, 56, 17, 11, 14, 20, 23] },
  { name: 'Senhor Orc',        portrait: 'orc', hp: 52, mana: 3, growth: 2, maxMana: 14, skill: 2, talents: { unitAtk: 1, unitHp: 1 }, passives: [VIGOR, ARMOR, DIVINE], powers: ['warCry', 'impulse'], deck: [6, 4, 6, 6, 13, 4, 6, 10, 13, 13, 16, 6, 16, 19, 22] },
  { name: 'Conde Vampiro',     portrait: 'vampiro', hp: 62, mana: 5, growth: 2, maxMana: 14, skill: 2, talents: { unitAtk: 2, unitHp: 2 }, passives: [VIGOR, FURY, CARDS, ARMOR, DIVINE], powers: ['drain', 'bats'], deck: [5, 3, 11, 4, 5, 11, 12, 6, 61, 14, 5, 22, 17, 20, 25] },
  { name: 'Necromante',        portrait: 'necromante', hp: 64, mana: 3, growth: 2, maxMana: 16, skill: 3, talents: { unitAtk: 1, unitHp: 2 }, passives: [VIGOR, CARDS, ARMOR], powers: ['raiseDead', 'recall'], deck: [1, 14, 6, 12, 13, 57, 11, 19, 14, 62, 18, 19, 20, 24, 27] },
  { name: 'Golem Ancestral',   portrait: 'golem', hp: 84, mana: 5, growth: 2, maxMana: 16, skill: 3, talents: { unitAtk: 2, unitHp: 2 }, passives: [VIGOR, CARDS, ARMOR, DIVINE, LIFE], powers: ['quake', 'stoneSkin'], deck: [6, 10, 6, 15, 13, 6, 10, 19, 16, 19, 15, 24, 19, 27, 24] },
  { name: 'Hidra',             portrait: 'hidra', hp: 82, mana: 4, growth: 2, maxMana: 18, skill: 3, talents: { unitAtk: 2, unitHp: 2 }, passives: [VIGOR, FURY, CARDS, ARMOR, DIVINE, LIFE], powers: ['regrow', 'acid'], deck: [5, 11, 14, 6, 11, 17, 14, 12, 20, 23, 11, 25, 63, 28, 25] },
  { name: 'Dragão Negro',      portrait: 'dragao', hp: 90, mana: 4, growth: 2, maxMana: 20, skill: 3, talents: { unitAtk: 2, unitHp: 2 }, passives: [VIGOR, CARDS, ARMOR, DIVINE, LIFE, MANA], powers: ['fireBreath', 'hoard'], deck: [6, 11, 10, 13, 14, 17, 16, 19, 23, 22, 19, 25, 67, 27, 23] },
  { name: 'Rei Lich',          portrait: 'lich', hp: 112, mana: 6, growth: 3, maxMana: 24, skill: 3, talents: { unitAtk: 2, unitHp: 3, powerDamage: 1 }, passives: [VIGOR, FURY, SNIPER, ARMOR, DIVINE, LIFE, MANA], powers: ['knights', 'soulRend'], deck: [10, 14, 13, 16, 11, 19, 65, 17, 19, 23, 66, 25, 28, 27, 22] },
]

// The units of the Challenge rivals hit this much less than the card says (never below 1). It was 2
// until the talents came to outgrow the rivals (23 December 2026); the Dungeon still counts from here.
export const ATTACK_CUT = 0

/**
 * The card as the rival plays it. cut: the attack it loses (see ATTACK_CUT), or gains when negative;
 * life: how much more life it has. Both of these only deep in the Dungeon (rogue.js).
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
  const { skill, passives, deck, growth, maxMana, talents } = extra > 0 ? LAST : rival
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
    talents,
    passives,
    powers: rival.powers,
    deck,
  }, POWERS)
}

export const MAX_SKILL = Math.max(...RIVALS.map(r => r.skill))
