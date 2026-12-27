import { gsap } from 'gsap'
import { combatFX } from '../../components/CombatFX.jsx'
import { spellFX } from '../../components/SpellFX.js'
import { reducedMotion } from '../../utils/heroMotion.js'
import { combatSettings } from '../settings.js'
import { debris, embers, flash, inflow, lightning, mark, pillar, rand, scaleOf, shafts, smoke, sparks } from '../../vfx/kit.js'
import { vfx } from '../../vfx/engine.js'
import { face } from './card.js'
import { holograms } from '../../holograms/index.js'

/*
 * The deaths. The scene: { id, place: {x, y, h} where the card rests, card }. The card's own face
 * is what dies (its wrapper stays where AnimatePresence keeps it until deathOf's time is over); each
 * kind has its own shape and motion, so that they are told apart in black and white:
 *   stone      it cracks, greys and breaks into chunks that fall
 *   ice        a rime closes over it, it holds still, it bursts into shards
 *   lightning  a black silhouette that flickers white, then gone in sparks
 *   melt       it runs down from the top into a dark pool
 *   holy       it brightens and rises, and the light goes up with it
 * With less motion asked for, the veil only shows and the card fades.
 */
const sec = (ms) => (ms || 0) / 1000
const unitEl = (id) => (typeof document !== 'undefined' ? document.querySelector(`.lane-cards [data-card-id="${CSS.escape(id)}"]`) : null)

/** The card that dies, marked for its kind (combat.css), and its face; null when it is gone. */
function dying(scene, kind, vars = {}) {
  const el = unitEl(scene.id)
  if (!el) return null
  if (kind === 'stone') el.classList.add('is-petrifying')
  else { el.classList.add('is-dying'); el.dataset.death = kind }
  for (const [name, value] of Object.entries(vars)) el.style.setProperty(name, `${value}ms`)
  const body = face(el)
  gsap.killTweensOf(body)
  return { el, body }
}

/** Less motion: the veil shows, the card fades out at the end. */
const fadeOnly = (body, dur) => gsap.to(body, { opacity: 0, duration: 0.25, delay: Math.max(0, sec(dur) - 0.3) })

/** Cracks with a tremor, turns to stone, breaks and topples out. */
function dieStone({ params: p, dur }, scene) {
  const it = dying(scene, 'stone')
  if (!it) return null
  if (reducedMotion()) return fadeOnly(it.body, dur)
  return gsap.timeline()
    .to(it.body, { keyframes: { x: [0, -3, 3, -2, 2, 0] }, duration: sec(p.crackMs), ease: 'none' })
    .to(it.body, { y: '+=3', scale: 0.98, duration: sec(p.crumbleAt - p.crackMs), ease: 'none' })
    .to(it.body, { y: '+=19', scale: 0.88, rotation: 6, opacity: 0, duration: sec(dur - p.crumbleAt), ease: 'power2.in' })
}

/** The stone breaks: chunks fall, dust rises and the floor gives a little (what useBoardFX did). */
function dieCrumble(entry, { place }) {
  combatFX.death(place.x, place.y, { size: place.h * 0.6 })
  spellFX.rubble({ x: place.x, y: place.y, w: place.h * 0.72, h: place.h })
  if (!reducedMotion() && combatSettings.shake) combatFX.shake(5, Math.PI / 2)
  combatFX.play('puff', place.x, place.y + place.h * 0.34, { size: place.h })
}

