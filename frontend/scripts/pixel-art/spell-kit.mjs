import { Picture, any, blob, both, but, ell, hex, noise, poly, ramp, stroke } from './engine.mjs'
import { C } from './card-kit.mjs'

/*
 * The pieces of the spells' pictures. Each one is a scene in three planes: a dark place behind
 * (arches, walls, sky), the magic in the middle, with a light of its own that falls on what is
 * around it, and dark shapes in front that frame it. Somebody small and comic watches.
 * A spell card shows no numbers: the name and the symbols cover the drawing from y = 66 down.
 */
export const W = 64
export const H = 90
const all = () => true

/* ── Ramps of the places and of the magic ───────────────────── */
export const R = {
  stone: ramp('#08070b', '#121017', '#1d1a22', '#2a2630', '#3a3440', '#4f4750', '#675b5c'),
  warm: ramp('#0c0708', '#190f0d', '#2a1a13', '#412819', '#5e3c22', '#84592f', '#ae7c42'),
  night: ramp('#04050a', '#090c17', '#101627', '#19223b', '#263251', '#384669', '#56678a'),
  dusk: ramp('#0d060b', '#1c0b13', '#33111a', '#521b20', '#792d26', '#a64c30', '#d27a42'),
  dawn: ramp('#12111d', '#232032', '#3d3042', '#634046', '#925a48', '#c28456', '#ebb774'),
  hell: ramp('#0b0305', '#1e070a', '#3a0d0d', '#601810', '#8c2e16', '#bf501c', '#ee8a30'),
  grave: ramp('#040807', '#09120f', '#111f19', '#1b3025', '#294432', '#3d5e40', '#5c7e52'),
  frost: ramp('#050910', '#0b1520', '#132636', '#1f3e50', '#325c6c', '#54848e', '#8cb8b8'),
  void: ramp('#06040b', '#0e0818', '#19102a', '#291840', '#40235a', '#5c3578', '#855098'),
  holy: ramp('#3a2208', '#6e4410', '#a8721c', '#dca836', '#f8d870', '#fff6c8'),
  necro: ramp('#06140c', '#0e2a18', '#1c4a26', '#327a34', '#64ac48', '#b4e678', '#eeffc8'),
  arcane: ramp('#12081e', '#2a1042', '#48196a', '#6c2c94', '#9a4cbc', '#c886e4', '#f4d8ff'),
  smoke: ramp('#0c0b10', '#17151d', '#25222c', '#36323c', '#4a454e', '#645e66', '#857d80'),
  wood: ramp('#0a0607', '#170d0c', '#291813', '#40271b', '#5c3a25', '#7e5332'),
  flesh: C.blush,
}

/* ── Shapes ─────────────────────────────────────────────────── */
export const box = (x1, y1, x2, y2) => (x, y) => x >= x1 && x < x2 && y >= y1 && y < y2
export const ring = (cx, cy, rx, ry, t) => but(ell(cx, cy, rx, ry), ell(cx, cy, rx - t, ry - t))
/** A pointed arch: the springing line at ys, half as wide as w, down to bottom. */
export const arch = (cx, ys, w, bottom) => (x, y) => y < bottom && (y >= ys ? Math.abs(x - cx) <= w
  : Math.hypot(x - (cx - w), y - ys) <= 2 * w && Math.hypot(x - (cx + w), y - ys) <= 2 * w)
export const star = (x, y, r, k = 0.3) => any(poly([[x, y - r], [x + r * k, y], [x, y + r], [x - r * k, y]]), poly([[x - r, y], [x, y - r * k], [x + r, y], [x, y + r * k]]))
export const cross = (x, y, w, h, k = 1.5) => any(box(x - k, y, x + k, y + h), box(x - w, y + h * 0.26, x + w, y + h * 0.26 + k * 2))
const rnd = (i, seed) => noise(i * 7.31 + 0.5, seed * 3.17 + 0.5, seed)

