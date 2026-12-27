import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLanguage } from '../context/LanguageContext'
import { combatFX } from '../components/CombatFX.jsx'
import { spellFX } from '../components/SpellFX.js'
import { heroOf } from '../utils/constants.js'
import { SNEEZE_AT, reducedMotion, sneeze } from '../utils/heroMotion.js'
import { strongest, unitsOf } from '../utils/rules.js'
import { awayFor, heroSpot, land } from '../utils/combatAnimation.js'
import { schoolOfPower, schoolOfSpell } from '../utils/soundContext.js'
import { materialOf } from '../vfx/traits.js'
import { holograms } from '../holograms/index.js'
import { cueOf, paramOf } from '../choreography/cues/index.js'
import { director } from '../choreography/director.js'
import { deathOf } from '../choreography/causes.js'

/*
 * The animations of everything that changes on the board, in every mode. Like useMatchSounds, it
 * compares the board with how it was: the blow itself is drawn by AnimationLayer, and here comes
 * what follows from it (the counterattack, deaths, last words, lifesteal), the cards that enter
 * and the powers that have no target. A wound that already has its number is not shown again.
 */

const PLAYERS = ['player1', 'player2']
const SNEEZE_POWER = heroOf('MAGE').power.id
/** When the sneeze reaches the enemy units, in seconds. */
const SNEEZE_LANDS = cueOf('power.sneeze').impactMs / 1000
/** How long an arriving card takes to reach its place (BattlefieldLane), in seconds. */
const LANDING = paramOf('entry.land', 'landing') / 1000
/** The powers drawn here, not by AnimationLayer. */
const UNTARGETED = ['draw', 'mana_boost', 'draw_from_graveyard', 'revive_last', 'drain', 'charge_melee', 'damage_all_enemies', 'armor', 'max_mana',
  'face', 'fortify', 'ready', 'freeze_strongest']
/** Everything a power does: its own effect and what comes with it (the specials). */
const effectsOf = (power) => power ? [power.effect, ...(power.then || []).map(step => step.effect)] : []
const has = (unit, effect) => unit.effects?.some(e => e.effect === effect)
const isLegendary = (unit) => unit.rarity?.toLowerCase() === 'legendary'

/** When each area spell reaches whom it hits, in seconds: its wounds show then. */
const AREA_LANDS = Object.fromEntries(Object.entries({ SPELL_DAMAGE_RANGED: 'ranged', SPELL_DAMAGE_MELEE: 'melee', SPELL_DAMAGE_EVERYONE: 'everyone', SPELL_DAMAGE_ALL: 'all' })
  .map(([effect, shape]) => [effect, cueOf(`spell.area-${shape}`).impactMs / 1000]))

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
/** The same place, at the middle of the figure that stands there, when there is one: what heals or wounds it goes round its body. */
const bodyPlace = (id, place) => ({ ...place, ...holograms.bodyOf(`card:${id}`) })
const heroPlace = (key) => {
  const el = heroSpot(key)
  return el ? middle(el.getBoundingClientRect()) : null
}

function snapshot(player) {
  return {
    hp: player.hp,
    armor: player.armor || 0,
    used: player.usedHeroPowers || [],
    hand: new Set((player.hand || []).map(card => card.id)),
    units: new Map(unitsOf(player).map(unit => {
      const el = unitElement(unit.id)
      return [unit.id, { unit, place: el && restingPlace(el) }]
    })),
  }
}

/** A number, unless this wound has already shown one. key: the target ('card:<id>', 'hero:<key>'). */
function number(place, amount, kind, key, delay = 0) {
  if (!amount || combatFX.marked(place.x, place.y, kind, 900, key)) return false
  combatFX.floatNumber(place.x, place.y - place.h * 0.15, amount, kind, { key, counted: true, delay })
  return true
}

