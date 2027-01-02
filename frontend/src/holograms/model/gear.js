/*
 * What the figures hold and carry. Each thing is made where it will be seen, around the hand posed at
 * the figure's rest, and then taken back to the arm's own frame (armUnpose): it hangs from the
 * forearm and follows every gesture. What goes on the back or on the plinth is a prop of the torso
 * or of the base.
 */
import { aim, ball, box, loft, move, prism, sheet, tube, turn, warp } from './loft.js'
import { BONE, armPose, armUnpose } from './rig.js'
import { warBow } from './bows.js'
import { bulwark } from './bulwark.js'
import { CROZIERS } from './chapel.js'
import { HARPS } from './strings.js'
import { MAT } from './palette.js'
import { matOf } from './parts.js'

const TAU = Math.PI * 2
const lerp = (a, b, k) => a + (b - a) * k
const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l] }
const at = (p, dir, k) => [p[0] + dir[0] * k, p[1] + dir[1] * k, p[2] + dir[2] * k]

/* The rest of each arm when holding each thing: [forward, out, elbow], and how free it stays */
export const HOLD = {
  idle: { angles: [0.04, 0.12, 0.2] },
  fists: { angles: [0.1, 0.17, 0.45] },
  sword: { angles: [0.2, 0.18, 1.0] },
  greatsword: { angles: [0.15, 0.18, 1.1] },
  dagger: { angles: [0.25, 0.12, 1.2] },
  spear: { angles: [0.15, 0.22, 0.9], free: 0.45 },
  staff: { angles: [0.18, 0.22, 0.95], free: 0.45 },
  neck: { angles: [0.6, 0.45, 1.6], free: 0.45 }, // that of an instrument, at the height of the chest
  banner: { angles: [0.15, 0.24, 0.9], free: 0.45 },
  bow: { angles: [0.2, 0.12, 1.2] },
  arrow: { angles: [0.05, 0.18, 0.35] },
  crossbow: { angles: [0.3, -0.12, 1.35], free: 0.6 },
  shield: { angles: [0.25, 0.14, 1.1], free: 0.7 },
  book: { angles: [0.35, 0.0, 1.35], free: 0.6 },
  pot: { angles: [0.3, -0.12, 1.25], free: 0.6 },
  chalice: { angles: [0.35, -0.14, 1.45], free: 0.6 },
  cup: { angles: [0.3, 0.1, 1.4] },
  orb: { angles: [0.35, 0.14, 1.45] },
  lantern: { angles: [0.2, 0.28, 1.0], free: 0.6 },
  candle: { angles: [0.3, 0.08, 1.5], free: 0.6 },
  shoulder: { angles: [0.35, 0.3, 2.25], free: 0.5 },
  mace: { angles: [0.2, 0.2, 1.0] },
  axe: { angles: [0.2, 0.2, 1.1] },
  bone: { angles: [0.3, -0.18, 1.3], free: 0.6 },
  sack: { angles: [0.15, 0.36, 1.6], free: 0.6 },
  horn: { angles: [0.6, 0.02, 1.7], free: 0.6 },
  bomb: { angles: [0.35, 0.14, 1.4] },
  sling: { angles: [0.45, 0.1, 1.5] },
  map: { angles: [0.4, 0.02, 1.45], free: 0.7 },
  cards: { angles: [0.4, 0.0, 1.5], free: 0.7 },
  quill: { angles: [0.5, -0.1, 1.6], free: 0.7 },
  pouch: { angles: [0.2, 0.14, 0.9] },
  censer: { angles: [0.3, 0.24, 1.2] },
  cane: { angles: [0.15, 0.2, 0.7], free: 0.45 },
  flame: { angles: [0.35, 0.34, 1.4] },
  bolt: { angles: [0.45, 0.32, 0.7] },
  point: { angles: [0.55, 0.08, 2.0], free: 0.7 },
  raised: { angles: [0.45, 0.55, 1.9], free: 0.7 },
  pray: { angles: [0.45, -0.34, 1.75], free: 0.45 },
  // Both hands on one thing: round something big, or cupping something small
  hug: { angles: [0.35, -0.2, 1.4], free: 0.55 },
  cupped: { angles: [0.35, -0.34, 1.48], free: 0.55 },
  hip: { angles: [0.1, 0.23, 1.15], free: 0.6 },
  blow: { angles: [0.95, -0.2, 1.9], free: 0.3 },
}

export const handAt = (d, side, angles) => armPose([side * (d.wx + 0.003), d.wy - 0.045, 0.004], side, true, d, angles)

/* Where a thing is: at the hand, or between the two hands when both hold it (o.both) */
const hold = (m, side, angles, o) => {
  const h = handAt(m.d, side, angles)
  if (!o?.both) return h
  const other = handAt(m.d, -side, angles)
  return [(h[0] + other[0]) / 2, (h[1] + other[1]) / 2, Math.max(h[2], other[2]) + 0.005]
}

/** Adds pieces made around the posed hand to its forearm. */
export function holder(m, side, angles) {
  const bone = side > 0 ? BONE.foreR : BONE.foreL
  return (g, o) => m.add(warp(g, (x, y, z) => armUnpose([x, y, z], side, true, m.d, angles)), { bone, prop: true, ...o })
}

const onTorso = (m) => (g, o) => m.add(g, { bone: BONE.torso, prop: true, ...o })
const onBase = (m) => (g, o) => m.add(g, { bone: BONE.base, prop: true, ...o })

/* ── Small shapes ── */
const rod = (a, b, r, seg = 6) => tube([a, b], r, { seg })
const ringTube = (c, r, t, { plane = 'xz', seg = 12, flat = 1 } = {}) => tube(Array.from({ length: seg }, (_, i) => {
  const a = (i / seg) * TAU
  const u = Math.cos(a) * r, v = Math.sin(a) * r
  return plane === 'xz' ? [c[0] + u, c[1], c[2] + v] : plane === 'xy' ? [c[0] + u, c[1] + v, c[2]] : [c[0], c[1] + u, c[2] + v]
}), t, { seg: 4, closed: true, flat })
const star = (r, n = 5, inner = 0.45) => Array.from({ length: n * 2 }, (_, i) => {
  const a = (i / (n * 2)) * TAU + Math.PI / 2, q = i % 2 ? r * inner : r
  return [Math.cos(a) * q, Math.sin(a) * q]
})
const solid = (rings, seg = 10) => loft(rings.map(([y, a, b = a]) => ({ y, a, b, bk: b })), { seg })
const facing = (g) => turn(g, 'x', Math.PI / 2) // a piece built along +y turned to look at +z
const disc = (r, depth, seg = 16) => facing(loft([{ y: 0, a: r, b: r, bk: r }, { y: depth, a: r * 0.93, b: r * 0.93, bk: r * 0.93 }, { y: depth * 1.3, a: r * 0.4, b: r * 0.4, bk: r * 0.4 }, { y: depth * 1.35, a: 0, b: 0, bk: 0 }], { seg, top: false }))

/* A flag or pennant: a sheet hanging from a line, rippling; two faces */
function cloth(x0, x1, top, drop, z, { wave = 0.02, point = 0 } = {}) {
  return sheet((u, v) => {
    const x = lerp(x0, x1, u)
    const bottom = top - drop - point * (1 - Math.abs(u * 2 - 1))
    return [x, lerp(bottom, top, v), z + wave * Math.sin(u * 5 + v * 2.4) * (1 - v * 0.6)]
  }, 8, 5)
}

/**
 * The hand closed round what it holds: four fingers across the front of it, the thumb over them and the back of the
 * gauntlet behind. h: where the hand is; u: along what it holds. ramp: of what the gauntlet is made.
 */
export function fist(add, h, u, side, ramp = 'steel', r = 0.02) {
  const o = { ramp, mat: matOf(ramp, MAT.metal) }, ahead = unit([-u[0] * u[2], -u[1] * u[2], 1 - u[2] * u[2]]), out = [u[1] * ahead[2] - u[2] * ahead[1], u[2] * ahead[0] - u[0] * ahead[2], u[0] * ahead[1] - u[1] * ahead[0]]
  const spot = (a, far, up) => h.map((c, i) => c + (ahead[i] * Math.cos(a) + out[i] * side * Math.sin(a)) * far + u[i] * up)
  for (let i = 0; i < 4; i++) {
    const far = r + 0.017 - Math.abs(i - 1.3) * 0.0015, up = 0.039 - i * 0.026
    add(tube([2.5, 1.7, 0.9, 0.1, -0.7, -1.5].map(a => spot(a, far, up)), [0.013, 0.0155, 0.0145, 0.0155, 0.014, 0.01], { seg: 6 }), { ...o, line: 0.6 })
  }
  add(tube([[-2.4, 0.024], [-1.3, 0.036], [-0.4, 0.044], [0.3, 0.046]].map(([a, up]) => spot(a, r + 0.021, up)), [0.018, 0.0165, 0.015, 0.009], { seg: 6 }), { ...o, line: 0.6 })
  add(move(ball(0.04, 0.052, 0.036, { seg: 10, rows: 6 }), ...spot(2.7, 0.03, 0)), o)
}

/* ── Blades and polearms ── */
function sword(m, side, angles, { blade = 'steel', guard = 'gold', grip = 'leather', len = 0.44, wide = 0.042, dir = [0.1, 1, 0.22], glow = false, held = null } = {}) {
  const add = holder(m, side, angles)
  const h = handAt(m.d, side, angles), u = unit([side * dir[0], dir[1], dir[2]])
  const shape = [[-wide / 2, 0], [wide / 2, 0], [wide * 0.4, len * 0.84], [0, len], [-wide * 0.4, len * 0.84]]
  add(aim(prism(shape, 0.008, { ridge: 0.007 }), u, at(h, u, 0.055)), { ramp: blade, mat: glow ? MAT.glow : MAT.metal })
  add(aim(box(wide * 2.9, 0.022, 0.034), u, at(h, u, 0.05)), { ramp: guard, mat: MAT.gold })
  add(rod(at(h, u, -0.055), at(h, u, 0.045), 0.015), { ramp: grip, mat: MAT.leather })
  add(move(ball(0.022, 0.022, 0.022, { seg: 8, rows: 4 }), ...at(h, u, -0.07)), { ramp: guard, mat: MAT.gold })
  if (held) fist(add, h, u, side, held)
}

/* A long shaft through the hand from near the ground up to `top` */
function shaft(add, h, top, { ramp = 'brown', r = 0.014, from = 0.02, lean = [0.02, 1, 0.03], side = 1 } = {}) {
  const u = unit([side * lean[0], lean[1], lean[2]])
  const low = at(h, u, (from - h[1]) / u[1]), high = at(h, u, (top - h[1]) / u[1])
  add(rod(low, high, r), { ramp, mat: matOf(ramp, MAT.wood) })
  return { u, low, high }
}

function spear(m, side, angles, { wood = 'brown', head = 'steel', top = 1.42, tassel = null, kind = 'leaf' } = {}) {
  const add = holder(m, side, angles)
  const h = handAt(m.d, side, angles)
  const { u, high, low } = shaft(add, h, top, { ramp: wood, side })
  add(aim(solid([[0, 0.02], [0.035, 0.016]], 8), u, at(low, u, -0.01)), { ramp: 'iron', mat: MAT.metal })
  if (kind === 'leaf') {
    add(aim(prism([[-0.012, 0], [0.012, 0], [0.038, 0.05], [0, 0.15], [-0.038, 0.05]], 0.008, { ridge: 0.008 }), u, high), { ramp: head, mat: MAT.metal })
    add(aim(solid([[0, 0.022], [0.03, 0.017]], 8), u, at(high, u, -0.02)), { ramp: 'gold', mat: MAT.gold, line: 0.5 })
  }
  if (tassel) add(aim(solid([[-0.07, 0.008], [-0.02, 0.03], [0.005, 0.016]], 8), u, at(high, u, -0.02)), { ramp: tassel, mat: MAT.hair })
  return { u, high }
}

