/*
 * What a giant weapon of the shop (holograms/weapons.js) leaves in the air, with the same particles as
 * everything else: the tail of what it lets go, and what bursts out where it lands. It only goes with a blow
 * that is already on its way: it changes neither when it leaves nor when it lands.
 */
import { load, vfx } from './target.js'
import { TAU, embers, flash, lightning, mark, rand, rich, ring, scaleOf, smoke, sparks, wake } from './kit.js'

/*
 * What each air (engine/plotScene.js) sheds on its way: the pieces, how they move (rise: px/s up, or down
 * if it is less than 0) and how long they last. bolts: it crackles. waves: two ribbons wave round it.
 */
const SHEDS = {
  ember: { sprites: ['core', 'core', 'flame'], size: [4, 11], rise: 34, turb: 16, life: [0.35, 0.8] },
  spark: { sprites: ['star', 'core'], size: [6, 13], rise: 6, turb: 8, life: [0.25, 0.6], spin: 3 },
  mote: { sprites: ['core', 'glow'], size: [5, 13], rise: 0, turb: 34, life: [0.35, 0.8], swirl: 5 },
  soul: { sprites: ['wisp', 'flame2', 'core'], size: [8, 18], rise: 26, turb: 30, life: [0.4, 0.9] },
  storm: { sprites: ['splinter', 'core'], size: [5, 12], rise: 0, turb: 10, life: [0.14, 0.34], bolts: true },
  snow: { sprites: ['flake', 'flake', 'core'], size: [6, 13], rise: -26, turb: 18, life: [0.5, 1.1], spin: 2.4, waves: true },
  pyre: { sprites: ['flame', 'core', 'flame'], size: [5, 14], rise: 44, turb: 18, life: [0.35, 0.8] },
  kitchen: { sprites: ['core', 'glow'], size: [5, 12], rise: 30, turb: 14, life: [0.35, 0.8] },
  orbit: { sprites: ['star', 'core'], size: [6, 13], rise: 0, turb: 30, life: [0.35, 0.8], swirl: 5, spin: 2 },
  bloom: { sprites: ['leaf', 'leaf', 'core'], size: [7, 14], rise: -24, turb: 22, life: [0.5, 1.1], spin: 3 },
  censer: { sprites: ['core', 'flame', 'glow'], size: [5, 13], rise: 26, turb: 20, life: [0.4, 0.9] },
  tide: { sprites: ['bubble', 'core', 'bubble'], size: [6, 13], rise: 20, turb: 24, life: [0.4, 0.9] },
  grace: { sprites: ['feather', 'star', 'core'], size: [7, 15], rise: -14, turb: 16, life: [0.5, 1.1], spin: 1.6 },
  song: { sprites: ['star', 'core', 'star'], size: [6, 13], rise: 22, turb: 26, life: [0.35, 0.8], spin: 2.4, swirl: 3 },
  ballad: { sprites: ['flame', 'core', 'star'], size: [5, 13], rise: 36, turb: 20, life: [0.35, 0.8] },
  serenade: { sprites: ['star', 'star', 'glow'], size: [6, 14], rise: 4, turb: 30, life: [0.4, 0.9], swirl: 5, spin: 3 },
  hymn: { sprites: ['flake', 'star', 'core'], size: [6, 13], rise: -12, turb: 20, life: [0.5, 1.1], spin: 2.4, waves: true },
  thunder: { sprites: ['splinter', 'star', 'core'], size: [5, 12], rise: 0, turb: 14, life: [0.16, 0.4], bolts: true },
}
const airOf = ({ air }) => SHEDS[air] || SHEDS.ember

/** Pieces of what lives round it, born at (x, y) of the page. */
export function shed(weapon, x, y, s, n, { spread = 6, speed = 40 } = {}) {
  const kind = airOf(weapon)
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU), v = rand(0.2, 1) * speed * s, d = rand(...kind.size) * s
    vfx.emit('top', {
      x: x + rand(-spread, spread) * s, y: y + rand(-spread, spread) * s, vx: Math.cos(a) * v, vy: Math.sin(a) * v - kind.rise * s, g: -kind.rise * s, drag: 2, turb: kind.turb * s,
      sprite: kind.sprites[i % kind.sprites.length], ramp: weapon.ramp, size: d, end: d * 0.35, spin: (kind.spin || 0) * (i % 2 ? 1 : -1), swirl: (kind.swirl || 0) * (i % 2 ? 1 : -1),
      life: rand(...kind.life), u0: 0.05, u1: 0.75, fade: 0.05,
    })
  }
}

