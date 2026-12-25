import { gsap } from 'gsap'
import { unitsOf } from './rules.js'
import { BOW_DRAW, drawBow, headbutt, heroFrame, reducedMotion, targetKey } from './heroMotion.js'
import { holograms } from '../holograms/index.js'
import { schoolOfPower, schoolOfSpell } from './soundContext.js'

/*
 * What a move looks like, whoever makes it. Each function returns the payload of
 * INITIATE_ANIMATION, to be completed with the callbackAction that applies the result.
 */
export const heroElement = (playerKey) => document.querySelector(`[data-hero="${playerKey}"]`)
/** Where a hero stands: their hologram on the altar, when it is there, or their portrait. */
export const heroSpot = (playerKey) => (holograms.hasHero(playerKey) && document.querySelector(`[data-hero-stage="${playerKey}"]`)) || heroElement(playerKey)
const rectOf = (el) => (el.dataset?.hero ? heroSpot(el.dataset.hero) : el).getBoundingClientRect()
export const cardElement = (cardId) => document.querySelector(`[data-card-id="${cardId}"]`)

/*
 * How a card moves when it strikes, readies a shot, is hit or arrives. Only its inner face
 * (.nlc-tilt) moves: the wrapper stays where framer-motion and the board measure it.
 */
const face = (el) => el?.querySelector('.nlc-tilt') || el
const laneCard = (id) => document.querySelector(`.lane-cards [data-card-id="${CSS.escape(id)}"]`)
const middleOf = (rect) => ({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 })

/** The way from one rect to another: unit vector and length. */
function heading(from, to) {
  const a = middleOf(from), b = middleOf(to)
  const length = Math.hypot(b.x - a.x, b.y - a.y) || 1
  return { x: (b.x - a.x) / length, y: (b.y - a.y) / length, length }
}

/** When a shot leaves (ms): it then lands as the damage does (800 ms). An arrow is held long and flies fast. */
const LAUNCH = { arrow: 520, stone: 300, spark: 340, healglow: 340 }
/** How long the hero leans into a power before it flies (ms). */
const CAST_MS = 280

/** ms until a card that went to strike is back home (0: it is home). */
export function awayFor(cardId) {
  const back = Number(laneCard(cardId)?.dataset.backAt) || 0
  return Math.max(0, back - performance.now())
}

/**
 * The card strikes in person: draws back, drives into the target so that it touches it when the
 * blow lands (300 ms, the animation's duration), holds a moment, longer for a harder blow, and goes home.
 */
function lunge(el, from, to, damage) {
  const body = face(el), lane = el.closest('.lane-cards')
  const way = heading(from, to)
  const h = from.height
  const travel = Math.max(0, way.length - h * 0.72) // touching, not covering
  const lean = way.x >= 0 ? 7 : -7
  const hold = 0.07 + Math.min(0.07, damage * 0.008)
  el.dataset.backAt = performance.now() + (0.3 + hold + 0.2) * 1000
  gsap.killTweensOf(body, 'x,y,scale,scaleX,scaleY,rotation,filter')
  gsap.timeline({
    onComplete: () => {
      gsap.set(body, { clearProps: 'transform,filter' })
      el.style.zIndex = ''
      if (lane) lane.style.zIndex = ''
      // One that died striking keeps its face under the stone until it leaves (board.css)
      if (!el.classList.contains('is-petrifying')) delete el.dataset.backAt
    },
  })
    .set(el, { zIndex: 60 })
    .set(lane || el, { zIndex: 20 }) // over the other side, which comes first in the page
    .set(body, { filter: 'brightness(1)' }) // a filter tween must not start from 'none' (black)
    .to(body, { x: -way.x * h * 0.16, y: -way.y * h * 0.16, scale: 1.1, rotation: -lean, filter: 'brightness(1.2)', duration: 0.13, ease: 'power2.out' })
    .to(body, { x: way.x * travel, y: way.y * travel, scale: 1.04, rotation: lean * 0.6, duration: 0.17, ease: 'power3.in' })
    .to(body, { scaleX: 1.12, scaleY: 0.92, duration: 0.03, ease: 'none' }) // the contact
    .to(body, { scaleX: 1.04, scaleY: 1.04, duration: hold - 0.03, ease: 'none' })
    .to(body, { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, filter: 'brightness(1)', duration: 0.24, ease: 'back.out(1.2)' })
}

