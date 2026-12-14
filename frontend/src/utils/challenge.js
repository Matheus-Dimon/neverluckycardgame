import { HERO_PASSIVE_OPTIONS } from './constants.js'

/*
 * The Challenge mode: one rival after the other, each with more life, more mana (from the start
 * and at each turn), more passives, a better brain (see SKILLS in ai.js; 0 is the AI of the solo duel)
 * and powers the player does not have.
 * After the last one they come back stronger, without end.
 */

const POWERS = {
  bite:       { id: 'rival_bite',       name: 'Mordida',           icon: '🦷', cost: 1, effect: 'damage',             amount: 3, requiresTarget: true, description: 'Causa 3 de dano a um alvo' },
  bones:      { id: 'rival_bones',      name: 'Escudo de Ossos',   icon: '🦴', cost: 0, effect: 'armor',              amount: 3, description: 'Ganha 3 de armadura' },
  impulse:    { id: 'rival_impulse',    name: 'Ímpeto',            icon: '⚡', cost: 3, effect: 'charge_melee',       amount: 1, description: 'As unidades corpo a corpo podem atacar neste turno' },
  venom:      { id: 'rival_venom',      name: 'Veneno',            icon: '🕸️', cost: 1, effect: 'damage',             amount: 4, requiresTarget: true, description: 'Causa 4 de dano a um alvo' },
  brood:      { id: 'rival_brood',      name: 'Ninhada',           icon: '🥚', cost: 2, effect: 'summon',             unit: 'p2_005', description: 'Põe uma Aranha Gigante em campo' },
  warCry:     { id: 'rival_war_cry',    name: 'Grito de Guerra',   icon: '📯', cost: 2, effect: 'buff_all',           amount: 1, description: '+1/+1 a todas as unidades dele' },
  drain:      { id: 'rival_drain',      name: 'Drenar Vida',       icon: '🩸', cost: 2, effect: 'drain',              amount: 4, description: 'Tira 4 de vida do seu herói e cura a mesma quantia' },
  bats:       { id: 'rival_bats',       name: 'Nuvem de Morcegos', icon: '🦇', cost: 1, effect: 'damage_all_enemies', amount: 1, description: 'Causa 1 de dano a todas as suas unidades' },
  raiseDead:  { id: 'rival_raise_dead', name: 'Erguer os Mortos',  icon: '⚰️', cost: 2, effect: 'summon',             unit: 'p2_007', description: 'Põe um Golem com Taunt em campo' },
  recall:     { id: 'rival_recall',     name: 'Chamado do Túmulo', icon: '🔄', cost: 1, effect: 'draw_from_graveyard', amount: 1, description: 'Devolve à mão a unidade morta mais antiga' },
  quake:      { id: 'rival_quake',      name: 'Terremoto',         icon: '🌋', cost: 2, effect: 'damage_all_enemies', amount: 2, description: 'Causa 2 de dano a todas as suas unidades' },
  stoneSkin:  { id: 'rival_stone_skin', name: 'Pele de Pedra',     icon: '🗿', cost: 1, effect: 'armor',              amount: 6, description: 'Ganha 6 de armadura' },
  regrow:     { id: 'rival_regrow',     name: 'Regeneração',       icon: '🐍', cost: 1, effect: 'heal',               amount: 6, description: 'Cura 6 de vida do herói dele' },
  acid:       { id: 'rival_acid',       name: 'Jato Ácido',        icon: '🧪', cost: 3, effect: 'damage',             amount: 6, requiresTarget: true, description: 'Causa 6 de dano a um alvo' },
  fireBreath: { id: 'rival_breath',     name: 'Sopro de Fogo',     icon: '🔥', cost: 3, effect: 'damage_all_enemies', amount: 3, description: 'Causa 3 de dano a todas as suas unidades' },
  hoard:      { id: 'rival_hoard',      name: 'Tesouro do Dragão', icon: '💰', cost: 1, effect: 'draw',               amount: 2, description: 'Compra 2 cartas' },
  knights:    { id: 'rival_knights',    name: 'Guarda Real',       icon: '🛡️', cost: 6, effect: 'summon',             unit: 'p2_010', description: 'Põe um Cavaleiro das Trevas em campo' },
  soulRend:   { id: 'rival_soul_rend',  name: 'Rasgar Almas',      icon: '💀', cost: 3, effect: 'drain',              amount: 5, description: 'Tira 5 de vida do seu herói e cura a mesma quantia' },
}

