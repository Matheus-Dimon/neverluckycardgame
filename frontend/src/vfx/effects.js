/*
 * What each thing that happens looks like: blows by weapon and by what they hit, the elements of the
 * spells, healing, wards and the rest. Every effect has its moment of impact and what lingers after.
 * x, y: the centre of what is hit, h: its height in px (a card, a hero).
 */
import { vfx } from './target.js'
import {
  TAU, aim, arc, coil, count, debris, embers, extra, flash, glare, inflow, lamp, light, lightning, mark, outline, pick, pillar, point, rand, rich, ring, scaleOf, shafts, slit, smoke, sparks, wake,
} from './kit.js'

/* ── blows ─────────────────────────────────────────────────── */
/** Blood, ichor, water: drops flying along their speed, falling and landing. */
function droplets(x, y, s, { n = 10, ramp = 'blood', dir, spread = 1.3, speed = [90, 340], floor = 0, size = [7, 13], delay = 0 } = {}) {
  for (let i = 0, m = count(n); i < m; i++) {
    const a = dir === undefined ? rand(-Math.PI, 0) : dir + rand(-spread, spread)
    const v = rand(speed[0], speed[1]) * s
    const d = rand(size[0], size[1]) * s
    vfx.emit('mid', {
      x, y, sprite: 'drop', ramp, vx: Math.cos(a) * v, vy: Math.sin(a) * v - rand(30, 160) * s, g: 1300 * s, floor, drag: floor ? 0 : 1.5,
      stretch: 2.4, size: d, end: d * 0.7, life: rand(0.35, 0.7), delay: delay + rand(0, 0.04), u0: rand(0, 0.35), u1: 0.6, aspect: 0.62, fade: 0,
    })
  }
}

/** What a blow knocks off, by what the target is made of (utils/soundContext MATERIAL). */
function matter(material, x, y, s, angle, floor, power) {
  const dir = angle
  switch (material) {
    case 'armor':
      sparks(x, y, s, { n: 16 * power, dir, spread: 1.4, floor, speed: [240, 700] })
      debris(x, y, s, { n: 5, ramp: 'steel', dir, floor, size: [4, 8] })
      break
    case 'stone':
      debris(x, y, s, { n: 9 * power, ramp: 'stone', dir, floor })
      sparks(x, y, s, { n: 5, dir, spread: 1.3, floor })
      break
    case 'bone':
      debris(x, y, s, { n: 8 * power, ramp: 'bone', dir, floor, sprites: ['shard2', 'splinter'], size: [6, 12] })
      break
    case 'slime':
      droplets(x, y, s, { n: 14 * power, ramp: 'poison', dir, floor })
      break
    case 'spirit':
      for (let i = 0, n = count(8 * power); i < n; i++) {
        const a = dir + rand(-1.6, 1.6), v = rand(60, 210) * s
        vfx.emit('top', { x, y, sprite: 'wisp', ramp: 'arcane', vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 3.5, turb: 9 * s, stretch: 2, size: rand(14, 24) * s, end: 6 * s, life: rand(0.35, 0.7), u0: 0, u1: 0.7 })
      }
      break
    case 'hide':
      debris(x, y, s, { n: 5 * power, ramp: 'wood', dir, floor, size: [4, 9], sprites: ['shard2', 'splinter'] })
      droplets(x, y, s, { n: 7 * power, dir, floor })
      break
    default: // flesh
      droplets(x, y, s, { n: 10 * power, dir, floor })
  }
}

/** Dust that rolls away along the floor from a foot or a blow (dir: only that way). */
function roll(x, y, s, { n = 6, dir, delay = 0, speed = [90, 230], size = [14, 23], alpha = 0.44 } = {}) {
  smoke(x, y, s, { n, ramp: 'dust', dir, spread: dir === undefined ? Math.PI : 1, size, grow: 1.7, speed, flat: 0.22, drag: 4.4, rise: 4, alpha, life: [0.4, 0.75], delay: [delay, delay + 0.05] })
}

/** The floor answers a blow: a low ring opens along it, dust rolls out and chips jump. */
function quake(x, y, s, power, { dust = 7, chips = 4, to = 122 } = {}) {
  if (!rich()) return
  ring(x, y, s, 'dust', { from: 34, to: to * power, life: 0.36, squash: 0.36, add: 0.6, alpha: 0.5, delay: 0.015 })
  roll(x, y + 5 * s, s, { n: extra(dust) * power, delay: 0.02 })
  debris(x, y, s, { n: extra(chips) * power, up: [110, 330], speed: 190, floor: y + 8 * s, size: [4, 9] })
}

/**
 * A figure leaps at its target: dust where it leaves the floor and where it comes down, and the air it
 * opens on the way. from, to: its feet; leaves, lands: in seconds from now.
 */
export function leap(from, to, h, leaves, lands) {
  if (!rich()) return
  const s = scaleOf(h), angle = Math.atan2(to.y - from.y, to.x - from.x), c = Math.cos(angle), k = Math.sin(angle)
  roll(from.x, from.y, s, { n: extra(7), dir: angle + Math.PI, delay: leaves, alpha: 0.5 })
  for (let i = 0, n = count(extra(16)); i < n; i++) {
    const t = rand(0.12, 0.95), on = t * t * (3 - 2 * t), side = rand(-0.2, 0.2) * h, v = rand(150, 320) * s
    vfx.emit('top', {
      x: from.x + (to.x - from.x) * on - k * side, y: from.y + (to.y - from.y) * on + c * side - h * (Math.sin(t * Math.PI) * 0.34 + rand(0.12, 0.7)),
      delay: leaves + t * (lands - leaves), sprite: 'streak', ramp: 'steel', vx: c * v, vy: k * v, drag: 3, stretch: 13,
      size: rand(6, 10) * s, end: 3 * s, life: rand(0.14, 0.26), alpha: 0.42, u0: 0.1, u1: 0.65, fade: 0.2,
    })
  }
  roll(to.x, to.y, s, { n: extra(6), delay: lands })
  ring(to.x, to.y, s, 'dust', { from: 26, to: 96, life: 0.3, squash: 0.36, add: 0.6, alpha: 0.42, delay: lands })
}

/** A figure runs at its target: dust behind its feet at each step, and more where it brakes. steps: [{ x, y, at (ms from now) }]. */
export function dash(steps, h) {
  if (!rich()) return
  const s = scaleOf(h)
  steps.forEach(({ x, y, at }, i) => {
    const next = steps[i + 1], last = steps[i - 1], a = next ? { x, y } : last, b = next || { x, y }
    const dir = Math.atan2(b.y - a.y, b.x - a.x) + (next ? Math.PI : 0) // (as it brakes, the dust goes on)
    roll(x, y, s * (next ? 0.7 : 1), { n: extra(next ? 3 : 6), dir, delay: at / 1000, alpha: 0.42 })
  })
}

/** A card drives forward: the dust it kicks back from its foot (x, y), `delay` s from now. */
export function spring(x, y, h, angle, delay) {
  roll(x, y, scaleOf(h), { n: extra(7), dir: angle + Math.PI, delay, alpha: 0.5 })
}

/** The weapon catches the light at the top of its swing, `delay` s from now. */
export function glint(x, y, h, delay) {
  if (!rich()) return
  const s = scaleOf(h)
  vfx.emit('top', { x, y, delay, sprite: 'star', ramp: 'metal', size: 14 * s, end: 58 * s, life: 0.17, spin: 3.4, rot: 0, u0: 0, u1: 0.35, fade: 0.1 })
  glare(x, y, s, -0.42, { length: 104, width: 6, delay: delay + 0.03, life: 0.12, alpha: 0.6 })
}

/** Speed lines behind a lunge, just before it connects. */
export function rushLines(x, y, h, angle, delay) {
  const s = scaleOf(h)
  for (let i = 0, n = count(9) + count(extra(7)); i < n; i++) {
    const back = rand(0.5, 1.15) * h, side = rand(-0.34, 0.34) * h
    vfx.emit('top', {
      x: x - Math.cos(angle) * back - Math.sin(angle) * side, y: y - Math.sin(angle) * back + Math.cos(angle) * side, delay: delay + rand(0, 0.07),
      sprite: 'streak', ramp: 'steel', vx: Math.cos(angle) * 520 * s, vy: Math.sin(angle) * 520 * s, drag: 4, stretch: 9,
      size: rand(7, 12) * s, end: 3 * s, life: rand(0.09, 0.15), alpha: 0.45, u0: 0.1, u1: 0.6, fade: 0.3,
    })
  }
}

/** The jaws close on it: two rows of fangs that meet at the contact (`delay` s from now). */
export function jaws(x, y, h, delay) {
  const s = scaleOf(h)
  const shut = Math.max(0, delay - 0.09)
  const k = 32 // drag: each tooth covers v/k px and stops
  for (const row of [-1, 1]) {
    for (const [at, big] of [[-0.25, 1], [-0.085, 0.72], [0.085, 0.72], [0.25, 1]]) {
      const from = row * h * (0.52 - Math.abs(at) * 0.25), to = row * h * (0.085 + (1 - big) * 0.05)
      vfx.emit('top', {
        x: x + at * h, y: y + from, delay: shut, sprite: 'fang', ramp: 'bone', vy: (to - from) * k, drag: k, add: 0,
        size: 27 * s * big, rot: row < 0 ? 0 : Math.PI, life: 0.36, u0: 0, u1: 0.25, fade: 0,
      })
    }
  }
}

/** Sparks that leave the edge of a swept blade (kit.js arc), each the way the edge was going. */
function shavings(x, y, s, angle, side, n) {
  const r = 56 * s, ox = x - Math.cos(angle) * r * 0.82, oy = y - Math.sin(angle) * r * 0.82
  for (let i = 0, m = count(n); i < m; i++) {
    const k = rand(0.2, 1), a = angle + (k - 0.5) * 2.7 * side, on = a + side * 1.25, v = rand(170, 520) * s
    vfx.emit('top', {
      x: ox + Math.cos(a) * r, y: oy + Math.sin(a) * r, delay: k * 0.07, sprite: 'streak', ramp: 'metal', vx: Math.cos(on) * v, vy: Math.sin(on) * v, g: 500 * s, drag: 2.6,
      stretch: 8, size: rand(6, 11) * s, end: 3 * s, life: rand(0.18, 0.4), u0: 0, u1: 0.75, fade: 0,
    })
  }
}