/* ── Composition ────────────────────────────────────────────── */
/**
 * place: paints the whole back; back: what stands in it. aura and fx have no ink line (light,
 * smoke, sparks), mid and front have one; critter is the witness, over everything.
 * light: [x, y, radius, how much brighter, color, strength of the color] falling on the back.
 * rim: [x, y, color] — the edge of the front shapes turned to the light catches it.
 */
export function spell({ place, back, aura, mid, fx, front, critter, light = [], rim = null, dim = 1 }) {
  const bg = new Picture(W, H)
  place(bg)
  back?.(bg)
  bg.darken(all, (x, y) => Math.max(0.38, 1.08 - (Math.hypot((x - 32) * 1.1, (y - 34) * 0.75) / 60) * dim))
  for (const [x, y, r, k, color, power = 0.35] of light) {
    bg.lighten(ell(x, y, r, r), (a, b) => k * Math.max(0, 1 - Math.hypot(a - x, b - y) / r) ** 1.4)
    if (color) bg.glow(x, y, r, color, power)
  }
  const [a, m, e, f, c] = [aura, mid, fx, front, critter].map((draw) => {
    if (!draw) return null
    const p = new Picture(W, H)
    draw(p)
    return p
  })
  for (const p of [a, m, e]) if (p) bg.glows.push(...p.glows)
  if (f) {
    f.darken(box(0, 66, W, H), (x, y) => 1 - (y - 66) / 60)
    if (rim) rimToward(f, ...rim)
  }
  // The witness catches the same light, so that it stands out from the dark
  if (c && rim) rimToward(c, rim[0], rim[1], rim[2], 1, 0.8)
  const out = bg.render({ outline: false, dither: 0.55 })
  for (const [p, outline] of [[a, false], [m, true], [e, false], [f, true], [c, true]]) {
    if (!p) continue
    const top = p.render({ dither: 0.42, outline })
    for (let i = 0; i < out.length; i += 4) if (top[i + 3]) top.copy(out, i, i, i + 4)
  }
  return out
}

/** The edge of a layer turned to a light at (lx, ly) catches its colour, just inside the ink line. */
export function rimToward(p, lx, ly, color, width = 2, power = 0.9) {
  const c = hex(color), { s, pw, ph } = p
  const solid = (x, y) => x < 0 || y < 0 || x >= pw || y >= ph || p.ramps[y * pw + x] || p.fixed[y * pw + x]
  const marks = []
  for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) {
    const i = y * pw + x
    if (!p.ramps[i] || p.fixed[i]) continue
    let dx = lx * s - x, dy = ly * s - y
    const d = Math.hypot(dx, dy) || 1
    dx /= d
    dy /= d
    for (let k = 2; k <= width + 1; k++) if (!solid(Math.round(x + dx * k), Math.round(y + dy * k))) {
      if (noise(x / 1.7, y / 1.7, 41) < power - d / (s * 260)) marks.push(i)
      break
    }
  }
  for (const i of marks) p.fixed[i] = c
  return p
}

/* ── Places ─────────────────────────────────────────────────── */
/** A shaft of light: what stands in it is brighter, more in the middle than at the sides. */
export function beam(p, [x1, y1, w1], [x2, y2, w2], amount) {
  const half = (y) => w1 + ((w2 - w1) * (y - y1)) / (y2 - y1)
  const mid = (y) => x1 + ((x2 - x1) * (y - y1)) / (y2 - y1)
  return p.lighten((x, y) => y >= y1 && y < y2 && Math.abs(x - mid(y)) < half(y), (x, y) => amount * (1 - 0.7 * (Math.abs(x - mid(y)) / half(y)) ** 2))
}
/** A flat fill that gets lighter or darker from top to bottom, broken by slow clouds. */
export const air = (colors, top = 0.25, low = 0.55, { wave = 0.3, sx = 11, sy = 5, seed = 5 } = {}) => (p) =>
  p.add({ shape: all, colors, flat: 0.5, shadow: 0, shade: (x, y) => 2 * (top + (low - top) * (y / H) + (noise(x / sx, y / sy, seed) - 0.5) * wave) })
