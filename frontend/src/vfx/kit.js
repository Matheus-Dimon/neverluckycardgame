/*
 * The pieces the effects are built from: flashes, rings, sparks, smoke, debris, embers, marks on the
 * floor and the ribbons (arcs, wakes, lightning, beams). Sizes are given for a card 100 px tall and
 * scaled by `s` (see scaleOf); counts follow the device (load).
 */
import { load, vfx } from './engine.js'

export const TAU = Math.PI * 2
export const rand = (a, b) => a + Math.random() * (b - a)
export const pick = (list) => list[Math.floor(Math.random() * list.length)]
export const count = (n) => Math.max(1, Math.round(n * load()))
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
  vfx.emit(layer, { x, y, delay, sprite, ramp, size: from * s, end: to * s, life, alpha, aspect: squash, add, u0: u, u1: Math.min(1, u + 0.4), rot, erode: 0.35, fade: 0.04 })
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
      alpha, add, erode, u0: u[0] + rand(0, 0.15), u1: u[1], fade: 0.14,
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

/* ── ribbons ───────────────────────────────────────────────── */
/** The blade: an arc swept through the point of contact, bulging along the blow (angle). */
export function arc(x, y, s, angle, { ramp = 'metal', radius = 52, sweep = 2.5, width = 15, side = 1, sweepTime = 0.09, life = 0.3, delay = 0, seed = Math.random() } = {}) {
  const r = radius * s, cx = x - Math.cos(angle) * r * 0.82, cy = y - Math.sin(angle) * r * 0.82
  const from = angle - (sweep / 2) * side
  vfx.ribbon((strips, age) => {
    if (age >= life) return false
    const head = easeOut(age / sweepTime), tail = easeOut((age - sweepTime * 0.45) / (life - sweepTime * 0.45)) * 0.98
    if (head - tail < 0.02) return true
    const fade = 1 - smoothstep(life * 0.55, life, age)
    const points = (w, alpha, u, out = 0) => Array.from({ length: 22 }, (_, i) => {
      const f = i / 21, k = tail + (head - tail) * f
      const a = from + sweep * side * k
      const rr = r + out * s
      return { x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr, w: w * s * Math.sin(Math.min(1, f * 1.04) * Math.PI) ** 0.55 * (0.45 + 0.55 * f), s: k * 2, u: u + (1 - f) * 0.5, a: alpha * fade }
    })
    strips.strip(points(width * 2.3, 0.42, 0.45, -3), { ramp, erode: 0.15 + age * 1.2, seed })
    strips.strip(points(width, 1, 0.1), { ramp, erode: age / life * 0.55, seed: seed + 0.3 })
    strips.strip(points(width * 0.3, 1, 0, width * 0.18), { ramp: 'white', seed })
    return true
  }, delay)
}

/** A straight cut or thrust, from a to b, that draws itself and thins away. */
export function slit(ax, ay, bx, by, s, { ramp = 'metal', width = 9, drawTime = 0.06, life = 0.3, delay = 0, bend = 0, u = 0, add = 1, hot = true, seed = Math.random() } = {}) {
  const nx = -(by - ay), ny = bx - ax, len = Math.hypot(nx, ny) || 1
  vfx.ribbon((strips, age) => {
    if (age >= life) return false
    const head = easeOut(age / drawTime), fade = 1 - smoothstep(life * 0.4, life, age)
    const points = (w, alpha, shade) => Array.from({ length: 14 }, (_, i) => {
      const f = (i / 13) * head, b = Math.sin(f * Math.PI) * bend * s
      return { x: ax + (bx - ax) * f + (nx / len) * b, y: ay + (by - ay) * f + (ny / len) * b, w: w * s * Math.sin(Math.min(0.97, i / 13 * 0.9 + 0.05) * Math.PI) ** 0.7 * (1 - age / life * 0.6), s: f, u: shade, a: alpha * fade }
    })
    strips.strip(points(width, 1, u + 0.12 + age / life * 0.5), { ramp, add, erode: age / life * 0.6, seed })
    if (hot) strips.strip(points(width * 0.32, 1 - age / life, u), { ramp: 'white', seed })
    return true
  }, delay)
}

/**
 * The wake of something in flight: push(x, y) at each step; it thins and cools behind the head.
 * stop() when it lands: what is left fades out.
 */
export function wake(s, { ramp = 'fire', width = 16, last = 0.16, u = 0.1, add = 1, erode = 0.25, reach = 0 } = {}) {
  const samples = []
  let stopped = 0, fed = performance.now() / 1000
  const seed = Math.random()
  vfx.ribbon((strips) => {
    const now = performance.now() / 1000
    while (samples.length && now - samples[0].t > last) samples.shift()
    while (reach && samples.length > 2 && samples[samples.length - 1].d - samples[1].d > reach) samples.shift()
    if (samples.length >= 2) {
      const points = samples.map((p, i) => {
        const age = (now - p.t) / last
        return { x: p.x, y: p.y, w: width * s * (1 - age) * (0.35 + 0.65 * (i / samples.length)), s: p.d / 90, u: u + age * 0.75, a: 1 - age * age }
      })
      strips.strip(points, { ramp, add, erode: erode, seed: seed - now * 1.3 })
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
  const seed = Math.random()
  vfx.ribbon((strips, age) => {
    if (age >= life) return false
    const t = age / life
    const drop = easeOut(age / 0.14)
    const env = smoothstep(0, 0.1, t) * (1 - smoothstep(0.35, 1, t))
    const top = y - height * s
    const points = Array.from({ length: 10 }, (_, i) => {
      const f = (i / 9) * drop
      return { x, y: top + (y - top) * f, w: width * s * (0.55 + 0.45 * f) * (1 - t * 0.35), s: f * 0.7, u: u + (1 - f) * 0.3, a: alpha * env * smoothstep(0, 0.45, i / 9) }
    })
    strips.strip(points, { ramp, seed: seed - age * 0.9 })
    strips.strip(points.map(p => ({ ...p, w: p.w * 0.36, a: p.a * 0.8, u })), { ramp, seed: seed + 0.5 - age * 1.7 })
    return true
  }, delay)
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

/** A closed or open line that flashes: the rim of a shield, the edge of a ward. */
export function outline(points, s, { ramp = 'armor', width = 6, life = 0.45, delay = 0, drawTime = 0.12, alpha = 1, add = 1 } = {}) {
  const seed = Math.random()
  vfx.ribbon((strips, age) => {
    if (age >= life) return false
    const head = easeOut(age / drawTime), fade = 1 - smoothstep(life * 0.45, life, age)
    const upto = Math.max(2, Math.round(points.length * head))
    const line = points.slice(0, upto).map(([x, y], i) => ({ x, y, w: width * s, s: i / points.length * 2, u: 0.15 + age / life * 0.5, a: alpha * fade }))
    strips.strip(line, { ramp, add, seed: seed - age * 0.8 })
    strips.strip(line.map(p => ({ ...p, w: p.w * 0.35, u: 0 })), { ramp: 'white', seed })
    return true
  }, delay)
}