/**
 * A physical hit. kind: slash, claw, bite, stab, heavy, arrow, stone, blunt. angle: the way it came.
 * material: what the target is made of; damage: how hard: it sets the reach, and from 6 on a slash
 * comes back the other way and the stone glows where a heavy blow broke it (flourishes: kit.js rich).
 */
export function strike(x, y, h, { kind = 'blunt', angle = -Math.PI / 2, damage = 3, material = 'flesh' } = {}) {
  const s = scaleOf(h), power = Math.max(0.75, Math.min(1.5, 0.75 + damage * 0.075)), hard = damage >= 6
  const floor = y + h * 0.5, foot = y + h * 0.42
  const c = Math.cos(angle), k = Math.sin(angle), px = -k, py = c // along the blow, and across it
  const cx = x - c * h * 0.1, cy = y - k * h * 0.1 // the near side, where they meet
  const side = Math.random() < 0.5 ? -1 : 1

  flash(cx, cy, s, 'metal', { size: (kind === 'heavy' ? 0.95 : kind === 'arrow' ? 0.5 : 0.62) * (hard ? 1.15 : 1) })
  light(cx, cy, h * (kind === 'heavy' ? 1.5 : 1.05) * (hard ? 1.2 : 1), 'warm', { life: 0.24, strength: hard ? 0.75 : 0.6 })
  ring(cx, cy, s, 'metal', { from: 14, to: (kind === 'arrow' ? 78 : 124) * power, life: 0.2, alpha: 0.4, squash: 0.56, rot: angle + Math.PI / 2 }) // facing the blow

  if (kind === 'slash') {
    const lx = (px * 0.36 + c * 0.1 * side) * h, ly = (py * 0.36 + k * 0.1 * side) * h // the cut, leaning along the blow
    arc(cx, cy, s * Math.min(1.35, power), angle, { side, echo: rich() })
    slit(cx - lx, cy - ly, cx + lx, cy + ly, s, { width: 7, life: 0.42, delay: 0.035, drawTime: 0.05 })
    glare(cx, cy, s, Math.atan2(ly, lx), { length: 205 * power })
    if (hard && rich()) {
      arc(cx, cy, s * power * 0.88, angle, { side: -side, width: 12, delay: 0.075, life: 0.28 })
      const mx = (px * 0.34 - c * 0.17 * side) * h, my = (py * 0.34 - k * 0.17 * side) * h
      slit(cx + mx, cy + my, cx - mx, cy - my, s, { width: 7, life: 0.4, delay: 0.1, drawTime: 0.05 })
    }
    shavings(cx, cy, s * Math.min(1.35, power), angle, side, extra(12) * power)
    sparks(cx, cy, s, { n: 18 * power, dir: angle + side * 0.45, spread: 0.95, speed: [200, 700], floor })
  } else if (kind === 'claw') {
    const a = angle + 0.85 * side, dx = Math.cos(a) * h * 0.44, dy = Math.sin(a) * h * 0.44
    for (let i = -1; i <= 1; i++) {
      const ox = -Math.sin(a) * i * h * 0.17, oy = Math.cos(a) * i * h * 0.17, delay = (i + 1) * 0.018
      slit(cx - dx + ox, cy - dy + oy, cx + dx + ox, cy + dy + oy, s, { ramp: 'metal', width: 10, life: 0.34, delay, bend: 9 * side, drawTime: 0.065 })
      // the scratch that stays
      slit(cx - dx + ox, cy - dy + oy, cx + dx * 0.9 + ox, cy + dy * 0.9 + oy, s, { ramp: 'crimson', width: 6, life: 0.85, delay: delay + 0.02, bend: 9 * side, drawTime: 0.07, add: 0.15, hot: false, u: 0.25 })
    }
    glare(cx, cy, s, a, { length: 180 * power, alpha: 0.6 })
    sparks(cx, cy, s, { n: 8, dir: a, spread: 0.6, floor })
    sparks(cx + dx * 0.8, cy + dy * 0.8, s, { n: extra(12) * power, dir: a, spread: 0.45, speed: [260, 720], floor, jitter: 16 })
    droplets(cx, cy, s, { n: 8 * power, dir: a, spread: 0.8, floor })
  } else if (kind === 'bite') {
    for (const row of [-1, 1]) {
      droplets(cx, cy + row * h * 0.1, s, { n: 13 * power, dir: row < 0 ? -0.3 : Math.PI + 0.3, spread: 1.5, speed: [130, 420], floor, size: [8, 15] })
      for (const at of [-0.25, -0.085, 0.085, 0.25]) {
        const bx = x + at * h, by = y + row * h * (0.1 - Math.abs(at) * 0.12)
        slit(bx - 1, by - row * h * 0.05, bx + 1, by + row * h * 0.07, s, { ramp: 'crimson', width: 7, life: 0.7, delay: 0.03, drawTime: 0.05, add: 0.2, hot: false, u: 0.2 })
      }
    }
    glare(cx, cy, s, 0, { length: 170 * power, alpha: 0.6 })
    debris(cx, cy, s, { n: extra(6), ramp: 'bone', sprites: ['shard2', 'splinter'], up: [90, 300], floor, size: [5, 9] }) // a chip or two of tooth
    sparks(cx, cy, s, { n: 10 * power, speed: [120, 420], floor })
  } else if (kind === 'stab') {
    slit(cx - c * h * 0.55, cy - k * h * 0.55, cx + c * h * 0.46, cy + k * h * 0.46, s, { width: 16, life: 0.32, drawTime: 0.045 })
    glare(cx, cy, s, angle, { length: 240 * power })
    sparks(x + c * h * 0.16, y + k * h * 0.16, s, { n: 20 * power, dir: angle, spread: 0.32, speed: [320, 820], floor })
    // the air it goes through opens in rings along the thrust
    for (const [at, to, delay] of rich() ? [[-0.14, 84, 0.015], [0.14, 62, 0.04], [0.38, 42, 0.065]] : [[-0.14, 78, 0.015]]) {
      ring(cx + c * h * at, cy + k * h * at, s, 'steel', { from: 12, to: to * power, squash: 0.34, rot: angle + Math.PI / 2, life: 0.24, delay })
    }
  } else if (kind === 'heavy') {
    arc(cx, cy, s * 1.2, angle, { side, width: 23, sweep: 2.1, life: 0.36, echo: rich() })
    glare(cx, cy, s, angle + Math.PI / 2, { length: 230 * power, width: 16 })
    const broken = { sprite: 'crack', size: 118 * Math.max(1.25, power), squash: 0.46, rot: rand(0, TAU) }
    mark(x, y + h * 0.46, s, { ...broken, life: 1.4, alpha: 0.75, erode: 0.3 })
    if (hard && rich()) mark(x, y + h * 0.46, s, { ...broken, ramp: 'ember', add: 1, life: 0.55, alpha: 0.75, erode: 0.75, u: [0.05, 0.85] }) // the stone glows where it broke
    smoke(x, y + h * 0.63, s, { n: 14, ramp: 'dust', size: [15, 25], grow: 1.6, speed: [110, 270], flat: 0.24, drag: 4.2, rise: 0, alpha: 0.44, life: [0.4, 0.72] }) // under the card: its numbers stay in sight
    debris(x, y + h * 0.3, s, { n: 14 * power, ramp: 'stone', up: [160, 430], speed: 230, floor, size: [7, 15], life: [0.7, 1.15] })
    ring(x, y + h * 0.34, s, 'dust', { from: 40, to: 212, life: 0.4, squash: 0.45, add: 0.55, alpha: 0.7 })
    if (rich()) ring(x, y + h * 0.4, s, 'dust', { from: 30, to: 150, life: 0.42, squash: 0.4, add: 0.55, alpha: 0.45, delay: 0.09 })
    sparks(cx, cy, s, { n: 14, floor, speed: [200, 600] })
    sparks(cx, cy, s, { n: extra(12) * power, dir: angle, spread: 0.8, floor, speed: [320, 840] })
  } else if (kind === 'arrow') {
    // it goes in: splinters and sparks fly back, a few go through, and it smokes a little
    slit(cx - c * h * 0.6, cy - k * h * 0.6, cx, cy, s, { width: 8, life: 0.2, drawTime: 0.03 })
    glare(cx, cy, s, angle, { length: 215 * power, width: 10 })
    debris(cx, cy, s, { n: 13, ramp: 'wood', sprites: ['splinter'], speed: 240, up: [80, 320], floor, size: [11, 20], dir: angle + Math.PI, u: [0, 0.3] })
    sparks(cx, cy, s, { n: 15, dir: angle + Math.PI, spread: 1.2, speed: [180, 520], floor })
    sparks(cx + c * h * 0.12, cy + k * h * 0.12, s, { n: extra(11) * power, dir: angle, spread: 0.28, speed: [380, 900], floor })
    if (rich()) ring(cx + c * h * 0.1, cy + k * h * 0.1, s, 'steel', { from: 10, to: 112 * power, life: 0.28, alpha: 0.4, squash: 0.4, rot: angle + Math.PI / 2, delay: 0.035 })
    for (let i = 0, n = count(3); i < n; i++) {
      vfx.emit('mid', { x: cx, y: cy, sprite: 'feather', ramp: 'bone', vx: rand(-90, 90) * s, vy: -rand(40, 130) * s, drag: 4, g: 280 * s, turb: 9 * s, size: rand(11, 16) * s, spin: rand(-6, 6), life: rand(0.6, 1), u0: 0.1, u1: 0.5, fade: 0.04 })
    }
    smoke(cx, cy, s, { n: 3 + extra(4), ramp: 'dust', size: [14, 24], alpha: 0.4, life: [0.45, 0.85], speed: [20, 70], rise: 34, delay: [0.03, 0.16] })
  } else if (kind === 'stone') {
    debris(cx, cy, s, { n: 13 * power, ramp: 'stone', up: [90, 360], speed: 240, floor, size: [6, 15] })
    smoke(cx, cy, s, { n: 9, ramp: 'dust', size: [24, 40], alpha: 0.55, speed: [40, 150], life: [0.6, 1.1] })
    mark(x, y + h * 0.3, s, { sprite: 'crack', size: 92, squash: 0.55, life: 1, alpha: 0.7 })
    sparks(cx, cy, s, { n: 8, floor })
  } else {
    sparks(cx, cy, s, { n: 16 * power, dir: angle, spread: 1.5, floor })
  }

  matter(material, cx, cy, s, angle, floor, power)
  if (kind !== 'heavy') quake(x, foot, s, power, kind === 'arrow' ? { dust: 5, chips: 2, to: 100 } : undefined)
  if (kind !== 'arrow' && kind !== 'stone' && kind !== 'heavy') smoke(cx, cy, s, { n: 4, ramp: 'dust', size: [18, 30], alpha: 0.34, dir: angle, spread: 1.3, speed: [30, 120], life: [0.4, 0.75] })
  embers(cx, cy, s, { n: 3 + damage / 3 + extra(4 + damage * 0.6), size: [2.5, 4.5], spread: 18, life: [0.5, 1.15], delay: [0.04, 0.16], rise: [20, 70], turb: 8 })
}

