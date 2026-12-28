/*
 * The pieces the effects are built from: flashes, rings, sparks, smoke, debris, embers, marks on the
 * floor and the ribbons (arcs, wakes, lightning, beams). Sizes are given for a card 100 px tall and
 * scaled by `s` (see scaleOf); counts follow the device (load).
 */
import { load, vfx } from './target.js'
import { quality } from '../utils/quality.js'

export const TAU = Math.PI * 2
export const rand = (a, b) => a + Math.random() * (b - a)
export const pick = (list) => list[Math.floor(Math.random() * list.length)]
/** How many of `n` this device draws: at least one, and none when none is asked for. */
export const count = (n) => (n > 0 ? Math.max(1, Math.round(n * load())) : 0)
/** The flourishes of a blow or a cure: all of them at full quality, fewer on a lighter one, none on the slowest devices. */
export const extra = (n) => n * [1, 0.6, 0][quality.level]
/** Whether the flourishes that come in one piece (a ring, a ribbon) are drawn. */
export const rich = () => quality.level < 2
/** How big the effect is for something `h` px tall. */
export const scaleOf = (h) => Math.max(0.55, Math.min(1.5, (h || 100) / 100))
const smoothstep = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
const easeOut = (t) => 1 - (1 - Math.max(0, Math.min(1, t))) ** 3

export const SMOKES = ['smoke', 'smoke2', 'smoke3']

/** Light on the cards under the canvas, by element. */
export const LIGHT = {
  warm: 'rgb(104,72,42)', fire: 'rgb(138,66,22)', ice: 'rgb(44,82,112)', lightning: 'rgb(78,100,142)', holy: 'rgb(118,96,52)',
  heal: 'rgb(84,104,46)', shadow: 'rgb(74,38,104)', arcane: 'rgb(70,60,124)', nature: 'rgb(70,94,34)', poison: 'rgb(76,98,26)',
  steel: 'rgb(94,92,86)', blood: 'rgb(116,30,22)', gold: 'rgb(114,88,38)',
}
export const light = (x, y, radius, color, opts) => vfx.light(x, y, radius, LIGHT[color] || color, opts)
export const lamp = (x, y, radius, color, strength) => vfx.lamp(x, y, radius, LIGHT[color] || color, strength)

/** A burst of light: a white-hot point inside a soft glow of the element. */
export function flash(x, y, s, ramp = 'white', { delay = 0, size = 1, core = true, alpha = 1 } = {}) {
  // short and small: the card under it has to stay readable
  const k = Math.min(1.15, s) * size
  if (core) vfx.emit('top', { x, y, delay, sprite: 'core', ramp, size: 36 * k, end: 56 * k, life: 0.085, u0: 0, u1: 0.25, alpha: 0.85 * alpha, fade: 0 })
  vfx.emit('top', { x, y, delay, sprite: 'glow', ramp, size: 86 * k, end: 134 * k, life: 0.2, u0: 0.25, u1: 0.7, alpha: 0.3 * alpha, fade: 0 })
  if (core) vfx.emit('top', { x, y, delay, sprite: 'star', ramp, size: 86 * k, end: 126 * k, life: 0.1, u0: 0.05, u1: 0.4, alpha: 0.55 * alpha, rot: rand(-0.3, 0.3), fade: 0 })
}

/** A ring that opens (from → to px for s = 1); squash lays it on the floor. */
export function ring(x, y, s, ramp, { from = 20, to = 170, life = 0.34, alpha = 0.62, sprite = 'wave', squash = 1, delay = 0, add = 1, u = 0.2, rot = 0, layer = 'top' } = {}) {
  vfx.emit(layer, { x, y, delay, sprite, ramp, size: from * s, end: to * s, life, alpha, aspect: squash < 1 && !rot ? -squash : squash, add, u0: u, u1: Math.min(1, u + 0.4), rot, erode: 0.35, fade: 0.04 })
}