/** The part of the screen a lane takes, or (no lane) both lanes of a side. */
function laneBox(key, lane) {
  const rects = [...document.querySelectorAll(`.lane[data-player="${key}"]${lane ? `[data-lane="${lane}"]` : ''}`)].map(el => el.getBoundingClientRect())
  if (!rects.length) return null
  const left = Math.min(...rects.map(r => r.left)), right = Math.max(...rects.map(r => r.right))
  const top = Math.min(...rects.map(r => r.top)), bottom = Math.max(...rects.map(r => r.bottom))
  return { x: (left + right) / 2, y: (top + bottom) / 2, w: right - left, h: bottom - top }
}

/** The area spells, each in its own shape, over whoever was there when it was cast. */
function areaSpell(spell, effect, before) {
  const enemy = PLAYERS.find(key => key !== spell.player)
  const there = (key, lane) => [...before[key].units.values()].filter(({ unit, place }) => place && (!lane || unit.type.lane === lane)).map(({ place }) => place)
  const lands = AREA_LANDS[effect]
  // The hologram of whoever cast it strikes the pose and throws it at the lanes it falls on
  const struckLanes = effect === 'SPELL_DAMAGE_RANGED' ? ['ranged'] : effect === 'SPELL_DAMAGE_MELEE' ? ['melee'] : ['melee', 'ranged']
  holograms.cast({ key: spell.player, school: schoolOfSpell(spell.cardId), to: struckLanes.map(lane => laneBox(enemy, lane)).filter(Boolean), duration: lands * 1000, flies: true })
  // Where it is about to fall shows before it does (the mist falls on both sides)
  const color = effect === 'SPELL_DAMAGE_EVERYONE' ? 0x5c8a22 : spell.effects.includes('SPELL_FREEZE_ALL') ? 0x5b7c99 : 0x7a1c18
  for (const key of effect === 'SPELL_DAMAGE_EVERYONE' ? PLAYERS : [enemy]) {
    for (const lane of struckLanes) {
      const box = laneBox(key, lane)
      if (box) spellFX.telegraph(box, color, lands)
    }
  }
  later(lands, () => combatFX.shake(effect === 'SPELL_DAMAGE_EVERYONE' ? 8 : 10, Math.PI / 2))
  const school = schoolOfSpell(spell.cardId)
  if (effect === 'SPELL_DAMAGE_RANGED') {
    const box = laneBox(enemy, 'ranged')
    if (!box) return
    spellFX.rain(box)
    // Two arrows for each one hit, and a few on the empty ground
    const marks = there(enemy, 'ranged').flatMap(p => [p, { ...p, x: p.x + p.h * 0.16 }])
    for (let i = 0; i < 4; i++) marks.push({ x: box.x + box.w * (i / 3 - 0.5) * 0.8, y: box.y + box.h * 0.2 })
    if (!reducedMotion()) marks.forEach((to, i) => later((i % 5) * 0.04, () => combatFX.projectile({ x: to.x - 110, y: to.y - 320 }, to, 'arrow', 400, null, { size: to.h || box.h, plain: true })))
    for (const p of there(enemy, 'ranged')) later(lands, () => combatFX.impact(p.x, p.y, 'strike', p.h, { blow: 'arrow', angle: 1.25, damage: 3 }))
  } else if (effect === 'SPELL_DAMAGE_MELEE') {
    const places = there(enemy, 'melee'), box = laneBox(enemy, 'melee')
    const spots = places.length ? places : box ? [-0.25, 0, 0.25].map(k => ({ x: box.x + box.w * k, y: box.y, h: box.h * 0.8 })) : []
    spots.forEach((p, i) => {
      // the earth breaks where the hands come out of it
      combatFX.play('hands', p.x, p.y + p.h * 0.5, { at: 0.94, delay: i * 0.04, size: p.h })
      spellFX.rubble({ x: p.x, y: p.y + p.h * 0.36, w: p.h * 0.6, h: p.h * 0.3 }, { delay: i * 0.04 + 0.08 })
    })
  } else if (effect === 'SPELL_DAMAGE_EVERYONE') {
    for (const key of PLAYERS) {
      const box = laneBox(key)
      if (box) spellFX.mist(box)
      there(key).forEach((p, i) => combatFX.play('poison', p.x, p.y, { delay: lands + i * 0.03, size: p.h }))
    }
  } else if (spell.effects.includes('SPELL_FREEZE_ALL')) {
    there(enemy).forEach((p, i) => combatFX.play('frost', p.x, p.y, { delay: lands + i * 0.04, size: p.h }))
  } else {
    // a sun for the holy ones, its own element for the others
    const box = laneBox(enemy)
    const blast = school === 'nature' ? 'poison' : school === 'ice' ? 'frost' : school === 'shadow' ? 'shadow' : school === 'holy' ? 'holy' : 'explosion'
    if (box && school === 'nature') spellFX.mist(box)
    else if (box && (school === 'holy' || school === 'fire')) spellFX.sun(box)
    there(enemy).forEach((p, i) => combatFX.play(blast, p.x, p.y, { delay: lands + i * 0.04, size: p.h }))
  }
}