const halberd = (m, side, angles, o = {}) => {
  const add = holder(m, side, angles)
  const { u, high } = spear(m, side, angles, { kind: 'none', top: 1.38, ...o })
  add(aim(prism([[0, -0.07], [0.09, -0.11], [0.105, 0], [0.085, 0.09], [0, 0.05]], 0.012), u, at(high, u, -0.06)), { ramp: 'steel', mat: MAT.metal })
  add(aim(prism([[-0.01, 0], [0.01, 0], [0, 0.14]], 0.008), u, high), { ramp: 'steel', mat: MAT.metal })
  add(aim(prism([[0, -0.02], [-0.06, 0.02], [0, 0.03]], 0.01), u, at(high, u, -0.05)), { ramp: 'steel', mat: MAT.metal })
}

function fork(m, side, angles, { metal = 'iron', wood = 'brown', top = 1.28, barbs = false } = {}) {
  const add = holder(m, side, angles)
  const h = handAt(m.d, side, angles)
  const { u, high } = shaft(add, h, top, { ramp: wood, side })
  const x = unit([1, 0, 0])
  add(aim(box(0.16, 0.024, 0.024), u, high), { ramp: metal, mat: MAT.metal })
  for (const dx of [-0.07, 0, 0.07]) {
    const base = at(high, x, dx)
    const tip = at(base, u, dx === 0 ? 0.18 : 0.15)
    add(tube([base, at(base, u, 0.08), tip], [0.01, 0.009, 0.002], { seg: 5 }), { ramp: metal, mat: MAT.metal, line: 0.7 })
    if (barbs) add(aim(prism([[0, 0], [0.026, -0.03], [0, -0.012]], 0.006), u, tip), { ramp: metal, mat: MAT.metal, line: 0.5 })
  }
}

function lance(m, side, angles, { wood = 'white', flag = 'crimson', top = 1.5 } = {}) {
  const add = holder(m, side, angles)
  const h = handAt(m.d, side, angles)
  const u = unit([side * 0.08, 1, 0.1])
  const low = at(h, u, -0.24), high = at(h, u, (top - h[1]) / u[1])
  add(tube([low, at(h, u, 0.05), high], [0.018, 0.024, 0.006], { seg: 7 }), { ramp: wood, mat: MAT.wood })
  add(aim(solid([[0, 0.055], [0.09, 0.022]], 10), u, at(h, u, 0.07)), { ramp: 'gold', mat: MAT.gold })
  add(aim(prism([[-0.01, 0], [0.01, 0], [0, 0.11]], 0.008, { ridge: 0.006 }), u, high), { ramp: 'steel', mat: MAT.metal })
  const tip = at(h, u, (top - 0.12 - h[1]) / u[1])
  add(sheet((a, b) => {
    const long = 0.2 * (1 - a)
    return [tip[0] + side * (0.012 + a * 0.13), tip[1] - 0.14 + a * 0.06 + b * (0.12 - a * 0.1), tip[2] + 0.02 * Math.sin(a * 6) - long * 0.04]
  }, 6, 2), { ramp: flag, mat: MAT.cloth, two: true, inner: 0.8 })
}

function scythe(m, side, angles, { wood = 'brown', blade = 'steel', top = 1.36 } = {}) {
  const add = holder(m, side, angles)
  const h = handAt(m.d, side, angles)
  const u = unit([side * 0.06, 1, 0.02])
  const low = at(h, u, (0.04 - h[1]) / u[1]), high = at(h, u, (top - h[1]) / u[1])
  add(tube([low, h, high], [0.014, 0.017, 0.015], { seg: 6 }), { ramp: wood, mat: MAT.wood })
  // The long crescent of the blade, reaching back over the head
  const curve = [[0, 0], [0.072, 0.04], [0.162, 0.04], [0.25, 0.002], [0.31, -0.082]]
  add(tube(curve.map(([x, y]) => [high[0] - x * side, high[1] + y, high[2]]), [0.034, 0.042, 0.035, 0.022, 0.002], { seg: 8, flat: 0.22, thin: [0, 0, 1] }), { ramp: blade, mat: MAT.metal })
  add(move(ball(0.027, 0.032, 0.027, { seg: 8, rows: 4 }), ...high), { ramp: 'iron', mat: MAT.metal })
}

function banner(m, side, angles, { wood = 'brown', flag = 'blood', emblem = 'gold', top = 1.56, cross = false } = {}) {
  const add = holder(m, side, angles)
  const h = handAt(m.d, side, angles)
  const { u, high } = shaft(add, h, top, { ramp: wood, side, r: 0.015, lean: [0.03, 1, 0.02] })
  const y = high[1] - 0.05, z = high[2] - 0.005
  const x0 = high[0] - 0.17, x1 = high[0] + 0.02
  add(rod([x0 - 0.02, y + 0.012, z], [x1 + 0.02, y + 0.012, z], 0.01), { ramp: wood, mat: MAT.wood })
  add(cloth(x0, x1, y, 0.3, z - 0.004, { point: 0.05 }), { ramp: flag, mat: MAT.cloth, two: true, inner: 0.7 })
  add(move(ball(0.022, 0.026, 0.022, { seg: 8, rows: 4 }), ...at(high, u, 0.03)), { ramp: 'gold', mat: MAT.gold })
  const cx = (x0 + x1) / 2, cy = y - 0.13
  if (cross) {
    add(move(box(0.026, 0.11, 0.008), cx, cy, z + 0.028), { ramp: emblem, mat: matOf(emblem), line: 0 })
    add(move(box(0.09, 0.026, 0.008), cx, cy + 0.02, z + 0.028), { ramp: emblem, mat: matOf(emblem), line: 0 })
  } else add(move(prism(star(0.042, 4, 0.35), 0.008), cx, cy, z + 0.028), { ramp: emblem, mat: matOf(emblem), line: 0 })
}

/* ── Staves ── */
function staff(m, side, angles, { wood = 'leather', head = 'orb', glow = 'glowViolet', metal = 'gold', top = 1.33, gnarl = true } = {}) {
  const add = holder(m, side, angles)
  const h = handAt(m.d, side, angles)
  const u = unit([side * 0.02, 1, 0.02])
  const low = at(h, u, (0.01 - h[1]) / u[1]), high = at(h, u, (top - h[1]) / u[1])
  const path = [0, 0.22, 0.42, 0.62, 0.8, 1].map((k, i) => {
    const p = [lerp(low[0], high[0], k), lerp(low[1], high[1], k), lerp(low[2], high[2], k)]
    if (gnarl) { p[0] += [0, 0.008, -0.006, 0.01, -0.008, 0][i]; p[2] += [0, -0.006, 0.008, -0.004, 0.006, 0][i] }
    return p
  })
  add(tube(path, [0.013, 0.016, 0.015, 0.017, 0.016, 0.02], { seg: 7 }), { ramp: wood, mat: matOf(wood, MAT.wood) })
  const c = [high[0], high[1] + 0.06, high[2]]
  if (head === 'orb' || head === 'ice') {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + 0.5, x = Math.cos(a), z = Math.sin(a)
      add(tube([[high[0], high[1] - 0.01, high[2]], [c[0] + x * 0.052, c[1] - 0.012, c[2] + z * 0.052], [c[0] + x * 0.03, c[1] + 0.05, c[2] + z * 0.03]], [0.014, 0.01, 0.003], { seg: 5 }), { ramp: head === 'ice' ? metal : wood, mat: matOf(head === 'ice' ? metal : wood, MAT.wood) })
    }
    if (head === 'orb') add(move(ball(0.042, 0.044, 0.042, { seg: 10, rows: 7 }), ...c), { ramp: glow, mat: MAT.glow, line: 0.6 })
    else {
      add(move(turn(solid([[-0.05, 0], [0, 0.03], [0.075, 0]], 5), 'y', 0.4), ...c), { ramp: glow, mat: MAT.glow, line: 0.7 })
      for (const s of [-1, 1]) add(move(turn(solid([[-0.02, 0], [0, 0.016], [0.05, 0]], 4), 'z', -s * 0.7), c[0] + s * 0.035, c[1] - 0.012, c[2]), { ramp: glow, mat: MAT.glow, line: 0.5 })
    }
  } else if (head === 'eclipse') {
    // Claws of shadow round a black sun: only its edge gives light
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + 0.3, x = Math.cos(a), z = Math.sin(a)
      add(tube([[high[0], high[1] - 0.03, high[2]], [c[0] + x * 0.085, c[1] - 0.02, c[2] + z * 0.085], [c[0] + x * 0.1, c[1] + 0.07, c[2] + z * 0.1], [c[0] + x * 0.05, c[1] + 0.17, c[2] + z * 0.05]], [0.017, 0.014, 0.011, 0.001], { seg: 5 }), { ramp: 'shade', mat: MAT.bone, line: 0.6 })
    }
    add(move(ball(0.05, 0.052, 0.05, { seg: 10, rows: 7 }), c[0], c[1] + 0.03, c[2]), { ramp: 'shade', mat: MAT.plain, line: 0.5, shade: 0.6 })
    for (const lean of [-0.5, 0.6]) add(move(turn(turn(tube(Array.from({ length: 18 }, (_, i) => [Math.cos((i / 18) * TAU) * 0.068, 0, Math.sin((i / 18) * TAU) * 0.068]), 0.008, { seg: 5, closed: true }), 'x', 1.2), 'y', lean), c[0], c[1] + 0.03, c[2]), { ramp: glow, mat: MAT.pulse, line: 0.3 })
  } else if (head === 'orrery') {
    // A moon that holds a star, and the ring of what goes round it
    const moon = Array.from({ length: 13 }, (_, i) => { const a = -Math.PI / 2 + ((i / 12) * 2 - 1) * 2.35; return [c[0] + Math.cos(a) * 0.092, c[1] + 0.05 + Math.sin(a) * 0.092, c[2]] })
    add(tube(moon, moon.map((_, i) => 0.002 + 0.02 * Math.sin((i / 12) * Math.PI)), { seg: 6 }), { ramp: metal, mat: MAT.gold })
    add(move(solid([[-0.055, 0], [0, 0.03], [0.085, 0]], 5), c[0], c[1] + 0.055, c[2]), { ramp: glow, mat: MAT.pulse, line: 0.6 })
    add(move(turn(tube(Array.from({ length: 20 }, (_, i) => [Math.cos((i / 20) * TAU) * 0.13, 0, Math.sin((i / 20) * TAU) * 0.13]), 0.005, { seg: 4, closed: true }), 'z', 0.45), c[0], c[1] + 0.05, c[2]), { ramp: metal, mat: MAT.gold, line: 0.3 })
    for (const [a, r, ramp] of [[0.5, 0.019, 'nebula'], [3.4, 0.014, 'frost']]) add(move(turn(move(ball(r, r, r, { seg: 7, rows: 5 }), Math.cos(a) * 0.13, 0, Math.sin(a) * 0.13), 'z', 0.45), c[0], c[1] + 0.05, c[2]), { ramp, mat: MAT.glow, line: 0.4 })
  } else if (head === 'brazier') {
    // A cage of iron with coals in it
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + 0.3, x = Math.cos(a), z = Math.sin(a)
      add(tube([[high[0], high[1] - 0.02, high[2]], [c[0] + x * 0.075, c[1] - 0.02, c[2] + z * 0.075], [c[0] + x * 0.088, c[1] + 0.05, c[2] + z * 0.088], [c[0] + x * 0.06, c[1] + 0.12, c[2] + z * 0.06]], [0.016, 0.013, 0.011, 0.002], { seg: 5 }), { ramp: 'soot', mat: MAT.metal })
    }
    add(move(ball(0.062, 0.045, 0.062, { seg: 9, rows: 6 }), c[0], c[1] + 0.012, c[2]), { ramp: glow, mat: MAT.pulse, line: 0.5 })
    for (const [x, z, tall, r] of [[0, 0, 0.2, 0.045], [0.032, 0.012, 0.13, 0.03], [-0.032, 0.01, 0.15, 0.03], [0.004, -0.035, 0.12, 0.028]]) add(move(solid([[0, r * 0.6], [tall * 0.25, r], [tall * 0.6, r * 0.5], [tall, 0]], 7), c[0] + x, c[1] + 0.02, c[2] + z), { ramp: glow, mat: MAT.pulse, line: 0.4 })
  } else if (head === 'skull') {
    add(move(ball(0.05, 0.048, 0.046, { seg: 10, rows: 7 }), c[0], c[1], c[2]), { ramp: 'bone', mat: MAT.bone })
    add(move(ball(0.028, 0.02, 0.028, { seg: 8, rows: 4 }), c[0], c[1] - 0.046, c[2] + 0.014), { ramp: 'bone', mat: MAT.bone, shade: 0.8 })
    for (const s of [-1, 1]) add(move(ball(0.012, 0.012, 0.008, { seg: 6, rows: 3 }), c[0] + s * 0.018, c[1] - 0.004, c[2] + 0.042), { ramp: glow, mat: MAT.glow, line: 0 })
    for (const s of [-1, 1]) add(tube([[c[0] + s * 0.03, c[1] + 0.025, c[2]], [c[0] + s * 0.062, c[1] + 0.05, c[2]], [c[0] + s * 0.07, c[1] + 0.09, c[2]]], [0.012, 0.008, 0.002], { seg: 5 }), { ramp: 'bone', mat: MAT.bone, line: 0.6 })
    for (const [dx, dy, r] of [[-0.02, 0.085, 0.022], [0.012, 0.125, 0.016], [-0.006, 0.16, 0.01]]) add(move(ball(r, r * 1.25, r, { seg: 7, rows: 4 }), c[0] + dx, c[1] + dy, c[2]), { ramp: glow, mat: MAT.glow, line: 0 })
  } else if (head === 'cross') {
    add(move(box(0.026, 0.15, 0.022), high[0], high[1] + 0.065, high[2]), { ramp: metal, mat: MAT.gold })
    add(move(box(0.095, 0.028, 0.022), high[0], high[1] + 0.09, high[2]), { ramp: metal, mat: MAT.gold })
    add(move(ball(0.022, 0.022, 0.016, { seg: 8, rows: 5 }), high[0], high[1] + 0.09, high[2] + 0.012), { ramp: glow, mat: MAT.glow, line: 0 })
  } else if (head === 'sun') {
    add(move(disc(0.052, 0.014), c[0], c[1], c[2] - 0.008), { ramp: metal, mat: MAT.gold })
    add(move(ball(0.026, 0.026, 0.02, { seg: 9, rows: 5 }), c[0], c[1], c[2] + 0.012), { ramp: glow, mat: MAT.glow, line: 0 })
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU
      add(tube([[c[0] + Math.cos(a) * 0.05, c[1] + Math.sin(a) * 0.05, c[2]], [c[0] + Math.cos(a) * 0.095, c[1] + Math.sin(a) * 0.095, c[2]]], [0.011, 0.002], { seg: 4 }), { ramp: metal, mat: MAT.gold, line: 0.5 })
    }
  }
  return high
}