// The same passives the player can have, described from the other side
const VIGOR = { id: 'passive_hp_boost_p2', description: 'As unidades dele têm +3 de vida' }
const FURY = { id: 'passive_atk_boost_p2', description: 'As unidades dele têm +3 de ataque' }
const CARDS = { id: 'passive_card_draw_p2', description: 'Começa com 3 cartas a mais' }
const ARMOR = { id: 'passive_armor_start_p2', description: 'Começa com 15 de armadura' }
const CHARGE = { id: 'passive_charge_melee_p2', description: 'As unidades corpo a corpo dele atacam assim que entram em campo' }
const SNIPER = { id: 'passive_ranged_damage_p2', description: 'As unidades de longa distância dele têm +4 de ataque' }
const LIFE = { id: 'passive_hp_hero_p2', description: '+15 de vida, já somados acima' }
const MANA = { id: 'passive_mana_regen_p2', description: '+1 de mana inicial, já somado acima' }
const DIVINE = { id: 'passive_hero_power_cheap_p2', description: 'Os poderes dele custam 1 a menos (mín. 0)' }

// Balanced with simulated matches, so that each rival is clearly harder than the one before and the
// last ones can be beaten, but rarely: a single mana point or passive moves the curve a lot.
// growth: how much mana he gains each turn (the player gains 1); maxMana: where it stops (player: 10).
// deck: numbers of the dark cards (p2_xxx), in the order they are drawn.
const RIVALS = [
  { name: 'Esqueleto Errante', icon: '💀', hp: 35, mana: 2, growth: 1, maxMana: 10, skill: 1, passives: [VIGOR, CHARGE], powers: ['bones', 'impulse'], deck: [1, 1, 4, 2, 1, 6, 4, 7, 2, 6, 10, 13, 4, 7, 16] },
  { name: 'Horda Zumbi',       icon: '🧟', hp: 45, mana: 2, growth: 2, maxMana: 12, skill: 1, passives: [VIGOR, CHARGE, CARDS], powers: ['bite', 'bones'], deck: [4, 1, 4, 6, 7, 4, 6, 10, 6, 30, 13, 16, 7, 10, 19] },
  { name: 'Rainha Aranha',     icon: '🕷️', hp: 55, mana: 3, growth: 2, maxMana: 12, skill: 2, passives: [VIGOR, SNIPER, ARMOR], powers: ['venom', 'brood'], deck: [5, 2, 5, 7, 11, 5, 2, 14, 11, 7, 17, 11, 14, 20, 23] },
  { name: 'Senhor Orc',        icon: '👹', hp: 65, mana: 3, growth: 2, maxMana: 14, skill: 2, passives: [VIGOR, CHARGE, ARMOR, DIVINE], powers: ['warCry', 'impulse'], deck: [6, 4, 7, 6, 13, 4, 6, 10, 30, 13, 16, 7, 16, 19, 22] },
  { name: 'Conde Vampiro',     icon: '🧛', hp: 75, mana: 5, growth: 2, maxMana: 14, skill: 2, passives: [VIGOR, FURY, CARDS, ARMOR, DIVINE], powers: ['drain', 'bats'], deck: [5, 3, 11, 4, 5, 11, 12, 7, 11, 14, 5, 22, 17, 20, 25] },
  { name: 'Necromante',        icon: '🧙', hp: 85, mana: 4, growth: 2, maxMana: 16, skill: 3, passives: [VIGOR, SNIPER, CARDS, ARMOR, DIVINE], powers: ['raiseDead', 'recall'], deck: [1, 14, 7, 12, 30, 10, 11, 19, 14, 30, 18, 21, 20, 24, 27] },
  { name: 'Golem Ancestral',   icon: '🗿', hp: 95, mana: 5, growth: 2, maxMana: 16, skill: 3, passives: [VIGOR, FURY, CARDS, ARMOR, DIVINE, LIFE], powers: ['quake', 'stoneSkin'], deck: [7, 10, 7, 15, 13, 7, 10, 19, 16, 21, 15, 24, 19, 27, 24] },
  { name: 'Hidra',             icon: '🐍', hp: 105, mana: 5, growth: 2, maxMana: 18, skill: 3, passives: [VIGOR, FURY, CARDS, ARMOR, DIVINE, LIFE], powers: ['regrow', 'acid'], deck: [5, 11, 14, 7, 11, 17, 14, 12, 20, 23, 11, 25, 17, 28, 25] },
  { name: 'Dragão Negro',      icon: '🐉', hp: 120, mana: 5, growth: 2, maxMana: 20, skill: 3, passives: [VIGOR, CARDS, ARMOR, DIVINE, LIFE, MANA], powers: ['fireBreath', 'hoard'], deck: [6, 11, 10, 30, 14, 17, 16, 19, 23, 22, 21, 25, 28, 27, 23] },
  { name: 'Rei Lich',          icon: '👑', hp: 140, mana: 6, growth: 3, maxMana: 24, skill: 3, passives: [VIGOR, FURY, SNIPER, ARMOR, DIVINE, LIFE, MANA], powers: ['knights', 'soulRend'], deck: [10, 14, 30, 16, 11, 19, 22, 17, 21, 23, 24, 25, 28, 27, 22] },
]

