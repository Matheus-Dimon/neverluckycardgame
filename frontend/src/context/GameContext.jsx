import React, { createContext, useReducer, useEffect, useRef } from 'react'
import { makeStartingDeck, makeStartingHeropower, applyPassiveEffects, cardCost, hasPassive, heroPowerCost, makeOrderedDeck, spellPower, uid } from '../utils/helpers.js'
import { CARD_OPTIONS, EVERY_CARD, CHOSEN_POWERS, HERO_BONUS, HEROES, healPower, heroBonus, heroOf, HERO_POWER_OPTIONS, HERO_PASSIVE_OPTIONS, PASSIVE, STARTING_HP, STARTING_MANA, CARD_EFFECTS, STARTING_MANAP2, DECK_MIN, MAX_MANA } from '../utils/constants.js'
import { AREA_DAMAGE, TOKENS, isSpell, spellTarget, tokenOf } from '../utils/cards.js'
import { TALENT_POINTS, boostPower, deckBuild, defaultBuild, signaturePower, talentStats } from '../utils/talents.js'
import { finishFloor, forgedCard, loadRun, newRun, saveRun, talentPoints } from '../utils/rogue.js'
import { BIG, SMALL, withBoons } from '../utils/boons.js'
import { describeMove, multiplayerView, ownMove, turnDecision } from '../utils/onlineMatch.js'
import { isPossible, planTurn, simpleAttack, worthCasting } from '../utils/ai.js'
import { finishChapter, recordChallenge } from '../utils/progress.js'
import { rivalIn } from '../utils/rivals.js'
import { SOLO_SKILL, asRivals } from '../utils/challenge.js'
import { analytics } from '../utils/analytics.js'
import { monetization } from '../utils/monetization.js'
import { opponentAnimation } from '../utils/combatAnimation.js'
import { combatSettings } from '../choreography/settings.js'
import { STUDIO } from '../studio/flag.js'
import { paramOf } from '../choreography/cues/index.js'
import { INITIAL_HAND, MAX_ARMOR, MAX_LANE_SIZE, MAX_LIFESTEAL_HP, baseId, canRevive, isFrozen, isImmune, isShielded, lastFallen, spellTargets, strictRules, strongest, unitsOf } from '../utils/rules.js'
import useOnlineMatch from '../hooks/useOnlineMatch.js'

export const GameContext = createContext(null)
// The animation studio (its own build: studio/flag.js) plays on the same board
const PERF = (typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('perf')) || STUDIO
const STARTING_DECK_SIZE = 15
const LUCK_MS = 2100 // quanto o sorteio de um poder de sorte fica na tela (ver LuckOverlay)

// Início de qualquer montagem: nada escolhido, nem deck salvo nem novo.
const NO_SELECTION = {
  selectedHero: null,
  heroChosen: false, // a tela do herói, a primeira da montagem, já foi confirmada
  // A árvore do deck ({ id: pontos }), escolhida só na edição de decks. null: montagem na hora, joga com a pronta do herói
  selectedTalents: null,
  talentsChosen: false, // na edição de um deck, a tela dos talentos já foi confirmada
  selectedPassiveSkills: [],
  selectedDeckCards: [],
  selectedHeroPowers: [],
  isNewLoadout: false,
  presetEdit: null,
}

const initialState = {
  player1: {
    hp: STARTING_HP,
    mana: STARTING_MANA,
    maxMana: STARTING_MANA,
    hand: [],
    field: { melee: [], ranged: [] },
    deck: makeStartingDeck(CARD_OPTIONS.P1, STARTING_DECK_SIZE),
    heroPowers: makeStartingHeropower(HERO_POWER_OPTIONS.P1),
    usedHeroPowers: [],
    armor: 0,
    passiveSkills: [],
    graveyard: [],
  },
  player2: {
    hp: STARTING_HP,
    mana: STARTING_MANAP2,
    maxMana: STARTING_MANAP2,
    hand: [],
    field: { melee: [], ranged: [] },
    deck: makeStartingDeck(CARD_OPTIONS.P2, STARTING_DECK_SIZE),
    heroPowers: makeStartingHeropower(HERO_POWER_OPTIONS.P2),
    usedHeroPowers: [],
    armor: 0,
    passiveSkills: [],
    graveyard: [],
  },
  turn: 1,
  turnCount: 1,
  gamePhase: 'START_MENU',
  gameOver: false,
  winner: null,
  selectedCardId: null,
  selectedHero: null, // id em HEROES
  heroChosen: false,
  selectedTalents: null,
  talentsChosen: false,
  selectedPassiveSkills: [],
  selectedDeckCards: [],
  selectedHeroPowers: [],
  selectedPassiveSkillsP2: [],
  selectedDeckCardsP2: [],
  selectedHeroPowersP2: [],
  isNewLoadout: false, // true = montando do zero; false = ainda escolhendo entre os decks salvos
  presetEdit: null, // { slot, name } enquanto edita um deck salvo, fora de partida
  isMultiplayer: false,
  predicted: false, // online: o tabuleiro mostra uma jogada que o servidor ainda não confirmou
  ranked: false, // online: partida da fila ranqueada
  rankChange: null, // pontos ganhos ou perdidos, quando uma partida ranqueada acaba
  challenge: null, // { level, story }: story no modo História, senão é o Desafio
  challengeResult: null, // o que a conta ganhou com a partida do Desafio que acabou
  storyScene: null, // { level, part } com que a História reabre (ver StoryPage)
  luck: null, // o poder de sorte que o rival está usando: { power, streak }
  luckStreak: 0, // quantos ele já usou na partida, todos com o melhor resultado
  wantsFirst: null, // online: o que este jogador pediu, antes da partida
  turnDecision: null, // quem começa e os dados (ver decideTurn), enquanto o resultado está na tela
  // firstTarget: { cardId } ou { isHero }, depois do primeiro dos dois alvos de um poder
  targeting: { active: false, playerUsing: null, power: null, firstTarget: null, healingActive: false, healerId: null, healAmount: 0 },
  healingTarget: { active: false, healerId: null, healAmount: 0 },
  animation: { active: false, element: null, startRect: null, endRect: null, callbackAction: null },
  isAITurnProcessing: false,
  soundEnabled: true,
  gameLog: [],
  tutorialMode: false,
  // The tutorial opened from the menu (ImmersiveTutorial): the saved decks, the setup and a duel
  tutorialGuide: false,
  // The tutorial on the setup screens: { confirm (their last button works), ready }
  tutorialSetup: null,
  tutorialStep: 0,
  tutorialHighlights: [],
  tutorialMessage: null,
  tutorialMessageTimeout: null,
}

/* ------------------- AI Selections ------------------- */
function selectAIPassives() {
  const pool = HERO_PASSIVE_OPTIONS.P2
  const preferred = ['passive_mana_regen_p2', 'passive_cheaper_minions_p2', 'passive_hp_boost_p2']
  const selected = preferred.filter(id => pool.some(s => s.id === id))
  // Deterministic fill from pool in order
  for (const s of pool) {
    if (selected.length >= 3) break
    if (!selected.includes(s.id)) selected.push(s.id)
  }
  return selected.slice(0, 3)
}

// As many cards as the player brought, so neither side runs out first
function selectAIDeck(size = DECK_MIN) {
  const pool = CARD_OPTIONS.P2
  const selectedCards = []

  const cardsByMana = {}
  pool.forEach(card => {
    if (!cardsByMana[card.mana]) cardsByMana[card.mana] = []
    cardsByMana[card.mana].push(card)
  })

  // Deterministic score — no Math.random()
  Object.keys(cardsByMana).sort().forEach(manaCost => {
    const scored = cardsByMana[manaCost].map(card => ({
      ...card,
      score: (card.attack || 0) + (card.defense || 0) +
             ((card.effects?.length || 0) * 5) +
             (card.mana < 3 ? 15 : 0) -
             (card.mana * 5)
    })).sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
    for (let i = 0; i < Math.min(3, scored.length); i++) selectedCards.push(scored[i].id)
  })
  // The score counts attack and defense, so no spell would ever get in: these two take the place of
  // the third unit of their cost
  for (const area of ['p2_056', 'p2_057']) {
    const { mana } = pool.find(c => c.id === area)
    const last = selectedCards.findLastIndex(id => pool.find(c => c.id === id).mana === mana)
    selectedCards[last] = area
  }

  // Deterministic fill to reach the size, a second copy of the best ones after one of each
  for (const copy of [1, 2]) {
    for (const card of pool) {
      if (selectedCards.length >= size) break
      if (selectedCards.filter(id => id === card.id).length < copy) selectedCards.push(card.id)
    }
  }

  return selectedCards.slice(0, size)
}

function selectAIPowers() {
  const pool = HERO_POWER_OPTIONS.P2
  const preferred = ['p2_mana_boost', 'p2_damage_all', 'p2_call']
  const selected = preferred.filter(id => pool.some(p => p.id === id))
  for (const p of pool) {
    if (selected.length >= CHOSEN_POWERS) break
    if (!selected.includes(p.id)) selected.push(p.id)
  }
  return selected.slice(0, CHOSEN_POWERS)
}

/** The life the rival of the solo duel has on top of a hero's usual. */
const SOLO_EDGE = 12

/*
 * The rival of the tutorial's duel (state.tutorialGuide): it plays its cheap units and never attacks
 * (runAI), its only power costs more mana than it ever has, and it falls quickly.
 */
const TUTORIAL_RIVAL = {
  hp: 20,
  passives: [],
  deck: CARD_OPTIONS.P2.filter(card => card.id.startsWith('p2_') && card.kind !== 'spell' && card.mana <= 3)
    .sort((a, b) => a.mana - b.mana).slice(0, 8).flatMap(card => [card.id, card.id]),
  powers: [{ id: 'p2_tutorial', name: 'Tutorial', effect: 'damage', cost: 99, amount: 1 }],
}

// O rival do duelo solo também é um herói, e nunca o mesmo do jogador
const selectAIHero = (mine) => HEROES[(HEROES.indexOf(mine) + 1) % HEROES.length]

/* ------------------- AUXILIARES ------------------- */
function findCardInField(field, id) {
  return [...(field.melee || []), ...(field.ranged || [])].find(c => c.id === id)
}

function safeLaneCopy(field = {}) {
  return {
    melee: Array.isArray(field.melee) ? [...field.melee] : [],
    ranged: Array.isArray(field.ranged) ? [...field.ranged] : []
  }
}

const drawCards = (player, count) => ({
  ...player,
  hand: [...player.hand, ...player.deck.slice(0, count).map(c => ({...c, id: uid(c.id + '_')}))],
  deck: player.deck.slice(count)
})

/** A carta como entra em campo: com as passivas do dono, pronta ou não para atacar. */
function asUnit(card, player, turnCount) {
  const effects = (card.effects || []).map(e => e.effect)
  const { lane } = card.type
  const hero = heroBonus(player.hero, card)
  // The talents and the passives of 18 December 2026; mirrored in MatchRules.talentsAndPassives
  const t = player.talents || {}
  const melee = lane === 'melee', fighter = !card.healValue
  // For the big units and for the small ones (talents, and the improvements of the Dungeon), by printed cost
  const printed = t.bigHp || t.smallHp || t.bigAtk || t.smallAtk ? catalogCard(baseId(card))?.mana ?? card.mana : 0
  const size = printed >= BIG ? { hp: t.bigHp || 0, atk: t.bigAtk || 0 } : printed && printed <= SMALL ? { hp: t.smallHp || 0, atk: t.smallAtk || 0 } : { hp: 0, atk: 0 }
  const charges = effects.includes('CHARGE') || (melee && hasPassive(player, 'charge_melee'))
  const taunts = effects.includes('TAUNT')
  return {
    ...card,
    defense: card.defense + hero.defense + size.hp + (hasPassive(player, 'hp_boost') ? PASSIVE.vigor : 0)
      + (t.unitHp || 0) + (melee ? t.meleeHp || 0 : 0) + (taunts ? (hasPassive(player, 'taunt_guard') ? PASSIVE.guard : 0) + (t.tauntHp || 0) : 0),
    attack: card.attack + hero.attack + (hasPassive(player, 'atk_boost') ? PASSIVE.fury : 0)
      + (lane === 'ranged' && hasPassive(player, 'ranged_damage') ? PASSIVE.precision : 0)
      + (fighter ? size.atk + (t.unitAtk || 0) + (melee ? t.meleeAtk || 0 : t.rangedAtk || 0) : 0)
      + (fighter && charges && hasPassive(player, 'charge_fury') ? PASSIVE.chargeFury : 0),
    ...(card.healValue ? { healValue: card.healValue + (t.healBonus || 0) } : {}),
    // IMPORTANTE: Immune não dá charge!
    canAttack: charges,
    hasAttacked: false,
    immuneFirstTurn: effects.includes('IMMUNE_FIRST_TURN'),
    turnPlayed: turnCount,
    currentTurn: turnCount
  }
}

function addGameLogEntry(state, entry) {
  if (!state.gameLog) return state // a IA testando jogadas
  const newLog = [...state.gameLog, {
    ...entry,
    timestamp: new Date().toLocaleTimeString()
  }].slice(-50) // Keep only last 50 entries
  return { ...state, gameLog: newLog }
}

// strictRules and isImmune: see rules.js, shared with the board and the AI

function applyDamageToField(field, targetId, dmg, state) {
  if (!targetId) return field
  const safeField = safeLaneCopy(field)
  ;['melee','ranged'].forEach(lane => {
    safeField[lane] = safeField[lane].map(c => {
      if (c.id === targetId) {
        if (isImmune(c, state)) return c
        return {...c, defense: c.defense - dmg}
      }
      return c
    })
  })
  ;['melee','ranged'].forEach(lane => {
    safeField[lane] = safeField[lane].filter(c => c.defense > 0)
  })
  return safeField
}

function markAttackerAsUsed(field, attackerId) {
  if (!attackerId) return field
  const safeField = safeLaneCopy(field)
  ;['melee','ranged'].forEach(lane => {
    safeField[lane] = safeField[lane].map(c=> c.id===attackerId ? {...c, canAttack:false, hasAttacked:true} : c)
  })
  return safeField
}

function applyDamageToHero(player, damage) {
  let dmg = damage
  const newPlayer = {...player}
  
  if (newPlayer.armor > 0) {
    const absorbed = Math.min(newPlayer.armor, dmg)
    newPlayer.armor -= absorbed
    dmg -= absorbed
  }
  
  if (dmg > 0) {
    newPlayer.hp = Math.max(0, newPlayer.hp - dmg)
  }
  
  return newPlayer
}

// O Desafio tem os mesmos tetos das partidas online; o rival recupera no máximo a vida com que começou
function gainLife(state, playerKey, player, amount) {
  if (!strictRules(state)) return {...player, hp: player.hp + amount} // SEM limite!
  const limit = state.challenge && playerKey === 'player2'
    ? Math.max(MAX_LIFESTEAL_HP, rivalIn(state.challenge).hp)
    : MAX_LIFESTEAL_HP
  return {...player, hp: Math.max(player.hp, Math.min(limit, player.hp + amount))}
}