/** A blue rime closes over the card; it holds; it bursts. */
function dieFreeze({ params: p, dur }, scene) {
  const it = dying(scene, 'ice', { '--death-veil-ms': p.veilMs })
  if (!it) return null
  if (reducedMotion()) return fadeOnly(it.body, dur)
  return gsap.timeline()
    .set(it.body, { filter: 'saturate(1) brightness(1)' })
    .to(it.body, { filter: 'saturate(0.3) brightness(1.15)', duration: sec(p.veilMs), ease: 'steps(4)' })
    .to(it.body, { scale: 1.03, duration: sec(p.shatterAt - p.veilMs), ease: 'none' }) // still, tense
    .to(it.body, { scaleX: 1.08, scaleY: 0.95, duration: 0.06, ease: 'none' }) // it bursts (60 ms, under 12%)
    .set(it.body, { opacity: 0 })
}
function dieCrystals({ dur }, { place }) {
  const s = scaleOf(place.h)
  inflow(place.x, place.y, s, { n: 12, ramp: 'ice', sprite: 'frost', dur: sec(dur), reach: [40, 70], size: [6, 12] })
}
function dieShatter({ params: p, dur }, { place }) {
  const s = scaleOf(place.h)
  flash(place.x, place.y, s, 'ice', { size: 0.9 })
  debris(place.x, place.y, s, { n: p.chips, ramp: p.ramp, sprites: ['shard', 'shard2', 'crystal'], speed: 240, up: [60, 280], floor: place.y + place.h * 0.45, life: [0.4, sec(dur)] })
  mark(place.x, place.y + place.h * 0.4, s, { sprite: 'frost', ramp: 'ice', size: 90, add: 1, alpha: 0.45, life: 1.2 })
}

/** A black silhouette that flickers white, then is gone in sparks. */
function dieSilhouette({ params: p, dur }, scene) {
  const it = dying(scene, 'lightning')
  if (!it) return null
  if (reducedMotion()) return fadeOnly(it.body, dur)
  const tl = gsap.timeline().set(it.body, { filter: 'brightness(1) contrast(1)' })
  const flick = sec(p.dissolveAt) / (p.flickers * 2)
  for (let i = 0; i < p.flickers; i++) {
    tl.to(it.body, { filter: 'brightness(0) contrast(2)', duration: flick, ease: 'steps(1)' })
    tl.to(it.body, { filter: 'brightness(3) contrast(2)', duration: flick, ease: 'steps(1)' })
  }
  return tl.to(it.body, { filter: 'brightness(0) contrast(2)', opacity: 0, scale: 0.94, duration: sec(p.dissolveMs), ease: 'steps(5)' })
}
function dieArcs({ dur }, { place }) {
  const s = scaleOf(place.h), w = place.h * 0.36, h = place.h * 0.5
  for (let i = 0; i < 3; i++) {
    lightning(place.x + rand(-w, w), place.y - h, place.x + rand(-w, w), place.y + h, s, { width: 3.5, life: 0.12, delay: (i * sec(dur)) / 3, rough: 14, branches: 1 })
  }
}
function dieSparks({ params: p }, { place }) {
  const s = scaleOf(place.h)
  sparks(place.x, place.y, s, { n: p.n, ramp: p.ramp, speed: [160, 480], g: 300 })
  flash(place.x, place.y, s, 'bolt', { size: 0.8, core: false })
}

/** It runs down from the top, darkening, into a pool. */
function dieMelt({ params: p, dur }, scene) {
  const it = dying(scene, 'melt', { '--death-veil-ms': p.veilMs })
  if (!it) return null
  if (reducedMotion()) return fadeOnly(it.body, dur)
  return gsap.timeline()
    .set(it.body, { clipPath: 'inset(0% 0% 0% 0%)' })
    .to(it.body, { clipPath: 'inset(100% 0% 0% 0%)', y: '+=12', duration: sec(p.meltMs), delay: sec(p.meltAt), ease: 'steps(9)' })
    .set(it.body, { opacity: 0 })
}
function dieDrip({ params: p, dur }, { place }) {
  const s = scaleOf(place.h)
  for (let i = 0; i < p.n; i++) {
    vfx.emit('mid', { x: place.x + rand(-0.32, 0.32) * place.h * 0.7, y: place.y - place.h * rand(0.1, 0.4), sprite: 'drop', ramp: p.ramp, vy: rand(20, 60), g: 700 * s, floor: place.y + place.h * 0.45, size: rand(5, 9) * s, end: 4 * s, life: rand(0.35, sec(dur)), delay: rand(0, sec(dur) * 0.6), u0: 0.1, u1: 0.7 })
  }
}
function diePuddle({ params: p, dur }, { place }) {
  const s = scaleOf(place.h)
  mark(place.x, place.y + place.h * 0.42, s, { sprite: 'splat', ramp: p.ramp, size: 100, grow: 1.3, life: sec(dur) + 0.6, alpha: 0.7, squash: 0.4 })
  smoke(place.x, place.y + place.h * 0.38, s, { n: 3, ramp: 'dark', flat: 0.4, alpha: 0.35, rise: 10 })
}

