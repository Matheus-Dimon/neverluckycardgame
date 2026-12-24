/*
 * The body from the neck down: torso, legs and feet, arms and hands, what is worn on them (tunic,
 * plate, robe, coat, wraps), belts, capes, shoulder pieces and the stone plinth. One side is made and
 * mirrored, so every body is symmetric; what is not (a pouch, a sword) is marked as a prop.
 */
import { ball, box, dome, loft, mirrorX, move, piece, prism, ringAt, ringBack, ringFront, ringPoint, sheet, tube, turn, vertex, warp } from './loft.js'
import { BONE } from './rig.js'
import { MAT } from './palette.js'

const FRONT = Math.PI / 2
const lerp = (a, b, k) => a + (b - a) * k

/** Metals take the metal grain, the rest the given one. */
export const matOf = (ramp, other = MAT.cloth) => ({
  steel: MAT.metal, iron: MAT.metal, silver: MAT.metal, gold: MAT.gold, brass: MAT.gold, sun: MAT.gold, leather: MAT.leather,
  brown: MAT.leather, bone: MAT.bone, stone: MAT.stone, fur: MAT.fur,
}[ramp] ?? other)

/** The torso's sections from the hips to the neck; grow: room for what is worn over it. */
export function torsoRings(d, grow = 0) {
  const T = d.torso, R = Math.sqrt(T), hips = d.hips || 1
  const ring = (y, a, b, bk, n = 2.3) => ({
    y, a: a * T + grow, b: b * R + grow, bk: bk * R + grow, n,
    z: d.stoop * Math.max(0, Math.min(1, (y - d.waist) / (d.neck - d.waist))),
  })
  const mid = (d.waist + d.chest) / 2
  return [
    ring(d.hip - 0.055, 0.082 * hips, 0.06, 0.064),
    ring(d.hip - 0.006, 0.112 * hips, 0.08, 0.09),
    ring(d.hip + 0.055, 0.118 * hips, 0.083 + d.belly * 0.5, 0.086),
    ring(d.waist + 0.012, 0.108, 0.076 + d.belly, 0.072),
    ring(mid + 0.004, 0.132, 0.095 + d.belly * 0.6, 0.08),
    ring(d.chest, 0.158, 0.106, 0.09),
    ring(d.shoulder - 0.012, 0.17, 0.095, 0.088),
    ring(d.shoulder + 0.032, 0.14, 0.076, 0.076),
    ring(d.neck + 0.004, 0.068, 0.05, 0.054, 2),
  ]
}

/** The front of the torso at height y and side x (for straps, emblems and buckles). */
export const chestZ = (rings, y, x = 0) => ringFront(ringAt(rings, y), x)
export const backZ = (rings, y, x = 0) => ringBack(ringAt(rings, y), x)

export function torso(m, rings, ramp, mat = matOf(ramp), extra = {}) {
  m.add(loft(rings, { seg: m.seg.torso, top: false }), { bone: BONE.torso, ramp, mat, ...extra })
}

/** A closed ring of the torso's section, for belts, collars and hems. */
export function band(rings, y0, y1, grow, seg) {
  const at = (y) => { const r = ringAt(rings, y); return { ...r, a: r.a + grow, b: r.b + grow, bk: r.bk + grow } }
  return loft([at(y0), at(y1)], { seg, bottom: false, top: false })
}

export function belt(m, rings, { ramp = 'leather', buckle = 'gold', y, pouch = null } = {}) {
  const d = m.d, at = y ?? d.waist - 0.004
  m.add(band(rings, at - 0.024, at + 0.018, 0.011, m.seg.torso), { bone: BONE.torso, ramp, mat: MAT.leather, two: m.fine, shade: 0.9 })
  if (buckle) {
    const z = chestZ(rings, at) + 0.014
    m.add(move(box(0.048, 0.044, 0.016), 0, at - 0.003, z), { bone: BONE.torso, ramp: buckle, mat: MAT.gold })
    m.add(move(box(0.022, 0.018, 0.012), 0, at - 0.003, z + 0.007), { bone: BONE.torso, ramp, mat: MAT.leather, line: 0, shade: 0.7 })
  }
  if (pouch) {
    const x = 0.095 * d.torso
    m.add(move(ball(0.04, 0.046, 0.028, { seg: 8, rows: 5 }), x, at - 0.055, chestZ(rings, at, x) + 0.012), { bone: BONE.torso, ramp: pouch, mat: matOf(pouch, MAT.leather), prop: true })
  }
}

export function collar(m, rings, ramp, { y, thick = 0.016, grow = 0.006 } = {}) {
  const at = y ?? m.d.neck - 0.006
  const r = ringAt(rings, at)
  const pts = Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return ringPoint({ ...r, a: r.a + grow, b: r.b + grow, bk: r.bk + grow }, a) })
  m.add(tube(pts, thick, { seg: 5, closed: true }), { bone: BONE.torso, ramp, mat: matOf(ramp) })
}

