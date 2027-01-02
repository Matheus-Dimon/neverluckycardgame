/*
 * The textures of the effects, all drawn here in code (no art files):
 *  - the atlas: 8 x 4 cells of shapes (smoke, flame, shards, flakes, runes...). Red is the light of
 *    the shape, alpha its form, green a noise the shader erodes it with;
 *  - the ramps: one row per palette, hot (u = 0) to cold (u = 1);
 *  - a tiling noise for the ribbons.
 */
export const CELL = 128, COLS = 8, ROWS = 4

/** Cells of the atlas, by name. */
export const SPRITE = {
  glow: 0, core: 1, streak: 2, smoke: 3, smoke2: 4, smoke3: 5, flame: 6, flame2: 7,
  shard: 8, shard2: 9, splinter: 10, flake: 11, crystal: 12, leaf: 13, drop: 14, ring: 15,
  wave: 16, star: 17, rune: 18, rune2: 19, frost: 20, scorch: 21, crack: 22, sigil: 23,
  feather: 24, bubble: 25, wisp: 26, stitch: 27, fang: 28, splat: 29, plate: 30, beam: 31,
}

/** Palettes, hot to cold. The colours of the game: warm, deep, never neon. */
export const RAMPS = {
  white: ['#ffffff', '#ffffff'],
  fire: ['#fff6d8', '#ffd47c', '#f2902e', '#c2421a', '#5c180a', '#1e0a06'],
  ember: ['#ffe6ae', '#ffa13e', '#d0481a', '#5a1608'],
  smoke: ['#b3a392', '#7d6f62', '#544a42', '#342e2a'],
  soot: ['#3a2f2a', '#1e1816', '#0e0b0a'],
  dust: ['#c4b194', '#92806a', '#655646', '#453a2f'],
  stone: ['#cfc6b4', '#948c80', '#5e574e', '#332e29'],
  wood: ['#d5ad74', '#94693a', '#523419', '#2a1a0c'],
  bone: ['#f4ead0', '#c6b492', '#857456', '#443a2a'],
  blood: ['#ff7a64', '#c22c20', '#7a140e', '#3c0907'],
  metal: ['#ffffff', '#fff2c8', '#ffbc54', '#bd521a', '#4a1a08'],
  steel: ['#f6f8f6', '#c6d0d4', '#85939c', '#454f58'],
  ice: ['#f6fcff', '#c8e6f4', '#7db3d0', '#3b6a8c', '#1a3148'],
  bolt: ['#ffffff', '#d6ecff', '#8fb8ee', '#4a68b4', '#1c2650'],
  holy: ['#fffdf2', '#fdedb0', '#e2b456', '#94661f', '#3e2a0c'],
  heal: ['#fbffe8', '#e2f0ae', '#a6cc6a', '#5c8a34', '#24401a'],
  shadow: ['#d8b8ee', '#9462b4', '#5a2f78', '#2e1642', '#12081c'],
  dark: ['#4a3254', '#281a32', '#140c1c', '#08050c'],
  poison: ['#e4ee9c', '#a9bc48', '#6e8628', '#3d501d', '#1c260c'],
  arcane: ['#f4f0ff', '#c4b4f0', '#7c6cc8', '#41388a', '#181438'],
  leaf: ['#d8ec96', '#96bc48', '#567a28', '#2c3c14'],
  gold: ['#fff4ca', '#e6c67e', '#b88f3e', '#66491c', '#241806'],
  armor: ['#f2f4f0', '#b6bfc2', '#737d82', '#3a4146'],
  crimson: ['#ffb6a4', '#d2402c', '#86140f', '#38060a'],
  // the looks of the shop (their own colours)
  winter: ['#ffffff', '#e6f7ff', '#9fdcff', '#5fb4ff', '#1d3a66'],
  shade: ['#ffdcff', '#e07bff', '#a45cff', '#5a2ce0', '#200c46'],
  goldbow: ['#ffffff', '#fff2b0', '#ffd84a', '#ffa41c', '#5a3206'],
  cinder: ['#fff0a0', '#ffc23d', '#ff7a1a', '#ff3a12', '#4a0c04'],
  cindermage: ['#fff0a0', '#ffb43d', '#ff6a1a', '#d02a10', '#3a0802'],
  cinderbow: ['#ffffff', '#ffd04a', '#ff8a2a', '#ff4a1a', '#4c0e04'],
  solar: ['#ffffff', '#fff2a0', '#ffd84a', '#ffa020', '#6a3404'],
  astral: ['#ffffff', '#6cf0ff', '#8fa8ff', '#d38cff', '#2c1a5a'],
  emerald: ['#fff6a0', '#c8ff6a', '#5dff8f', '#1fd07a', '#07402a'],
  rose: ['#fff2f2', '#ffc0cc', '#ff6a86', '#b8203c', '#3c0614'],
  tide: ['#ffffff', '#c4fff4', '#4ae0d8', '#1484a4', '#06283e'],
  song: ['#ffffff', '#ffc4ee', '#ff7ad0', '#a0389c', '#300e3a'],
}
const RAMP_NAMES = Object.keys(RAMPS)
export const RAMP_W = 128, RAMP_H = 48
/** v coordinate of a palette in the ramps texture. */
export const rampRow = (name) => (Math.max(0, RAMP_NAMES.indexOf(name)) + 0.5) / RAMP_H