const STEP = 26 // ms between two lots of pieces shed on the way
/** What follows something it let go, `h` the height of who it is for: at(x, y) in each frame of its flight, gone() when it lands. */
export function tail(weapon, h) {
  const s = scaleOf(h) * (weapon.heavy ? 1.35 : 1), kind = airOf(weapon)
  const body = wake(s, { ramp: weapon.ramp, width: 34, last: 0.3, u: 0.12, erode: 0.18, alpha: 0.9 })
  const waves = kind.waves && rich() ? [-1, 1].map(side => ({ side, line: wake(s, { ramp: 'emerald', width: 11, last: 0.42, u: 0.3, alpha: 0.7, fine: true }) })) : []
  const born = performance.now()
  let last = born - STEP, was = null
  return {
    at(x, y) {
      const now = performance.now()
      body.push(x, y)
      for (const { side, line } of waves) line.push(x, y + side * (6 + 5 * Math.sin((now - born) / 42)) * s)
      vfx.emit('top', { x, y, sprite: 'glow', ramp: weapon.ramp, size: 54 * s, end: 18 * s, life: 0.12, alpha: 0.6, u0: 0.15, u1: 0.5, fade: 0 })
      if (now - last < STEP) return
      last = now
      shed(weapon, x, y, s, Math.max(1, Math.round(3 * load())))
      if (kind.bolts && was && rich()) lightning(was.x, was.y, x, y, s, { ramp: weapon.ramp, width: 4, life: 0.12, rough: 16, branches: 1 })
      was = { x, y }
    },
    gone() { body.stop(); for (const { line } of waves) line.stop() },
  }
}

/** Where a blow of it lands. thin: one of many, or an arrow's. foot: where the floor is under it. */
export function lands(weapon, x, y, h, { thin = false, foot = y + h * 0.44 } = {}) {
  const s = scaleOf(h) * (weapon.heavy ? 1.3 : 1), { ramp } = weapon, much = thin ? 0.5 : 1
  flash(x, y, s, ramp, { size: 0.9 * (thin ? 0.7 : 1) })
  ring(x, y, s, ramp, { from: 24, to: thin ? 110 : 180, life: 0.36, alpha: 0.6 })
  shed(weapon, x, y, s, Math.max(3, Math.round(22 * much * load())), { spread: 16, speed: 210 })
  sparks(x, y, s, { n: 14 * much, ramp, floor: foot })
  if (!weapon.heavy) return
  embers(x, foot - h * 0.1, s, { n: 20 * much, ramp, spread: 52, rise: [60, 200] })
  if (thin) return
  // It gives the floor what is left of its weight
  mark(x, foot, s, { sprite: 'crack', ramp: 'soot', size: 120, squash: 0.42, alpha: 0.75, life: 1.8 })
  mark(x, foot, s, { sprite: 'crack', ramp, size: 104, squash: 0.42, alpha: 0.8, life: 0.9, add: 1 })
  smoke(x, foot, s, { n: 7, ramp: 'dust', flat: 0.35, speed: [60, 200], rise: 10, alpha: 0.45, life: [0.5, 1] })
}

/** It answers a magic its hero does. */
export function flares(weapon, x, y, h) {
  const s = scaleOf(h)
  flash(x, y, s, weapon.ramp, { size: 0.8, core: false })
  ring(x, y, s, weapon.ramp, { from: 16, to: 120, life: 0.35, alpha: 0.6 })
  shed(weapon, x, y, s, Math.max(3, Math.round(12 * load())), { spread: 10, speed: 130 })
}

/** The heavy one lets go: what it burns at its mouth, away from where it shoots (heading, in radians). */
export function recoils(weapon, x, y, h, heading) {
  const s = scaleOf(h)
  flash(x, y, s, weapon.ramp, { size: 0.9 })
  smoke(x - Math.cos(heading) * 14 * s, y - Math.sin(heading) * 14 * s, s, { n: 5, ramp: 'dust', speed: [30, 110], alpha: 0.4, rise: 16 })
  sparks(x, y, s, { n: 12, ramp: weapon.ramp })
}