/** Sparks stretched along their speed, falling, bouncing on `floor` when given. */
export function sparks(x, y, s, {
  n = 16, dir, spread = Math.PI, speed = [220, 620], ramp = 'metal', g = 1300, drag = 2.4, floor = 0, size = [7, 13], life = [0.22, 0.55],
  delay = 0, jitter = 4, stretch = 7, u = 0.75, lift = 0,
} = {}) {
  for (let i = 0, m = count(n); i < m; i++) {
    const a = dir === undefined ? rand(0, TAU) : dir + rand(-spread, spread)
    const v = rand(speed[0], speed[1]) * s
    vfx.emit('top', {
      x: x + rand(-jitter, jitter) * s, y: y + rand(-jitter, jitter) * s, delay: delay + rand(0, 0.025), sprite: 'streak', ramp,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v - lift * s, g: g * s, drag: floor ? 0 : drag, floor,
      size: rand(size[0], size[1]) * s, end: size[0] * s * 0.45, stretch, life: rand(life[0], life[1]), u0: 0, u1: u, fade: 0,
    })
  }
}

/** Puffs that spread, rise and are eaten away. */
export function smoke(x, y, s, {
  n = 8, ramp = 'smoke', size = [28, 48], grow = 1.9, dir, spread = Math.PI, speed = [20, 90], rise = 26, life = [0.6, 1.2], alpha = 0.5,
  delay = [0, 0.08], turb = 7, add = 0, drag = 3.2, jitter = 14, flat = 1, layer = 'mid', erode = 0.95, u = [0.05, 0.75],
} = {}) {
  for (let i = 0, m = count(n); i < m; i++) {
    const a = dir === undefined ? rand(0, TAU) : dir + rand(-spread, spread)
    const v = rand(speed[0], speed[1]) * s
    const d = rand(size[0], size[1]) * s
    vfx.emit(layer, {
      x: x + rand(-jitter, jitter) * s, y: y + rand(-jitter, jitter) * s * 0.6 * flat, sprite: pick(SMOKES), ramp,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v * flat, drag, g: -rise * s * drag, turb: turb * s, freq: 0.035,
      size: d, end: d * grow, spin: rand(-0.8, 0.8), delay: delay[0] + rand(0, delay[1] - delay[0]), life: rand(life[0], life[1]),
      alpha, add, erode, u0: u[0] + rand(0, 0.15), u1: u[1], fade: 0.14, low: flat < 0.6 ? flat : 0,
    })
  }
}

/** Chunks thrown up that fall and bounce on `floor`. */
export function debris(x, y, s, {
  n = 9, ramp = 'stone', sprites = ['shard', 'shard2'], speed = 170, up = [80, 330], size = [6, 13], floor = 0, g = 1400,
  life = [0.55, 0.95], delay = 0, dir, jitter = 10, u = [0, 0.55], alpha = 1,
} = {}) {
  for (let i = 0, m = count(n); i < m; i++) {
    const d = rand(size[0], size[1]) * s, shade = rand(u[0], u[1])
    const side = dir === undefined ? rand(-1, 1) : Math.cos(dir) * rand(0.3, 1.2) + rand(-0.6, 0.6)
    vfx.emit('mid', {
      x: x + rand(-jitter, jitter) * s, y: y + rand(-jitter, jitter) * s, sprite: pick(sprites), ramp,
      vx: side * speed * s, vy: -rand(up[0], up[1]) * s + (dir === undefined ? 0 : Math.sin(dir) * 90 * s), g: g * s, floor, drag: floor ? 0 : 1,
      size: d, end: d * 0.9, spin: rand(-13, 13), delay: delay + rand(0, 0.03), life: rand(life[0], life[1]), u0: shade, u1: shade + 0.2, alpha, fade: 0,
    })
  }
}

