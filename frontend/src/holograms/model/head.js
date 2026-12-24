/*
 * Heads: the skull's shape (the face is painted on its front, face.js), the nose, ears, brows,
 * tusks, the hair and the beards, and the headgear that makes each silhouette.
 */
import { ball, box, loft, move, prism, ringFront, ringPoint, sheet, tube, turn, warp } from './loft.js'
import { BONE } from './rig.js'
import { MAT } from './palette.js'

/* The head's sections from chin to crown: [height -1..1, half width, depth forward, back, forward shift] */
const SHAPE = [
  [-1.0, 0.3, 0.52, 0.22, 0.1], [-0.88, 0.56, 0.8, 0.48, 0.07], [-0.64, 0.8, 0.92, 0.74, 0.03],
  [-0.34, 0.94, 0.96, 0.9, 0], [0, 1, 0.97, 1, 0], [0.36, 0.97, 0.95, 1.01, 0], [0.66, 0.84, 0.81, 0.92, -0.02],
  [0.86, 0.62, 0.6, 0.7, -0.04], [0.97, 0.34, 0.33, 0.4, -0.04], [1, 0, 0, 0, -0.04],
]
const FRONT = Math.PI / 2
const lerp = (a, b, k) => a + (b - a) * k
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

export function headRing(d, t) {
  const at = clamp(t, -1, 1)
  let i = 0
  while (i < SHAPE.length - 2 && SHAPE[i + 1][0] < at) i++
  const a = SHAPE[i], b = SHAPE[i + 1], k = clamp((at - a[0]) / (b[0] - a[0]), 0, 1)
  const v = (n) => lerp(a[n], b[n], k)
  return { y: d.head + at * d.hh, a: d.hw * v(1), b: d.hd * v(2), bk: d.hd * v(3), z: d.hd * v(4) + d.stoop, n: 2.25 }
}

/** A point of the head's surface (angle around, t up), standing off it by `off`. */
export function headPoint(d, angle, t, off = 0) {
  const r = headRing(d, t)
  const p = ringPoint(r, angle)
  if (t < -1) p[1] += (t + 1) * d.hh
  if (off) {
    const n = [p[0] / (d.hw * d.hw), (p[1] - d.head) / (d.hh * d.hh), (p[2] - r.z) / (d.hd * d.hd)]
    const l = Math.hypot(n[0], n[1], n[2]) || 1
    for (let i = 0; i < 3; i++) p[i] += (n[i] / l) * off
  }
  return p
}

/** How far forward the face is at height y, x from the middle. */
export const faceZ = (d, y, x = 0) => ringFront(headRing(d, (y - d.head) / d.hh), x)

const small = (m) => m.d.hw / 0.132

/** Neck, skull (with the painted face), nose, ears, brows and tusks. */
export function buildHead(m, spec) {
  const d = m.d, k = small(m), skin = spec.skin
  const thick = d.limb > 1.2 ? 0.064 : 0.048 * d.limb
  m.add(loft([
    { y: d.neck - 0.04, a: thick * 1.08, b: thick * 0.96, bk: thick * 1.04, z: d.stoop * 0.4 },
    { y: d.chin + 0.05, a: thick * 0.92, b: thick * 0.9, bk: thick, z: d.stoop },
  ], { seg: m.seg.limb, bottom: false, top: false }), { bone: BONE.torso, ramp: skin, mat: MAT.skin, shade: 0.68 })

  const skull = loft(SHAPE.map(([t]) => headRing(d, t)), { seg: m.seg.head, top: false })
  for (let i = 0; i < skull.p.length / 3; i++) {
    const [u, v] = m.faceUV(skull.p[i * 3], skull.p[i * 3 + 1])
    skull.uv[i * 2] = u
    skull.uv[i * 2 + 1] = v
  }
  m.add(skull, { bone: BONE.head, ramp: skin, mat: MAT.face, line: 1 })
  const face = spec.face || {}
  if (face.skull) return

  const n = spec.nose ?? 1
  if (n) {
    const at = (dy, out) => [0, d.eye + dy * k, faceZ(d, d.eye + dy * k) + out * k]
    m.add(tube([at(0.012, -0.006), at(-0.018, 0.008 * n), at(-0.036, 0.016 * n)], [0.008 * k, 0.014 * k * n, 0.018 * k * n], { seg: m.seg.small }),
      { bone: BONE.head, ramp: skin, mat: MAT.skin, line: 0.55 })
  }
  const side = headRing(d, (d.eye - 0.014 - d.head) / d.hh).a
  if (spec.ears === 'pointed' || spec.ears === 'goblin') {
    const long = (spec.ears === 'goblin' ? 0.14 : 0.075) * k
    m.add(tube([[side - 0.012, d.eye - 0.008, -0.006], [side + long * 0.55, d.eye + long * 0.22, -0.02], [side + long, d.eye + long * 0.55, -0.032]],
      [0.027 * k, 0.019 * k, 0.003], { seg: m.seg.small, flat: 0.42, thin: [0, 0, 1] }), { bone: BONE.head, ramp: skin, mat: MAT.skin, mirror: true })
  } else if (spec.ears !== 'none') {
    m.add(move(ball(0.017 * k, 0.033 * k, 0.022 * k, { seg: 6, rows: 4 }), side - 0.002, d.eye - 0.014, -0.006),
      { bone: BONE.head, ramp: skin, mat: MAT.skin, mirror: true, shade: 0.92 })
  }
  if (spec.brow !== false) {
    // A heavy brow, the mood in its slant
    const Y = { angry: [0.022, 0.036, 0.052], grim: [0.028, 0.04, 0.044], calm: [0.036, 0.046, 0.042], sad: [0.048, 0.044, 0.03] }[face.mood] || [0.028, 0.04, 0.044]
    const pts = [0.12, 0.42, 0.72].map((u, i) => {
      const x = u * d.hw, y = d.eye + Y[i] * k
      return [x, y, faceZ(d, y, x) + 0.004 * k]
    })
    m.add(tube(pts, [0.0085 * k, 0.011 * k, 0.0055 * k], { seg: m.seg.small, flat: 0.7 }),
      { bone: BONE.head, ramp: spec.browRamp || [].concat(spec.hair || [])[0]?.ramp || 'black', mat: MAT.hair, mirror: true, line: 0, shade: 0.9 })
  }
  if (face.tusks) {
    const y = d.chin + 0.042 * k
    m.add(tube([[0.038 * k, y, faceZ(d, y, 0.038 * k) - 0.004], [0.052 * k, y + 0.03 * k, faceZ(d, y, 0.05 * k) + 0.016], [0.056 * k, y + 0.062 * k, faceZ(d, y, 0.05 * k) + 0.012]],
      [0.015 * k, 0.01 * k, 0.002], { seg: m.seg.small }), { bone: BONE.head, ramp: 'bone', mat: MAT.bone, mirror: true, line: 0.6 })
  }
}

/* ── Hair ── */

// Height of the hairline around the head: high at the forehead, low at the nape
const hairline = (angle, front, side, back) => {
  const s = Math.sin(angle)
  return s >= 0 ? lerp(side, front, s * s) : lerp(side, back, -s)
}

/*
 * The skull's own rings, for what covers its crown: a shell with its rows on them stays outside it,
 * where rows spaced evenly cut across the dome and let the skin through. Rows under a hairline fold
 * onto it (and cost nothing: flat triangles are dropped).
 */
const RINGS = [-0.88, -0.34, 0.36, 0.66, 0.86, 0.97, 1] // the first stands for the hairline
const onRings = (lo, v, hi = 1) => {
  const j = Math.round(v * (RINGS.length - 1))
  return j ? clamp(RINGS[j], lo, hi) : lo
}

/** A cap over the skull from the hairline up (hair, caps, helmets, hoods' linings). */
export function capShell(d, { front = 0.6, side = 0.12, back = -0.58, off = 0.012, ridge = 0, seg = 16, upTo = 1 } = {}) {
  return sheet((u, v) => {
    const angle = -FRONT + (1 - u) * Math.PI * 2
    const t = onRings(hairline(angle, front, side, back), v, upTo)
    const o = off * (v < 0.01 ? 0.45 : 1) * (1 + ridge * Math.cos(16 * angle))
    return headPoint(d, angle, t, o)
  }, seg, RINGS.length - 1, true, 'rows')
}

