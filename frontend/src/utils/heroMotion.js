import { gsap } from 'gsap'
import { paramOf } from '../choreography/cues/index.js'

/*
 * How the heroes and the units move when something happens to them. Only transform: the match
 * never waits for any of it (the move has left, the state is shown), and whoever asked the system
 * for less motion sees none of it.
 */

export const reducedMotion = () =>
  typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** The part of the hero's niche that moves: the framed portrait. */
export const heroFrame = (key) => document.querySelector(`[data-hero="${key}"] .hero-frame`)
const centre = (rect) => ({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 })

/** What was hit, as the board names it: 'card:<id>' or 'hero:<player1|player2>'. */
export function targetKey(el) {
  const card = el?.closest?.('[data-card-id]')
  if (card) return `card:${card.dataset.cardId}`
  const hero = el?.closest?.('[data-hero]')
  return hero ? `hero:${hero.dataset.hero}` : null
}

/** The element that trembles for that target. */
function trembling(key) {
  if (!key) return null
  const [kind, id] = key.split(':')
  if (kind === 'hero') return heroFrame(id)
  const card = document.querySelector(`.lane-cards [data-card-id="${CSS.escape(id)}"]`)
  return card?.querySelector('.nlc-tilt') || card
}

/** The target shakes where it stands when the blow lands. */
export function tremble(key, strength = 5) {
  const el = trembling(key)
  if (!el || reducedMotion()) return
  gsap.killTweensOf(el, 'x')
  gsap.fromTo(el, { x: 0 }, {
    x: `random(-${strength}, ${strength}, 1)`,
    duration: 0.045,
    repeat: 6,
    yoyo: true,
    repeatRefresh: true,
    ease: 'none',
    onComplete: () => gsap.set(el, { x: 0 }),
  })
}

/** Sir Godofredo leans back and goes head first; the forehead lands after `ms`. */
export function headbutt(key, targetRect, ms = 400) {
  const el = heroFrame(key)
  if (!el || !targetRect || reducedMotion()) return
  const from = centre(el.getBoundingClientRect()), to = centre(targetRect)
  const dx = to.x - from.x, dy = to.y - from.y
  const side = dx >= 0 ? 1 : -1
  const hero = el.closest('.hero')
  gsap.killTweensOf(el)
  gsap.timeline({
    onComplete: () => {
      gsap.set(el, { clearProps: 'transform' })
      if (hero) gsap.set(hero, { clearProps: 'zIndex' })
    },
  })
    .set(hero, { zIndex: 70 })
    .to(el, { x: -dx * 0.06, y: -dy * 0.06, rotation: -9 * side, scale: 1.08, duration: (ms * 0.45) / 1000, ease: 'power2.out' })
    .to(el, { x: dx * 0.6, y: dy * 0.6, rotation: 16 * side, scale: 1.14, duration: (ms * 0.55) / 1000, ease: 'power3.in' })
    .to(el, { x: 0, y: 0, rotation: 0, scale: 1, duration: 0.5, ease: 'back.out(2.2)' })
}

/** How long Dom Robinaldo takes to draw the bow before the arrows leave (ms): the score power.bow. */
export const BOW_DRAW = paramOf('power.bow', 'releaseMs', 260)

/** Dom Robinaldo draws the bow away from the target and lets go. */
export function drawBow(key, targetRect, ms = BOW_DRAW) {
  const el = heroFrame(key)
  if (!el || !targetRect || reducedMotion()) return
  const from = centre(el.getBoundingClientRect()), to = centre(targetRect)
  const dist = Math.hypot(to.x - from.x, to.y - from.y) || 1
  const ux = (to.x - from.x) / dist, uy = (to.y - from.y) / dist
  gsap.killTweensOf(el)
  gsap.timeline({ onComplete: () => gsap.set(el, { clearProps: 'transform' }) })
    .to(el, { x: -ux * 7, y: -uy * 7, scaleX: 0.94, scaleY: 1.04, duration: ms / 1000, ease: 'power2.out' })
    .to(el, { x: ux * 5, y: uy * 5, scaleX: 1.06, scaleY: 0.97, duration: 0.07, ease: 'power4.in' })
    .to(el, { x: 0, y: 0, scaleX: 1, scaleY: 1, duration: 0.4, ease: 'elastic.out(1, 0.5)' })
}

