/*
 * The lower bodies: legs in plate, in leather or in rags, robes with feet under them, bones, hooves,
 * claws, the tail of a dragon or of something that was never buried. lower.mjs says who stands on what
 * and puts them under the drawings.
 *
 * Everything is in the units of a card, from the cut down: x to each side of the middle, y from 0 (the
 * cut) to FLOOR. The pen's `k` makes it bigger for the heroes, who are drawn larger.
 */
import { C, blob, ell, noise, poly, strands, stroke } from './card-kit.mjs'

export const FLOOR = 56

/* Which piece is being drawn, for the 3D figures (engine.mjs, trace): only recorded, never drawn */
export const tagged = (p, part, draw) => {
  const outer = p.part
  p.part = part
  draw()
  p.part = outer
}

/** A pen that draws in the units above. */
export function pen(p, cx, y0, k) {
  const at = (pts) => pts.map(([x, y, r]) => (r === undefined ? [cx + x * k, y0 + y * k] : [cx + x * k, y0 + y * k, r * k]))
  const put = (shape, colors, o = {}) => p.add({ shape, colors, drop: [1, 3], ...o, round: (o.round || 5) * k })
  return {
    p, k, cx, y0,
    X: (x) => (x - cx) / k, Y: (y) => (y - y0) / k,
    limb: (pts, colors, o) => put(stroke(at(pts)), colors, o),
    mass: (pts, colors, o) => put(blob(at(pts)), colors, o),
    flat: (pts, colors, o) => put(poly(at(pts)), colors, o),
    ball: (x, y, rx, ry, colors, o) => put(ell(cx + x * k, y0 + y * k, rx * k, ry * k), colors, o),
    shape: (fn, colors, o) => put((x, y) => fn((x - cx) / k, (y - y0) / k), colors, o),
    hair: (pts, color) => p.hair(at(pts), color),
    dark: (fn, by) => p.darken((x, y) => fn((x - cx) / k, (y - y0) / k), by),
    stain: (fn, colors, by) => p.stain((x, y) => fn((x - cx) / k, (y - y0) / k), colors, by),
    glow: (x, y, r, color, power) => p.glow(cx + x * k, y0 + y * k, r * k, color, power),
  }
}
/** The same pen, with its middle moved. */
const shift = (d, x) => pen(d.p, d.cx + x * d.k, d.y0, d.k)
const pair = (fn) => { fn(1); fn(-1) } // the far leg first

/** Cloth that falls from the waist to y `to`, torn at the hem. spread: how much wider it ends. */
function drape(d, hw, to, colors, options = {}) {
  tagged(d.p, `drape${options.light < -0.2 ? '.back' : ''}`, () => cloth(d, hw, to, colors, options))
}
function cloth(d, hw, to, colors, { spread = 1, torn = 4, light = 0, folds = 3, seed = 3, from = -16, gap = 0, trim } = {}) {
  const edge = (x) => to - noise((x + 40) / 3.2, seed, 5) * torn - (gap && Math.abs(x) < gap ? (gap - Math.abs(x)) * 2.2 : 0)
  const half = (y) => hw * (1 + ((spread - 1) * Math.max(0, y)) / to)
  const fold = (x, y) => noise((x * (1 - (0.12 * Math.max(0, y)) / to) + 40) / 2.6, y / 34, seed) * folds * 1.6
  d.shape((x, y) => y > from && y < edge(x) && Math.abs(x) < half(y), colors, { round: 6, light, relief: (a, b) => fold(d.X(a), d.Y(b)) * d.k, shadow: 0.65 })
  if (trim) d.stain((x, y) => y < edge(x) - 1 && y > edge(x) - 4 && Math.abs(x) < half(y), trim, 0.06)
  // Mud, up to the knees
  d.dark((x, y) => y > to - 14 && y < to && Math.abs(x) < half(y), (a, b) => 1 - Math.max(0, d.Y(b) - to + 14) * 0.026)
}

/** A foot seen from the front, the toes turned outwards. at: how far from the middle. */
const foot = (s, at, y, w = 5, long = 8, x = s * at) => [[x - s * w * 0.7, y], [x + s * w * 0.8, y], [x + s * (w + 2.4), y + long * 0.62], [x + s * (w + 1.6), y + long], [x - s * w * 0.6, y + long], [x - s * w * 0.9, y + long * 0.6]]

