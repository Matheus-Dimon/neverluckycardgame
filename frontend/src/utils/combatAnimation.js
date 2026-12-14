import { gsap } from 'gsap'
import { unitsOf } from './rules.js'

/*
 * What a move looks like, whoever makes it. Each function returns the payload of
 * INITIATE_ANIMATION, to be completed with the callbackAction that applies the result.
 */
export const heroElement = (playerKey) => document.querySelector(`[data-hero="${playerKey}"]`)
export const cardElement = (cardId) => document.querySelector(`[data-card-id="${cardId}"]`)

export function attackAnimation(attacker, attackerEl, targetEl) {
  const startRect = attackerEl.getBoundingClientRect()
  const endRect = targetEl.getBoundingClientRect()
  const damage = attacker.attack || 1

  if (attacker.type.lane === 'melee') {
    // Viewport-space delta between card centres (drives the lunge direction).
    const dx = (endRect.left + endRect.width / 2) - (startRect.left + startRect.width / 2)
    const dy = (endRect.top + endRect.height / 2) - (startRect.top + startRect.height / 2)

    // Clean GSAP lunge: anticipate → strike toward target → elastic recoil.
    // combatFX paints the slash/impact when AnimationLayer fires (duration=300ms),
    // which lands right at the lunge's peak.
    gsap.timeline({
      onComplete: () => gsap.set(attackerEl, { clearProps: 'transform,zIndex,filter' }),
    })
      .set(attackerEl, { zIndex: 60 })
      .to(attackerEl, { x: -dx * 0.12, y: -dy * 0.12, scale: 1.07, filter: 'brightness(1.2)', duration: 0.1, ease: 'power2.out' })
      .to(attackerEl, { x: dx * 0.55, y: dy * 0.55, scale: 1.0, duration: 0.14, ease: 'power3.in' })
      .to(attackerEl, { x: 0, y: 0, scale: 1, filter: 'brightness(1)', duration: 0.36, ease: 'elastic.out(1, 0.6)' })

    return { startRect, endRect, duration: 300, damage }
  }

  // Ranged / caster: pick projectile flavour, quick recoil, combatFX flies it.
  const unit = attacker.type.name.toLowerCase()
  const projectile = unit.includes('arqueiro') ? 'arrow' : unit.includes('cler') ? 'spark' : 'stone'
  gsap.fromTo(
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
  return { startRect, endRect, duration: 800, damage, projectile }
}

export function healAnimation(amount, healerEl, targetEl) {
  return {
    startRect: healerEl.getBoundingClientRect(),
    endRect: targetEl.getBoundingClientRect(),
    duration: 1000,
    damage: -amount, // negative for heal
    projectile: 'healglow',
  }
}

export function heroPowerAnimation(power, playerKey, targetEl) {
  return {
    startRect: heroElement(playerKey).getBoundingClientRect(),
    endRect: targetEl.getBoundingClientRect(),
    duration: 800,
    damage: power.effect === 'damage' ? power.amount || 1 : null,
    projectile: power.effect === 'damage' ? 'fireball' : power.effect === 'heal_target' ? 'healglow' : 'spark',
    heroPowerEffect: power.effect,
    faction: playerKey === 'player1' ? 'luz' : 'trevas',
  }
}

/**
 * A move by the opponent, be it a friend or the AI; null if there is nothing to show.
 * type: 'ATTACK' | 'HEAL' | 'HERO_POWER'; amount: how much a unit heals.
 */
export function opponentAnimation({ type, unitId, power, targetId, targetIsHero, amount }, state) {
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
