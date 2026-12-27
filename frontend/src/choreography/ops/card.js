import { gsap } from 'gsap'
import { drawBow, headbutt, heroFrame, reducedMotion } from '../../utils/heroMotion.js'

/*
 * How a card or a hero portrait moves in a score. Only the card's inner face (.nlc-tilt) moves: the
 * wrapper stays where framer-motion and the board measure it. Only the whole card squashes or
 * stretches, by 12% at most and for 120 ms at most, and it always comes back to its exact shape.
 * Durations come from the entry (ms) and its params.
 */
export const face = (el) => el?.querySelector('.nlc-tilt') || el
const s = (ms) => (ms || 0) / 1000
const middleOf = (rect) => ({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 })

/** The way from one rect to another: unit vector and length. */
export function heading(from, to) {
  const a = middleOf(from), b = middleOf(to)
  const length = Math.hypot(b.x - a.x, b.y - a.y) || 1
  return { x: (b.x - a.x) / length, y: (b.y - a.y) / length, length }
}

/** No card motion: with less motion asked for, without the card, or with a hologram doing it. */
const still = (scene) => reducedMotion() || !scene.attackerEl || !!scene.animation.holo

/** The card strikes in person: draws back, drives into the target so that it touches it on the impact, holds, goes home. */
export function lunge({ params: p }, scene) {
  if (still(scene)) return null
  const el = scene.attackerEl, body = face(el), lane = el.closest('.lane-cards')
  const way = heading(scene.start, scene.end)
  const h = scene.start.height
  const travel = Math.max(0, way.length - h * p.drive.reach) // touching, not covering
  const lean = way.x >= 0 ? p.back.lean : -p.back.lean
  const hold = Math.min(p.hold.most, p.hold.base + scene.damage * p.hold.perDamage)
  el.dataset.backAt = performance.now() + s(p.back.dur + p.drive.dur + hold + p.away) * 1000
  gsap.killTweensOf(body, 'x,y,scale,scaleX,scaleY,rotation,filter')
  return gsap.timeline({
    onComplete: () => {
      gsap.set(body, { clearProps: 'transform,filter' })
      el.style.zIndex = ''
      if (lane) lane.style.zIndex = ''
      // One that died striking keeps its face until it leaves (deaths.js)
      if (!el.classList.contains('is-dying') && !el.classList.contains('is-petrifying')) delete el.dataset.backAt
    },
  })
    .set(el, { zIndex: 60 })
    .set(lane || el, { zIndex: 20 }) // over the other side, which comes first in the page
    .set(body, { filter: 'brightness(1)' }) // a filter tween must not start from 'none' (black)
    .to(body, { x: -way.x * h * p.back.pull, y: -way.y * h * p.back.pull, scale: p.back.scale, rotation: -lean, filter: `brightness(${p.back.bright})`, duration: s(p.back.dur), ease: p.back.ease })
    .to(body, { x: way.x * travel, y: way.y * travel, scale: p.drive.scale, rotation: lean * 0.6, duration: s(p.drive.dur), ease: p.drive.ease })
    .to(body, { scaleX: p.contact.scaleX, scaleY: p.contact.scaleY, duration: s(p.contact.dur), ease: 'none' }) // the contact
    .to(body, { scaleX: p.drive.scale, scaleY: p.drive.scale, duration: s(hold - p.contact.dur), ease: 'none' })
    .to(body, { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, filter: 'brightness(1)', duration: s(p.home.dur), ease: p.home.ease })
}