const LEG = {
  /** Cuisse, knee, greave and sabaton. */
  plate(d, s, { leg, trim, cloth }) {
    d.limb([[s * 8, -4, 8], [s * 10, 24, 5.6]], cloth, { light: -0.16, relief: (x, y) => noise(x / 2, y / 8, 4) * 2 })
    d.mass([[s * 4, 4], [s * 14.5, 3], [s * 15.6, 14], [s * 13.6, 24], [s * 6.4, 24], [s * 3.8, 14]], leg, { bumps: [[d.cx + s * 9.5 * d.k, d.y0 + 14 * d.k, 1.4 * d.k, 12 * d.k, 1.8]] })
    d.mass([[s * 7, 29], [s * 14, 29], [s * 15.4, 36], [s * 13.6, 48], [s * 8.2, 48], [s * 6, 36]], leg, { bumps: [[d.cx + s * 11 * d.k, d.y0 + 38 * d.k, 1.2 * d.k, 13 * d.k, 2]], light: 0.02 })
    d.flat([[s * 6.6, 46], [s * 15, 46], [s * 14.6, 49], [s * 7.4, 49]], trim, { round: 1.6 })
    d.mass(foot(s, 11, 48, 5.4), leg, { round: 3, relief: (x, y) => (Math.floor(d.Y(y) * 1.1) % 2 ? 0.35 : -0.25) * d.k, light: -0.03 })
    // The knee: a cop with a wing and a spike
    d.ball(s * 14.4, 26.5, 4, 3.6, trim, { round: 2 })
    d.ball(s * 10.2, 26.5, 5.6, 5.2, leg, { round: 5, light: 0.08, drop: [1, 4] })
    d.flat([[s * 8.6, 25], [s * 11.8, 25], [s * 10.4, 30.5]], trim, { round: 1.4, light: 0.12 })
    d.hair([[s * 6, 12], [s * 8, 17]], '#12141c')
  },
  /** Trousers, and boots with straps to the knee. */
  leather(d, s, { leg, boot, trim }) {
    d.limb([[s * 7.6, -4, 8], [s * 9.8, 18, 6.2], [s * 10.4, 32, 5]], leg, { relief: (x, y) => noise(x / 2.2 + y / 5, y / 3, 6) * 2.4 * d.k })
    d.mass([[s * 5.2, 27], [s * 15.8, 27], [s * 15.2, 38], [s * 13.8, 49], [s * 7.4, 49], [s * 5.8, 38]], boot, { relief: (x, y) => noise(x / 3, y / 2.2, 8) * 1.6 * d.k })
    d.mass(foot(s, 10.6, 47, 5.2, 8.4), boot, { round: 3.4, light: 0.04 })
    d.dark((x, y) => y > FLOOR - 1.4, 0.45)
    d.flat([[s * 4.6, 25], [s * 16.4, 25], [s * 15.8, 30], [s * 5.4, 30]], boot, { round: 2, light: 0.1 })
    for (const y of [35, 42]) {
      d.flat([[s * 5.6, y], [s * 15, y - 1], [s * 15, y + 1.2], [s * 5.8, y + 2.2]], boot, { round: 1, light: -0.1 })
      d.ball(s * 10.6, y + 0.6, 1.5, 1.4, trim, { round: 1, light: 0.1, shadow: 0.2 })
    }
  },
  /** Bare legs bound in rags, and bare feet. */
  wraps(d, s, { skin, rag }) {
    d.limb([[s * 7.6, -4, 8], [s * 10, 18, 6], [s * 10, 24, 4.8]], skin, { bumps: [[d.cx + s * 10 * d.k, d.y0 + 24 * d.k, 3 * d.k, 3 * d.k, 2]] })
    d.mass([[s * 6, 26], [s * 14, 26], [s * 15.2, 34], [s * 13, 48], [s * 8, 48], [s * 5.8, 34]], skin, { light: -0.04 })
    d.shape((x, y) => y > 29 && y < 46 && Math.abs(x * s - 10.5) < 5 - (y - 34) * 0.12 && (y + x * 0.35 + 50) % 5 < 3.7, rag, { round: 2, relief: (x, y) => noise(x / 2, y, 7) * d.k })
    d.mass(foot(s, 10.6, 47, 4.8, 8), skin, { round: 3 })
    for (let i = 0; i < 4; i++) {
      d.ball(s * (7.4 + i * 2.7), 54 - i * 0.2, 1.6, 1.5, skin, { round: 1.4, light: 0.04, shadow: 0.4 })
      d.hair([[s * (7.2 + i * 2.7), 54.6], [s * (7.9 + i * 2.7), 54.6]], '#8a7a60')
    }
  },
  bone(d, s, { bone }) {
    d.limb([[s * 8, 4, 2.4], [s * 9.4, 15, 1.9], [s * 10, 25, 2.6]], bone, { round: 2 })
    d.ball(s * 6.4, 3.4, 3, 2.8, bone, { round: 2.4 })
    d.limb([[s * 13, 29, 1.2], [s * 12.6, 47, 1]], bone, { round: 1.4, light: -0.1 })
    d.limb([[s * 9.8, 28, 2.6], [s * 10, 38, 1.6], [s * 10.2, 48, 2]], bone, { round: 2 })
    d.ball(s * 10, 26.6, 3.4, 3, bone, { round: 2.6, light: 0.08 })
    d.ball(s * 10.4, 49.5, 3.2, 2.2, bone, { round: 2 })
    for (let i = 0; i < 4; i++) d.limb([[s * (9 + i * 1.1), 50.5, 1], [s * (7.6 + i * 3), 55, 0.9]], bone, { round: 1, light: 0.02 - i * 0.02, shadow: 0.4 })
    d.hair([[s * 8.6, 10], [s * 9.4, 13], [s * 8.8, 16]], '#2a1c1a')
  },
  /** The hind leg of a beast: the heel high, claws on the ground. */
  beast(d, s, { hide, claw = C.bone, hoof, fur = true }) {
    const coat = fur ? strands(2.4, 2 * d.k, 5, 4) : (x, y) => noise(x / 3, y / 3, 7) * 2.2
    d.limb([[s * 15.4, 25, 5], [s * 17, 34, 3.8], [s * 14, 43, 3.2], [s * 13, 51, 3.4]], hide, { round: 3.6, relief: coat, light: -0.02 })
    d.mass([[s * 3, -4], [s * 15, -4], [s * 20, 8], [s * 19.4, 20], [s * 15, 29], [s * 9.4, 25], [s * 4, 12]], hide, { round: 8, relief: coat })
    if (fur) d.flat([[s * 18.8, 30], [s * 24, 38], [s * 17.4, 38.6]], hide, { round: 2, relief: coat })
    if (hoof) {
      d.flat([[s * 8.4, 48], [s * 17, 48], [s * 19.4, FLOOR], [s * 7, FLOOR]], hoof, { round: 3, light: 0.08 })
      d.hair([[s * 13, 50], [s * 13.2, FLOOR]], '#08060a')
      return
    }
    d.mass([[s * 8, 48], [s * 16.6, 48], [s * 20, 52.4], [s * 18.6, 55.6], [s * 7.4, 55.6], [s * 5.8, 52.4]], hide, { round: 3, relief: coat, light: 0.04 })
    for (let i = 0; i < 3; i++) d.flat([[s * (6.6 + i * 4.6), 52.6], [s * (9.6 + i * 4.6), 52.6], [s * (8.4 + i * 4.8), 57.4]], claw, { round: 1.2, light: 0.12, shadow: 0.5 })
  },
  bird(d, s, { hide, shank = C.gold, claw = C.bone }) {
    d.mass([[s * 2, -6], [s * 16, -4], [s * 17, 10], [s * 13, 24], [s * 8.6, 27], [s * 4, 14]], hide, { round: 6, relief: strands(2.2, 1.6, 4, 6) })
    d.limb([[s * 10, 22, 2.6], [s * 12, 34, 2], [s * 10.4, 50, 2.2]], shank, { round: 2, relief: (x, y) => (Math.floor(d.Y(y)) % 3 ? 0 : -1) * d.k })
    for (const [a, b] of [[s * 2.6, 55], [s * 10, 56.4], [s * 18, 55]]) {
      d.limb([[s * 10.4, 50, 2], [a, b - 1, 1.5]], shank, { round: 1.6, light: 0.04, shadow: 0.4 })
      d.limb([[a, b - 1.4, 1.5], [a + Math.sign(a - s * 10.4) * 2.4, b, 0.4]], claw, { round: 1, light: 0.12, shadow: 0.4 })
    }
  },
  /** Blocks one on another. */
  stone(d, s, { hide, glow }) {
    const rough = (x, y) => noise(x / 3.4, y / 3.4, 4) * 3.2
    d.flat([[s * 2, -6], [s * 23, -6], [s * 22, 14], [s * 18, 25], [s * 5, 24], [s * 2.4, 12]], hide, { round: 6, relief: rough })
    d.flat([[s * 4, 24], [s * 20, 22], [s * 23, 34], [s * 22, 47], [s * 5, 47], [s * 2.8, 34]], hide, { round: 6, relief: rough, light: 0.04, drop: [1, 4] })
    d.flat([[s * 1.6, 44], [s * 22, 43], [s * 27, 51], [s * 26, FLOOR], [s * 1.4, FLOOR]], hide, { round: 4, relief: rough, light: 0.06, drop: [1, 4] })
    for (const pts of [[[s * 10, 0], [s * 13, 8], [s * 9, 13], [s * 12, 21]], [[s * 16, 26], [s * 12, 33], [s * 15, 40]]]) {
      d.hair(pts, '#0e0e12')
      d.hair(pts.map(([x, y]) => [x + 0.5, y]), glow || '#0e0e12')
      if (glow) d.glow(pts[1][0], pts[1][1], 9, glow, 0.5)
    }
  },
}