/** A unit readies its shot: draws back brightening, and lets go at `ms` (kick: recoil of a weapon). */
function windUp(el, from, to, ms, kick = true) {
  const body = face(el)
  const way = heading(from, to)
  const h = from.height
  gsap.killTweensOf(body, 'x,y,scale,filter')
  gsap.timeline({ onComplete: () => gsap.set(body, { clearProps: 'transform,filter' }) })
    .set(body, { filter: 'brightness(1)' })
    .to(body, { x: -way.x * h * 0.13, y: -way.y * h * 0.13, scale: 1.08, filter: 'brightness(1.3)', duration: (ms * 0.85) / 1000, ease: 'power1.out' })
    .to(body, { x: kick ? way.x * h * 0.1 : 0, y: kick ? way.y * h * 0.1 : -h * 0.07, scale: 1.02, filter: 'brightness(1)', duration: (ms * 0.15) / 1000, ease: 'power3.in' })
    .to(body, { x: 0, y: 0, scale: 1, duration: 0.24, ease: 'power2.out' })
}

/** The hero leans into the spell and lets it go at `ms`. */
function castPose(key, ms) {
  const el = heroFrame(key)
  if (!el) return
  gsap.killTweensOf(el, 'y,scale')
  gsap.timeline({ onComplete: () => gsap.set(el, { clearProps: 'transform' }) })
    .to(el, { y: -6, scale: 1.1, duration: (ms * 0.8) / 1000, ease: 'power2.out' })
    .to(el, { y: 2, scale: 0.98, duration: (ms * 0.2) / 1000, ease: 'power3.in' })
    .to(el, { y: 0, scale: 1, duration: 0.25, ease: 'back.out(2)' })
}

/**
 * The card hit is thrown back along the blow, flashing, and comes back.
 * key: 'card:<id>'; angle: of the blow (radians).
 */
export function recoil(key, angle, damage = 1) {
  if (!key?.startsWith('card:') || reducedMotion()) return
  const body = face(laneCard(key.slice(5)))
  if (!body) return
  const push = Math.min(14, 6 + damage)
  gsap.killTweensOf(body, 'x,y,filter')
  gsap.timeline({ onComplete: () => gsap.set(body, { clearProps: 'transform,filter' }) })
    .fromTo(body, { filter: 'brightness(2.6) saturate(0.3)' }, { filter: 'brightness(1) saturate(1)', duration: 0.22, ease: 'power2.in' }, 0)
    .to(body, { x: Math.cos(angle) * push, y: Math.sin(angle) * push, duration: 0.05, ease: 'power2.out' }, 0)
    .to(body, { x: 0, y: 0, duration: 0.26, ease: 'back.out(2.5)' }, 0.11)
}

/** A card settles as it arrives: it squashes on its foot, more the heavier it is (0 to 1). */
export function land(el, weight = 1) {
  const body = face(el)
  if (!body || reducedMotion()) return
  gsap.killTweensOf(body, 'y,scaleX,scaleY')
  gsap.fromTo(body,
    { y: 3 * weight, scaleX: 1 + 0.1 * weight, scaleY: 1 - 0.13 * weight, transformOrigin: '50% 100%' },
    { y: 0, scaleX: 1, scaleY: 1, duration: 0.3, ease: 'back.out(3)', onComplete: () => gsap.set(body, { clearProps: 'transform,transformOrigin' }) })
}

export function attackAnimation(attacker, attackerEl, targetEl) {
  const startRect = attackerEl.getBoundingClientRect()
  const endRect = rectOf(targetEl)
  const damage = attacker.attack || 1

  const targets = [targetKey(targetEl)]
  const attackerId = attacker.id // who strikes: for the sounds (useMatchSounds)
  // When the unit has a hologram, the hologram goes and strikes (or shoots) in its place
  const holo = holograms.has(attacker.id)
    ? { kind: attacker.type.lane === 'melee' ? 'melee' : 'ranged', attackerId: attacker.id, targetId: targetEl.dataset?.cardId || null }
    : null

  if (attacker.type.lane === 'melee' && holo) {
    // The hologram walks to the target, raises the sword and strikes: the card stays where it is
    return { startRect, endRect, duration: 720, damage, targets, holo, attackerId }
  }

  if (attacker.type.lane === 'melee') {
    // combatFX paints the cut and the impact when AnimationLayer fires (300 ms): the contact
    if (!reducedMotion()) lunge(attackerEl, startRect, endRect, damage)

    return { startRect, endRect, duration: 300, damage, targets, attackerId }
  }

  // Ranged / caster: the card readies the shot (the hologram does it itself) and combatFX flies it
  const unit = attacker.type.name.toLowerCase()
  const projectile = unit.includes('arqueiro') ? 'arrow' : unit.includes('cler') ? 'spark' : 'stone'
  const readies = !holo && !reducedMotion()
  if (readies) windUp(attackerEl, startRect, endRect, LAUNCH[projectile])
  return { startRect, endRect, duration: 800, damage, projectile, targets, holo, attackerId, launchDelay: readies ? LAUNCH[projectile] : 0 }
}

