import { useEffect, useRef } from 'react'
import { unitsOf } from '../utils/rules.js'
import { sfx } from '../utils/sfx.js'

/*
 * The sounds of a match, for both sides and in every mode.
 *
 * A strike sounds with its animation (strikeSounds, called by AnimationLayer). Everything else
 * comes from comparing the board with how it was, so each event sounds once, no matter by which
 * route the new state arrived: the prediction, the server's answer and the push bring the same
 * board, and between equal boards there is nothing to hear.
 */
const PLAYED = { Guerreiro: 'playWarrior', Arqueiro: 'playArcher', 'Clérigo': 'playCleric' }
const BATTLECRY = {
  DAMAGE_ALL_ENEMIES: 'cryDamage',
  DAMAGE_RANDOM_ENEMY: 'cryDamage',
  HEAL_TARGET: 'cryHeal',
  HEAL_HERO: 'cryHeal',
  DRAW_CARD: 'cryDraw',
  BUFF_ALL_ALLIES: 'cryBuff',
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
  buff_all: 'cryBuff',
  drain: 'lifesteal',
  summon: 'powerSummon',
  empower: 'cryBuff',
}
// Spells, by what they do; the rest sound as a spell that lands (magicCast, then magicHit)
const SPELL = {
  SPELL_HEAL: 'cryHeal', SPELL_ARMOR: 'powerArmor', SPELL_DRAW: 'cryDraw', SPELL_BUFF: 'cryBuff',
  SPELL_RALLY: 'cryBuff', SPELL_GUARD: 'taunt', SPELL_SUMMON: 'powerSummon', SPELL_DESTROY: 'powerDestroy',
  SPELL_DAMAGE_ALL: 'powerStorm', SPELL_DRAIN: 'lifesteal', SPELL_LIFESTEAL: 'lifesteal',
}
const FLIGHT = {
  arrow: ['bowShot', 'arrowHit'],
  stone: ['stoneThrow', 'stoneHit'],
  spark: ['magicCast', 'magicHit'],
  fireball: ['fireCast', 'fireHit'],
  healglow: ['healCast', 'heal'],
}

const soundsOf = ({ projectile, heroPowerEffect }) =>
  heroPowerEffect === 'destroy' ? ['magicCast', 'powerDestroy'] : FLIGHT[projectile] || ['meleeSwing', 'meleeHit']

const STRIKE_MS = 250 // what changes this soon after an impact was caused by it
let strike = { hit: null, at: 0 }

export const strikeSounds = {
  launch: (animation) => sfx.play(soundsOf(animation)[0]),
  impact: (animation) => {
    const [, hit] = soundsOf(animation)
    strike = { hit, at: performance.now() }
    sfx.play(hit)
  },
}

const isLegendary = (card) => card.rarity?.toLowerCase() === 'legendary'

function compare(before, after) {
  const hit = performance.now() - strike.at < STRIKE_MS ? strike.hit : null
  const healing = hit === 'heal'
  const hurt = { player1: false, player2: false }
  let deaths = 0
  let arrivals = 0
  let drew = false

  for (const key of ['player1', 'player2']) {
    const was = before[key], is = after[key]
    const oldUnits = new Map(unitsOf(was).map(unit => [unit.id, unit]))
    const units = unitsOf(is)

    // Hero powers
    const used = (is.usedHeroPowers || []).filter(id => !(was.usedHeroPowers || []).includes(id))
    for (const id of used) {
      const { effect } = is.heroPowers?.find(power => power.id === id) || {}
      if (POWER[effect]) sfx.play(POWER[effect])
      if (['draw', 'draw_from_graveyard'].includes(effect)) drew = true
    }

    // The spells cast: they leave the hand without coming into play (only the own hand is seen)
    const handNow = new Set(is.hand.map(card => card.id))
    for (const card of was.hand) {
      if (card.kind !== 'spell' || handNow.has(card.id)) continue
      sfx.play('magicCast')
      for (const { effect } of card.effects || []) {
        sfx.play(SPELL[effect] || 'magicHit', { delay: 0.25 })
        if (effect === 'SPELL_DRAW') drew = true
      }
    }

    // Who came into play, and what it brought
    for (const unit of units) {
      const old = oldUnits.get(unit.id)
      oldUnits.delete(unit.id)
      if (old) {
        if (unit.defense < old.defense) hurt[key] = true
        continue
      }
      sfx.play(PLAYED[unit.type?.name] || 'playWarrior')
      // Each creature says something of its own as it lands; the enemy's a little further away
      if (arrivals++ < 2) sfx.voice(unit.voice, false, { delay: 0.12, gain: key === 'player1' ? 0.8 : 0.65 })
      if (isLegendary(unit)) sfx.play('legendary', { delay: 0.08 })
      for (const { type, effect } of unit.effects || []) {
        if (effect === 'TAUNT') sfx.play('taunt', { delay: 0.18, gain: 0.7 })
        else if (effect === 'CHARGE') sfx.play('charge', { delay: 0.15 })
        else if (type === 'BATTLECRY' && BATTLECRY[effect]) {
          sfx.play(BATTLECRY[effect], { delay: 0.26 })
          if (effect === 'DRAW_CARD') drew = true
        }
      }
    }

    // Who fell
    for (const unit of oldUnits.values()) {
      hurt[key] = true
      if (deaths < 4) sfx.play('death', { delay: 0.1 + deaths * 0.09 })
      if (deaths < 2) sfx.voice(unit.voice, true, { delay: 0.05 + deaths * 0.15, gain: 0.7 })
      if (unit.effects?.some(effect => effect.type === 'DEATHRATTLE')) sfx.play('deathrattle', { delay: 0.34 })
      deaths++
    }

    // The hero
    if (is.hp < was.hp) sfx.play('heroHit', { gain: Math.min(1.1, 0.6 + (was.hp - is.hp) / 16) })
    else if (is.armor < was.armor) sfx.play('armorHit')
    if (is.hp > was.hp && !healing && !used.length) sfx.play(hit ? 'lifesteal' : 'cryHeal', { delay: 0.16 })

    // The cards drawn at the start of a turn and by anything that has no sound of its own
    const drawn = is.hand.length - was.hand.length
    if (drawn > 0 && !drew) {
      for (let i = 0; i < Math.min(drawn, 3); i++) {
        sfx.play('draw', { delay: 0.3 + i * 0.12, gain: key === 'player1' ? 1 : 0.4 })
      }
    }
  }

  if (hit === 'meleeHit' && hurt.player1 && hurt.player2) sfx.play('counter', { delay: 0.1 })

  if (after.gameOver) {
    if (!before.gameOver) sfx.play(after.winner === 'player1' ? 'victory' : 'defeat', { delay: 0.45 })
  } else if (after.turn !== before.turn) {
    sfx.play(after.turn === 1 ? 'myTurn' : 'endTurn')
  }
}

export default function useMatchSounds(state) {
  const { player1, player2, turn, gameOver, winner, selectedCardId, targeting, gameId } = state
  const previous = useRef(null)

  useEffect(() => {
    const now = { player1, player2, turn, gameOver, winner, gameId }
    const before = previous.current
    previous.current = now
    if (!before || before.gameId !== gameId) {
      if (!gameOver) sfx.play('deal')
    } else {
      compare(before, now)
    }
  }, [player1, player2, turn, gameOver, winner, gameId])

  const aiming = !!selectedCardId || targeting.active || !!targeting.healingActive
  useEffect(() => {
    if (aiming) sfx.play('aim')
  }, [aiming, selectedCardId])
}