/**
 * The hero of `key` is healed: the priestess's cures heal more (healPower), and each of its HEAL_SPARK units charges
 * the enemy hero for it. capped: under the ceiling of the lifesteals. Mirrors MatchRules.lifesteal and applyHeal.
 */
function healHero(state, key, amount, capped = false) {
  if (capped && amount <= 0) return state
  const healed = amount + healPower(state[key])
  const player = capped ? gainLife(state, key, state[key], healed) : { ...state[key], hp: state[key].hp + healed }
  return sparks({ ...state, [key]: player }, key)
}

/** HEAL_SPARK: MatchRules.healed. */
function sparks(state, key) {
  const enemy = otherKey(key)
  let next = state
  for (const unit of unitsOf(state[key])) {
    const spark = sizeOfEffect(unit, 'HEAL_SPARK')
    if (spark && !next.gameOver && next[key].hp > 0 && next[enemy].hp > 0) next = hitHero(next, enemy, spark + effectPower(next[key]))
  }
  return next
}

/** One unit of `key` is healed. */
const healUnit = (state, key, unitId, amount) => mapUnit(state, key, unitId, c => ({ ...c, defense: c.defense + amount + healPower(state[key]) }))

/** Life for the hero of `key` and for every unit of theirs but `apart`: MatchRules.healAll. */
function healAll(state, key, amount, apart = null) {
  const healed = amount + healPower(state[key])
  const field = mapField(state[key].field, c => c.id === apart ? c : { ...c, defense: c.defense + healed })
  return sparks({ ...state, [key]: { ...state[key], hp: state[key].hp + healed, field } }, key)
}

/** The value of the unit's effect of that kind; 0 without it. */
const sizeOfEffect = (unit, effect) => unit.effects?.find(e => e?.effect === effect)?.value || 0
const hasEffect = (unit, effect) => !!unit?.effects?.some(e => e?.effect === effect)

/** +n/+n to one unit; a cleric heals n more instead of attacking harder: MatchRules.bless. */
const bless = (c, n) => c.healValue ? { ...c, healValue: c.healValue + n, defense: c.defense + n } : { ...c, attack: c.attack + n, defense: c.defense + n }

/** How many of the player's units have fallen, and how many of them BATTLECRY_AVENGER counts at most. */
const fallen = (player) => (player.graveyard || []).filter(c => !isSpell(c)).length
const MOST_AVENGED = 5

/** Damage to the unit of `key` with the least defense (melee first on a tie), or to that hero without one. */
function strikeWeakest(state, key, damage) {
  const targets = unitsOf(state[key])
  if (!targets.length) return hitHero(state, key, damage)
  return hurtUnit(state, key, targets.reduce((min, c) => c.defense < min.defense ? c : min, targets[0]).id, damage)
}

/** Back to its owner's hand as it was dealt: MatchRules.sendBack. */
function sendBack(state, key, unitId) {
  const owner = state[key]
  const unit = unitsOf(owner).find(c => c.id === unitId)
  if (!unit) return state
  const fresh = asDealt(unit)
  return { ...state, [key]: {
    ...owner,
    field: { melee: owner.field.melee.filter(c => c.id !== unit.id), ranged: owner.field.ranged.filter(c => c.id !== unit.id) },
    hand: fresh ? [...owner.hand, { ...asOwned(owner, fresh), id: uid(fresh.id + '_') }] : owner.hand,
  } }
}

/** Those beside a unit in its lane, as they stand now. */
function beside(player, unit) {
  const lane = player.field[unit.type.lane], at = lane.findIndex(c => c.id === unit.id)
  return at < 0 ? [] : [lane[at - 1], lane[at + 1]].filter(Boolean)
}

/** What `from` takes from `to` with one blow: its attack, or the whole life if it is poisonous. */
const wound = (from, to, attack = from.attack || 0) => attack > 0 && hasEffect(from, 'POISON') ? Math.max(attack, to.defense) : attack

/**
 * What the units do as their owner's turn begins (TURN_...), or after each spell of theirs (VERSE_...), melee
 * first and in the order they stand. Mirrors MatchRules.turnBegins and encore.
 */
function unitsRespond(state, key, acts) {
  const enemy = otherKey(key)
  let next = state
  for (const { id, effects } of unitsOf(state[key])) {
    for (const { effect, value } of effects || []) {
      if (next.gameOver || next[key].hp <= 0 || next[enemy].hp <= 0) return next
      if (!acts[effect] || !unitsOf(next[key]).some(c => c.id === id)) continue
      next = acts[effect](next, key, enemy, value, id)
    }
  }
  return next
}
const TURN_ACTS = {
  TURN_GROW: (s, key, enemy, n, id) => mapUnit(s, key, id, c => bless(c, n)),
  TURN_HEAL_ALL: (s, key, enemy, n) => healAll(s, key, n),
  TURN_STRIKE: (s, key, enemy, n) => strikeWeakest(s, enemy, n + effectPower(s[key])),
  TURN_DRAW: (s, key, enemy, n) => ({ ...s, [key]: drawCards(s[key], n) }),
}
const VERSE_ACTS = {
  VERSE_GROW: TURN_ACTS.TURN_GROW,
  VERSE_STRIKE: TURN_ACTS.TURN_STRIKE,
  VERSE_DAMAGE_ALL: (s, key, enemy, n) => hurtAll(s, enemy, n + effectPower(s[key])),
}

/** After each spell: the enchantress's passive, +1/+1 to her weakest unit, and then the units that answer to music. */
function encore(state, key) {
  let next = state
  const units = unitsOf(state[key])
  if (heroOf(state[key].hero)?.passive.kind === 'encore' && units.length) {
    const worth = (c) => (c.healValue || c.attack || 0) + c.defense
    const weakest = units.reduce((min, c) => worth(c) < worth(min) ? c : min, units[0])
    next = mapUnit(next, key, weakest.id, c => bless(c, HERO_BONUS))
  }
  return unitsRespond(next, key, VERSE_ACTS)
}

/** Back on the field, as it was dealt, with whatever it lost in battle whole again. */
function revive(state, key, unit) {
  const player = { ...state[key], graveyard: state[key].graveyard.filter(c => c.id !== unit.id) }
  return summon({ ...state, [key]: player }, key, catalogCard(baseId(unit)) ? asDealt(unit) : unit)
}

/** Back on the field, as printed, the fallen units that cost most: MatchRules.raise. */
function raiseFallen(state, key, count) {
  const printed = (c) => catalogCard(baseId(c)) ? asDealt(c) : c
  const fallen = (state[key].graveyard || []).filter(c => !isSpell(c) && !/_t\d/.test(baseId(c) + String(c.id)))
    .sort((a, b) => printed(b).mana - printed(a).mana).slice(0, count)
  let next = state
  for (const unit of fallen) {
    if (next[key].field[unit.type.lane].length >= MAX_LANE_SIZE) continue
    next = revive(next, key, unit)
  }
  return next
}

/** How much more damage the battlecries and last words of the player's units deal (talents). */
const effectPower = (player) => player.talents?.effectDamage || 0

/**
 * What the cards from 7 mana on do as they arrive (MatchRules.applyBattlecry); null for the others.
 * They choose by themselves, always the same way, and reach immune units: nobody is aiming.
 */
function arrival(state, { effect, value }, key, card) {
  const enemy = otherKey(key)
  const more = effectPower(state[key])
  switch (effect) {
    case 'STRIKE_STRONGEST':
    case 'DESTROY_STRONGEST': {
      const target = strongest(state[enemy])
      return target ? hurtUnit(state, enemy, target.id, effect === 'DESTROY_STRONGEST' ? Infinity : value + more) : state
    }
    case 'FREEZE_ALL_ENEMIES': return { ...state, [enemy]: { ...state[enemy], field: mapField(state[enemy].field, freeze) } }
    case 'DAMAGE_ENEMY_HERO': return hitHero(state, enemy, value + more)
    case 'GAIN_ARMOR': return gainArmor(state, key, value)
    case 'SUMMON_ALLIES': return summon(state, key, tokenOf(card.id), value)
    case 'HEAL_ALL_ALLIES': return healAll(state, key, value, card.id)
    case 'RAISE_FALLEN': return raiseFallen(state, key, value)
    case 'FREEZE_STRONGEST': {
      const target = strongest(state[enemy])
      return target ? mapUnit(state, enemy, target.id, freeze) : state
    }
    case 'SHIELD_ALLIES': return { ...state, [key]: { ...state[key], field: mapField(state[key].field, c => c.id === card.id ? c : withEffect(c, 'SHIELDED')) } }
    case 'DRAIN_ENEMY_HERO': {
      return healHero(hitHero(state, enemy, value + more), key, value, true)
    }
    case 'WEAKEN_ENEMIES': return weakenAll(state, enemy, value)
    // From 1 January 2027 on: what it brings depends on who is there, or is no longer
    case 'LEGION': return mapUnit(state, key, card.id, c => bless(c, value * (unitsOf(state[key]).length - 1)))
    case 'AVENGER': return mapUnit(state, key, card.id, c => bless(c, value * Math.min(MOST_AVENGED, fallen(state[key]))))
    case 'SILENCE_STRONGEST': {
      const target = strongest(state[enemy])
      return target ? mapUnit(state, enemy, target.id, silence) : state
    }
    case 'BOUNCE_STRONGEST': {
      const target = strongest(state[enemy])
      return target ? sendBack(state, enemy, target.id) : state
    }
    case 'SIPHON_STRONGEST': {
      const target = strongest(state[enemy])
      if (!target) return state
      const taken = Math.min(value, target.attack || 0)
      const drained = mapUnit(state, enemy, target.id, c => ({ ...c, attack: c.attack - taken }))
      return mapUnit(drained, key, card.id, c => c.healValue ? { ...c, healValue: c.healValue + taken } : { ...c, attack: c.attack + taken })
    }
    default: return null
  }
}

function gainArmor(state, key, value) {
  const armor = (state[key].armor || 0) + value
  return { ...state, [key]: { ...state[key], armor: strictRules(state) ? Math.min(MAX_ARMOR, armor) : armor } }
}

function applyCardEffects(state, card, playerKey) {
  if (!card.effects || card.effects.length === 0) return state
  
  let newState = {...state}
  const opponentKey = playerKey === 'player1' ? 'player2' : 'player1'
  
  card.effects.forEach(effect => {
    if (newState.gameOver) return
    if (effect.type === 'BATTLECRY' && effect.trigger === 'ON_PLAY') {
      const bigger = arrival(newState, effect, playerKey, card)
      if (bigger) { newState = bigger; return }
      if (effect.effect === 'DAMAGE_ALL_ENEMIES') {
        // As MatchRules.damageAll: the dead go to the graveyard, without last words
        newState = hurtAll(newState, opponentKey, effect.value + effectPower(newState[playerKey]))
      } else if (effect.effect === 'HEAL_HERO') {
        newState = healHero(newState, playerKey, effect.value) // SEM limite!
      } else if (effect.effect === 'HEAL_TARGET' && effect.requiresTarget) {
        if (playerKey === 'player2') {
          // AI: auto-heal lowest-HP ally or hero
          const aiField = [...newState[playerKey].field.melee, ...newState[playerKey].field.ranged]
          if (aiField.length > 0) {
            const lowestHp = aiField.reduce((min, c) => c.defense < min.defense ? c : min, aiField[0])
            newState = healUnit(newState, playerKey, lowestHp.id, effect.value)
          } else {
            newState = healHero(newState, playerKey, effect.value)
          }
        } else {
          // Human: open targeting UI
          newState = {
            ...newState,
            targeting: {
              active: false,
              playerUsing: playerKey,
              power: null,
              healingActive: true,
              healerId: card.id,
              healAmount: effect.value
            },
            selectedCardId: null
          }
        }
      } else if (effect.effect === 'DRAW_CARD') {
        const player = {...newState[playerKey]}
        const drawn = player.deck.slice(0, effect.value).map(c => ({...c, id: uid(c.id + '_')}))
        player.hand = [...player.hand, ...drawn]
        player.deck = player.deck.slice(effect.value)
        newState[playerKey] = player
      } else if (effect.effect === 'BUFF_ALL_ALLIES') {
        const player = {...newState[playerKey]}
        player.field = safeLaneCopy(player.field)
        ;['melee', 'ranged'].forEach(lane => {
          player.field[lane] = player.field[lane].map(c => c.id === card.id ? c : ({ // the others: the card itself already came with its numbers
            ...c,
            attack: c.attack + effect.value,
            defense: c.defense + effect.value
          }))
        })
        newState[playerKey] = player
      }
    }
  })

  return newState
}

/* ------------------- DAMAGE, AS THE SERVER DOES IT ------------------- */
const otherKey = (key) => key === 'player1' ? 'player2' : 'player1'

const mapField = (field, fn) => ({ melee: (field.melee || []).map(fn), ranged: (field.ranged || []).map(fn) })

/** Changes one unit of `key` (nothing if it is not there). */
const mapUnit = (state, key, unitId, fn) =>
  ({ ...state, [key]: { ...state[key], field: mapField(state[key].field, c => c.id === unitId ? fn(c) : c) } })

/** Takes the unit off the field and puts it in its owner's graveyard; whoever swore to avenge the fallen grows (AVENGE). */
function bury(player, unitId) {
  const unit = unitsOf(player).find(c => c.id === unitId)
  const avenge = (c) => sizeOfEffect(c, 'AVENGE') && unit ? bless(c, sizeOfEffect(c, 'AVENGE')) : c
  return {
    ...player,
    field: { melee: player.field.melee.filter(c => c.id !== unitId).map(avenge), ranged: player.field.ranged.filter(c => c.id !== unitId).map(avenge) },
    graveyard: unit ? [...(player.graveyard || []), unit] : player.graveyard || [],
  }
}

/** Damage to the hero of `key`, through the armor; the match ends if it falls. */
function hitHero(state, key, amount) {
  const hero = applyDamageToHero(state[key], amount)
  const next = { ...state, [key]: hero }
  return hero.hp <= 0 && !state.gameOver ? { ...next, gameOver: true, winner: otherKey(key) } : next
}

/**
 * Damage to one unit of `key`, as MatchRules.damageUnit: if it dies it goes to the graveyard and its
 * last words hit the weakest unit on the other side (melee first on a tie), or that hero.
 */
function hurtUnit(state, key, unitId, amount) {
  const unit = unitsOf(state[key]).find(c => c.id === unitId)
  if (!unit || (isShielded(unit) && amount !== Infinity)) return state
  if (amount < unit.defense) return mapUnit(state, key, unitId, c => ({ ...c, defense: c.defense - amount }))
  let next = { ...state, [key]: bury(state[key], unitId) }
  for (const last of unit.effects || []) if (last?.type === 'DEATHRATTLE') next = lastWords(next, key, unit, last)
  return next
}