/* ── elements ──────────────────────────────────────────────── */
function fire(x, y, h, s, floor, power) {
  flash(x, y, s, 'fire', { size: 0.9 * power })
  // the ball of fire: white at the heart, red as it dies, eaten from the edges
  for (let i = 0, n = count(18 * power); i < n; i++) {
    const a = rand(0, TAU), v = rand(30, 185) * s, d = rand(30, 48) * s * power
    vfx.emit('mid', {
      x: x + Math.cos(a) * 6 * s, y: y + Math.sin(a) * 6 * s, sprite: pick(['flame', 'flame2']), ramp: 'fire', vx: Math.cos(a) * v, vy: Math.sin(a) * v - 25 * s,
      drag: 5, g: -260 * s, turb: 6 * s, size: d * 0.7, end: d * 1.75, spin: rand(-2.4, 2.4), life: rand(0.3, 0.6), add: 0.8, erode: 1.05, u0: rand(0, 0.12), u1: 0.86, fade: 0,
    })
  }
  smoke(x, y - 4 * s, s, { n: 9 * power, ramp: 'smoke', size: [30, 46], rise: 56, delay: [0.09, 0.25], life: [0.85, 1.5], alpha: 0.56, turb: 10, speed: [15, 75] })
  sparks(x, y, s, { n: 30 * power, speed: [200, 720], floor, ramp: 'metal', u: 0.95, life: [0.35, 0.85], g: 1200 })
  embers(x, y, s, { n: 18 * power, spread: 30, rise: [30, 115], life: [1, 1.9] })
  debris(x, y, s, { n: 5, ramp: 'soot', up: [80, 280], floor, size: [4, 7], delay: 0.14 })
  ring(x, y, s, 'fire', { from: 30, to: 168 * power, life: 0.3, alpha: 0.5 })
  mark(x, y + h * 0.04, s, { size: 96 * power, squash: 0.82, alpha: 0.64, life: 1.9, delay: 0.04 })
  mark(x, y + h * 0.04, s, { ramp: 'ember', add: 1, size: 70 * power, squash: 0.82, alpha: 0.7, life: 1.35, delay: 0.05, erode: 0.95, u: [0.15, 0.85] })
  light(x, y, h * 1.7 * power, 'fire', { life: 0.5 })
}

function ice(x, y, h, s, floor, power) {
  flash(x, y, s, 'ice', { size: 0.78 * power })
  debris(x, y, s, { n: 17 * power, ramp: 'ice', sprites: ['crystal'], speed: 250, up: [40, 360], size: [12, 25], floor, g: 1100, life: [0.6, 1.05], u: [0, 0.25] })
  sparks(x, y, s, { n: 14, ramp: 'ice', speed: [200, 560], floor, u: 0.6 })
  // the cold that creeps out at its foot
  smoke(x, y + h * 0.55, s, { n: 9, ramp: 'ice', size: [22, 34], flat: 0.2, speed: [40, 150], rise: 1, alpha: 0.22, add: 0.1, life: [0.9, 1.5], turb: 6, u: [0.25, 0.7] })
  mark(x, y, s, { sprite: 'frost', ramp: 'ice', size: 94 * power, squash: 1.3, add: 0.5, alpha: 0.62, life: 1.6, delay: 0.03, rot: rand(-0.06, 0.06), u: [0.08, 0.34], erode: 0.6, grow: 1.08 })
  for (let i = 0, n = count(14); i < n; i++) {
    vfx.emit('top', {
      x: x + rand(-46, 46) * s, y: y - rand(10, 62) * s, sprite: 'flake', ramp: 'ice', vx: rand(-20, 20) * s, vy: rand(12, 55) * s, turb: 9 * s,
      size: rand(7, 13) * s, spin: rand(-2.5, 2.5), twinkle: rand(5, 9), delay: rand(0.05, 0.4), life: rand(1, 1.7), add: 0.85, u0: 0, u1: 0.35, fade: 0.15,
    })
  }
  ring(x, y, s, 'ice', { from: 24, to: 195 * power, life: 0.38 })
  light(x, y, h * 1.9 * power, 'ice', { life: 0.55 })
}

function storm(x, y, h, s, floor, power) {
  const top = y - 230 * s
  lightning(x + rand(-40, 40) * s, top, x, y, s, { width: 7.5 * power, life: 0.34 })
  lightning(x + rand(-70, 70) * s, top + 30 * s, x + rand(-6, 6), y, s, { width: 3, life: 0.2, delay: 0.085, branches: 1 })
  // it grounds itself around the target
  for (const side of [-1, 1]) lightning(x, y, x + side * rand(30, 48) * s, floor - rand(0, 8) * s, s, { width: 2.6, life: 0.22, delay: 0.04, branches: 1, rough: 11 })
  flash(x, y, s, 'bolt', { size: 0.85 * power })
  sparks(x, y, s, { n: 28 * power, ramp: 'bolt', speed: [220, 760], floor, u: 0.75, life: [0.2, 0.6] })
  smoke(x, y - 6 * s, s, { n: 5, ramp: 'smoke', size: [20, 34], alpha: 0.34, rise: 48, delay: [0.16, 0.3], life: [0.7, 1.2], speed: [10, 50] })
  mark(x, y + h * 0.3, s, { size: 66, squash: 0.5, alpha: 0.6, life: 1.4, delay: 0.05 })
  mark(x, y + h * 0.3, s, { sprite: 'crack', ramp: 'bolt', add: 1, size: 96 * power, squash: 0.45, alpha: 0.75, life: 0.9, delay: 0.04, u: [0.25, 0.75], erode: 0.6 })
  for (let i = 0, n = count(6); i < n; i++) {
    const ax = x + rand(-30, 30) * s, ay = y + rand(-42, 46) * s, a = rand(0, TAU), len = rand(16, 30) * s
    lightning(ax, ay, ax + Math.cos(a) * len, ay + Math.sin(a) * len, s, { width: 2.2, life: rand(0.07, 0.11), delay: 0.2 + i * 0.085 + rand(0, 0.04), branches: 1, rough: 7 })
  }
  ring(x, y, s, 'bolt', { from: 20, to: 175 * power, life: 0.26 })
  light(x, y - 30 * s, h * 2.4 * power, 'lightning', { life: 0.34 })
}

function holy(x, y, h, s, floor, power) {
  pillar(x, y + h * 0.3, s, { ramp: 'holy', width: 62 * power, height: 230, life: 0.78 })
  flash(x, y, s, 'holy', { size: 0.7 * power })
  mark(x, y + h * 0.34, s, { sprite: 'sigil', ramp: 'holy', add: 1, size: 108 * power, squash: 0.42, alpha: 0.85, life: 1.25, spin: 0.8, rot: 0, u: [0.2, 0.55], erode: 0.3 })
  embers(x, y + h * 0.28, s, { n: 18 * power, ramp: 'holy', rise: [40, 125], side: 24, life: [0.8, 1.5], turb: 8, size: [3, 7] })
  for (let i = 0, n = count(9); i < n; i++) {
    vfx.emit('top', { x: x + rand(-30, 30) * s, y: y - rand(80, 130) * s, sprite: 'star', ramp: 'holy', vy: rand(230, 360) * s, drag: 3, size: rand(9, 17) * s, delay: rand(0, 0.22), life: rand(0.45, 0.7), u0: 0, u1: 0.4, fade: 0.2 })
  }
  sparks(x, y + h * 0.3, s, { n: 14, ramp: 'holy', dir: -Math.PI / 2, spread: 1.25, speed: [150, 430], floor, u: 0.6 })
  ring(x, y + h * 0.3, s, 'holy', { from: 34, to: 190 * power, squash: 0.5, life: 0.45 })
  light(x, y, h * 2 * power, 'holy', { life: 0.6 })
}