/* ── noise ─────────────────────────────────────────────────── */
const PERM = new Uint8Array(512)
{
  let seed = 7
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const p = Array.from({ length: 256 }, (_, i) => i)
  for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [p[i], p[j]] = [p[j], p[i]] }
  for (let i = 0; i < 512; i++) PERM[i] = p[i & 255]
}
const smooth = (t) => t * t * (3 - 2 * t)
// (no closures in here: it runs a few million times while the atlas is painted)
function value(x, y, period = 256) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi
  const a = (((xi % period) + period) % period) & 255, b = ((((xi + 1) % period) + period) % period) & 255
  const c = (((yi % period) + period) % period) & 255, d = ((((yi + 1) % period) + period) % period) & 255
  const u = smooth(xf), v = smooth(yf), pa = PERM[a], pb = PERM[b]
  return ((PERM[pa + c] * (1 - u) + PERM[pb + c] * u) * (1 - v) + (PERM[pa + d] * (1 - u) + PERM[pb + d] * u) * v) / 255
}
function fbm(x, y, octaves = 4) {
  let sum = 0, amp = 0.5, norm = 0
  for (let o = 0; o < octaves; o++) {
    sum += value(x, y) * amp
    norm += amp
    amp *= 0.55
    x = x * 2.03 + 11.3
    y = y * 2.03 + 5.7
  }
  return sum / norm
}

