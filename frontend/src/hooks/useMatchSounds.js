import { useEffect, useRef } from 'react'
import { criesOf, cryOf, untilOver } from '../audio/cries.js'
import { voices } from '../audio/voices.js'
import { deathOf } from '../choreography/causes.js'
import { presenter } from '../choreography/presenter.js'
import { awayFor } from '../utils/combatAnimation.js'
import { isImmune, unitsOf } from '../utils/rules.js'
import { sfx } from '../utils/sfx.js'
import { MATERIAL, WEIGHT, band, heardAt, schoolOfPower, schoolOfSpell, schoolOfVoice, signatureOf } from '../utils/soundContext.js'

/*
 * The sounds of a match, for both sides and in every mode.
 *
 * A strike sounds with its animation (strikeSounds, called by AnimationLayer). Everything else
 * comes from comparing the board with how it was, so each event sounds once, no matter by which
 * route the new state arrived: the prediction, the server's answer and the push bring the same
 * board, and between equal boards there is nothing to hear.
 *
 * Each sound is told what is known: where on the screen, who strikes whom and how hard (see
 * soundContext.js). What is not known (a replay, a move without animation) is left out, and the
 * sound is the plain one. Nothing here waits for a sound, nor delays a move.
 */
const PLAYED = { Guerreiro: 'playWarrior', Arqueiro: 'playArcher', 'Clérigo': 'playCleric' }
const BATTLECRY = {
  DAMAGE_ALL_ENEMIES: 'cryDamage',
  DAMAGE_RANDOM_ENEMY: 'cryDamage',
  HEAL_TARGET: 'cryHeal',
  HEAL_HERO: 'cryHeal',
  DRAW_CARD: 'cryDraw',
  BUFF_ALL_ALLIES: 'cryBuff',
  STRIKE_STRONGEST: 'powerStorm',
  DESTROY_STRONGEST: 'powerDestroy',
  FREEZE_ALL_ENEMIES: 'areaBlizzard',
  GAIN_ARMOR: 'powerArmor',
  SUMMON_ALLIES: 'powerSummon',
  HEAL_ALL_ALLIES: 'cryHeal',
  RAISE_FALLEN: 'powerRevive',
  FREEZE_STRONGEST: 'freeze',
  SHIELD_ALLIES: 'immune',
  DRAIN_ENEMY_HERO: 'lifesteal',
  WEAKEN_ENEMIES: 'powerDestroy',
  LEGION: 'cryBuff',
  AVENGER: 'cryBuff',
  SIPHON_STRONGEST: 'lifesteal',
  BOUNCE_STRONGEST: 'bounce',
  SILENCE_STRONGEST: 'bounce',
}
// Powers without a target; the others have the sounds of their flight and impact
const POWER = {
  heal: 'cryHeal',
  armor: 'powerArmor',
  draw: 'powerDraw',
  charge_melee: 'powerCharge',
  damage_all_enemies: 'powerStorm',
  mana_boost: 'powerMana',
  max_mana: 'powerMana',
  draw_from_graveyard: 'powerRevive',
  revive_last: 'powerRevive',
  buff_all: 'cryBuff',
  drain: 'lifesteal',
  summon: 'powerSummon',
  empower: 'cryBuff',
  face: 'cryDamage',
  fortify: 'taunt',
  ready: 'powerCharge',
  freeze_strongest: 'freeze',
  heal_all: 'cryHeal',
  weaken_all: 'hit.arcane',
  raise: 'powerRevive',
}
// Spells, by what they do; the rest land with the sound of their school ('hit.<school>')
const SPELL = {
  SPELL_HEAL: 'cryHeal', SPELL_ARMOR: 'powerArmor', SPELL_DRAW: 'cryDraw', SPELL_BUFF: 'cryBuff',
  SPELL_RALLY: 'cryBuff', SPELL_GUARD: 'taunt', SPELL_SUMMON: 'powerSummon', SPELL_DESTROY: 'powerDestroy',
  SPELL_DAMAGE_RANGED: 'areaArrows', SPELL_DAMAGE_MELEE: 'areaHands', SPELL_DAMAGE_EVERYONE: 'areaMist',
  SPELL_DRAIN: 'lifesteal', SPELL_LIFESTEAL: 'lifesteal', SPELL_FREEZE: 'freeze', SPELL_FREEZE_ALL: 'freeze', SPELL_BOUNCE: 'bounce',
  SPELL_HEAL_ALL: 'cryHeal', SPELL_READY: 'powerCharge', SPELL_SHIELD: 'immune', SPELL_SILENCE: 'bounce', SPELL_COPY: 'powerSummon',
  SPELL_DOUBLE: 'cryBuff', SPELL_VALOR: 'cryBuff', SPELL_RAISE: 'powerRevive', SPELL_DESTROY_ALL: 'powerDestroy', SPELL_STEAL: 'bounce',
  SPELL_REFILL: 'cryDraw', SPELL_JUDGE: 'powerDestroy', SPELL_REBORN: 'reborn', SPELL_SILENCE_ALL: 'bounce', SPELL_SACRIFICE: 'lifesteal', SPELL_RECKON: 'areaHands',
}
// Over a whole field, by school
const AREA = { ice: 'areaBlizzard', holy: 'areaSun', lightning: 'powerStorm' }
const has = (unit, effect) => unit.effects?.some(e => e.effect === effect)
/** The gesture of one spell, by name, over the sound of its school. */
const signatureOfSpell = (cardId) => `spell.${String(cardId).slice(0, 6)}`
const SILENT = ['SPELL_FACE', 'SPELL_SELF'] // the hero they hurt already sounds
const FLIGHT = {
  arrow: ['bowShot', 'arrowHit'],
  stone: ['stoneThrow', 'stoneHit'],
  healglow: ['healCast', 'heal'],
}