/** It brightens and rises, and fades in the light. */
function dieAscend({ params: p, dur }, scene) {
  const it = dying(scene, 'holy')
  if (!it) return null
  if (reducedMotion()) return fadeOnly(it.body, dur)
  return gsap.timeline()
    .set(it.body, { filter: 'brightness(1) saturate(1)' })
    .to(it.body, { filter: 'brightness(2.2) saturate(0.4)', duration: sec(p.brightMs), ease: 'steps(4)' })
    .to(it.body, { y: `-=${scene.place.h * 0.35}`, opacity: 0, duration: sec(p.riseMs), ease: 'power1.in' })
}
function dieLight({ dur }, { place }) {
  const s = scaleOf(place.h)
  pillar(place.x, place.y, s, { height: 240, life: sec(dur) * 0.8, alpha: 0.6 })
  shafts(place.x, place.y, s, { n: 6, length: 90, life: sec(dur) * 0.7, alpha: 0.35 })
  embers(place.x, place.y, s, { n: 12, ramp: 'holy', rise: [80, 160] })
}

/** The rim chars, the whole card goes to ash, and the ash is gone. */
function dieBurn({ params: p, dur }, scene) {
  const it = dying(scene, 'fire', { '--death-veil-ms': p.veilMs })
  if (!it) return null
  if (reducedMotion()) return fadeOnly(it.body, dur)
  return gsap.timeline()
    .set(it.body, { filter: 'sepia(0) brightness(1)' })
    .to(it.body, { filter: 'sepia(0.8) brightness(0.75)', duration: sec(p.ashAt), ease: 'steps(4)' })
    .to(it.body, { filter: 'sepia(1) brightness(0.15)', opacity: 0, y: '-=6', duration: sec(p.ashMs), ease: 'steps(6)' })
}
function dieFlames({ dur }, { place }) {
  const s = scaleOf(place.h)
  flash(place.x, place.y, s, 'fire', { size: 0.8, core: false })
  embers(place.x, place.y + place.h * 0.2, s, { n: 14, ramp: 'fire', sprite: 'flame', size: [8, 14], rise: [60, 140], life: [0.3, sec(dur)] })
}
function dieAsh({ params: p, dur }, { place }) {
  const s = scaleOf(place.h)
  embers(place.x, place.y, s, { n: p.n, ramp: 'ember', spread: place.h * 0.3, rise: [70, 150], life: [0.5, sec(dur)] })
  smoke(place.x, place.y, s, { n: 4, ramp: 'soot', alpha: 0.4, rise: 40 })
  mark(place.x, place.y + place.h * 0.4, s, { sprite: 'scorch', ramp: 'soot', size: 80, life: 1.4 })
}

/** A heavy blow: the card is thrown out along the blow, turning. */
function dieThrown({ params: p, dur }, scene) {
  const it = dying(scene, 'thrown')
  if (!it) return null
  if (reducedMotion()) return fadeOnly(it.body, dur)
  const a = scene.angle ?? -Math.PI / 2, d = scene.place.h * p.reach
  const turn = Math.cos(a) >= 0 ? p.turn : -p.turn
  return gsap.timeline()
    .to(it.body, { x: Math.cos(a) * d, y: Math.sin(a) * d * 0.6 - scene.place.h * 0.2, rotation: turn, duration: sec(p.flyMs) * 0.55, ease: 'power2.out' })
    .to(it.body, { y: `+=${scene.place.h * 0.4}`, rotation: turn * 2, opacity: 0, duration: sec(p.flyMs) * 0.45, ease: 'power2.in' })
}
function dieDust(entry, { place, angle }) {
  const s = scaleOf(place.h)
  smoke(place.x, place.y + place.h * 0.38, s, { n: 6, ramp: 'dust', flat: 0.35, dir: angle, spread: 0.8, speed: [60, 160], alpha: 0.45, rise: 8 })
  debris(place.x, place.y, s, { n: 5, ramp: 'stone', dir: angle, floor: place.y + place.h * 0.45 })
}