function shadow(x, y, h, s, floor, power) {
  // it goes dark first, then the shadow takes hold
  vfx.emit('mid', { x, y, sprite: 'glow', ramp: 'dark', size: 80 * s * power, end: 165 * s * power, life: 0.42, alpha: 0.82, add: 0, u0: 0.55, u1: 0.95, fade: 0.2 })
  for (let i = 0, n = count(15 * power); i < n; i++) {
    const a = (i / n) * TAU + rand(-0.3, 0.3), r = rand(34, 66) * s, d = rand(20, 34) * s
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * 0.85
    vfx.emit('mid', {
      x: px, y: py, sprite: pick(['wisp', 'wisp', 'smoke']), ramp: i % 3 ? 'shadow' : 'dark', vx: (x - px) * 3.1 - Math.sin(a) * 80 * s, vy: (y - py) * 3.1 + Math.cos(a) * 80 * s,
      drag: 3.6, turb: 8 * s, stretch: 1.6, size: d, end: d * 1.5, delay: rand(0, 0.12), life: rand(0.6, 1.05), alpha: 0.85, add: i % 3 ? 0.45 : 0.1, erode: 0.8, u0: rand(0.05, 0.35), u1: 0.85, fade: 0.2,
    })
  }
  flash(x, y, s, 'shadow', { delay: 0.12, size: 0.75 * power, core: false, alpha: 2 })
  sparks(x, y, s, { n: 28 * power, ramp: 'shadow', speed: [110, 420], g: -140, drag: 3.2, u: 0.45, life: [0.4, 0.85], delay: 0.1, stretch: 9, size: [8, 15] })
  for (let i = 0, n = count(3); i < n; i++) {
    vfx.emit('top', { x: x + rand(-22, 22) * s, y: y + rand(-6, 16) * s, sprite: 'wisp', ramp: 'shadow', vx: rand(-14, 14) * s, vy: -rand(42, 80) * s, turb: 12 * s, freq: 0.05, size: rand(22, 32) * s, end: 12 * s, rot: -Math.PI / 2, delay: 0.16 + i * 0.09, life: rand(0.8, 1.2), alpha: 0.7, u0: 0, u1: 0.45, fade: 0.25 })
  }
  embers(x, y, s, { n: 10, ramp: 'shadow', rise: [15, 65], life: [0.8, 1.5], size: [3, 5.5], u: [0.05, 0.75] })
  debris(x, y, s, { n: 7, ramp: 'soot', up: [50, 230], floor, size: [4, 8], delay: 0.08 })
  ring(x, y, s, 'shadow', { from: 150 * power, to: 30, life: 0.3, alpha: 0.95, u: 0.05 }) // closing in
  mark(x, y + h * 0.3, s, { ramp: 'dark', size: 90 * power, squash: 0.45, alpha: 0.7, life: 1.5, delay: 0.1 })
  mark(x, y + h * 0.3, s, { sprite: 'crack', ramp: 'shadow', add: 1, size: 112 * power, squash: 0.45, alpha: 0.85, life: 1.2, delay: 0.12, u: [0.15, 0.7], erode: 0.55 })
  light(x, y, h * 1.8 * power, 'shadow', { life: 0.55, delay: 0.08 })
}

function nature(x, y, h, s, floor, power) {
  flash(x, y, s, 'leaf', { size: 0.6 * power, core: false })
  for (let i = 0, n = count(18 * power); i < n; i++) {
    const a = rand(0, TAU), v = rand(70, 300) * s, d = rand(12, 21) * s
    vfx.emit('mid', { x, y, sprite: 'leaf', ramp: 'leaf', vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60 * s, drag: 3, g: 280 * s, turb: 9 * s, size: d, end: d * 0.85, spin: rand(-9, 9), aspect: rand(0.5, 1), life: rand(0.8, 1.4), u0: rand(0, 0.4), u1: 0.7, fade: 0 })
  }
  sparks(x, y, s, { n: 14 * power, ramp: 'heal', speed: [160, 480], floor, u: 0.6 })
  embers(x, y, s, { n: 14, ramp: 'heal', rise: [10, 60], life: [0.8, 1.6], size: [2.5, 5.5], turb: 10 })
  debris(x, y, s, { n: 6, ramp: 'wood', sprites: ['splinter'], floor, size: [8, 14] })
  smoke(x, y + h * 0.3, s, { n: 6, ramp: 'dust', size: [20, 34], alpha: 0.36, flat: 0.4, speed: [40, 130], life: [0.5, 0.9] })
  ring(x, y, s, 'leaf', { from: 24, to: 160 * power, life: 0.34 })
  light(x, y, h * 1.6 * power, 'nature', { life: 0.45 })
}

function poison(x, y, h, s, floor, power) {
  flash(x, y, s, 'poison', { size: 0.55 * power, core: false })
  droplets(x, y, s, { n: 28 * power, ramp: 'poison', spread: Math.PI, speed: [100, 420], floor, size: [8, 15] })
  mark(x, y + h * 0.36, s, { sprite: 'splat', ramp: 'poison', add: 0.3, size: 112 * power, squash: 0.45, alpha: 0.92, life: 1.6, delay: 0.08, u: [0.12, 0.6] })
  for (let i = 0, n = count(10 * power); i < n; i++) {
    const bx = x + rand(-36, 36) * s, by = y + rand(0, 34) * s, delay = rand(0.08, 0.7), life = rand(0.45, 0.85), rise = rand(18, 45) * s
    const d = rand(7, 15) * s
    vfx.emit('top', { x: bx, y: by, sprite: 'bubble', ramp: 'poison', vy: -rise, turb: 4 * s, size: d * 0.6, end: d * 1.25, delay, life, add: 0.85, u0: 0, u1: 0.25, rot: 0, fade: 0.2 })
    // it bursts where it got to
    vfx.emit('top', { x: bx, y: by - rise * life, sprite: 'ring', ramp: 'poison', size: d * 0.8, end: d * 2.2, delay: delay + life * 0.92, life: 0.16, add: 0.7, u0: 0.1, u1: 0.3, fade: 0 })
  }
  smoke(x, y + h * 0.3, s, { n: 10, ramp: 'poison', size: [30, 48], flat: 0.35, speed: [20, 90], rise: 14, alpha: 0.46, add: 0.18, life: [1, 1.6], u: [0.1, 0.55] })
  embers(x, y + h * 0.2, s, { n: 8, ramp: 'poison', rise: [16, 60], size: [3, 6], life: [0.7, 1.4], u: [0, 0.4] })
  light(x, y, h * 1.5 * power, 'poison', { life: 0.6 })
}

function arcane(x, y, h, s, floor, power) {
  flash(x, y, s, 'arcane', { size: 0.75 * power })
  vfx.emit('top', { x, y, sprite: 'sigil', ramp: 'arcane', size: 60 * s * power, end: 118 * s * power, life: 0.6, alpha: 0.85, spin: 2.6, u0: 0.1, u1: 0.6, fade: 0.1, erode: 0.4 })
  for (let i = 0, n = count(7 * power); i < n; i++) {
    const a = (i / n) * TAU + rand(-0.3, 0.3), v = rand(130, 250) * s
    vfx.emit('top', { x, y, sprite: pick(['rune', 'rune2']), ramp: 'arcane', vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 4, swirl: 2.2, size: rand(13, 19) * s, rot: rand(-0.4, 0.4), life: rand(0.55, 0.95), u0: 0, u1: 0.55, twinkle: 9 })
  }
  debris(x, y, s, { n: 10, ramp: 'arcane', sprites: ['crystal'], floor, size: [9, 17], u: [0, 0.35] })
  for (let i = 0, n = count(22 * power); i < n; i++) {
    const a = rand(0, TAU), v = rand(40, 250) * s
    vfx.emit('top', { x, y, sprite: 'star', ramp: 'arcane', vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 3, turb: 11 * s, swirl: 1.4, size: rand(6, 14) * s, end: 3 * s, life: rand(0.55, 1.25), twinkle: rand(10, 22), u0: 0, u1: 0.6 })
  }
  ring(x, y, s, 'arcane', { from: 24, to: 185 * power, life: 0.36 })
  light(x, y, h * 1.9 * power, 'arcane', { life: 0.48 })
}

/** A web thrown over it: the strands stretch out from where it lands, cling and slacken. */
function web(x, y, h, s, floor, power) {
  const n = 2 + count(7), turn = rand(0, TAU), rim = (r, sag) => Array.from({ length: n * 3 + 1 }, (_, i) => {
    const a = turn + (i / (n * 3)) * TAU, d = r * s * power * (i % 3 ? sag : 1)
    return [x + Math.cos(a) * d, y + Math.sin(a) * d * 1.15]
  })
  flash(x, y, s, 'bone', { size: 0.5 * power, core: false })
  for (let i = 0; i < n; i++) {
    const a = turn + (i / n) * TAU
    slit(x, y, x + Math.cos(a) * 52 * s * power, y + Math.sin(a) * 60 * s * power, s, { ramp: 'bone', width: 3.4, life: 0.95, drawTime: 0.08, add: 0.4, hot: false })
  }
  for (const [r, delay] of rich() ? [[22, 0.05], [40, 0.08]] : [[32, 0.06]]) outline(rim(r, 0.84), s, { ramp: 'bone', width: 3, life: 0.85, delay, add: 0.4, alpha: 0.85 })
  ring(x, y, s, 'bone', { from: 20, to: 128 * power, life: 0.28, alpha: 0.4 })
  smoke(x, y, s, { n: 3 + extra(4), ramp: 'bone', size: [12, 22], alpha: 0.3, life: [0.4, 0.8], speed: [20, 90] })
  debris(x, y, s, { n: 7 * power, ramp: 'bone', sprites: ['splinter'], floor, size: [6, 11], up: [60, 220] })
}

const ELEMENTS = { fire, ice, lightning: storm, holy, shadow, nature, poison, arcane, web }

/** A spell or bolt of that school lands. power: 1 normal; smaller for each of many. */
export function element(school, x, y, h, { power = 1 } = {}) {
  const s = scaleOf(h)
  ;(ELEMENTS[school] || arcane)(x, y, h, s, y + h * 0.5, power)
}

/** A crackle where something is let loose (the sneeze). */
export function zap(x, y, h) {
  const s = scaleOf(h)
  flash(x, y, s, 'bolt', { size: 0.8 })
  for (let i = 0, n = count(5); i < n; i++) {
    const a = rand(-Math.PI, 0.3), len = rand(38, 66) * s
    lightning(x, y, x + Math.cos(a) * len, y + Math.sin(a) * len, s, { width: 3, life: 0.24, branches: 1, rough: 12 })
  }
  sparks(x, y, s, { n: 18, ramp: 'bolt', speed: [160, 520], u: 0.7, life: [0.2, 0.5] })
  ring(x, y, s, 'bolt', { from: 20, to: 130, life: 0.24 })
  light(x, y, h * 1.4, 'lightning', { life: 0.3 })
}