/** Glowing motes that drift in the turbulence, flickering, and cool down. */
export function embers(x, y, s, {
  n = 12, ramp = 'ember', spread = 34, rise = [30, 95], side = 45, life = [0.9, 1.8], size = [3.5, 7], delay = [0.05, 0.3], turb = 13,
  sprite = 'core', u = [0.05, 0.8], alpha = 1,
} = {}) {
  for (let i = 0, m = count(n); i < m; i++) {
    const d = rand(size[0], size[1]) * s
    vfx.emit('top', {
      x: x + rand(-spread, spread) * s, y: y + rand(-spread, spread) * s * 0.55, sprite, ramp, vx: rand(-side, side) * s, vy: -rand(rise[0], rise[1]) * s,
      drag: 1.3, g: -38 * s, turb: turb * s, freq: 0.045, size: d, end: d * 0.45, twinkle: rand(11, 24),
      delay: rand(delay[0], delay[1]), life: rand(life[0], life[1]), u0: u[0], u1: u[1], alpha, fade: 0.12,
    })
  }
}

/** A mark on the floor, under everything that flies. */
export function mark(x, y, s, { sprite = 'scorch', ramp = 'soot', size = 90, grow = 1.08, life = 1.6, alpha = 0.6, squash = 0.55, delay = 0, add = 0, spin = 0, rot, u = [0, 0.3], erode = 0.55 } = {}) {
  vfx.emit('ground', { x, y, delay, sprite, ramp, size: size * s * 0.86, end: size * s * grow, life, alpha, aspect: -squash, add, spin, rot: rot ?? rand(-0.2, 0.2), u0: u[0], u1: u[1], erode, fade: 0.05 })
}

/** A thread of light along an angle, as a lens would draw it: it opens at the contact and is gone. A flourish (rich). */
export function glare(x, y, s, angle, { ramp = 'metal', length = 190, width = 12, life = 0.14, delay = 0, alpha = 0.75 } = {}) {
  if (!rich()) return
  vfx.emit('top', { x, y, delay, sprite: 'glow', ramp, size: length * s * 0.45, end: length * s, aspect: width / length, rot: angle, life, alpha, u0: 0, u1: 0.4, fade: 0 })
}

/** Drawn in to a point from all round (or from `spread` about `dir`), to be there at the end of `dur` seconds. */
export function inflow(x, y, s, {
  n = 14, ramp = 'steel', sprite = 'glow', dur = 0.4, reach = [38, 74], size = [7, 14], dir = 0, spread = Math.PI, swirl = 0, stretch = 0, alpha = 1, delay = 0, u = [0.45, 0.05],
} = {}) {
  for (let i = 0, m = count(n); i < m; i++) {
    const a = dir + rand(-spread, spread), r = rand(reach[0], reach[1]) * s, wait = rand(0, dur * 0.35), life = Math.max(0.08, dur - wait)
    vfx.emit('top', {
      x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, delay: delay + wait, sprite, ramp, vx: (-Math.cos(a) * r) / life, vy: (-Math.sin(a) * r) / life, swirl,
      size: rand(size[0], size[1]) * s, end: size[0] * s * 0.55, life, stretch, spin: rand(-5, 5), alpha, u0: u[0], u1: u[1], fade: 0.55,
    })
  }
}

/* ── ribbons ───────────────────────────────────────────────── */
/** The points of a ribbon: made once and moved on each frame, so that drawing it allocates nothing. */
const thread = (n) => Array.from({ length: n }, () => ({ x: 0, y: 0, w: 0, s: 0, u: 0, a: 0 }))
const set = (p, x, y, w, s, u, a) => { p.x = x; p.y = y; p.w = w; p.s = s; p.u = u; p.a = a }

/**
 * The blade: an arc swept through the point of contact, bulging along the blow (angle). It is whole for
 * an instant and then wears away from where it began. echo: the air it moved, a paler arc that follows.
 */