/** A round band along that line: rims, headbands. */
function rimLoop(d, { front, side, back, off = 0.02 }, radius, seg = 20, flat = 1) {
  const pts = Array.from({ length: seg }, (_, i) => {
    const angle = -FRONT - (i / seg) * Math.PI * 2
    return headPoint(d, angle, hairline(angle, front, side, back), off)
  })
  return tube(pts, radius, { seg: 5, closed: true, flat })
}

/** Long hair or a veil hanging behind, from the crown down to the shoulders. */
// wrap: how far forward its sides come
function drape(d, { width = 1.1, to, flare = 0.22, top = 0.45, deep = 0.86, wrap = 0.74 }) {
  const from = d.head + top * d.hh, end = to ?? d.shoulder - 0.02
  return sheet((u, v) => {
    const s = 1 - 2 * u
    const y = end + (from - end) * v
    const x = s * d.hw * width * (1 + flare * (1 - v))
    const z = d.stoop - d.hd * (deep + 0.14 * (1 - v)) + s * s * d.hd * wrap * (1 - 0.35 * (1 - v)) + 0.006 * Math.cos(s * 16)
    return [x, y, z]
  }, 10, 6)
}

export function buildHair(m, hair) {
  if (!hair || hair.style === 'bald') return
  const d = m.d, k = small(m), ramp = hair.ramp
  const seg = m.seg.head + 2
  const add = (g, o = {}) => m.add(g, { bone: BONE.head, ramp, mat: MAT.hair, ...o })
  const lines = { short: {}, cropped: { off: 0.008, front: 0.66 }, long: { side: -0.2, back: -0.8, off: 0.014 }, bun: {}, topknot: { off: 0.01 }, spiky: { front: 0.55 } }[hair.style]
  // upTo: where a hat starts to hide it, so that none comes through (the pot's dents)
  if (lines) add(capShell(d, { ridge: 0.28, seg, ...lines, upTo: hair.upTo }))
  // A widow's peak down the brow
  if (hair.widow) add(tube([headPoint(d, FRONT, 0.82, 0.01), headPoint(d, FRONT, 0.46, 0.008)], [0.034 * k, 0.002], { seg: m.seg.small, flat: 0.3, thin: [0, 0, 1] }), { line: 0 })
  if (hair.style === 'long') add(drape(d, { to: hair.to }), { two: true, inner: 0.6 })
  if (hair.style === 'bun') add(move(ball(0.052 * k, 0.046 * k, 0.046 * k, { seg: 8, rows: 5 }), 0, d.head + d.hh * 0.66, -d.hd * 0.82))
  if (hair.style === 'topknot') {
    const top = d.top
    add(tube([[0, top - 0.02, -0.02], [0, top + 0.045 * k, -0.035], [0, top + 0.08 * k, -0.075], [0, top + 0.055 * k, -0.11]], [0.026 * k, 0.022 * k, 0.026 * k, 0.008], { seg: m.seg.small }))
  }
  if (hair.style === 'spiky') {
    const spike = (angle, t, len, w) => {
      const a = headPoint(d, angle, t, 0.004), b = headPoint(d, angle, Math.min(1, t + 0.12), len)
      b[1] += len * 0.45
      add(tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + len * 0.1, (a[2] + b[2]) / 2], b], [w, w * 0.6, 0.003], { seg: m.seg.small, caps: false }), { mirror: Math.abs(a[0]) > 0.01 })
    }
    spike(FRONT, 0.92, 0.085 * k, 0.03 * k)
    const tufts = [[0.9, 0.72, 0.08], [0.25, 0.62, 0.07], [-0.5, 0.55, 0.075], [0.55, 0.9, 0.09], [-0.7, 0.88, 0.08]]
    for (const [angle, t, len] of m.fine ? tufts : tufts.slice(0, 3)) spike(angle, t, len * k, (m.fine ? 0.028 : 0.034) * k)
  }
  if (hair.style === 'mohawk') {
    for (const [angle, t, len] of [[FRONT, 0.66, 0.07], [FRONT, 0.86, 0.11], [FRONT, 1, 0.13], [-FRONT, 0.82, 0.12], [-FRONT, 0.55, 0.1], [-FRONT, 0.22, 0.07]]) {
      const a = headPoint(d, angle, t, -0.004), b = headPoint(d, angle, t, len * k)
      b[2] -= 0.02
      add(tube([a, b], [0.035 * k, 0.004], { seg: m.seg.small, flat: 0.45, thin: [1, 0, 0], caps: false }))
    }
  }
  if (hair.style === 'tonsure') {
    add(sheet((u, v) => {
      const angle = FRONT + 1.05 + (1 - u) * (Math.PI * 2 - 2.1)
      const lo = hairline(angle, 0.3, 0.02, -0.55)
      return headPoint(d, angle, lo + (0.42 - lo) * v, 0.016 + 0.004 * Math.cos(16 * angle))
    }, seg, 3))
  }
  if (hair.style === 'receded') {
    add(sheet((u, v) => {
      const angle = FRONT + 0.75 + (1 - u) * (Math.PI * 2 - 1.5)
      const t = onRings(hairline(angle, 0.5, 0.1, -0.6), v, 0.95)
      return headPoint(d, angle, t, 0.013 * (v > 0.95 ? 0.4 : 1) + 0.003 * Math.cos(16 * angle))
    }, seg, RINGS.length - 1, false, 'rows'))
    add(drape(d, { to: d.shoulder, width: 0.8, top: -0.2, flare: 0.1 }), { two: true, inner: 0.6 })
  }
}

/* ── Beards ── */
export function moustache(m, ramp, { curl = false, big = 1 } = {}) {
  const d = m.d, k = small(m)
  const at = (x, dy, out) => {
    const y = d.eye + dy * k
    return [x * k, y, faceZ(d, y, x * k) + out * k]
  }
  const pts = [at(0.006, -0.05, 0.012), at(0.032 * big, -0.062, 0.01), at(0.056 * big, -0.074, 0.0)]
  const radius = [0.0125 * k * big, 0.011 * k * big, 0.004]
  if (curl) { pts.push(at(0.07 * big, -0.058, -0.004)); radius.splice(2, 1, 0.007 * k, 0.003) }
  m.add(tube(pts, radius, { seg: m.seg.small }), { bone: BONE.head, ramp, mat: MAT.hair, mirror: true, line: 0.7 })
}