/* ── the way there ─────────────────────────────────────────── */
const TRAIT = {
  fire: { ramp: 'fire', sprite: 'core', mote: 'glow', light: 'fire', width: 24 },
  ice: { ramp: 'ice', sprite: 'core', mote: 'flake', light: 'ice', width: 13 },
  lightning: { ramp: 'bolt', sprite: 'core', mote: 'streak', light: 'lightning', width: 9 },
  holy: { ramp: 'holy', sprite: 'core', mote: 'star', light: 'holy', width: 14 },
  shadow: { ramp: 'shadow', sprite: 'glow', mote: 'wisp', light: 'shadow', width: 18 },
  nature: { ramp: 'leaf', sprite: 'glow', mote: 'leaf', light: 'nature', width: 9 },
  poison: { ramp: 'poison', sprite: 'glow', mote: 'drop', light: 'poison', width: 11 },
  arcane: { ramp: 'arcane', sprite: 'core', mote: 'star', light: 'arcane', width: 13 },
  heal: { ramp: 'heal', sprite: 'core', mote: 'glow', light: 'heal', width: 12 },
  meteor: { ramp: 'fire', sprite: 'core', mote: 'glow', light: 'fire', width: 40 },
  blood: { ramp: 'crimson', sprite: 'drop', mote: 'wisp', light: 'blood', width: 13 },
  web: { ramp: 'bone', sprite: 'glow', mote: 'wisp', light: 'steel', width: 10 },
}

/** The power comes to the hand before it is thrown: it lasts `dur` seconds. */
export function gather(school, x, y, h, dur) {
  const t = TRAIT[school] || TRAIT.arcane, s = scaleOf(h)
  inflow(x, y, s, { n: 18, ramp: t.ramp, sprite: t.mote, dur, stretch: t.mote === 'streak' || t.mote === 'wisp' ? 4 : 0 })
  inflow(x, y, s, { n: extra(12), ramp: t.ramp, sprite: 'streak', dur, reach: [62, 108], size: [6, 10], stretch: 5, alpha: 0.7 })
  if (rich()) ring(x, y, s, t.ramp, { sprite: 'ring', from: 126, to: 20, life: dur, alpha: 0.6, u: 0.1 })
  vfx.emit('top', { x, y, sprite: 'glow', ramp: t.ramp, size: 12 * s, end: 76 * s, life: dur + 0.06, alpha: 0.75, u0: 0.45, u1: 0.08, fade: 0.7 })
  vfx.emit('top', { x, y, delay: dur * 0.75, sprite: 'star', ramp: t.ramp, size: 30 * s, end: 80 * s, life: 0.14, u0: 0, u1: 0.3, fade: 0 })
  light(x, y, h * 1.1, t.light, { life: dur + 0.1, strength: 0.7 })
}

/**
 * The bow is drawn, for `dur` seconds: the air tightens round the arrowhead, light runs along the way it
 * will go and the point catches it. x, y: the hand that holds the bow.
 */
export function nock(x, y, h, angle, dur) {
  const s = scaleOf(h), tx = x + Math.cos(angle) * 22 * s, ty = y + Math.sin(angle) * 22 * s
  inflow(tx, ty, s, { n: 7 + extra(13), sprite: 'streak', dur, dir: angle, spread: 1.7, reach: [44, 96], size: [6, 10], stretch: 6, alpha: 0.75, u: [0.6, 0] })
  vfx.emit('top', { x: tx, y: ty, sprite: 'glow', ramp: 'metal', size: 10 * s, end: 44 * s, life: dur + 0.03, alpha: 0.7, u0: 0.4, u1: 0.08, fade: 0.8 })
  vfx.emit('top', { x: tx, y: ty, delay: dur * 0.74, sprite: 'star', ramp: 'metal', size: 16 * s, end: 62 * s, life: 0.17, spin: 3, rot: 0, u0: 0, u1: 0.3, fade: 0.1 })
  if (!rich()) return
  ring(tx, ty, s, 'steel', { sprite: 'ring', from: 104, to: 16, squash: 0.36, rot: angle + Math.PI / 2, life: dur, alpha: 0.6, u: 0.05 })
  aim(tx, ty, s, angle, dur)
}

/** The string lets go: the air bursts in rings across the arrow's way and is dragged after it. */
export function loose(x, y, h, angle) {
  const s = scaleOf(h), c = Math.cos(angle), k = Math.sin(angle), tx = x + c * 22 * s, ty = y + k * 22 * s
  flash(tx, ty, s, 'metal', { size: 0.42 })
  ring(tx, ty, s, 'steel', { from: 12, to: 104, squash: 0.34, rot: angle + Math.PI / 2, life: 0.24, alpha: 0.65 })
  if (rich()) ring(tx + c * 30 * s, ty + k * 30 * s, s, 'steel', { from: 8, to: 66, squash: 0.34, rot: angle + Math.PI / 2, life: 0.22, alpha: 0.5, delay: 0.035 })
  sparks(tx, ty, s, { n: 6 + extra(9), dir: angle, spread: 0.24, speed: [380, 900], ramp: 'steel', g: 0, drag: 5, life: [0.12, 0.26], stretch: 8, u: 0.6 })
  smoke(x, y, s, { n: extra(5), ramp: 'dust', dir: angle + Math.PI, spread: 0.9, speed: [40, 140], size: [12, 20], alpha: 0.34, life: [0.3, 0.55] })
}

/**
 * An arrow in flight: step(x, y) at each frame, (x, y) its middle: a bright line behind the feathers,
 * and the air it opens, in threads that wind round its way and rings left across it; end() when it lands.
 * heading: the way it leaves; half: from its middle to its point, in px; plain: one of a rain of them,
 * only the line.
 */
export function shaft(h, heading, { plain = false, half = h * 0.4 } = {}) {
  const s = scaleOf(h), full = rich() && !plain, tip = point(s)
  const line = wake(s, { ramp: 'metal', width: 9, last: 0.15, u: 0, erode: 0.08, reach: h * 1.1 })
  const air = full ? wake(s, { ramp: 'steel', width: 22, last: 0.26, u: 0.35, erode: 0.35, reach: h * 2.2, alpha: 0.5 }) : null
  const threads = full ? [0, Math.PI].map(turn => ({ turn, wake: wake(s, { ramp: 'steel', width: 6, last: 0.22, u: 0.1, erode: 0.12, reach: h * 1.8, alpha: 0.6, fine: true }) })) : []
  let last = null, way = 0, since = 0
  return {
    step(x, y) {
      const dx = last ? x - last.x : 0, dy = last ? y - last.y : 0, far = Math.hypot(dx, dy)
      if (far > 0.5) heading = Math.atan2(dy, dx)
      last = { x, y }
      const c = Math.cos(heading), k = Math.sin(heading), bx = x - c * half, by = y - k * half
      tip.at(x + c * half, y + k * half, heading)
      way += far
      if (way < half) return // it opens the air once its feathers have left the bow
      line.push(bx, by)
      air?.push(bx, by)
      // (in short steps: from one frame to the next it goes a fifth of a turn)
      for (let i = 1, n = Math.max(1, Math.ceil(far / (9 * s))); i <= n; i++) {
        const back = far * (1 - i / n)
        if (way - back < half) continue
        for (const t of threads) { const off = Math.sin((way - back) / (17 * s) + t.turn) * 9 * s; t.wake.push(bx - c * back - k * off, by - k * back + c * off) }
      }
      if (!full) return
      for (since += far; since > 52 * s; since -= 52 * s) {
        const back = since - 52 * s
        ring(bx - c * back, by - k * back, s, 'steel', { from: 10, to: 52, squash: 0.32, rot: heading + Math.PI / 2, life: 0.28, alpha: 0.5, u: 0.15 })
        vfx.emit('top', { x: bx + rand(-6, 6) * s, y: by + rand(-6, 6) * s, sprite: 'streak', ramp: 'metal', vx: c * 300 * s + rand(-50, 50) * s, vy: k * 300 * s + rand(-50, 50) * s, g: 240 * s, drag: 3.5, stretch: 7, size: rand(6, 9) * s, end: 3 * s, life: rand(0.16, 0.32), alpha: 0.8, u0: 0.05, u1: 0.75, fade: 0 })
      }
    },
    end: () => { tip.off(); line.stop(); air?.stop(); for (const t of threads) t.wake.stop() },
  }
}

/**
 * A bolt in flight: step(x, y) at each frame draws its head and feeds its wake; end() when it lands.
 */