/** Splits a curve into shorter pieces, so that it bends and does not break. */
const curve = (pts, n = 5) => {
  const out = []
  for (let i = 0; i < pts.length - 1; i++) for (let s = 0; s < n; s++) {
    const [a, b, c, e] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]], t = s / n
    out.push([0, 1, 2].map(q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - e[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + e[q]) * t ** 3)))
  }
  return [...out, pts[pts.length - 1]]
}

/** A tail, from where it starts to its tip. points: [x, y, r]. */
function tail(d, pts, colors, options = {}) {
  // Its line, whole, for the 3D figure's tail
  ;(d.p.tails ||= []).push(pts.map(([x, y, r]) => [d.cx + x * d.k, d.y0 + y * d.k, r * d.k]))
  tagged(d.p, 'tail', () => tailOf(d, pts, colors, options))
}
function tailOf(d, pts, colors, { spikes, tip, fur, light = 0 } = {}) {
  const relief = fur ? strands(2.4, 1.8 * d.k, 4, 5) : scales(d.k)
  // From the tip up, so that each turn lies on the one behind it
  for (let i = pts.length - 2; i >= 0; i--) {
    const [a, b] = [pts[i], pts[i + 1]]
    if (spikes && i % 2 === 0) {
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, r = (a[2] + b[2]) / 2, len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      const tx = (b[0] - a[0]) / len, ty = (b[1] - a[1]) / len
      const [nx, ny] = tx > 0 ? [ty, -tx] : [-ty, tx]
      d.flat([[mx + nx * r * 0.6 + tx * 2, my + ny * r * 0.6 + ty * 2], [mx + nx * r * 0.6 - tx * 2, my + ny * r * 0.6 - ty * 2], [mx + nx * (r + 4.5), my + ny * (r + 4.5)]], spikes, { round: 1.4, light: 0.1 })
    }
    d.limb([a, b], colors, { round: Math.max(2, a[2] * 0.9), relief, light: light + 0.02 - i * 0.004, shadow: i % 3 ? 0 : 0.25 })
  }
  if (tip) {
    const [[ax, ay], [bx, by]] = pts.slice(-2), len = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / len, uy = (by - ay) / len
    d.flat([[bx - uy * 4, by + ux * 4], [bx + ux * 8, by + uy * 8], [bx + uy * 4, by - ux * 4], [bx + ux * 1.6, by + uy * 1.6]], tip, { round: 1.8, light: 0.1 })
  }
}
export const scales = (k = 1) => (x, y) => ((Math.floor(x / (2.3 * k)) + Math.floor(y / (2.3 * k))) % 2 ? 0.8 : -0.5) * k