/** A strap across the chest (side 1: from the right shoulder to the left hip) and its back. */
export function strap(m, rings, ramp, side = 1, radius = 0.014) {
  const d = m.d
  const points = (front) => [0, 0.25, 0.5, 0.75, 1].map(k => {
    const x = lerp(side * 0.1, -side * 0.085, k) * d.torso, y = lerp(d.shoulder + 0.01, d.waist, k)
    return [x, y, front ? chestZ(rings, y, x) + 0.008 : backZ(rings, y, x) - 0.008]
  })
  m.add(tube(points(true), radius, { seg: 5, flat: 0.45, thin: [0, 0, 1] }), { bone: BONE.torso, ramp, mat: MAT.leather, prop: true })
  m.add(tube(points(false), radius, { seg: 5, flat: 0.45, thin: [0, 0, 1] }), { bone: BONE.torso, ramp, mat: MAT.leather, prop: true })
}

/* ── Legs and feet ── */

/* A boot or shoe: its sections along z, from the heel to the toe, sole flat on the ground */
function footShape(seg, fine, k = 1, sharp = false) {
  const ring = (z, a, up, n = 2.8) => ({ y: z * k, a: a * k, b: 0.028 * k, bk: up * k, n })
  const rings = [ring(-0.056, 0.026, 0.022, 2.2), ring(-0.04, 0.046, 0.05), ring(0, 0.05, 0.056), ring(0.055, 0.053, 0.034), ring(0.092, 0.044, 0.025), ring(sharp ? 0.14 : 0.114, sharp ? 0.005 : 0.022, sharp ? 0.006 : 0.01, 2.2)]
  // On the board: a heel, the ball of the foot and the toe
  if (!fine) rings.splice(0, 5, ring(-0.052, 0.034, 0.036, 2.4), ring(0, 0.05, 0.056), ring(0.075, 0.05, 0.03))
  return move(turn(loft(rings, { seg }), 'x', Math.PI / 2), 0, 0.028 * k, 0)
}

const legRing = (d, y, x, a, b = a, bk = a, n = 2.1) => ({ y, x, a: a * d.limb, b: b * d.limb, bk: bk * d.limb, n })

/**
 * Thighs, shins and feet. legs: { ramp (trousers), boots: ramp, kind: 'boots'|'plate'|'bare'|'shoes'|'wraps',
 * knee: ramp (cops), trim: ramp }
 */