/** One of the last words of a unit of `key` that has just left the field: MatchRules.triggerDeathrattle. */
function lastWords(next, key, unit, last) {
  const enemy = otherKey(key)
  const damage = (last.value || 0) + effectPower(next[key])
  if (last.effect === 'DEATH_DAMAGE_ALL') return hurtAll(next, enemy, damage)
  if (last.effect === 'DEATH_SUMMON') return summon(next, key, tokenOf(unit.id), last.value)
  if (last.effect === 'DEATH_REBORN') {
    const owner = next[key], { lane } = unit.type
    if (owner.field[lane].length >= MAX_LANE_SIZE) return next
    const again = { ...unit, id: uid(baseId(unit) + '_'), defense: last.value, canAttack: false, immuneFirstTurn: false, turnPlayed: next.turnCount,
      effects: unit.effects.filter(e => e !== last && !PASSING.includes(e?.effect)) }
    return { ...next, [key]: { ...owner, graveyard: owner.graveyard.filter(c => c.id !== unit.id), field: { ...owner.field, [lane]: [...owner.field[lane], again] } } }
  }
  if (last.effect === 'DEATH_HEAL') return healAll(next, key, last.value)
  if (last.effect === 'DEATH_BUFF') return { ...next, [key]: { ...next[key], field: mapField(next[key].field, c => bless(c, last.value)) } }
  return strikeWeakest(next, enemy, damage)
}

/** Damage to every unit of `key`, or of one lane, as MatchRules.damageAll: those who die say no last words. */
function hurtAll(state, key, amount, lane = 'all') {
  let player = state[key]
  for (const { id } of lane === 'all' ? unitsOf(player) : player.field[lane]) {
    const unit = unitsOf(player).find(c => c.id === id) // as it is now: the fall of the one before may have made it grow
    if (!unit || isShielded(unit)) continue
    player = unit.defense <= amount ? bury(player, unit.id) : { ...player, field: mapField(player.field, c => c.id === unit.id ? { ...c, defense: c.defense - amount } : c) }
  }
  return { ...state, [key]: player }
}

const FROZEN = CARD_EFFECTS.FROZEN
/** The statuses that last until the owner's next turn. */
const PASSING = ['FROZEN', 'SHIELDED']
const freeze = (unit) => isFrozen(unit) ? { ...unit, canAttack: false } : { ...unit, canAttack: false, effects: [...(unit.effects || []), FROZEN] }
/** Every unit of `key` that attacks loses `value` of attack (a cleric, who heals, keeps all): MatchRules.weaken. */
const weakenAll = (state, key, value) => ({ ...state, [key]: { ...state[key], field: mapField(state[key].field, c => c.healValue ? c : { ...c, attack: Math.max(0, c.attack - value) }) } })
/** The unit keeps its numbers and loses all it does, the ice it wears apart: MatchRules.silence. */
const silence = (unit) => ({ ...unit, effects: (unit.effects || []).filter(e => e?.effect === 'FROZEN'), immuneFirstTurn: false })
/** One of attack (or healing), one of life, and nothing else to say: MatchRules.humble. */
const humble = (unit) => ({ ...silence(unit), ...(unit.healValue ? { healValue: 1 } : { attack: 1 }), defense: 1 })
const withEffect = (unit, key) => unit.effects?.some(e => e?.effect === CARD_EFFECTS[key].effect) ? unit : { ...unit, effects: [...(unit.effects || []), CARD_EFFECTS[key]] }

const ALL_CARDS = [...EVERY_CARD, TOKENS.P1, TOKENS.P2]
const catalogCard = (id) => ALL_CARDS.find(c => c.id === id)
/** A unit as the card it was in the hand: printed, and as the Dungeon's run forged it. */
const asDealt = (unit) => {
  const card = catalogCard(baseId(unit))
  return card && unit.forge ? forgedCard(card, { [card.id]: unit.forge }) : card
}

/** A card as its owner plays it: the units of the rivals of the Challenge, the Story and the Dungeon have more life (asRivals). */
const asOwned = (player, card) => asRivals(card, player.attackCut, player.unitLife)

/** Puts `count` copies of a card on the field of `key`, as long as its lane has room. */
function summon(state, key, card, count = 1) {
  let player = state[key]
  const { lane } = card.type
  for (let i = 0; i < count && player.field[lane].length < MAX_LANE_SIZE; i++) {
    const unit = asUnit({ ...asOwned(player, card), id: uid(card.id + '_') }, player, state.turnCount)
    player = { ...player, field: { ...player.field, [lane]: [...player.field[lane], unit] } }
  }
  return { ...state, [key]: player }
}

/* ------------------- SPELLS ------------------- */
/**
 * A spell of `key` resolves, its effects in order, all aimed at the same target. Mirrors
 * MatchRules.castSpell. Returns null if the target is not allowed.
 */
function castSpell(state, key, card, targetCardId, targetIsHero) {
  const enemy = otherKey(key)
  const aim = spellTarget(card)
  if (aim) {
    const options = spellTargets(state, key, aim, card)
    const allowed = targetIsHero ? options.some(o => o.hero) : options.some(o => o.cardId === targetCardId)
    if (!allowed) return null
  }
  const power = spellPower(state[key])
  let next = state
  for (const { effect, value: v = 0 } of card.effects) {
    if (next.gameOver) break
    switch (effect) {
      case 'SPELL_DAMAGE':
        next = targetIsHero ? hitHero(next, enemy, v + power) : hurtUnit(next, enemy, targetCardId, v + power)
        break
      case 'SPELL_STRIKE': next = hurtUnit(next, enemy, targetCardId, v + power); break
      case 'SPELL_DAMAGE_ALL':
      case 'SPELL_DAMAGE_RANGED':
      case 'SPELL_DAMAGE_MELEE':
      case 'SPELL_DAMAGE_EVERYONE': {
        const { enemy: theirs, own } = AREA_DAMAGE[effect]
        next = hurtAll(next, enemy, v + power, theirs)
        if (own) next = hurtAll(next, key, v + power, own)
        break
      }
      case 'SPELL_FACE': next = hitHero(next, enemy, v + power); break
      case 'SPELL_DRAIN':
        next = healHero(hitHero(next, enemy, v + power), key, v, true)
        break
      case 'SPELL_HEAL':
        next = targetIsHero ? healHero(next, key, v) : healUnit(next, key, targetCardId, v)
        break
      case 'SPELL_ARMOR': next = gainArmor(next, key, v); break
      case 'SPELL_DRAW': next = { ...next, [key]: drawCards(next[key], v) }; break
      case 'SPELL_SELF': {
        const hp = Math.max(0, next[key].hp - v)
        next = { ...next, [key]: { ...next[key], hp }, ...(hp <= 0 && { gameOver: true, winner: enemy }) }
        break
      }
      case 'SPELL_BUFF':
        next = mapUnit(next, key, targetCardId, c => bless(c, v))
        break
      case 'SPELL_RALLY':
        next = { ...next, [key]: { ...next[key], field: mapField(next[key].field, c => bless(c, v)) } }
        break
      case 'SPELL_GUARD': next = mapUnit(next, key, targetCardId, c => ({ ...withEffect(c, 'TAUNT'), defense: c.defense + v })); break
      case 'SPELL_LIFESTEAL': next = mapUnit(next, key, targetCardId, c => withEffect(c, 'LIFESTEAL')); break
      case 'SPELL_FREEZE':
        next = hurtUnit(next, enemy, targetCardId, v + power)
        next = mapUnit(next, enemy, targetCardId, freeze)
        break
      case 'SPELL_FREEZE_ALL':
        next = { ...next, [enemy]: { ...next[enemy], field: mapField(next[enemy].field, freeze) } }
        break
      case 'SPELL_DESTROY': next = hurtUnit(next, enemy, targetCardId, Infinity); break
      case 'SPELL_BOUNCE': next = sendBack(next, enemy, targetCardId); break
      case 'SPELL_SUMMON': next = summon(next, key, tokenOf(card.id), v); break
      case 'SPELL_HEAL_ALL':
        next = healAll(next, key, v)
        break
      case 'SPELL_READY':
        next = { ...next, [key]: { ...next[key], field: mapField(next[key].field, c => isFrozen(c) ? c : { ...c, canAttack: true, hasAttacked: false }) } }
        break
      case 'SPELL_SHIELD':
        next = { ...next, [key]: { ...next[key], field: mapField(next[key].field, c => withEffect(c, 'SHIELDED')) } }
        break
      case 'SPELL_SILENCE': next = mapUnit(next, enemy, targetCardId, silence); break
      case 'SPELL_COPY': {
        const unit = unitsOf(next[key]).find(c => c.id === targetCardId)
        const printed = unit && asDealt(unit)
        if (printed) next = summon(next, key, printed)
        break
      }
      case 'SPELL_DOUBLE':
        next = mapUnit(next, key, targetCardId, c => c.healValue
          ? { ...c, healValue: c.healValue * 2, defense: c.defense * 2 }
          : { ...c, attack: c.attack * 2, defense: c.defense * 2 })
        break
      case 'SPELL_RAISE': next = raiseFallen(next, key, v); break
      case 'SPELL_DESTROY_ALL':
        // Nobody says last words, immune or shielded: MatchRules.castSpell
        for (const side of [enemy, key]) for (const unit of unitsOf(next[side])) next = { ...next, [side]: bury(next[side], unit.id) }
        break
      case 'SPELL_WEAKEN_ALL': next = weakenAll(next, enemy, v); break
      case 'SPELL_STEAL': {
        const unit = unitsOf(next[enemy]).find(c => c.id === targetCardId)
        if (!unit || next[key].field[unit.type.lane].length >= MAX_LANE_SIZE) break
        const owner = next[enemy], taker = next[key]
        const taken = { ...unit, canAttack: false, hasAttacked: false, turnPlayed: next.turnCount }
        next = { ...next,
          [enemy]: { ...owner, field: { melee: owner.field.melee.filter(c => c.id !== unit.id), ranged: owner.field.ranged.filter(c => c.id !== unit.id) } },
          [key]: { ...taker, field: { ...taker.field, [unit.type.lane]: [...taker.field[unit.type.lane], taken] } } }
        break
      }
      // 1 January 2027
      case 'SPELL_REFILL': next = { ...next, [key]: drawCards(next[key], Math.max(0, v - next[key].hand.length)) }; break
      case 'SPELL_HUMBLE': next = mapUnit(next, enemy, targetCardId, humble); break
      case 'SPELL_CHAIN': {
        const unit = unitsOf(next[enemy]).find(c => c.id === targetCardId)
        if (!unit) break
        const near = beside(next[enemy], unit)
        next = hurtUnit(next, enemy, unit.id, v + power)
        for (const c of near) next = hurtUnit(next, enemy, c.id, Math.floor((v + power) / 2))
        break
      }
      case 'SPELL_SILENCE_ALL': next = { ...next, [enemy]: { ...next[enemy], field: mapField(next[enemy].field, silence) } }; break
      case 'SPELL_REBORN':
        next = { ...next, [key]: { ...next[key], field: mapField(next[key].field, c => withEffect(c, `DEATHRATTLE_REBORN_${v}`)) } }
        break
      // The mighty of both sides, whoever they are: they say their last words
      case 'SPELL_JUDGE':
        for (const side of [enemy, key]) for (const { id } of unitsOf(next[side])) {
          const unit = unitsOf(next[side]).find(c => c.id === id)
          if (unit && unit.attack >= v) next = hurtUnit(next, side, id, Infinity)
        }
        break
      case 'SPELL_SACRIFICE': {
        const unit = unitsOf(next[key]).find(c => c.id === targetCardId)
        if (!unit) break
        next = hurtAll(hurtUnit(next, key, unit.id, Infinity), enemy, (unit.healValue || unit.attack || 0) + power)
        break
      }
      case 'SPELL_RECKON': {
        const souls = Math.min(v, fallen(next[key]))
        if (souls) next = hurtAll(next, enemy, souls + power)
        break
      }
      default: break
    }
  }
  if (!next.gameOver && next[key].hp > 0 && next[enemy].hp > 0) next = encore(next, key)
  // What the talents give for each spell, once it has done its own work
  const { spellArmor = 0, spellHeal = 0, spellBurn = 0 } = next[key].talents || {}
  if (next[key].hp > 0 && spellArmor) next = gainArmor(next, key, spellArmor)
  if (next[key].hp > 0 && spellHeal) next = healHero(next, key, spellHeal, true)
  if (spellBurn && !next.gameOver && next[key].hp > 0 && next[enemy].hp > 0) next = hitHero(next, enemy, spellBurn)
  return next
}

/** The spell just cast, for the board to show and sound it (see useBoardFX and useMatchSounds). */
const spellSeen = (state, player, spell, targetCardId, targetIsHero) => ({
  n: (state.lastSpell?.n || 0) + 1, player, cardId: baseId(spell), mana: spell.mana,
  effects: spell.effects.map(e => e.effect), targetCardId: targetCardId ?? null, targetIsHero: !!targetIsHero,
})

/**
 * Where the rivals aim a spell, when they cast one: the most dangerous enemy that the damage kills,
 * else the most dangerous one; the hero when nobody else can be hit; their own strongest unit for a
 * blessing. null when there is nobody to aim at.
 */
export function autoSpellTarget(state, key, card) {
  const aim = spellTarget(card)
  const options = aim ? spellTargets(state, key, aim, card) : null
  if (!options?.length) return null
  const units = options.filter(o => o.cardId).map(o => unitsOf(state[o.cardId && aim.startsWith('ally') ? key : otherKey(key)]).find(c => c.id === o.cardId)).filter(Boolean)
  const hero = options.find(o => o.hero)
  const threat = (c) => (c.attack || c.healValue || 0) * 2 + c.defense
  if (aim.startsWith('ally')) {
    // Whoever is given up is the one that leaves least on the field for the blow it deals
    if (card.effects.some(e => e.effect === 'SPELL_SACRIFICE')) {
      return units.length ? { targetCardId: [...units].sort((a, b) => a.defense - (a.attack || a.healValue || 0) - (b.defense - (b.attack || b.healValue || 0)))[0].id } : null
    }
    if (aim === 'ally') return (state[key].hp < 20 || !units.length) ? { targetIsHero: true } : { targetCardId: [...units].sort((a, b) => a.defense - b.defense)[0].id }
    return units.length ? { targetCardId: [...units].sort((a, b) => threat(b) - threat(a))[0].id } : null
  }
  const damage = Math.max(0, ...card.effects.map(e => e.value || 0)) + spellPower(state[key])
  const killed = units.filter(c => c.defense <= damage || card.effects.some(e => e.effect === 'SPELL_DESTROY'))
  const pick = (killed.length ? killed : units).sort((a, b) => threat(b) - threat(a))[0]
  if (pick) return { targetCardId: pick.id }
  return hero ? { targetIsHero: true } : null
}