const LAST = RIVALS[RIVALS.length - 1]
const ROMAN = ['', ' II', ' III', ' IV', ' V', ' VI', ' VII', ' VIII', ' IX', ' X']

/** The rival of a level, from 1 on. */
export function rivalOf(level) {
  const rival = RIVALS[(level - 1) % RIVALS.length]
  const extra = Math.max(0, level - RIVALS.length)
  const round = Math.floor((level - 1) / RIVALS.length)
  const { skill, passives, deck, growth, maxMana } = extra > 0 ? LAST : rival
  return {
    level,
    name: rival.name + (ROMAN[round] ?? ` ${round + 1}`),
    icon: rival.icon,
    hp: extra > 0 ? LAST.hp + 10 * extra : rival.hp,
    mana: extra > 0 ? Math.min(maxMana, LAST.mana + Math.floor(extra / 3)) : rival.mana,
    growth,
    maxMana,
    skill,
    passives: passives.map(p => ({ ...HERO_PASSIVE_OPTIONS.P2.find(option => option.id === p.id), ...p })),
    powers: rival.powers.map(key => POWERS[key]),
    deck: deck.map(n => `p2_${String(n).padStart(3, '0')}`),
  }
}

export const MAX_SKILL = Math.max(...RIVALS.map(r => r.skill))

// Progress belongs to the account but is kept in this device
const storageKey = () => `neverlucky.challenge.${localStorage.getItem('userId') || 'guest'}`
const START = { level: 1, best: 1 }

/** level: the rival to face now; best: the highest level ever reached. */
export function loadProgress() {
  try {
    const { level, best } = JSON.parse(localStorage.getItem(storageKey()))
    return level >= 1 && best >= level ? { level, best } : START
  } catch {
    return START
  }
}

function saveProgress(progress) {
  localStorage.setItem(storageKey(), JSON.stringify(progress))
  return progress
}

export function recordVictory(level) {
  const { level: current, best } = loadProgress()
  const next = Math.max(current, level + 1)
  return saveProgress({ level: next, best: Math.max(best, next) })
}

export const restartProgress = () => saveProgress({ ...loadProgress(), level: 1 })