/** What the cards from 7 mana on bring as they arrive, each in its own shape. The numbers show by themselves. */
function arrivalFX(unit, place, key, before, state, delay) {
  const enemy = PLAYERS.find(k => k !== key), foes = before[enemy].units
  const at = delay + LANDING + 0.1
  if (has(unit, 'STRIKE_STRONGEST') || has(unit, 'DESTROY_STRONGEST')) {
    // Who it fell on: the strongest of those that were there
    const struck = strongest({ field: { melee: [...foes.values()].map(f => f.unit), ranged: [] } })
    const to = struck && foes.get(struck.id)?.place
    if (to && has(unit, 'DESTROY_STRONGEST')) {
      combatFX.play('cast-trevas', to.x, to.y, { delay: at - 0.1, size: to.h })
      combatFX.play('shadow', to.x, to.y, { delay: at + 0.18, size: to.h })
      later(at + 0.18, () => combatFX.shake(14))
    } else if (to) {
      combatFX.play('storm', to.x, to.y, { delay: at, size: to.h })
      later(at, () => combatFX.shake(9))
    }
  }
  if (has(unit, 'DAMAGE_ALL_ENEMIES') && unit.mana >= 6) {
    ;[...foes.values()].forEach((f, i) => f.place && combatFX.play('explosion', f.place.x, f.place.y, { delay: at + i * 0.05, size: f.place.h }))
    later(at, () => combatFX.shake(11))
  }
  if (has(unit, 'FREEZE_ALL_ENEMIES')) [...foes.values()].forEach((f, i) => f.place && combatFX.play('frost', f.place.x, f.place.y, { delay: at + i * 0.05, size: f.place.h }))
  const target = has(unit, 'DAMAGE_ENEMY_HERO') && heroPlace(enemy)
  if (target && !reducedMotion()) later(at, () => combatFX.projectile(place, target, 'fireball', 380, null, { size: target.h }))
  const own = heroPlace(key)
  if (own && has(unit, 'GAIN_ARMOR')) combatFX.play('ward', own.x, own.y, { delay: at, size: own.h })
  if (has(unit, 'RAISE_FALLEN')) {
    for (const other of unitsOf(state[key])) {
      const risen = other.id !== unit.id && !before[key].units.has(other.id) && unitElement(other.id)
      if (!risen) continue
      const there = restingPlace(risen)
      combatFX.play('revive', there.x, there.y, { delay: at, size: there.h })
      combatFX.play('hands', there.x, there.y + there.h * 0.5, { at: 0.94, delay: at, size: there.h })
    }
  }
}

/** The last words that are more than a curse: the fall shakes the ground, or it stands up again. */
function lastWordsFX(unit, place, key, before) {
  const enemy = PLAYERS.find(k => k !== key)
  if (has(unit, 'DEATH_DAMAGE_ALL')) {
    combatFX.play('explosion', place.x, place.y, { delay: 0.2, size: place.h })
    ;[...before[enemy].units.values()].forEach((f, i) => f.place && combatFX.play('curse', f.place.x, f.place.y, { delay: 0.3 + i * 0.05, size: f.place.h }))
    later(0.2, () => combatFX.shake(14))
  }
  if (has(unit, 'DEATH_REBORN')) combatFX.play('revive', place.x, place.y, { delay: 0.35, size: place.h })
}