/* ------------------- HERO POWER ------------------- */
// A move only counts in the turn of whoever makes it: one left waiting (a target being
// chosen, an animation still flying) when the turn ends is dropped, never applied later.
const outOfTurn = (state, playerKey) => state.turn !== (playerKey === 'player2' ? 2 : 1)

const hasUsedPower = (player, power) => (player.usedHeroPowers || []).includes(power.id)

// Cada poder vale uma vez por rodada, não importa quanta mana sobre.
// Devolve o mesmo `state` quando o poder não pôde ser usado.
function spendHeroPower(state, playerKey, power, targetCardId, targetIsHero, secondTargetId) {
  if (hasUsedPower(state[playerKey], power)) return state
  let next = applyHeroPowerEffect(state, playerKey, power, targetCardId, targetIsHero, secondTargetId)
  if (next === state) return state
  // What comes with it (specials), already paid for
  for (const step of power.then || []) {
    if (next.gameOver) break
    next = applyHeroPowerEffect(next, playerKey, { ...step, cost: 0 })
  }
  const used = next[playerKey]
  let spent = {...next, [playerKey]: {...used, usedHeroPowers: [...(used.usedHeroPowers || []), power.id]}}
  // Only the first power of the turn burns the enemy hero
  const foe = playerKey === 'player1' ? 'player2' : 'player1'
  const burn = (used.usedHeroPowers || []).length ? 0 : used.talents?.powerBurn || 0
  if (burn && !spent.gameOver && used.hp > 0 && spent[foe].hp > 0) spent = hitHero(spent, foe, burn)
  return used.hp > 0 && used.talents?.powerHeal ? healHero(spent, playerKey, used.talents.powerHeal, true) : spent
}

function applyHeroPowerEffect(state, playerKey, power, targetCardId = null, targetIsHero = false, secondTargetId = null) {
  const opponentKey = playerKey === 'player1' ? 'player2' : 'player1'
  const player = {...state[playerKey]}
  const opponent = {...state[opponentKey]}

  if (player.mana < power.cost) return state

  player.mana -= power.cost

  switch (power.effect) {
    // Units hit by a power die as in the online matches: to the graveyard, saying their last words
    case 'damage': {
      const paid = {...state, [playerKey]: player}
      if (targetIsHero) return hitHero(paid, opponentKey, power.amount || 1)
      if (!targetCardId) return state
      const target = findCardInField(opponent.field, targetCardId)
      if (!target || isImmune(target, state)) return state
      return hurtUnit(paid, opponentKey, targetCardId, power.amount || 1)
    }

    // Poder do guerreiro: ele vai até lá, e quem luta corpo a corpo revida mesmo que morra
    case 'strike': {
      const target = findCardInField(opponent.field, targetCardId)
      if (!target || isImmune(target, state)) return state
      const answered = target.type.lane === 'melee' ? target.attack || 0 : 0
      const hit = hurtUnit({...state, [playerKey]: player}, opponentKey, targetCardId, power.amount)
      return hit.gameOver ? hit : hitHero(hit, playerKey, answered)
    }

    // Poder do arqueiro: duas unidades, ou uma e o herói (targetIsHero junto com targetCardId)
    case 'double_shot': {
      const units = [targetCardId, secondTargetId].filter(Boolean)
      if (!units.length && !targetIsHero) return state
      if (units.some(id => { const c = findCardInField(opponent.field, id); return !c || isImmune(c, state) })) return state
      let next = {...state, [playerKey]: player}
      for (const id of units) next = hurtUnit(next, opponentKey, id, power.amount)
      return targetIsHero ? hitHero(next, opponentKey, power.amount) : next
    }

    // Lança de Gelo, the mage's other ability: damage, and the unit loses its next turn
    case 'frost': {
      const target = findCardInField(opponent.field, targetCardId)
      if (!target || isImmune(target, state)) return state
      const hit = hurtUnit({...state, [playerKey]: player}, opponentKey, targetCardId, power.amount)
      return mapUnit(hit, opponentKey, targetCardId, freeze)
    }

    // Disparo Perfurante, the archer's other ability: what the unit cannot take goes on to the hero
    case 'pierce': {
      const target = findCardInField(opponent.field, targetCardId)
      if (!target || isImmune(target, state)) return state
      const through = isShielded(target) ? 0 : Math.max(0, power.amount - target.defense)
      const hit = hurtUnit({...state, [playerKey]: player}, opponentKey, targetCardId, power.amount)
      return through > 0 ? hitHero(hit, opponentKey, through) : hit
    }

    // Bênção de Batalha: +amount/+amount to one of the player's units (a cleric heals more instead)
    case 'empower': {
      if (!findCardInField(player.field, targetCardId)) return state
      const n = power.amount || 2
      return mapUnit({...state, [playerKey]: player}, playerKey, targetCardId, c => bless(c, n))
    }

    case 'heal_target': {
      const heal = power.amount || 4
      const paid = {...state, [playerKey]: player}
      if (targetIsHero) return healHero(paid, playerKey, heal) // Allow overheal
      return targetCardId ? healUnit(paid, playerKey, targetCardId, heal) : state // Heal defense as HP for units
    }

    case 'heal': {
      const heal = power.amount || 2
      return healHero({...state, [playerKey]: player}, playerKey, heal, true)
    }

    case 'armor': {
      const armor = power.amount || 2
      player.armor = (player.armor || 0) + armor
      if (strictRules(state)) player.armor = Math.min(MAX_ARMOR, player.armor)
      return {...state, [playerKey]: player}
    }

    case 'draw': {
      const count = power.amount || 1
      const drawn = player.deck.slice(0, count).map(c => ({...c, id: uid(c.id + '_')}))
      player.hand = [...player.hand, ...drawn]
      player.deck = player.deck.slice(count)
      return {...state, [playerKey]: player}
    }

    case 'mana_boost': {
      const boost = power.amount || 2
      player.mana = player.mana + boost
      return {...state, [playerKey]: player}
    }

    // Armazenamento: the mana spent now comes back as more mana every turn
    case 'max_mana': {
      player.maxMana = Math.min(MAX_MANA, (player.maxMana || 0) + (power.amount || 2))
      return {...state, [playerKey]: player}
    }

    case 'charge_melee': {
      player.field = safeLaneCopy(player.field)
      ;['melee'].forEach(lane => {
        player.field[lane] = player.field[lane].map(c => ({
          ...c,
          canAttack: true
        }))
      })
      return {...state, [playerKey]: player}
    }

    case 'buff_all': {
      const amount = power.amount || 2
      player.field = safeLaneCopy(player.field)
      ;['melee', 'ranged'].forEach(lane => {
        player.field[lane] = player.field[lane].map(c => ({
          ...c,
          attack: c.attack + amount,
          defense: c.defense + amount
        }))
      })
      return {...state, [playerKey]: player}
    }

    case 'damage_all_enemies': {
      return hurtAll({...state, [playerKey]: player}, opponentKey, power.amount || 2)
    }

    case 'draw_from_graveyard': {
      const count = power.amount || 1
      const graveyard = player.graveyard || []
      if (graveyard.length === 0) return {...state, [playerKey]: player}
      // Deterministic: oldest card first (FIFO — first element), back to the hand as it was dealt
      const drawn = graveyard.slice(0, count).map(c => {
        const card = asDealt(c)
        return {...(card ? asOwned(player, card) : c), id: uid(baseId(c) + '_rev_')}
      })
      player.hand = [...player.hand, ...drawn]
      player.graveyard = graveyard.slice(count)
      return {...state, [playerKey]: player}
    }

    // Ressurreição: the last unit to have died stands up again. Without one, or without room, nothing is spent
    case 'revive_last': {
      if (!canRevive(player)) return state
      return revive({...state, [playerKey]: player}, playerKey, lastFallen(player))
    }

    // Poderes que só os rivais do Desafio e da História têm
    case 'drain': {
      return healHero(hitHero({...state, [playerKey]: player}, opponentKey, power.amount), playerKey, power.amount, true)
    }

    case 'destroy': {
      const victim = targetCardId && unitsOf(opponent).find(c => c.id === targetCardId)
      if (!victim) return state
      if (isImmune(victim, state)) return {...state, [playerKey]: player}
      // Destroyed: it still says its last words (as SPELL_DESTROY)
      return hurtUnit({...state, [playerKey]: player}, opponentKey, targetCardId, Infinity)
    }

    // The rivals' summons, Chamado às Armas and the specials that bring soldiers (of the caster's side)
    case 'summon': {
      const card = power.unit ? catalogCard(power.unit) : playerKey === 'player2' && !state.isMultiplayer ? TOKENS.P2 : TOKENS.P1
      // What comes with other effects is not refused for a full lane: the rest still happens
      if (!card || (player.field[card.type.lane].length >= MAX_LANE_SIZE && !power.then)) return state
      return summon({...state, [playerKey]: player}, playerKey, card, power.count || power.amount || 1)
    }

    // Damage to one enemy unit, without its answer
    case 'smite': {
      const target = findCardInField(opponent.field, targetCardId)
      if (!target || isImmune(target, state)) return state
      return hurtUnit({...state, [playerKey]: player}, opponentKey, targetCardId, power.amount)
    }

    case 'face': return hitHero({...state, [playerKey]: player}, opponentKey, power.amount)

    // 1 January 2027: the priestess's and the enchantress's
    case 'heal_all': return healAll({...state, [playerKey]: player}, playerKey, power.amount)

    case 'shield_all':
      return {...state, [playerKey]: {...player, field: mapField(player.field, c => withEffect(c, 'SHIELDED'))}}

    case 'weaken_all': return weakenAll({...state, [playerKey]: player}, opponentKey, power.amount)

    case 'raise': return raiseFallen({...state, [playerKey]: player}, playerKey, power.amount)

    // What the enemy unit loses of attack goes to the player's unit with least attack: MatchRules.charm
    case 'charm': {
      const target = findCardInField(opponent.field, targetCardId)
      if (!target || isImmune(target, state)) return state
      const taken = Math.min(power.amount, target.attack || 0)
      const charmed = mapUnit({...state, [playerKey]: player}, opponentKey, target.id, c => ({...c, attack: c.attack - taken}))
      const fighters = unitsOf(player).filter(c => !c.healValue)
      if (!fighters.length) return charmed
      const weakest = fighters.reduce((min, c) => c.attack < min.attack ? c : min, fighters[0])
      return mapUnit(charmed, playerKey, weakest.id, c => ({...c, attack: c.attack + taken}))
    }

    case 'silence':
    case 'bounce': {
      const target = findCardInField(opponent.field, targetCardId)
      if (!target || isImmune(target, state)) return state
      const paid = {...state, [playerKey]: player}
      return power.effect === 'bounce' ? sendBack(paid, opponentKey, target.id) : mapUnit(paid, opponentKey, target.id, silence)
    }

    case 'fortify':
      return {...state, [playerKey]: {...player, field: mapField(player.field, c => ({...c, defense: c.defense + power.amount}))}}

    // Every unit may act (again) this turn; a frozen one stays out
    case 'ready':
      return {...state, [playerKey]: {...player, field: mapField(player.field, c => isFrozen(c) ? c : {...c, canAttack: true, hasAttacked: false})}}

    case 'freeze_strongest': {
      const paid = {...state, [playerKey]: player}
      const target = strongest(opponent)
      return target ? mapUnit(paid, opponentKey, target.id, freeze) : paid
    }

    default:
      return state
  }
}

/* ------------------- ONLINE ------------------- */
// The units a move brings into being (summoned, reborn, raised) get their ids from the server.
// Shown from the prediction they would leave when its answer arrives, and come in a second time.
function withoutNewUnits(before, after, playedId) {
  const known = new Set([...unitsOf(before.player1), ...unitsOf(before.player2)].map(c => c.id))
  known.add(playedId)
  const keep = (player) => ({ ...player, field: {
    melee: player.field.melee.filter(c => known.has(c.id)),
    ranged: player.field.ranged.filter(c => known.has(c.id)),
  } })
  return { ...after, player1: keep(after.player1), player2: keep(after.player2) }
}

// O que uma jogada deve causar, com as regras deste arquivo, até a resposta do servidor chegar.
// Cartas compradas, unidades invocadas e o fim da partida só o servidor sabe.
function predictMove(state, move) {
  if (move.type === 'END_TURN') {
    return {...state, turn: 2, selectedCardId: null, targeting: initialState.targeting}
  }
  const { gameLog, targeting, gameOver, winner } = state
  const played = reducer({...state, gameLog: null}, move)
  const next = {...withoutNewUnits(state, played, move.payload?.cardId), gameLog, targeting, gameOver, winner}
  const told = describeMove(ownMove(move, state.currentPlayerKey), state, next)
  return told ? addGameLogEntry(next, told) : next
}

/** The life, armor and mana the talents add at the start of a match (stats: see talentStats). */
function withTalents(player, strict) {
  const t = player.talents
  if (!t) return player
  const armor = (player.armor || 0) + t.armor
  const mana = Math.min(MAX_MANA, player.maxMana + (t.startMana || 0))
  return {...player, hp: player.hp + t.heroHp, armor: strict ? Math.min(MAX_ARMOR, armor) : armor, mana, maxMana: mana}
}

