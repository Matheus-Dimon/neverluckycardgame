import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLanguage } from '../context/LanguageContext'
import { combatFX } from '../vfx/combat.js'
import { spellFX } from '../components/SpellFX.js'
import { heroOf } from '../utils/constants.js'
import { SNEEZE_AT, reducedMotion, sneeze } from '../utils/heroMotion.js'
import { strongest, unitsOf } from '../utils/rules.js'
import { answerIn, awayFor, land } from '../utils/combatAnimation.js'
import { schoolOfPower, schoolOfSpell } from '../utils/soundContext.js'
import { materialOf } from '../vfx/traits.js'
import { holograms } from '../holograms/index.js'
import { cueOf, paramOf } from '../choreography/cues/index.js'
import { director } from '../choreography/director.js'
import { deathOf } from '../choreography/causes.js'
import { laneCard, places } from '../choreography/places.js'
import { presenter } from '../choreography/presenter.js'
import { AREA_LANDS, ENTRY_LANDS, POWER_LANDS, areaMagic, arrivalMagic, castMagic, harms, playedOf, powerMagic, triggerMagic } from './boardMagic.js'

/*
 * The animations of everything that changes on the board, in every mode. Like useMatchSounds, it
 * compares the board with how it was: the blow itself is drawn by AnimationLayer, and here comes
 * what follows from it (the counterattack, deaths, last words, lifesteal), the cards that enter
 * and the magic that has no target (what each looks like: boardMagic.js). A wound that already has its number is not shown again.
 */

const PLAYERS = ['player1', 'player2']
const SNEEZE_POWER = heroOf('MAGE').power.id
/** When the sneeze reaches the enemy units, in seconds. */
const SNEEZE_LANDS = cueOf('power.sneeze').impactMs / 1000
/** How long an arriving card takes to reach its place (BattlefieldLane), in seconds. */
const LANDING = paramOf('entry.land', 'landing') / 1000
/** The powers drawn here, not by AnimationLayer. */
const UNTARGETED = ['draw', 'mana_boost', 'draw_from_graveyard', 'revive_last', 'drain', 'charge_melee', 'damage_all_enemies', 'armor', 'max_mana',
  'face', 'fortify', 'ready', 'freeze_strongest', 'heal_all', 'weaken_all', 'shield_all', 'raise']
/** Everything a power does: its own effect and what comes with it (the specials). */
const effectsOf = (power) => power ? [power.effect, ...(power.then || []).map(step => step.effect)] : []
const has = (unit, effect) => unit.effects?.some(e => e.effect === effect)
const isLegendary = (unit) => unit.rarity?.toLowerCase() === 'legendary'

/** The same place, at the middle of the figure that stands there, when there is one: what heals or wounds it goes round its body. */
const bodyPlace = (id, place) => ({ ...place, ...holograms.bodyOf(`card:${id}`) })

function snapshot(player) {
  return {
    hp: player.hp,
    armor: player.armor || 0,
    used: player.usedHeroPowers || [],
    hand: new Set((player.hand || []).map(card => card.id)),
    units: new Map(unitsOf(player).map(unit => [unit.id, { unit, place: places.unit(unit.id) }])),
  }
}

/** A number, unless this wound has already shown one. key: the target ('card:<id>', 'hero:<key>'). */
function number(place, amount, kind, key, delay = 0) {
  if (!amount || combatFX.marked(place.x, place.y, kind, 900, key)) return false
  combatFX.floatNumber(place.x, place.y - place.h * 0.15, amount, kind, { key, counted: true, delay })
  return true
}

/** The area spells, each in its own shape, over whoever was there when it was cast. */
function areaSpell(spell, effect, before, field) {
  const enemy = PLAYERS.find(key => key !== spell.player)
  const there = (key, lane) => [...before[key].units.values()].filter(({ unit, place }) => place && (!lane || unit.type.lane === lane)).map(({ place }) => place)
  const lands = AREA_LANDS[effect]
  // The hologram of whoever cast it strikes the pose towards the lanes it falls on: it is not thrown, it comes from where it should
  const struckLanes = effect === 'SPELL_DAMAGE_RANGED' ? ['ranged'] : effect === 'SPELL_DAMAGE_MELEE' ? ['melee'] : ['melee', 'ranged']
  holograms.cast({ key: spell.player, school: schoolOfSpell(spell.cardId), to: struckLanes.map(lane => places.lane(enemy, lane)).filter(Boolean), duration: lands * 1000 })
  // Where it is about to fall shows before it does (the mist falls on both sides)
  const color = effect === 'SPELL_DAMAGE_EVERYONE' ? 0x5c8a22 : spell.effects.includes('SPELL_FREEZE_ALL') ? 0x5b7c99 : 0x7a1c18
  for (const key of effect === 'SPELL_DAMAGE_EVERYONE' ? PLAYERS : [enemy]) {
    for (const lane of struckLanes) {
      const box = places.lane(key, lane)
      if (box) spellFX.telegraph(box, color, lands)
    }
  }
  later(lands, () => combatFX.shake(effect === 'SPELL_DAMAGE_EVERYONE' ? 8 : 10, Math.PI / 2))
  const foes = there(enemy, struckLanes.length === 1 ? struckLanes[0] : null)
  const all = effect === 'SPELL_DAMAGE_EVERYONE' ? [...foes, ...there(spell.player)] : foes
  // Each as what it is; one nobody has drawn yet still bursts on whom it hits
  if (!castMagic(spell.cardId.slice(0, 6), { ...field, foes, all, foeBox: places.lane(enemy, struckLanes.length === 1 ? struckLanes[0] : undefined), d: lands })) {
    all.forEach((p, i) => combatFX.play('explosion', p.x, p.y, { delay: lands + i * 0.04, size: p.h }))
  }
}