/* ── shape helpers, in cell units −1..1 ────────────────────── */
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v)
const step = (a, b, v) => smooth(clamp((v - a) / (b - a)))
/** Distance from a point to a segment. */
function seg(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1))
  return Math.hypot(px - ax - dx * t, py - ay - dy * t)
}
/** Signed distance to a polygon (negative inside). */
function polygon(x, y, points) {
  let d = Infinity, inside = false
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [ax, ay] = points[i], [bx, by] = points[j]
    d = Math.min(d, seg(x, y, ax, ay, bx, by))
    if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside
  }
  return inside ? -d : d
}
/** Segments kept on a coarse grid, so that a pixel only looks at the ones within reach of it. */
function near(list, reach) {
  const N = 16, cells = Array.from({ length: N * N }, () => [])
  const at = (v) => Math.max(0, Math.min(N - 1, Math.floor(((v + 1.04) / 2.08) * N)))
  for (const item of list) {
    const [ax, ay, bx, by] = item, r = reach(item)
    for (let j = at(Math.min(ay, by) - r); j <= at(Math.max(ay, by) + r); j++) {
      for (let i = at(Math.min(ax, bx) - r); i <= at(Math.max(ax, bx) + r); i++) cells[j * N + i].push(item)
    }
  }
  return (x, y) => cells[at(y) * N + at(x)]
}
/** An angular chip of stone, its faces lit from the top left. */
function chip(points) {
  const xs = points.map(p => p[0]), ys = points.map(p => p[1])
  const x0 = Math.min(...xs) - 0.03, x1 = Math.max(...xs) + 0.03, y0 = Math.min(...ys) - 0.03, y1 = Math.max(...ys) + 0.03
  return (x, y) => {
    if (x < x0 || x > x1 || y < y0 || y > y1) return [0, 0]
    const d = polygon(x, y, points)
    if (d > 0.03) return [0, 0]
    const a = Math.atan2(y, x)
    const face = Math.floor(((a + Math.PI) / (Math.PI * 2)) * points.length)
    const light = 0.55 + 0.45 * Math.max(0, -Math.cos(a - 0.9)) + ((face * 37) % 5) * 0.04
    const edge = d > -0.07 ? 0.25 : 0
    return [clamp(light + edge * (y < 0 ? 1 : -1) + (fbm(x * 5, y * 5, 2) - 0.5) * 0.3), step(0.03, -0.03, d)]
  }
}
/** Lines of light: the nearest of a list of segments, `w` wide. */
const strokes = (list, w) => {
  const pick = near(list, () => w * 2.2)
  return (x, y) => {
    let d = Infinity
    for (const [ax, ay, bx, by] of pick(x, y)) d = Math.min(d, seg(x, y, ax, ay, bx, by))
    return [1, step(w * 2.2, w * 0.35, d)]
  }
}
const ringLine = (r, w) => (x, y) => step(w, 0, Math.abs(Math.hypot(x, y) - r))

const FLAKE = []
for (let i = 0; i < 6; i++) {
  const a = (i / 6) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a)
  FLAKE.push([0, 0, c * 0.82, s * 0.82])
  for (const [at, len] of [[0.36, 0.28], [0.58, 0.2]]) {
    for (const side of [-1, 1]) FLAKE.push([c * at, s * at, c * at + Math.cos(a + side * 0.9) * len, s * at + Math.sin(a + side * 0.9) * len])
  }
}
const RUNES = [
  [[-0.3, -0.6, -0.3, 0.6], [-0.3, -0.6, 0.35, -0.2], [0.35, -0.2, -0.3, 0.15], [-0.3, 0.15, 0.4, 0.6]],
  [[0, -0.65, 0, 0.65], [0, -0.65, -0.4, -0.2], [0, -0.65, 0.4, -0.2], [-0.38, 0.2, 0.38, 0.5], [-0.38, 0.5, 0.38, 0.2]],
]
const FROST = []
{
  let k = 3
  const rnd = () => (k = (k * 48271) % 2147483647) / 2147483647
  const grow = (x, y, a, len, depth) => {
    const nx = x + Math.cos(a) * len, ny = y + Math.sin(a) * len
    FROST.push([x, y, nx, ny, depth])
    if (depth < 2) {
      for (const at of [0.45, 0.75]) for (const side of [-1, 1]) {
        if (rnd() < 0.82) grow(x + (nx - x) * at, y + (ny - y) * at, a + side * (0.8 + rnd() * 0.35), len * (0.34 + rnd() * 0.16), depth + 1)
      }
    }
  }
  for (let i = 0; i < 17; i++) {
    const a = (i / 17) * Math.PI * 2 + rnd() * 0.3, r = 0.92 + rnd() * 0.06
    grow(Math.cos(a) * r, Math.sin(a) * r, a + Math.PI + (rnd() - 0.5) * 0.9, 0.24 + rnd() * 0.3, 0)
  }
}
const CRACKS = []
{
  let k = 11
  const rnd = () => (k = (k * 48271) % 2147483647) / 2147483647
  for (let i = 0; i < 7; i++) {
    let a = (i / 7) * Math.PI * 2 + rnd() * 0.5, x = 0, y = 0
    for (let j = 0; j < 4; j++) {
      const len = 0.16 + rnd() * 0.12
      a += (rnd() - 0.5) * 0.9
      const nx = x + Math.cos(a) * len, ny = y + Math.sin(a) * len
      CRACKS.push([x, y, nx, ny, j])
      if (j === 1 && rnd() < 0.8) {
        const b = a + (rnd() < 0.5 ? -1 : 1) * 0.9
        CRACKS.push([nx, ny, nx + Math.cos(b) * 0.2, ny + Math.sin(b) * 0.2, 3])
      }
      x = nx; y = ny
    }
  }
}
const SIGIL = []
for (let i = 0; i < 8; i++) {
  const a = (i / 8) * Math.PI * 2, b = a + (Math.PI * 2 * 3) / 8
  SIGIL.push([Math.cos(a) * 0.58, Math.sin(a) * 0.58, Math.cos(b) * 0.58, Math.sin(b) * 0.58])
  const t = a + Math.PI / 8
  SIGIL.push([Math.cos(t) * 0.68, Math.sin(t) * 0.68, Math.cos(t) * 0.8, Math.sin(t) * 0.8])
}