/* ------------------- REDUCER ------------------- */
export function reducer(state=initialState, action){
  switch(action.type){

    case 'GO_TO_START_MENU': {
      return { ...state, gamePhase: 'START_MENU', tutorialMode: false, tutorialGuide: false, tutorialSetup: null, challenge: null };
    }

    case 'GO_TO_FRIENDS': {
      return { ...state, gamePhase: 'FRIENDS' };
    }

    case 'GO_TO_LOGIN': {
      return { ...state, gamePhase: 'LOGIN_PAGE', tutorialMode: false, tutorialGuide: false, tutorialSetup: null };
    }

    case 'GO_TO_PASSIVE_SKILLS': {
      return { ...state, ...NO_SELECTION, gamePhase: 'PASSIVE_SKILLS' };
    }

    case 'GO_TO_STORY': {
      return { ...initialState, gamePhase: 'STORY' };
    }

    case 'GO_TO_ROGUE': {
      return { ...initialState, gamePhase: 'ROGUE' };
    }

    // The Dungeon: a new run goes through the whole setup; a run going on starts its next floor at once
    case 'START_ROGUE': {
      const run = action.payload?.run
      if (!run) {
        return { ...state, ...NO_SELECTION, challenge: { level: 1, rogue: true, run: null }, storyScene: null, gamePhase: 'PASSIVE_SKILLS' }
      }
      const next = {
        ...state,
        challenge: { level: run.floor, rogue: true, run },
        storyScene: null,
        selectedHero: run.hero,
        heroChosen: true,
        selectedPassiveSkills: run.passives,
        selectedDeckCards: run.deck,
        selectedHeroPowers: run.powers,
      }
      return reducer(next, { type: 'START_GAME' })
    }

    case 'GO_TO_RANKING': {
      return { ...initialState, gamePhase: 'RANKING' };
    }

    case 'GO_TO_ADMIN_ORDERS': {
      return { ...initialState, gamePhase: 'ADMIN_ORDERS' };
    }

    case 'GO_TO_SHOP': {
      return { ...initialState, gamePhase: 'SHOP' };
    }

    case 'GO_TO_SEASON': {
      return { ...initialState, gamePhase: 'SEASON' };
    }

    case 'GO_TO_ACCOUNT': {
      return { ...initialState, gamePhase: 'ACCOUNT' };
    }

    case 'GO_TO_RANKED': {
      return { ...initialState, gamePhase: 'RANKED' };
    }

    // Entre as partidas do Desafio ou da História, o jogador continua com a mesma configuração
    case 'GO_TO_CHALLENGE': {
      if (state.challenge?.rogue) return { ...initialState, gamePhase: 'ROGUE' };
      const { selectedHero, selectedTalents, selectedPassiveSkills, selectedDeckCards, selectedHeroPowers } = state.challenge ? state : NO_SELECTION
      const next = { ...initialState, selectedHero, selectedTalents, selectedPassiveSkills, selectedDeckCards, selectedHeroPowers }
      if (!state.challenge?.story) return { ...next, gamePhase: 'CHALLENGE' };

      const part = !state.gameOver ? 'rival' : state.winner === 'player1' ? 'after' : 'lost'
      return { ...next, gamePhase: 'STORY', storyScene: { level: state.challenge.level, part } };
    }

    case 'START_CHALLENGE': {
      const { level, story = false, newLoadout } = action.payload
      const next = { ...state, challenge: { level, story }, storyScene: null }
      return newLoadout || state.selectedHeroPowers.length < CHOSEN_POWERS
        ? { ...next, ...NO_SELECTION, gamePhase: 'PASSIVE_SKILLS' }
        : reducer(next, { type: 'START_GAME' });
    }

    case 'GO_TO_PRESETS': {
      // A deck made because the ranked queue asked for one: back to the queue
      if (state.presetEdit?.ranked) return { ...initialState, gamePhase: 'RANKED' };
      return { ...state, gamePhase: 'PRESETS', presetEdit: null };
    }

    case 'CREATE_NEW_LOADOUT': {
      return { ...state, isNewLoadout: true };
    }

    // Joga com as escolhas de um deck salvo
    case 'APPLY_PRESET': {
      const { hero, passiveSkills, deckCards, heroPowers } = action.payload
      return {
        ...state,
        selectedHero: hero,
        selectedTalents: deckBuild(action.payload),
        selectedPassiveSkills: passiveSkills,
        selectedDeckCards: deckCards,
        selectedHeroPowers: heroPowers
      };
    }

    case 'EDIT_PRESET': {
      // Só o espaço é obrigatório: sem o resto, começa um deck salvo novo
      const { slot, name = '', ranked = false, hero = null, passiveSkills = [], deckCards = [], heroPowers = [], looks = null, at = null } = action.payload
      return {
        ...state,
        // at 'look' and 'talents': straight to that screen, for who only came to change it
        // (a deck still short of powers asks for them first)
        gamePhase: at !== 'look' ? 'PASSIVE_SKILLS' : heroPowers.length === CHOSEN_POWERS ? 'DECK_LOOK' : 'HERO_POWER_OPTIONS',
        // looks: the deck's look, chosen on the last screen (LookSetup); null: none kept yet
        presetEdit: { slot, name, ranked, looks, at },
        selectedHero: hero,
        heroChosen: at === 'look' || at === 'talents',
        selectedTalents: deckBuild(action.payload),
        talentsChosen: at === 'look',
        selectedPassiveSkills: passiveSkills,
        selectedDeckCards: deckCards,
        selectedHeroPowers: heroPowers
      };
    }

    case 'SET_PRESET_NAME': {
      return { ...state, presetEdit: { ...state.presetEdit, name: action.payload } };
    }

    case 'SET_PRESET_LOOKS': {
      return { ...state, presetEdit: { ...state.presetEdit, looks: action.payload } };
    }

    case 'START_MULTIPLAYER_SETUP': {
      return { ...state, gamePhase: 'PASSIVE_SKILLS', isMultiplayer: true };
    }

    case 'GO_TO_DECK_SETUP_DIRECT': {
      return {...state, gamePhase: 'SETUP', selectedPassiveSkills: []};
    }

    case 'SET_SELECTED_HERO': {
      // Another hero has another tree; while a deck is edited it starts with no point spent
      if (action.payload === state.selectedHero) return state
      return { ...state, selectedHero: action.payload, selectedTalents: state.presetEdit ? {} : null }
    }

    case 'SET_SELECTED_TALENTS': {
      return { ...state, selectedTalents: action.payload }
    }

    case 'CONFIRM_TALENTS': {
      return { ...state, talentsChosen: true }
    }

    // While a saved deck is edited, the powers are followed by its look
    case 'CONFIRM_POWERS': {
      return state.presetEdit && state.selectedHeroPowers.length === CHOSEN_POWERS ? { ...state, gamePhase: 'DECK_LOOK' } : state
    }

    case 'CONFIRM_HERO': {
      return state.selectedHero ? { ...state, heroChosen: true } : state
    }

    case 'SET_SELECTED_PASSIVE_SKILLS': {
      if (state.isMultiplayer) {
        return {...state, selectedPassiveSkills: action.payload}
      }
      return {...state, selectedPassiveSkills: action.payload}
    }

    case 'GO_TO_DECK_SETUP': {
      console.log('GO_TO_DECK_SETUP action, selectedPassiveSkills:', state.selectedPassiveSkills, 'length:', state.selectedPassiveSkills?.length)
      if (state.selectedPassiveSkills.length !== 3) {
        console.log('Not enough passive skills selected, returning current state')
        return state
      }
      console.log('Transitioning to SETUP phase')
      return {...state, gamePhase: 'SETUP'}
    }

    case 'SET_SELECTED_DECK_CARDS': {
      return {...state, selectedDeckCards: action.payload}
    }

    case 'SET_SELECTED_HERO_POWERS': {
      return {...state, selectedHeroPowers: action.payload}
    }



    case 'UPDATE_GAME_STATE': {
      const game = action.payload
      // Each state arrives by more than one route (answer, WebSocket, polling) and may come late
      if (game.id !== state.gameId || game.revision < state.revision) return state
      // The same revision again only matters to take back a move the server refused
      if (game.revision === state.revision && !state.predicted) return state

      const view = multiplayerView(game, state.currentPlayerKey)
      const next = { ...state, ...view, predicted: false }
      if (state.gamePhase === 'TURN_CHOICE' && view.gamePhase === 'PLAYING' && !view.gameOver) {
        next.turnDecision = turnDecision(game, state.currentPlayerKey)
      }
      if (view.turn !== 1) {
        next.selectedCardId = null
        next.targeting = initialState.targeting
      }
      const { lastAction } = game
      // The player's own moves were written down when they were predicted
      const told = lastAction?.player === state.currentPlayerKey && lastAction.type !== 'END_TURN'
      // A spell of the opponent leaves nothing on the board to see it by: only their move tells of it
      if (game.revision > state.revision && lastAction?.type === 'PLAY_CARD' && lastAction.player !== state.currentPlayerKey) {
        const spell = catalogCard(String(lastAction.cardId).slice(0, 6))
        if (isSpell(spell)) next.lastSpell = spellSeen(state, 'player2', spell, lastAction.targetId, lastAction.targetIsHero)
      }
      const move = told ? null : describeMove(lastAction, state, view)
      return move ? addGameLogEntry(next, move) : next
    }

    case 'GO_TO_HERO_POWER_OPTIONS': {
      if (state.selectedDeckCards.length < 15) return state

      // For multiplayer, go to hero power selection phase
      if (state.isMultiplayer) {
        const p2Deck = makeOrderedDeck(CARD_OPTIONS.P2, state.selectedDeckCards)

        return {
          ...state,
          gamePhase: 'HERO_POWER_OPTIONS',
          player2: {
            ...state.player2,
            deck: p2Deck
          }
        }
      }

      // USA A ORDEM ESCOLHIDA - NÃO embaralha
      const p1Deck = makeOrderedDeck(CARD_OPTIONS.P1, state.selectedDeckCards)

      return {
        ...state,
        gamePhase: 'HERO_POWER_OPTIONS',
        player1: {
          ...state.player1,
          deck: p1Deck
        }
      }
    }

    case 'GO_TO_HERO_POWER_OPTIONS_P2': {
      if (state.selectedDeckCards.length < 15) return state

      // For player2 setup in multiplayer
      const p2Deck = makeOrderedDeck(CARD_OPTIONS.P2, state.selectedDeckCards)

      return {
        ...state,
        gamePhase: 'HERO_POWER_OPTIONS',
        player2: {
          ...state.player2,
          deck: p2Deck
        }
      }
    }


    case 'PREDICT_MOVE': {
      if (!state.isMultiplayer || state.gameOver) return state
      return {...predictMove(state, action.payload), predicted: true}
    }

    case 'START_GAME': {
      if (state.selectedHeroPowers.length < CHOSEN_POWERS) return state

      const hero = heroOf(state.selectedHero) || HEROES[0]
      const rivalHero = state.challenge ? null : selectAIHero(hero)
      // The talents: the deck's own build, or the hero's ready one in a setup made on the spot (in the
      // Dungeon, the run's, with the points of its floor); the rival of the solo duel has the usual one
      const rogue = state.challenge?.rogue ? state.challenge : null
      const points = rogue?.run ? talentPoints(hero.id, rogue.level) : TALENT_POINTS
      const build = rogue?.run ? rogue.run.build : state.selectedTalents || defaultBuild(hero.id)
      const talents = withBoons(talentStats(hero.id, build, points), rogue?.run?.boons)
      // The rival of the tutorial's duel: cheap units, a power it can never pay for, and no tree
      const rivalBuild = rivalHero && !state.tutorialGuide ? defaultBuild(rivalHero.id) : {}
      const rival = state.challenge ? rivalIn(state.challenge) : state.tutorialGuide ? TUTORIAL_RIVAL : {
        passives: selectAIPassives().map(id => ({id})),
        deck: selectAIDeck(state.selectedDeckCards.length),
        powers: [signaturePower(rivalHero.id, rivalBuild), ...selectAIPowers().map(id => HERO_POWER_OPTIONS.P2.find(p => p.id === id))]
          .map(power => boostPower(power, talentStats(rivalHero.id, rivalBuild)))
      }
      // The rivals of the Challenge, the Story and the Dungeon have talents of their own, in the same
      // numbers as the player's; the rival of the solo duel is a hero with a hero's tree
      const rivalTalents = state.challenge ? { ...talentStats(null, {}), ...rival.talents } : talentStats(rivalHero.id, rivalBuild)
      const rivalPassives = rival.passives.map(p => p.id)

      const p1 = withTalents(applyPassiveEffects({
        ...initialState.player1,
        hero: hero.id,
        talents,
        build,
        heroPowers: [signaturePower(hero.id, build, points), ...state.selectedHeroPowers.map(id => HERO_POWER_OPTIONS.P1.find(p => p.id === id))]
          .filter(Boolean).map(power => boostPower(power, talents)),
        deck: makeOrderedDeck(CARD_OPTIONS.P1, state.selectedDeckCards),
        passiveSkills: state.selectedPassiveSkills
      }, state.selectedPassiveSkills), strictRules(state))

      const p2 = withTalents(applyPassiveEffects({
        ...initialState.player2,
        hero: rivalHero?.id,
        talents: rivalTalents,
        // IA do modo solo começa com os mesmos recursos do jogador
        mana: STARTING_MANA,
        maxMana: STARTING_MANA,
        heroPowers: rival.powers.map(p => state.challenge ? boostPower(p, rivalTalents) : {...p}),
        deck: makeOrderedDeck(CARD_OPTIONS.P2, rival.deck).map(card => asRivals(card, rival.attackCut, rival.unitLife)),
        // Só os rivais do Desafio, da História e do Calabouço têm: vale também para as unidades que entram sem vir do deck (asOwned)
        attackCut: rival.attackCut || 0,
        unitLife: rival.unitLife || 0,
        passiveSkills: rivalPassives
      }, rivalPassives), strictRules(state))

      // No Calabouço, a vida perdida nos andares anteriores continua perdida; o vigor soma ao máximo
      let challenge = state.challenge
      let me = p1
      if (rogue) {
        const run = rogue.run || newRun({
          hero: hero.id, powers: state.selectedHeroPowers, passives: state.selectedPassiveSkills,
          deck: state.selectedDeckCards, build,
        })
        const fullHp = p1.hp + run.bonusHp
        me = { ...p1, hp: Math.max(1, fullHp - run.wounds), deck: p1.deck.map(card => forgedCard(card, run.forged)) }
        challenge = { ...rogue, run, fullHp }
      }

      return {
        ...state,
        challenge,
        player1: me,
        // No Desafio, o rival tem a própria vida e começa com mais mana
        player2: state.challenge ? {...p2, hp: rival.hp, mana: rival.mana, maxMana: rival.mana}
          : state.tutorialGuide ? {...p2, hp: TUTORIAL_RIVAL.hp} : {...p2, hp: p2.hp + SOLO_EDGE},
        // The setup lessons are over: the duel's start now
        tutorialSetup: state.tutorialGuide ? null : state.tutorialSetup,
        gamePhase: 'TURN_CHOICE',
        turnCount: 1,
        luckStreak: 0,
        isAITurnProcessing: false
      }
    }

    // payload: ver decideTurn. As mãos iniciais saem só agora porque quem joga em segundo recebe
    // uma carta a mais, como nas partidas online.
    case 'CHOOSE_TURN': {
      if (state.gamePhase !== 'TURN_CHOICE') return state // segundo clique, com a tela já saindo
      const { playsFirst } = action.payload
      const openingHand = (player, first) =>
        drawCards(player, INITIAL_HAND + (hasPassive(player, 'card_draw') ? PASSIVE.cards : 0) + (player.talents?.openingCards || 0) + (first ? 0 : 1))

      return {
        ...state,
        player1: openingHand(state.player1, playsFirst),
        player2: openingHand(state.player2, !playsFirst),
        turn: playsFirst ? 1 : 2,
        gamePhase: 'PLAYING',
        turnDecision: action.payload
      }
    }

    // O resultado já foi mostrado: a partida começa
    case 'START_FIRST_TURN': {
      return { ...state, turnDecision: null }
    }

    case 'SURRENDER': {
      return {
        ...state,
        gameOver: true,
        winner: 'player2',
        selectedCardId: null,
        targeting: initialState.targeting,
        animation: initialState.animation
      }
    }

    case 'START_MULTIPLAYER_GAME': {
      if (state.selectedHeroPowers.length < CHOSEN_POWERS) return state

      // For multiplayer, assume player1 has the same setup as player2 would have
      // In a full implementation, player1 would set up remotely
      // For now, use AI selections for player1 and player2 setup for player2

      const p1Passives = selectAIPassives() // Placeholder for player1 setup
      const p1DeckCards = selectAIDeck(state.selectedDeckCards.length)
      const p1Powers = selectAIPowers()

      const p2Powers = state.selectedHeroPowers.map(powerId => {
        const power = HERO_POWER_OPTIONS.P2.find(p => p.id === powerId)
        return {...power}
      })

      // Ordered decks
      const p1Deck = makeOrderedDeck(CARD_OPTIONS.P1, p1DeckCards)
      const p2Deck = makeOrderedDeck(CARD_OPTIONS.P2, state.selectedDeckCards)

      let p1 = {
        ...state.player1,
        heroPowers: p1Powers.map(powerId => {
          const power = HERO_POWER_OPTIONS.P1.find(p => p.id === powerId)
          return {...power}
        }),
        deck: p1Deck,
        passiveSkills: p1Passives,
        hand: [],
      }

      let p2 = {
        ...state.player2,
        heroPowers: p2Powers,
        deck: p2Deck,
        passiveSkills: state.selectedPassiveSkills,
        hand: [],
      }

      // Apply passive effects
      p1 = applyPassiveEffects(p1, p1Passives)
      p2 = applyPassiveEffects(p2, state.selectedPassiveSkills)

      const draw = (p, n) => {
        const drawn = p.deck.slice(0, n).map(c => ({...c, id: uid(c.id + '_')}))
        p.hand = [...p.hand, ...drawn]
        p.deck = p.deck.slice(n)
      }

      draw(p1, 4)
      draw(p2, 4)

      return {
        ...state,
        player1: p1,
        player2: p2,
        gamePhase: 'PLAYING',
        turnCount: 1,
        isMultiplayer: true,
        selectedPassiveSkillsP2: state.selectedPassiveSkills,
        selectedDeckCardsP2: state.selectedDeckCards,
        selectedHeroPowersP2: state.selectedHeroPowers
      }
    }

    case 'LOAD_MULTIPLAYER_GAME': {
      const { gameData, playerKey } = action.payload

      return {
        ...state,
        ...multiplayerView(gameData, playerKey),
        ...NO_SELECTION,
        currentPlayerKey: playerKey,
        // Nothing from a previous match
        challenge: null,
        predicted: false,
        turnDecision: null,
        selectedCardId: null,
        targeting: initialState.targeting,
        animation: initialState.animation,
        gameLog: []
      }
    }

    case 'PLAY_CARD': {
      const {cardId, playerKey} = action.payload
      const player = {...state[playerKey]}
      const index = player.hand.findIndex(c => c.id === cardId)
      // A spell already gone from the hand: whatever still aims it stops (it never casts twice)
      const aimed = state.targeting.power?.spellCardId === cardId
      if (index === -1) return aimed ? {...state, targeting: initialState.targeting} : state

      const cost = cardCost(player, player.hand[index])
      if (player.mana < cost) return state

      // A spell resolves and is gone: it never reaches the field nor the graveyard
      if (isSpell(player.hand[index])) {
        const spell = player.hand[index]
        let { targetCardId = null, targetIsHero = false } = action.payload
        if (spellTarget(spell) && !targetCardId && !targetIsHero) {
          if (playerKey !== 'player2') return state // the player always says where
          const aim = autoSpellTarget(state, playerKey, spell)
          if (!aim) return state
          ;({ targetCardId = null, targetIsHero = false } = aim)
        }
        const paid = {...state, [playerKey]: {...player, mana: player.mana - cost, hand: player.hand.filter(c => c.id !== cardId)}}
        const cast = castSpell(paid, playerKey, spell, targetCardId, targetIsHero)
        if (!cast) return state
        return addGameLogEntry({
          ...cast,
          targeting: aimed ? initialState.targeting : cast.targeting,
          // What the board shows and plays for it (see useBoardFX and useMatchSounds)
          lastSpell: spellSeen(state, playerKey, spell, targetCardId, targetIsHero)
        }, { type: 'card_played', player: playerKey, card: spell, turn: state.turnCount })
      }

      const card = asUnit({...player.hand[index], mana: cost}, player, state.turnCount)
      player.mana -= cost
      player.hand = player.hand.filter(c => c.id !== cardId)

      const { lane } = card.type
      const field = safeLaneCopy(player.field)
      field[lane] = [...field[lane], card]

      let newState = {...state, [playerKey]: {...player, field}}

      // Aplica efeitos battlecry
      newState = applyCardEffects(newState, card, playerKey)

      // Add log entry
      newState = addGameLogEntry(newState, {
        type: 'card_played',
        player: playerKey,
        card: card,
        turn: state.turnCount
      })

      return newState
    }

    case 'HERO_POWER_CLICK': {
      const {player: playerKey, powerId} = action.payload
      const player = state[playerKey]
      const heroPowers = Array.isArray(player.heroPowers) ? player.heroPowers : []
      const power = powerId ? heroPowers.find(p => p.id === powerId) : heroPowers[0]

      if (outOfTurn(state, playerKey)) return state
      if (!power || hasUsedPower(player, power)) return state
      
      const cost = heroPowerCost(player, power)
      if (player.mana < cost) return state
      
      const modifiedPower = {...power, cost}
      
      if (!power.requiresTarget) {
        return spendHeroPower(state, playerKey, modifiedPower)
      }
      
      return {
        ...state, 
        targeting: {
          active: true, 
          playerUsing: playerKey, 
          power: modifiedPower
        }
      }
    }

    case 'APPLY_HERO_POWER_WITH_TARGET': {
      const {playerKey, power, targetCardId, targetIsHero, secondTargetId} = action.payload
      if (outOfTurn(state, playerKey)) return {...state, targeting: initialState.targeting}
      const newState = spendHeroPower(state, playerKey, power, targetCardId, targetIsHero, secondTargetId)
      const { targeting } = initialState
      if (newState === state) return {...state, targeting}

      // Add log entry for hero power
      let finalState = addGameLogEntry({...newState, targeting}, {
        type: 'hero_power',
        player: playerKey,
        effect: power.name,
        turn: state.turnCount
      })

      // Tutorial message for first hero power use is handled automatically by DynamicTutorialMessages component

      return finalState
    }

    // A spell from the hand waits for its target; payload: how the board aims it (see Board.castSpell)
    case 'AIM_SPELL': {
      if (outOfTurn(state, 'player1')) return state
      // Only a spell still in the hand, paid for, and nothing else on its way to the board
      const spell = state.player1.hand.find(c => c.id === action.payload?.spellCardId)
      if (!spell || state.player1.mana < cardCost(state.player1, spell) || state.animation.active) return state
      return {...state, selectedCardId: null, targeting: {...initialState.targeting, active: true, playerUsing: 'player1', power: action.payload}}
    }

    // payload: o primeiro alvo de um poder com dois, ou null para escolher de novo
    case 'PICK_FIRST_TARGET': {
      return {...state, targeting: {...state.targeting, firstTarget: action.payload}}
    }

    case 'INITIATE_HEAL_TARGETING': {
      const { healerId, healAmount, fromHand = false } = action.payload
      if (outOfTurn(state, 'player1')) return state
      // Start charging animation for healer (similar to attack)
      const healerEl = document.querySelector(`[data-card-id="${healerId}"]`)
      if (healerEl) {
        const originalTransform = healerEl.style.transform
        healerEl.style.transform = originalTransform + ' translateY(-20px) scale(1.1)'
        setTimeout(() => {
          healerEl.style.transform = originalTransform
        }, 400)
      }
      return {
        ...state,
        targeting: {
          active: false,
          playerUsing: 'player1',
          power: null,
          healingActive: true,
          healerId,
          healAmount,
          fromHand
        },
        selectedCardId: null // Deselect any attacker
      }
    }

    case 'APPLY_HEAL_WITH_TARGET': {
      const { healerId, healAmount, targetCardId, targetIsHero } = action.payload
      const { playerUsing } = state.targeting
      const healingKey = playerUsing || 'player1'
      if (outOfTurn(state, healingKey)) return {...state, targeting: initialState.targeting}
      const acted = { ...state, [healingKey]: { ...state[healingKey], field: markAttackerAsUsed(state[healingKey].field, healerId) } }
      const healed = targetIsHero ? healHero(acted, healingKey, healAmount)
        : targetCardId ? healUnit(acted, healingKey, targetCardId, healAmount) : acted

      return {
        ...healed,
        targeting: {active: false, playerUsing: null, power: null, healingActive: false, healerId: null, healAmount: 0}
      }
    }

    // Only from utils/perfScenario.js (?perf in the address): the measured scenario
    case 'PERF_SCENARIO': {
      return {...state, ...action.payload, targeting: initialState.targeting, animation: initialState.animation}
    }

    case 'CANCEL_TARGETING': {
      return {...state, targeting: initialState.targeting}
    }

    case 'DRAW_CARD': {
      const {playerKey, count=1} = action.payload
      const player = {...state[playerKey]}
      const drawn = player.deck.slice(0, count).map(c => ({...c, id: uid(c.id + '_')}))
      player.hand = [...player.hand, ...drawn]
      player.deck = player.deck.slice(count)
      return {...state, [playerKey]: player}
    }

    case 'SELECT_ATTACKER': {
      const {cardId} = action.payload
      return {...state, selectedCardId: cardId === state.selectedCardId ? null : cardId}
    }

    case 'INITIATE_ANIMATION': {
      // A spell on its way to its target no longer waits for one: a second click aims nothing
      const move = action.payload?.callbackAction
      const cast = move?.type === 'PLAY_CARD' ? move.payload?.cardId : move?.type === 'PREDICT_MOVE' && move.payload?.type === 'PLAY_CARD' ? move.payload.payload?.cardId : null
      const targeting = cast && state.targeting.power?.spellCardId === cast ? initialState.targeting : state.targeting
      return {...state, targeting, animation: {...action.payload, active: true}}
    }

    case 'END_ANIMATION': {
      return {...state, animation: {active: false, element: null, startRect: null, endRect: null, callbackAction: null}}
    }

    case 'APPLY_ATTACK_DAMAGE': {
      const {attackerId, targetId, targetIsHero, damage, playerKey} = action.payload
      if (outOfTurn(state, playerKey)) return state
      const opponentKey = playerKey === 'player1' ? 'player2' : 'player1'

      // Marca atacante como usado
      let attacker = {...state[playerKey]}
      attacker.field = markAttackerAsUsed(attacker.field, attackerId)

      // Pega dados do atacante
      const attackerCard = [...state[playerKey].field.melee, ...state[playerKey].field.ranged]
        .find(c => c.id === attackerId)

      let newState = {...state, [playerKey]: attacker}

      // Verifica se é um clérigo (tem healValue e é CLERIC)
      const isCleric = attackerCard?.type.name === 'Clérigo'

      if (targetIsHero) {
        if (isCleric) {
          // Clérigo cura herói aliado
          const healValue = (attackerCard.healValue || damage) + healPower(attacker)
          newState = healHero(newState, playerKey, attackerCard.healValue || damage) // SEM limite (overheal)

          // Add log entry for healing
          newState = addGameLogEntry(newState, {
            type: 'heal',
            player: playerKey,
            card: attackerCard,
            damage: healValue,
            target: { hero: playerKey }
          })
        } else {
          // Unidade normal ataca herói inimigo
          const opp = applyDamageToHero(state[opponentKey], damage)
          newState = {...newState, [opponentKey]: {...opp, field: safeLaneCopy(state[opponentKey].field)}}

          // Add log entry for attack
          newState = addGameLogEntry(newState, {
            type: 'attack',
            player: playerKey,
            card: attackerCard,
            damage: damage,
            target: { hero: opponentKey }
          })

          // Lifesteal
          if (attackerCard?.effects?.some(e => e.effect === 'LIFESTEAL')) {
            newState = healHero(newState, playerKey, damage, true)
          }

          if (opp.hp <= 0) {
            return {...newState, gameOver: true, winner: playerKey}
          }
        }
        return newState
      }

      // Ataque/heal a minion
      let opp = {...state[opponentKey]}

      if (isCleric) {
        // Clérigo cura unidade aliada
        const targetCard = [...state[playerKey].field.melee, ...state[playerKey].field.ranged]
          .find(c => c.id === targetId)

        if (targetCard) {
          const healValue = (attackerCard.healValue || damage) + healPower(attacker)
          newState = healUnit(newState, playerKey, targetId, attackerCard.healValue || damage) // SEM limite (overheal)

          // Add log entry for healing unit
          newState = addGameLogEntry(newState, {
            type: 'heal',
            player: playerKey,
            card: attackerCard,
            damage: healValue,
            target: targetCard
          })
        }
      } else {
        // Unidade normal ataca minion inimigo (como MatchRules.resolveCardCombat): hurtUnit enterra quem
        // morre e dispara o deathrattle, sempre no inimigo com menos vida, em cadeia
        const targetCard = [...state[opponentKey].field.melee, ...state[opponentKey].field.ranged]
          .find(c => c.id === targetId)

        newState = {...newState, [opponentKey]: {...opp, field: safeLaneCopy(opp.field)}}
        // Golpe amplo, atropelar, veneno e espinhos: MatchRules.resolveCardCombat
        const near = targetCard && hasEffect(attackerCard, 'CLEAVE') ? beside(opp, targetCard) : []
        const through = targetCard && hasEffect(attackerCard, 'TRAMPLE') && !isShielded(targetCard) ? Math.max(0, damage - targetCard.defense) : 0
        if (targetCard && !isImmune(targetCard, state)) {
          newState = hurtUnit(newState, opponentKey, targetId, wound(attackerCard, targetCard, damage))
          for (const c of near) newState = hurtUnit(newState, opponentKey, c.id, wound(attackerCard, c, damage))
          if (through > 0) newState = hitHero(newState, opponentKey, through)
        }

        // Add log entry for attack
        newState = addGameLogEntry(newState, {
          type: 'attack',
          player: playerKey,
          card: attackerCard,
          damage: damage,
          target: targetCard
        })

        // CONTRA-ATAQUE: Se MELEE atacou MELEE, o atacante recebe dano de volta (se o deathrattle do
        // alvo ainda não o matou)
        const thorns = targetCard ? sizeOfEffect(targetCard, 'THORNS') : 0
        const answered = attackerCard?.type?.lane === 'melee' && targetCard?.type?.lane === 'melee'
        if (answered || thorns) {
          const counterDamage = (answered ? wound(targetCard, attackerCard) : 0) + thorns
          if (findCardInField(newState[playerKey].field, attackerId)) newState = hurtUnit(newState, playerKey, attackerId, counterDamage)

          // Add log entry for counter attack
          newState = addGameLogEntry(newState, {
            type: 'attack',
            player: opponentKey,
            card: targetCard,
            damage: counterDamage,
            target: attackerCard
          })
        }

        // Lifesteal
        if (attackerCard?.effects?.some(e => e.effect === 'LIFESTEAL')) {
          newState = healHero(newState, playerKey, damage, true)
        }
      }

      // Tutorial advancement for attack sequence
      if (state.tutorialMode && playerKey === 'player1') {
        if (state.tutorialStep === 2) { // target_selection step - player clicked enemy unit
          // Advance to turn_flow step
          newState = {
            ...newState,
            tutorialStep: 3, // Advance to turn_flow
            tutorialHighlights: ['end-turn']
          }
        } else if (state.tutorialStep === 4) { // attacking step - player completed attack
          // Advance to reinforcement_attack step
          newState = {
            ...newState,
            tutorialStep: 5 // Advance to reinforcement_attack
          }
        }
      }

      return newState
    }

    case 'END_TURN': {
      const nextTurn = state.turn === 1 ? 2 : 1
      const nextKey = nextTurn === 1 ? 'player1' : 'player2'
      const newTurnCount = state.turnCount + 1
      const next = {...state[nextKey], field: safeLaneCopy(state[nextKey].field)}

      // Os rivais podem ganhar mais mana e comprar mais cartas por turno, passar dos 10 e ter passivas que rendem a cada turno
      const rival = state.challenge && nextTurn === 2 ? rivalIn(state.challenge) : null
      const { growth, maxMana, draw } = rival || { growth: 1, maxMana: 10, draw: 1 }
      const perTurn = (gain) => (rival?.passives || []).reduce((sum, p) => sum + (p.perTurn?.[gain] || 0), 0)
      next.armor = Math.min(Math.max(MAX_ARMOR, next.armor), next.armor + perTurn('armor') + (next.talents?.turnArmor || 0))
      next.maxMana = Math.min((next.maxMana || 0) + growth, maxMana)
      next.mana = next.maxMana
      next.usedHeroPowers = []

      // Atualiza turno atual das cartas. A unidade congelada perde este turno, e o gelo derrete.
      ;['melee', 'ranged'].forEach(lane => {
        next.field[lane] = next.field[lane].map(c => ({
          ...c,
          canAttack: !isFrozen(c),
          hasAttacked: false,
          immuneFirstTurn: false, // durou a vez do oponente
          currentTurn: newTurnCount,
          effects: (c.effects || []).filter(e => !PASSING.includes(e?.effect))
        }))
      })

      // Draw automático
      const drawn = next.deck.slice(0, draw + perTurn('cards')).map(c => ({...c, id: uid(c.id + '_')}))
      next.hand = [...next.hand, ...drawn]
      next.deck = next.deck.slice(drawn.length)

      // Add log entry for turn change. Whatever was waiting for a target is cancelled with the turn.
      let newState = {
        ...state, turn: nextTurn, turnCount: newTurnCount, [nextKey]: next,
        targeting: initialState.targeting, selectedCardId: null
      }
      newState = addGameLogEntry(newState, {
        type: 'turn_start',
        player: nextKey,
        turn: newTurnCount
      })

      return unitsRespond(newState, nextKey, TURN_ACTS)
    }

    case 'RESTART_GAME': {
      return { ...initialState }
    }

    // payload: o poder que está sendo sorteado na tela
    case 'SHOW_LUCK': {
      const luckStreak = state.luckStreak + 1
      return { ...state, luckStreak, luck: { power: action.payload, streak: luckStreak } }
    }

    case 'HIDE_LUCK': {
      return { ...state, luck: null }
    }

    // A resposta pode chegar quando o fim da partida já saiu da tela
    case 'CHALLENGE_RECORDED': {
      return state.gameOver && state.challenge ? { ...state, challengeResult: action.payload } : state
    }

    case 'SET_AI_PROCESSING': {
      return {...state, isAITurnProcessing: !!action.payload}
    }

    case 'START_TUTORIAL': {
      // Start mandatory step-by-step tutorial mode
      // Tutorial deck with proper mana curve: 15 cards for educational gameplay
      const tutorialDeck = [
        // Early Game (Mana 1-3): 7 cards - Focus on basics and positioning
        'p1_001', // Velho Broquel (1) - Taunt demonstration
        'p1_002', // Fundeiro da Vila (1) - AoE demonstration
        'p1_003', // Irmão Esmoler (1) - Healing demonstration
        'p1_004', // Escudeiro Afoito (2) - Charge demonstration
        'p1_005', // Besteira da Torre (2) - Lifesteal demonstration
        'p1_006', // Ferreira da Muralha (3) - Strong early game
        'p1_007', // Irmã Muralha (2) - Taunt positioning

        // Mid Game (Mana 4-6): 6 cards - Strategic depth
        'p1_010', // Cavaleiro Polido (4) - Immune first turn
        'p1_011', // Barbeiro Sangrador (4) - Mid game damage
        'p1_012', // Padre Unguento (4) - Mid game healing
        'p1_013', // Capitã do Clarim (5) - Buff allies
        'p1_014', // Mestre da Pólvora (5) - Deathrattle
        'p1_016', // Duque Desenfreado (6) - Mid game beater

        // Late Game (Mana 7+): 2 cards - Finishers (kept low for tutorial pacing)
        'p1_019', // Marechala de Ferro (7) - Late game tank
        'p1_020'  // Senhora das Tormentas (7) - Late game AoE
      ]
      const tutorialPowers = ['p1_fireblast']

      const p1Deck = makeOrderedDeck(CARD_OPTIONS.P1, tutorialDeck)

      // Unidade veterana já em campo: garante que o passo de ATAQUE do tutorial
      // seja sempre executável (cartas recém-jogadas não podem atacar no mesmo turno).
      const tutorialStarterBase = CARD_OPTIONS.P1.find(c => c.id === 'p1_006') || CARD_OPTIONS.P1[0]
      const tutorialStarterUnit = {
        ...tutorialStarterBase,
        id: uid('p1_tut_'),
        attack: 6,
        defense: 20,
        canAttack: true,
        immuneFirstTurn: false,
        turnPlayed: 0,
        currentTurn: 1,
      }

      let p1 = {
        ...state.player1,
        hero: null,
        heroPowers: tutorialPowers.map(powerId => {
          const power = HERO_POWER_OPTIONS.P1.find(p => p.id === powerId)
          return {...power}
        }),
        deck: p1Deck,
        passiveSkills: [],
        hand: [],
        field: { melee: [tutorialStarterUnit], ranged: [] },
        // Mana folgada p/ o jogador conseguir cumprir cada etapa (jogar carta + poder de herói)
        mana: 10,
        maxMana: 10
      }

      // Tutorial AI - create deck with mana curve (low cost cards only)
      const pool = CARD_OPTIONS.P2.filter(card => card.mana <= 3) // Only cards with mana cost 1-3
      const selectedCards = []
      const cardsByMana = {}

      // Group by mana cost
      pool.forEach(card => {
        if (!cardsByMana[card.mana]) {
          cardsByMana[card.mana] = []
        }
        cardsByMana[card.mana].push(card)
      })

      // Select 2 cards per mana cost for tutorial (smaller deck)
      Object.keys(cardsByMana).forEach(manaCost => {
        const cards = cardsByMana[manaCost]
        const selectedCount = Math.min(2, cards.length)
        for (let i = 0; i < selectedCount; i++) {
          selectedCards.push(cards[i].id)
        }
      })

      // Deterministic fill to reach 6 if needed
      for (const card of pool) {
        if (selectedCards.length >= 6) break
        if (!selectedCards.includes(card.id)) selectedCards.push(card.id)
      }

      const aiDeck = selectedCards.slice(0, 6) // Tutorial deck with mana curve
      const p2Deck = makeOrderedDeck(CARD_OPTIONS.P2, aiDeck)

      let p2 = {
        ...state.player2,
        heroPowers: [{name: 'Tutorial', effect: 'damage', cost: 10, amount: 1}], // High cost to prevent use
        deck: p2Deck,
        passiveSkills: [],
        hand: [],
        hp: 20, // Vida do adversário no tutorial
        mana: 1,
        maxMana: 1
      }

      // Apply passive effects (none for tutorial)
      p1 = applyPassiveEffects(p1, [])
      p2 = applyPassiveEffects(p2, [])

      const draw = (p, n) => {
        const drawn = p.deck.slice(0, n).map(c => ({...c, id: uid(c.id + '_')}))
        p.hand = [...p.hand, ...drawn]
        p.deck = p.deck.slice(n)
      }

      draw(p1, 1)
      draw(p2, 1)

      return {
        ...state,
        player1: p1,
        player2: p2,
        gamePhase: 'PLAYING',
        turn: 2, // AI starts first in tutorial
        turnCount: 1,
        tutorialMode: true,
        tutorialStep: 0,
        tutorialHighlights: ['hand', 'battlefield', 'hero', 'mana'],
        tutorialUILock: { enabledElements: ['hand', 'board', 'mana'], disabledElements: [] }
      }
    }

    // The tutorial of the menu: from the saved decks page, through a deck made and saved, to a duel with it
    case 'START_TUTORIAL_GUIDE': {
      return {
        ...initialState,
        gamePhase: 'PRESETS',
        tutorialMode: true,
        tutorialGuide: true,
        tutorialSetup: { confirm: false, ready: false },
      }
    }

    // The deck was saved: to the screen that starts a match with a saved deck
    case 'TUTORIAL_TO_LOADOUT': {
      return {
        ...state,
        ...NO_SELECTION,
        gamePhase: 'PASSIVE_SKILLS',
        tutorialSetup: { ...state.tutorialSetup, ready: true },
      }
    }

    // payload: 'duel' (a real duel, from the choice of a deck) or 'menu'
    case 'END_TUTORIAL': {
      return { ...initialState, gamePhase: action.payload === 'duel' ? 'PASSIVE_SKILLS' : 'START_MENU' }
    }

    case 'TUTORIAL_NOTE': {
      return state.tutorialSetup ? { ...state, tutorialSetup: { ...state.tutorialSetup, ...action.payload } } : state
    }

    case 'ADVANCE_TUTORIAL': {
      const newStep = state.tutorialStep + 1
      let highlights = []

      // Define highlights based on tutorial step
      switch (newStep) {
        case 1:
          highlights = ['mana']
          break
        case 2:
          highlights = ['hand']
          break
        case 3:
          highlights = ['board']
          break
        case 4:
          highlights = ['hero-power']
          break
        case 5:
          highlights = ['end-turn']
          break
        default:
          highlights = []
      }

      return {
        ...state,
        tutorialStep: newStep,
        tutorialHighlights: highlights
      }
    }

    case 'SET_TUTORIAL_MESSAGE': {
      const { message, duration = 5000 } = action.payload
      if (state.tutorialMessageTimeout) {
        clearTimeout(state.tutorialMessageTimeout)
      }
      const timeout = setTimeout(() => {
        dispatch({ type: 'CLEAR_TUTORIAL_MESSAGE' })
      }, duration)
      return {
        ...state,
        tutorialMessage: message,
        tutorialMessageTimeout: timeout
      }
    }

    case 'CLEAR_TUTORIAL_MESSAGE': {
      if (state.tutorialMessageTimeout) {
        clearTimeout(state.tutorialMessageTimeout)
      }
      return {
        ...state,
        tutorialMessage: null,
        tutorialMessageTimeout: null
      }
    }

    default:
      return state
  }
}