/** A unit's card reaches its place, `delay` seconds from now: it squashes with the weight of its cost. */
function landOn(place, unit, { side, delay = 0 }) {
  const { id, mana = 0 } = unit
  later(delay, () => land(laneCard(id), Math.min(1, 0.45 + mana * 0.08)))
  combatFX.arrive(place, { mana, legendary: isLegendary(unit), faction: side === 'player1' || id.startsWith('p1_') ? 'luz' : 'trevas', delay })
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
 * from the blow it struck, when it died striking; what kills it may take longer to land. Returns when, in seconds, it has fallen.
 */
function fall(id, unit, place, wait = 0) {
  const death = deathOf(id, wait * 1000)
  wait = death.wait / 1000
  const scene = { id, key: `card:${id}`, place, card: unit, angle: death.angle }
  later(wait, () => director.play(death.cue, scene))
  return wait + (reducedMotion() ? 0 : (cueOf(death.cue).params?.crumbleAt ?? cueOf(death.cue).totalMs * 0.5) / 1000)
}

/** A score without a target, played where the hero stands. */
function castAt(key, id, school) {
  const at = places.hero(key)
  if (!at || !cueOf(id) || cueOf(id).id !== id) return
  const place = { x: at.x, y: at.y, h: at.h, w: at.h }
  director.play(id, { from: place, to: place, ends: [{ at: place, h: at.h, key: `hero:${key}` }], caster: key, school, damage: 0, angle: -Math.PI / 2 })
}

const placesOf = (list) => list.map(({ place }) => place).filter(Boolean)
/** The field as one side sees it, for its magic: who was before it, who is beside it, who came with it (places). */
function fieldOf(key, state, before, now) {
  const other = PLAYERS.find(k => k !== key), on = PLAYERS.map(k => before[k].units)
  const mine = [...now[key].units.values()], isNew = ({ unit }) => !on.some(units => units.has(unit.id))
  const foes = [...before[other].units.values()], held = strongest({ field: { melee: foes.map(f => f.unit), ranged: [] } })
  return {
    key, foes: placesOf(foes), own: placesOf(mine.filter(one => !isNew(one))), came: placesOf(mine.filter(isNew)),
    all: placesOf(PLAYERS.flatMap(k => [...before[k].units.values()])), strongest: held && foes.find(f => f.unit === held)?.place,
    caster: places.hero(key), rival: places.hero(other), foeBox: places.lane(other), ownBox: places.lane(key),
  }
}

function compare(state, before, now) {
  const struck = performance.now() - combatFX.struck < 600 // the last blow caused this
  const [mine, theirs] = PLAYERS.map(key => state[key])
  // A unit that changed sides (SPELL_STEAL) neither fell nor came from a hand
  const onField = (board, id) => PLAYERS.some(key => board[key].units.has(id))
  const lastWords = PLAYERS.some(key => [...before[key].units.values()].some(({ unit }) => !onField(now, unit.id) && unit.effects?.some(e => e.type === 'DEATHRATTLE')))

  const spell = state.lastSpell?.n !== before.spell ? state.lastSpell : null
  const area = spell?.effects.find(effect => AREA_LANDS[effect] && !['SPELL_DESTROY_ALL', 'SPELL_JUDGE'].includes(effect))
  if (area) areaSpell(spell, area, before, fieldOf(spell.player, state, before, now))
  // A spell with no target: the hero casts it where they stand (one that flew has its gesture already)
  else if (spell) {
    holograms.cast({ key: spell.player, school: schoolOfSpell(spell.cardId), duration: cueOf('spell.untargeted').impactMs })
    if (!spell.targetCardId && !spell.targetIsHero) castMagic(spell.cardId.slice(0, 6), fieldOf(spell.player, state, before, now))
  }
  // Its circle, its acts and the hero's line (an aimed one had them on its way: AnimationLayer)
  if (spell && !spell.targetCardId && !spell.targetIsHero) castAt(spell.player, `spell.${schoolOfSpell(spell.cardId)}.cast`, schoolOfSpell(spell.cardId))

  // Whoever sings at each spell, and whoever has something to do as its turn begins
  for (const key of PLAYERS) {
    const kind = spell?.player === key ? 'VERSE' : now.turn !== before.turn && now.turn === PLAYERS.indexOf(key) + 1 ? 'TURN' : null
    if (kind) for (const [id, { unit, place }] of now[key].units) if (before[key].units.has(id)) triggerMagic(unit, place, kind)
  }

  PLAYERS.forEach((key, side) => {
    const was = before[key], is = now[key], player = side ? theirs : mine
    const otherKey = PLAYERS[1 - side]
    const hero = places.hero(key)

    // Powers without a target (the others fly from the hero, with AnimationLayer)
    const spent = is.used.filter(id => !was.used.includes(id)).map(id => player.heroPowers?.find(p => p.id === id))
    const primary = spent.map(power => power?.effect)
    const powers = spent.flatMap(effectsOf)
    const magic = spent.filter(power => power && !power.requiresTarget && powerMagic(power.id, fieldOf(key, state, before, now))).length > 0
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
      if (effect === 'charge_melee' && !magic) {
        player.field.melee.forEach((unit, i) => {
          const place = is.units.get(unit.id)?.place
          if (place) combatFX.play('rush', place.x, place.y + place.h * 0.3, { delay: i * 0.06, size: place.h })
        })
      }
      if ((effect === 'ready' || effect === 'fortify') && !magic) {
        ;[...is.units.values()].forEach(({ place }, i) => {
          if (!place) return
          if (effect === 'ready') combatFX.play('rush', place.x, place.y + place.h * 0.3, { delay: i * 0.05, size: place.h })
          else combatFX.play('shield', place.x, place.y, { delay: i * 0.05, size: place.h })
        })
      }
      if (effect === 'freeze_strongest' && !magic) {
        const foes = before[otherKey].units
        const held = strongest({ field: { melee: [...foes.values()].map(f => f.unit), ranged: [] } })
        const to = held && foes.get(held.id)?.place
        if (to) combatFX.play('frost', to.x, to.y, { size: to.h })
      }
      if (effect === 'face' && hero && primary.includes('face') && !magic && !reducedMotion()) {
        const foe = places.hero(otherKey)
        if (foe) combatFX.projectile(hero, foe, 'fireball', 380, null, { size: foe.h, weapon: holograms.weaponOf(key) })
      }
      if (effect === 'damage_all_enemies') {
        const sneezed = is.used.includes(SNEEZE_POWER) && !was.used.includes(SNEEZE_POWER) && !reducedMotion()
        const start = sneezed ? SNEEZE_LANDS : 0
        if (sneezed && hero) combatFX.play('zap', hero.x, hero.y, { delay: SNEEZE_AT / 1000, size: hero.h })
        // The mage's sneeze is a spray of sparks; the others come from where they should
        const struckHere = placesOf([...before[otherKey].units.values()])
        const own = spent.find(power => effectsOf(power).includes('damage_all_enemies'))
        if (!sneezed && areaMagic(own?.id, struckHere, { box: places.lane(otherKey) })) { later(POWER_LANDS, () => combatFX.shake(11, Math.PI / 2)); continue }
        struckHere.forEach((place, i) => {
          if (sneezed && hero) later(SNEEZE_AT / 1000 + i * 0.03, () => {
            const weapon = holograms.weaponOf(key) // (a giant staff lets it go itself)
            combatFX.projectile((weapon && holograms.cueOf(`hero:${key}`)?.hand) || hero, place, 'spark', 450, null, { school: 'lightning', size: place.h, weapon })
          })
          combatFX.play('storm', place.x, place.y, { delay: start + i * 0.07, size: place.h })
          spellFX.impact(key, place.x, place.y, { scale: 0.6, delay: start + i * 0.07 })
        })
      }
    }
    // A wound with no blow of its own: last words, or the units hit by a card as it comes in.
    // The storm of the other side has already been drawn over each of them.
    const enemy = side ? mine : theirs
    const enemyStorm = now[otherKey].used.some(id => !before[otherKey].used.includes(id) && effectsOf(enemy.heroPowers?.find(p => p.id === id)).includes('damage_all_enemies'))
    const newIn = (k) => [...now[k].units.values()].map(({ unit }) => unit).filter(unit => !onField(before, unit.id))
    const playedBy = (k) => playedOf(newIn(k), before[k].hand, state.isMultiplayer && k === 'player2')
    // Every wound shows as what gave it lands
    const lands = area ? AREA_LANDS[area] : enemyStorm ? POWER_LANDS : harms(playedBy(otherKey)) ? ENTRY_LANDS : 0
    const areaAt = reducedMotion() ? 0 : lands
    // Zebedelfo's sneeze: its wounds show when it lands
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
    // Raised or reborn units do not do it again: only the one that came from the hand
    const played = playedBy(key)?.id
    // Whose life its coming, a spell or a power has just given back: that light is theirs already
    const healedHere = [...is.units.values()].filter(({ unit, place }) => place && was.units.has(unit.id) && unit.defense > was.units.get(unit.id).unit.defense).map(({ place }) => place)
    if (hero && is.hp > was.hp) healedHere.push(hero)
    const cures = !!played && [...is.units.values()].some(({ unit }) => unit.id === played && (has(unit, 'HEAL_TARGET') || has(unit, 'HEAL_ALL_ALLIES')))
    const drains = !!played && [...is.units.values()].some(({ unit }) => unit.id === played && has(unit, 'DRAIN_ENEMY_HERO'))
    const curedAt = reducedMotion() ? 0 : cures ? LANDING + 0.24 : drains ? ENTRY_LANDS + 0.35 : 0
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
      if (!presenter.current) landOn(place, unit, { side: key, delay: landing }) // (the engine's figures land by themselves)
      const field = fieldOf(key, state, before, now)
      arrivalMagic(unit, place, landing, id === played, { ...field, came: field.came.filter(one => one !== place), healed: healedHere })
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
      // The one that struck in person takes the answer as whoever it struck gives it, or as it gets back to its place
      const back = answerIn(id) / 1000
      if (life < 0 && number(place, -life, 'damage', `card:${id}`, Math.max(sneezedAt || areaAt, back)) && !enemyStorm && !area) wound(place, Math.max(areaAt, back), id)
      if (life > 0 && !stronger && number(place, life, 'heal', `card:${id}`, curedAt) && !cures) { const at = bodyPlace(id, place); combatFX.play('heal', at.x, at.y, { size: place.h }) }
    }

    // The hero
    if (!hero) return
    const armor = is.armor - was.armor
    if (armor > 0) {
      combatFX.play('shield', hero.x, hero.y, { size: hero.h })
      number(hero, armor, 'armor', `hero:${key}`)
    }
    const life = is.hp - was.hp
    const heroAt = struck ? 0 : areaAt
    if (life < 0 && !struck) heroAt ? later(heroAt, () => holograms.hurt(key)) : holograms.hurt(key)
    if (life < 0 && number(hero, -life, 'damage', `hero:${key}`, heroAt)) {
      if (powers.length === 0 && !areaAt && now[otherKey].used.length > before[otherKey].used.length) combatFX.play('curse', hero.x, hero.y, { size: hero.h })
      else if (!struck) later(heroAt, () => combatFX.impact(hero.x, hero.y, 'strike', hero.h, { blow: 'blunt', angle: -Math.PI / 2, material: 'armor' }))
    }
    if (life > 0 && number(hero, life, 'heal', `hero:${key}`, curedAt) && !cures) {
      combatFX.play(struck || drains || powers.includes('drain') ? 'drain' : 'heal', hero.x, hero.y, { size: hero.h, delay: curedAt })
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
  const at = places.middle()
  if (!at) return
  const plate = document.createElement('div')
  plate.className = `turn-banner ${mine ? 'is-mine' : 'is-theirs'}`
  plate.setAttribute('aria-hidden', 'true') // the match log already tells it
  plate.textContent = text
  plate.style.left = `${at.x}px`
  plate.style.top = `${at.y}px`
  document.body.appendChild(plate)
  later(1.3, () => plate.remove())
}

/** The finishing blow, on the hero who fell, seen before the result covers the field (game-over.css). */
function finale(winner) {
  const loser = winner === 'player1' ? 'player2' : 'player1'
  const hero = places.hero(loser)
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
    const now = { gameId, turn, over: gameOver, spell: state.lastSpell?.n, player1: snapshot(player1), player2: snapshot(player2) }
    const before = previous.current
    previous.current = now
    if (!before || before.gameId !== gameId || before.over) return
    // The engine knows where everybody is now, who has just fallen too: the field may have been framed again since the last state
    if (presenter.current) for (const key of PLAYERS) for (const [id, one] of before[key].units) one.place = places.unit(id) || one.place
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