export function arc(x, y, s, angle, { ramp = 'metal', radius = 56, sweep = 2.7, width = 17, side = 1, sweepTime = 0.08, life = 0.32, delay = 0, echo = false, seed = Math.random() } = {}) {
  const r = radius * s, cx = x - Math.cos(angle) * r * 0.82, cy = y - Math.sin(angle) * r * 0.82
  const from = angle - (sweep / 2) * side
  const line = thread(22), air = { ramp: 'steel', erode: 0.3, seed: seed + 0.6 }, glow = { ramp, erode: 0, seed }, blade = { ramp, erode: 0, seed: seed + 0.3 }, edge = { ramp: 'white', seed }
  let head = 0, tail = 0, fade = 1
  const band = (strips, w, alpha, u, out, style) => {
    const rr = r + out * s
    for (let i = 0; i < 22; i++) {
      const f = i / 21, k = tail + (head - tail) * f, a = from + sweep * side * k
      set(line[i], cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, w * s * Math.sin(Math.min(1, f * 1.04) * Math.PI) ** 0.55 * (0.45 + 0.55 * f), k * 2, u + (1 - f) * 0.5, alpha * fade)
    }
    strips.strip(line, style)
  }
  vfx.ribbon((strips, age) => {
    if (age >= life) return false
    const worn = Math.max(0, (age - sweepTime * 0.8) / (life - sweepTime * 0.8)) ** 1.35 * 0.98
    if (echo) {
      head = easeOut((age - 0.045) / (sweepTime * 1.4)); tail = worn * 0.8; fade = (1 - age / life) * 0.5
      if (head - tail > 0.02) band(strips, width * 1.5, 1, 0.35, 4 + age * 52, air)
    }
    head = easeOut(age / sweepTime); tail = worn; fade = 1 - smoothstep(life * 0.5, life, age)
    if (head - tail < 0.02) return true
    glow.erode = 0.12 + age * 1.1
    blade.erode = (age / life) * 0.7
    band(strips, width * 2.4, 0.45, 0.45, -3, glow)
    band(strips, width, 1, 0.1, 0, blade)
    band(strips, width * 0.32, 1 - worn, 0, width * 0.2, edge)
    return true
  }, delay)
}

/** A straight cut or thrust, from a to b, that draws itself and thins away. flat: it runs along the floor. */
export function slit(ax, ay, bx, by, s, { ramp = 'metal', width = 9, drawTime = 0.06, life = 0.3, delay = 0, bend = 0, u = 0, add = 1, hot = true, flat = false, seed = Math.random() } = {}) {
  const nx = -(by - ay), ny = bx - ax, len = Math.hypot(nx, ny) || 1
  const line = thread(14), cut = { ramp, add, erode: 0, seed }, edge = { ramp: 'white', seed }
  let head = 0, thin = 1
  const band = (strips, w, alpha, shade, style) => {
    for (let i = 0; i < 14; i++) {
      const f = (i / 13) * head, b = Math.sin(f * Math.PI) * bend * s
      set(line[i], ax + (bx - ax) * f + (nx / len) * b, ay + (by - ay) * f + (ny / len) * b, w * s * Math.sin(Math.min(0.97, i / 13 * 0.9 + 0.05) * Math.PI) ** 0.7 * thin, f, shade, alpha)
    }
    strips.strip(line, style)
  }
  vfx.ribbon((strips, age) => {
    if (age >= life) return false
    const t = age / life, fade = 1 - smoothstep(life * 0.4, life, age)
    head = easeOut(age / drawTime)
    thin = 1 - t * 0.6
    cut.erode = t * 0.6
    band(strips, width, fade, u + 0.12 + t * 0.5, cut)
    if (hot) band(strips, width * 0.32, (1 - t) * fade, u, edge)
    return true
  }, delay, false, flat)
}

/** The way a shot will go: a thread of light from its point that sharpens for `dur` seconds and is gone as it leaves. */
export function aim(x, y, s, angle, dur, { ramp = 'metal', length = 170 } = {}) {
  const line = thread(8), style = { ramp, seed: Math.random() }, c = Math.cos(angle), k = Math.sin(angle)
  vfx.ribbon((strips, age) => {
    if (age >= dur) return false
    const t = age / dur, far = length * s * (0.3 + 0.7 * t)
    for (let i = 0; i < 8; i++) {
      const f = i / 7
      set(line[i], x + c * far * f, y + k * far * f, (8 - 4 * t) * s * (1 - f * 0.6), f, 0.1 + f * 0.6, 0.85 * t * (1 - f) ** 0.7)
    }
    strips.strip(line, style)
    return true
  })
}