export function healAnimation(amount, healerEl, targetEl) {
  const healerId = healerEl.dataset?.cardId
  const holo = healerId && holograms.has(healerId) ? { kind: 'heal', attackerId: healerId, targetId: targetEl.dataset?.cardId || null } : null
  const startRect = healerEl.getBoundingClientRect(), endRect = rectOf(targetEl)
  const readies = !holo && !reducedMotion()
  if (readies) windUp(healerEl, startRect, endRect, LAUNCH.healglow, false)
  return {
    holo,
    startRect,
    endRect,
    duration: 1000,
    launchDelay: readies ? LAUNCH.healglow : 0,
    damage: -amount, // negative for heal
    projectile: 'healglow',
    targets: [targetKey(targetEl)],
  }
}

// What flies from the hero to the target; nothing when the hero goes there in person
// spell_bless / spell_curse: a spell from the hand that helps an ally or harms an enemy without damage
const POWER_PROJECTILE = {
  damage: 'fireball', heal_target: 'healglow', double_shot: 'arrow', strike: null, pierce: 'arrow', frost: 'spark',
  empower: 'healglow', spell_bless: 'healglow', spell_curse: 'spark',
}
// A blow at one unit without its answer: the warrior throws the axe, the others loose an arrow
export const POWERS_WITH_DAMAGE = ['damage', 'double_shot', 'strike', 'smite', 'frost', 'pierce']

/** secondEl: the other target, for a power that has two. */
export function heroPowerAnimation(power, playerKey, targetEl, secondEl) {
  const { effect } = power
  const endRect = rectOf(targetEl)
  const duration = effect === 'strike' ? 400 : 800
  // With a hologram on the altar, it is the hologram that casts (AnimationLayer)
  const casts = holograms.hasHero(playerKey) && !reducedMotion()
  // Each hero's own gesture: Godofredo goes in person, Robinaldo draws the bow first
  if (effect === 'strike' && !casts) headbutt(playerKey, endRect, duration)
  const drawing = effect === 'double_shot' && !reducedMotion() && !casts
  if (drawing) drawBow(playerKey, endRect)
  const projectile = effect === 'smite' ? (power.id.startsWith('hero_warrior') ? 'stone' : 'arrow')
    : effect in POWER_PROJECTILE ? POWER_PROJECTILE[effect] : 'spark'
  // Without a hologram the hero leans into what flies, and it leaves at the end of the lean
  const leans = !!projectile && !casts && !drawing && !reducedMotion()
  if (leans) castPose(playerKey, CAST_MS)
  return {
    startRect: heroSpot(playerKey).getBoundingClientRect(),
    endRect,
    secondRect: secondEl ? rectOf(secondEl) : undefined,
    duration,
    launchDelay: drawing ? BOW_DRAW : leans ? CAST_MS : 0,
    heroCast: casts ? { school: power.spellCardId ? schoolOfSpell(power.spellCardId) : schoolOfPower(effect), strike: effect === 'strike' } : null,
    targets: [targetKey(targetEl), secondEl && targetKey(secondEl)].filter(Boolean),
    damage: POWERS_WITH_DAMAGE.includes(effect) ? power.amount || 1 : null,
    projectile,
    heroPowerEffect: power.effect,
    powerId: power.id,
    spellCardId: power.spellCardId, // when it is a spell on its way, not a power
    caster: playerKey, // whose look lights it (SpellFX)
    faction: playerKey === 'player1' ? 'luz' : 'trevas',
  }
}

/**
 * A move by the opponent, be it a friend or the AI; null if there is nothing to show.
 * type: 'ATTACK' | 'HEAL' | 'HERO_POWER'; amount: how much a unit heals.
 */
export function opponentAnimation({ type, unitId, power, targetId, targetIsHero, secondTargetId, amount }, state) {
  if (power?.effect === 'double_shot') {
    const [first, second] = [targetId && cardElement(targetId), secondTargetId && cardElement(secondTargetId),
      targetIsHero && heroElement('player1')].filter(Boolean)
    return first ? heroPowerAnimation(power, 'player2', first, second) : null
  }
  const helpsOwner = type === 'HEAL' || power?.effect === 'heal_target'
  const targetEl = targetIsHero
    ? heroElement(helpsOwner ? 'player2' : 'player1')
    : targetId && cardElement(targetId)
  if (!targetEl) return null

  if (type === 'HERO_POWER') return heroPowerAnimation(power, 'player2', targetEl)

  const unit = unitsOf(state.player2).find(c => c.id === unitId)
  const unitEl = unit && cardElement(unit.id)
  if (!unitEl) return null
  if (type === 'ATTACK') return attackAnimation(unit, unitEl, targetEl)
  if (type === 'HEAL') return healAnimation(amount, unitEl, targetEl)
  return null
}