/* ── Who and where ── */
let board = null // the match as it is now, for the sounds that come with an animation
const unitOf = (id) => board && [...unitsOf(board.player1), ...unitsOf(board.player2)].find(unit => unit.id === id)
/** Where something is heard from: an element of the page, else only its side. */
function placed(selector, side) {
  const r = document.querySelector(selector)?.getBoundingClientRect()
  if (r?.width) return heardAt(r.left + r.width / 2, r.top + r.height / 2, window.innerWidth, window.innerHeight)
  return side ? { far: side === 'player1' ? 0.1 : 0.5 } : {}
}
/** The same, of a place of the field where whoever shows the fight has it (the engine): nothing is asked of the page then. */
const seenAt = (at) => at && heardAt(at.x, at.y, window.innerWidth, window.innerHeight)
const unitPlace = (id, side) => seenAt(presenter.current?.places.unit(id)) || placed(`[data-card-id="${id}"]`, side)
const heroPlace = (key) => seenAt(presenter.current?.places.hero(key)) || placed(`[data-hero="${key}"]`, key)
const rectPlace = (r) => (r ? heardAt(r.left + r.width / 2, r.top + r.height / 2, window.innerWidth, window.innerHeight) : {})

/** A hero's mark on their own power; a legendary look adds its ornament, quieter than the mark. */
function sign(powerId, key) {
  const hero = signatureOf(powerId)
  if (!hero) return
  const place = heroPlace(key)
  sfx.play(`sign.${hero}`, place)
  const skin = document.querySelector(`[data-hero="${key}"]`)?.dataset.skin
  if (/_(solar|astral|esmeralda|mares|aurora)$/.test(skin || '')) sfx.play(`trim.${hero}`, { ...place, delay: 0.1 })
}

/** What an animation sounds like: leaving, on its way (null: nothing) and landing (null: the board's change says it). */
function soundsOf({ projectile, heroPowerEffect: effect, spellCardId, attackerId, powerId }) {
  if (spellCardId) {
    const school = schoolOfSpell(spellCardId)
    return [`cast.${school}`, `fly.${school}`, effect === 'heal_target' ? 'heal' : effect === 'damage' ? `hit.${school}` : null]
  }
  if (effect === 'destroy') return ['cast.shadow', 'fly.shadow', 'powerDestroy']
  const flight = FLIGHT[projectile]
  if (flight) return [flight[0], null, flight[1]]
  if (!projectile) return ['meleeSwing', null, 'meleeHit']
  const school = effect ? schoolOfPower(effect, powerId) : schoolOfVoice(unitOf(attackerId)?.voice)
  return [`cast.${school}`, `fly.${school}`, `hit.${school}`]
}

/* The little joke of who falls: now and then, and never close together, a skeleton's bones go on rattling */
let lastJoke = -Infinity
function joke(voice, place, delay) {
  const now = performance.now()
  if (voice !== 'bones' || now - lastJoke < 9000 || Math.random() < 0.6) return
  lastJoke = now
  sfx.play('comic.rattle', { ...place, delay })
}