/** A machine: its picture fails in lines, it jerks, and goes dark. */
function dieFail({ params: p, dur }, scene) {
  const it = dying(scene, 'machine', { '--death-veil-ms': p.veilMs })
  if (!it) return null
  if (reducedMotion()) return fadeOnly(it.body, dur)
  const tl = gsap.timeline()
  const step = sec(p.offAt) / p.jerks
  for (let i = 0; i < p.jerks; i++) tl.to(it.body, { x: (i % 2 ? -1 : 1) * (2 + i), duration: step, ease: 'steps(1)' })
  return tl.to(it.body, { x: 0, filter: 'brightness(0.2) grayscale(1)', duration: 0.08, ease: 'steps(1)' })
    .to(it.body, { opacity: 0, duration: sec(dur - p.offAt) - 0.08, ease: 'steps(4)' })
}
function dieSmoke({ dur }, { place }) {
  smoke(place.x, place.y, scaleOf(place.h), { n: 6, ramp: 'soot', alpha: 0.5, rise: 50, life: [0.5, sec(dur) + 0.3] })
}

/** A legendary: it holds still, the gold rises in it, and it breaks in light. */
function dieLegend({ params: p, dur }, scene) {
  const it = dying(scene, 'legendary')
  if (!it) return null
  if (reducedMotion()) return fadeOnly(it.body, dur)
  return gsap.timeline()
    .set(it.body, { filter: 'brightness(1) saturate(1)' })
    .to(it.body, { y: -4, duration: sec(p.holdMs), ease: 'power1.out' })
    .to(it.body, { filter: 'brightness(2.4) saturate(0.6)', scale: 1.04, duration: sec(p.glowMs), ease: 'steps(5)' })
    .set(it.body, { opacity: 0 }, sec(p.breakAt))
}

/** A hero falls: the blasts, the chips and the rubble (what the board drew at the end of a match). */
function dieHero({ params: p }, { place, side }) {
  if (reducedMotion()) return
  holograms.fall(side)
  combatFX.play('explosion', place.x, place.y, { size: place.h * 1.25 })
  spellFX.chips(place.x, place.y, -Math.PI / 2, { n: 30 })
  combatFX.play('explosion', place.x + place.h * 0.14, place.y + place.h * 0.12, { delay: sec(p.second), size: place.h })
  spellFX.rubble({ x: place.x, y: place.y, w: place.h * 0.6, h: place.h * 0.8 }, { delay: sec(p.rubbleAt) })
}

export const DEATH_CARD_OPS = {
  'die.burn': dieBurn,
  'die.thrown': dieThrown,
  'die.fail': dieFail,
  'die.legend': dieLegend,
  'die.stone': dieStone,
  'die.freeze': dieFreeze,
  'die.silhouette': dieSilhouette,
  'die.melt': dieMelt,
  'die.ascend': dieAscend,
}
export const DEATH_FX_OPS = {
  'die.flames': dieFlames,
  'die.ash': dieAsh,
  'die.dust': dieDust,
  'die.smoke': dieSmoke,
  'die.hero': dieHero,
  'die.crumble': dieCrumble,
  'die.crystals': dieCrystals,
  'die.shatter': dieShatter,
  'die.arcs': dieArcs,
  'die.sparks': dieSparks,
  'die.drip': dieDrip,
  'die.puddle': diePuddle,
  'die.light': dieLight,
}