/**
 * The unit dies where it fell, as its death score says (causes.js decides which, once, as its card
 * starts to leave, and BattlefieldLane keeps the card for that long). wait: seconds until it is back
 * from the blow it struck, when it died striking. Returns when, in seconds, it has fallen.
 */
function fall(id, unit, place, wait = 0) {
  const death = deathOf(id, wait * 1000)
  const scene = { id, key: `card:${id}`, place, card: unit, angle: death.angle }
  later(wait, () => director.play(death.cue, scene))
  return wait + (reducedMotion() ? 0 : (cueOf(death.cue).params?.crumbleAt ?? cueOf(death.cue).totalMs * 0.5) / 1000)
}

/** A score without a target, played where the hero stands. */
function castAt(key, id, school) {
  const at = heroPlace(key)
  if (!at || !cueOf(id) || cueOf(id).id !== id) return
  const place = { x: at.x, y: at.y, h: at.h, w: at.h }
  director.play(id, { from: place, to: place, ends: [{ at: place, h: at.h, key: `hero:${key}` }], caster: key, school, damage: 0, angle: -Math.PI / 2 })
}

function compare(state, before, now) {
  const struck = performance.now() - combatFX.struck < 600 // the last blow caused this
  const [mine, theirs] = PLAYERS.map(key => state[key])
  // A unit that changed sides (SPELL_STEAL) neither fell nor came from a hand
  const onField = (board, id) => PLAYERS.some(key => board[key].units.has(id))
  const lastWords = PLAYERS.some(key => [...before[key].units.values()].some(({ unit }) => !onField(now, unit.id) && unit.effects?.some(e => e.type === 'DEATHRATTLE')))

  const spell = state.lastSpell?.n !== before.spell ? state.lastSpell : null
  if (spell?.effects.includes('SPELL_DESTROY_ALL')) {
    PLAYERS.flatMap(key => [...before[key].units.values()]).forEach((u, i) => u.place && combatFX.play('storm', u.place.x, u.place.y, { delay: i * 0.035, size: u.place.h }))
  }
  const area = spell?.effects.find(effect => AREA_LANDS[effect])
  if (area) areaSpell(spell, area, before)
  // A spell with no target: the hero casts it where they stand (one that flew has its gesture already)
  else if (spell) holograms.cast({ key: spell.player, school: schoolOfSpell(spell.cardId), duration: cueOf('spell.untargeted').impactMs })
  // Its circle, its acts and the hero's line (an aimed one had them on its way: AnimationLayer)
  if (spell && !spell.targetCardId && !spell.targetIsHero) castAt(spell.player, `spell.${schoolOfSpell(spell.cardId)}.cast`, schoolOfSpell(spell.cardId))

  PLAYERS.forEach((key, side) => {
    const was = before[key], is = now[key], player = side ? theirs : mine
    const otherKey = PLAYERS[1 - side]
    const hero = heroPlace(key)

    // Powers without a target (the others fly from the hero, with AnimationLayer)
    const spent = is.used.filter(id => !was.used.includes(id)).map(id => player.heroPowers?.find(p => p.id === id))
    const primary = spent.map(power => power?.effect)
    const powers = spent.flatMap(effectsOf)
    const cast = primary.find(effect => UNTARGETED.includes(effect))
    const castPower = spent.find(power => power?.effect === cast)
    const shown = cast && holograms.cast({ key, school: schoolOfPower(cast, castPower?.id), duration: cueOf('power.untargeted').impactMs, heal: cast === 'armor' }) !== null
    // A power without a target: the acts of its school at the hero, and the hero's line
    if (cast && castPower?.id) castAt(key, `power.${schoolOfPower(cast, castPower.id)}-cast`, schoolOfPower(cast, castPower.id))
    if (!shown && is.used.includes(SNEEZE_POWER) && !was.used.includes(SNEEZE_POWER)) sneeze(key)
    for (const effect of powers) {
      // The light of the hero's look, for the powers that have no target (the others: AnimationLayer)
      if (hero && UNTARGETED.includes(effect) && primary.includes(effect)) spellFX.aura(key, hero.x, hero.y)
      if (effect === 'draw' && hero) combatFX.play('draw', hero.x, hero.y)
      if ((effect === 'mana_boost' || effect === 'max_mana') && hero) combatFX.play('mana', hero.x, hero.y)
      if (effect === 'max_mana' && hero) combatFX.play('buff', hero.x, hero.y, { delay: 0.25, size: hero.h })
      if ((effect === 'draw_from_graveyard' || effect === 'revive_last') && hero) combatFX.play('revive', hero.x, hero.y, { size: hero.h })
      if (effect === 'drain' && hero) combatFX.play('drain', hero.x, hero.y, { size: hero.h })
      if (effect === 'charge_melee') {
        player.field.melee.forEach((unit, i) => {
          const place = is.units.get(unit.id)?.place
          if (place) combatFX.play('rush', place.x, place.y + place.h * 0.3, { delay: i * 0.06, size: place.h })
        })
      }
      if (effect === 'ready' || effect === 'fortify') {
        ;[...is.units.values()].forEach(({ place }, i) => {
          if (!place) return
          if (effect === 'ready') combatFX.play('rush', place.x, place.y + place.h * 0.3, { delay: i * 0.05, size: place.h })
          else combatFX.play('shield', place.x, place.y, { delay: i * 0.05, size: place.h })
        })
      }
      if (effect === 'freeze_strongest') {
        const foes = before[otherKey].units
        const held = strongest({ field: { melee: [...foes.values()].map(f => f.unit), ranged: [] } })
        const to = held && foes.get(held.id)?.place
        if (to) combatFX.play('frost', to.x, to.y, { size: to.h })
      }
      if (effect === 'face' && hero && primary.includes('face') && !reducedMotion()) {
        const foe = heroPlace(otherKey)
        if (foe) combatFX.projectile(hero, foe, 'fireball', 380, null, { size: foe.h })
      }
      if (effect === 'damage_all_enemies') {
        const sneezed = is.used.includes(SNEEZE_POWER) && !was.used.includes(SNEEZE_POWER) && !reducedMotion()
        const start = sneezed ? SNEEZE_LANDS : 0
        if (sneezed && hero) combatFX.play('zap', hero.x, hero.y, { delay: SNEEZE_AT / 1000, size: hero.h })
        ;[...before[otherKey].units.values()].forEach(({ place }, i) => {
          if (!place) return
          if (sneezed && hero) later(SNEEZE_AT / 1000 + i * 0.03, () => combatFX.projectile(hero, place, 'spark', 450, null, { school: 'lightning', size: place.h }))
          combatFX.play('storm', place.x, place.y, { delay: start + i * 0.07, size: place.h })
          spellFX.impact(key, place.x, place.y, { scale: 0.6, delay: start + i * 0.07 })
        })
      }
    }
    // A wound with no blow of its own: last words, or the units hit by a card as it comes in.
    // The storm of the other side has already been drawn over each of them.
    const enemy = side ? mine : theirs
    const enemyStorm = now[otherKey].used.some(id => !before[otherKey].used.includes(id) && effectsOf(enemy.heroPowers?.find(p => p.id === id)).includes('damage_all_enemies'))
    // Zebedelfo's sneeze: its wounds show when it lands
    const areaAt = area && !reducedMotion() ? AREA_LANDS[area] : 0
    const sneezedAt = now[otherKey].used.includes(SNEEZE_POWER) && !before[otherKey].used.includes(SNEEZE_POWER) && !reducedMotion() ? SNEEZE_LANDS : 0
    // A wound from nowhere: dark when a last word deals it, else a knock that chips what it is made of
    const wound = (place, delay, id) => {
      if (lastWords) combatFX.play('curse', place.x, place.y, { size: place.h * 0.6, delay })
      else later(delay, () => { const at = bodyPlace(id, place); combatFX.impact(at.x, at.y, 'strike', place.h, { blow: 'blunt', angle: -Math.PI / 2, material: materialOf(`card:${id}`) }) })
    }

    // Who left the field
    for (const [id, { unit, place }] of was.units) {
      if (onField(now, id) || !place) continue
      const fallen = fall(id, unit, place, awayFor(id) / 1000)
      // Its last words are heard once it has fallen
      if (unit.effects?.some(e => e.type === 'DEATHRATTLE')) combatFX.play('curse', place.x, place.y, { delay: fallen + 0.2, size: place.h * 0.6 })
      lastWordsFX(unit, place, key, before)
    }

    // Who came in, and what it brought
    let arrivals = 0
    // Raised or reborn units do not do it again: only the one that came from the hand. Online, the
    // opponent's hand is not known: whoever raises the others, else the first that came in
    const entered = [...is.units].filter(([id]) => !onField(before, id))
    const played = (entered.find(([id]) => was.hand.has(id))
      || (state.isMultiplayer && side && (entered.find(([, { unit }]) => has(unit, 'RAISE_FALLEN')) || entered[0])))?.[0]
    for (const [id, { unit, place }] of is.units) {
      if (was.units.has(id) || !place) continue
      // Taken from the other side: no smoke of an arrival, only the hand that pulled it
      if (onField(before, id)) {
        combatFX.play('cast-trevas', place.x, place.y + place.h * 0.4, { delay: 0.15, size: place.h })
        combatFX.play('curse', place.x, place.y, { delay: 0.3, size: place.h })
        continue
      }
      // It reaches its place and settles there, with the weight of its cost: a squash and dust
      const delay = arrivals++ * paramOf('entry.land', 'stagger') / 1000, landing = delay + LANDING
      const heavy = isLegendary(unit) || (unit.mana || 0) >= 5
      later(landing, () => land(unitElement(id), Math.min(1, 0.45 + (unit.mana || 0) * 0.08)))
      spellFX.dust(place.x, place.y + place.h * 0.46, place.h * 0.75, { n: 6 + Math.min(6, unit.mana || 0), delay: landing })
      if (heavy) later(landing, () => combatFX.shake(isLegendary(unit) ? 10 : 6, Math.PI / 2))
      if (isLegendary(unit)) combatFX.legendaryReveal(place.x, place.y, place.h)
      // The seal of its side lies on the floor under it: the portrait of who arrived stays in sight
      else combatFX.play(key === 'player1' || id.startsWith('p1_') ? 'cast-luz' : 'cast-trevas', place.x, place.y + place.h * 0.44, { delay: landing, size: place.h })
      if (has(unit, 'TAUNT')) combatFX.play('shield', place.x, place.y, { delay: landing + 0.2, size: place.h })
      if (has(unit, 'IMMUNE_FIRST_TURN')) combatFX.play('ward', place.x, place.y, { delay: landing + 0.3, size: place.h })
      if (unit.canAttack) combatFX.play('rush', place.x, place.y + place.h * 0.3, { delay: landing + 0.1, size: place.h * 0.6 })
      if (id === played) arrivalFX(unit, place, key, before, state, delay)
      if (has(unit, 'DRAW_CARD') && hero) combatFX.play('draw', hero.x, hero.y, { delay: landing + 0.15 })
    }

    // Who is still there, and how it changed
    for (const [id, { unit, place }] of is.units) {
      const old = was.units.get(id)?.unit
      if (!old || !place) continue
      const life = unit.defense - old.defense
      const stronger = (unit.attack || 0) > (old.attack || 0) || (unit.healValue || 0) > (old.healValue || 0)
      if (stronger) combatFX.play('buff', place.x, place.y, { size: place.h })
      else if ((unit.attack || 0) < (old.attack || 0)) combatFX.play('curse', place.x, place.y, { size: place.h })
      if (has(unit, 'SHIELDED') && !has(old, 'SHIELDED')) combatFX.play('ward', place.x, place.y, { size: place.h })
      // The one that struck in person takes the answer as it gets back to its place
      const back = awayFor(id) / 1000
      if (life < 0 && number(place, -life, 'damage', `card:${id}`, Math.max(sneezedAt || areaAt, back)) && !enemyStorm && !area) wound(place, back, id)
      if (life > 0 && !stronger && number(place, life, 'heal', `card:${id}`)) { const at = bodyPlace(id, place); combatFX.play('heal', at.x, at.y, { size: place.h }) }
    }

    // The hero
    if (!hero) return
    const armor = is.armor - was.armor
    if (armor > 0) {
      combatFX.play('shield', hero.x, hero.y, { size: hero.h })
      number(hero, armor, 'armor', `hero:${key}`)
    }
    const life = is.hp - was.hp
    if (life < 0 && !struck) holograms.hurt(key)
    if (life < 0 && number(hero, -life, 'damage', `hero:${key}`)) {
      if (powers.length === 0 && now[otherKey].used.length > before[otherKey].used.length) combatFX.play('curse', hero.x, hero.y, { size: hero.h })
      else if (!struck) combatFX.impact(hero.x, hero.y, 'strike', hero.h, { blow: 'blunt', angle: -Math.PI / 2, material: 'armor' })
    }
    if (life > 0 && number(hero, life, 'heal', `hero:${key}`)) {
      combatFX.play(struck || powers.includes('drain') ? 'drain' : 'heal', hero.x, hero.y, { size: hero.h })
    }
  })
}