const BODIES = 4 // heard as they reach the floor; more at once is only noise
/**
 * Those who fell in this change, of both sides: [{ unit, place }]. One or two are heard, by who they are
 * (audio/cries.js), and the bodies as they reach the floor. The times are those of the death that is seen
 * (causes.js: decided once, whoever asks first): nothing here makes a card stay longer.
 */
function mourn(fallen) {
  const now = performance.now()
  const all = fallen.map(({ unit, place }) => {
    const { at, wait, down } = deathOf(unit.id, awayFor(unit.id))
    const starts = Math.max(0, at + wait - now)
    return { unit, place, far: place.far, wait: starts, floor: starts + down }
  })
  // Nobody cries out over a hero who is speaking: then only what has no throat is heard, and the bodies
  const able = voices.speaking() ? all.filter(({ unit }) => !cryOf(unit).voice) : all
  criesOf(able, now).forEach(({ place, name, voice, take, pitch, wait }, i) => {
    const played = sfx.play(name, { ...place, delay: wait / 1000, variation: take, pitch, volume: i ? 0.8 : 1 })
    if (played && voice) voices.cried(untilOver(wait))
  })
  let floor = -Infinity
  all.sort((a, b) => a.floor - b.floor).slice(0, BODIES).forEach((one) => {
    floor = Math.max(one.floor, floor + 90)
    const { voice } = one.unit
    sfx.play(isLegendary(one.unit) ? 'deathLegendary' : 'death', { ...one.place, delay: floor / 1000, material: MATERIAL[voice], weight: WEIGHT[voice] })
  })
  for (const { unit, place, wait } of all) {
    const from = wait / 1000
    if (unit === all[0].unit) joke(unit.voice, place, from + 0.8)
    if (unit.effects?.some(effect => effect.type === 'DEATHRATTLE')) sfx.play('deathrattle', { ...place, delay: from + 0.75 })
    if (has(unit, 'DEATH_DAMAGE_ALL')) sfx.play('cryDamage', { ...place, delay: from + 0.2 })
    if (has(unit, 'DEATH_REBORN')) sfx.play('reborn', { ...place, delay: from + 0.4 })
  }
}

const STRIKE_MS = 250 // what changes this soon after an impact was caused by it
const SPELL_MS = 4000 // a spell seen flying is not told again when the board brings it
let strike = { hit: null, at: 0, spell: null }
let lastHurt = 0

/** The unit struck cries out now and then, if it stands: never two at once. */
function hurtCry(unit, place, delay = 0.06) {
  const now = performance.now()
  if (!unit || now - lastHurt < 350 || Math.random() < 0.45) return
  lastHurt = now
  sfx.cry('hurt', unit.voice, { ...place, delay })
}

export const strikeSounds = {
  launch: (animation) => {
    const [cast, fly] = soundsOf(animation)
    const from = rectPlace(animation.startRect), to = rectPlace(animation.endRect)
    const duration = (animation.duration || 800) / 1000
    const leaves = Math.min((animation.launchDelay || 0) / 1000, duration - 0.15) // when it is let go
    const strike = cast === 'meleeSwing' ? Math.max(0, duration - 0.17) : 0 // the swing, just before the contact
    const attacker = unitOf(animation.attackerId)
    sfx.play(cast, { ...from, strike, ...(leaves > 0 ? { release: leaves } : {}) })
    if (animation.spellCardId) sfx.play(signatureOfSpell(animation.spellCardId), { ...from, delay: 0.05 })
    if (fly) sfx.play(fly, { ...from, panTo: to.pan, time: duration - Math.max(0, leaves), delay: Math.max(0, leaves) })
    if (attacker) sfx.cry('effort', attacker.voice, { ...from, delay: strike + 0.04 })
    if (animation.powerId && !animation.spellCardId) sign(animation.powerId, animation.caster)
  },
  impact: (animation) => {
    const [, , hit] = soundsOf(animation)
    strike = { hit: hit || 'spell', at: performance.now(), spell: animation.spellCardId ? String(animation.spellCardId).slice(0, 6) : null }
    const { damage, targets = [], heroPowerEffect } = animation
    const attacker = unitOf(animation.attackerId)
    ;[animation.endRect, animation.secondRect].filter(Boolean).forEach((rect, i) => {
      const place = rectPlace(rect)
      const delay = i * 0.06
      const unit = targets[i]?.startsWith('card:') ? unitOf(targets[i].slice(5)) : null
      if (unit && damage > 0 && isImmune(unit, board)) { sfx.play('immune', { ...place, delay }); return }
      const power = damage > 0 ? band(damage, unit?.defense) : 1
      if (hit) {
        sfx.play(hit, {
          ...place, delay,
          // A hero struck sounds with the life lost (compare): here only the touch
          ...(unit ? { material: MATERIAL[unit.voice], power } : { power: Math.min(power, 1) }),
          weight: WEIGHT[attacker?.voice] || 1,
        })
      }
      if (heroPowerEffect === 'frost') sfx.play('freeze', { ...place, delay: 0.1 })
      if (unit && damage > 0 && power < 3) hurtCry(unit, place, delay + 0.06)
    })
  },
}

