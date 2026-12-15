import { useLayoutEffect, useRef } from 'react'
import { combatFX } from '../components/CombatFX.jsx'
import { unitsOf } from '../utils/rules.js'

/*
 * The animations of everything that changes on the board, in every mode. Like useMatchSounds, it
 * compares the board with how it was: the blow itself is drawn by AnimationLayer, and here comes
 * what follows from it (the counterattack, deaths, last words, lifesteal), the cards that enter
 * and the powers that have no target. A wound that already has its number is not shown again.
 */

const PLAYERS = ['player1', 'player2']
const has = (unit, effect) => unit.effects?.some(e => e.effect === effect)
const isLegendary = (unit) => unit.rarity?.toLowerCase() === 'legendary'

const middle = (rect) => ({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, h: rect.height })

/** Where a card rests, leaving out the lunge or the entrance it may be in the middle of. */
function restingPlace(el) {
  const lane = el.parentElement?.closest('.lane-cards')
  if (!lane || el.offsetParent !== lane.offsetParent) return middle(el.getBoundingClientRect())
  const box = lane.getBoundingClientRect()
  return {
    x: box.left + el.offsetLeft - lane.offsetLeft + el.offsetWidth / 2,
    y: box.top + el.offsetTop - lane.offsetTop + el.offsetHeight / 2,
    h: el.offsetHeight,
  }
}
const unitElement = (id) => document.querySelector(`.lane-cards [data-card-id="${id}"]`)
const heroPlace = (key) => {
  const el = document.querySelector(`[data-hero="${key}"]`)
  return el ? middle(el.getBoundingClientRect()) : null
}

function snapshot(player) {
  return {
    hp: player.hp,
    armor: player.armor || 0,
    used: player.usedHeroPowers || [],
    units: new Map(unitsOf(player).map(unit => {
      const el = unitElement(unit.id)
      return [unit.id, { unit, place: el && restingPlace(el) }]
    })),
  }
}

/** A number, unless this wound has already shown one. */
function number(place, amount, kind) {
  if (!amount || combatFX.marked(place.x, place.y, kind)) return false
  combatFX.floatNumber(place.x, place.y - place.h * 0.15, amount, kind)
  return true
}