/** The card goes up over the target, hangs, and comes down on it with its whole weight. */
export function rise({ params: p }, scene) {
  if (still(scene)) return null
  const el = scene.attackerEl, body = face(el), lane = el.closest('.lane-cards')
  const way = heading(scene.start, scene.end)
  const h = scene.start.height
  const travel = Math.max(0, way.length - h * 0.62)
  const hold = Math.min(p.hold.most, p.hold.base + scene.damage * p.hold.perDamage)
  el.dataset.backAt = performance.now() + s(p.up.dur + p.drop.dur + hold + p.away) * 1000
  gsap.killTweensOf(body, 'x,y,scale,scaleX,scaleY,rotation,filter')
  return gsap.timeline({
    onComplete: () => {
      gsap.set(body, { clearProps: 'transform,filter' })
      el.style.zIndex = ''
      if (lane) lane.style.zIndex = ''
      if (!el.classList.contains('is-dying') && !el.classList.contains('is-petrifying')) delete el.dataset.backAt
    },
  })
    .set(el, { zIndex: 60 })
    .set(lane || el, { zIndex: 20 })
    .to(body, { x: way.x * travel, y: way.y * travel - h * p.up.lift, scale: p.up.scale, duration: s(p.up.dur), ease: p.up.ease })
    .to(body, { y: way.y * travel, scale: 1, duration: s(p.drop.dur), ease: p.drop.ease })
    .to(body, { scaleX: p.contact.scaleX, scaleY: p.contact.scaleY, duration: s(p.contact.dur), ease: 'none' }) // the contact
    .to(body, { scaleX: 1, scaleY: 1, duration: s(Math.max(0, hold - p.contact.dur)), ease: 'none' })
    .to(body, { x: 0, y: 0, duration: s(p.home.dur), ease: p.home.ease })
}

/** A unit readies its shot: draws back brightening, and lets go at releaseMs (kick: recoil of the weapon). */
export function windUp({ params: p }, scene) {
  const el = scene.actorEl || scene.attackerEl
  if (reducedMotion() || !el || scene.animation.holo) return null
  const body = face(el)
  const way = heading(scene.start, scene.end)
  const h = scene.start.height
  gsap.killTweensOf(body, 'x,y,scale,filter')
  return gsap.timeline({ onComplete: () => gsap.set(body, { clearProps: 'transform,filter' }) })
    .set(body, { filter: 'brightness(1)' })
    .to(body, { x: -way.x * h * p.pull, y: -way.y * h * p.pull, scale: p.scale, filter: `brightness(${p.bright})`, duration: s(p.releaseMs * 0.85), ease: 'power1.out' })
    .to(body, { x: p.kick ? way.x * h * 0.1 : 0, y: p.kick ? way.y * h * 0.1 : -h * 0.07, scale: 1.02, filter: 'brightness(1)', duration: s(p.releaseMs * 0.15), ease: 'power3.in' })
    .to(body, { x: 0, y: 0, scale: 1, duration: s(p.home), ease: 'power2.out' })
}

/** The hero leans into the spell and lets it go at castMs (when no hologram casts it). */
export function castPose({ params: p }, scene) {
  if (reducedMotion() || scene.animation.heroCast || !scene.animation.leans) return null
  const el = heroFrame(scene.caster)
  if (!el) return null
  gsap.killTweensOf(el, 'y,scale')
  return gsap.timeline({ onComplete: () => gsap.set(el, { clearProps: 'transform' }) })
    .to(el, { y: -6, scale: 1.1, duration: s(p.castMs * 0.8), ease: 'power2.out' })
    .to(el, { y: 2, scale: 0.98, duration: s(p.castMs * 0.2), ease: 'power3.in' })
    .to(el, { y: 0, scale: 1, duration: s(p.home), ease: 'back.out(2)' })
}

/** Godofredo goes in person, head first, and touches on the impact. */
export function headbuttOp(entry, scene) {
  if (reducedMotion() || scene.animation.heroCast) return null
  headbutt(scene.caster, scene.end, entry.dur)
  return null
}

/** Robinaldo draws the bow before the arrows leave. */
export function drawBowOp({ params: p }, scene) {
  if (reducedMotion() || scene.animation.heroCast) return null
  drawBow(scene.caster, scene.end, p.drawMs)
  return null
}

export const CARD_OPS = { lunge, rise, windUp, castPose, headbutt: headbuttOp, drawBow: drawBowOp }