const smoke = (o) => (x, y) => {
  const n = fbm(x * 2.1 + o, y * 2.1 + o * 3)
  const d = Math.hypot(x, y) + (n - 0.5) * 1.15
  const a = step(0.92, 0.18, d) * clamp(0.45 + 1.1 * fbm(x * 4.2 + o * 7, y * 4.2))
  // lit from above and the left
  const lum = clamp(0.78 - (x + y) * 0.2 + (fbm(x * 3.1 - o, y * 3.1) - 0.5) * 0.7)
  return [lum, a * step(1, 0.75, Math.hypot(x, y))]
}
const flame = (o) => (x, y) => {
  const n = fbm(x * 3 + o, y * 2.4 + o)
  const d = Math.hypot(x * 1.2, y * 0.95 + Math.max(0, -y) * 0.25) + (n - 0.5) * 1.3
  return [clamp(1.15 - d * 0.55 + (fbm(x * 6, y * 6 + o, 2) - 0.5) * 0.5), step(0.9, 0.28, d) * step(1, 0.7, Math.hypot(x, y))]
}

/** Every cell: (x, y) in −1..1 → [light, alpha]. */
const SHAPES = [
  // glow, core, streak
  (x, y) => [1, clamp((Math.exp(-3.6 * (x * x + y * y)) - 0.028) / 0.972)],
  (x, y) => { const r = x * x + y * y; return [1, clamp(Math.exp(-14 * r) + 0.42 * Math.exp(-4.2 * r) - 0.01)] },
  (x, y) => [1, clamp(Math.exp(-y * y * 34) * step(-1, 0.55, x) * step(1, 0.62, x) * 1.15)],
  smoke(1.3), smoke(8.7), smoke(21.1),
  flame(2.2), flame(13.9),
  chip([[-0.7, -0.35], [-0.1, -0.78], [0.62, -0.4], [0.72, 0.32], [0.05, 0.68], [-0.55, 0.4]]),
  chip([[-0.55, -0.6], [0.45, -0.5], [0.78, 0.1], [0.1, 0.55], [-0.75, 0.2]]),
  // splinter: long, with grain
  (x, y) => {
    if (Math.abs(y) > 0.2) return [0, 0]
    const d = polygon(x, y, [[-0.95, 0.05], [-0.4, -0.16], [0.35, -0.11], [0.96, -0.02], [0.3, 0.15], [-0.45, 0.1]])
    return [clamp(0.75 + Math.sin(y * 70 + x * 6) * 0.25 - y), step(0.035, -0.02, d)]
  },
  // flake
  strokes(FLAKE, 0.04),
  // crystal: two faces and a bright spine
  (x, y) => {
    if (Math.abs(y) > 0.3) return [0, 0]
    const d = polygon(x, y, [[-0.92, 0], [-0.45, -0.26], [0.5, -0.22], [0.95, 0], [0.45, 0.24], [-0.5, 0.22]])
    const spine = step(0.05, 0, Math.abs(y + x * 0.04))
    return [clamp((y < 0 ? 0.95 : 0.55) + spine * 0.4 + (d > -0.05 ? 0.25 : 0)), step(0.03, -0.03, d) * 0.92]
  },
  // leaf
  (x, y) => {
    const w = 0.42 * Math.sin(clamp((x + 0.85) / 1.7) * Math.PI) ** 0.85
    const vein = Math.abs(y - x * x * 0.12)
    const a = step(0.035, -0.02, vein - w)
    return [clamp(0.82 - (y > 0 ? 0.22 : 0) - step(0.05, 0, vein) * 0.35 + Math.sin((x + Math.abs(y)) * 22) * 0.07), a]
  },
  // droplet: round head towards +x, tail behind
  (x, y) => {
    const tail = x < 0.35 ? 0.3 * clamp((x + 0.9) / 1.25) ** 1.6 : Math.sqrt(Math.max(0, 0.09 - (x - 0.35) ** 2))
    return [clamp(1 - Math.abs(y) * 1.6 + (x > 0.3 && y < -0.05 ? 0.4 : 0)), step(0.04, -0.03, Math.abs(y) - tail) * step(0.7, 0.62, x)]
  },
  // ring, shockwave
  (x, y) => [1, clamp(Math.exp(-((Math.hypot(x, y) - 0.82) ** 2) * 420) * (0.65 + 0.7 * fbm(x * 4 + 3, y * 4)))],
  (x, y) => { const r = Math.hypot(x, y); return [1, clamp(step(0.6, 0.9, r) ** 3 * step(0.96, 0.89, r) * (0.3 + 1.4 * fbm(x * 3.1 + 7, y * 3.1 + 2)))] },
  // star: a four-pointed glint
  (x, y) => { const ax = Math.abs(x), ay = Math.abs(y); return [1, clamp(Math.exp(-ax * 24 - ay * 2.6) + Math.exp(-ay * 24 - ax * 2.6) + Math.exp(-26 * (x * x + y * y)) - 0.02)] },
  strokes(RUNES[0], 0.055), strokes(RUNES[1], 0.055),
  // frost: what a freeze grows on a surface
  (() => {
    const pick = near(FROST, ([, , , , depth]) => (0.03 - depth * 0.008) * 2)
    return (x, y) => {
      const r = Math.hypot(x, y)
      if (r >= 1.02) return [0, 0]
      let a = 0
      for (const [ax, ay, bx, by, depth] of pick(x, y)) {
        const w = 0.03 - depth * 0.008
        a = Math.max(a, step(w * 2, w * 0.3, seg(x, y, ax, ay, bx, by)))
      }
      const rime = step(0.42, 0.9, r + (fbm(x * 4, y * 4) - 0.5) * 0.55) * (0.3 + 0.5 * fbm(x * 13, y * 13, 2))
      return [clamp(0.8 + fbm(x * 8, y * 8, 2) * 0.4), clamp((a * 0.9 + rime) * step(1.02, 0.9, r))]
    }
  })(),
  // scorch: a charred blot
  (x, y) => {
    const d = Math.hypot(x, y) + (fbm(x * 3.3 + 4, y * 3.3, 4) - 0.5) * 1.05
    return [clamp(fbm(x * 7, y * 7, 3) * 1.6 - 0.25), step(0.9, 0.3, d) * step(1, 0.8, Math.hypot(x, y))]
  },
  // cracks in the ground
  (() => {
    const width = (j) => Math.max(0.008, 0.045 - j * 0.011)
    const pick = near(CRACKS, ([, , , , j]) => width(j) * 1.8)
    return (x, y) => {
      const jagged = x + (value(x * 14, y * 14) - 0.5) * 0.05
      let a = 0
      for (const [ax, ay, bx, by, j] of pick(jagged, y)) {
        const w = width(j)
        a = Math.max(a, step(w * 1.8, w * 0.3, seg(jagged, y, ax, ay, bx, by)))
      }
      return [1, a]
    }
  })(),
  // sigil: two circles, an eight-pointed star and marks
  (() => {
    const pick = near(SIGIL, () => 0.028)
    const outer = ringLine(0.9, 0.035), middle = ringLine(0.62, 0.022), inner = ringLine(0.2, 0.02)
    return (x, y) => {
      let line = 0
      for (const [ax, ay, bx, by] of pick(x, y)) line = Math.max(line, step(0.028, 0.006, seg(x, y, ax, ay, bx, by)))
      return [1, clamp(line * 0.85 + outer(x, y) + middle(x, y) * 0.8 + inner(x, y) * 0.7 + Math.exp(-3 * (x * x + y * y)) * 0.1)]
    }
  })(),
  // feather
  (x, y) => {
    const spine = y - x * x * 0.18 + 0.05
    const w = 0.3 * Math.sin(clamp((x + 0.75) / 1.7) * Math.PI) ** 0.6
    const barb = 0.75 + 0.25 * Math.sin((x * 3 - Math.abs(spine) * 5) * 9)
    const a = Math.max(step(0.04, -0.03, Math.abs(spine) - w * barb), step(0.035, 0.008, Math.abs(spine)) * step(0.96, 0.9, Math.abs(x)))
    return [clamp(0.9 - (spine > 0 ? 0.2 : 0) + (Math.abs(spine) < 0.025 ? 0.3 : 0)), a]
  },
  // bubble
  (x, y) => {
    const r = Math.hypot(x, y)
    const rim = step(0.12, 0, Math.abs(r - 0.68)), shine = step(0.2, 0.03, Math.hypot(x + 0.28, y + 0.3))
    return [clamp(0.75 + shine), clamp(rim * 0.9 + shine + step(0.7, 0.3, r) * 0.18)]
  },
  // wisp: a head towards +x with a curling tail
  (x, y) => {
    const bend = Math.sin((x - 0.4) * 3.2) * 0.2 * clamp(0.4 - x)
    const w = x < 0.45 ? 0.26 * clamp((x + 0.95) / 1.4) ** 1.3 : Math.sqrt(Math.max(0, 0.0676 - (x - 0.45) ** 2))
    const n = fbm(x * 4, y * 4) - 0.5
    return [1, clamp(step(w + 0.14, w * 0.2, Math.abs(y - bend) + n * 0.16) * step(0.75, 0.55, x) * 1.1)]
  },
  // stitch: a cut drawn closed
  (x, y) => {
    let a = step(0.085, 0.02, Math.abs(y - Math.sin(x * 2.4) * 0.07)) * step(0.92, 0.6, Math.abs(x))
    for (const at of [-0.5, -0.1, 0.3, 0.68]) a = Math.max(a, step(0.075, 0.015, seg(x, y, at - 0.1, -0.3, at + 0.08, 0.3)))
    return [1, a]
  },
  // fang: a curved tooth pointing down
  (x, y) => {
    const t = clamp((y + 0.85) / 1.7)
    const centre = 0.22 * t * t - 0.06
    const w = 0.36 * (1 - t) ** 0.75
    const a = step(0.035, -0.02, Math.abs(x - centre) - w) * step(-0.92, -0.82, y) * step(0.88, 0.8, y)
    return [clamp(0.95 - (x - centre) * 1.2 - (y < -0.5 ? 0.3 : 0)), a]
  },
  // splat: a blob with drops around
  (x, y) => {
    const a0 = Math.atan2(y, x), r = Math.hypot(x, y)
    const edge = 0.42 + 0.2 * Math.abs(Math.sin(a0 * 4.5 + 1)) ** 3 + (value(Math.cos(a0) * 4 + 9, Math.sin(a0) * 4) - 0.5) * 0.25
    let a = step(0.05, -0.04, r - edge)
    for (const [dx, dy, s] of [[0.68, -0.32, 0.1], [-0.6, 0.5, 0.13], [0.1, 0.76, 0.08], [-0.72, -0.28, 0.07], [0.45, 0.6, 0.06]]) a = Math.max(a, step(0.03, -0.03, Math.hypot(x - dx, y - dy) - s))
    return [clamp(0.7 + (y < -0.1 ? 0.3 : -0.1) + (fbm(x * 6, y * 6, 2) - 0.5) * 0.4), a]
  },
  // plate: a hexagon of metal with a bevel
  (x, y) => {
    const hex = Math.max(Math.abs(x) * 0.866 + Math.abs(y) * 0.5, Math.abs(y))
    const bevel = hex > 0.62 ? 0.3 : -0.1
    return [clamp(0.72 + (y < -x ? bevel : -bevel * 0.8)), step(0.82, 0.76, hex)]
  },
  // beam: a soft upright band
  (x, y) => [1, clamp(Math.exp(-x * x * 9) * step(1, 0.35, Math.abs(y)) * (0.75 + 0.5 * fbm(x * 9 + 2, y * 1.4)))],
]