const isLegendary = (card) => card.rarity?.toLowerCase() === 'legendary'
/** Whether the unit is on either side of the field: one that changed sides neither fell nor arrived. */
const onField = (state, id) => [state.player1, state.player2].some(player => unitsOf(player).some(unit => unit.id === id))

function compare(before, after) {
  // The spell just cast, by either side
  const spell = after.lastSpell?.n !== before.lastSpell?.n ? after.lastSpell : null
  if (spell) {
    // One that was seen flying (strikeSounds) has already been cast, and its damage has landed
    const flew = strike.spell === spell.cardId && performance.now() - strike.at < SPELL_MS
    strike.spell = null
    const school = schoolOfSpell(spell.cardId)
    const rival = spell.player === 'player1' ? 'player2' : 'player1'
    if (!flew) {
      sfx.play(`cast.${school}`, { ...heroPlace(spell.player), volume: 0.7 })
      sfx.play(signatureOfSpell(spell.cardId), { ...heroPlace(spell.player), delay: 0.05 })
    }
    const power = spell.mana >= 5 ? 2 : 1
    for (const effect of spell.effects) {
      if (SILENT.includes(effect) || (flew && ['SPELL_DAMAGE', 'SPELL_STRIKE', 'SPELL_HEAL'].includes(effect))) continue
      const area = effect === 'SPELL_DAMAGE_ALL'
      const place = spell.targetCardId ? unitPlace(spell.targetCardId, rival)
        : effect.startsWith('SPELL_DAMAGE') || effect === 'SPELL_FREEZE_ALL' ? { pan: 0, far: rival === 'player2' ? 0.4 : 0.1 } : heroPlace(spell.player)
      const delay = flew ? 0 : effect === 'SPELL_FREEZE_ALL' ? 0.6 : 0.25
      if (effect === 'SPELL_FREEZE' && !flew) sfx.play(`hit.${school}`, { ...place, power, delay })
      sfx.play(area ? AREA[school] || `hit.${school}` : SPELL[effect] || `hit.${school}`, { ...place, power, delay })
    }
  }
  const hit = performance.now() - strike.at < STRIKE_MS ? strike.hit : null
  const healing = hit === 'heal'
  const hurt = { player1: false, player2: false }
  const fallen = []
  let arrivals = 0
  let drew = !!spell?.effects.some(effect => effect === 'SPELL_DRAW' || effect === 'SPELL_REFILL')

  for (const key of ['player1', 'player2']) {
    const was = before[key], is = after[key]
    const oldUnits = new Map(unitsOf(was).map(unit => [unit.id, unit]))
    const units = unitsOf(is)

    // Hero powers
    const used = (is.usedHeroPowers || []).filter(id => !(was.usedHeroPowers || []).includes(id))
    for (const id of used) {
      const { effect } = is.heroPowers?.find(power => power.id === id) || {}
      // One with a target was signed as it left
      const aimed = performance.now() - strike.at < STRIKE_MS
      if (!aimed) sign(id, key)
      if (POWER[effect]) sfx.play(effect === 'damage_all_enemies' && ['mage', 'enchantress'].includes(signatureOf(id)) ? 'hit.arcane' : effect === 'damage_all_enemies' && signatureOf(id) === 'priestess' ? 'areaSun' : POWER[effect], { ...heroPlace(key), power: 2, delay: signatureOf(id) ? 0.22 : 0 })
      if (['draw', 'draw_from_graveyard'].includes(effect)) drew = true
    }

    // Who came into play, and what it brought
    for (const unit of units) {
      const old = oldUnits.get(unit.id)
      oldUnits.delete(unit.id)
      if (old) {
        if (unit.defense < old.defense) {
          hurt[key] = true
          if (!hit && unit.defense > 0) hurtCry(unit, unitPlace(unit.id, key), 0.2)
        }
        continue
      }
      if (onField(before, unit.id)) continue
      const place = unitPlace(unit.id, key)
      sfx.play(PLAYED[unit.type?.name] || 'playWarrior', place)
      // Each creature says something of its own as it lands; the enemy's a little further away
      if (arrivals++ < 2) sfx.voice(unit.voice, { ...place, delay: 0.12, volume: 0.8 })
      // A heavy one lands with the floor, as it reaches its place (useBoardFX)
      if (unit.mana >= 5) sfx.play('thud', { ...place, delay: 0.26 })
      if (isLegendary(unit)) sfx.play('legendary', { delay: 0.08 })
      for (const { type, effect } of unit.effects || []) {
        if (effect === 'TAUNT') sfx.play('taunt', { delay: 0.18, volume: 0.7 })
        else if (effect === 'CHARGE') sfx.play('charge', { delay: 0.15 })
        else if (type === 'BATTLECRY' && BATTLECRY[effect]) {
          sfx.play(BATTLECRY[effect], { delay: 0.26 })
          if (effect === 'DRAW_CARD') drew = true
        }
      }
    }

    // Who fell
    for (const unit of oldUnits.values()) {
      if (onField(after, unit.id)) continue
      hurt[key] = true
      fallen.push({ unit, place: unitPlace(unit.id, key) })
    }

    // The hero
    if (is.hp < was.hp) sfx.play('heroHit', { ...heroPlace(key), power: band(was.hp - is.hp), volume: Math.min(1.1, 0.6 + (was.hp - is.hp) / 16) })
    else if (is.armor < was.armor) sfx.play('armorHit', heroPlace(key))
    if (is.hp > was.hp && !healing && !used.length && !spell) sfx.play(hit ? 'lifesteal' : 'cryHeal', { delay: 0.16 })

    // The cards drawn at the start of a turn and by anything that has no sound of its own
    const drawn = is.hand.length - was.hand.length
    if (drawn > 0 && !drew) {
      for (let i = 0; i < Math.min(drawn, 3); i++) {
        sfx.play('draw', { delay: 0.3 + i * 0.12, volume: key === 'player1' ? 1 : 0.4 })
      }
    }
  }

  if (fallen.length) mourn(fallen)
  if (hit === 'meleeHit' && hurt.player1 && hurt.player2) sfx.play('counter', { delay: 0.1 })

  if (after.gameOver) {
    if (!before.gameOver) {
      // The hero falls, and only then the result covers the field (game-over.css)
      sfx.play('heroFall', { delay: 0.05 })
      sfx.play(after.winner === 'player1' ? 'victory' : 'defeat', { delay: 0.75 })
    }
  } else if (after.turn !== before.turn) {
    sfx.play(after.turn === 1 ? 'myTurn' : 'endTurn')
  }
}

/** What a change of the board sounds like (also for scripts/sound/measure.mjs). */
export function soundChange(before, after, state = after) {
  board = state
  compare(before, after)
}

export default function useMatchSounds(state) {
  const { player1, player2, turn, gameOver, winner, selectedCardId, targeting, gameId, lastSpell } = state
  const previous = useRef(null)

  useEffect(() => { sfx.load('battle', 'magic', 'creature', 'reward') }, [])

  useEffect(() => {
    const now = { player1, player2, turn, gameOver, winner, gameId, lastSpell }
    const before = previous.current
    previous.current = now
    board = state
    // What each one on the field may fall with: a few KB each, and only theirs are fetched
    sfx.loadEvents(...[...unitsOf(player1), ...unitsOf(player2)].map(unit => cryOf(unit).name))
    if (!before || before.gameId !== gameId) {
      if (!gameOver) sfx.play('deal')
    } else {
      soundChange(before, now, state)
    }
  }, [player1, player2, turn, gameOver, winner, gameId])

  const aiming = !!selectedCardId || targeting.active || !!targeting.healingActive
  useEffect(() => {
    if (aiming) sfx.play('aim')
  }, [aiming, selectedCardId])
}