/* w: half the width of the figure where it is cut; c: the colours; o: the rest of the choice. */
// Each leg on its own side (s: -1 left of the screen, 1 right), for the 3D figures
for (const [name, draw] of Object.entries(LEG)) LEG[name] = (d, s, c) => tagged(d.p, s > 0 ? 'legR' : 'legL', () => draw(d, s, c))

export const KIND = {
  plate(d, w, c, o) {
    if (!o.hero) drape(d, w * 0.96, 48, c.cape, { spread: 0.84, light: -0.3, torn: 7, seed: 8 })
    pair(s => LEG.plate(d, s, c))
    // The surcoat between the legs, and the plates of the hip over it
    d.shape((x, y) => y > -8 && y < 27 - noise((x + 40) / 2.4, 2, 5) * 5 && Math.abs(x) < 6.4 + y * 0.06, c.cloth, { round: 4, relief: (x) => Math.sin(d.X(x) * 1.5) * 1.1 * d.k, light: -0.04 })
    d.stain((x, y) => Math.abs(Math.abs(x) - 5.4) < 0.8 && y > 0 && y < 22, c.trim)
    for (const [y, r] of [[8, 16.5], [3.5, 15.5], [-1, 14.5]]) pair(s => {
      d.mass([[s * 3, y - 6], [s * r, y - 5], [s * (r + 1.6), y + 3], [s * 10, y + 6.4], [s * 3.6, y + 3]], c.leg, { round: 3.4, light: -0.02, drop: [1, 3] })
    })
    d.flat([[-15, -5], [15, -5], [15, -1], [-15, -1]], c.belt, { round: 1.6 })
    d.ball(0, -3, 3.4, 3, c.trim, { round: 2, light: 0.1 })
  },
  leather(d, w, c, o) {
    if (o.coat && !o.hero) drape(d, w * 0.95, 46, c.cape, { spread: 0.9, light: -0.26, torn: 6, seed: 6 })
    pair(s => LEG.leather(d, s, c))
    drape(d, Math.min(w, 25) * 0.94, o.long || 19, c.cloth, { spread: 0.86, torn: 6, gap: 4, seed: 4, folds: 3.4 })
    d.flat([[-w * 0.86, -4], [w * 0.86, -4], [w * 0.86, 0.6], [-w * 0.86, 0.6]], c.belt, { round: 1.8, light: 0.04 })
    d.flat([[-3.4, -5], [3.4, -5], [3.4, 1.6], [-3.4, 1.6]], c.trim, { round: 1.6, light: 0.06 })
    d.mass([[w * 0.42, 0], [w * 0.78, 0], [w * 0.8, 9], [w * 0.4, 9]], c.belt, { round: 3, light: 0.06 })
  },
  wraps(d, w, c) {
    pair(s => LEG.wraps(d, s, c))
    drape(d, Math.min(w, 26) * 0.9, 20, c.cloth, { spread: 0.88, torn: 10, gap: 3, seed: 9 })
    d.limb([[-w * 0.8, -2, 1.6], [0, 0, 1.8], [w * 0.8, -2, 1.6]], c.belt, { round: 1.6, relief: (x) => (Math.floor(d.X(x)) % 3 ? 0 : -1) * d.k })
  },
  robe(d, w, c, o) {
    // What it parts over, and the feet under it
    drape(d, w * 0.8, 50, c.cape, { light: -0.34, torn: 2, seed: 2 })
    pair(s => d.mass(foot(s, 7, 46, 4.8, 10), o.bare ? c.skin : c.boot, { round: 3.2 }))
    drape(d, w, 52, c.cloth, { spread: o.spread || 1.06, torn: 5, gap: 5, seed: 5, folds: 3.8, trim: c.trim })
    if (o.stole !== false) {
      pair(s => d.shape((x, y) => y > -8 && y < 36 - noise((x + 40) / 2, 7, 5) * 3 && Math.abs(x * s - 6 - Math.max(0, y) * 0.05) < 2.4, c.sash, { round: 2, light: 0.02 }))
      d.stain((x, y) => y > 29 && y < 31 && Math.abs(Math.abs(x) - 7.5) < 2.4, c.trim, 0.1)
    }
    d.limb([[-w * 0.9, -3, 1.9], [0, -0.6, 2], [w * 0.9, -3, 1.9]], c.belt, { round: 1.8, relief: (x) => (Math.floor(d.X(x) * 0.8) % 2 ? 0.6 : -0.6) * d.k })
  },
  bone(d, w, c) {
    d.limb([[0, -10, 2.6], [0, 2, 2.6]], c.bone, { round: 2, relief: (x, y) => (Math.floor(d.Y(y)) % 4 ? 0 : -1.6) * d.k })
    pair(s => LEG.bone(d, s, c))
    // The pelvis, and what is left of the cloth
    pair(s => d.mass([[s * 0.5, 0], [s * 8, -6], [s * 13, -4], [s * 11, 3], [s * 6, 7], [s * 1, 8]], c.bone, { round: 3, light: 0.02 }))
    pair(s => d.ball(s * 4.6, 3, 2, 2.4, C.black, { round: 2, shadow: 0 }))
    drape(d, 5.6, 27, c.rag, { torn: 12, seed: 3, from: 3 })
    d.limb([[-12, -1, 1.4], [0, 4, 1.6], [12, -1, 1.4]], c.belt, { round: 1.4 })
  },
  beast(d, w, c, o) {
    const x = o.wide ? 5 : 0, fur = o.fur !== false
    if (o.tail) tail(d, curve([[4, 6, 6], [20 + x, 22, 5], [30, 38, 4], [36, 30, 2.6], [34, 20, 1.2]]), c.hide, { spikes: o.spikes && C.bone, fur, tip: o.barb && c.trim, light: -0.1 })
    if (o.wide) d.mass([[-w * 0.94, -18], [w * 0.94, -18], [w * 0.8, 6], [0, 16], [-w * 0.8, 6]], c.hide, { round: 10, relief: (a, b) => noise(a / 3, b / 3, 7) * 2.6 })
    pair(s => LEG.beast(shift(d, s * x), s, { hide: c.hide, hoof: o.hoof && c.hoof, fur }))
    if (!o.wide && o.skirt !== false) {
      drape(d, Math.min(w, 25) * 0.9, 18, c.cloth, { spread: 0.8, torn: 10, gap: 4, seed: 7 })
      d.limb([[-w * 0.8, -2, 1.8], [0, 0, 2], [w * 0.8, -2, 1.8]], c.belt, { round: 1.6 })
    }
  },
  bird(d, w, c, o) {
    // The feathers of the tail, behind
    for (const [x, y] of [[-26, 40], [26, 40], [-15, 50], [15, 50], [0, 46]]) d.limb([[x * 0.2, -4, 5], [x * 0.7, y * 0.6, 4.4], [x, y, 1]], c.plume, { round: 3, light: -0.14, relief: strands(1.6, 1.6, 3, 5) })
    pair(s => LEG.bird(d, s, c))
    if (o.skirt) drape(d, w * 0.9, 20, c.cloth, { spread: 0.8, torn: 9, gap: 3, seed: 5 })
    else d.mass([[-w * 0.7, -12], [w * 0.7, -12], [w * 0.6, 4], [0, 14], [-w * 0.6, 4]], c.hide, { round: 7, relief: strands(2.4, 1.8, 4, 6) })
  },
  /** Two legs, a belly and a tail round them. */
  dragon(d, w, c) {
    tail(d, curve([[6, 4, 11], [24, 24, 8.6], [34, 44, 6.4], [20, 52, 5], [0, 52, 3.4], [-12, 50, 1.6]]), c.hide, { spikes: C.bone, tip: c.trim, light: -0.06 })
    pair(s => LEG.beast(shift(d, s * 2), s, { hide: c.hide, fur: false }))
    d.mass([[-w * 0.9, -14], [w * 0.9, -14], [w * 0.84, 6], [9, 22], [0, 25], [-9, 22], [-w * 0.84, 6]], c.hide, { round: 9, relief: scales(d.k) })
    d.mass([[-8, -14], [8, -14], [8.4, 6], [0, 21], [-8.4, 6]], c.belly, { round: 4, relief: (x, y) => (Math.floor(d.Y(y) + 20) % 5 === 0 ? -1.6 : 0) * d.k, shadow: 0.3 })
  },
  /** No legs at all: a body that goes on, coiled on the ground. */
  serpent(d, w, c) {
    const r = Math.min(15, w * 0.62)
    tail(d, curve([[0, -8, r], [5, 12, r * 0.98], [17, 27, r * 0.86], [10, 42, r * 0.76], [-12, 46, r * 0.66], [-30, 44, r * 0.46], [-34, 32, r * 0.28], [-28, 25, 1.4]], 6), c.hide, { spikes: C.bone, tip: c.trim })
    d.mass([[-w * 0.96, -14], [w * 0.96, -14], [w * 0.7, 3], [5, 15], [-w * 0.62, 4]], c.hide, { round: 9, relief: scales(d.k) })
    for (let i = 8; i >= 0; i--) d.mass([[-8 + i * 1.2, -11 + i * 4.4], [8 + i * 1.2, -11 + i * 4.4], [7 + i * 1.5, -6 + i * 4.4], [-7 + i * 1.5, -6 + i * 4.4]], c.belly, { round: 1.8, light: 0.02, shadow: 0.3 })
  },
  /** What was buried without its legs: cloth that thins into nothing. */
  ghost(d, w, c, o) {
    const strip = (x, tx, ty, r, light, colors = c.cloth) => d.limb(curve([[x, -10, r], [x * 0.8 + tx * 0.16, 12, r * 0.9], [x * 0.3 + tx * 0.7, 32, r * 0.56], [tx, ty, 0.6]]), colors, { round: 5, light, relief: (a, b) => noise(d.X(a) / 2 + 30, d.Y(b) / 12, 4) * 2.6 * d.k })
    for (const [x, tx, ty, r] of [[-0.62, -20, 40, 0.3], [0.62, 22, 44, 0.3]]) strip(x * w, tx, ty, r * w, -0.2, c.cape)
    for (const [x, tx, ty, r] of [[-0.46, -9, 49, 0.4], [0.5, 12, 53, 0.38], [0, 5, 57, 0.56]]) strip(x * w, tx, ty, r * w, 0)
    // It is worn through, more the lower it goes
    d.p.each((x, y) => d.Y(y) > 22 && noise(d.X(x) / 1.7 + 40, d.Y(y) / 4.2, 11) > 1.24 - (d.Y(y) - 22) * 0.017, (x, y, i) => { d.p.ramps[i] = null; d.p.fixed[i] = null; d.p.depth[i] = 0 })
    d.glow(4, 46, 18, o.glow || '#7ad8ff', 0.5)
    d.glow(-4, 30, 16, o.glow || '#7ad8ff', 0.3)
  },
  tentacles(d, w, c) {
    const arms = [[-10, -34, 44, -38, 33], [10, 33, 42, 38, 30], [-8, -21, 54, -30, 55], [9, 22, 54, 32, 52], [-3, -7, 55, -14, 49], [4, 8, 56, 15, 51]]
    for (const [x, ax, ay, tx, ty] of arms) {
      const pts = curve([[x, -22, 5], [x * 1.7 + ax * 0.1, 6, 4.8], [ax * 0.62, 28, 3.8], [ax, ay, 2.6], [tx, ty, 0.8]])
      d.limb(pts, c.hide, { round: 4, relief: (a, b) => noise(a / 2, b / 2, 5) * 1.8 })
      for (let i = 4; i < pts.length - 4; i += 2) d.ball(pts[i][0] - Math.sign(x) * pts[i][2] * 0.3, pts[i][1], pts[i][2] * 0.36, pts[i][2] * 0.32, C.pink, { round: 1, shadow: 0.3 })
    }
  },
  /** A stalk on roots. */
  roots(d, w, c) {
    for (const [x, tx, ty] of [[-10, -30, 54], [10, 31, 53], [-5, -17, 56], [6, 18, 56], [0, 2, 57]]) d.limb(curve([[x * 0.8, 20, 6], [x * 1.3, 36, 4.4], [tx * 0.8, ty - 7, 3], [tx, ty, 0.8]]), c.stalk, { round: 4, relief: strands(1.6, 1.4, 6, 4) })
    d.mass([[-13, -8], [13, -8], [12, 16], [15, 34], [0, 40], [-15, 34], [-12, 16]], c.stalk, { round: 8, relief: strands(2.6, 1.8, 9, 5) })
    drape(d, w * 0.94, 22, c.cloth, { spread: 0.9, torn: 12, gap: 3, seed: 6 })
    for (const [x, y, r] of [[-17, 42, 3.6], [16, 45, 3]]) {
      d.limb([[x, y + 8, 1.4], [x, y, 1.2]], c.stalk, { round: 1 })
      d.mass([[x - r, y + 1], [x, y - r], [x + r, y + 1]], C.crimson, { round: 2, light: 0.08 })
    }
  },
  stone(d, w, c, o) {
    pair(s => LEG.stone(d, s, { hide: c.hide, glow: o.glow }))
    d.flat([[-w * 0.9, -14], [w * 0.9, -14], [w * 0.74, 3], [10, 11], [-10, 11], [-w * 0.74, 3]], c.hide, { round: 7, relief: (x, y) => noise(x / 4, y / 4, 4) * 3, drop: [1, 4] })
  },
  /** The same build, hammered: rivets and joints. */
  engine(d, w, c, o) {
    pair(s => {
      d.limb([[s * 10, -6, 6], [s * 13, 22, 5]], C.iron, { round: 4 })
      d.mass([[s * 4, 0], [s * 21, -2], [s * 22, 12], [s * 18, 20], [s * 7, 20]], c.hide, { round: 6 })
      d.mass([[s * 6, 27], [s * 21, 26], [s * 23, 38], [s * 21, 48], [s * 5, 48], [s * 4, 38]], c.hide, { round: 6, light: 0.04, relief: (x, y) => (Math.floor(d.Y(y)) % 9 === 0 ? -2 : 0) * d.k })
      d.ball(s * 13, 23, 6.4, 5.4, C.iron, { round: 5, light: 0.12 })
      d.ball(s * 13, 23, 2.6, 2.4, c.hide, { round: 2, light: 0.1 })
      d.flat([[s * 2, 46], [s * 22, 46], [s * 26, FLOOR], [s * 1, FLOOR]], c.hide, { round: 3.4, light: 0.06 })
      for (const [x, y] of [[8, 4], [18, 3], [8, 31], [19, 31], [8, 44], [19, 44]]) d.ball(s * x, y, 1, 1, C.brass, { round: 1, light: 0.24, shadow: 0.4 })
    })
    d.mass([[-w * 0.92, -14], [w * 0.92, -14], [w * 0.74, 4], [0, 10], [-w * 0.74, 4]], c.hide, { round: 7 })
    if (o.glow) for (const x of [-4, 0, 4]) { d.hair([[x, -2], [x, 5]], o.glow); d.glow(x, 2, 8, o.glow, 0.4) }
  },
  /** The rest of the horse under its rider. */
  horse(d, w, c) {
    const coat = (x, y) => noise(x / 3, y / 5, 4) * 1.8
    tail(d, curve([[16, -4, 5], [27, 12, 5], [28, 34, 3.6], [25, 44, 1]]), C.black, { fur: true })
    pair(s => { // the hind legs, further away
      d.limb([[s * 15, -4, 8], [s * 18, 14, 5], [s * 20, 28, 2.8], [s * 17.6, 44, 2.8]], c.hide, { light: -0.22, relief: coat })
      d.flat([[s * 14, 43], [s * 21, 43], [s * 22.6, 51], [s * 13, 51]], C.black, { round: 2 })
    })
    pair(s => { // the rider's legs, on the stirrups
      d.limb([[s * 15, -14, 6.4], [s * 24, 0, 5.4]], c.leg, { light: 0.02 })
      d.mass([[s * 20, 0], [s * 28, 0], [s * 28, 14], [s * 26, 20], [s * 21, 20]], c.leg, { round: 4, light: 0.06 })
      d.mass([[s * 20, 18], [s * 27, 18], [s * 30, 25], [s * 20, 25]], c.leg, { round: 2.4, light: 0.04 })
      d.limb([[s * 19, 25.6, 1], [s * 31, 25.6, 1]], c.trim, { round: 1 })
    })
    d.mass([[-19, -18], [19, -18], [18, 6], [10, 17], [0, 19], [-10, 17], [-18, 6]], c.hide, { round: 9, relief: coat })
    pair(s => { // the forelegs
      d.limb([[s * 8, 6, 6.4], [s * 8.6, 24, 4], [s * 8.4, 44, 2.9]], c.hide, { relief: coat, light: 0.03 })
      d.ball(s * 8.6, 27, 4.2, 4, c.hide, { light: 0.1 })
      d.mass([[s * 4.6, 42], [s * 12.4, 42], [s * 13.6, 49], [s * 3.6, 49]], C.black, { round: 2, relief: strands(1.4, 1.4, 4, 3), light: 0.1 })
      d.flat([[s * 5, 48], [s * 12.4, 48], [s * 14, FLOOR], [s * 3.6, FLOOR]], C.iron, { round: 2.4, light: 0.06 })
    })
    // The peytral over its chest
    d.mass([[-17, -8], [17, -8], [15, 5], [0, 13], [-15, 5]], c.leg, { round: 5 })
    for (const x of [-9, 0, 9]) d.ball(x, 1 - Math.abs(x) * 0.12, 2, 2, c.trim, { round: 1.6, light: 0.1 })
  },
  /** A queen above, a spider below. */
  spider(d, w, c) {
    const hairy = strands(1.2, 1.4, 2, 4)
    pair(s => {
      for (const [kx, ky, fx, fy] of [[24, 2, 34, 40], [26, 12, 37, 52], [19, 18, 27, 55], [11, 24, 13, 56]]) {
        d.limb([[s * 8, 14, 3.4], [s * kx, ky, 2.6]], c.hide, { round: 3, light: -0.04, relief: hairy })
        d.limb([[s * kx, ky, 2.8], [s * fx, fy, 0.7]], c.hide, { round: 2.4, light: 0.04, relief: hairy })
      }
    })
    d.mass([[0, 0], [15, 6], [18, 22], [10, 38], [0, 42], [-10, 38], [-18, 22], [-15, 6]], c.hide, { round: 12, relief: strands(2, 2, 3, 4) })
    d.flat([[-5, 18], [5, 18], [0, 26]], C.crimson, { round: 2, light: 0.14, shadow: 0 })
    d.flat([[0, 24], [5, 32], [-5, 32]], C.crimson, { round: 2, light: 0.14, shadow: 0 })
    drape(d, Math.min(20, w * 0.7), 10, c.cloth, { torn: 9, seed: 5, spread: 0.9 })
  },
}

/** How each kind moves on the field (figures.js): legs that walk, cloth that swings, a tail that sways. */
export const GAIT = {
  plate: 'legs', leather: 'legs', wraps: 'legs', bone: 'legs', bird: 'legs', stone: 'legs', engine: 'legs', spider: 'legs', beast: 'tailed', dragon: 'tailed', horse: 'tailed',
  robe: 'robe', roots: 'robe', serpent: 'tail', ghost: 'float', tentacles: 'float', whole: 'whole',
}