function compare(state, before, now) {
  const struck = performance.now() - combatFX.struck < 600 // the last blow caused this
  const [mine, theirs] = PLAYERS.map(key => state[key])
  const lastWords = PLAYERS.some(key => [...before[key].units.values()].some(({ unit }) => !now[key].units.has(unit.id) && unit.effects?.some(e => e.type === 'DEATHRATTLE')))

  PLAYERS.forEach((key, side) => {
    const was = before[key], is = now[key], player = side ? theirs : mine
    const otherKey = PLAYERS[1 - side]
    const hero = heroPlace(key)

    // Powers without a target (the others fly from the hero, with AnimationLayer)
    const powers = is.used.filter(id => !was.used.includes(id)).map(id => player.heroPowers?.find(p => p.id === id)?.effect)
    for (const effect of powers) {
      if (effect === 'draw' && hero) combatFX.play('draw', hero.x, hero.y)
      if (effect === 'mana_boost' && hero) combatFX.play('mana', hero.x, hero.y)
      if (effect === 'draw_from_graveyard' && hero) combatFX.play('revive', hero.x, hero.y, { at: 0.75 })
      if (effect === 'drain' && hero) combatFX.play('drain', hero.x, hero.y)
      if (effect === 'charge_melee') {
        player.field.melee.forEach((unit, i) => {
          const place = is.units.get(unit.id)?.place
          if (place) combatFX.play('rush', place.x, place.y + place.h * 0.3, { delay: i * 0.06 })
        })
      }
      if (effect === 'damage_all_enemies') {
        ;[...before[otherKey].units.values()].forEach(({ place }, i) => {
          if (place) combatFX.play('storm', place.x, place.y + place.h * 0.35, { at: 0.86, delay: i * 0.07 })
        })
      }
    }
    // A wound with no blow of its own: last words, or the units hit by a card as it comes in.
    // The storm of the other side has already been drawn over each of them.
    const enemy = side ? mine : theirs
    const enemyStorm = now[otherKey].used.some(id => !before[otherKey].used.includes(id) && enemy.heroPowers?.find(p => p.id === id)?.effect === 'damage_all_enemies')
    const wound = (place) => combatFX.play(lastWords ? 'curse' : 'hit', place.x, place.y)

    // Who left the field
    for (const [id, { unit, place }] of was.units) {
      if (is.units.has(id) || !place) continue
      combatFX.death(place.x, place.y)
      if (unit.effects?.some(e => e.type === 'DEATHRATTLE')) combatFX.play('curse', place.x, place.y, { delay: 0.3 })
    }

    // Who came in, and what it brought
    let arrivals = 0
    for (const [id, { unit, place }] of is.units) {
      if (was.units.has(id) || !place) continue
      const delay = arrivals++ * 0.08
      combatFX.play('summon', place.x, place.y + place.h * 0.42, { at: 0.75, delay })
      if (isLegendary(unit)) combatFX.legendaryReveal(place.x, place.y)
      else combatFX.play(key === 'player1' || id.startsWith('p1_') ? 'cast-luz' : 'cast-trevas', place.x, place.y, { delay: delay + 0.05 })
      if (has(unit, 'TAUNT')) combatFX.play('shield', place.x, place.y, { delay: delay + 0.35 })
      if (has(unit, 'IMMUNE_FIRST_TURN')) combatFX.play('ward', place.x, place.y, { delay: delay + 0.45 })
      if (unit.canAttack) combatFX.play('rush', place.x, place.y + place.h * 0.3, { delay: delay + 0.25 })
      if (has(unit, 'DRAW_CARD') && hero) combatFX.play('draw', hero.x, hero.y, { delay: delay + 0.4 })
    }

    // Who is still there, and how it changed
    for (const [id, { unit, place }] of is.units) {
      const old = was.units.get(id)?.unit
      if (!old || !place) continue
      const life = unit.defense - old.defense
      const stronger = (unit.attack || 0) > (old.attack || 0) || (unit.healValue || 0) > (old.healValue || 0)
      if (stronger) combatFX.play('buff', place.x, place.y)
      if (life < 0 && number(place, -life, 'damage') && !enemyStorm) wound(place)
      if (life > 0 && !stronger && number(place, life, 'heal')) combatFX.play('heal', place.x, place.y + place.h * 0.2, { at: 0.8 })
    }

    // The hero
    if (!hero) return
    const armor = is.armor - was.armor
    if (armor > 0) {
      combatFX.play('shield', hero.x, hero.y)
      number(hero, armor, 'armor')
    }
    const life = is.hp - was.hp
    if (life < 0 && number(hero, -life, 'damage')) {
      if (powers.length === 0 && now[otherKey].used.length > before[otherKey].used.length) combatFX.play('curse', hero.x, hero.y)
      else if (!struck) combatFX.play('hit', hero.x, hero.y)
    }
    if (life > 0 && number(hero, life, 'heal')) {
      combatFX.play(struck || powers.includes('drain') ? 'drain' : 'heal', hero.x, hero.y + (struck ? 0 : hero.h * 0.2), { at: struck ? 0.5 : 0.8 })
    }
  })
}

export default function useBoardFX(state) {
  const { player1, player2, gameOver, gameId } = state
  const previous = useRef(null)

  useLayoutEffect(() => {
    const now = { gameId, player1: snapshot(player1), player2: snapshot(player2) }
    const before = previous.current
    previous.current = now
    if (!before || before.gameId !== gameId || gameOver) return
    compare(state, before, now)
    // Only the board matters: the rest of the state changes too often
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [player1, player2, gameOver, gameId])
}