/** Em quem a IA do duelo solo usa o golpe do guerreiro: a mais perigosa que ele derruba sem morrer. */
function strikeTarget(state, hp) {
  const answer = (c) => c.type.lane === 'melee' ? c.attack : 0
  return unitsOf(state.player1).filter(c => !isImmune(c, state) && answer(c) * 3 < hp)
    .sort((a, b) => (b.defense <= 5) - (a.defense <= 5) || answer(a) - answer(b) || b.attack - a.attack)[0]
}

/** Animação de uma jogada planejada pela IA, como a das jogadas de um amigo. */
function aiMoveAnimation({ type, payload }, state) {
  const { targetIsHero } = payload
  if (type === 'APPLY_HERO_POWER_WITH_TARGET') {
    return opponentAnimation({ type: 'HERO_POWER', power: payload.power, targetId: payload.targetCardId, targetIsHero, secondTargetId: payload.secondTargetId }, state)
  }
  if (type !== 'APPLY_ATTACK_DAMAGE') return null
  const { healValue } = findCardInField(state.player2.field, payload.attackerId)
  return opponentAnimation({
    type: healValue ? 'HEAL' : 'ATTACK', unitId: payload.attackerId, targetId: payload.targetId, targetIsHero, amount: healValue
  }, state)
}