export function bolt(school, h) {
  const t = TRAIT[school] || TRAIT.arcane, s = scaleOf(h), rock = school === 'meteor', burns = rock || school === 'fire'
  const tail = wake(s, { ramp: t.ramp, width: t.width, last: rock ? 0.3 : burns ? 0.19 : 0.14, add: school === 'shadow' ? 0.45 : 1, erode: burns || school === 'shadow' ? 0.4 : 0.2 })
  // light that heals winds two threads round its way, and a web unwinds behind it
  const threads = ['heal', 'holy', 'web'].includes(school) && rich()
    ? [0, Math.PI].map(at => ({ at, wake: wake(s, { ramp: t.ramp, width: school === 'web' ? 5 : 8, last: 0.24, u: 0.06, erode: 0.12, fine: true }) })) : []
  let last = null, turn = 0, frame = 0, carried
  return {
    step(x, y) {
      tail.push(x, y)
      // the light it casts on what it passes over
      if (carried === undefined) carried = lamp(x, y, h * 0.85, t.light)
      else carried?.move(x, y)
      const dx = last ? x - last.x : 0, dy = last ? y - last.y : 0
      const heading = Math.atan2(dy, dx)
      last = { x, y }
      frame++
      turn += 0.55
      for (const w of threads) { const off = Math.sin(turn + w.at) * 13 * s; w.wake.push(x - Math.sin(heading) * off, y + Math.cos(heading) * off) }
      const jx = rand(-5, 5) * s, jy = rand(-5, 5) * s
      if (school === 'web') { // a pale tangle, that gives no light
        vfx.emit('mid', { x, y, sprite: 'smoke2', ramp: 'bone', size: 30 * s, end: 26 * s, life: 0.05, alpha: 0.9, add: 0.2, rot: turn, u0: 0, u1: 0.1, fade: 0 })
        vfx.emit('mid', { x: x + jx, y: y + jy, sprite: 'wisp', ramp: 'bone', vx: rand(-60, 60) * s, vy: rand(-60, 30) * s, drag: 2.5, g: 180 * s, turb: 6 * s, size: rand(9, 14) * s, spin: rand(-9, 9), life: rand(0.3, 0.55), u0: 0, u1: 0.6 })
        return
      }
      // the head
      vfx.emit('top', { x, y, sprite: 'glow', ramp: t.ramp, size: 46 * s, end: 30 * s, life: 0.07, alpha: 0.65, u0: 0.3, u1: 0.55, fade: 0 })
      vfx.emit('top', { x, y, sprite: t.sprite, ramp: t.ramp, size: 27 * s, end: 18 * s, life: 0.06, u0: school === 'heal' ? 0.18 : 0, u1: school === 'heal' ? 0.3 : 0.15, fade: 0 })
      if (school === 'blood') {
        vfx.emit('mid', { x: x + jx, y: y + jy, sprite: 'drop', ramp: 'blood', vx: rand(-20, 20) * s, vy: rand(10, 60) * s, g: 340 * s, size: rand(7, 12) * s, life: rand(0.25, 0.45), u0: 0, u1: 0.6 })
      } else if (burns) {
        if (rock) vfx.emit('mid', { x, y, sprite: 'shard', ramp: 'soot', size: 40 * s, end: 38 * s, life: 0.05, rot: turn * 0.6, add: 0.1, u0: 0.1, u1: 0.4, fade: 0 })
        const steps = count(Math.max(2, Math.min(6, Math.round(Math.hypot(dx, dy) / (11 * s)))))
        for (let i = 0; i < steps; i++) {
          const back = (i + rand(0, 0.8)) / steps
          vfx.emit('mid', { x: x - dx * back + rand(-4, 4) * s, y: y - dy * back + rand(-4, 4) * s, sprite: pick(['flame', 'flame2']), ramp: 'fire', vx: rand(-30, 30) * s, vy: rand(-45, 15) * s, drag: 3, size: rand(19, 27) * s, end: rand(30, 42) * s, spin: rand(-3, 3), life: rand(0.16, 0.3), add: 0.82, erode: 1.05, u0: 0.03 + back * 0.2, u1: 0.82, fade: 0 })
        }
        if (frame % 2) smoke(x, y, s, { n: 1, size: [18, 26], alpha: 0.3, rise: 36, life: [0.4, 0.7], delay: [0.08, 0.1], speed: [5, 30], jitter: 4, turb: 8 })
        sparks(x, y, s, { n: 1.4, speed: [40, 190], g: 520, u: 0.9, life: [0.2, 0.45], size: [6, 10] })
      } else if (school === 'ice') {
        vfx.emit('top', { x, y, sprite: 'crystal', ramp: 'ice', size: 40 * s, end: 36 * s, life: 0.05, rot: heading, add: 0.5, u0: 0, u1: 0.2, fade: 0 })
        vfx.emit('top', { x: x + jx, y: y + jy, sprite: 'flake', ramp: 'ice', vx: rand(-35, 35) * s, vy: rand(-10, 60) * s, drag: 2, size: rand(7, 12) * s, spin: rand(-5, 5), life: rand(0.3, 0.6), u0: 0, u1: 0.5 })
        if (frame % 2) smoke(x, y, s, { n: 1, ramp: 'ice', size: [16, 24], alpha: 0.3, rise: -6, life: [0.35, 0.6], add: 0.4, speed: [5, 30], jitter: 4 })
      } else if (school === 'lightning') {
        lightning(x - dx * 2.4 + rand(-9, 9), y - dy * 2.4 + rand(-9, 9), x + jx, y + jy, s, { width: 3, life: 0.07, rough: 13, branches: 1 })
        sparks(x, y, s, { n: 1.5, ramp: 'bolt', speed: [80, 320], g: 300, u: 0.7, life: [0.12, 0.3] })
      } else if (school === 'shadow') {
        vfx.emit('mid', { x: x + jx, y: y + jy, sprite: pick(['wisp', 'smoke2']), ramp: 'dark', vx: rand(-25, 25) * s, vy: rand(-25, 25) * s, drag: 2, turb: 7 * s, size: rand(20, 30) * s, end: rand(30, 40) * s, rot: heading, life: rand(0.3, 0.55), alpha: 0.7, erode: 0.9, u0: 0.1, u1: 0.8, fade: 0.1 })
        sparks(x, y, s, { n: 1, ramp: 'shadow', speed: [30, 150], g: -90, u: 0.5, life: [0.25, 0.5] })
      } else if (school === 'holy' || school === 'heal') {
        if (threads.length) vfx.emit('top', { x, y, sprite: 'star', ramp: t.ramp, size: 70 * s, end: 56 * s, life: 0.036, rot: turn * 0.2, alpha: 0.75, u0: 0.02, u1: 0.3, fade: 0 })
        // two motes turning round the light
        for (const k of [0, Math.PI]) {
          const off = Math.sin(turn + k) * 14 * s
          vfx.emit('top', { x: x - Math.sin(heading) * off, y: y + Math.cos(heading) * off, sprite: 'glow', ramp: t.ramp, size: 11 * s, end: 3 * s, life: 0.24, u0: 0.05, u1: 0.6 })
        }
        if (frame % 2) vfx.emit('top', { x: x + jx, y: y + jy, sprite: 'star', ramp: t.ramp, vy: rand(10, 50) * s, size: rand(8, 14) * s, life: rand(0.3, 0.55), twinkle: 16, u0: 0, u1: 0.5 })
      } else if (school === 'nature' || school === 'poison') {
        vfx.emit('mid', { x: x + jx, y: y + jy, sprite: t.mote, ramp: t.ramp, vx: rand(-60, 60) * s, vy: rand(-60, 30) * s, drag: 2.5, g: 180 * s, turb: 6 * s, size: rand(9, 14) * s, spin: rand(-9, 9), life: rand(0.3, 0.55), u0: 0, u1: 0.6 })
      } else {
        const off = Math.sin(turn) * 15 * s
        vfx.emit('top', { x: x - Math.sin(heading) * off, y: y + Math.cos(heading) * off, sprite: pick(['rune', 'rune2']), ramp: t.ramp, size: 11 * s, life: 0.2, u0: 0, u1: 0.5 })
        vfx.emit('top', { x: x + jx, y: y + jy, sprite: 'star', ramp: t.ramp, vx: rand(-40, 40) * s, vy: rand(-40, 40) * s, drag: 2, size: rand(7, 12) * s, life: rand(0.25, 0.5), twinkle: 18, u0: 0, u1: 0.6 })
      }
    },
    end: () => { tail.stop(); for (const w of threads) w.wake.stop(); carried?.off() },
  }
}

/* ── healing and help ──────────────────────────────────────── */
/** A wound closing: two lips that draw together, then the stitches of light over them. */
function stitch(x, y, s, angle, delay, spare = false) {
  const ux = Math.cos(angle), uy = Math.sin(angle), half = 13 * s, seed = Math.random()
  vfx.ribbon((strips, age) => {
    if (age >= 0.85) return false
    const draw = Math.min(1, age / 0.14), apart = Math.max(0, 1 - (age - 0.14) / 0.28) * 3.6 * s
    const fade = age > 0.55 ? 1 - (age - 0.55) / 0.3 : 1
    const line = (off, w, u, a) => strips.strip(Array.from({ length: 8 }, (_, i) => {
      const f = (i / 7) * draw, along = (f * 2 - 1) * half, bow = Math.sin(f * Math.PI) * off
      return { x: x + ux * along - uy * bow, y: y + uy * along + ux * bow, w: w * s * (0.4 + Math.sin(Math.min(0.95, i / 7 * 0.9 + 0.05) * Math.PI) * 0.6), s: f, u, a: a * fade }
    }), { ramp: 'heal', seed })
    if (apart > 0) { line(apart * 2, 3.4, 0.05, 1); line(-apart * 2, 3.4, 0.05, 1) }
    else line(0, 4.6 * Math.max(0.35, 1 - (age - 0.42) * 2), 0.02, 1)
    line(0, 10, 0.45, 0.35)
    if (age > 0.3) {
      const grow = Math.min(1, (age - 0.3) / 0.1)
      for (const at of [-0.55, 0, 0.55]) {
        const cx = x + ux * at * half, cy = y + uy * at * half, len = 6 * s * grow
        strips.strip([{ x: cx + uy * len, y: cy - ux * len, w: 1.5 * s, s: 0, u: 0.1, a: fade * 0.9 }, { x: cx, y: cy, w: 3.2 * s, s: 0.5, u: 0, a: fade }, { x: cx - uy * len, y: cy + ux * len, w: 1.5 * s, s: 1, u: 0.1, a: fade * 0.9 }], { ramp: 'heal', seed })
      }
    }
    return true
  }, delay, spare)
}

/**
 * Healing: light gathers at its feet, falls on it and climbs round it; its wounds close, life rises off
 * it in motes and it goes on glowing for a while. power: how much of it (1 for a cure of 4).
 */