/* ── Bows and the like ── */
function bow(m, side, angles, { wood = 'brown', string = 'bone', len = 0.66, arrow = false, look = null } = {}) {
  const add = holder(m, side, angles)
  const h = handAt(m.d, side, angles)
  if (look) { warBow(add, h, side, len * m.d.top / 1.27, look); return } // the ones of Dom Robinaldo
  const out = unit([side * 0.75, 0, 0.66])
  const k = len * m.d.top / 1.27
  const curve = (t) => {
    const bulge = 0.11 * (1 - t * t) - 0.11 + 0.025 * Math.max(0, Math.abs(t) - 0.82) * 5.5
    return [h[0] + out[0] * bulge, h[1] + t * k / 2, h[2] + out[2] * bulge]
  }
  const pts = [-1, -0.82, -0.55, -0.25, 0, 0.25, 0.55, 0.82, 1].map(curve)
  add(tube(pts, [0.006, 0.011, 0.015, 0.018, 0.022, 0.018, 0.015, 0.011, 0.006], { seg: 6, flat: 0.8 }), { ramp: wood, mat: matOf(wood, MAT.wood) })
  add(rod(curve(-0.96), curve(0.96), string === 'bone' ? 0.004 : 0.007, 4), { ramp: string, mat: string === 'bone' ? MAT.plain : MAT.pulse, line: 0 })
  add(rod([h[0], h[1] - 0.04, h[2]], [h[0], h[1] + 0.04, h[2]], 0.025, 8), { ramp: 'leather', mat: MAT.leather })
  if (arrow) arrowAt(add, [h[0] - out[0] * 0.08, h[1] + 0.035, h[2] - out[2] * 0.08], unit([out[0], 0.02, out[2]]), 0.42)
}

const lit = (ramp, other) => (/^(glow|fire)/.test(ramp) ? MAT.pulse : other) // an arrow of fire or of light
function arrowAt(add, tail, u, len, { fletch = 'crimson', head = 'steel' } = {}) {
  const tip = at(tail, u, len)
  add(rod(tail, tip, 0.0075, 5), { ramp: 'brown', mat: MAT.wood, line: 0.6 })
  add(aim(prism([[-0.022, 0], [0.022, 0], [0, 0.05]], 0.008), u, tip), { ramp: head, mat: lit(head, MAT.metal), line: 0.6 })
  for (const r of [0, Math.PI / 2]) add(aim(turn(prism([[0, 0], [0.026, 0.012], [0.024, 0.06], [0, 0.075]], 0.004), 'y', r), u, at(tail, u, 0.008)), { ramp: fletch, mat: lit(fletch, MAT.cloth), line: 0.4, two: false })
}

const arrow = (m, side, angles, o = {}) => {
  const add = holder(m, side, angles)
  const h = handAt(m.d, side, angles)
  const u = unit([side * 0.05, -1, 0.12])
  arrowAt(add, at(h, u, -0.12), u, o.len || 0.42, o)
}

function crossbow(m, side, angles, { wood = 'brown', metal = 'iron' } = {}) {
  const add = holder(m, side, angles)
  const h = handAt(m.d, side, angles)
  const fwd = unit([-side * 0.72, 0.12, 0.68])
  const c = at(h, fwd, 0.1)
  add(aim(box(0.05, 0.36, 0.045), fwd, c), { ramp: wood, mat: MAT.wood })
  add(aim(box(0.03, 0.07, 0.07), fwd, at(h, fwd, -0.02)), { ramp: wood, mat: MAT.wood })
  const nose = at(c, fwd, 0.17)
  const across = unit([fwd[2], 0, -fwd[0]])
  const limb = [-1, -0.6, 0, 0.6, 1].map(t => at(at(nose, across, t * 0.17), fwd, -Math.abs(t) * t * t * 0.07))
  add(tube(limb, [0.006, 0.012, 0.016, 0.012, 0.006], { seg: 6 }), { ramp: metal, mat: MAT.metal })
  add(rod(limb[0], at(nose, fwd, -0.11), 0.004, 4), { ramp: 'bone', line: 0 })
  add(rod(limb[4], at(nose, fwd, -0.11), 0.004, 4), { ramp: 'bone', line: 0 })
  add(rod(at(nose, fwd, -0.12), at(nose, fwd, 0.06), 0.007, 4), { ramp: 'brown', mat: MAT.wood, line: 0.5 })
  add(aim(prism([[-0.016, 0], [0.016, 0], [0, 0.04]], 0.008), fwd, at(nose, fwd, 0.06)), { ramp: 'steel', mat: MAT.metal })
}

/* ── Shields ── */
const greatShield = (m, side, angles, { look = 'plain' } = {}) => bulwark(holder(m, side, angles), handAt(m.d, side, angles), side, look)

const SHIELD_SHAPES = {
  kite: [[0, -0.24], [0.1, -0.08], [0.14, 0.1], [0.11, 0.18], [0.05, 0.2], [-0.05, 0.2], [-0.11, 0.18], [-0.14, 0.1], [-0.1, -0.08]],
  heater: [[0, -0.19], [0.09, -0.11], [0.13, 0.01], [0.135, 0.14], [-0.135, 0.14], [-0.13, 0.01], [-0.09, -0.11]],
  tower: [[-0.13, -0.3], [0.13, -0.3], [0.14, 0.18], [0.09, 0.23], [0, 0.25], [-0.09, 0.23], [-0.14, 0.18]],
  block: [[-0.13, -0.26], [0.13, -0.26], [0.15, -0.2], [0.15, 0.2], [0.13, 0.24], [-0.13, 0.24], [-0.15, 0.2], [-0.15, -0.2]],
}

function shield(m, side, angles, { kind = 'round', face = 'brown', rim = 'steel', emblem = null, size = 1, bands = null } = {}) {
  const add = holder(m, side, angles)
  const h = handAt(m.d, side, angles)
  const k = size * m.d.top / 1.27
  const c = [h[0] + side * 0.015, h[1] + 0.015 + (kind === 'tower' || kind === 'block' ? -0.04 : 0), h[2] + 0.05]
  const yaw = side * 0.32
  const place = (g) => move(turn(warp(g, (x, y, z) => [x, y, z - x * x * 1.2]), 'y', yaw), c[0], c[1], c[2])
  const faceMat = matOf(face, MAT.wood)
  let shape
  // The face is painted as seen from the front: planks run up it
  const flat = (g) => ({ ...g, uv: g.p.filter((_, i) => i % 3 !== 2), seams: [] })
  const paint = face === 'brown' ? 'planks' : undefined
  if (kind === 'round') {
    add(place(flat(disc(0.15 * k, 0.03 * k, 18))), { ramp: face, mat: faceMat, paint })
    add(place(ringTube([0, 0, 0.012], 0.148 * k, 0.016 * k, { plane: 'xy', seg: 20 })), { ramp: rim, mat: matOf(rim, MAT.metal) })
  } else {
    shape = SHIELD_SHAPES[kind].map(([x, y]) => [x * k, y * k])
    add(place(flat(move(prism(shape, 0.03), 0, 0, 0.012))), { ramp: face, mat: faceMat, paint })
    add(place(tube(shape.map(([x, y]) => [x, y, 0.03]), 0.013 * k, { seg: 5, closed: true })), { ramp: rim, mat: matOf(rim, MAT.metal) })
  }
  const front = kind === 'round' ? 0.045 * k : 0.034
  if (bands) for (const y of [-0.13, 0.11]) add(place(move(box(0.29 * k, 0.026 * k, 0.012), 0, y * k, front - 0.004)), { ramp: bands, mat: matOf(bands, MAT.metal), line: 0.5 })
  if (kind === 'round' || emblem === 'boss') add(place(move(ball(0.04 * k, 0.04 * k, 0.028 * k, { seg: 9, rows: 5 }), 0, 0, front)), { ramp: emblem === 'boss' ? 'gold' : rim, mat: emblem === 'boss' ? MAT.gold : MAT.metal })
  if (emblem === 'cross') {
    add(place(move(box(0.04 * k, 0.24 * k, 0.012), 0, -0.01 * k, front)), { ramp: 'gold', mat: MAT.gold, line: 0.6 })
    add(place(move(box(0.17 * k, 0.04 * k, 0.012), 0, 0.045 * k, front + 0.002)), { ramp: 'gold', mat: MAT.gold, line: 0.6 })
  }
  if (emblem === 'keyhole') {
    add(place(move(ball(0.032 * k, 0.032 * k, 0.012, { seg: 9, rows: 5 }), 0, 0.03 * k, front)), { ramp: 'night', line: 0.4, shade: 0.4 })
    add(place(move(prism([[-0.016 * k, -0.06 * k], [0.016 * k, -0.06 * k], [0, 0.02 * k]], 0.012), 0, 0, front)), { ramp: 'night', line: 0, shade: 0.4 })
  }
  if (emblem === 'sun') {
    add(place(move(prism(star(0.08 * k, 8, 0.45), 0.012), 0, 0, front)), { ramp: 'gold', mat: MAT.gold, line: 0.6 })
    add(place(move(ball(0.028 * k, 0.028 * k, 0.014, { seg: 8, rows: 4 }), 0, 0, front + 0.008)), { ramp: 'gold', mat: MAT.gold, line: 0 })
  }
}