/* ------------------- PROVIDER COM IA ------------------- */
export function GameProvider({children}){
  const [state, dispatch] = useReducer(reducer, initialState)
  const stateRef = useRef(state)
  stateRef.current = state

  const online = useOnlineMatch(state, dispatch)

  // The measured scenario (docs/perf-animacoes.md): only with ?perf in the address
  useEffect(() => {
    if (!PERF) return
    import('../utils/perfScenario.js').then(({ installPerfScenario }) => installPerfScenario(dispatch, () => stateRef.current))
  }, [])

  // Handle tutorial message timeout
  useEffect(() => {
    if (state.tutorialMessageTimeout) {
      const timer = setTimeout(() => {
        dispatch({ type: 'CLEAR_TUTORIAL_MESSAGE' })
      }, 5000)
      return () => clearTimeout(timer)
    }
  }, [state.tutorialMessageTimeout])

  useEffect(() => {
    if (state.turn !== 2 || state.gamePhase !== 'PLAYING' || state.turnDecision || state.isAITurnProcessing || state.gameOver || state.isMultiplayer) return

    let cancelled = false
    const delay = ms => new Promise(r => setTimeout(r, ms))

    // Rivais da História, e do Desafio a partir da inteligência 1: planejam o turno inteiro (ver ai.js)
    const runRival = async (skill) => {
      let plan = null
      for (;;) {
        // Um golpe que ainda está na tela só vale quando a animação termina
        while (stateRef.current.animation.active) await delay(100)
        if (cancelled) return

        const current = stateRef.current
        if (!plan || (plan.length > 0 && !isPossible(plan[0], current))) {
          plan = await planTurn(current, reducer, skill)
          if (cancelled) return
        }
        const move = plan.shift()
        if (!move) break

        const power = move.type === 'APPLY_HERO_POWER_WITH_TARGET' && move.payload.power
        if (power?.luck) {
          dispatch({type: 'SHOW_LUCK', payload: power})
          await delay(LUCK_MS)
          dispatch({type: 'HIDE_LUCK'})
          if (cancelled) return
        }

        const animation = aiMoveAnimation(move, current)
        dispatch(animation ? {type: 'INITIATE_ANIMATION', payload: {...animation, callbackAction: move}} : move)
        // The blow shows at the player's speed, and a moment more (the score pace.ai)
        await delay((animation ? animation.duration + paramOf('pace.ai', 'afterMove') : paramOf('pace.ai', 'withoutAnimation')) / combatSettings.timeScale)
        if (cancelled) return
      }
      dispatch({type: 'END_TURN'})
    }

    const runAI = async () => {
      dispatch({type: 'SET_AI_PROCESSING', payload: true})
      await delay(800)
      if (cancelled) return

      // The tutorial has its own simple rival; the solo duel plays as well as it can
      const skill = state.challenge ? rivalIn(state.challenge).skill : state.tutorialMode ? 0 : SOLO_SKILL
      if (skill > 0) return runRival(skill)

      let mana = stateRef.current.player2.mana
      const aiPlayer = state.player2
      // A spell aimed at nobody it could hit stays in the hand, and so does area damage with little to hit
      const castable = (card) => !isSpell(card) || (spellTarget(card)
        ? !!autoSpellTarget(stateRef.current, 'player2', card)
        : worthCasting(stateRef.current, 'player2', card))

      // Special AI for tutorial mode - play cards but don't attack to avoid interfering with tutorial
      if (state.tutorialMode) {
        // Play tutorial card to provide target for player
        let remainingMana = mana
        const handCopy = [...state.player2.hand]
        while (remainingMana > 0) {
          const currentPlayable = handCopy.filter(c => c.mana <= remainingMana)
            .sort((a, b) => a.mana - b.mana) // Play lowest cost first

          if (currentPlayable.length === 0) break

          const card = currentPlayable[0]
          dispatch({type: 'PLAY_CARD', payload: {cardId: card.id, playerKey: 'player2'}})
          remainingMana -= card.mana
          const index = handCopy.findIndex(c => c.id === card.id)
          handCopy.splice(index, 1)
          await delay(800)
          if (cancelled) return
        }

        // Don't attack during tutorial to prevent interference with tutorial commands
        // Just end turn to let player proceed with tutorial
        dispatch({type: 'END_TURN'})
        return
      }

      // Early Game AI: For turns 1-3, prioritize only cost 1 and 2 cards
      if (state.turnCount <= 3) {
        let remainingMana = mana
        const handCopy = [...state.player2.hand]
        while (remainingMana > 0) {
          const currentPlayable = handCopy.filter(c => {
            let cost = cardCost(aiPlayer, c)
            // Only consider cards with effective cost of 1 or 2
            return cost <= remainingMana && castable(c)
          }).sort((a, b) => {
            // Sort by mana cost ascending to prioritize low cost (mana curve)
            let aCost = a.mana
            let bCost = b.mana
            aCost = cardCost(aiPlayer, a)
            bCost = cardCost(aiPlayer, b)
            if (aCost === bCost) {
              // If tied, prioritize highest stat value (attack + defense)
              let aStats = (a.attack || 0) + (a.defense || 0)
              let bStats = (b.attack || 0) + (b.defense || 0)
              if (aiPlayer.passiveSkills?.some(id => id.includes('hp_boost'))) {
                aStats += 1
                bStats += 1
              }
              if (aiPlayer.passiveSkills?.some(id => id.includes('atk_boost'))) {
                aStats += 1
                bStats += 1
              }
              if (a.type.lane === 'ranged' && aiPlayer.passiveSkills?.some(id => id.includes('ranged_damage'))) {
                aStats += 3
                bStats += 3
              }
              return bStats - aStats
            }
            return aCost - bCost
          })
          if (currentPlayable.length === 0) break
          const card = currentPlayable[0]
          let cost = cardCost(aiPlayer, card)
          dispatch({type: 'PLAY_CARD', payload: {cardId: card.id, playerKey: 'player2'}})
          remainingMana -= cost
          const index = handCopy.findIndex(c => c.id === card.id)
          handCopy.splice(index, 1)
          await delay(800)
          if (cancelled) return
        }
      } else {
        // Post-curve: Joga múltiplas cartas até ficar sem mana (Greedy Strategy)
        let remainingMana = mana
        const handCopy = [...state.player2.hand]

        while (remainingMana > 0) {
          
          // 1. Filtra todas as cartas jogáveis com o Mana restante
          const playable = handCopy.filter(c => {
            let cost = cardCost(aiPlayer, c)
            return cost <= remainingMana && castable(c)
          }).map(card => {
            // 2. Calcula o Score (mesma fórmula anterior)
            let attack = card.attack || 0
            let defense = card.defense || 0
            if (aiPlayer.passiveSkills?.some(id => id.includes('hp_boost'))) defense += PASSIVE.vigor
            if (aiPlayer.passiveSkills?.some(id => id.includes('atk_boost'))) attack += PASSIVE.fury
            if (card.type.lane === 'ranged' && aiPlayer.passiveSkills?.some(id => id.includes('ranged_damage'))) attack += PASSIVE.precision

            let cost = cardCost(aiPlayer, card)

            let score = 0
            score = ((attack + defense) / cost) + ((card.effects?.length || 0) * 3) + (card.type.name === 'Clérigo' ? 2 : 0)
            const tempoFactor = (remainingMana / cost) * 0.5
            score = score + tempoFactor
            return {...card, aiScore: score, effectiveCost: cost}
          }).sort((a,b) => b.aiScore - a.aiScore) // 3. Ordena pelo maior score

          // 4. Se não houver mais cartas jogáveis, encerra o loop
          if (playable.length === 0) break

          // 5. Joga a carta de melhor score
          const card = playable[0]
          
          dispatch({type: 'PLAY_CARD', payload: {cardId: card.id, playerKey: 'player2'}})
          remainingMana -= card.effectiveCost

          // Remove a carta da mão para a próxima iteração
          const index = handCopy.findIndex(c => c.id === card.id)
          handCopy.splice(index, 1)

          await delay(800)
          if (cancelled) return
        }
      } // FIM DA SEÇÃO ELSE (Mid/Late Game)

      // Use hero power if beneficial
      const currentState = stateRef.current
      const heroPowers = currentState.player2.heroPowers || []
      let bestPower = null
      let bestPowerScore = -1
      heroPowers.forEach(power => {
        if (currentState.player2.mana >= power.cost && !hasUsedPower(currentState.player2, power)) {
          let score = 0
          score += (4 - power.cost) // Mana efficiency factor
          const opponent = currentState.player1
          const aiField = currentState.player2
          const hasEnemyMinions = [...opponent.field.melee, ...opponent.field.ranged].length > 0
          const hasAiMinions = [...aiField.field.melee, ...aiField.field.ranged].length > 0
          const oppHp = opponent.hp
          const aiHp = currentState.player2.hp
          const turnCount = currentState.turnCount

          switch (power.effect) {
            case 'damage':
              if (hasEnemyMinions) {
                // Target minions first if they exist
                score += 3
              } else if (oppHp <= power.amount) {
                score += 10 // Finishing blow
              } else {
                score += Math.max(0, 8 - oppHp / 10) // Less useful against high HP heroes
              }
              break
            case 'strike': {
              // Só vale a pena se o troco não doer demais
              const target = strikeTarget(currentState, aiHp)
              score = target ? score + (target.defense <= power.amount ? 7 : 3) : -1
              break
            }
            case 'double_shot':
              score += hasEnemyMinions ? 5 : oppHp <= power.amount ? 10 : 2
              break
            case 'heal_target':
              if (aiHp < 15) score += 8
              else if (aiHp < 25) score += 6
              else if (hasAiMinions) score += 4 // Heal units instead
              else score += 2
              break
            case 'armor':
              if (aiHp < 20 && hasEnemyMinions) score += 7
              else if (aiHp < 15) score += 5
              else score += 2
              break
            case 'draw':
              if (currentState.player2.deck.length >= 3) score += 5
              else if (turnCount > 6) score += 3
              else score += 1
              break
            case 'charge_melee':
              if (hasEnemyMinions && turnCount > 2) score += 6
              else if (hasAiMinions) score += 4
              else score += 1
              break
            case 'buff_all':
              if (hasAiMinions) score += 5
              else score += 2
              break
            case 'damage_all_enemies':
              if (hasEnemyMinions) {
                const enemyMinionCount = [...opponent.field.melee, ...opponent.field.ranged].length
                score += Math.min(8, enemyMinionCount * 2) // More valuable against many minions
              }
              break
            case 'heal':
              if (aiHp < 20) score += 6
              else if (aiHp < 30) score += 4
              else score += 2
              break
            case 'max_mana':
              if ((aiField.maxMana || 0) < MAX_MANA) score += turnCount < 6 ? 6 : 2 // Worth more early
              else score -= 10
              break
            case 'mana_boost':
              if (turnCount > 7) score += power.amount * 2 // More valuable late game
              else score += power.amount
              break
            case 'summon':
              score += aiField.field.melee.length < MAX_LANE_SIZE ? 5 : -10
              break
            case 'drain':
              score += oppHp <= power.amount ? 10 : aiHp < 20 ? 5 : 3
              break
            case 'revive_last':
              score += canRevive(aiField) ? 5 : -10
              break
            case 'empower':
              score += hasAiMinions ? 5 : -10
              break
            case 'frost':
            case 'pierce':
              score += unitsOf(opponent).some(c => !isImmune(c, currentState)) ? 6 : -10
              break
            default:
              score += 1
          }

          if (score > bestPowerScore) {
            bestPowerScore = score
            bestPower = power
          }
        }
      })

      if (bestPower && bestPowerScore > 0) {
        dispatch({type: 'HERO_POWER_CLICK', payload: {player: 'player2', powerId: bestPower.id}})
        // For targeting powers, pick best target
        if (bestPower.requiresTarget) {
          await delay(200)
          const postPowerState = stateRef.current
          let targetId = null
          let targetIsHero = false
          let secondTargetId = null

          if (bestPower.effect === 'strike') {
            targetId = strikeTarget(postPowerState, postPowerState.player2.hp)?.id
          } else if (bestPower.effect === 'double_shot') {
            const [first, second] = unitsOf(postPowerState.player1).filter(c => !isImmune(c, postPowerState)).sort((a, b) => a.defense - b.defense)
            targetId = first?.id
            secondTargetId = second?.id
            targetIsHero = !second
          } else if (bestPower.effect === 'damage') {
            // Target weakest minion or hero if low HP
            const minions = unitsOf(postPowerState.player1).filter(c => !isImmune(c, postPowerState)).sort((a,b) => a.defense - b.defense)
            if (minions.length > 0) targetId = minions[0].id
            else targetIsHero = true
          } else if (bestPower.effect === 'frost' || bestPower.effect === 'pierce') {
            // The strongest one it can reach
            targetId = unitsOf(postPowerState.player1).filter(c => !isImmune(c, postPowerState)).sort((a, b) => b.attack - a.attack)[0]?.id
          } else if (bestPower.effect === 'empower') {
            targetId = unitsOf(postPowerState.player2).sort((a, b) => b.attack - a.attack)[0]?.id
          } else if (bestPower.effect === 'heal_target') {
            // Prefer to heal units over hero
            const units = [...postPowerState.player2.field.melee, ...postPowerState.player2.field.ranged].sort((a,b) => a.defense - b.defense)
            if (units.length > 0) {
              targetId = units[0].id
            } else {
              targetIsHero = true
            }
          }

          if (targetId || targetIsHero) {
            dispatch({type: 'APPLY_HERO_POWER_WITH_TARGET', payload: {playerKey: 'player2', power: bestPower, targetCardId: targetId, targetIsHero, secondTargetId}})
          }
        }
        await delay(800)
        if (cancelled) return
      }

      // AI Combat Phase - Smart targeting
      const attackerUnits = unitsOf(stateRef.current.player2).filter(c => c.canAttack)

      for (const { id } of attackerUnits) {
        if (cancelled) return

        // As the board is now: the attacks before this one may have killed the target, or the attacker
        const now = stateRef.current
        const attacker = findCardInField(now.player2.field, id)
        if (!attacker?.canAttack) continue

        dispatch({
          type: 'APPLY_ATTACK_DAMAGE',
          payload: { attackerId: id, ...simpleAttack(attacker, now), damage: attacker.attack, playerKey: 'player2' }
        })

        await delay(500)
      }

      if (cancelled) return
      dispatch({type: 'END_TURN'})
    }

    runAI()

    return () => {
      cancelled = true
    }
  }, [state.turn, state.gamePhase, state.turnDecision, state.gameOver])

  // Analytics: a match that reached its end, once, as the game was opened (the tutorial counts apart)
  const wasOver = useRef(state.gameOver)
  useEffect(() => {
    const ended = state.gameOver && !wasOver.current
    wasOver.current = state.gameOver
    if (!ended || state.tutorialMode) return
    const mode = state.isMultiplayer ? (state.ranked ? 'ranked' : 'friends')
      : state.challenge ? (state.challenge.story ? 'story' : state.challenge.rogue ? 'rogue' : 'challenge') : 'solo'
    const me = state.isMultiplayer ? state.currentPlayerKey : 'player1'
    analytics.matchCompleted(mode, state.winner === me)
    // Online matches give season xp on the server; a match on this device is reported
    if (!state.isMultiplayer) monetization.reportLocalMatch(mode, state.winner === me)
  }, [state.gameOver])

  // The Dungeon: a fight that began is a defeat until it ends (leaving halfway does not save the run)
  useEffect(() => {
    if (!state.challenge?.rogue || state.gamePhase !== 'TURN_CHOICE' || !state.challenge.run) return
    saveRun({ ...state.challenge.run, floor: state.challenge.level, fighting: true })
  }, [state.challenge, state.gamePhase])

  useEffect(() => {
    if (!state.challenge || !state.gameOver) return
    const { level, story, rogue, fullHp } = state.challenge
    const won = state.winner === 'player1'
    if (rogue) {
      const run = loadRun() || state.challenge.run
      if (!run || run.floor !== level || !run.fighting) return
      finishFloor(run, { won, life: Math.max(0, state.player1.hp), rounds: Math.ceil(state.turnCount / 2), fullHp })
        .then(({ run: after, gained }) => dispatch({ type: 'CHALLENGE_RECORDED', payload: { rogue: true, gained, score: after.score, floor: level, over: after.over, offline: after.offline } }))
      return
    }
    if (story) {
      if (won) finishChapter(level)
      return
    }
    recordChallenge({ level, won, life: Math.max(0, state.player1.hp), rounds: Math.ceil(state.turnCount / 2) })
      .then(payload => dispatch({ type: 'CHALLENGE_RECORDED', payload }))
      .catch(error => {
        console.error('Challenge result not saved yet:', error)
        dispatch({ type: 'CHALLENGE_RECORDED', payload: { failed: true } })
      })
  }, [state.challenge, state.gameOver, state.winner])

  // Reset AI processing when AI turn ends and turn changes
  useEffect(() => {
    if (state.turn === 1 && state.isAITurnProcessing) {
      dispatch({type: 'SET_AI_PROCESSING', payload: false})
    }
  }, [state.turn, state.isAITurnProcessing])

  // Handle tutorial advancement
  useEffect(() => {
    if (state.tutorialMode && state.turn === 2 && state.tutorialStep === 3) {
      setTimeout(() => {
        dispatch({ type: 'ADVANCE_TUTORIAL' })
      }, 500)
    }
  }, [state.tutorialMode, state.turn, state.tutorialStep])

  return <GameContext.Provider value={{ state, dispatch, online }}>{children}</GameContext.Provider>
}