export function legs(m, spec) {
  const d = m.d, seg = m.seg.limb
  const kind = spec.kind || 'boots'
  const bare = kind === 'bare' || kind === 'hoof' || kind === 'paw'
  const skin = spec.skin
  const cloth = bare ? skin : spec.ramp
  const clothMat = bare ? MAT.skin : kind === 'plate' ? MAT.metal : matOf(cloth)
  const x = d.lx, mid = (d.hip + d.knee) / 2
  const right = (g, bone, o) => m.add(g, { bone, mirror: true, ...o })

  const thigh = [legRing(d, d.knee, x, 0.05), legRing(d, mid, x, 0.06, 0.062, 0.062), legRing(d, d.hip - 0.02, x * 0.96, 0.067, 0.068, 0.07), legRing(d, d.hip + 0.022, x * 0.9, 0.058, 0.058, 0.064)]
  const thighs = m.fine ? thigh : [thigh[0], thigh[1], thigh[3]]
  const under = (rings) => (m.fine ? rings : [])
  right(loft([...under(dome(thigh[0], 0.026, 1, -1)), ...thighs, ...dome(thigh[3], 0.024, 1)], { seg, bottom: m.fine }), BONE.thighR, { ramp: cloth, mat: clothMat })
  const calf = d.ankle + (d.knee - d.ankle) * 0.6
  const shin = [legRing(d, d.ankle, x * 1.04, 0.038), legRing(d, calf, x * 1.02, 0.051, 0.05, 0.058), legRing(d, d.knee, x, 0.048)]
  right(loft([...(m.fine ? dome(shin[0], 0.02, 1, -1) : []), ...shin, ...dome(shin[2], 0.03, 1)], { seg, bottom: m.fine }), BONE.shinR, { ramp: cloth, mat: clothMat, shade: 0.94 })

  // Goat hooves and wolf paws
  if (kind === 'hoof') {
    right(move(loft([{ y: 0, a: 0.046, b: 0.056, bk: 0.042 }, { y: 0.064, a: 0.031, b: 0.036, bk: 0.03 }], { seg }), x * 1.05, 0, 0.014), BONE.shinR, { ramp: 'night', mat: MAT.leather })
    return
  }
  if (kind === 'paw') {
    right(move(ball(0.048 * d.limb, 0.036, 0.07, { seg, rows: 5 }), x * 1.06, 0.035, 0.035), BONE.shinR, { ramp: cloth, mat: MAT.fur })
    for (const dx of [-0.028, 0, 0.028]) right(tube([[x * 1.06 + dx, 0.035, 0.085], [x * 1.06 + dx * 1.15, 0.028, 0.115], [x * 1.06 + dx * 1.2, 0.004, 0.128]], [0.012, 0.008, 0.001], { seg: 4, caps: false }), BONE.shinR, { ramp: 'bone', mat: MAT.bone, line: 0.4 })
    return
  }
  if (bare || kind === 'wraps') {
    const foot = spec.foot || (bare ? skin : spec.boots)
    right(move(footShape(seg, m.fine, 0.92 * d.limb ** 0.5), x * 1.06, 0, 0.012), BONE.shinR, { ramp: foot, mat: bare ? MAT.skin : matOf(foot), shade: 0.9 })
    if (bare && m.fine) for (const dx of [-0.028, 0, 0.028]) right(move(ball(0.016 * d.limb, 0.014, 0.022, { seg: 6, rows: 3 }), x * 1.06 + dx, 0.016, 0.108), BONE.shinR, { ramp: foot, mat: MAT.skin, line: 0.6 })
    if (kind === 'wraps' || spec.wraps) {
      const wrap = spec.wraps || 'bone'
      for (let i = 0; i < 3; i++) {
        const y = d.ankle + 0.012 + i * 0.04
        right(loft([legRing(d, y, x * 1.04, 0.047 + i * 0.002), legRing(d, y + 0.024, x * 1.035, 0.049 + i * 0.002)], { seg, bottom: false, top: false }), BONE.shinR, { ramp: wrap, mat: MAT.cloth, two: m.fine, line: 0.6, shade: i % 2 ? 0.86 : 1 })
      }
    }
    return
  }
  const boots = spec.boots || 'brown'
  const metal = kind === 'plate'
  const bootMat = metal ? MAT.metal : MAT.leather
  const sole = spec.shoe || boots
  right(move(footShape(seg, m.fine, 1.02 * d.limb ** 0.5, metal), x * 1.06, 0, 0.008), BONE.shinR, { ramp: sole, mat: metal ? MAT.metal : matOf(sole, MAT.leather), shade: 0.92 })
  if (kind === 'shoes') return
  const high = d.ankle + (d.knee - d.ankle) * (metal ? 0.92 : 0.66)
  const shaft = [legRing(d, 0.045, x * 1.055, 0.052, 0.056, 0.054), legRing(d, calf, x * 1.025, 0.059, 0.058, 0.064), legRing(d, high, x * 1.01, metal ? 0.058 : 0.062)]
  right(loft(shaft, { seg, bottom: false, top: m.fine }), BONE.shinR, { ramp: boots, mat: bootMat })
  const cuff = spec.trim || boots
  right(loft([legRing(d, high - 0.022, x * 1.012, 0.068), legRing(d, high + 0.008, x * 1.01, 0.066)], { seg, bottom: false, top: false }), BONE.shinR, { ramp: cuff, mat: matOf(cuff, bootMat), two: m.fine, inner: 0.6 })
  if (!metal) {
    // Two buckles down the boot
    if (m.fine || spec.buckles) for (const y of [high - 0.06, high - 0.105]) right(move(box(0.026, 0.016, 0.012), x * 1.04, y, 0.061 * d.limb), BONE.shinR, { ramp: 'gold', mat: MAT.gold, line: 0.5 })
  } else {
    // Poleyns over the knees and a ridge down the greave
    const knee = spec.knee || boots
    right(move(ball(0.046 * d.limb, 0.048, 0.04 * d.limb, { seg, rows: m.fine ? 5 : 3 }), x * 1.01, d.knee + 0.006, 0.036 * d.limb), BONE.shinR, { ramp: knee, mat: matOf(knee, MAT.metal) })
    if (!m.fine) return
    right(move(ball(0.012, 0.014, 0.02, { seg: 6, rows: 3 }), x * 1.01, d.knee + 0.006, 0.07 * d.limb), BONE.shinR, { ramp: spec.trim || 'gold', mat: MAT.gold, line: 0.5 })
    right(tube([[x * 1.05, high - 0.03, 0.058 * d.limb], [x * 1.055, calf - 0.02, 0.063 * d.limb], [x * 1.06, 0.06, 0.056 * d.limb]], 0.008, { seg: 4 }), BONE.shinR, { ramp: spec.trim || boots, mat: MAT.metal, line: 0 })
  }
}

/* ── Arms and hands ── */

const armRing = (d, y, x, a, b = a, bk = a, n = 2.1) => ({ y, x, a: a * d.limb, b: b * d.limb, bk: bk * d.limb, n })