/**
 * The wake of something in flight: push(x, y) at each step; it thins and cools behind the head.
 * stop() when it lands: what is left fades out. fine: it comes to a point at the head too (a thread).
 */
export function wake(s, { ramp = 'fire', width = 16, last = 0.16, u = 0.1, add = 1, erode = 0.25, reach = 0, alpha = 1, fine = false } = {}) {
  const samples = [], line = thread(48)
  let stopped = 0, fed = performance.now() / 1000
  const seed = Math.random(), style = { ramp, add, erode, seed }
  vfx.ribbon((strips) => {
    const now = performance.now() / 1000
    while (samples.length && now - samples[0].t > last) samples.shift()
    while (reach && samples.length > 2 && samples[samples.length - 1].d - samples[1].d > reach) samples.shift()
    const n = Math.min(samples.length, line.length), first = samples.length - n
    if (n >= 2) {
      for (let i = 0; i < n; i++) {
        const p = samples[first + i], age = (now - p.t) / last
        set(line[i], p.x, p.y, width * s * (1 - age) * (0.35 + 0.65 * (i / n)) * (fine ? Math.min(1, (n - 1 - i) / 4) : 1), p.d / 90, u + age * 0.75, alpha * (1 - age * age))
      }
      style.seed = seed - now * 1.3
      strips.strip(line, style, n)
    }
    // over once landed, or when a flight was dropped and nothing feeds it any more
    return stopped ? samples.length > 0 && now - stopped <= last : now - fed < 1.5
  })
  let dist = 0
  return {
    push(x, y) {
      const prev = samples[samples.length - 1]
      if (prev) dist += Math.hypot(x - prev.x, y - prev.y)
      fed = performance.now() / 1000
      samples.push({ x, y, t: fed, d: dist })
    },
    stop() { stopped = performance.now() / 1000 },
  }
}

/**
 * The light on the point of something that flies: at(x, y, angle) moves it, off() puts it out. It is drawn
 * once in each frame, where it is (particles left on the way would show as a row of stars at such speeds).
 */
export function point(s, { ramp = 'metal', length = 66, width = 11 } = {}) {
  const line = thread(5), style = { ramp, seed: Math.random() }
  let x = 0, y = 0, angle = 0, fed = 0
  const ray = (strips, a, l, w) => {
    const c = Math.cos(a) * l * s * 0.5, k = Math.sin(a) * l * s * 0.5
    for (let i = 0; i < 5; i++) { const f = i / 2 - 1, d = Math.abs(f); set(line[i], x + c * f, y + k * f, w * s * (1.05 - d), f, 0.02 + d * 0.5, 1 - d * 0.7) }
    strips.strip(line, style)
  }
  vfx.ribbon((strips, age) => {
    if (fed < 0 || (fed && performance.now() / 1000 - fed > 1.5)) return false
    if (!fed) return age < 1.5
    const beat = 0.85 + 0.15 * Math.sin(age * 70)
    ray(strips, angle, length * beat, width)
    ray(strips, angle + Math.PI / 2, length * 0.62 * beat, width * 0.8)
    return true
  })
  return {
    at(nx, ny, a) { x = nx; y = ny; angle = a; fed = performance.now() / 1000 },
    off() { fed = -1 },
  }
}

function jagged(ax, ay, bx, by, rough) {
  let points = [[ax, ay], [bx, by]], off = rough
  for (let level = 0; level < 5; level++) {
    const next = [points[0]]
    for (let i = 1; i < points.length; i++) {
      const [px, py] = points[i - 1], [qx, qy] = points[i]
      const nx = -(qy - py), ny = qx - px, len = Math.hypot(nx, ny) || 1, d = rand(-off, off)
      next.push([(px + qx) / 2 + (nx / len) * d, (py + qy) / 2 + (ny / len) * d], points[i])
    }
    points = next
    off *= 0.55
  }
  return points
}