/** Runs fn after that many seconds. */
function later(seconds, fn) {
  setTimeout(fn, seconds * 1000)
}

/** A plate on the divider that says whose turn it is (board.css). It takes no click. */
function announceTurn(mine, text) {
  document.querySelector('.turn-banner')?.remove()
  const divider = document.querySelector('.board-divider')?.getBoundingClientRect()
  if (!divider) return
  const plate = document.createElement('div')
  plate.className = `turn-banner ${mine ? 'is-mine' : 'is-theirs'}`
  plate.setAttribute('aria-hidden', 'true') // the match log already tells it
  plate.textContent = text
  plate.style.left = `${divider.left + divider.width / 2}px`
  plate.style.top = `${divider.top + divider.height / 2}px`
  document.body.appendChild(plate)
  later(1.3, () => plate.remove())
}

/** The finishing blow, on the hero who fell, seen before the result covers the field (game-over.css). */
function finale(winner) {
  const loser = winner === 'player1' ? 'player2' : 'player1'
  const hero = heroPlace(loser)
  if (!hero || reducedMotion()) return
  // Its flash in the colour of who lost: red for the player, gold for the rival
  director.play('death.hero', { side: loser, place: hero, flashColor: loser === 'player1' ? 0x5a0d12 : 0xb78f3d, angle: Math.PI / 2 })
}

export default function useBoardFX(state) {
  const { player1, player2, turn, turnCount, gameOver, gameId } = state
  const { t } = useLanguage()
  const previous = useRef(null)
  const lastTurn = useRef(null)

  useLayoutEffect(() => {
    const now = { gameId, over: gameOver, spell: state.lastSpell?.n, player1: snapshot(player1), player2: snapshot(player2) }
    const before = previous.current
    previous.current = now
    if (!before || before.gameId !== gameId || before.over) return
    compare(state, before, now)
    if (gameOver && state.winner) finale(state.winner)
    // Only the board matters: the rest of the state changes too often
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [player1, player2, gameOver, gameId])

  useEffect(() => {
    const seen = lastTurn.current
    lastTurn.current = { gameId, turn }
    if (!seen || seen.gameId !== gameId || seen.turn === turn || gameOver) return
    announceTurn(turn === 1, t(turn === 1 ? 'gamelog.my_turn' : 'gamelog.their_turn', { turn: turnCount }))
  }, [turn, turnCount, gameId, gameOver, t])
}