/* ── Books, vessels and tools ── */
function book(m, side, angles, { cover = 'leather', pages = 'bone', open = true, corner = 'gold', size = 1, both = false } = {}) {
  const add = holder(m, side, angles)
  const h = hold(m, side, angles, { both })
  const k = size * m.d.top / 1.27
  const c = [h[0] - (both ? 0 : side * 0.03), h[1] + 0.055, h[2] + 0.02]
  const yaw = both ? 0 : -side * 0.25
  const place = (g) => move(turn(turn(g, 'x', -0.35), 'y', yaw), c[0], c[1], c[2])
  if (open) {
    for (const s of [-1, 1]) {
      const leaf = (g) => place(move(turn(g, 'y', -s * 0.35), s * 0.068 * k, 0, 0))
      add(leaf(box(0.13 * k, 0.17 * k, 0.014)), { ramp: cover, mat: MAT.leather })
      add(leaf(move(box(0.115 * k, 0.155 * k, 0.018), -s * 0.004, 0.002, 0.014)), { ramp: pages, mat: MAT.plain, line: 0.6 })
      for (let i = 0; i < 4; i++) add(leaf(move(box(0.075 * k, 0.007, 0.002), -s * 0.004, 0.05 * k - i * 0.03 * k, 0.025)), { ramp: 'brown', line: 0, shade: 0.55 })
      add(leaf(move(box(0.022, 0.022, 0.02), s * 0.058 * k, 0.076 * k, 0.002)), { ramp: corner, mat: MAT.gold, line: 0 })
      add(leaf(move(box(0.022, 0.022, 0.02), s * 0.058 * k, -0.076 * k, 0.002)), { ramp: corner, mat: MAT.gold, line: 0 })
    }
  } else {
    add(place(box(0.14 * k, 0.18 * k, 0.05)), { ramp: cover, mat: MAT.leather })
    add(place(move(box(0.02, 0.165 * k, 0.04), 0.068 * k, 0, 0)), { ramp: pages, line: 0 })
    add(place(move(box(0.09 * k, 0.024, 0.012), 0, 0.01, 0.027)), { ramp: corner, mat: MAT.gold })
  }
}

/* A round vessel: its profile [y, radius], from the bottom */
const vessel = (profile, seg = 14) => loft(profile.map(([y, a]) => ({ y, a, b: a, bk: a })), { seg, top: false })

function pot(m, side, angles, { kind = 'porridge', ramp = 'iron', brew = 'bone', ladle = true, both = true } = {}) {
  const add = holder(m, side, angles)
  const h = handAt(m.d, side, angles)
  const h2 = handAt(m.d, -side, angles)
  const c = both ? [(h[0] + h2[0]) / 2, h[1] - 0.05, h[2] + 0.02] : [h[0] - side * 0.06, h[1] - 0.05, h[2] + 0.02]
  const k = m.d.top / 1.27
  const shape = kind === 'bowl'
    ? [[-0.02, 0.05], [-0.005, 0.09], [0.04, 0.12], [0.075, 0.128]]
    : [[-0.075, 0.07], [-0.05, 0.12], [0.01, 0.138], [0.06, 0.12], [0.078, 0.128]]
  add(move(vessel(shape.map(([y, r]) => [y * k, r * k])), ...c), { ramp, mat: matOf(ramp, MAT.metal), two: true, inner: 0.35 })
  const rimY = shape.at(-1)[0] * k, rimR = shape.at(-1)[1] * k
  add(ringTube([c[0], c[1] + rimY, c[2]], rimR, 0.012, { seg: 16 }), { ramp, mat: matOf(ramp, MAT.metal) })
  add(move(solid([[-0.004, rimR * 0.9], [0.008, rimR * 0.82], [0.016, 0]], 14), c[0], c[1] + rimY - 0.016, c[2]), { ramp: brew, mat: brew.startsWith('glow') || brew === 'fire' ? MAT.glow : MAT.plain, line: 0 })
  for (const s of [-1, 1]) add(ringTube([c[0] + s * (rimR + 0.012), c[1] + rimY - 0.03, c[2]], 0.022, 0.008, { plane: 'xy', seg: m.fine ? 8 : 6 }), { ramp, mat: MAT.metal })
  if (ladle) {
    const a = [c[0] + side * 0.05, c[1] + rimY - 0.02, c[2] + 0.02], b = [c[0] + side * 0.13, c[1] + rimY + 0.15, c[2]]
    add(rod(a, b, 0.009, 5), { ramp: 'brown', mat: MAT.wood })
    add(move(ball(0.026, 0.018, 0.026, { seg: 8, rows: 4 }), ...a), { ramp: 'brown', mat: MAT.wood })
  }
  return c
}

/* A cauldron on the plinth, in front, to one side */
function cauldron(m, side, { brew = 'blood', ramp = 'iron', x = 0.16, z = 0.16 } = {}) {
  const add = onBase(m)
  const c = [side * x, 0.085, z]
  add(move(vessel([[-0.075, 0.035], [-0.06, 0.075], [-0.01, 0.092], [0.045, 0.075], [0.062, 0.082]]), ...c), { ramp, mat: MAT.metal, two: true, inner: 0.35 })
  add(ringTube([c[0], c[1] + 0.062, c[2]], 0.082, 0.01, { seg: 14 }), { ramp, mat: MAT.metal })
  add(move(solid([[-0.004, 0.072], [0.01, 0.055], [0.016, 0]], 12), c[0], c[1] + 0.046, c[2]), { ramp: brew, mat: MAT.glow, line: 0 })
  for (const [dx, dy, r] of [[-0.02, 0.075, 0.017], [0.025, 0.09, 0.012], [0.004, 0.115, 0.008]]) add(move(ball(r, r, r, { seg: 7, rows: 4 }), c[0] + dx, c[1] + dy, c[2]), { ramp: brew, mat: MAT.glow, line: 0.4 })
}

function chalice(m, side, angles, { metal = 'gold', glow = null, brew = null, both = false } = {}) {
  const add = holder(m, side, angles)
  const h = hold(m, side, angles, { both })
  const k = both ? 1.35 : 1 // cupped in two hands, it is the thing the figure is about
  const c = [h[0] - (both ? 0 : side * 0.02), h[1], h[2] + 0.025]
  if (brew) add(move(solid([[-0.004, 0.046 * k], [0.006, 0.036 * k], [0.01, 0]], 10), c[0], c[1] + 0.066 * k, c[2]), { ramp: brew, mat: MAT.plain, line: 0 })
  add(move(vessel([[-0.05, 0.038], [-0.035, 0.012], [0.005, 0.014], [0.03, 0.046], [0.08, 0.052]].map(([y, r]) => [y * k, r * k]), 12), ...c), { ramp: metal, mat: MAT.gold, two: true, inner: 0.5 })
  add(ringTube([c[0], c[1] + 0.08 * k, c[2]], 0.052 * k, 0.007, { seg: 12 }), { ramp: metal, mat: MAT.gold })
  if (glow) {
    add(move(solid([[-0.004, 0.044 * k], [0.012, 0.03 * k], [0.018, 0]], 10), c[0], c[1] + 0.064 * k, c[2]), { ramp: glow, mat: MAT.glow, line: 0 })
    for (const [dx, dy, r] of [[-0.012, 0.11, 0.016], [0.016, 0.145, 0.01]]) add(move(ball(r, r * 1.3, r, { seg: 7, rows: 4 }), c[0] + dx, c[1] + dy * k, c[2]), { ramp: glow, mat: MAT.glow, line: 0.4 })
  }
}

function bottle(m, side, angles, { glass = 'crimson' } = {}) {
  const add = holder(m, side, angles)
  const h = handAt(m.d, side, angles)
  add(move(vessel([[-0.05, 0.034], [-0.035, 0.042], [0.035, 0.042], [0.06, 0.016], [0.095, 0.015]], 10), ...h), { ramp: glass, mat: MAT.gold })
  add(move(solid([[0.09, 0.018], [0.115, 0.016]], 8), ...h), { ramp: 'leather', mat: MAT.wood })
  add(move(box(0.045, 0.035, 0.012), h[0], h[1] - 0.005, h[2] + 0.04), { ramp: 'bone', line: 0 })
}

function orb(m, side, angles, { glow = 'glowViolet', r = 0.055, float = 0.075, ring = true, both = false } = {}) {
  const add = holder(m, side, angles)
  const h = hold(m, side, angles, { both })
  const c = [h[0], h[1] + float, h[2] + 0.02]
  add(move(ball(r, r, r, { seg: 12, rows: 8 }), ...c), { ramp: glow, mat: MAT.glow, line: 0.7 })
  if (ring) add(warp(ringTube([0, 0, 0], r * 1.55, 0.005, { seg: 14 }), (x, y, z) => [x + c[0], y + c[1] + x * 0.5, z + c[2]]), { ramp: glow, mat: MAT.glow, line: 0 })
}

function lantern(m, side, angles, { frame = 'iron', light = 'glowAmber' } = {}) {
  const add = holder(m, side, angles)
  const h = handAt(m.d, side, angles)
  const c = [h[0], h[1] - 0.11, h[2] + 0.01]
  add(ringTube([c[0], c[1] + 0.085, c[2]], 0.022, 0.006, { plane: 'xy', seg: 10 }), { ramp: frame, mat: MAT.metal })
  add(move(solid([[0.045, 0.048], [0.075, 0.02], [0.082, 0]], 8), ...c), { ramp: frame, mat: MAT.metal })
  add(move(solid([[-0.055, 0.046], [-0.04, 0.048]], 8), ...c), { ramp: frame, mat: MAT.metal })
  add(move(solid([[-0.04, 0.03], [0, 0.036], [0.042, 0.028]], 8), ...c), { ramp: light, mat: MAT.glow, line: 0 })
  for (const [dx, dz] of [[0.037, 0.022], [-0.037, 0.022], [0.037, -0.022], [-0.037, -0.022]]) add(rod([c[0] + dx, c[1] - 0.05, c[2] + dz], [c[0] + dx, c[1] + 0.046, c[2] + dz], 0.006, 4), { ramp: frame, mat: MAT.metal, line: 0.4 })
}

function candle(m, side, angles, { wax = 'bone', flame = 'fire' } = {}) {
  const add = holder(m, side, angles)
  const h = handAt(m.d, side, angles)
  add(move(solid([[-0.03, 0.038], [-0.015, 0.02], [0.0, 0.018]], 8), ...h), { ramp: 'brass', mat: MAT.gold })
  add(move(solid([[0, 0.019], [0.19, 0.017], [0.195, 0.008]], 9), ...h), { ramp: wax, mat: MAT.plain })
  for (const [dx, dy] of [[0.018, 0.17], [-0.017, 0.12]]) add(move(ball(0.007, 0.02, 0.007, { seg: 6, rows: 3 }), h[0] + dx, h[1] + dy, h[2]), { ramp: wax, line: 0.3 })
  add(move(solid([[0, 0.006], [0.02, 0.018], [0.045, 0.008], [0.07, 0]], 7), h[0], h[1] + 0.2, h[2]), { ramp: flame, mat: MAT.glow, line: 0.5 })
}

function shovel(m, side, angles, { metal = 'iron', wood = 'brown' } = {}) {
  const add = holder(m, side, angles)
  const h = handAt(m.d, side, angles)
  const { u, low, high } = shaft(add, h, 1.1, { ramp: wood, side, from: 0.16 })
  add(aim(box(0.08, 0.024, 0.024), u, high), { ramp: wood, mat: MAT.wood })
  add(aim(prism([[-0.055, 0], [0.055, 0], [0.06, -0.09], [0, -0.14], [-0.06, -0.09]], 0.012, { ridge: 0.006 }), u, at(low, u, 0.02)), { ramp: metal, mat: MAT.metal })
}