/** A mitten of a hand, its thumb and, close up, its fingers. */
function hand(m, ramp, mat) {
  const d = m.d, seg = m.fine ? m.seg.small + 2 : m.seg.small, k = Math.min(1.25, d.limb ** 0.5)
  const x = d.wx + 0.003, y = d.wy
  const ring = (dy, a, b) => ({ y: y + dy * k, x, a: a * k, b: b * k, bk: b * k, n: 2.4 })
  const palm = [ring(-0.088, 0.017, 0.028), ring(-0.064, 0.027, 0.041), ring(-0.032, 0.031, 0.042), ring(0.006, 0.027, 0.032)]
  if (!m.fine) palm.splice(1, 2, ring(-0.05, 0.03, 0.043))
  const bone = BONE.foreR
  m.add(loft([...dome(palm[0], 0.016 * k, 1, -1), ...palm], { seg, top: false }), { bone, ramp, mat, mirror: true })
  if (m.fine) {
    m.add(tube([[x - 0.016 * k, y - 0.018 * k, 0.026 * k], [x - 0.022 * k, y - 0.045 * k, 0.047 * k], [x - 0.022 * k, y - 0.066 * k, 0.045 * k]], [0.015 * k, 0.012 * k, 0.009 * k], { seg: m.seg.small, caps: 'end' }),
      { bone, ramp, mat, mirror: true, line: 0.7 })
    for (const [i, z] of [[0, -0.027], [1, -0.009], [2, 0.009], [3, 0.027]]) {
      const long = i === 0 ? 0.022 : 0.032
      m.add(tube([[x, y - 0.08 * k, z * k], [x - 0.008 * k, y - (0.08 + long) * k, z * k]], [0.0092 * k, 0.0078 * k], { seg: m.seg.small, caps: 'end' }), { bone, ramp, mat, mirror: true, line: 0.45 })
    }
  }
}

/**
 * Upper arms, forearms and hands. arms: { kind: 'sleeve'|'wide'|'plate'|'bare'|'bracer'|'wraps', ramp,
 * glove: ramp (bare hands when none), cuff: ramp }
 */
export function arms(m, spec) {
  const d = m.d, seg = m.seg.limb
  const kind = spec.kind || 'sleeve'
  const skin = spec.skin
  const bare = kind === 'bare' || kind === 'wraps'
  const ramp = bare ? skin : spec.ramp
  const mat = bare ? MAT.skin : kind === 'plate' ? MAT.metal : matOf(ramp)
  const right = (g, bone, o) => m.add(g, { bone, mirror: true, ...o })
  const big = kind === 'plate' ? 1.12 : 1
  const midX = (d.sx + d.ex) / 2, midY = (d.shoulder + d.ey) / 2
  const upper = [armRing(d, d.ey, d.ex, 0.042 * big), armRing(d, midY, midX, 0.05 * big, 0.052 * big), armRing(d, d.shoulder - 0.006, d.sx, 0.056 * big, 0.058 * big)]
  const under = (rings) => (m.fine ? rings : [])
  right(loft([...under(dome(upper[0], 0.026, 1, -1)), ...upper, ...dome(upper[2], 0.038, 2)], { seg, bottom: m.fine }), BONE.armR, { ramp, mat })

  const wristX = d.wx, y = d.wy
  if (kind === 'wide') {
    // The wide sleeve of a robe, open at the wrist, its inside closed a little way up: a hand held out
    // showed the dark of the whole sleeve round it, like a hole
    const sleeve = [armRing(d, y - 0.012, wristX + 0.004, 0.064, 0.072, 0.072), armRing(d, y + 0.06, wristX - 0.001, 0.054, 0.062, 0.062), armRing(d, d.ey - 0.02, d.ex, 0.046, 0.05, 0.05), armRing(d, d.ey + 0.012, d.ex, 0.04)]
    right(loft(sleeve, { seg, bottom: false }), BONE.foreR, { ramp, mat, two: true, inner: 0.78 })
    right(loft([armRing(d, y + 0.012, wristX + 0.002, 0.001), armRing(d, y + 0.014, wristX + 0.002, 0.058, 0.066, 0.066)], { seg, bottom: false, top: false }), BONE.foreR, { ramp, mat, line: 0, shade: 0.8 })
    const cuff = spec.cuff || ramp
    right(loft([armRing(d, y - 0.016, wristX + 0.004, 0.069, 0.077, 0.077), armRing(d, y + 0.014, wristX + 0.002, 0.063, 0.071, 0.071)], { seg, bottom: false, top: false }), BONE.foreR, { ramp: cuff, mat: matOf(cuff), two: m.fine, inner: 0.78, line: 0.4 })
  } else {
    const fore = [armRing(d, y - 0.004, wristX, 0.033 * big), armRing(d, y + (d.ey - y) * 0.6, lerp(wristX, d.ex, 0.6), 0.046 * big, 0.048 * big), armRing(d, d.ey, d.ex, 0.042 * big)]
    right(loft([...under(dome(fore[0], 0.018, 1, -1)), ...fore, ...dome(fore[2], 0.026, 1)], { seg, bottom: m.fine }), BONE.foreR, { ramp, mat, shade: 0.96 })
    if (kind === 'plate' || kind === 'bracer') {
      const b = kind === 'plate' ? ramp : spec.cuff || 'leather'
      right(loft([armRing(d, y + 0.004, wristX, 0.048), armRing(d, y + 0.032, wristX, 0.043), armRing(d, y + 0.11, lerp(wristX, d.ex, 0.7), 0.054), armRing(d, y + 0.122, lerp(wristX, d.ex, 0.78), 0.05)], { seg, bottom: false, top: false }),
        BONE.foreR, { ramp: b, mat: matOf(b, MAT.leather), two: m.fine, inner: 0.5 })
      if (kind === 'plate') right(move(ball(0.036 * d.limb, 0.04, 0.036 * d.limb, { seg, rows: m.fine ? 5 : 3 }), d.ex + 0.01, d.ey, -0.012), BONE.foreR, { ramp: b, mat: MAT.metal })
    } else if (spec.cuff) {
      right(loft([armRing(d, y + 0.002, wristX, 0.042), armRing(d, y + 0.03, wristX, 0.044)], { seg, bottom: false, top: false }), BONE.foreR, { ramp: spec.cuff, mat: matOf(spec.cuff), two: m.fine })
    }
    if (kind === 'wraps' || spec.wraps) {
      const wrap = spec.wraps || 'bone'
      for (let i = 0; i < 3; i++) {
        const a = y + 0.008 + i * 0.038
        right(loft([armRing(d, a, lerp(wristX, d.ex, i * 0.2), 0.038 + i * 0.004), armRing(d, a + 0.022, lerp(wristX, d.ex, i * 0.2 + 0.1), 0.042 + i * 0.004)], { seg, bottom: false, top: false }), BONE.foreR, { ramp: wrap, mat: MAT.cloth, two: m.fine, line: 0.6, shade: i % 2 ? 0.84 : 1 })
      }
    }
  }
  const glove = spec.glove || skin
  hand(m, glove, spec.glove ? (kind === 'plate' ? MAT.metal : MAT.leather) : MAT.skin)
}

