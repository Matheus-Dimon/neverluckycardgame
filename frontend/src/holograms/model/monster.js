/*
 * What creatures are made of, shared by the people with something beastly about them (bodies.js) and
 * the creatures proper (beasts.js): glowing eyes, spikes and claws, jointed limbs, chiselled rock,
 * bodies lying along z, a bat's wing and a wolf's head.
 */
import { ball, loft, move, piece, prism, tube, turn, warp } from './loft.js'
import { BONE } from './rig.js'
import { MAT } from './palette.js'

/** A glowing eye in a dark socket, looking along +z. */
export function eye(m, [x, y, z], r, ramp, bone = BONE.head, more = {}) {
  m.add(move(ball(r * 1.5, r * 1.3, r * 0.7, { seg: 8, rows: 4 }), x, y, z - r * 0.45), { bone, ramp: 'night', line: 0, ...more })
  m.add(move(ball(r, r * 0.82, r * 0.7, { seg: 8, rows: 4 }), x, y, z), { bone, ramp, mat: MAT.glow, line: 0.35, ...more })
}

/** A point drawn out: horns, teeth, quills. */
export const spike = (m, from, to, r, o) => m.add(tube([from, to], [r, 0.0015], { seg: m.seg.small, caps: false }), o)

/** A curved horn or claw through three points. */
export const horn = (m, pts, r, o) => m.add(tube(pts, [r, r * 0.62, 0.0015], { seg: m.seg.small, caps: false }), o)

/** A leg or an arm through its joints, thick at the root: one bone per stretch. */
export function limb(m, points, radii, bones, o) {
  for (let i = 0; i + 1 < points.length; i++) {
    const a = points[i], b = points[i + 1], r0 = radii[i], r1 = radii[i + 1]
    const mid = a.map((v, k) => (v + b[k]) / 2)
    m.add(tube([a, mid, b], [r0, (r0 + r1) * 0.53, r1], { seg: m.seg.limb }), { bone: bones[Math.min(i, bones.length - 1)], ...o })
  }
}

/** Three curved claws at the end of a paw, down and forward. */
export function claws(m, [x, y, z], size, o) {
  for (const k of [-1, 0, 1]) {
    horn(m, [[x + k * size * 0.85, y, z - size * 0.3], [x + k * size, y - size * 0.15, z + size * 0.75], [x + k * size * 1.05, y - size * 1.05, z + size * 1.2]], size * 0.42, { ramp: 'bone', mat: MAT.bone, line: 0.5, ...o })
  }
}

/** Every triangle with corners of its own: flat, chiselled faces instead of round ones. */
export function facet(g) {
  const f = piece()
  for (let i = 0; i < g.t.length; i++) {
    const v = g.t[i] * 3
    f.p.push(g.p[v], g.p[v + 1], g.p[v + 2])
    f.uv.push(g.uv[g.t[i] * 2], g.uv[g.t[i] * 2 + 1])
    f.t.push(i)
  }
  return f
}

/* The same number for the same place, on either side */
const noise = (a, b, c, seed) => { const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719 + seed * 9.17) * 43758.5453; return s - Math.floor(s) }

/** A boulder: a chiselled ball knocked about, the same on both halves and every time. */
export function rock(rx, ry, rz, { seg = 8, rows = 5, rough = 0.14, seed = 1 } = {}) {
  return facet(warp(ball(rx, ry, rz, { seg, rows }), (x, y, z) => {
    // An odd grid: round numbers must not fall on a rounding edge, where the two sides could differ
    const k = 1 + rough * (noise(Math.round(Math.abs(x) * 313.7), Math.round(y * 313.7), Math.round(z * 313.7), seed) * 2 - 1)
    return [x * k, y * k, z * k]
  }))
}

/**
 * A body lying along z, from the tail to the chest: [z, height of its middle, half width, up, down]
 * for each section.
 */
export function barrel(rings, seg, n = 2.15) {
  return turn(loft(rings.map(([z, y, a, up, down = up]) => ({ y: z, a, b: down, bk: up, z: -y, n })), { seg }), 'x', Math.PI / 2)
}

/**
 * A bat's wing from `root` on the right side (and its mirror): arm, fingers and a scalloped membrane,
 * swept back. span and rise: how far out and up its wrist goes.
 */