/**
 * Paints the atlas (CELL * COLS by CELL * ROWS, RGBA bytes) into `data`, a band of rows at a time:
 * it yields between bands, so that the engine can spread the work over several frames.
 */
export function* atlasSteps(data) {
  const width = CELL * COLS
  // one noise for all cells, for erosion
  const grain = new Uint8Array(CELL * CELL)
  for (let j = 0; j < CELL; j++) for (let i = 0; i < CELL; i++) grain[j * CELL + i] = Math.round(clamp((fbm(i / 13, j / 13, 3) - 0.5) * 1.9 + 0.5) * 255)
  for (let n = 0; n < SHAPES.length; n++) {
    const shape = SHAPES[n]
    const left = (n % COLS) * CELL, top = Math.floor(n / COLS) * CELL
    for (let j = 0; j < CELL; j++) {
      if (j % 16 === 0) yield
      const y = ((j + 0.5) / CELL) * 2.08 - 1.04
      for (let i = 0; i < CELL; i++) {
        const x = ((i + 0.5) / CELL) * 2.08 - 1.04
        const [lum, alpha] = shape(x, y)
        if (!(alpha > 0)) continue
        const at = ((top + j) * width + left + i) * 4
        data[at] = Math.round(clamp(lum) * 255)
        data[at + 1] = grain[j * CELL + i]
        data[at + 3] = Math.round(clamp(alpha) * 255)
      }
    }
  }
}