/** A wall of stones. */
export function bricks(p, shape, colors, { bw = 12, bh = 7, light = -0.08, seed = 3, depth = 1 } = {}) {
  const at = (x, y) => {
    const row = Math.floor(y / bh), bx = x + (row % 2) * bw / 2
    return { gap: bx % bw < 0.9 || y % bh < 0.9, stone: rnd(Math.floor(bx / bw) + row * 17, seed) }
  }
  return p.add({
    shape, colors, round: 2, light, shadow: 0, depth,
    relief: (x, y) => { const s = at(x, y); return (s.gap ? -1.4 : (s.stone - 0.5) * 0.8) + noise(x / 2.2, y / 2.2, seed) * 0.9 },
    shade: (x, y) => { const s = at(x, y); return s.gap ? 0.45 : 0.82 + s.stone * 0.36 },
  })
}
/** A column: shaft, base and capital; broken: where the shaft ends in a jagged break. */
export function column(p, x, top, bottom, w, colors, { broken = false, light = -0.06 } = {}) {
  const flutes = (a) => Math.sin((a - x) / w * 7.5) * 0.8
  if (broken) p.add({ shape: poly([[x - w, top + 3], [x - w * 0.4, top - 1], [x, top + 4], [x + w * 0.5, top + 1], [x + w, top + 6], [x + w, bottom], [x - w, bottom]]), colors, round: w, light, relief: flutes })
  else {
    p.add({ shape: box(x - w, top, x + w, bottom), colors, round: w, light, relief: flutes })
    p.add({ shape: poly([[x - w * 1.5, top - 3], [x + w * 1.5, top - 3], [x + w * 1.1, top + 1], [x - w * 1.1, top + 1]]), colors, round: 1.5, light: light + 0.08 })
  }
  return p.add({ shape: box(x - w * 1.35, bottom - 3, x + w * 1.35, bottom + 2), colors, round: 1.5, light })
}
export function moon(p, x, y, r, colors = ramp('#8d8f9a', '#c9c8bd', '#f3eed6')) {
  p.add({ shape: ell(x, y, r, r), colors, round: r, shadow: 0, light: 0.1 })
  for (const [a, b, c] of [[-0.35, -0.2, 0.22], [0.25, 0.3, 0.16], [0.3, -0.35, 0.1]]) p.darken(ell(x + a * r, y + b * r, c * r, c * r), 0.72)
  return p.glow(x, y, r * 2.6, '#8a9ac0', 0.35)
}
export function stars(p, n, seed, bottom = 40) {
  for (let i = 0; i < n; i++) p.speck(rnd(i, seed) * 64, rnd(i, seed + 1) * bottom, i % 4 ? '#6f7894' : '#e8e2cc')
  return p
}
/** A line of hills or mountains filled down to the bottom. */
export const hills = (p, y, amp, colors, { seed = 2, light = -0.2, sx = 9, peaks = false } = {}) => p.add({
  shape: (x, b) => b > y - (peaks ? Math.abs(noise(x / sx, 1, seed) - 0.5) * 2 : noise(x / sx, 1, seed)) * amp,
  colors, flat: null, round: 4, light, shadow: 0, relief: (x, b) => noise(x / 4, b / 3, seed + 1) * 2.4,
})
/** Roofs and towers against the sky, with windows lit (lights) or dark. */
export function town(p, y, colors, { seed = 4, lights = '#d8902a', low = 0 } = {}) {
  for (let i = 0; i < 8; i++) {
    const x = i * 9 - 2 + rnd(i, seed) * 4, h = 6 + rnd(i, seed + 2) * 12 - low, w = 3.4 + rnd(i, seed + 3) * 2.4
    p.add({ shape: poly([[x - w, y], [x - w, y - h], [x, y - h - w * (i % 3 === 1 ? 2.4 : 1.1)], [x + w, y - h], [x + w, y], [x + w, H], [x - w, H]]), colors, flat: 0.2 + (i % 2) * 0.08, shadow: 0 })
    if (lights) for (let k = 0; k < 2; k++) if (rnd(i + k * 11, seed + 5) > 0.45) p.paint(box(x - 1.2 + k * 1.8, y - h + 2 + k * 3, x + k * 1.8, y - h + 4 + k * 3), lights)
  }
  return p
}
/** A window of coloured glass in a pointed arch, with its lead lines and the light it lets in. */
export function glass(p, cx, ys, w, bottom, colors = ['#7a1c22', '#1f4a78', '#8a6a1c', '#2a5a34'], frame = R.stone) {
  p.add({ shape: arch(cx, ys, w + 2.2, bottom + 2), colors: frame, round: 2, light: 0.04, shadow: 0.4 })
  p.paint(arch(cx, ys, w, bottom), '#0b0810')
  const panes = colors.map(hex)
  p.each(arch(cx, ys, w - 0.6, bottom - 0.6), (x, y, i) => {
    const gx = Math.floor((x - cx + 40) / 4), gy = Math.floor((y + (gx % 2) * 2) / 5)
    if ((x - cx + 40) % 4 < 0.6 || (y + (gx % 2) * 2) % 5 < 0.6) return
    const c = panes[(gx * 3 + gy * 5) % panes.length], k = 0.75 + noise(x / 3, y / 3, 9) * 0.55
    p.fixed[i] = c.map(v => Math.min(255, v * k))
    p.ramps[i] = frame
  })
  return p
}
export function tombstone(p, x, y, w, h, colors = R.stone, { lean = 0, kind = 'round', light = -0.08 } = {}) {
  const X = (dx, dy) => [x + dx + dy * lean, y - dy]
  if (kind === 'cross') return p.add({ shape: any(poly([X(-1.3, 0), X(1.3, 0), X(1.3, h), X(-1.3, h)]), poly([X(-w, h * 0.62), X(w, h * 0.62), X(w, h * 0.62 + 2.6), X(-w, h * 0.62 + 2.6)])), colors, round: 1.6, light })
  p.add({ shape: blob([X(-w, -1), X(-w, h * 0.7), X(-w * 0.72, h), X(0, h * 1.12), X(w * 0.72, h), X(w, h * 0.7), X(w, -1)]), colors, round: 3, light, relief: (a, b) => noise(a / 2, b / 2, 6) * 1.2 })
  return p.hair([X(-w * 0.45, h * 0.66), X(w * 0.45, h * 0.66)], '#0d0a10').hair([X(-w * 0.3, h * 0.45), X(w * 0.35, h * 0.45)], '#0d0a10')
}
/** A dead tree: a trunk and crooked branches. */
export function deadTree(p, x, y, h, colors = R.night, { seed = 8, light = -0.2, spread = 1 } = {}) {
  const limb = (a, b, angle, len, r, depth) => {
    const mx = a + Math.cos(angle) * len * 0.55 + (rnd(depth * 9 + len, seed) - 0.5) * 3, my = b + Math.sin(angle) * len * 0.55
    const ex = a + Math.cos(angle) * len, ey = b + Math.sin(angle) * len
    p.add({ shape: stroke([[a, b, r], [mx, my, r * 0.8], [ex, ey, r * 0.55]]), colors, round: r, light, shadow: 0 })
    if (depth) for (const s of [-1, 1]) limb(mx, my, angle + s * (0.5 + rnd(depth + s * 5 + a, seed) * 0.6) * spread, len * 0.6, r * 0.55, depth - 1)
    if (depth) limb(ex, ey, angle + (rnd(depth + b, seed) - 0.5) * 0.9, len * 0.55, r * 0.55, depth - 1)
  }
  limb(x, y, -Math.PI / 2 + (rnd(x, seed) - 0.5) * 0.3, h * 0.55, h * 0.07, 2)
  return p
}
/** A chain of rings from (x1, y1) to (x2, y2). */
export function chain(p, x1, y1, x2, y2, colors = C.iron, { r = 2, light = 0.02 } = {}) {
  const d = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, Math.round(d / (r * 1.6)))
  for (let i = 0; i <= n; i++) {
    const x = x1 + ((x2 - x1) * i) / n, y = y1 + ((y2 - y1) * i) / n
    p.add({ shape: i % 2 ? ring(x, y, r * 0.75, r, 0.9) : ell(x, y, r * 0.36, r * 1.05), colors, round: 1, light, shadow: 0.3 })
  }
  return p
}
export function banner(p, x, top, w, h, colors, { emblem = null, tail = true, pole = C.leather, bottom = H } = {}) {
  p.add({ shape: stroke([[x, top - 3, 0.9], [x, bottom, 0.9]]), colors: pole, round: 1.5, light: 0.06 })
  p.add({ shape: poly([[x + 0.8, top], [x + w, top + 1.5], ...(tail ? [[x + w - 3, top + h * 0.5], [x + w, top + h - 1]] : [[x + w, top + h]]), [x + 0.8, top + h]]), colors, round: 2.5, relief: (a) => Math.sin((a - x) / 2.6) * 1.3, drop: [1, 3] })
  if (emblem) emblem(p, x + w * 0.45, top + h * 0.5)
  return p.add({ shape: ell(x, top - 4, 1.5, 1.8), colors: C.brass, round: 1.5, light: 0.2 })
}