export function heal(x, y, h, { power = 1 } = {}) {
  const s = scaleOf(h), foot = y + h * 0.42, tall = (h * 1.04) / s
  // life drawn in from around, and along the floor
  inflow(x, y, s, { n: 12, ramp: 'heal', dur: 0.42, reach: [46, 78], size: [6, 10], swirl: 1.1, u: [0.4, 0.02] })
  if (rich()) ring(x, foot, s, 'heal', { sprite: 'ring', from: 150, to: 46, squash: 0.34, life: 0.26, alpha: 0.8, u: 0.05 })
  // it falls on it
  pillar(x, foot, s, { ramp: 'heal', width: 68 * power, height: tall + 58, life: 1.05, alpha: 0.4, u: 0.05 })
  stitch(x - 11 * s, y - 14 * s, s, -0.55, 0.12)
  stitch(x + 13 * s, y - 1 * s, s, 0.6, 0.2, true)
  stitch(x - 3 * s, y + 17 * s, s, -0.15, 0.28, true)
  if (rich()) {
    // and climbs round it: two threads that shed motes, and rings of light one after the other
    for (const start of [0.5, 0.5 + Math.PI]) coil(x, foot, s, { height: tall, radius: 42, start, delay: 0.1, shed: extra(30) })
    for (let i = 0; i < 3; i++) {
      vfx.emit('top', { x, y: foot, sprite: 'ring', ramp: 'heal', vy: -h * 2.55, drag: 1.4, size: (96 - i * 8) * s, end: 60 * s, aspect: 0.3, rot: 0, delay: 0.14 + i * 0.13, life: 0.62, alpha: 0.75 - i * 0.14, u0: 0.04, u1: 0.5, fade: 0.1 })
    }
    // whole again: it shines once, and the glow stays
    vfx.emit('top', { x, y: y - 6 * s, sprite: 'star', ramp: 'heal', size: 22 * s, end: 92 * s, delay: 0.56, life: 0.26, spin: 1.4, rot: 0, alpha: 0.85, u0: 0, u1: 0.35, fade: 0.15 })
    vfx.emit('top', { x, y, sprite: 'glow', ramp: 'heal', size: 104 * s, end: 132 * s, delay: 0.42, life: 1.35, alpha: 0.28, u0: 0.25, u1: 0.6, fade: 0.25 })
    mark(x, foot, s, { sprite: 'sigil', ramp: 'heal', add: 1, size: 110, squash: 0.35, alpha: 0.52, life: 1.25, spin: 0.7, rot: 0, delay: 0.06, u: [0.15, 0.65], erode: 0.4 })
  }
  embers(x, y + h * 0.3, s, { n: 18, ramp: 'heal', spread: 30, rise: [30, 100], side: 16, life: [1, 1.7], turb: 7, size: [4, 9], sprite: 'glow', delay: [0.08, 0.55], u: [0.02, 0.65] })
  embers(x, y + h * 0.1, s, { n: extra(9) * power, ramp: 'heal', spread: 34, rise: [16, 56], side: 12, life: [1.1, 1.8], turb: 9, size: [3, 6], delay: [0.55, 1], u: [0, 0.6] })
  embers(x, y + h * 0.2, s, { n: 9, ramp: 'holy', spread: 32, rise: [25, 80], side: 12, life: [0.9, 1.5], turb: 6, size: [7, 13], sprite: 'star', delay: [0.2, 0.7], u: [0, 0.4] })
  for (let i = 0, n = count(4); i < n; i++) {
    vfx.emit('mid', { x: x + rand(-24, 24) * s, y: y + rand(10, 36) * s, sprite: 'leaf', ramp: 'heal', vy: -rand(34, 70) * s, turb: 14 * s, freq: 0.05, size: rand(8, 12) * s, spin: rand(-3, 3), aspect: 0.75, delay: rand(0.1, 0.45), life: rand(0.9, 1.4), u0: 0.3, u1: 0.65, fade: 0.2 })
  }
  ring(x, foot, s, 'heal', { from: 44, to: 132 * power, squash: 0.36, life: 0.7, alpha: 0.8, delay: 0.12 })
  light(x, y, h * 1.6, 'heal', { life: 1.15, strength: 0.9 })
}

/** The outline of a heater shield round (x, y). */
export function heater(x, y, s) {
  const w = 30 * s, top = -36 * s, mid = -2 * s, tip = 42 * s
  const points = []
  for (let i = 0; i <= 8; i++) points.push([x - w + (i / 8) * w * 2, y + top + Math.sin((i / 8) * Math.PI) * -4 * s])
  for (let i = 1; i <= 4; i++) points.push([x + w, y + top + (mid - top) * (i / 4)])
  for (let i = 1; i <= 10; i++) { const t = i / 10; points.push([x + w * (1 - t * t), y + mid + (tip - mid) * Math.sin(t * Math.PI / 2)]) }
  for (let i = 1; i <= 10; i++) { const t = 1 - i / 10; points.push([x - w * (1 - t * t), y + mid + (tip - mid) * Math.sin(t * Math.PI / 2)]) }
  for (let i = 1; i <= 4; i++) points.push([x - w, y + mid + (top - mid) * (i / 4)])
  return points
}

/** Armour, taunt, fortify: metal flies in and locks into a shield. */
export function shield(x, y, h) {
  const s = scaleOf(h), rim = heater(x, y, s)
  const k = 15
  for (let i = 0, n = count(30); i < n; i++) {
    const [tx, ty] = rim[Math.floor((i / n) * rim.length)]
    const sx = x + (tx - x) * 2.3 + rand(-10, 10) * s, sy = y + (ty - y) * 2.1 + rand(-10, 10) * s
    vfx.emit('top', { x: sx, y: sy, sprite: 'shard2', ramp: 'armor', vx: (tx - sx) * k, vy: (ty - sy) * k, drag: k, size: rand(6, 10) * s, end: 4 * s, rot: rand(0, TAU), delay: rand(0, 0.05), life: 0.34, add: 0.3, u0: 0, u1: 0.4, fade: 0.2 })
  }
  outline(rim, s, { ramp: 'armor', width: 8, life: 0.55, delay: 0.17, drawTime: 0.11 })
  vfx.emit('top', { x, y, sprite: 'plate', ramp: 'armor', size: 62 * s, end: 68 * s, aspect: 1.2, rot: Math.PI / 2, delay: 0.19, life: 0.3, alpha: 0.3, u0: 0.2, u1: 0.6, fade: 0.1 })
  flash(x, y, s, 'armor', { delay: 0.2, size: 0.5, core: false })
  vfx.emit('top', { x: x - 19 * s, y: y - 24 * s, sprite: 'star', ramp: 'white', size: 16 * s, end: 58 * s, delay: 0.24, life: 0.2, rot: 0, spin: 3, fade: 0.2 })
  sparks(x, y + 6 * s, s, { n: 14, ramp: 'metal', delay: 0.19, speed: [130, 380], floor: y + h * 0.5, life: [0.25, 0.6] })
  ring(x, y + h * 0.44, s, 'armor', { from: 30, to: 130, squash: 0.3, delay: 0.19, life: 0.4 })
  light(x, y, h * 1.4, 'steel', { delay: 0.17, life: 0.4 })
}

/** A blessing that keeps off harm: a dome closes over it. */
export function ward(x, y, h) {
  const s = scaleOf(h), rx = 44 * s, ry = 60 * s
  for (const side of [-1, 1]) {
    const half = Array.from({ length: 18 }, (_, i) => { const a = Math.PI / 2 - (i / 17) * Math.PI; return [x + Math.cos(a) * rx * side, y + Math.sin(a) * ry] })
    outline(half, s, { ramp: 'holy', width: 7, life: 0.75, drawTime: 0.24, alpha: 0.85 })
  }
  for (let i = 0, n = count(12); i < n; i++) {
    const a = Math.PI / 2 + (i / n) * TAU
    vfx.emit('top', { x: x + Math.cos(a) * rx * 0.82, y: y + Math.sin(a) * ry * 0.82, sprite: 'plate', ramp: 'holy', size: 21 * s, end: 17 * s, rot: a, delay: 0.05 + i * 0.022, life: 0.42, alpha: 0.5, u0: 0, u1: 0.5, fade: 0.3 })
  }
  vfx.emit('top', { x, y, sprite: 'ring', ramp: 'holy', size: 100 * s, end: 116 * s, aspect: 1.3, rot: 0, delay: 0.2, life: 0.5, alpha: 0.65, u0: 0.1, u1: 0.5, fade: 0.2 })
  embers(x, y, s, { n: 12, ramp: 'holy', spread: 36, rise: [10, 45], side: 10, life: [0.7, 1.2], size: [3, 6], delay: [0.15, 0.4] })
  light(x, y, h * 1.4, 'holy', { delay: 0.12, life: 0.55, strength: 0.8 })
}

/** Stronger: force rises through it from the floor. */
export function buff(x, y, h) {
  const s = scaleOf(h)
  ring(x, y + h * 0.44, s, 'gold', { from: 120, to: 50, squash: 0.32, life: 0.4 })
  ring(x, y + h * 0.44, s, 'gold', { from: 30, to: 130, squash: 0.32, life: 0.45, delay: 0.24 })
  pillar(x, y + h * 0.44, s, { ramp: 'gold', width: 58, height: 128, life: 0.8, alpha: 0.42, u: 0.05 })
  mark(x, y + h * 0.4, s, { sprite: 'sigil', ramp: 'gold', add: 1, size: 96, squash: 0.34, alpha: 0.7, life: 0.95, spin: 1.4, rot: 0, u: [0.1, 0.5], erode: 0.3 })
  for (let i = 0, n = count(34); i < n; i++) {
    vfx.emit('top', { x: x + rand(-36, 36) * s, y: y + rand(14, 54) * s, sprite: 'streak', ramp: 'gold', vy: -rand(180, 460) * s, drag: 2.4, stretch: 8, size: rand(10, 17) * s, end: 4 * s, delay: rand(0.03, 0.4), life: rand(0.34, 0.66), u0: 0, u1: 0.4, fade: 0.18 })
  }
  embers(x, y + h * 0.2, s, { n: 14, ramp: 'gold', sprite: 'star', size: [9, 16], rise: [40, 120], side: 16, life: [0.7, 1.15], delay: [0.12, 0.5], turb: 6, u: [0, 0.4] })
  flash(x, y, s, 'gold', { delay: 0.22, size: 0.45, core: false })
  light(x, y, h * 1.4, 'gold', { delay: 0.1, life: 0.55 })
}