/** When Zebedelfo's sneeze bursts out, from the start of the gesture (ms): the score power.sneeze. */
export const SNEEZE_AT = paramOf('power.sneeze', 'sneezeAt', 460)

/** Zebedelfo breathes in twice and sneezes toward the enemy side (-1 up, 1 down). */
export function sneeze(key, towardEnemy = key === 'player1' ? -1 : 1) { // the enemy sits above player 1
  const el = heroFrame(key)
  if (!el || reducedMotion()) return
  gsap.killTweensOf(el)
  gsap.timeline({ onComplete: () => gsap.set(el, { clearProps: 'transform' }) })
    .to(el, { scaleX: 0.95, scaleY: 1.06, y: -towardEnemy * 2, duration: 0.12, ease: 'power1.out' })
    .to(el, { scaleX: 1, scaleY: 1, y: 0, duration: 0.08 })
    .to(el, { scaleX: 0.93, scaleY: 1.09, y: -towardEnemy * 4, rotation: -4, duration: 0.18, ease: 'power1.out' })
    .to(el, { scaleX: 1.12, scaleY: 0.88, y: towardEnemy * 9, rotation: 3, duration: 0.07, ease: 'power4.in' })
    .to(el, { scaleX: 1, scaleY: 1, y: 0, rotation: 0, duration: 0.5, ease: 'elastic.out(1, 0.45)' })
}

/** Sister Serafina rises a little, as if the floor were a suggestion, and comes down blessing; the light falls after `ms`. */
export const BLESS_AT = 520
export function bless(key) {
  const el = heroFrame(key)
  if (!el || reducedMotion()) return
  gsap.killTweensOf(el)
  gsap.timeline({ onComplete: () => gsap.set(el, { clearProps: 'transform' }) })
    .to(el, { y: -12, scale: 1.05, duration: 0.36, ease: 'sine.out' })
    .to(el, { y: -14, duration: 0.16, ease: 'none' })
    .to(el, { y: 0, scale: 1, duration: 0.7, ease: 'sine.inOut' })
}

/** Lira Semitom sways to three beats, and bows on the last; they hear it after `ms`. */
export const STRUM_AT = 540
export function strum(key) {
  const el = heroFrame(key)
  if (!el || reducedMotion()) return
  gsap.killTweensOf(el)
  gsap.timeline({ onComplete: () => gsap.set(el, { clearProps: 'transform' }) })
    .to(el, { rotation: -5, x: -4, duration: 0.18, ease: 'sine.out' })
    .to(el, { rotation: 5, x: 4, duration: 0.2, ease: 'sine.inOut' })
    .to(el, { rotation: -3, x: -2, y: 5, scaleY: 0.95, duration: 0.18, ease: 'sine.inOut' })
    .to(el, { rotation: 0, x: 0, y: 0, scaleY: 1, duration: 0.6, ease: 'elastic.out(1, 0.5)' })
}

/** The winner's portrait jumps in triumph and stays up, breathing. */
export function victoryPose(el) {
  if (!el || reducedMotion()) return () => {}
  const tl = gsap.timeline({ delay: 0.5 })
    .to(el, { y: -26, scaleY: 1.06, scaleX: 0.96, duration: 0.22, ease: 'power2.out' })
    .to(el, { y: 0, scaleY: 0.94, scaleX: 1.05, duration: 0.18, ease: 'power2.in' })
    .to(el, { y: -10, scaleY: 1, scaleX: 1, duration: 0.3, ease: 'back.out(3)' })
    .to(el, { y: -4, duration: 1.4, ease: 'sine.inOut', repeat: -1, yoyo: true })
  return () => { tl.kill(); gsap.set(el, { clearProps: 'transform' }) }
}