/** Lightning from a to b: it strikes, flickers into two other paths and goes, with side branches. */
export function lightning(ax, ay, bx, by, s, { ramp = 'bolt', width = 7, life = 0.3, delay = 0, rough = 26, branches = 3 } = {}) {
  let path = null, side = [], frame = -1
  vfx.ribbon((strips, age) => {
    if (age >= life) return false
    const step = Math.floor(age / 0.065)
    if (step !== frame) {
      frame = step
      path = jagged(ax, ay, bx, by, rough * s)
      side = Array.from({ length: branches }, () => {
        const i = Math.floor(rand(0.2, 0.75) * (path.length - 1))
        const [px, py] = path[i]
        const a = Math.atan2(by - ay, bx - ax) + rand(0.4, 1.1) * (Math.random() < 0.5 ? -1 : 1), len = rand(25, 60) * s
        return jagged(px, py, px + Math.cos(a) * len, py + Math.sin(a) * len, 9 * s)
      })
    }
    const fade = (step === 1 ? 0.55 : 1) * (1 - smoothstep(life * 0.55, life, age))
    const draw = (line, w, alpha, u, grow = 1) => strips.strip(line.map(([x, y], i) => ({ x, y, w: w * s * (grow === 1 ? 1 : 1 - (i / line.length) * 0.8), s: i / line.length, u, a: alpha * fade })), { ramp, seed: frame * 0.31 })
    draw(path, width * 4.2, 0.45, 0.6)
    draw(path, width, 1, 0.12)
    draw(path, width * 0.38, 1, 0)
    for (const branch of side) { draw(branch, width * 1.7, 0.4, 0.55, 0); draw(branch, width * 0.55, 0.85, 0.1, 0) }
    return true
  }, delay)
}

/** A pillar of light falling on (x, y): from `height` above down to it. */
export function pillar(x, y, s, { ramp = 'holy', width = 54, height = 190, life = 0.7, delay = 0, alpha = 0.75, u = 0.1 } = {}) {
  const seed = Math.random(), top = y - height * s
  const line = thread(10), style = { ramp, seed }
  vfx.ribbon((strips, age) => {
    if (age >= life) return false
    const t = age / life
    const drop = easeOut(age / 0.14)
    const env = smoothstep(0, 0.1, t) * (1 - smoothstep(0.35, 1, t))
    for (let i = 0; i < 10; i++) {
      const f = (i / 9) * drop
      set(line[i], x, top + (y - top) * f, width * s * (0.55 + 0.45 * f) * (1 - t * 0.35), f * 0.7, u + (1 - f) * 0.3, alpha * env * smoothstep(0, 0.45, i / 9))
    }
    style.seed = seed - age * 0.9
    strips.strip(line, style)
    for (const p of line) { p.w *= 0.36; p.a *= 0.8; p.u = u }
    style.seed = seed + 0.5 - age * 1.7
    strips.strip(line, style)
    return true
  }, delay)
}

/**
 * A thread of light that winds up round a body, from its feet at (x, y) to `height` above, shedding
 * motes (`shed` a second) as it goes; it dims as it passes behind. start: where on the circle it begins.
 * Left out when many are cured at once (engine.js ribbon: spare).
 */
