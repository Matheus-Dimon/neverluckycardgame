import { gsap } from 'gsap'
import { unitsOf } from './rules.js'
import { reducedMotion, targetKey } from './heroMotion.js'
import { cueOf, paramOf } from '../choreography/cues/index.js'
import { resolveMove } from '../choreography/resolver.js'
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

/** ms until a card that went to strike is back home (0: it is home). */
export function awayFor(cardId) {
  const back = Number(laneCard(cardId)?.dataset.backAt) || 0
  return Math.max(0, back - performance.now())
}

/** The payload of a move, with its score: its duration is the score's impact (choreography/cues). */
function scored(move, releases = false) {
  const cue = resolveMove(move)
  return { ...move, cue, duration: cueOf(cue).impactMs, launchDelay: releases ? paramOf(cue, 'releaseMs', 0) : 0 }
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
    { y: 0, scaleX: 1, scaleY: 1, duration: paramOf('entry.land', 'settle') / 1000, ease: 'back.out(3)', onComplete: () => gsap.set(body, { clearProps: 'transform,transformOrigin' }) })
}

/** target: the unit or the player struck, when known: a blow that should kill it is shown as one. */
export function attackAnimation(attacker, attackerEl, targetEl, target = null) {
  const startRect = attackerEl.getBoundingClientRect()
  const endRect = rectOf(targetEl)
  const damage = attacker.attack || 1
  // Only the look: the rules decide whether it dies (a shield, an armour may still save it)
  const lethal = !!target && damage >= (target.defense ?? (target.hp || 0) + (target.armor || 0))

  const targets = [targetKey(targetEl)]
  const attackerId = attacker.id // who strikes: for the sounds (useMatchSounds) and the score
  // When the unit has a hologram, the hologram goes and strikes (or shoots) in its place
  const holo = holograms.has(attacker.id)
    ? { kind: attacker.type.lane === 'melee' ? 'melee' : 'ranged', attackerId: attacker.id, targetId: targetEl.dataset?.cardId || null }
    : null

  // In person: the score moves the card (or the hologram walks) and the blow lands on the impact
  if (attacker.type.lane === 'melee') return scored({ startRect, endRect, damage, targets, holo, attackerId, lethal })

  // Ranged / caster: the card readies the shot (the hologram does it itself) and combatFX flies it
  const unit = attacker.type.name.toLowerCase()
  const projectile = unit.includes('arqueiro') ? 'arrow' : unit.includes('cler') ? 'spark' : 'stone'
  return scored({ startRect, endRect, damage, projectile, targets, holo, attackerId }, !holo && !reducedMotion())
}

export function healAnimation(amount, healerEl, targetEl) {
  const healerId = healerEl.dataset?.cardId
  const holo = healerId && holograms.has(healerId) ? { kind: 'heal', attackerId: healerId, targetId: targetEl.dataset?.cardId || null } : null
  const startRect = healerEl.getBoundingClientRect(), endRect = rectOf(targetEl)
  return scored({
    holo,
    startRect,
    endRect,
    actorId: healerId, // who heals (the score moves it; it is no attacker for the sounds)
    damage: -amount, // negative for heal
    projectile: 'healglow',
    targets: [targetKey(targetEl)],
  }, !holo && !reducedMotion())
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
  // With a hologram on the altar, it is the hologram that casts (AnimationLayer)
  const casts = holograms.hasHero(playerKey) && !reducedMotion()
  // Each hero's own gesture (the score plays it): Godofredo goes in person, Robinaldo draws the bow first
  const drawing = effect === 'double_shot' && !reducedMotion() && !casts
  const projectile = effect === 'smite' ? (power.id.startsWith('hero_warrior') ? 'stone' : 'arrow')
    : effect in POWER_PROJECTILE ? POWER_PROJECTILE[effect] : 'spark'
  // Without a hologram the hero leans into what flies, and it leaves at the end of the lean
  const leans = !!projectile && !casts && !drawing && !reducedMotion()
  return scored({
    startRect: heroSpot(playerKey).getBoundingClientRect(),
    endRect,
    secondRect: secondEl ? rectOf(secondEl) : undefined,
    leans,
    heroCast: casts ? { school: power.spellCardId ? schoolOfSpell(power.spellCardId) : schoolOfPower(effect, power.id), strike: effect === 'strike' } : null,
    targets: [targetKey(targetEl), secondEl && targetKey(secondEl)].filter(Boolean),
    damage: POWERS_WITH_DAMAGE.includes(effect) ? power.amount || 1 : null,
    projectile,
    heroPowerEffect: power.effect,
    powerId: power.id,
    spellCardId: power.spellCardId, // when it is a spell on its way, not a power
    title: power.spellCardId ? power.name : undefined, // shown over a great spell (camera.title)
    caster: playerKey, // whose look lights it (SpellFX)
    faction: playerKey === 'player1' ? 'luz' : 'trevas',
  }, drawing || leans)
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
  if (type === 'ATTACK') return attackAnimation(unit, unitEl, targetEl, targetIsHero ? state.player1 : unitsOf(state.player1).find(c => c.id === targetId))
  if (type === 'HEAL') return healAnimation(amount, unitEl, targetEl)
  return null
}