/** The palettes, one per row. */
export function rampPixels() {
  const data = new Uint8Array(RAMP_W * RAMP_H * 4)
  const rgb = (hex) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
  RAMP_NAMES.forEach((name, row) => {
    const stops = RAMPS[name].map(rgb)
    for (let i = 0; i < RAMP_W; i++) {
      const u = (i / (RAMP_W - 1)) * (stops.length - 1), k = Math.min(stops.length - 2, Math.floor(u)), f = u - k
      const at = (row * RAMP_W + i) * 4
      for (let c = 0; c < 3; c++) data[at + c] = Math.round(stops[k][c] * (1 - f) + stops[k + 1][c] * f)
      data[at + 3] = 255
    }
  })
  return { data, width: RAMP_W, height: RAMP_H }
}

/** A 128 px noise that tiles. */
export function noisePixels() {
  const size = 128
  const data = new Uint8Array(size * size * 4)
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    let v = 0, amp = 0.55, period = 8
    for (let o = 0; o < 3; o++) {
      v += value((i / size) * period, (j / size) * period, period) * amp
      amp *= 0.55
      period *= 2
    }
    const at = (j * size + i) * 4
    data[at] = data[at + 1] = data[at + 2] = Math.round(clamp((v - 0.5) * 1.5 + 0.5) * 255)
    data[at + 3] = 255
  }
  return { data, width: size, height: size }
}