export function coil(x, y, s, { ramp = 'heal', radius = 40, height = 120, turns = 1.5, start = 0, squash = 0.3, width = 7, rise = 0.62, life = 0.95, delay = 0, shed = 0, mote = 'glow' } = {}) {
  const line = thread(24), seed = Math.random(), glow = { ramp, seed }, core = { ramp: 'white', seed }
  const layers = [[width * 2.2, 0.5, 0.35, glow], [width, 1, 0.08, glow], [width * 0.34, 0.9, 0, core]]
  let next = 0
  const at = (k) => start + turns * TAU * k
  vfx.ribbon((strips, age) => {
    if (age >= life) return false
    const head = smoothstep(-0.12, rise, age), tail = smoothstep(rise * 0.35, life, age)
    const fade = 1 - smoothstep(life * 0.7, life, age)
    // what falls off its head as it climbs
    for (; shed && next <= age && next < rise; next += 1 / shed) {
      const k = smoothstep(-0.12, rise, next), a = at(k), r = radius * s * (1 - 0.22 * k)
      vfx.emit('top', {
        x: x + Math.cos(a) * r, y: y - height * s * k + Math.sin(a) * r * squash, sprite: mote, ramp, vx: Math.cos(a) * rand(8, 34) * s, vy: -rand(6, 40) * s, drag: 1.6, turb: 5 * s,
        size: rand(6, 11) * s, end: 2.5 * s, life: rand(0.4, 0.8), twinkle: rand(12, 20), u0: 0.02, u1: 0.6, fade: 0.05,
      })
    }
    if (head - tail < 0.02) return true
    for (const [w, bright, u, style] of layers) {
      for (let i = 0; i < 24; i++) {
        const f = i / 23, k = tail + (head - tail) * f, a = at(k), r = radius * s * (1 - 0.22 * k), front = 0.5 + 0.5 * Math.sin(a)
        set(line[i], x + Math.cos(a) * r, y - height * s * k + Math.sin(a) * r * squash, w * s * Math.sin(Math.min(1, f * 1.03) * Math.PI) ** 0.6 * (0.4 + 0.6 * f) * (0.6 + 0.4 * front), k * 2, u + (1 - f) * 0.4, bright * fade * (0.22 + 0.78 * front))
      }
      strips.strip(line, style)
    }
    return true
  }, delay, true)
}

/** Shafts of light turning out of a point. */
export function shafts(x, y, s, { ramp = 'holy', n = 9, length = 120, width = 20, life = 0.9, delay = 0, turn = 0.5, alpha = 0.5 } = {}) {
  const rays = count(n)
  const list = Array.from({ length: rays }, (_, i) => ({ a: ((i + rand(-0.45, 0.45)) / rays) * TAU, l: rand(0.35, 1.2), w: rand(0.4, 1.4), seed: Math.random() }))
  vfx.ribbon((strips, age) => {
    if (age >= life) return false
    const t = age / life, grow = easeOut(age / 0.18), env = smoothstep(0, 0.08, t) * (1 - smoothstep(0.3, 1, t))
    for (const ray of list) {
      const a = ray.a + turn * age
      const points = Array.from({ length: 6 }, (_, i) => {
        const f = i / 5, d = length * s * ray.l * grow * f
        return { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, w: (3 + width * ray.w * f) * s, s: f, u: 0.1 + f * 0.6, a: alpha * env * (1 - f * f) }
      })
      strips.strip(points, { ramp, seed: ray.seed })
    }
    return true
  }, delay)
}

/** A closed or open line that flashes: the rim of a shield, the edge of a ward. flat: it is drawn on the floor. */
export function outline(points, s, { ramp = 'armor', width = 6, life = 0.45, delay = 0, drawTime = 0.12, alpha = 1, add = 1, flat = false } = {}) {
  const seed = Math.random()
  vfx.ribbon((strips, age) => {
    if (age >= life) return false
    const head = easeOut(age / drawTime), fade = 1 - smoothstep(life * 0.45, life, age)
    const upto = Math.max(2, Math.round(points.length * head))
    const line = points.slice(0, upto).map(([x, y], i) => ({ x, y, w: width * s, s: i / points.length * 2, u: 0.15 + age / life * 0.5, a: alpha * fade }))
    strips.strip(line, { ramp, add, seed: seed - age * 0.8 })
    strips.strip(line.map(p => ({ ...p, w: p.w * 0.35, u: 0 })), { ramp: 'white', seed })
    return true
  }, delay, false, flat)
}