/* ── Shoulder pieces ── */

/** only: one side alone (-1 or 1), for who wears a single piece */
export function shoulders(m, kind, ramp, trim, only = 0) {
  const d = m.d, seg = m.seg.limb + 2
  const x = d.sx + 0.016, y = d.shoulder
  const right = (g, o) => m.add(only < 0 ? mirrorX(g) : g, { bone: only < 0 ? BONE.armL : BONE.armR, mirror: !only, ramp, mat: matOf(ramp, MAT.leather), prop: !!only, ...o })
  const cup = (a, b, h, lift) => {
    const r = { y: y + lift, x, a, b, bk: b, n: 2.1 }
    return turn(loft([{ ...r, y: r.y - 0.012, a: a * 1.02, b: b * 1.02, bk: b * 1.02 }, ...dome(r, h, 3)], { seg, bottom: false }), 'z', -0.32, [x, y + lift, 0])
  }
  if (kind === 'plates' || kind === 'spikes' || kind === 'pads') {
    const k = kind === 'pads' ? 0.82 : 1.06
    const s = d.limb ** 0.5
    right(cup(0.082 * k * s, 0.09 * k * s, 0.066 * k, 0.006), { two: m.fine, inner: 0.5 })
    if (kind !== 'pads') right(turn(loft([{ y: y - 0.064, x: x + 0.012, a: 0.066 * s, b: 0.076 * s, bk: 0.076 * s }, { y: y - 0.022, x: x + 0.006, a: 0.078 * s, b: 0.088 * s, bk: 0.088 * s }], { seg, bottom: false, top: false }), 'z', -0.3, [x, y, 0]), { two: m.fine, inner: 0.5, shade: 0.9 })
    const around = m.fine ? 12 : 6
    if (trim) right(turn(tube(Array.from({ length: around }, (_, i) => { const a = (i / around) * Math.PI * 2; return [x + Math.cos(a) * 0.084 * k * s, y - 0.004, Math.sin(a) * 0.092 * k * s] }), 0.008, { seg: 4, closed: true }), 'z', -0.32, [x, y, 0]), { ramp: trim, mat: matOf(trim, MAT.gold), line: 0.5 })
  }
  if (kind === 'spikes') {
    for (const [dx, dz, lean] of [[0.04, 0, 0.55], [0.005, 0.045, 0.2], [0.005, -0.048, 0.2]]) {
      right(tube([[x + dx, y + 0.045, dz], [x + dx + lean * 0.06, y + 0.12, dz * 1.3]], [0.022, 0.002], { seg: 6, caps: false }), { ramp: trim === 'bone' || !trim ? 'bone' : trim, mat: MAT.bone })
    }
  }
  if (kind === 'skulls') {
    // As big as the shoulder under it, on a pad of hide: the arm ends in a shoulder, not in a tube
    const k = d.limb ** 0.6
    const c = [x + 0.012 * k, y + 0.03 * k, 0.022 * k]
    right(cup(0.074 * k, 0.082 * k, 0.042 * k, 0), { ramp: 'leather', mat: MAT.leather, two: m.fine, inner: 0.5 })
    right(move(ball(0.056 * k, 0.054 * k, 0.05 * k, { seg: 9, rows: 6 }), c[0], c[1], c[2]), { ramp: 'bone', mat: MAT.bone })
    right(move(ball(0.032 * k, 0.023 * k, 0.03 * k, { seg: 7, rows: 4 }), c[0], c[1] - 0.047 * k, c[2] + 0.02 * k), { ramp: 'bone', mat: MAT.bone, shade: 0.8 })
    for (const s of [-1, 1]) right(move(ball(0.015 * k, 0.015 * k, 0.008 * k, { seg: 6, rows: 3 }), c[0] + s * 0.02 * k, c[1] - 0.006 * k, c[2] + 0.048 * k), { ramp: 'night', line: 0, shade: 0.4 })
  }
  if (kind === 'ball') right(move(ball(0.07 * d.limb, 0.062, 0.072, { seg, rows: 6 }), x, y + 0.01, 0), {})
}