function hammer(m, side, angles, { head = 'iron', wood = 'brown', size = 1 } = {}) {
  const add = holder(m, side, angles)
  const h = handAt(m.d, side, angles)
  // The handle goes back over the shoulder, the head behind it
  const u = unit([side * 0.35, 0.82, -0.45])
  const end = at(h, u, 0.42 * size)
  add(rod(at(h, u, -0.09), end, 0.018, 7), { ramp: wood, mat: MAT.wood })
  const across = unit([0.2, 0.1, 1])
  add(aim(loft([{ y: -0.09 * size, a: 0.045 * size, b: 0.045 * size, n: 4 }, { y: -0.07 * size, a: 0.062 * size, b: 0.062 * size, n: 4 }, { y: 0.07 * size, a: 0.062 * size, b: 0.062 * size, n: 4 }, { y: 0.09 * size, a: 0.045 * size, b: 0.045 * size, n: 4 }], { seg: 12 }), across, end), { ramp: head, mat: MAT.metal })
  add(aim(solid([[-0.02, 0.026], [0.02, 0.026]], 8), u, at(end, u, -0.07)), { ramp: 'gold', mat: MAT.gold, line: 0.5 })
}

function mace(m, side, angles, { metal = 'steel', wood = 'brown', flanged = true } = {}) {
  const add = holder(m, side, angles)
  const h = handAt(m.d, side, angles)
  const u = unit([side * 0.14, 1, 0.3])
  const top = at(h, u, 0.3)
  add(rod(at(h, u, -0.07), top, 0.017, 7), { ramp: wood, mat: MAT.wood })
  add(move(ball(0.048, 0.055, 0.048, { seg: 10, rows: 6 }), ...at(top, u, 0.035)), { ramp: metal, mat: MAT.metal })
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU
    const d = unit([Math.cos(a), 0.15, Math.sin(a)])
    if (flanged) add(aim(prism([[-0.008, -0.04], [0.008, -0.04], [0.004, 0.04], [-0.004, 0.04]], 0.03), d, at(at(top, u, 0.035), d, 0.05)), { ramp: metal, mat: MAT.metal, line: 0.6 })
    else add(aim(solid([[0, 0.018], [0.055, 0]], 6), d, at(at(top, u, 0.035), d, 0.038)), { ramp: metal, mat: MAT.metal, line: 0.6 })
  }
  add(aim(solid([[0, 0.016], [0.045, 0]], 6), u, at(top, u, 0.085)), { ramp: metal, mat: MAT.metal, line: 0.6 })
}

function axe(m, side, angles, { metal = 'steel', wood = 'brown' } = {}) {
  const add = holder(m, side, angles)
  const h = handAt(m.d, side, angles)
  const u = unit([side * 0.1, 1, 0.12])
  const top = at(h, u, 0.36)
  add(rod(at(h, u, -0.14), top, 0.019, 7), { ramp: wood, mat: MAT.wood })
  const blade = [[0.012, -0.07], [0.07, -0.11], [0.122, -0.052], [0.134, 0.018], [0.114, 0.084], [0.062, 0.11], [0.012, 0.052]]
  add(aim(prism(blade.map(([x, y]) => [x * side, y]), 0.014), u, at(top, u, -0.06)), { ramp: metal, mat: MAT.metal })
  add(aim(prism([[0, -0.03], [-0.06 * side, 0.01], [0, 0.04]], 0.012), u, at(top, u, -0.06)), { ramp: metal, mat: MAT.metal })
  add(aim(solid([[-0.04, 0.024], [0.04, 0.024]], 8), u, at(top, u, -0.06)), { ramp: 'iron', mat: MAT.metal })
  add(move(ball(0.026, 0.026, 0.026, { seg: 8, rows: 4 }), ...at(h, u, -0.15)), { ramp: 'iron', mat: MAT.metal })
}

/* A great bone, held across in both hands */
function bigBone(m, side, angles) {
  const add = holder(m, side, angles)
  const h = handAt(m.d, side, angles), h2 = handAt(m.d, -side, angles)
  const a = [h[0] + side * 0.14, h[1] + 0.06, h[2] + 0.02], b = [h2[0] - side * 0.06, h2[1] - 0.03, h2[2] + 0.02]
  add(tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.006, (a[2] + b[2]) / 2 + 0.01], b], [0.034, 0.028, 0.03], { seg: 8 }), { ramp: 'bone', mat: MAT.bone })
  for (const [end, s] of [[a, 1], [b, -1]]) for (const dy of [-0.032, 0.032]) add(move(ball(0.046, 0.042, 0.042, { seg: 8, rows: 5 }), end[0] + s * side * 0.014, end[1] + dy, end[2]), { ramp: 'bone', mat: MAT.bone })
}

function sack(m, side, angles, { ramp = 'leather', coins = 'gold' } = {}) {
  const add = holder(m, side, angles)
  const h = handAt(m.d, side, angles)
  const c = [h[0] + side * 0.02, h[1] - 0.04, h[2] - 0.02]
  const lumpy = loft([[-0.1, 0.05], [-0.07, 0.11], [-0.01, 0.125], [0.05, 0.095], [0.09, 0.035], [0.11, 0.05]].map(([y, a]) => ({ y, a, b: a * 0.92, bk: a * 0.92 })), { seg: 12, top: false })
  add(move(warp(lumpy, (x, y, z) => { const a = Math.atan2(z, x); const w = 1 + 0.07 * Math.sin(a * 3 + y * 40); return [x * w, y, z * w] }), ...c), { ramp, mat: MAT.cloth })
  add(ringTube([c[0], c[1] + 0.088, c[2]], 0.038, 0.01, { seg: 10 }), { ramp: 'brown', mat: MAT.leather })
  if (coins) for (const [dx, dy] of [[0.02, 0.115], [-0.015, 0.108], [0.005, 0.13]]) add(move(ball(0.022, 0.008, 0.022, { seg: 8, rows: 3 }), c[0] + dx, c[1] + dy, c[2]), { ramp: coins, mat: MAT.gold, line: 0.5 })
}

function horn(m, side, angles, { ramp = 'bone', band = 'gold' } = {}) {
  const add = holder(m, side, angles)
  const h = handAt(m.d, side, angles)
  const mouth = [side * 0.035, m.d.eye - 0.075, m.d.hd + m.d.stoop + 0.04]
  const bell = [h[0] + side * 0.08, h[1] + 0.02, h[2] + 0.11]
  const mid = [(mouth[0] + bell[0]) / 2 + side * 0.05, (mouth[1] + bell[1]) / 2 - 0.06, (mouth[2] + bell[2]) / 2 + 0.03]
  add(tube([mouth, mid, h, bell], [0.008, 0.02, 0.03, 0.055], { seg: 9, caps: false }), { ramp, mat: MAT.bone, two: true, inner: 0.3 })
  add(ringTube(bell, 0.056, 0.008, { plane: 'xy', seg: 12 }), { ramp: band, mat: MAT.gold })
  add(move(ball(0.026, 0.026, 0.02, { seg: 8, rows: 4 }), ...mid), { ramp: band, mat: MAT.gold })
}

function bomb(m, side, angles, { both = false } = {}) {
  const add = holder(m, side, angles)
  const h = hold(m, side, angles, { both })
  const r = both ? 0.118 : 0.085, k = r / 0.085 // as big as the hands can hold, as on the card
  const c = [h[0], h[1] + (both ? 0.045 : 0.085), h[2] + 0.02]
  add(move(ball(r, r, r, { seg: 14, rows: 10 }), ...c), { ramp: 'night', mat: MAT.metal })
  add(move(solid([[0, 0.028], [0.03, 0.025]], 8), c[0], c[1] + 0.078 * k, c[2]), { ramp: 'iron', mat: MAT.metal })
  const top = c[1] + 0.078 * k
  add(tube([[c[0], top + 0.027, c[2]], [c[0] + 0.022 * side, top + 0.057, c[2]], [c[0] + 0.05 * side, top + 0.052, c[2]]], 0.007, { seg: 5 }), { ramp: 'bone', mat: MAT.cloth })
  add(move(prism(star(0.035, 6, 0.4), 0.012), c[0] + side * 0.058, top + 0.054, c[2]), { ramp: 'fire', mat: MAT.glow, line: 0.6 })
}

function sling(m, side, angles) {
  const add = holder(m, side, angles)
  const h = handAt(m.d, side, angles)
  add(rod([h[0], h[1] - 0.05, h[2]], [h[0], h[1] + 0.055, h[2]], 0.016, 7), { ramp: 'brown', mat: MAT.wood })
  for (const s of [-1, 1]) add(tube([[h[0], h[1] + 0.05, h[2]], [h[0] + s * 0.045, h[1] + 0.09, h[2]], [h[0] + s * 0.055, h[1] + 0.15, h[2]]], [0.015, 0.012, 0.011], { seg: 6 }), { ramp: 'brown', mat: MAT.wood })
  add(tube([[h[0] - 0.055, h[1] + 0.148, h[2]], [h[0], h[1] + 0.1, h[2] + 0.075], [h[0] + 0.055, h[1] + 0.148, h[2]]], 0.006, { seg: 4 }), { ramp: 'blood', mat: MAT.leather })
  add(move(ball(0.022, 0.02, 0.022, { seg: 7, rows: 4 }), h[0], h[1] + 0.1, h[2] + 0.08), { ramp: 'stone', mat: MAT.stone })
}

/* A long blowgun at the lips, held up by both hands: it belongs to the head */
function blowgun(m, side, angles) {
  const add = holder(m, side, angles)
  const h = handAt(m.d, side, angles)
  const lips = [0, m.d.eye - 0.074 * m.d.hw / 0.132, m.d.hd + m.d.stoop + 0.012]
  const u = unit([h[0] - lips[0], h[1] - lips[1], h[2] - lips[2] + 0.1])
  const tip = at(lips, u, 0.52)
  add(rod(lips, tip, 0.014, 7), { ramp: 'brown', mat: MAT.wood })
  for (const k of [0.1, 0.34, 0.5]) add(aim(solid([[-0.014, 0.019], [0.014, 0.019]], 8), u, at(lips, u, k)), { ramp: 'moss', mat: MAT.cloth, line: 0.5 })
}

function mop(m, side, angles) {
  const add = holder(m, side, angles)
  const h = handAt(m.d, side, angles)
  const { u, high } = shaft(add, h, 1.28, { ramp: 'brown', side, from: 0.3 })
  add(aim(solid([[-0.02, 0.026], [0.02, 0.028]], 8), u, high), { ramp: 'iron', mat: MAT.metal })
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * TAU
    add(tube([high, at(high, unit([Math.cos(a) * 0.8, 0.75, Math.sin(a) * 0.8]), 0.09), at(high, unit([Math.cos(a), -0.1, Math.sin(a)]), 0.13)], [0.014, 0.015, 0.006], { seg: 5 }), { ramp: 'white', mat: MAT.hair, line: 0.6 })
  }
}

function map(m, side, angles) {
  const add = holder(m, side, angles)
  const h = handAt(m.d, side, angles)
  const c = [h[0] - side * 0.04, h[1] + 0.07, h[2] + 0.03]
  add(move(turn(sheet((u, v) => [(u - 0.5) * 0.18, (v - 0.5) * 0.13, 0.016 * Math.sin(u * 9)], 8, 3), 'y', -side * 0.3), ...c), { ramp: 'bone', mat: MAT.cloth, two: true, inner: 0.9 })
  for (const s of [-1, 1]) add(rod([c[0] + s * 0.092, c[1] - 0.075, c[2]], [c[0] + s * 0.092, c[1] + 0.075, c[2]], 0.009, 5), { ramp: 'brown', mat: MAT.wood })
  add(move(turn(box(0.11, 0.006, 0.002), 'z', 0.5), c[0] - 0.012, c[1] + 0.008, c[2] + 0.02), { ramp: 'blood', line: 0 })
  add(move(prism(star(0.014, 4, 0.4), 0.004), c[0] + 0.035, c[1] - 0.022, c[2] + 0.02), { ramp: 'blood', line: 0 })
}