/* ── Fire, light and smoke (on the layers without ink) ──────── */
const FLAMES = { fire: ['#7c1f12', '#d8581c', '#f8a634', '#fff0a8'], holy: ['#a8721c', '#e8b840', '#fbe284', '#fffbe8'], necro: ['#1c4a26', '#3f9a3a', '#98d860', '#eeffc8'], cold: ['#1f4a63', '#3f8fb0', '#8ed0e0', '#eefcff'], void: ['#48196a', '#8a3cc0', '#c886e4', '#f4e0ff'] }
/** A tongue of fire of height h that leans with sway. */
export function fire(p, x, y, h, kind = 'fire', { w = h * 0.36, sway = 0, glow = true } = {}) {
  const [edge, body, core, heart] = FLAMES[kind]
  const tongue = (k, dy) => blob([[x + sway * k, y - h * k - dy], [x + w * k * 0.62 + sway * k * 0.4, y - h * k * 0.42 - dy], [x + w * k, y - h * k * 0.1 - dy], [x, y + 0.6 - dy], [x - w * k, y - h * k * 0.1 - dy], [x - w * k * 0.55 + sway * k * 0.3, y - h * k * 0.45 - dy]])
  p.paint(tongue(1, 0), edge).paint(tongue(0.76, 0.2), body).paint(tongue(0.52, 0.3), core).paint(tongue(0.28, 0.4), heart)
  return glow ? p.glow(x, y - h * 0.4, h * 1.7, body, 0.55) : p
}
/** A candle: wax that ran and a flame on it, if lit. */
export function candle(p, x, y, h, { lit = true, colors = C.bone, w = 1.8 } = {}) {
  p.add({ shape: any(box(x - w, y - h, x + w, y), ell(x - w * 0.7, y - h + 2, 0.8, 1.8), ell(x + w * 0.8, y - h + 3.2, 0.7, 2.4), ell(x, y - h, w, 0.9)), colors, round: 2, light: -0.02 })
  p.hair([[x, y - h - 0.4], [x, y - h - 1.8]], '#1a0f0c')
  if (lit) fire(p, x, y - h - 1.4, 5.5, 'fire', { w: 1.5, glow: false }).glow(x, y - h - 4, 12, '#ff8a2a', 0.5)
  return p
}
/** Smoke or mist: round puffs with a torn edge, along points [x, y, radius]. */
export function puffs(p, points, colors = R.smoke, { light = 0, seed = 11, flat = null } = {}) {
  points.forEach(([x, y, r], i) => p.add({
    shape: (a, b) => ((a - x) / r) ** 2 + ((b - y) / (r * 0.82)) ** 2 < 0.66 + noise(a / 2.1, b / 2.1, seed + i) * 0.7,
    colors, round: r, light, flat, shadow: 0, relief: (a, b) => noise(a / 2.6, b / 2.6, seed + 30) * 2.2,
  }))
  return p
}
/** Sparks thrown from (x, y): thin streaks that point away from it, brighter at the tip. */
export function sparks(p, x, y, n, r1, r2, { from = -Math.PI, to = Math.PI, colors = ['#e0802a', '#ffd45a', '#fff6c8'], seed = 6, len = 3 } = {}) {
  for (let i = 0; i < n; i++) {
    const a = from + (to - from) * ((i + rnd(i, seed) * 0.8) / n), r = r1 + (r2 - r1) * rnd(i, seed + 2), l = 1 + len * rnd(i, seed + 4)
    const ex = x + Math.cos(a) * r, ey = y + Math.sin(a) * r
    p.hair([[ex - Math.cos(a) * l, ey - Math.sin(a) * l], [ex, ey]], colors[i % (colors.length - 1)])
    p.speck(ex, ey, colors[colors.length - 1])
  }
  return p
}
/** Motes that drift: little crosses of light (healing) or dots (ash, snow). */
export function motes(p, n, x1, y1, x2, y2, color, { seed = 13, plus = false, tail = null } = {}) {
  for (let i = 0; i < n; i++) {
    const x = x1 + (x2 - x1) * rnd(i, seed), y = y1 + (y2 - y1) * rnd(i, seed + 1)
    if (tail) p.hair([[x, y], [x + tail[0] * (0.5 + rnd(i, seed + 2)), y + tail[1] * (0.5 + rnd(i, seed + 2))]], color)
    else if (plus && i % 3 === 0) p.hair([[x - 1.4, y], [x + 1.4, y]], color).hair([[x, y - 1.4], [x, y + 1.4]], color)
    else p.speck(x, y, color)
  }
  return p
}
/** Rays from a point, thin or wide, alternating two colours. */
export function rays(p, x, y, n, r1, r2, colors, { turn = 0.07, width = 0 } = {}) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + turn, far = r2 * (i % 2 ? 0.74 : 1)
    if (width) p.paint(poly([[x + Math.cos(a - width) * r1, y + Math.sin(a - width) * r1], [x + Math.cos(a) * far, y + Math.sin(a) * far], [x + Math.cos(a + width) * r1, y + Math.sin(a + width) * r1]]), colors[i % colors.length])
    else p.hair([[x + Math.cos(a) * r1, y + Math.sin(a) * r1], [x + Math.cos(a) * far, y + Math.sin(a) * far]], colors[i % colors.length])
  }
  return p
}
/** A circle of runes lying on the ground: two rings, ticks between them and signs. */
export function runeRing(p, cx, cy, rx, ry, color, dim = color, { signs = 14 } = {}) {
  p.paint(ring(cx, cy, rx, ry, 1.2), color).paint(ring(cx, cy, rx - 4.4, ry - 1.9, 0.7), dim)
  for (let i = 0; i < signs; i++) {
    const a = (i / signs) * Math.PI * 2 + 0.11, x = cx + Math.cos(a) * (rx - 2.4), y = cy + Math.sin(a) * (ry - 1.1)
    p.hair([[x - 0.8, y - 0.6], [x + 0.6, y + 0.5]], color)
    if (i % 2) p.hair([[x + 0.8, y - 0.7], [x - 0.3, y + 0.3]], color)
    else p.speck(x, y - 1, color)
  }
  return p
}
/** A bolt of lightning through the points, with a white heart. */
export function bolt(p, points, { wide = 2.6, color = '#f8e890', heart = '#ffffff', edge = '#c8a040' } = {}) {
  const path = (k) => stroke(points.map(([x, y], i) => [x, y, Math.max(0.35, wide * k * (1 - (i / points.length) * 0.55))]))
  return p.paint(path(1), edge).paint(path(0.66), color).paint(path(0.3), heart)
}

export { any, blob, both, but, ell, hex, noise, poly, ramp, stroke, C, Picture }