/** A fur mantle around the shoulders; smooth: a short cloak of cloth instead. */
export function mantle(m, ramp, { thick = 1, smooth = false } = {}) {
  const d = m.d, T = d.torso
  const ring = (y, a, b, bk) => ({ y, a: a * T * thick, b: b * thick, bk: bk * thick, n: 2.2, z: d.stoop })
  const g = loft([ring(d.shoulder - 0.09, 0.19, 0.12, 0.13), ring(d.shoulder - 0.02, 0.228, 0.148, 0.15), ring(d.shoulder + 0.038, 0.17, 0.112, 0.12), ring(d.neck + 0.016, 0.078, 0.066, 0.072)], { seg: m.seg.torso + 6, bottom: false, top: false })
  const shag = warp(g, (x, y, z) => {
    const a = Math.atan2(z, Math.abs(x))
    const k = 1 + (smooth ? 0.03 * Math.cos(a * 10) : 0.085 * Math.cos(a * 17 + y * 90)) * (y < d.shoulder + 0.02 ? 1 : 0.35)
    return [x * k, y + 0.008 * Math.cos(a * 11), z * k]
  })
  m.add(shag, { bone: BONE.torso, ramp, mat: smooth ? matOf(ramp) : MAT.fur, two: true, inner: 0.45 })
}

/* ── Cloth below the waist ── */

/** A skirt, the hem of a tunic or of a robe: rings from the waist down, open, swinging with the legs. */
export function skirt(m, rings, ramp, { to, flare = 1, open = 0, jag = 0, trim = null, grow = 0.008, mat = matOf(ramp), shade = 1 } = {}) {
  const d = m.d, seg = m.seg.torso + 4
  const top = ringAt(rings, d.waist - 0.006)
  const at = (y) => {
    const k = Math.max(0, Math.min(1, (d.waist - y) / (d.waist - 0.04)))
    const hips = y > d.hip ? ringAt(rings, y) : null
    const a = Math.max(hips ? hips.a : 0, top.a + (0.205 * Math.max(1, d.torso * 0.92) * flare - top.a) * k)
    const b = Math.max(hips ? hips.b : 0, top.b + (0.158 * flare - top.b) * Math.sqrt(k))
    const bk = Math.max(hips ? hips.bk : 0, top.bk + (0.168 * flare - top.bk) * Math.sqrt(k))
    return { y, a: a + grow, b: b + grow, bk: bk + grow, n: 2.25, z: top.z * (1 - k) }
  }
  const low = to ?? d.hip - 0.1
  const heights = [low]
  // Every row stands clear of a torn edge, or its points would cross it
  const clear = low + jag + 0.04
  for (let y = Math.max(clear + 0.02, d.knee); y < d.waist - 0.05; y += 0.12) heights.push(y)
  if (d.hip > clear && !heights.some(y => Math.abs(y - d.hip) < 0.05)) heights.push(d.hip)
  heights.push(d.waist - 0.006)
  heights.sort((a, b) => a - b)
  const list = heights.map(at)
  const arc = open ? [FRONT + open, FRONT + Math.PI * 2 - open] : null
  const g = loft(list, { seg, bottom: false, top: false, arc, jag })
  // Folds: the cloth ripples more towards the hem
  const folded = warp(g, (x, y, z) => {
    const k = Math.max(0, Math.min(1, (d.waist - y) / (d.waist - low)))
    const a = Math.atan2(z, Math.abs(x))
    const w = 1 + 0.052 * k * Math.cos(a * 12)
    return [x * w, y, z * w]
  })
  m.add(folded, { bone: BONE.hem, ramp, mat, two: !!(open || jag), inner: 0.4, shade })
  if (trim) {
    const hem = at(low + 0.008)
    const n = m.fine ? 28 : 16
    // From the front (past the opening) round to the back, on the right side
    const point = (i, half) => {
      const a = open ? FRONT - open - (i / half) * (Math.PI - open) : -FRONT + (i / n) * Math.PI * 2
      const k = Math.atan2(Math.sin(a), Math.abs(Math.cos(a)))
      const [x, y, z] = ringPoint(hem, a)
      const w = 1 + 0.052 * Math.cos(k * 12)
      return [x * w, y, z * w]
    }
    const opts = { bone: BONE.hem, ramp: trim, mat: matOf(trim), line: 0.6 }
    if (open) m.add(tube(Array.from({ length: n / 2 + 1 }, (_, i) => point(i, n / 2)), 0.011, { seg: 5 }), { ...opts, mirror: true })
    else m.add(tube(Array.from({ length: n }, (_, i) => point(i)), 0.011, { seg: 5, closed: true, keep: true }), opts)
  }
  return at
}