function tarot(m, side, angles, { back = 'violet', both = false } = {}) {
  const add = holder(m, side, angles)
  const h = hold(m, side, angles, { both })
  for (const [i, lean] of [[0, 0.62], [1, 0], [2, -0.62]]) {
    const place = (g) => move(turn(move(g, 0, 0.1, 0), 'z', lean), h[0], h[1] - 0.02, h[2] + 0.02 + i * 0.008)
    add(place(box(0.084, 0.14, 0.008)), { ramp: 'bone', mat: MAT.plain })
    add(place(move(box(0.064, 0.118, 0.004), 0, 0, 0.006)), { ramp: back, mat: MAT.cloth, line: 0 })
    if (m.fine || i === 1) add(place(move(prism(star(0.023, m.fine ? 5 : 4), 0.004), 0, 0, 0.01)), { ramp: 'gold', mat: MAT.gold, line: 0 })
  }
}

function quill(m, side, angles, { feather = 'white' } = {}) {
  const add = holder(m, side, angles)
  const h = handAt(m.d, side, angles)
  const u = unit([side * 0.3, 1, 0.15])
  add(rod(at(h, u, -0.04), at(h, u, 0.2), 0.006, 4), { ramp: 'bone', mat: MAT.bone, line: 0.5 })
  add(aim(prism([[0, 0], [0.03, 0.05], [0.025, 0.13], [0, 0.16], [-0.012, 0.1], [-0.01, 0.04]], 0.005), u, at(h, u, 0.05)), { ramp: feather, mat: MAT.hair })
}

function pouch(m, side, angles, { ramp = 'leather' } = {}) {
  const add = holder(m, side, angles)
  const h = handAt(m.d, side, angles)
  const c = [h[0], h[1] - 0.06, h[2] + 0.02]
  add(move(vessel([[-0.05, 0.02], [-0.035, 0.05], [0.005, 0.048], [0.03, 0.016], [0.045, 0.03]], 10), ...c), { ramp, mat: MAT.leather, two: true, inner: 0.4 })
  add(ringTube([c[0], c[1] + 0.028, c[2]], 0.018, 0.006, { seg: 8 }), { ramp: 'gold', mat: MAT.gold })
  for (const [dx, dy] of [[0.03, 0.06], [0.06, -0.02]]) add(move(ball(0.015, 0.015, 0.006, { seg: 8, rows: 3 }), c[0] + side * dx, c[1] + dy, c[2] + 0.02), { ramp: 'gold', mat: MAT.gold, line: 0.5 })
}

function censer(m, side, angles, { metal = 'gold', smoke = 'fire' } = {}) {
  const add = holder(m, side, angles)
  const h = handAt(m.d, side, angles)
  const c = [h[0] + side * 0.02, h[1] - 0.14, h[2] + 0.03]
  for (const dx of [-0.028, 0.028]) add(rod([h[0], h[1], h[2]], [c[0] + dx, c[1] + 0.04, c[2]], 0.004, 4), { ramp: 'iron', mat: MAT.metal, line: 0 })
  add(move(ball(0.046, 0.044, 0.046, { seg: 10, rows: 6 }), ...c), { ramp: metal, mat: MAT.gold })
  add(ringTube(c, 0.048, 0.007, { seg: 12 }), { ramp: metal, mat: MAT.gold })
  add(move(solid([[0.035, 0.02], [0.06, 0.012], [0.075, 0]], 8), ...c), { ramp: metal, mat: MAT.gold })
  for (const [dx, dy, r] of [[0.01, 0.1, 0.022], [-0.016, 0.14, 0.017], [0.004, 0.175, 0.011]]) add(move(ball(r, r, r, { seg: 7, rows: 4 }), c[0] + dx, c[1] + dy, c[2]), { ramp: smoke, mat: MAT.glow, line: 0 })
}

function cane(m, side, angles, { wood = 'night', knob = 'silver' } = {}) {
  const add = holder(m, side, angles)
  const h = handAt(m.d, side, angles)
  const { high } = shaft(add, h, h[1] + 0.06, { ramp: wood, side, from: 0.02, lean: [0.12, 1, 0.08] })
  add(move(ball(0.026, 0.026, 0.026, { seg: 8, rows: 5 }), ...high), { ramp: knob, mat: MAT.metal })
}

/* Flames cupped in the hand */
function flame(m, side, angles, { glow = 'fire' } = {}) {
  const add = holder(m, side, angles)
  const h = handAt(m.d, side, angles)
  for (const [dx, dy, r, t] of [[0, 0.03, 0.042, 0.14], [-0.026, 0.02, 0.022, 0.08], [0.028, 0.026, 0.024, 0.09]]) {
    add(move(solid([[0, r * 0.3], [r * 0.5, r], [t * 0.62, r * 0.55], [t, 0]], 8), h[0] + dx, h[1] + dy, h[2] + 0.02), { ramp: glow, mat: MAT.glow, line: 0.5 })
  }
  add(move(solid([[0, 0.012], [0.02, 0.022], [0.07, 0]], 8), h[0], h[1] + 0.035, h[2] + 0.045), { ramp: 'glowAmber', mat: MAT.glow, line: 0 })
}

/* Lightning dancing from the fingers */
function bolts(m, side, angles, { glow = 'glowBlue' } = {}) {
  const add = holder(m, side, angles)
  const h = handAt(m.d, side, angles)
  add(move(ball(0.028, 0.028, 0.028, { seg: 8, rows: 5 }), h[0], h[1] - 0.02, h[2] + 0.02), { ramp: glow, mat: MAT.glow, line: 0 })
  const zig = (pts) => add(tube(pts.map(([x, y, z]) => [h[0] + side * x * 0.55, h[1] + y * 0.8, h[2] + z]), pts.map((_, i) => 0.012 * (1 - i / pts.length) + 0.002), { seg: 4, caps: false }), { ramp: glow, mat: MAT.glow, line: 0.4 })
  zig([[0, 0, 0.03], [0.05, -0.05, 0.05], [0.035, -0.09, 0.05], [0.1, -0.15, 0.06], [0.085, -0.19, 0.06], [0.14, -0.27, 0.07]])
  zig([[0.01, 0.02, 0.03], [0.08, 0.04, 0.02], [0.09, 0.09, 0.02], [0.15, 0.1, 0.0]])
}

/* A helmet carried under the arm (the headless knight's) */
function helmet(m, side, angles, { ramp = 'iron', horns = 'bone' } = {}) {
  const add = holder(m, side, angles)
  const h = handAt(m.d, side, angles)
  const c = [h[0] + side * 0.02, h[1] + 0.02, h[2] - 0.03]
  add(move(ball(0.095, 0.095, 0.092, { seg: 14, rows: 9 }), ...c), { ramp, mat: MAT.metal })
  add(ringTube([c[0], c[1] - 0.02, c[2]], 0.094, 0.01, { seg: 14 }), { ramp: 'blood', mat: MAT.metal })
  add(move(box(0.11, 0.02, 0.012), c[0], c[1] + 0.012, c[2] + 0.094), { ramp: 'night', line: 0, shade: 0.3 })
  for (const s of [-1, 1]) add(tube([[c[0] + s * 0.078, c[1] + 0.035, c[2]], [c[0] + s * 0.13, c[1] + 0.07, c[2]], [c[0] + s * 0.135, c[1] + 0.15, c[2]]], [0.022, 0.014, 0.002], { seg: 7 }), { ramp: horns, mat: MAT.bone })
}

/* A war drum hung in front, two bone sticks over it */
function drum(m, { wood = 'brown', skin = 'bone' } = {}) {
  const d = m.d, add = onTorso(m)
  const c = [0, d.waist - 0.06, 0.24]
  const put = (g) => move(turn(g, 'x', 0.5), ...c)
  add(put(solid([[-0.09, 0.13], [-0.03, 0.15], [0.03, 0.15], [0.09, 0.13]], 16)), { ramp: wood, mat: MAT.wood })
  add(put(solid([[0.088, 0.13], [0.1, 0.125], [0.105, 0]], 16)), { ramp: skin, mat: MAT.leather })
  for (const y of [-0.088, 0.088]) add(put(ringTube([0, y, 0], 0.135, 0.016, { seg: 18 })), { ramp: 'iron', mat: MAT.metal })
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU, b = ((i + 0.5) / 8) * TAU
    add(put(rod([Math.cos(a) * 0.142, -0.08, Math.sin(a) * 0.142], [Math.cos(b) * 0.142, 0.08, Math.sin(b) * 0.142], 0.005, 4)), { ramp: 'bone', line: 0 })
  }
  for (const s of [-1, 1]) add(tube([[s * d.sx * 0.55, d.shoulder, 0.09], [s * 0.13, d.waist + 0.02, 0.15], [s * 0.13, c[1] + 0.06, c[2] - 0.06]], 0.011, { seg: 4 }), { ramp: 'leather', mat: MAT.leather })
}

function stick(m, side, angles) {
  const add = holder(m, side, angles)
  const h = handAt(m.d, side, angles)
  const tip = [h[0] - side * 0.07, h[1] + 0.09, h[2] + 0.06]
  add(tube([[h[0] + side * 0.025, h[1] - 0.04, h[2] - 0.02], tip], 0.015, { seg: 6 }), { ramp: 'bone', mat: MAT.bone })
  add(move(ball(0.028, 0.028, 0.028, { seg: 7, rows: 4 }), ...tip), { ramp: 'bone', mat: MAT.bone })
}

function claws(m, side, angles, { ramp = 'bone' } = {}) {
  const add = holder(m, side, angles)
  const h = handAt(m.d, side, angles)
  for (const z of [-0.025, 0.0, 0.025]) {
    add(tube([[h[0], h[1] - 0.035, h[2] + z], [h[0] + side * 0.012, h[1] - 0.085, h[2] + z + 0.012], [h[0], h[1] - 0.11, h[2] + z + 0.04]], [0.012, 0.009, 0.001], { seg: 5 }), { ramp, mat: MAT.bone, line: 0.5 })
  }
}

function ladle(m, side, angles) {
  const add = holder(m, side, angles)
  const h = handAt(m.d, side, angles)
  const tip = [h[0] - side * 0.08, h[1] - 0.14, h[2] + 0.07]
  add(rod([h[0] + side * 0.02, h[1] + 0.05, h[2] - 0.01], tip, 0.01, 5), { ramp: 'brown', mat: MAT.wood })
  add(move(ball(0.032, 0.022, 0.032, { seg: 8, rows: 4 }), ...tip), { ramp: 'brown', mat: MAT.wood })
}

/* An index finger raised from the fist: a point is being made */
function finger(m, side, angles) {
  const add = holder(m, side, angles)
  const h = handAt(m.d, side, angles)
  const k = Math.min(1.25, m.d.limb ** 0.5)
  add(tube([[h[0] - side * 0.012, h[1] + 0.01, h[2] + 0.02], [h[0] - side * 0.014, h[1] + 0.09 * k, h[2] + 0.026]], [0.015 * k, 0.012 * k], { seg: 6 }), { ramp: m.skin, mat: MAT.skin })
}

/* A feather duster: the knight keeps his armour shining */
function duster(m, side, angles) {
  const add = holder(m, side, angles)
  const h = handAt(m.d, side, angles)
  const u = unit([side * 0.45, 1, 0.2])
  add(rod(at(h, u, -0.05), at(h, u, 0.17), 0.011, 6), { ramp: 'brown', mat: MAT.wood })
  const c = at(h, u, 0.23)
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU
    const dir = unit([Math.cos(a) * 0.9 + u[0] * 0.5, u[1] * 0.6 + Math.sin(a * 2) * 0.3, Math.sin(a) * 0.9])
    add(tube([at(c, u, -0.05), at(c, dir, 0.05), at(c, dir, 0.085)], [0.008, 0.022, 0.004], { seg: 5 }), { ramp: i % 2 ? 'white' : 'ash', mat: MAT.hair, line: 0.6 })
  }
  add(move(ball(0.035, 0.035, 0.035, { seg: 8, rows: 5 }), ...c), { ramp: 'white', mat: MAT.hair })
}