export function buildBeard(m, beard) {
  if (!beard) return
  const d = m.d, k = small(m), ramp = beard.ramp
  const add = (g, o = {}) => m.add(g, { bone: BONE.head, ramp, mat: MAT.hair, ...o })
  const jaw = (top, low, off) => sheet((u, v) => {
    const side = 1 - 2 * u // from the left round to the right, so that it faces out
    const angle = FRONT + side * 1.55
    const lo = low + 0.3 * side * side, hi = lerp(-0.74, top, side * side)
    const t = lo + (hi - lo) * v
    return headPoint(d, angle, t, off * (v > 0.99 ? 0.2 : 1) + 0.004 * Math.cos(angle * 16))
  }, 12, 4)
  if (beard.style === 'moustache') return moustache(m, ramp, beard)
  if (beard.style === 'full') { add(jaw(beard.top ?? -0.12, -1.22, 0.022)); moustache(m, ramp, { big: 1.05 }) }
  if (beard.style === 'short') { add(jaw(-0.2, -1.06, 0.012)); moustache(m, ramp, { big: 0.85 }) }
  if (beard.style === 'goatee') {
    const y = d.chin + 0.03 * k
    add(tube([[0, y, faceZ(d, y) - 0.008], [0, y - 0.035 * k, faceZ(d, y) + 0.004], [0, y - 0.082 * k, faceZ(d, y) - 0.002]], [0.026 * k, 0.02 * k, 0.003], { seg: m.seg.small }))
    if (beard.moustache !== false) moustache(m, ramp, beard)
  }
  if (beard.style === 'long') {
    add(jaw(-0.15, -1.1, 0.018))
    moustache(m, ramp, { big: 1.25 })
    const z = d.stoop + d.hd * 0.86, len = (beard.length || 0.19) * k
    add(warp(loft([
      { y: d.chin - len, a: 0.006, b: 0.005, bk: 0.005, z: z + 0.028 },
      { y: d.chin - len * 0.68, a: 0.032 * k, b: 0.019, bk: 0.014, z: z + 0.03 },
      { y: d.chin - len * 0.24, a: 0.062 * k, b: 0.03, bk: 0.022, z: z + 0.012 },
      { y: d.chin + 0.028 * k, a: 0.078 * k, b: 0.03, bk: 0.034, z },
      { y: d.eye - 0.056 * k, a: 0.052 * k, b: 0.02, bk: 0.028, z },
    ], { seg: m.seg.head, top: false }), (x, y, q) => [x, y, q + 0.006 * Math.cos(x * 190)]))
  }
  if (beard.style === 'braid') {
    add(jaw(-0.1, -1.18, 0.02))
    moustache(m, ramp, { big: 1.3 })
    // Fewer, fatter knots on the board
    const knots = m.fine ? 6 : 4, step = 6 / knots
    for (let i = 0; i < knots; i++) {
      const at = i * step
      const y = d.chin + 0.01 - 0.031 * at * k, x = (0.05 - 0.0025 * at) * k, z = d.stoop + d.hd * 0.88 + 0.006 * at
      add(turn(move(ball((0.026 - 0.0018 * at) * k, 0.021 * k * (m.fine ? 1 : 1.3), 0.021 * k, { seg: 6, rows: m.fine ? 3 : 4 }), x, y, z), 'z', (i % 2 ? 0.45 : -0.45), [x, y, z]), { mirror: true, shade: i % 2 ? 0.82 : 1 })
    }
    const n = m.fine ? 10 : 8
    const ring = (y, x, r, z) => tube(Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [x + Math.cos(a) * r, y, z + Math.sin(a) * r] }), 0.006, { seg: 5, closed: true })
    m.add(ring(d.chin - 0.168 * k, 0.037 * k, 0.015 * k, d.stoop + d.hd * 0.9 + 0.034), { bone: BONE.head, ramp: 'gold', mat: MAT.gold, mirror: true, line: 0.6 })
    add(tube([[0.036 * k, d.chin - 0.175 * k, d.stoop + d.hd * 0.9 + 0.034], [0.03 * k, d.chin - 0.23 * k, d.stoop + d.hd * 0.9 + 0.04]], [0.015 * k, 0.003], { seg: m.seg.small }), { mirror: true })
  }
}

/* ── Headgear ── */

const around = (d, angle, t, off) => headPoint(d, angle, t, off)

/** A closed ring around the head at height t, for bands and brims. */
export function headBand(d, t, radius, { off = 0.02, flat = 1, seg = 20 } = {}) {
  return tube(Array.from({ length: seg }, (_, i) => around(d, -FRONT - (i / seg) * Math.PI * 2, t, off)), radius, { seg: 5, closed: true, flat })
}

/** A flat ring of the head's section, wider (the brims of hats). */
function brim(d, t, wide, thick, droop = 0) {
  const r = headRing(d, t)
  const g = loft([
    { y: r.y, a: d.hw * wide, b: d.hd * wide, bk: d.hd * wide, z: d.stoop },
    { y: r.y + thick, a: d.hw * wide * 0.97, b: d.hd * wide * 0.97, bk: d.hd * wide * 0.97, z: d.stoop },
  ], { seg: 18 })
  return droop ? warp(g, (x, y, z) => [x, y - droop * ((x * x + z * z) / (d.hw * wide) ** 2), z]) : g
}

/** A torus: centre, radius, tube; in the plane xz (flat on top) or xy (behind the head). */
export function torus(center, r, tubeRadius, plane = 'xz', seg = 18) {
  const pts = Array.from({ length: seg }, (_, i) => {
    const a = (i / seg) * Math.PI * 2
    return plane === 'xz' ? [center[0] + Math.cos(a) * r, center[1], center[2] + Math.sin(a) * r] : [center[0] + Math.cos(a) * r, center[1] + Math.sin(a) * r, center[2]]
  })
  return tube(pts, tubeRadius, { seg: 5, closed: true })
}