/** Two strips of trim down the front, from the collar to the hem. */
export function stole(m, rings, lower, ramp, { x = 0.033, to = 0.1, wide = 0.024 } = {}) {
  const d = m.d
  const front = (y, at) => (y > d.waist - 0.006 || !lower ? chestZ(rings, y, at) : ringFront(lower(y), at))
  const strip = (y0, y1, bone) => sheet((u, v) => {
    const y = y0 + (y1 - y0) * v
    const s = x + (u - 0.5) * wide
    return [s, y, front(y, s) + 0.011]
  }, 1, 6)
  m.add(strip(d.waist - 0.006, d.shoulder + 0.016), { bone: BONE.torso, ramp, mat: matOf(ramp), mirror: true, line: 0 })
  if (lower) m.add(strip(to, d.waist - 0.006), { bone: BONE.hem, ramp, mat: matOf(ramp), mirror: true, line: 0 })
}

/** A flat panel over the front (or the back) from the chest down: aprons and tabards. */
export function panel(m, rings, ramp, { top, bottom, wide = 0.1, back = false, lower = null, bone = BONE.torso, out = 0.013, flare = 0.12 } = {}) {
  const d = m.d
  const z = (y, x) => {
    if (y >= d.waist - 0.006 || !lower) return back ? backZ(rings, y, x) - out : chestZ(rings, Math.max(y, d.hip + 0.01), x) + out + (y < d.hip + 0.01 ? (d.hip + 0.01 - y) * 0.16 : 0)
    return back ? ringBack(lower(y), x) - out : ringFront(lower(y), x) + out
  }
  const g = sheet((u, v) => {
    const y = bottom + (top - bottom) * v
    const s = (back ? 0.5 - u : u - 0.5) * wide * 2 * (1 + flare * (1 - v))
    return [s, y, z(y, s)]
  }, 6, 8)
  // One face: its back lies against the body
  m.add(g, { bone, ramp, mat: matOf(ramp) })
}

/** A cape from the shoulders, folded, lined with another colour. */
export function cape(m, rings, ramp, { lining = ramp, to = 0.1, wide = 1, jag = 0, lower = null } = {}) {
  const d = m.d
  const top = d.shoulder + 0.028
  const g = sheet((u, v) => {
    const s = 1 - 2 * u
    const y = to + (top - to) * v + (jag && v === 0 ? (Math.round(Math.abs(u - 0.5) * 12) % 2) * jag : 0)
    const half = lerp(0.215, 0.128, v) * d.torso * wide
    const x = s * half
    const body = backZ(rings, Math.max(d.hip + 0.02, Math.min(d.shoulder, y)), 0)
    // Below the waist it hangs clear of the tunic or robe, which flares and came through it
    const behind = lower && y < d.waist ? Math.min(body, ringBack(lower(y), x)) : body
    const z = behind - 0.022 - 0.04 * (1 - v) + s * s * 0.075 - 0.016 * Math.cos(s * 10) * (1 - v * 0.6)
    return [x, y, z]
  }, 12, 7)
  m.add(g, { bone: BONE.cape, ramp, mat: MAT.cloth, two: true, inner: 0.6, lining })
}

/** A tall pointed collar behind the neck (vampires and their kind): ramp outside, lining within. */
export function highCollar(m, ramp, lining, { high = 1 } = {}) {
  const d = m.d
  const g = sheet((s, v) => {
    const u = 1 - s // the outer face looks back, so that the ink shows from the front
    const base = [0.045 + 0.09 * u, d.shoulder + 0.01 - 0.012 * u, -0.075 + 0.075 * u]
    const tip = [0.07 + 0.13 * u + 0.03 * u * u, d.neck + (0.05 + 0.19 * Math.sin(u * 2.4)) * high, -0.12 + 0.07 * u]
    return [lerp(base[0], tip[0], v), lerp(base[1], tip[1], v), lerp(base[2], tip[2], v) - 0.02 * Math.sin(v * Math.PI)]
  }, 6, 3)
  m.add(g, { bone: BONE.torso, ramp, mat: MAT.cloth, two: true, inner: 1, lining, mirror: true })
}

/** Bandages or rags around the torso, band over band. */
export function bandages(m, rings, ramp, { from, to } = {}) {
  const d = m.d
  const low = from ?? d.hip + 0.02, high = to ?? d.shoulder + 0.02
  const n = 7
  for (let i = 0; i < n; i++) {
    const y = low + ((high - low) * i) / n, h = (high - low) / n
    const tilt = i % 2 ? 0.05 : -0.05
    const g = warp(band(rings, y, y + h * 0.86, 0.007 + (i % 3) * 0.002, m.seg.torso), (x, yy, z) => [x, yy + x * tilt, z])
    m.add(g, { bone: BONE.torso, ramp, mat: MAT.cloth, two: true, line: 0.5, shade: [1, 0.82, 0.92][i % 3], prop: true })
  }
}