/* A short sceptre with an orb, held up */
function scepter(m, side, angles, { glow = 'glowBlue', metal = 'gold' } = {}) {
  const add = holder(m, side, angles)
  const h = handAt(m.d, side, angles)
  const u = unit([side * 0.08, 1, 0.12])
  add(rod(at(h, u, -0.08), at(h, u, 0.2), 0.013, 7), { ramp: metal, mat: MAT.gold })
  add(move(ball(0.022, 0.014, 0.022, { seg: 8, rows: 4 }), ...at(h, u, 0.21)), { ramp: metal, mat: MAT.gold })
  add(move(ball(0.04, 0.042, 0.04, { seg: 10, rows: 6 }), ...at(h, u, 0.255)), { ramp: glow, mat: MAT.glow, line: 0.6 })
  add(move(ball(0.012, 0.018, 0.012, { seg: 6, rows: 3 }), ...at(h, u, 0.305)), { ramp: metal, mat: MAT.gold, line: 0.4 })
}

/* A paper bill held out (the plague doctor's) */
function bill(m, side, angles) {
  const add = holder(m, side, angles)
  const h = handAt(m.d, side, angles)
  const c = [h[0] - side * 0.02, h[1] + 0.09, h[2] + 0.04]
  add(move(turn(sheet((u, v) => [(u - 0.5) * 0.11, (v - 0.5) * 0.15, 0.012 * Math.sin(v * 6)], 3, 6), 'z', side * 0.12), ...c), { ramp: 'bone', mat: MAT.cloth, two: true, inner: 0.85 })
  for (let i = 0; i < 5; i++) add(move(box(0.07, 0.006, 0.002), c[0], c[1] + 0.05 - i * 0.024, c[2] + 0.015), { ramp: 'night', line: 0 })
}

/* What stands upright in the hand, from the floor up: the croziers and the instruments of the heroines */
const upright = (looks) => (m, side, angles, { look }) => {
  const add = holder(m, side, angles), h = handAt(m.d, side, angles)
  looks[look]((g, o) => add(move(turn(g, 'y', side * 0.75), ...h), o), 0.01 - h[1])
}

/* A lute small enough for somebody who walks: across the chest, its neck to one side */
function smallLute(m, side, angles, { wood = 'leather' } = {}) {
  const add = holder(m, side, angles), h = hold(m, side, angles, { both: true })
  const at = (g, o) => add(move(turn(g, 'z', side * 1.05), h[0] - side * 0.02, h[1], h[2] + 0.05), o)
  at(move(ball(0.085, 0.12, 0.05, { seg: 10, rows: 7 }), 0, -0.04, -0.01), { ramp: wood, mat: MAT.wood })
  at(move(ball(0.03, 0.03, 0.012, { seg: 8, rows: 4 }), 0, -0.02, 0.038), { ramp: 'night', line: 0.4, shade: 0.5 })
  at(move(box(0.03, 0.26, 0.022), 0, 0.18, 0.012), { ramp: 'brown', mat: MAT.wood })
  at(move(turn(box(0.036, 0.08, 0.018), 'x', -0.7), 0, 0.33, -0.01), { ramp: 'brown', mat: MAT.wood })
  for (const x of [-0.008, 0, 0.008]) at(rod([x, -0.11, 0.044], [x, 0.3, 0.028], 0.0024, 3), { ramp: 'bone', line: 0 })
}

/* A flute at the lips, held by both hands */
function flute(m, side, angles, { ramp = 'blond' } = {}) {
  const add = holder(m, side, angles), lips = [0, m.d.eye - 0.075, m.d.hd + m.d.stoop + 0.03], end = [side * 0.16, lips[1] - 0.2, lips[2] + 0.12]
  add(tube([lips, end], [0.012, 0.017], { seg: 7 }), { ramp, mat: MAT.wood })
  for (const k of [0.3, 0.45, 0.6, 0.75]) add(move(ball(0.006, 0.006, 0.006, { seg: 5, rows: 3 }), ...lips.map((v, i) => lerp(v, end[i], k) + (i === 2 ? 0.015 : 0))), { ramp: 'night', line: 0 })
}

export const ITEMS = {
  crozier: { hold: 'staff', make: upright(CROZIERS) },
  harp: { hold: 'staff', make: upright(HARPS) },
  lute: { hold: 'hug', make: smallLute },
  flute: { hold: 'chalice', make: flute },
  sword: { hold: 'sword', make: sword },
  greatsword: { hold: 'greatsword', make: (m, s, a, o) => sword(m, s, a, { len: 0.68, wide: 0.072, ...o }) },
  dagger: { hold: 'dagger', make: (m, s, a, o) => sword(m, s, a, { len: 0.17, wide: 0.032, dir: [0.2, 0.8, 0.6], ...o }) },
  spear: { hold: 'spear', make: spear },
  halberd: { hold: 'spear', make: halberd },
  scythe: { hold: 'staff', make: scythe },
  pitchfork: { hold: 'spear', make: fork },
  trident: { hold: 'spear', make: (m, s, a, o) => fork(m, s, a, { metal: 'steel', wood: 'night', barbs: true, top: 1.24, ...o }) },
  lance: { hold: 'spear', make: lance },
  staff: { hold: 'staff', make: staff },
  banner: { hold: 'banner', make: banner },
  bow: { hold: 'bow', make: bow },
  arrow: { hold: 'arrow', make: arrow },
  crossbow: { hold: 'crossbow', make: crossbow },
  shield: { hold: 'shield', make: shield },
  bulwark: { hold: 'shield', make: greatShield },
  book: { hold: 'book', make: book },
  pot: { hold: 'pot', make: pot },
  chalice: { hold: 'chalice', make: chalice },
  goblet: { hold: 'cup', make: (m, s, a, o) => chalice(m, s, a, { metal: 'gold', ...o }) },
  bottle: { hold: 'cup', make: bottle },
  orb: { hold: 'orb', make: orb },
  lantern: { hold: 'lantern', make: lantern },
  candle: { hold: 'candle', make: candle },
  shovel: { hold: 'spear', make: shovel },
  hammer: { hold: 'shoulder', make: hammer },
  mace: { hold: 'mace', make: mace },
  axe: { hold: 'axe', make: axe },
  bigBone: { hold: 'bone', make: bigBone },
  sack: { hold: 'sack', make: sack },
  horn: { hold: 'horn', make: horn },
  bomb: { hold: 'bomb', make: bomb },
  sling: { hold: 'sling', make: sling },
  blowgun: { hold: 'blow', make: blowgun },
  mop: { hold: 'spear', make: mop },
  map: { hold: 'map', make: map },
  tarot: { hold: 'cards', make: tarot },
  quill: { hold: 'quill', make: quill },
  pouch: { hold: 'pouch', make: pouch },
  censer: { hold: 'censer', make: censer },
  cane: { hold: 'cane', make: cane },
  flame: { hold: 'flame', make: flame },
  bolts: { hold: 'bolt', make: bolts },
  helmet: { hold: 'greatsword', make: helmet },
  stick: { hold: 'cup', make: stick },
  claws: { hold: 'fists', make: claws },
  ladle: { hold: 'chalice', make: ladle },
  bill: { hold: 'cards', make: bill },
  finger: { hold: 'point', make: finger },
  duster: { hold: 'mace', make: duster },
  scepter: { hold: 'cup', make: scepter },
}

/* ── On the back, on the shoulders, on the plinth ── */
function quiver(m, { ramp = 'leather', fletch = 'crimson' } = {}) {
  const d = m.d, add = onTorso(m)
  const c = [0.085, d.chest - 0.04, -0.15 * Math.sqrt(d.torso)]
  const u = unit([0.42, 1, -0.05])
  add(aim(loft([{ y: -0.19, a: 0.042, b: 0.036 }, { y: 0.17, a: 0.056, b: 0.048 }], { seg: 10, top: false }), u, c), { ramp, mat: MAT.leather, two: true, inner: 0.35 })
  add(aim(ringTube([0, 0.17, 0], 0.056, 0.009, { seg: 10 }), u, c), { ramp: 'gold', mat: MAT.gold, line: 0.6 })
  add(aim(ringTube([0, -0.1, 0], 0.048, 0.008, { seg: 10 }), u, c), { ramp: 'brown', mat: MAT.leather, line: 0 })
  for (const [dx, dz, lift] of [[-0.022, 0.01, 0.05], [0.018, -0.012, 0.085], [0.022, 0.018, 0.035], [-0.006, -0.02, 0.07]]) {
    const base = at([c[0] + dx, c[1], c[2] + dz], u, 0.14), tip = at(base, u, 0.06 + lift)
    add(rod(base, tip, 0.007, 4), { ramp: 'brown', mat: MAT.wood, line: 0.5 })
    for (const r of [0, Math.PI / 2]) add(aim(turn(prism([[0, 0], [0.024, 0.01], [0.022, 0.055], [0, 0.07]], 0.004), 'y', r), u, at(tip, u, -0.06)), { ramp: fletch, mat: MAT.cloth, line: 0.5 })
  }
  add(tube([[d.sx * 0.5, d.shoulder + 0.01, 0.085], [-0.02, d.chest - 0.03, 0.125 * Math.sqrt(d.torso)], [-0.1, d.waist + 0.02, 0.08]], 0.012, { seg: 5, flat: 0.45, thin: [0, 0, 1] }), { ramp: 'leather', mat: MAT.leather })
}

function bowBack(m, { wood = 'brown' } = {}) {
  const d = m.d, add = onTorso(m)
  const c = [0, d.chest - 0.05, -0.16]
  const u = unit([0.55, 1, 0])
  const pts = [-1, -0.6, -0.2, 0.2, 0.6, 1].map(t => at([c[0] - (1 - t * t) * 0.05 * 0.8, c[1], c[2] - (1 - t * t) * 0.02], u, t * 0.34))
  add(tube(pts, [0.008, 0.014, 0.018, 0.018, 0.014, 0.008], { seg: 6 }), { ramp: wood, mat: MAT.wood })
  add(rod(pts[0], pts.at(-1), 0.004, 4), { ramp: 'bone', line: 0 })
}

function swordBack(m, { blade = 'steel', guard = 'gold', len = 0.66 } = {}) {
  const d = m.d, add = onTorso(m)
  const u = unit([0.52, 1, 0])
  const hilt = [d.sx * 0.78, d.shoulder + 0.08, -0.17]
  const top = at(hilt, u, 0.13)
  add(rod(hilt, top, 0.02, 7), { ramp: 'leather', mat: MAT.leather })
  add(move(ball(0.03, 0.03, 0.03, { seg: 8, rows: 4 }), ...at(top, u, 0.02)), { ramp: guard, mat: MAT.gold })
  add(aim(box(0.17, 0.026, 0.04), u, hilt), { ramp: guard, mat: MAT.gold })
  add(aim(prism([[-0.038, 0], [0.038, 0], [0.03, -len * 0.9], [0, -len], [-0.03, -len * 0.9]], 0.012, { ridge: 0.006 }), u, at(hilt, u, -0.01)), { ramp: blade, mat: MAT.metal })
}

/* A headstone carried on the back: a raised face on both sides, a cross cut into each */
function tombstone(m, { ramp = 'stone', height = 0.56 } = {}) {
  const d = m.d, add = onTorso(m)
  const shape = [[-0.21, -0.28], [0.21, -0.28], [0.21, height - 0.42], [0.15, height - 0.3], [0.07, height - 0.24], [-0.07, height - 0.24], [-0.15, height - 0.3], [-0.21, height - 0.42]]
  const c = [0, d.chest + 0.04, -0.17 * Math.sqrt(d.torso)]
  add(move(prism(shape, 0.055), ...c), { ramp, mat: MAT.stone, shade: 0.78 })
  add(move(prism(shape.map(([x, y]) => [x * 0.85, y * 0.89 + 0.008]), 0.074), ...c), { ramp, mat: MAT.stone, line: 0.5 })
  const cut = (w, h, y, face, shade = 0.55) => add(move(box(w, h, 0.008), c[0], c[1] + y, c[2] + face * 0.038), { ramp: 'night', line: 0, shade })
  for (const face of [-1, 1]) {
    cut(0.03, 0.14, height - 0.4, face)
    cut(0.1, 0.028, height - 0.37, face)
  }
  // What is left of an epitaph, on the side the enemy reads
  cut(0.2, 0.016, -0.04, -1, 0.7)
  cut(0.14, 0.016, -0.09, -1, 0.7)
}