export function batWing(m, root, { span = 0.4, rise = 0.34, ramp = 'plum', skin = ramp, sweep = 0.4 } = {}) {
  const s = span, r = rise
  const elbow = [s * 0.4, r * 0.8], wrist = [s * 0.68, r], tips = [[s, r * 0.4], [s * 0.86, -r * 0.18], [s * 0.54, -r * 0.5]]
  const low = [0.012, -r * 0.32]
  // Between two fingers the membrane sags towards the wrist
  const sag = (a, b, k) => [(a[0] + b[0]) / 2 * (1 - k) + wrist[0] * k, (a[1] + b[1]) / 2 * (1 - k) + wrist[1] * k]
  const shape = [[0, 0.02], elbow, wrist, tips[0], sag(tips[0], tips[1], 0.22), tips[1], sag(tips[1], tips[2], 0.24), tips[2], sag(tips[2], low, 0.2), low]
  const add = (g, o) => m.add(turn(move(g, ...root), 'y', sweep, root), { bone: BONE.wingR, mirror: true, ...o })
  add(prism(shape, 0.007), { ramp: skin, mat: MAT.skin, shade: 0.8, line: 0.8 })
  const at = ([x, y]) => [x, y, 0.005]
  add(tube([at([0, 0]), at(elbow), at(wrist)], [0.024, 0.018, 0.012], { seg: m.seg.small }), { ramp, mat: MAT.skin })
  for (const tip of tips) add(tube([at(wrist), at(tip)], [0.009, 0.002], { seg: 4, caps: false }), { ramp, mat: MAT.skin, line: 0.5 })
  add(tube([at(wrist), [wrist[0] + 0.012, wrist[1] + 0.055, 0.02]], [0.013, 0.001], { seg: 4, caps: false }), { ramp: 'bone', mat: MAT.bone })
}

/** A wolf's head looking along +z from the middle of its skull; k: its size. */
export function wolfHead(m, [x, y, z], k, { ramp = 'fur', muzzle = ramp, eyes = 'glowBlue', ears = ramp, bone = BONE.head } = {}) {
  const at = (dx, dy, dz) => [x + dx * k, y + dy * k, z + dz * k]
  const long = (rings) => rings.map(([dz, dy, a, up, down]) => [z + dz * k, y + dy * k, a * k, up * k, down * k])
  const coat = { bone, ramp, mat: MAT.fur }
  m.add(move(ball(0.08 * k, 0.074 * k, 0.082 * k, { seg: m.seg.limb + 4, rows: 6 }), ...at(0, 0.012, 0.012)), coat)
  // The snout and, a little open, the lower jaw
  m.add(barrel(long([[0.05, 0.004, 0.052, 0.042, 0.03], [0.12, -0.006, 0.033, 0.029, 0.02], [0.172, -0.012, 0.022, 0.019, 0.014]]), m.seg.limb), { ...coat, ramp: muzzle })
  m.add(move(ball(0.022 * k, 0.016 * k, 0.017 * k, { seg: 8, rows: 4 }), ...at(0, 0.001, 0.178)), { bone, ramp: 'night', mat: MAT.leather })
  m.add(barrel(long([[0.03, -0.042, 0.038, 0.016, 0.016], [0.1, -0.064, 0.024, 0.012, 0.012], [0.148, -0.07, 0.012, 0.008, 0.008]]), m.seg.small), { ...coat, ramp: muzzle, shade: 0.85 })
  m.add(move(ball(0.022 * k, 0.012 * k, 0.05 * k, { seg: 8, rows: 4 }), ...at(0, -0.036, 0.085)), { bone, ramp: 'blood', line: 0 })
  for (const [dz, dx] of [[0.088, 0.027], [0.118, 0.022], [0.148, 0.016]]) spike(m, at(dx, -0.022, dz), at(dx * 0.95, -0.05, dz + 0.004), 0.0065 * k, { bone, ramp: 'bone', mat: MAT.bone, mirror: true, line: 0.4 })
  spike(m, at(0.012, -0.064, 0.138), at(0.014, -0.038, 0.142), 0.0055 * k, { bone, ramp: 'bone', mat: MAT.bone, mirror: true, line: 0.4 })
  // Pricked ears, the tufts of the cheeks and a heavy brow
  const ear = prism([[-0.03 * k, 0], [0.03 * k, 0], [0.008 * k, 0.088 * k]], 0.012 * k, { ridge: 0.008 * k })
  m.add(move(turn(ear, 'z', -0.3), ...at(0.05, 0.062, 0)), { bone, ramp: ears, mat: MAT.fur, mirror: true })
  m.add(move(turn(prism([[-0.013 * k, 0], [0.013 * k, 0], [0.004 * k, 0.05 * k]], 0.006), 'z', -0.3), ...at(0.052, 0.068, 0.01 * k)), { bone, ramp: 'blood', line: 0, mirror: true })
  for (const [dy, out, back] of [[0, 0.125, 0.0], [-0.032, 0.112, 0.02]]) spike(m, at(0.058, dy, 0.02), at(out, dy - 0.035, back - 0.02), 0.022 * k, { ...coat, mirror: true })
  horn(m, [at(0.012, 0.042, 0.092), at(0.04, 0.056, 0.082), at(0.066, 0.048, 0.056)], 0.011 * k, { ...coat, mirror: true, line: 0.4 })
  eye(m, at(0.034, 0.028, 0.092), 0.012 * k, eyes, bone, { mirror: true })
}