/** Wings of long feathers, spread from the back. */
export function wings(m, ramp, { tips = ramp, size = 1 } = {}) {
  const d = m.d
  const root = [0.06, d.shoulder - 0.04, -0.11 * Math.sqrt(d.torso)]
  const feather = (len, w) => prism([[0, -w * 0.5], [len * 0.7, -w * 0.62], [len, 0], [len * 0.72, w * 0.45], [0.02, w * 0.5]], 0.01)
  const rows = [[0.3, 1.18, 0.075, 0], [0.36, 0.86, 0.075, 1], [0.34, 0.55, 0.07, 2], [0.3, 0.22, 0.064, 3], [0.25, -0.12, 0.056, 4], [0.19, -0.45, 0.05, 5]]
  for (const [len, angle, w, i] of rows) {
    const g = move(turn(feather(len * size, w * size), 'z', angle), root[0], root[1], root[2] - i * 0.006)
    m.add(turn(g, 'y', 0.28, root), { bone: BONE.wingR, ramp: i % 2 ? ramp : tips, mat: MAT.plain, mirror: true, shade: 1 - i * 0.05 })
  }
  // The arm of the wing, over the roots of the feathers
  m.add(turn(tube([root, [root[0] + 0.07 * size, root[1] + 0.14 * size, root[2] + 0.008], [root[0] + 0.14 * size, root[1] + 0.25 * size, root[2]]], [0.028, 0.02, 0.008], { seg: m.seg.small }), 'y', 0.28, root),
    { bone: BONE.wingR, ramp, mat: MAT.plain, mirror: true })
}

/** A tail with a spade at its end, from the base of the back. */
export function tail(m, ramp, tip = ramp) {
  const d = m.d
  const pts = [[0.0, d.hip + 0.02, -0.07], [0.02, d.hip - 0.07, -0.16], [0.09, d.hip - 0.19, -0.2], [0.19, d.hip - 0.19, -0.17], [0.25, d.hip - 0.08, -0.12], [0.26, d.hip + 0.0, -0.09]]
  m.add(tube(pts, [0.03, 0.024, 0.019, 0.015, 0.012, 0.01], { seg: m.seg.small }), { bone: BONE.tail, ramp, mat: MAT.skin, prop: true })
  const spade = prism([[0, -0.005], [0.04, 0.02], [0, 0.085], [-0.04, 0.02]], 0.014)
  m.add(move(turn(spade, 'z', -0.2), 0.262, d.hip - 0.004, -0.09), { bone: BONE.tail, ramp: tip, mat: MAT.skin, prop: true })
}

/**
 * The stone plinth the figure stands on: a low chamfered disc, its top at y = 0, with a ring of
 * runes cut into it (lit dimly in the side's colour by the shader) and the figure's own shadow.
 */
export function plinth(m, { scale = 1 } = {}) {
  const seg = m.fine ? 24 : 12
  const ring = (y, r) => ({ y, a: r * scale, b: r * scale, bk: r * scale, n: 2 })
  const stone = loft([ring(-0.062, 0.245), ring(-0.05, 0.258), ring(-0.016, 0.254), ring(-0.004, 0.238)], { seg, bottom: false, top: false, exact: true })
  m.add(stone, { bone: BONE.base, ramp: 'stone', mat: MAT.stone, line: 0.9, prop: true, shade: 0.6 })
  // The top: darker towards the middle, where the figure stands
  const top = piece()
  const rows = m.fine ? [0, 0.11, 0.19, 0.238] : [0, 0.17, 0.238]
  for (const r of rows) {
    for (let j = 0; j <= seg; j++) {
      const a = (j / seg) * Math.PI * 2
      vertex(top, Math.cos(a) * r * scale, -0.004 + (r < 0.238 ? 0.004 : 0), -Math.sin(a) * r * scale, (j / seg) * 6.28 * r, r)
    }
  }
  for (let i = 0; i + 1 < rows.length; i++) {
    const at = (row, j) => row * (seg + 1) + j
    for (let j = 0; j < seg; j++) top.t.push(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j), at(i + 1, j + 1), at(i, j + 1))
  }
  m.add(top, { bone: BONE.base, ramp: 'stone', mat: MAT.stone, line: 0, prop: true, shade: (x, y, z) => 0.34 + 0.36 * Math.min(1, Math.hypot(x, z) / (0.2 * scale)) })
  const runes = sheet((u, v) => {
    const a = u * Math.PI * 2, r = (0.224 - 0.036 * v) * scale
    return [Math.cos(a) * r, 0.0025, -Math.sin(a) * r]
  }, seg, 1, true, true)
  for (let i = 0; i < runes.uv.length; i += 2) { runes.uv[i] = runes.uv[i] / 0.3; runes.uv[i + 1] = runes.uv[i + 1] / 0.3 }
  m.add(runes, { bone: BONE.base, ramp: 'stone', mat: MAT.rune, line: 0, prop: true })
}