/* The back of a throne: two posts, a low seat back, slats and a pointed crest. It is open between
 * them, so that the king is still seen from behind */
function throne(m, { ramp = 'iron', trim = 'brass' } = {}) {
  const d = m.d, add = onBase(m)
  const z = -0.19, x = 0.205, seat = d.waist + 0.03, tall = d.neck + 0.1
  const iron = { ramp, mat: MAT.metal, shade: 0.85 }, gilt = { ramp: trim, mat: MAT.gold }
  for (const s of [-1, 1]) {
    add(move(box(0.052, tall, 0.06), s * x, tall / 2, z), iron)
    add(move(ball(0.031, 0.031, 0.031, { seg: 8, rows: m.fine ? 5 : 3 }), s * x, tall + 0.03, z), gilt)
    if (!m.fine) continue
    add(move(box(0.07, 0.024, 0.078), s * x, tall, z), { ...gilt, line: 0.5 })
    add(move(solid([[0, 0.015], [0.065, 0.001]], 6), s * x, tall + 0.05, z), gilt)
  }
  add(move(box(x * 2, seat, 0.028), 0, seat / 2, z), iron)
  add(move(box(x * 2, 0.034, 0.046), 0, seat, z), { ...gilt, line: 0.5 })
  // On the board one slat stands for the three
  for (const at of m.fine ? [-0.092, 0, 0.092] : [0]) add(move(box(0.03, tall - seat - 0.03, 0.022), at, (seat + tall - 0.03) / 2, z), iron)
  const crest = [[-x, tall - 0.035], [-x, tall], [-0.09, tall + 0.045], [0, tall + 0.14], [0.09, tall + 0.045], [x, tall], [x, tall - 0.035]]
  add(move(prism(crest, 0.034), 0, 0, z), iron)
  if (!m.fine) return
  add(move(box(x * 2, 0.034, 0.046), 0, 0.07, z), { ...gilt, line: 0.5 })
  add(move(prism([[0, -0.075], [0.055, 0], [0, 0.075], [-0.055, 0]], 0.046), 0, seat * 0.56, z), gilt)
  add(tube(crest.slice(1, -1).map(([px, py]) => [px, py, z]), 0.019, { seg: 5 }), { ...gilt, line: 0.6 })
  add(move(ball(0.022, 0.028, 0.03, { seg: 8, rows: 4 }), 0, tall + 0.045, z), { ramp: 'glowBlue', mat: MAT.glow, line: 0.4 })
}

function wheel(m, { ramp = 'brass' } = {}) {
  const d = m.d, add = onTorso(m)
  const c = [0, d.shoulder + 0.02, -0.19]
  add(ringTube(c, 0.3, 0.022, { plane: 'xy', seg: 28 }), { ramp, mat: MAT.gold })
  add(ringTube(c, 0.21, 0.012, { plane: 'xy', seg: 24 }), { ramp, mat: MAT.gold, line: 0.6 })
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.2
    add(rod(c, [c[0] + Math.cos(a) * 0.33, c[1] + Math.sin(a) * 0.33, c[2]], 0.011, 5), { ramp: 'brown', mat: MAT.wood })
    add(move(ball(0.022, 0.022, 0.022, { seg: 7, rows: 4 }), c[0] + Math.cos(a) * 0.335, c[1] + Math.sin(a) * 0.335, c[2]), { ramp, mat: MAT.gold, line: 0.5 })
  }
}

function books(m, { side = 1, count = 4 } = {}) {
  const add = onBase(m)
  const colors = ['blood', 'teal', 'violet', 'leather', 'moss', 'blue', 'crimson']
  let y = 0.0
  for (let i = 0; i < count; i++) {
    const h = 0.04 + (i % 3) * 0.006, w = 0.15 - (i % 4) * 0.012, turnBy = [0.15, -0.3, 0.25, -0.05, 0.3, -0.18][i % 6]
    add(move(turn(box(w, h, 0.11), 'y', turnBy), side * 0.21, y + h / 2, 0.05), { ramp: colors[i % colors.length], mat: MAT.leather })
    add(move(turn(box(w * 0.9, h * 0.6, 0.114), 'y', turnBy), side * 0.21 + 0.006, y + h / 2, 0.052), { ramp: 'bone', line: 0 })
    y += h
  }
}

/* The bishop's barricade: planks to the waist, their tops cut to points */
function barricade(m) {
  const d = m.d, add = onBase(m)
  const z = 0.205, high = d.waist + 0.02
  for (const [x, k, lean] of [[-0.18, 0.9, 0.05], [-0.09, 1.02, -0.02], [0, 0.94, 0.02], [0.09, 1.04, 0.035], [0.18, 0.88, -0.05]]) {
    const h = high * k
    add(move(turn(box(0.082, h, 0.032), 'z', lean), x, h / 2, z - Math.abs(x) * 0.3), { ramp: 'brown', mat: MAT.wood })
    add(move(turn(prism([[-0.041, 0], [0.041, 0], [0, 0.07]], 0.032), 'z', lean), x - Math.sin(lean) * h / 2, h, z - Math.abs(x) * 0.3), { ramp: 'brown', mat: MAT.wood })
  }
  for (const y of [high * 0.26, high * 0.68]) add(move(box(0.43, 0.036, 0.018), 0, y, z + 0.018), { ramp: 'iron', mat: MAT.metal })
  for (const x of [-0.18, -0.06, 0.06, 0.18]) add(move(ball(0.012, 0.012, 0.012, { seg: 6, rows: 3 }), x, high * 0.68, z + 0.032), { ramp: 'steel', mat: MAT.metal, line: 0.4 })
}

function raven(m, { side = 1 } = {}) {
  const d = m.d, add = onTorso(m)
  const c = [side * (d.sx + 0.025), d.shoulder + 0.11, 0.015]
  add(move(turn(ball(0.04, 0.046, 0.064, { seg: 10, rows: 6 }), 'x', 0.3), ...c), { ramp: 'black', mat: MAT.fur })
  add(move(ball(0.032, 0.03, 0.032, { seg: 9, rows: 6 }), c[0], c[1] + 0.055, c[2] + 0.045), { ramp: 'black', mat: MAT.fur })
  add(move(turn(solid([[0, 0.014], [0.045, 0]], 6), 'x', Math.PI / 2), c[0], c[1] + 0.052, c[2] + 0.072), { ramp: 'brass', mat: MAT.bone })
  for (const s of [-1, 1]) add(move(ball(0.006, 0.006, 0.006, { seg: 6, rows: 3 }), c[0] + s * 0.02, c[1] + 0.064, c[2] + 0.068), { ramp: 'glowRed', mat: MAT.glow, line: 0 })
  add(move(turn(prism([[-0.024, 0], [0.024, 0], [0.012, -0.09], [-0.012, -0.09]], 0.012), 'x', 0.75), c[0], c[1] - 0.01, c[2] - 0.04), { ramp: 'black', mat: MAT.fur })
  for (const s of [-1, 1]) add(rod([c[0] + s * 0.018, c[1] - 0.035, c[2] + 0.01], [c[0] + s * 0.018, d.shoulder + 0.045, c[2] + 0.015], 0.005, 4), { ramp: 'brass', line: 0 })
}

/* Two more heads on the shoulders, and a hand that reaches out from behind */
function zombieHeads(m, { skin = 'rot' } = {}) {
  const d = m.d, add = onTorso(m)
  for (const [side, tilt, lift, eye] of [[-1, 0.35, 0.1, 'glowAmber'], [1, -0.4, 0.06, 'glowRed']]) {
    const c = [side * (d.sx + 0.035), d.shoulder + lift, -0.01]
    const put = (g) => move(turn(g, 'z', tilt), ...c)
    add(put(ball(0.078, 0.085, 0.076, { seg: 12, rows: 8 })), { ramp: skin, mat: MAT.skin })
    add(put(move(ball(0.05, 0.03, 0.05, { seg: 8, rows: 5 }), 0, -0.07, 0.022)), { ramp: skin, mat: MAT.skin, shade: 0.75 })
    for (const s of [-1, 1]) add(put(move(ball(0.022, 0.02, 0.012, { seg: 8, rows: 4 }), s * 0.03, 0.008, 0.066)), { ramp: 'night', line: 0, shade: 0.35 })
    add(put(move(ball(0.008, 0.008, 0.006, { seg: 6, rows: 3 }), side * 0.03, 0.008, 0.077)), { ramp: eye, mat: MAT.glow, line: 0 })
    add(put(move(box(0.05, 0.012, 0.012), 0, -0.048, 0.07)), { ramp: 'night', line: 0, shade: 0.35 })
    for (const [x, y] of [[-0.03, 0.075], [0.01, 0.088], [0.045, 0.062]]) add(put(tube([[x, y, -0.01], [x * 1.4, y + 0.05, -0.02]], [0.012, 0.002], { seg: 4 })), { ramp: 'grey', mat: MAT.hair, line: 0.5 })
  }
  const base = [-0.1, d.chest - 0.02, -0.12]
  add(tube([base, [-0.27, d.chest + 0.02, -0.02], [-0.33, d.waist + 0.02, 0.12]], [0.042, 0.032, 0.028], { seg: 7 }), { ramp: skin, mat: MAT.skin })
  for (const z of [-0.026, 0.0, 0.026]) add(tube([[-0.33, d.waist + 0.02, 0.12 + z], [-0.345, d.waist - 0.05, 0.14 + z * 1.4]], [0.012, 0.006], { seg: 5 }), { ramp: skin, mat: MAT.skin, line: 0.5 })
}

/* A fan of golden arrows behind the shoulders */
function arrowFan(m, { ramp = 'gold' } = {}) {
  const d = m.d, add = onTorso(m)
  const c = [0, d.chest + 0.02, -0.15]
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.3
    const u = unit([Math.sin(a), Math.cos(a), -0.05])
    arrowAt(add, c, u, 0.42, { fletch: 'white', head: ramp })
  }
}

export const BACK = {
  quiver, bowBack, swordBack, tombstone, throne, wheel, books, barricade, raven, zombieHeads, arrowFan,
}

/* Dead hands reaching out of the plinth, to one side */
function deadHands(m, side, { skin = 'rot' } = {}) {
  const add = onBase(m)
  for (const [x, z, h, lean] of [[0.19, 0.08, 0.19, 0.25], [0.155, 0.16, 0.13, -0.15]]) {
    const top = [side * (x + lean * 0.12), h, z]
    add(tube([[side * x, -0.01, z], [side * (x + lean * 0.04), h * 0.55, z + 0.008], top], [0.028, 0.022, 0.018], { seg: 6 }), { ramp: skin, mat: MAT.skin })
    add(move(ball(0.028, 0.03, 0.02, { seg: 7, rows: 4 }), top[0], top[1] + 0.012, top[2]), { ramp: skin, mat: MAT.skin })
    for (const dx of [-0.022, -0.007, 0.008, 0.022]) add(tube([[top[0] + dx * 0.7, top[1] + 0.02, top[2]], [top[0] + dx * 1.5, top[1] + 0.065, top[2] + 0.01]], [0.008, 0.004], { seg: 4 }), { ramp: skin, mat: MAT.skin, line: 0.6 })
  }
}

/** Set on the plinth or hung in front, not held in one hand. */
export const PROPS = { cauldron, drum: (m, side, o) => drum(m, o), hands: deadHands }