/** Dark magic bites: weaker, cursed. */
export function curse(x, y, h) {
  const s = scaleOf(h)
  vfx.emit('mid', { x, y, sprite: 'glow', ramp: 'dark', size: 70 * s, end: 130 * s, life: 0.45, alpha: 0.7, add: 0, u0: 0.55, u1: 0.95, fade: 0.25 })
  flash(x, y, s, 'shadow', { delay: 0.07, size: 0.62, core: false, alpha: 1.8 })
  ring(x, y, s, 'shadow', { from: 140, to: 34, life: 0.32, alpha: 0.85, u: 0.05 })
  mark(x, y + h * 0.32, s, { sprite: 'sigil', ramp: 'shadow', add: 1, size: 96, squash: 0.42, alpha: 0.85, life: 1.15, delay: 0.1, spin: -1.2, rot: 0, u: [0.1, 0.55], erode: 0.35 })
  for (let i = 0, n = count(11); i < n; i++) {
    const px = x + rand(-34, 34) * s, d = rand(18, 30) * s
    vfx.emit('mid', { x: px, y: y - rand(26, 56) * s, sprite: pick(['wisp', 'smoke3']), ramp: pick(['dark', 'shadow']), vx: (x - px) * 1.4, vy: rand(90, 190) * s, drag: 2.6, swirl: rand(-1.6, 1.6), turb: 7 * s, stretch: 1.8, size: d, end: d * 1.4, delay: rand(0, 0.16), life: rand(0.55, 0.95), alpha: 0.85, add: 0.42, erode: 0.85, u0: rand(0.05, 0.32), u1: 0.85, fade: 0.2 })
  }
  embers(x, y, s, { n: 18, ramp: 'shadow', sprite: 'core', rise: [8, 56], size: [3.5, 7], life: [0.6, 1.25], u: [0, 0.6] })
  sparks(x, y, s, { n: 16, ramp: 'shadow', speed: [80, 280], g: 250, u: 0.45, delay: 0.08, size: [8, 14] })
  light(x, y, h * 1.45, 'shadow', { life: 0.55, strength: 1 })
}

/** Life pulled out of one and into (x, y). */
export function drain(x, y, h) {
  const s = scaleOf(h)
  for (let i = 0, n = count(30); i < n; i++) {
    const a = rand(0, TAU), r = rand(52, 96) * s, delay = rand(0, 0.28), life = rand(0.3, 0.48)
    vfx.emit('top', { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, delay, sprite: i % 4 ? 'streak' : 'wisp', ramp: 'crimson', vx: (-Math.cos(a) * r) / life * 1.3, vy: (-Math.sin(a) * r) / life * 1.3, drag: 1, swirl: 1.7, stretch: 4, size: rand(9, 16) * s, end: 4 * s, life, u0: 0.5, u1: 0.02, fade: 0.3 })
  }
  for (let i = 0, n = count(7); i < n; i++) {
    const a = (i / n) * TAU + rand(-0.3, 0.3), r = rand(40, 66) * s, delay = rand(0.02, 0.3), life = rand(0.42, 0.6)
    vfx.emit('mid', { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, delay, sprite: 'wisp', ramp: 'crimson', vx: (-Math.cos(a) * r) / life * 1.2, vy: (-Math.sin(a) * r) / life * 1.2, drag: 0.8, swirl: 2.2, stretch: 2.6, size: rand(18, 30) * s, end: 8 * s, life, add: 0.6, u0: 0.35, u1: 0.1, fade: 0.35 })
  }
  for (const delay of [0.24, 0.48]) {
    vfx.emit('top', { x, y, sprite: 'glow', ramp: 'crimson', size: 30 * s, end: 76 * s, delay, life: 0.24, alpha: 0.55, u0: 0.1, u1: 0.55, fade: 0.2 })
    flash(x, y, s, 'crimson', { delay, size: 0.34, alpha: 0.8 })
  }
  embers(x, y, s, { n: 9, ramp: 'crimson', rise: [20, 60], size: [3, 6], delay: [0.4, 0.6], life: [0.6, 1], u: [0, 0.5] })
  light(x, y, h * 1.4, 'blood', { delay: 0.18, life: 0.6 })
}

/** What leaves a unit that falls: ash, smoke and a pale wisp going up. */
export function soul(x, y, h) {
  const s = scaleOf(h)
  smoke(x, y + 8 * s, s, { n: 10, ramp: 'soot', size: [26, 42], rise: 46, alpha: 0.6, speed: [15, 70], life: [0.8, 1.4], turb: 9, delay: [0, 0.18] })
  for (let i = 0, n = count(2); i < n; i++) {
    vfx.emit('top', { x: x + rand(-10, 10) * s, y: y + rand(-4, 10) * s, sprite: 'wisp', ramp: 'ice', vx: rand(-10, 10) * s, vy: -rand(46, 70) * s, turb: 13 * s, freq: 0.045, size: rand(30, 40) * s, end: 18 * s, rot: -Math.PI / 2, delay: 0.1 + i * 0.14, life: rand(0.9, 1.25), alpha: 0.55, u0: 0.1, u1: 0.55, fade: 0.3 })
  }
  embers(x, y, s, { n: 7, ramp: 'ember', rise: [20, 80], size: [2.5, 4.5], life: [0.8, 1.5] })
}

/** The floor seal of an arrival, in the colour of its side. */
export function seal(x, y, h, faction) {
  const ramp = faction === 'trevas' ? 'crimson' : 'gold'
  const s = scaleOf(h * 1.6)
  mark(x, y, s, { sprite: 'sigil', ramp, add: 1, size: 108, grow: 1.12, squash: 0.4, alpha: 0.95, life: 0.95, spin: faction === 'trevas' ? -1.1 : 1.1, rot: 0, u: [0.15, 0.55], erode: 0.3 })
  for (let i = 0, n = count(14); i < n; i++) {
    const a = rand(0, TAU)
    vfx.emit('top', { x: x + Math.cos(a) * 46 * s, y: y + Math.sin(a) * 18 * s, sprite: 'core', ramp, vy: -rand(30, 90) * s, drag: 1.4, turb: 6 * s, size: rand(4, 7) * s, end: 2 * s, delay: rand(0, 0.2), life: rand(0.45, 0.85), u0: 0.05, u1: 0.65, twinkle: 14 })
  }
  ring(x, y, s, ramp, { from: 30, to: 140, squash: 0.4, life: 0.4 })
  light(x, y, h * 1.8, faction === 'trevas' ? 'blood' : 'gold', { life: 0.45 })
}

/** Back from the grave: the earth gives up its light. */
export function revive(x, y, h) {
  const s = scaleOf(h)
  pillar(x, y + h * 0.16, s, { ramp: 'heal', width: 54, height: 130, life: 0.85, alpha: 0.55 })
  mark(x, y + h * 0.18, s, { sprite: 'sigil', ramp: 'heal', add: 1, size: 100, squash: 0.4, alpha: 0.75, life: 1, spin: 0.9, rot: 0, u: [0.2, 0.6] })
  for (let i = 0, n = count(7); i < n; i++) {
    vfx.emit('top', { x: x + rand(-26, 26) * s, y: y + rand(8, 26) * s, sprite: 'wisp', ramp: 'ice', vy: -rand(50, 100) * s, turb: 14 * s, freq: 0.05, swirl: rand(-0.8, 0.8), size: rand(20, 30) * s, end: 10 * s, rot: -Math.PI / 2, delay: rand(0, 0.35), life: rand(0.7, 1.1), alpha: 0.55, u0: 0.1, u1: 0.6, fade: 0.3 })
  }
  debris(x, y + h * 0.1, s, { n: 7, ramp: 'dust', up: [60, 200], floor: y + h * 0.2, size: [4, 8] })
  embers(x, y, s, { n: 14, ramp: 'heal', rise: [30, 90], size: [3, 6], life: [0.8, 1.4] })
  light(x, y, h * 1.4, 'heal', { life: 0.6 })
}

/** Spurred on: dust behind, speed lines up. */
export function rush(x, y, h) {
  const s = scaleOf(h * 1.6)
  smoke(x, y + 6 * s, s, { n: 7, ramp: 'dust', size: [16, 28], alpha: 0.45, flat: 0.35, speed: [50, 140], life: [0.35, 0.65] })
  for (let i = 0, n = count(12); i < n; i++) {
    vfx.emit('top', { x: x + rand(-30, 30) * s, y: y + rand(-6, 18) * s, sprite: 'streak', ramp: 'metal', vy: -rand(220, 460) * s, drag: 3, stretch: 8, size: rand(7, 11) * s, delay: rand(0, 0.16), life: rand(0.2, 0.36), u0: 0.1, u1: 0.6 })
  }
}

/** Dust. */
export function puff(x, y, h) {
  const s = scaleOf(h)
  smoke(x, y, s, { n: 5, ramp: 'dust', size: [20, 36], alpha: 0.5, speed: [30, 100], rise: 14, life: [0.45, 0.85] })
  debris(x, y, s, { n: 3, ramp: 'stone', up: [40, 140], speed: 90, floor: y + 10 * s, size: [3, 6] })
}

/** A legendary arrives: the only one allowed to take the room. */
export function legendary(x, y, h = 120) {
  const s = scaleOf(h)
  shafts(x, y, s, { ramp: 'gold', n: 13, length: 145, width: 22, life: 1.15 })
  flash(x, y, s, 'gold', { size: 1.25 })
  ring(x, y, s, 'gold', { from: 30, to: 260, life: 0.5, alpha: 0.45 })
  ring(x, y + h * 0.42, s, 'gold', { from: 40, to: 230, life: 0.6, delay: 0.12, squash: 0.34 }) // across the table
  for (let i = 0, n = count(40); i < n; i++) {
    const a = rand(0, TAU), v = rand(60, 260) * s
    vfx.emit('top', { x, y, sprite: pick(['star', 'core', 'core']), ramp: 'gold', vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30 * s, drag: 2.6, g: 80 * s, turb: 12 * s, size: rand(5, 13) * s, end: 2 * s, delay: rand(0, 0.12), life: rand(0.9, 1.7), twinkle: rand(10, 20), u0: 0, u1: 0.65 })
  }
  light(x, y, h * 2.6, 'gold', { life: 0.85 })
}

/** Less motion asked for: a still glow of the right colour that comes and goes. */
export function calm(x, y, h, ramp = 'white') {
  const s = scaleOf(h)
  vfx.emit('top', { x, y, sprite: 'glow', ramp, size: 105 * s, life: 0.55, alpha: 0.65, rot: 0, u0: 0.2, u1: 0.5, fade: 0.2 })
  vfx.emit('top', { x, y, sprite: 'ring', ramp, size: 92 * s, life: 0.55, alpha: 0.6, rot: 0, u0: 0.1, u1: 0.3, fade: 0.2 })
}
