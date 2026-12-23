import { gsap } from 'gsap'
import { unitsOf } from './rules.js'
import { BOW_DRAW, drawBow, headbutt, reducedMotion, targetKey } from './heroMotion.js'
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
    // Viewport-space delta between card centres (drives the lunge direction).
    const dx = (endRect.left + endRect.width / 2) - (startRect.left + startRect.width / 2)
    const dy = (endRect.top + endRect.height / 2) - (startRect.top + startRect.height / 2)

    // Clean GSAP lunge: anticipate → strike toward target → elastic recoil.
    // combatFX paints the slash/impact when AnimationLayer fires (duration=300ms),
    // which lands right at the lunge's peak.
    if (!reducedMotion()) gsap.timeline({
      onComplete: () => gsap.set(attackerEl, { clearProps: 'transform,zIndex,filter' }),
    })
      .set(attackerEl, { zIndex: 60 })
      .to(attackerEl, { x: -dx * 0.12, y: -dy * 0.12, scale: 1.07, filter: 'brightness(1.2)', duration: 0.1, ease: 'power2.out' })
      .to(attackerEl, { x: dx * 0.55, y: dy * 0.55, scale: 1.0, duration: 0.14, ease: 'power3.in' })
      .to(attackerEl, { x: 0, y: 0, scale: 1, filter: 'brightness(1)', duration: 0.36, ease: 'elastic.out(1, 0.6)' })

    return { startRect, endRect, duration: 300, damage, targets, attackerId }
  }

  // Ranged / caster: pick projectile flavour, quick recoil, combatFX flies it.
  const unit = attacker.type.name.toLowerCase()
  const projectile = unit.includes('arqueiro') ? 'arrow' : unit.includes('cler') ? 'spark' : 'stone'
  if (!reducedMotion()) gsap.fromTo(
    attackerEl,
    { scale: 1 },
    {
      scale: 1.06,
      duration: 0.1,
      yoyo: true,
      repeat: 1,
      ease: 'power2.out',
      onComplete: () => gsap.set(attackerEl, { clearProps: 'transform' }),
    }
  )
  return { startRect, endRect, duration: 800, damage, projectile, targets, holo, attackerId }
}

export function healAnimation(amount, healerEl, targetEl) {
  const healerId = healerEl.dataset?.cardId
  return {
    holo: healerId && holograms.has(healerId) ? { kind: 'heal', attackerId: healerId, targetId: targetEl.dataset?.cardId || null } : null,
    startRect: healerEl.getBoundingClientRect(),
    endRect: rectOf(targetEl),
    duration: 1000,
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
  return {
    startRect: heroSpot(playerKey).getBoundingClientRect(),
    endRect,
    secondRect: secondEl ? rectOf(secondEl) : undefined,
    duration,
    launchDelay: drawing ? BOW_DRAW : 0,
    heroCast: casts ? { school: power.spellCardId ? schoolOfSpell(power.spellCardId) : schoolOfPower(effect), strike: effect === 'strike' } : null,
    targets: [targetKey(targetEl), secondEl && targetKey(secondEl)].filter(Boolean),
    damage: POWERS_WITH_DAMAGE.includes(effect) ? power.amount || 1 : null,
    projectile: effect === 'smite' ? (power.id.startsWith('hero_warrior') ? 'stone' : 'arrow')
      : effect in POWER_PROJECTILE ? POWER_PROJECTILE[effect] : 'spark',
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