const HATS = {
  /* A leather cap down to the ears, with cheek straps */
  cap(m, h) {
    const d = m.d, lines = { front: 0.42, side: 0.12, back: -0.2, off: 0.024 }
    m.add(capShell(d, { ...lines, seg: m.seg.head + 2 }), { bone: BONE.head, ramp: h.ramp, mat: MAT.leather })
    m.add(rimLoop(d, { ...lines, off: 0.024 }, 0.009), { bone: BONE.head, ramp: h.band || h.ramp, mat: MAT.leather, shade: 0.8 })
    const strap = [around(d, FRONT - 1.3, 0.25, 0.028), around(d, FRONT - 1.18, -0.3, 0.024), around(d, FRONT - 0.95, -0.78, 0.014)]
    m.add(tube(strap, 0.012, { seg: 5, flat: 0.5, thin: [1, 0, 0] }), { bone: BONE.head, ramp: h.band || h.ramp, mat: MAT.leather, mirror: true, line: 0.6 })
    m.add(tube([around(d, FRONT, 0.42, 0.028), around(d, FRONT, 1, 0.026), around(d, -FRONT, 0.2, 0.028)], 0.008, { seg: 5 }), { bone: BONE.head, ramp: h.band || h.ramp, mat: MAT.leather, line: 0 })
  },
  /* A steel dome with its rim; nasal, cheek plates, crest, plume, wings or horns */
  helm(m, h) {
    const d = m.d, k = small(m), lines = { front: 0.36, side: 0.06, back: -0.3, off: 0.028 }
    const metal = h.mat ?? MAT.metal
    m.add(capShell(d, { ...lines, seg: m.seg.head + 2 }), { bone: BONE.head, ramp: h.ramp, mat: metal })
    m.add(rimLoop(d, { ...lines, off: 0.03 }, 0.013), { bone: BONE.head, ramp: h.trim || h.ramp, mat: h.trim ? MAT.gold : metal })
    m.add(tube([around(d, FRONT, 0.4, 0.032), around(d, FRONT, 0.8, 0.032), around(d, FRONT, 1, 0.034), around(d, -FRONT, 0.5, 0.032), around(d, -FRONT, -0.1, 0.03)], 0.009, { seg: 5, flat: 0.8 }),
      { bone: BONE.head, ramp: h.trim || h.ramp, mat: h.trim ? MAT.gold : metal, line: 0 })
    if (h.nasal) m.add(move(box(0.022 * k, 0.095 * k, 0.016), 0, d.eye + 0.02 * k, faceZ(d, d.eye) + 0.034), { bone: BONE.head, ramp: h.trim || h.ramp, mat: metal })
    if (h.spike) m.add(tube([[0, d.top + 0.012, -0.004], [0, d.top + 0.11 * k, -0.004]], [0.022 * k, 0.003], { seg: m.seg.small }), { bone: BONE.head, ramp: h.spike, mat: MAT.gold })
    if (h.rust) for (const [a, t] of [[0.55, 0.62], [-0.85, 0.5], [0.2, 0.85], [2.4, 0.55]]) {
      const p = around(d, FRONT - a, t, 0.032)
      m.add(move(ball(0.022 * k, 0.018 * k, 0.012, { seg: 6, rows: 3 }), p[0], p[1], p[2]), { bone: BONE.head, ramp: 'red', mat: MAT.stone, line: 0, prop: true })
    }
    if (h.cheeks) {
      m.add(sheet((u, v) => {
        const angle = FRONT - 1.55 + (1 - u) * 0.66
        return headPoint(d, angle, lerp(-0.72, 0.16, v) + 0.2 * (1 - u) * (1 - v), 0.022)
      }, 4, 4), { bone: BONE.head, ramp: h.ramp, mat: metal, mirror: true })
    }
    if (h.crest) {
      m.add(tube([around(d, FRONT, 0.66, 0.05), around(d, FRONT, 0.97, 0.085), [0, d.top + 0.085, -0.045], around(d, -FRONT, 0.6, 0.075), around(d, -FRONT, 0.05, 0.035)],
        [0.02 * k, 0.04 * k, 0.046 * k, 0.034 * k, 0.012], { seg: m.seg.small, flat: 0.45, thin: [1, 0, 0] }), { bone: BONE.head, ramp: h.crest, mat: MAT.hair })
    }
    if (h.plume) {
      m.add(tube([[0, d.top + 0.02, 0], [0, d.top + 0.11 * k, -0.04], [0, d.top + 0.115 * k, -0.13], [0, d.top + 0.05 * k, -0.19]], [0.018 * k, 0.036 * k, 0.034 * k, 0.008], { seg: m.seg.small, flat: 0.55, thin: [1, 0, 0] }),
        { bone: BONE.head, ramp: h.plume, mat: MAT.hair })
    }
    if (h.wings) {
      const feather = (len, lift, i) => turn(turn(move(prism([[0, -0.018], [len * 0.55, -0.012 + lift * 0.4], [len, lift], [len * 0.55, 0.026 + lift * 0.6], [0, 0.022]], 0.012),
        d.hw + 0.012, d.head + 0.28 * d.hh + i * 0.03, -0.01 - i * 0.008), 'y', 0.35, [d.hw, d.head, 0]), 'z', 0.12 * i, [d.hw, d.head, 0])
      for (let i = 0; i < 3; i++) m.add(feather((0.13 - 0.018 * i) * k, (0.085 + 0.035 * i) * k, i), { bone: BONE.head, ramp: h.wings, mat: MAT.plain, mirror: true, shade: 1 - i * 0.08 })
    }
    if (h.horns) {
      const x = d.hw
      m.add(tube([[x * 0.86, d.head + 0.46 * d.hh, 0], [x + 0.055 * k, d.head + 0.42 * d.hh, 0.004], [x + 0.098 * k, d.head + 0.8 * d.hh, 0.01], [x + 0.1 * k, d.head + 1.35 * d.hh, 0.006]],
        [0.031 * k, 0.025 * k, 0.015 * k, 0.003], { seg: m.seg.limb }), { bone: BONE.head, ramp: h.horns, mat: MAT.bone, mirror: true })
      m.add(torus([x + 0.022, d.head + 0.45 * d.hh, 0.002], 0.031 * k, 0.007, 'xz', 12), { bone: BONE.head, ramp: h.trim || h.ramp, mat: metal, mirror: true, line: 0 })
    }
  },
  /* A brimmed iron hat */
  kettle(m, h) {
    const d = m.d
    m.add(capShell(d, { front: 0.46, side: 0.36, back: 0.22, off: 0.028, seg: m.seg.head + 2 }), { bone: BONE.head, ramp: h.ramp, mat: MAT.metal })
    m.add(brim(d, 0.36, h.wide || 1.55, 0.014, 0.03), { bone: BONE.head, ramp: h.ramp, mat: MAT.metal })
    m.add(headBand(d, 0.48, 0.01, { off: 0.032 }), { bone: BONE.head, ramp: h.band || h.ramp, mat: MAT.metal, line: 0 })
  },
  /* A great helm: closed, a cross slit with what looks out of it */
  greathelm(m, h) {
    const d = m.d
    const ring = (t, a, b = a) => ({ y: d.head + t * d.hh, a: d.hw * a, b: d.hd * b, bk: d.hd * b, z: d.stoop, n: 2.5 })
    m.add(loft([ring(-1.06, 0.96), ring(-0.86, 1.1), ring(0.45, 1.17), ring(0.82, 1.1), ring(1.04, 0.86), ring(1.14, 0.42), ring(1.17, 0)], { seg: m.seg.head, bottom: false, top: false }),
      { bone: BONE.head, ramp: h.ramp, mat: MAT.metal, two: m.fine, inner: 0.35 })
    const z = d.hd * 1.19 + d.stoop, eye = d.eye + 0.004
    for (const s of [-1, 1]) m.add(move(box(d.hw * 0.62, 0.022, 0.012), s * d.hw * 0.4, eye, z - 0.014 - 0.004), { bone: BONE.head, ramp: 'night', mat: MAT.plain, shade: 0.3, line: 0 })
    if (h.eyes) for (const s of [-1, 1]) m.add(move(box(0.022, 0.012, 0.008), s * d.hw * 0.36, eye, z - 0.008), { bone: BONE.head, ramp: h.eyes, mat: MAT.glow, line: 0 })
    m.add(move(box(0.024, d.hh * 1.55, 0.014), 0, d.head - 0.05 * d.hh, z - 0.004), { bone: BONE.head, ramp: h.trim || 'gold', mat: MAT.gold })
    m.add(move(box(d.hw * 1.55, 0.018, 0.012), 0, eye + 0.024, z - 0.008), { bone: BONE.head, ramp: h.trim || 'gold', mat: MAT.gold, line: 0.6 })
    for (const s of [-1, 1]) for (const dy of [-0.05, -0.085]) m.add(move(ball(0.008, 0.008, 0.008, { seg: 6, rows: 3 }), s * d.hw * 0.55, d.eye + dy, z - 0.012), { bone: BONE.head, ramp: 'night', line: 0, shade: 0.4 })
  },
  /* A cooking pot, dented, worn as a helm, its handle sticking out sideways */
  pot(m, h) {
    const d = m.d
    const low = h.low ?? 0.3, size = h.size || 1
    const ring = (t, a) => ({ y: d.head + t * d.hh, a: d.hw * a * size, b: d.hd * a * size, bk: d.hd * a * size, z: d.stoop, n: 2.15 })
    // Close up the side has a row more, for the dents to show
    const rows = m.fine ? [[0.92, 1.135]] : []
    let g = loft([[low, 1.19], [low + 0.14, 1.14], ...rows, [1.1, 1.13], [1.34, 1.08], [1.46, 0.9], [1.5, 0]].map(([t, a]) => ring(t, a)), { seg: m.seg.head + 2, bottom: false, top: false })
    // Two old blows, both seen from the front: [x, height, z] on the head, how wide, how deep
    for (const [dx, t, dz, wide, deep] of [[-0.55, 1.0, 0.92, 0.066, 0.036], [0.82, 1.32, 0.55, 0.055, 0.028]]) {
      const c = [dx * d.hw * size, d.head + t * d.hh, dz * d.hd * size + d.stoop]
      g = warp(g, (x, y, z) => {
        const near = Math.max(0, 1 - Math.hypot(x - c[0], y - c[1], z - c[2]) / wide)
        const k = (near * deep) / (Math.hypot(x, z - d.stoop) || 1)
        return [x - x * k, y - near * deep * 0.3, z - (z - d.stoop) * k]
      })
    }
    const opts = { bone: BONE.head, ramp: h.ramp, mat: MAT.metal, prop: true }
    // Its inside is never seen from above
    m.add(g, opts)
    m.add(headBand(d, low, 0.017, { off: d.hw * (0.2 + (size - 1) * 1.2), seg: 16 }), { ...opts, shade: 0.92 })
    if (m.fine) m.add(headBand(d, 1.12, 0.006, { off: d.hw * (0.14 + (size - 1) * 1.1), seg: 16 }), { ...opts, line: 0, shade: 0.75 })
    if (h.handle !== false) {
      // The handle, out to the side, with the ring that hung it on the kitchen wall
      const y = d.head + 0.8 * d.hh, x = d.hw * 1.13 * size
      m.add(tube([[x - 0.01, y, 0.02], [x + 0.055, y + 0.022, 0.026], [x + 0.14, y + 0.012, 0.03]], [0.019, 0.015, 0.017], { seg: m.seg.limb, flat: 0.6, thin: [0, 1, 0] }), { ...opts, ramp: h.handle || h.ramp })
      m.add(torus([x + 0.166, y + 0.012, 0.03], 0.024, 0.008, 'xy', 12), { ...opts, ramp: h.handle || h.ramp })
    }
    // Its chin strap
    const strap = [around(d, FRONT - 1.35, low + 0.02, 0.03), around(d, FRONT - 1.05, -0.4, 0.022), around(d, FRONT - 0.7, -0.92, 0.016), around(d, FRONT, -1.12, 0.014)]
    m.add(tube(strap, 0.01, { seg: 5, flat: 0.5, thin: [1, 0, 0] }), { bone: BONE.head, ramp: 'leather', mat: MAT.leather, mirror: true, line: 0.6 })
  },
  /* A soft cap with a feather and its brim turned down in front */
  feathered(m, h) {
    const d = m.d, lines = { front: 0.5, side: 0.24, back: -0.05, off: 0.03 }
    m.add(capShell(d, { ...lines, seg: m.seg.head + 2 }), { bone: BONE.head, ramp: h.ramp, mat: MAT.cloth })
    m.add(rimLoop(d, { ...lines, off: 0.032 }, 0.012), { bone: BONE.head, ramp: h.ramp, mat: MAT.leather, shade: 0.85 })
    m.add(tube([around(d, FRONT, 0.52, 0.03), around(d, FRONT, 0.44, 0.085)], [0.04, 0.004], { seg: 8, flat: 0.3, thin: [0, 1, 0] }), { bone: BONE.head, ramp: h.ramp, mat: MAT.cloth })
    const k = around(d, FRONT - 1.35, 0.55, 0.035)
    m.add(tube([k, [k[0] + 0.05, k[1] + 0.07, k[2] - 0.04], [k[0] + 0.06, k[1] + 0.14, k[2] - 0.11]], [0.012, 0.024, 0.002], { seg: 6, flat: 0.35, thin: [1, 0, 0] }), { bone: BONE.head, ramp: h.feather || 'crimson', mat: MAT.hair, prop: true })
    m.add(move(ball(0.012, 0.012, 0.012, { seg: 6, rows: 3 }), k[0], k[1], k[2]), { bone: BONE.head, ramp: 'gold', mat: MAT.gold, prop: true, line: 0.4 })
  },
  /* A small red cap on the crown */
  skullcap(m, h) {
    const d = m.d
    m.add(capShell(d, { front: 0.74, side: 0.58, back: 0.34, off: 0.02, seg: m.seg.head + 2 }), { bone: BONE.head, ramp: h.ramp, mat: MAT.cloth })
    m.add(rimLoop(d, { front: 0.74, side: 0.58, back: 0.34, off: 0.022 }, 0.009), { bone: BONE.head, ramp: h.ramp, mat: MAT.cloth, shade: 0.8 })
    m.add(move(ball(0.014, 0.012, 0.014, { seg: 6, rows: 3 }), 0, d.top + 0.02, -0.01), { bone: BONE.head, ramp: h.ramp, mat: MAT.cloth })
  },
  /* An iron band round the brow, its horns */
  headband(m, h) {
    const d = m.d
    m.add(headBand(d, 0.5, 0.022, { off: 0.022, flat: 0.6 }), { bone: BONE.head, ramp: h.ramp, mat: MAT.metal })
    const p = around(d, FRONT, 0.5, 0.03)
    m.add(move(ball(0.016, 0.018, 0.01, { seg: 7, rows: 4 }), p[0], p[1], p[2]), { bone: BONE.head, ramp: 'iron', mat: MAT.metal, line: 0.5 })
    if (h.horns) HATS.horns(m, { ramp: h.horns, size: h.size || 0.9 })
  },
  circlet(m, h) {
    const d = m.d
    m.add(headBand(d, 0.56, 0.009, { off: 0.024 }), { bone: BONE.head, ramp: h.ramp, mat: MAT.gold, line: 0.6 })
    const p = around(d, FRONT, 0.6, 0.034)
    m.add(move(ball(0.014, 0.018, 0.008, { seg: 7, rows: 4 }), p[0], p[1], p[2]), { bone: BONE.head, ramp: h.gem || 'glowAmber', mat: MAT.glow, line: 0.5 })
  },
  /* A crown of finger bones */
  boneCrown(m) {
    const d = m.d
    m.add(headBand(d, 0.66, 0.012, { off: 0.02 }), { bone: BONE.head, ramp: 'bone', mat: MAT.bone })
    for (const [a, len] of [[0, 0.13], [0.55, 0.11], [1.1, 0.085]]) {
      const p = around(d, FRONT - a, 0.68, 0.024)
      const q = [p[0] * 1.2, p[1] + len, p[2] * 0.96]
      m.add(tube([p, [(p[0] + q[0]) / 2 * 1.04, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], q], [0.014, 0.01, 0.004], { seg: 5 }), { bone: BONE.head, ramp: 'bone', mat: MAT.bone, mirror: a > 0 })
      m.add(move(ball(0.012, 0.012, 0.012, { seg: 6, rows: 3 }), (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2), { bone: BONE.head, ramp: 'bone', mat: MAT.bone, mirror: a > 0, line: 0.5 })
    }
  },
  /* Three little skulls kept on the head */
  skulls(m) {
    const d = m.d
    for (const [x, lift, s] of [[0, 0.055, 1], [0.078, 0.03, 0.82]]) {
      const y = d.top + lift, z = 0.01
      const add = (g, o = {}) => m.add(g, { bone: BONE.head, ramp: 'bone', mat: MAT.bone, mirror: x > 0, ...o })
      add(move(ball(0.038 * s, 0.036 * s, 0.034 * s, { seg: 9, rows: 6 }), x, y, z))
      add(move(ball(0.022 * s, 0.014 * s, 0.022 * s, { seg: 7, rows: 3 }), x, y - 0.033 * s, z + 0.012 * s), { shade: 0.82 })
      for (const k of [-1, 1]) add(move(ball(0.009 * s, 0.009 * s, 0.006, { seg: 6, rows: 3 }), x + k * 0.013 * s, y - 0.002, z + 0.032 * s), { ramp: 'glowRed', mat: MAT.glow, line: 0 })
    }
  },
  /* Golden crescents rising from the sides of a hood */
  crescents(m, h) {
    const d = m.d, x = d.hw + 0.035
    m.add(tube([[x * 0.9, d.head + 0.25 * d.hh, 0], [x + 0.045, d.head + 0.95 * d.hh, 0.01], [x + 0.028, d.head + 1.6 * d.hh, 0.02], [x - 0.03, d.head + 1.95 * d.hh, 0.03]], [0.02, 0.026, 0.018, 0.002], { seg: 7, flat: 0.55, thin: [0, 0, 1] }), { bone: BONE.head, ramp: h.ramp || 'gold', mat: MAT.gold, mirror: true })
  },
  /* A string of golden beads across the brow and down the sides */
  beads(m, h) {
    const d = m.d
    for (let i = 0; i <= 6; i++) {
      const a = -1.05 + i * 0.35
      const t = 0.66 - Math.abs(a) * 0.2
      const p = around(d, FRONT - a, t, 0.045)
      m.add(move(ball(0.011, 0.011, 0.011, { seg: 6, rows: 3 }), p[0], p[1], p[2]), { bone: BONE.head, ramp: h.ramp || 'gold', mat: MAT.gold, line: 0.5 })
    }
    for (const s of [-1, 1]) for (const t of [0.05, -0.35, -0.75]) {
      const p = around(d, FRONT - s * 1.18, t, 0.05)
      m.add(move(ball(0.011, 0.011, 0.011, { seg: 6, rows: 3 }), p[0], p[1], p[2]), { bone: BONE.head, ramp: h.ramp || 'gold', mat: MAT.gold, line: 0.5 })
    }
  },
  /* The bishop's mitre: two tall points and a band with a cross */
  mitre(m, h) {
    const d = m.d, base = d.head + 0.45 * d.hh, high = d.hh * 1.75
    const w = d.hw * 1.05
    const shape = [[-w, 0], [w, 0], [w * 0.95, high * 0.56], [0, high], [-w * 0.95, high * 0.56]]
    for (const [z, lean] of [[d.hd * 0.5, -0.12], [-d.hd * 0.5, 0.12]]) {
      m.add(turn(move(prism(shape, 0.032), 0, base, z + d.stoop), 'x', lean, [0, base, z]), { bone: BONE.head, ramp: h.ramp, mat: MAT.cloth })
    }
    m.add(move(box(w * 1.9, high * 0.74, d.hd * 0.9), 0, base + high * 0.36, d.stoop), { bone: BONE.head, ramp: h.ramp, mat: MAT.cloth, shade: 0.55, line: 0 })
    m.add(headBand(d, 0.5, 0.017, { off: 0.028, flat: 0.7 }), { bone: BONE.head, ramp: h.trim || 'gold', mat: MAT.gold })
    const z = d.hd * 0.5 + d.stoop + 0.024
    m.add(move(box(0.022, high * 0.6, 0.012), 0, base + high * 0.4, z), { bone: BONE.head, ramp: h.trim || 'gold', mat: MAT.gold, line: 0.6 })
    m.add(move(box(0.07, 0.02, 0.012), 0, base + high * 0.48, z), { bone: BONE.head, ramp: h.trim || 'gold', mat: MAT.gold, line: 0.6 })
    if (h.gem) m.add(move(ball(0.015, 0.018, 0.008, { seg: 6, rows: 4 }), 0, base + high * 0.48, z + 0.006), { bone: BONE.head, ramp: h.gem, mat: MAT.glow, line: 0 })
  },
  /* A crown with points and gems */
  crown(m, h) {
    const d = m.d
    const ring = (t, a) => { const r = headRing(d, t); return { ...r, a: r.a * a, b: r.b * a, bk: r.bk * a } }
    const band = loft([ring(0.5, 1.13), ring(0.78, 1.18)], { seg: m.seg.head, bottom: false, top: false })
    m.add(band, { bone: BONE.head, ramp: h.ramp, mat: MAT.gold, two: true, inner: 0.45 })
    for (const a of [FRONT, FRONT - 1.05, FRONT - 2.1, -FRONT]) {
      const r = ring(0.78, 1.18), p = ringPoint(r, a), q = [p[0] * 1.08, p[1] + (h.tall || 0.07), p[2] * 1.08]
      m.add(tube([p, q], [0.018, 0.003], { seg: m.seg.small }), { bone: BONE.head, ramp: h.ramp, mat: MAT.gold, mirror: Math.abs(p[0]) > 0.01 })
      if (h.gem) {
        const g = ringPoint(ring(0.63, 1.2), a)
        m.add(move(ball(0.013, 0.015, 0.009, { seg: 6, rows: 4 }), g[0], g[1], g[2]), { bone: BONE.head, ramp: h.gem, mat: MAT.glow, mirror: Math.abs(g[0]) > 0.01, line: 0 })
      }
    }
  },
  /* A deep hood over the head and onto the shoulders, open in front */
  hood(m, h) {
    const d = m.d, lowest = -1.5 - (h.drop || 0)
    const open = (t) => (t > 0.56 ? 1.05 * Math.max(0, (0.92 - t) / 0.36) : t > -0.7 ? 1.05 : lerp(1.05, 0.55, clamp((-0.7 - t) / 0.7, 0, 1))) * (h.open ?? 1)
    const point = (angle, t) => {
      const r = headRing(d, clamp(t, -0.4, 1))
      let a = r.a + 0.034, b = r.b + 0.028, bk = r.bk + 0.038
      // Towards the crown it rises with the skull, clear of the hair under it
      const y = d.head + t * d.hh + 0.03 * clamp((t - 0.36) / 0.64, 0, 1) ** 2
      if (t < -0.4) {
        const k = clamp((-0.4 - t) / 1.05, 0, 1)
        a = lerp(a, d.sx * 0.95, k * k * 0.4 + k * 0.6)
        b = lerp(b, 0.118 * Math.sqrt(d.torso), k)
        bk = lerp(bk, 0.118 * Math.sqrt(d.torso), k)
      }
      const shrink = t > 1 ? Math.max(0, 1 - (t - 1) / 0.16) : 1
      const p = ringPoint({ y, a: a * shrink, b: b * shrink, bk: bk * shrink, z: r.z, n: 2.1 }, angle)
      // The crown leans back into a point (the brow stays where the face opens)
      if (t > 0.1) {
        const k = ((t - 0.1) / 1.06) ** 4 * Math.min(1, 1 - Math.sin(angle))
        p[2] -= (h.peak ?? 0.06) * k
        p[1] += (h.peak ?? 0.06) * 0.3 * k
      }
      return p
    }
    // Rows on the skull's rings towards the crown, where it curves most (see RINGS); close up two more
    // round off the arch of the opening
    const rows = [lowest, -1.05, -0.64, ...(m.fine ? [-0.25] : []), 0.2, ...(m.fine ? [0.48] : []), 0.66, ...(m.fine ? [0.78] : []), 0.86, 0.97, 1.16]
    const shell = sheet((u, v) => {
      const t = rows[Math.round(v * (rows.length - 1))]
      const gap = open(t)
      const angle = FRONT + gap + (1 - u) * (Math.PI * 2 - 2 * gap)
      const p = point(angle, t)
      const edge = Math.max(0, 1 - Math.min(u, 1 - u) * 9)
      p[2] += edge * 0.02 * (gap > 0 ? 1 : 0)
      p[0] *= 1 + 0.012 * Math.cos(angle * 8) * (1 - v)
      return p
    }, m.seg.head + (m.fine ? 4 : 2), rows.length - 1, false, 'rows')
    m.add(shell, { bone: BONE.head, ramp: h.ramp, mat: MAT.cloth, two: true, inner: 0.34 })
    if (h.trim) {
      // Along the opening (at the shell's own rows), the two sides meeting over the brow and drawn
      // together at the chest
      const edge = [-1.15, ...rows.filter(t => t >= -1.05 && t <= 0.86), 0.92].map(t => {
        const p = point(FRONT - open(t), t)
        p[0] *= 1 - 0.7 * clamp((-0.6 - t) / 0.55, 0, 1)
        p[2] += 0.016
        return p
      })
      m.add(tube(edge, 0.0095, { seg: 5 }), { bone: BONE.head, ramp: h.trim, mat: h.trim === 'gold' || h.trim === 'brass' || h.trim === 'silver' ? MAT.gold : MAT.cloth, mirror: true, line: 0.7 })
    }
  },
  /* A nun's white wimple framing the face, and the dark veil over it */
  coif(m, h) {
    const d = m.d
    // Closed over the brow below the veil's edge: the white band of a habit
    const open = (t) => (t > 0.5 ? 0.95 * Math.max(0, (0.66 - t) / 0.16) : t > -0.8 ? 0.95 : 0.95 * clamp((t + 1.15) / 0.35, 0, 1))
    const rows = [-1.5, -1.05, -0.55, 0.05, 0.5, 0.66, 0.86, 0.97, 1.04] // on the crown, the skull's rings
    const wimple = sheet((u, v) => {
      const t = rows[Math.round(v * (rows.length - 1))], gap = open(t)
      const angle = FRONT + gap + (1 - u) * (Math.PI * 2 - 2 * gap)
      const p = headPoint(d, angle, clamp(t, -0.55, 1), 0.016)
      if (t < -0.55) {
        const k = clamp((-0.55 - t) / 0.95, 0, 1)
        const r = ringPoint({ y: d.head + t * d.hh, a: d.hw * 1.16, b: d.hd * 0.92, bk: d.hd * 0.78, z: d.stoop }, angle)
        for (let i = 0; i < 3; i++) p[i] = lerp(p[i], r[i], Math.min(1, k * 3))
        p[1] = d.head + t * d.hh
      }
      return p
    }, m.seg.head + 2, rows.length - 1, false, 'rows')
    m.add(wimple, { bone: BONE.head, ramp: h.ramp || 'white', mat: MAT.cloth, two: m.fine, inner: 0.5 })
    if (h.veil) {
      // Over the crown from above the band, and hanging behind to the shoulders
      const veil = { bone: BONE.head, ramp: h.veil, mat: MAT.cloth }
      m.add(capShell(d, { front: 0.74, side: -0.2, back: -0.7, off: 0.042, seg: m.seg.head + 2 }), veil)
      m.add(drape(d, { to: d.shoulder - 0.12, width: 1.3, flare: 0.22, top: 0.5, deep: 0.98, wrap: 1.18 }), { ...veil, two: true, inner: 0.45 })
    }
  },
  /* A pointed wizard's hat: wide brim, the cone bent back, a band and stars */
  wizard(m, h) {
    const d = m.d, base = d.head + 0.52 * d.hh
    m.add(brim(d, 0.52, h.wide || 2.1, 0.016, 0.045), { bone: BONE.head, ramp: h.ramp, mat: MAT.cloth })
    const ring = (y, a, z, x = 0) => ({ y: base + y, a, b: a * 0.96, bk: a * 0.96, z: d.stoop + z, x })
    const tall = h.tall || 1
    m.add(loft([ring(0.005, d.hw * 1.1, 0), ring(0.08 * tall, d.hw * 0.82, -0.008), ring(0.17 * tall, d.hw * 0.46, -0.032), ring(0.245 * tall, 0.032, -0.082), ring(0.268 * tall, 0.018, -0.13), ring(0.262 * tall, 0.004, -0.162)],
      { seg: m.seg.head, bottom: false, top: true }), { bone: BONE.head, ramp: h.ramp, mat: MAT.cloth })
    if (h.band) m.add(loft([ring(0.008, d.hw * 1.135, 0), ring(0.04, d.hw * 1.05, -0.002)], { seg: m.seg.head, bottom: false, top: false }), { bone: BONE.head, ramp: h.band, mat: MAT.gold, line: 0.6 })
    if (h.stars) {
      const star = (r) => Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, q = i % 2 ? r * 0.45 : r; return [Math.cos(a) * q, Math.sin(a) * q] })
      for (const [x, y, z, r] of [[-0.052, 0.07, 0.112, 0.018], [0.045, 0.115, 0.075, 0.014], [0.012, 0.045, 0.14, 0.012]]) {
        m.add(turn(move(prism(star(r), 0.006), x, base + y, d.stoop + z), 'y', x * 4, [x, base + y, d.stoop + z]), { bone: BONE.head, ramp: h.stars, mat: MAT.gold, line: 0, prop: true })
      }
    }
  },
  /* A tall stiff hat with a flat brim */
  tall(m, h) {
    const d = m.d, base = d.head + 0.55 * d.hh
    const height = h.height || 0.15
    const ring = (y, a) => ({ y: base + y, a: d.hw * a, b: d.hd * a, bk: d.hd * a, z: d.stoop })
    m.add(brim(d, 0.55, h.wide || 1.85, 0.015, 0.012), { bone: BONE.head, ramp: h.ramp, mat: MAT.cloth })
    m.add(loft([ring(0, 1.02), ring(height * 0.7, 0.96), ring(height, 1.06)], { seg: m.seg.head, bottom: false }), { bone: BONE.head, ramp: h.ramp, mat: MAT.cloth })
    if (h.band) m.add(loft([ring(0.014, 1.055), ring(0.05, 1.04)], { seg: m.seg.head, bottom: false, top: false }), { bone: BONE.head, ramp: h.band, mat: MAT.cloth, two: true, line: 0 })
    if (h.buckle) m.add(move(box(0.04, 0.036, 0.012), 0, base + 0.032, d.hd * 1.06 + d.stoop), { bone: BONE.head, ramp: h.buckle, mat: MAT.gold })
  },
  /* A wrapped turban with coins across the brow */
  turban(m, h) {
    const d = m.d
    m.add(capShell(d, { front: 0.42, side: 0.2, back: -0.15, off: 0.03, seg: m.seg.head + 2 }), { bone: BONE.head, ramp: h.ramp, mat: MAT.cloth })
    for (const [t, tilt, off, shade] of [[0.55, 0.22, 0.04, 1], [0.74, -0.2, 0.036, 0.82], [0.66, 0, 0.044, 0.92]].slice(0, m.fine ? 3 : 2)) {
      m.add(turn(headBand(d, t, 0.024, { off, flat: 0.8 }), 'z', tilt, [0, d.head + t * d.hh, 0]), { bone: BONE.head, ramp: h.ramp, mat: MAT.cloth, shade, prop: true })
    }
    m.add(move(ball(0.04, 0.034, 0.04, { seg: 8, rows: 5 }), 0, d.top + 0.038, -0.01), { bone: BONE.head, ramp: h.ramp, mat: MAT.cloth })
    if (h.coins) {
      for (const a of m.fine ? [0, 0.34, 0.68] : [0, 0.45]) {
        const p = around(d, FRONT - a, 0.43, 0.036)
        m.add(turn(move(ball(0.018, 0.018, 0.006, { seg: 7, rows: 4 }), p[0], p[1], p[2]), 'y', a, p), { bone: BONE.head, ramp: h.coins, mat: MAT.gold, mirror: a > 0, line: 0.5 })
      }
    }
  },
  /* A cloth tied around the brow, its tail hanging */
  bandana(m, h) {
    const d = m.d
    m.add(headBand(d, h.t ?? 0.45, 0.022, { off: 0.016, flat: 0.55 }), { bone: BONE.head, ramp: h.ramp, mat: MAT.cloth })
    if (h.cap) m.add(capShell(d, { front: 0.45, side: 0.3, back: -0.05, off: 0.017, seg: m.seg.head + 2 }), { bone: BONE.head, ramp: h.ramp, mat: MAT.cloth })
    const k = around(d, -FRONT + 0.7, h.t ?? 0.45, 0.03)
    m.add(move(ball(0.026, 0.02, 0.022, { seg: 6, rows: 4 }), k[0], k[1], k[2]), { bone: BONE.head, ramp: h.ramp, mat: MAT.cloth, prop: true })
    m.add(tube([k, [k[0] + 0.05, k[1] - 0.05, k[2] - 0.02], [k[0] + 0.06, k[1] - 0.13, k[2] - 0.01]], [0.018, 0.015, 0.004], { seg: 5, flat: 0.4, thin: [0, 0, 1] }), { bone: BONE.head, ramp: h.ramp, mat: MAT.cloth, prop: true })
  },
  /* A ring of light above, or a great one behind */
  halo(m, h) {
    const d = m.d
    let g = h.behind ? torus([0, d.head + 0.35 * d.hh, -d.hd - 0.05], h.r || 0.2, 0.012, 'xy', 24) : torus([0, d.top + (h.lift || 0.075), -0.01], h.r || 0.085, 0.011, 'xz', 18)
    if (h.broken) {
      // A broken one: a piece gone, the ring tipped off its true
      const r = h.r || 0.085, c = [0, d.top + 0.07, -0.01]
      const pts = Array.from({ length: 15 }, (_, i) => { const a = 0.9 + (i / 14) * 5.2; return [c[0] + Math.cos(a) * r, c[1] + Math.cos(a) * 0.03, c[2] + Math.sin(a) * r] })
      g = tube(pts, 0.012, { seg: 5 })
    }
    m.add(g, { bone: BONE.head, ramp: h.ramp || 'glowAmber', mat: h.dull ? MAT.metal : MAT.glow, line: 0.7, prop: !!h.broken })
    if (h.rays) {
      const n = h.rays
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI
        const x = Math.cos(a), y = Math.sin(a), r = h.r || 0.2, c = d.head + 0.35 * d.hh
        m.add(tube([[x * r, c + y * r, -d.hd - 0.05], [x * (r + 0.06), c + y * (r + 0.06), -d.hd - 0.05]], [0.012, 0.002], { seg: 4 }), { bone: BONE.head, ramp: h.ramp || 'glowAmber', mat: MAT.glow, line: 0.4 })
      }
    }
  },
  /* Spikes of sunlight behind the head */
  sunburst(m, h) {
    const d = m.d, c = d.head + 0.15 * d.hh, z = -d.hd - 0.045
    const n = 11
    for (let i = 0; i < n; i++) {
      const a = -0.12 + (i / (n - 1)) * (Math.PI + 0.24)
      const x = Math.cos(a), y = Math.sin(a), long = i % 2 ? 0.2 : 0.25
      m.add(tube([[x * 0.11, c + y * 0.11, z], [x * long, c + y * long, z - 0.008]], [0.022, 0.003], { seg: 4, flat: 0.45, thin: [0, 0, 1] }), { bone: BONE.head, ramp: h.ramp || 'sun', mat: MAT.gold, line: 0.6 })
    }
    m.add(torus([0, c, z], 0.12, 0.012, 'xy', 20), { bone: BONE.head, ramp: h.ramp || 'sun', mat: MAT.gold })
  },
  horns(m, h) {
    const d = m.d, k = small(m), x = d.hw
    const size = h.size || 1
    m.add(tube([[x * 0.62, d.head + 0.62 * d.hh, 0.02], [x * 0.95 + 0.02 * size, d.head + 0.96 * d.hh, 0.016], [x * 1.04 + 0.035 * size, d.head + (0.96 + 0.62 * size) * d.hh, 0.02],
      [x * 0.9 + 0.028 * size, d.head + (0.96 + 0.95 * size) * d.hh, 0.035]], [0.028 * k * size, 0.022 * k * size, 0.013 * k, 0.002], { seg: m.seg.limb }),
    { bone: BONE.head, ramp: h.ramp || 'bone', mat: MAT.bone, mirror: true })
  },
  // A toadstool for a hat: the cap, its gills below and pale warts above
  shroom(m, h) {
    const d = m.d, k = small(m), y = d.head + d.hh * 0.62, z = d.stoop
    const cap = [[0, 0.195], [0.022, 0.222], [0.058, 0.208], [0.1, 0.168], [0.138, 0.102], [0.158, 0.045], [0.164, 0]]
    const ring = ([dy, r]) => ({ y: y + dy * k, a: r * k, b: r * k * 0.94, bk: r * k, z, n: 2 })
    m.add(loft(cap.map(ring), { seg: m.seg.head + 4, bottom: false, top: false }), { bone: BONE.head, ramp: h.ramp || 'crimson', mat: MAT.skin })
    m.add(sheet((u, v) => {
      const a = v * Math.PI * 2, r = (0.09 + u * 0.105) * k
      return [Math.cos(a) * r, y + 0.002 - u * 0.004, z + Math.sin(a) * r * 0.95]
    }, 2, m.seg.head + 4, false, true), { bone: BONE.head, ramp: h.gills || 'bone', mat: MAT.bone, line: 0, shade: 0.75 })
    for (const [a, dy, r, rad] of [[1.57, 0.085, 0.183, 0.03], [0.62, 0.05, 0.208, 0.022], [2.52, 0.05, 0.208, 0.022], [1.05, 0.125, 0.128, 0.017], [2.09, 0.125, 0.128, 0.017], [0.05, 0.1, 0.168, 0.02], [-1.57, 0.1, 0.17, 0.028]]) {
      m.add(move(ball(rad * k, rad * 0.6 * k, rad * k, { seg: 8, rows: 4 }), Math.cos(a) * r * k, y + dy * k, z + Math.sin(a) * r * 0.95 * k), { bone: BONE.head, ramp: h.spots || 'bone', mat: MAT.bone, line: 0.4, prop: true })
    }
  },
  /* A veil over the lower face and a diadem */
  veil(m, h) {
    const d = m.d
    if (h.face) {
      m.add(sheet((u, v) => {
        const angle = FRONT + (0.5 - u) * 2.5
        const t = lerp(-1.55, -0.24, v)
        const p = headPoint(d, angle, Math.max(-0.9, t), 0.016)
        p[1] = d.head + t * d.hh
        return p
      }, 10, 4), { bone: BONE.head, ramp: h.face, mat: MAT.cloth, two: true, inner: 0.5 })
    }
    if (h.back) m.add(drape(d, { to: d.shoulder - 0.08, width: 1.18, top: 0.75, deep: 0.96 }), { bone: BONE.head, ramp: h.back, mat: MAT.cloth, two: true, inner: 0.45 })
    if (h.diadem) {
      m.add(headBand(d, 0.52, 0.009, { off: 0.018 }), { bone: BONE.head, ramp: h.diadem, mat: MAT.gold, line: 0.5 })
      const p = around(d, FRONT, 0.55, 0.026)
      m.add(move(ball(0.018, 0.024, 0.012, { seg: 6, rows: 4 }), p[0], p[1], p[2]), { bone: BONE.head, ramp: h.gem || 'glowViolet', mat: MAT.glow, line: 0.6 })
    }
  },
  spectacles(m, h) {
    const d = m.d, k = small(m), x = 0.047 * k, y = d.eye
    const z = faceZ(d, y, x) + 0.016
    m.add(torus([x, y, z], 0.03 * k, 0.0055, 'xy', 14), { bone: BONE.head, ramp: h.ramp || 'gold', mat: MAT.gold, mirror: true, line: 0.6 })
    m.add(tube([[x - 0.03 * k, y + 0.006, z], [0, y + 0.016, z + 0.006]], 0.005, { seg: 4 }), { bone: BONE.head, ramp: h.ramp || 'gold', mat: MAT.gold, line: 0, mirror: true })
    if (h.lens) m.add(move(ball(0.026 * k, 0.026 * k, 0.006, { seg: 8, rows: 4 }), x, y, z - 0.004), { bone: BONE.head, ramp: h.lens, mat: MAT.glow, mirror: true, line: 0 })
  },
  blindfold(m, h) {
    const d = m.d
    m.add(sheet((u, v) => {
      const angle = -FRONT + (1 - u) * Math.PI * 2
      return headPoint(d, angle, (d.eye - d.head) / d.hh + (v - 0.5) * 0.32, 0.01)
    }, m.seg.head + 2, 2, true), { bone: BONE.head, ramp: h.ramp, mat: MAT.cloth, line: 0.6 })
    if (h.knot) m.add(tube([around(d, -FRONT + 0.3, 0.1, 0.02), around(d, -FRONT + 0.5, -0.4, 0.04), around(d, -FRONT + 0.6, -1, 0.06)], [0.016, 0.012, 0.004], { seg: 5, flat: 0.4, thin: [0, 0, 1] }), { bone: BONE.head, ramp: h.ramp, mat: MAT.cloth, prop: true })
  },
  patch(m, h) {
    const d = m.d, side = h.side || 1
    const x = side * 0.047 * small(m), y = d.eye
    m.add(move(ball(0.028, 0.024, 0.009, { seg: 8, rows: 4 }), x, y, faceZ(d, y, x) + 0.004), { bone: BONE.head, ramp: 'leather', mat: MAT.leather, prop: true, line: 0.6 })
    const pts = [[side * 0.9, 0.6], [side * 1.0, 0.95], [side * 0.3, 1.0]]
    m.add(tube([around(d, FRONT - side * 1.55, -0.1, 0.014), around(d, FRONT - side * 0.55, (d.eye - d.head) / d.hh, 0.012), ...pts.map(([s, t]) => around(d, FRONT + s * 0.5, t, 0.012))], 0.006, { seg: 4 }),
      { bone: BONE.head, ramp: 'leather', mat: MAT.leather, prop: true, line: 0 })
  },
  /* A cloth mask over the lower face */
  mask(m, h) {
    const d = m.d
    m.add(sheet((u, v) => {
      const angle = FRONT + (0.5 - u) * 3.4
      const t = lerp(-1.3, -0.24, v) - 0.04 * Math.cos((u - 0.5) * 9)
      const p = headPoint(d, angle, Math.max(-0.95, t), 0.014)
      p[1] = d.head + t * d.hh
      p[2] += 0.012 * Math.max(0, 1 - Math.abs(u - 0.5) * 7)
      return p
    }, 14, 4), { bone: BONE.head, ramp: h.ramp, mat: MAT.cloth, two: true, inner: 0.5 })
    if (h.trim) m.add(tube([0, 0.25, 0.5].map(u => headPoint(d, FRONT + (0.5 - u) * 3.4, -0.24, 0.02)), 0.008, { seg: 4 }), { bone: BONE.head, ramp: h.trim, mat: MAT.gold, line: 0, mirror: true })
  },
  /* The plague doctor's leather beak and lenses */
  beak(m, h) {
    const d = m.d
    const y = d.eye - 0.02, z = faceZ(d, y)
    m.add(tube([[0, y, z - 0.02], [0, y - 0.035, z + 0.06], [0, y - 0.085, z + 0.11], [0, y - 0.14, z + 0.12]], [0.05, 0.037, 0.022, 0.004], { seg: m.seg.limb, flat: 0.85, thin: [1, 0, 0] }),
      { bone: BONE.head, ramp: h.ramp, mat: MAT.leather })
    m.add(tube([[0, y + 0.004, z + 0.03], [0, y - 0.04, z + 0.098], [0, y - 0.1, z + 0.132]], 0.006, { seg: 4 }), { bone: BONE.head, ramp: 'leather', mat: MAT.leather, line: 0 })
    HATS.spectacles(m, { ramp: h.rim || 'brass', lens: h.lens || 'glowGreen' })
  },
}

export function buildHeadgear(m, hats) {
  for (const h of [].concat(hats || [])) {
    const make = HATS[h.kind]
    if (!make) throw new Error(`Unknown headgear: ${h.kind}`)
    make(m, h)
  }
}
