/*
 * The creatures that are not people: wolf and war horse, dragons, golems, spiders, birds, the moth,
 * the watching eye, the devourer and the hydra, and the twin ghosts. Each is built over the same
 * sixteen bones (a front leg is an "arm", a tentacle a "hem"), says where those turn (m.rig, read by
 * build.js) and returns how its arms rest. Their faces are geometry: glowing eyes, teeth, beaks.
 */
import { ball, box, getDetail, loft, mirrorX, move, prism, ringAt, ringPoint, setDetail, sheet, stretch, tube, turn, warp } from './loft.js'
import { BONE, armPose, proportions } from './rig.js'
import { MAT } from './palette.js'
import { wings } from './parts.js'
import { torus } from './head.js'
import { compose, restPoses } from './bodies.js'
import { barrel, batWing, claws, eye, horn, limb, rock, spike, wolfHead } from './monster.js'

/* The legs of a creature rest as they were made: the shader's arms start from nothing */
const rest = (free = 0.7) => ({ l: { angles: [0, 0, 0], free }, r: { angles: [0, 0, 0], free } })
const ARM_SIDE = { [BONE.armL]: -1, [BONE.foreL]: -1, [BONE.armR]: 1, [BONE.foreR]: 1 }
const TAU = Math.PI * 2

const blob = (m, [x, y, z], rx, ry, rz, o, seg = 10, rows = 6) => m.add(move(ball(rx, ry, rz, { seg, rows }), x, y, z), o)
/* A flat disc looking forward, for the eyes on a wing and the irises */
const coin = (m, [x, y, z], r, o, depth = 0.008) => m.add(move(prism(Array.from({ length: 12 }, (_, i) => [Math.cos((i / 12) * TAU) * r, Math.sin((i / 12) * TAU) * r]), depth), x, y, z), o)

/**
 * A person built as part of a creature: a rider, the woman on a spider, a twin. Their arms are posed
 * here once (the shader's arms belong to the creature) and all of them moves with its trunk.
 */
function framed(m, spec, { scale, at, flip = false, coarse = 1 }) {
  const d = proportions(spec.build)
  const pose = restPoses(spec, false)
  const outer = m.d, skin = m.skin, fine = m.fine, detail = getDetail()
  m.d = d
  // A small figure within a figure is cut coarser, as the board's own are
  if (coarse < 1) {
    m.fine = false
    setDetail(detail * coarse)
  }
  m.frame = (g, bone) => {
    const side = ARM_SIDE[bone] || 0, fore = bone === BONE.foreL || bone === BONE.foreR
    let h = warp(g, (x, y, z) => {
      const p = side ? armPose([x, y, z], side, fore, d, side > 0 ? pose.r.angles : pose.l.angles) : [x, y, z]
      return [p[0] * scale, p[1] * scale, p[2] * scale]
    })
    if (flip) h = mirrorX(h)
    // The two arms may rest differently: what is posed is not mirrored any more
    return { g: move(h, ...at), bone: BONE.torso, prop: !!side }
  }
  compose(m, { ...spec, noLegs: true, noPlinth: true }, false)
  m.frame = null
  m.d = outer
  m.skin = skin
  m.fine = fine
  setDetail(detail)
}

/* ── On four legs ── */

export function wolf(m, spec) {
  const coat = { ramp: spec.coat || 'soot', mat: MAT.fur }
  const pale = { ramp: spec.pale || 'ash', mat: MAT.fur }
  m.add(barrel([[-0.27, 0.49, 0.03, 0.03], [-0.22, 0.5, 0.102, 0.09, 0.1], [-0.11, 0.49, 0.09, 0.082, 0.085], [-0.01, 0.48, 0.092, 0.088, 0.092], [0.08, 0.5, 0.128, 0.115, 0.14], [0.17, 0.54, 0.112, 0.1, 0.115], [0.215, 0.57, 0.05, 0.05]], m.seg.torso), { bone: BONE.torso, ...coat })
  // The ruff: locks of fur standing round the neck and shoulders
  for (const [r, z, back, n] of [[0.11, 0.15, 0.1, 7], [0.095, 0.19, 0.08, 6]]) {
    for (let i = 0; i <= n; i++) {
      const a = -0.5 + (i / n) * (Math.PI + 1)
      spike(m, [Math.cos(a) * r, 0.58 + Math.sin(a) * r * 0.9, z], [Math.cos(a) * r * 1.42, 0.57 + Math.sin(a) * r * 1.3, z - back], 0.028, { bone: BONE.torso, ...(z > 0.17 ? pale : coat) })
    }
  }
  // Fur along the spine
  for (const [y, z] of [[0.605, 0.02], [0.582, -0.07], [0.592, -0.15], [0.585, -0.22]]) spike(m, [0, y - 0.02, z + 0.03], [0, y + 0.038, z - 0.05], 0.022, { bone: BONE.torso, ...coat })
  m.add(tube([[0, 0.55, 0.13], [0, 0.66, 0.2], [0, 0.74, 0.245]], [0.105, 0.076, 0.064], { seg: m.seg.limb + 4 }), { bone: BONE.torso, ...coat })
  wolfHead(m, [0, 0.775, 0.25], 1.22, { ramp: coat.ramp, muzzle: pale.ramp, eyes: spec.eyes || 'glowBlue' })
  // Forelegs (the arm bones), hind legs with their hocks (the leg bones), and the paws
  const fore = { mirror: true, ...coat }
  limb(m, [[0.085, 0.5, 0.135], [0.092, 0.27, 0.12], [0.097, 0.05, 0.14]], [0.074, 0.042, 0.03], [BONE.armR, BONE.foreR], fore)
  blob(m, [0.097, 0.03, 0.16], 0.04, 0.03, 0.052, { bone: BONE.foreR, ...fore }, 8, 4)
  claws(m, [0.097, 0.026, 0.195], 0.013, { bone: BONE.foreR, mirror: true })
  limb(m, [[0.092, 0.51, -0.18], [0.108, 0.31, -0.11]], [0.092, 0.044], [BONE.thighR], fore)
  limb(m, [[0.108, 0.31, -0.11], [0.103, 0.15, -0.22], [0.103, 0.045, -0.18]], [0.044, 0.03, 0.027], [BONE.shinR], fore)
  blob(m, [0.1, 0.028, -0.163], 0.033, 0.026, 0.044, { bone: BONE.shinR, ...fore }, 8, 4)
  claws(m, [0.1, 0.026, -0.133], 0.011, { bone: BONE.shinR, mirror: true })
  // The brush of the tail
  m.add(tube([[0, 0.54, -0.25], [0, 0.52, -0.34], [0, 0.43, -0.42], [0, 0.32, -0.435], [0, 0.25, -0.42]], [0.038, 0.064, 0.064, 0.03, 0.003], { seg: m.seg.limb + 2 }), { bone: BONE.tail, ...coat })
  for (const [y, z] of [[0.5, -0.4], [0.4, -0.47]]) spike(m, [0, y, z + 0.04], [0, y - 0.07, z - 0.03], 0.03, { bone: BONE.tail, ...coat })
  m.rig = { shoulder: [0.09, 0.5, 0.092, 0.27], thigh: [0.103, 0.31, 0.2, 0.15], hip: 0.5, neck: 0.66, pivot: [0.13, -0.17], top: 0.95, yaw: -0.75, gait: 'legs' }
  return rest(0.6)
}

export function horse(m, spec) {
  const coat = { ramp: 'soot', mat: MAT.skin }
  const trim = { ramp: 'gold', mat: MAT.gold }
  m.add(barrel([[-0.3, 0.62, 0.04, 0.045], [-0.25, 0.62, 0.122, 0.12, 0.125], [-0.12, 0.59, 0.112, 0.1, 0.118], [0.01, 0.58, 0.115, 0.1, 0.132], [0.12, 0.6, 0.132, 0.12, 0.155], [0.2, 0.64, 0.1, 0.1, 0.11], [0.235, 0.66, 0.04, 0.04]], m.seg.torso - 4), { bone: BONE.torso, ...coat })
  // The arched neck, narrow from side to side, and the long head
  m.add(tube([[0, 0.64, 0.14], [0, 0.8, 0.23], [0, 0.93, 0.27], [0, 1.0, 0.285]], [0.115, 0.082, 0.06, 0.052], { seg: m.seg.limb + 4, flat: 0.72, thin: [1, 0, 0] }), { bone: BONE.torso, ...coat })
  m.add(barrel([[0.23, 1.0, 0.045, 0.045], [0.3, 0.99, 0.062, 0.055, 0.062], [0.37, 0.945, 0.044, 0.042, 0.05], [0.44, 0.89, 0.037, 0.032, 0.036], [0.475, 0.868, 0.02, 0.02]], m.seg.limb + 2), { bone: BONE.head, ...coat })
  // A chamfron of steel down the face, with its spike
  m.add(tube([[0, 1.045, 0.275], [0, 1.035, 0.33], [0, 0.985, 0.39], [0, 0.93, 0.45]], [0.03, 0.036, 0.027, 0.012], { seg: m.seg.limb, flat: 0.6, thin: [0, 0.8, 0.6] }), { bone: BONE.head, ramp: 'steel', mat: MAT.metal })
  spike(m, [0, 1.055, 0.32], [0, 1.13, 0.37], 0.018, { bone: BONE.head, ramp: 'steel', mat: MAT.metal })
  spike(m, [0.034, 1.035, 0.262], [0.056, 1.13, 0.252], 0.024, { bone: BONE.head, mirror: true, ...coat }) // ears
  eye(m, [0.056, 0.995, 0.325], 0.011, 'glowRed', BONE.head, { mirror: true })
  blob(m, [0.021, 0.872, 0.48], 0.009, 0.011, 0.006, { bone: BONE.head, ramp: 'night', line: 0, mirror: true }, 6, 3)
  m.add(torus([0, 0.9, 0.428], 0.044, 0.007, 'xy', 12), { bone: BONE.head, ramp: 'leather', mat: MAT.leather })
  // The mane along the crest, and the tail
  const hair = { ramp: 'black', mat: MAT.hair }
  for (const [y, z] of [[1.07, 0.245], [1.03, 0.21], [0.97, 0.18], [0.9, 0.155], [0.82, 0.125], [0.75, 0.09]]) {
    spike(m, [0.012, y - 0.03, z + 0.035], [0.042, y - 0.07, z - 0.045], 0.026, { bone: BONE.torso, mirror: true, ...hair })
    spike(m, [0, y - 0.035, z + 0.03], [0, y + 0.012, z - 0.04], 0.022, { bone: BONE.torso, ...hair })
  }
  m.add(tube([[0, 0.68, -0.29], [0, 0.62, -0.39], [0, 0.42, -0.45], [0, 0.22, -0.43], [0, 0.11, -0.38]], [0.028, 0.055, 0.058, 0.038, 0.003], { seg: m.seg.limb }), { bone: BONE.tail, ...hair })
  // Legs: the fore pair on the arm bones, the hind pair on the leg bones, dark hooves
  const leg = { mirror: true, ...coat }
  const hoof = (x, z, bone) => m.add(move(loft([{ y: 0, a: 0.042, b: 0.048, bk: 0.038 }, { y: 0.062, a: 0.028, b: 0.03, bk: 0.028 }], { seg: m.seg.limb }), x, 0, z), { bone, ramp: 'night', mat: MAT.leather, mirror: true })
  limb(m, [[0.082, 0.57, 0.15], [0.09, 0.31, 0.16], [0.09, 0.055, 0.155]], [0.066, 0.031, 0.022], [BONE.armR, BONE.foreR], leg)
  blob(m, [0.09, 0.31, 0.165], 0.033, 0.035, 0.035, { bone: BONE.foreR, ...leg }, 8, 4)
  hoof(0.09, 0.162, BONE.foreR)
  limb(m, [[0.09, 0.62, -0.22], [0.11, 0.39, -0.15]], [0.096, 0.042], [BONE.thighR], leg)
  limb(m, [[0.11, 0.39, -0.15], [0.1, 0.22, -0.27], [0.098, 0.055, -0.235]], [0.042, 0.027, 0.022], [BONE.shinR], leg)
  hoof(0.098, -0.228, BONE.shinR)
  // The caparison: a cloth of the duke's colour over the back, edged in gold, and the saddle
  const cloth = (u, v) => {
    const a = (u - 0.5) * 4.3, z = -0.17 + v * 0.26
    return [Math.sin(a) * 0.14, 0.58 + Math.cos(a) * (0.116 + 0.012 * (1 - v)) - (Math.abs(u - 0.5) > 0.46 ? 0.02 : 0), z]
  }
  m.add(sheet((u, v) => cloth(1 - u, v), 12, 3), { bone: BONE.torso, ramp: 'blood', mat: MAT.cloth, two: true, inner: 0.6 })
  for (const u of [0.002, 0.998]) m.add(tube([0, 0.5, 1].map(v => cloth(u, v)), 0.012, { seg: 5 }), { bone: BONE.torso, ...trim })
  blob(m, [0, 0.71, -0.05], 0.075, 0.035, 0.095, { bone: BONE.torso, ramp: 'leather', mat: MAT.leather }, 10, 5)
  // The rider's legs astride
  for (const [pts, r, ramp] of [[[[0.05, 0.72, -0.05], [0.13, 0.65, 0.01], [0.168, 0.56, 0.08]], [0.052, 0.048, 0.036], 'black'], [[[0.168, 0.56, 0.08], [0.168, 0.47, 0.065], [0.16, 0.38, 0.055]], [0.036, 0.033, 0.03], 'iron']]) {
    m.add(tube(pts, r, { seg: m.seg.limb }), { bone: BONE.torso, ramp, mat: ramp === 'iron' ? MAT.metal : MAT.cloth, mirror: true })
  }
  blob(m, [0.16, 0.37, 0.08], 0.034, 0.028, 0.056, { bone: BONE.torso, ramp: 'iron', mat: MAT.metal, mirror: true }, 8, 4)
  framed(m, spec.rider, { scale: 0.74, at: [0, 0.33, -0.045], coarse: 0.72 })
  // The crimson plume of the helm, streaming back
  m.add(tube([[0, 1.3, -0.055], [0, 1.385, -0.1], [0, 1.37, -0.19], [0, 1.27, -0.235]], [0.016, 0.044, 0.032, 0.003], { seg: m.seg.limb, flat: 0.55, thin: [1, 0, 0] }), { bone: BONE.torso, ramp: 'crimson', mat: MAT.hair })
  m.rig = { shoulder: [0.085, 0.57, 0.09, 0.31], thigh: [0.1, 0.39, 0.23, 0.2], hip: 0.62, neck: 0.8, pivot: [0.15, -0.2], top: 1.36, yaw: -0.6, gait: 'legs' }
  return rest(0.6)
}

/* ── Dragons ── */

/* Overlapping plates down the front of a body of rings */
function bellyPlates(m, rings, y0, y1, n, ramp) {
  const step = (y1 - y0) / n
  for (let i = 0; i < n; i++) {
    const a = y0 + i * step
    m.add(sheet((u, v) => {
      const y = a + step * 1.2 * v
      const r = ringAt(rings, y)
      const out = 0.005 + 0.012 * (1 - v)
      const p = ringPoint({ ...r, a: r.a + out, b: r.b + out, bk: r.bk + out }, Math.PI / 2 + 0.8 - u * 1.6)
      return [p[0], y - 0.014 * Math.cos((u - 0.5) * 3), p[2]]
    }, 6, 1), { bone: BONE.torso, ramp, mat: MAT.scale, line: 0.55 })
  }
}

export function dragon(m, spec) {
  const { scales = 'soot', belly = 'gold', wing = 'plum', eyes = 'glowAmber', pairs = 1, fire = false, wyvern = false } = spec
  const skin = { ramp: scales, mat: MAT.scale }
  const bone = { ramp: 'bone', mat: MAT.bone }
  const legs = { mirror: true, ...skin }
  // Hind legs bent like a beast's, long feet and claws
  limb(m, [[0.095, 0.45, -0.04], [0.13, 0.28, 0.07]], [0.092, 0.047], [BONE.thighR], legs)
  limb(m, [[0.13, 0.28, 0.07], [0.125, 0.12, -0.035], [0.125, 0.038, 0.035]], [0.047, 0.031, 0.029], [BONE.shinR], legs)
  blob(m, [0.125, 0.028, 0.065], 0.045, 0.027, 0.068, { bone: BONE.shinR, ...legs }, 8, 4)
  claws(m, [0.125, 0.026, 0.11], 0.017, { bone: BONE.shinR, mirror: true })
  const rings = [{ y: 0.34, a: 0.05, b: 0.05, bk: 0.06, z: -0.02 }, { y: 0.4, a: 0.125, b: 0.105, bk: 0.12, z: -0.02 }, { y: 0.52, a: 0.148, b: 0.14, bk: 0.12 }, { y: 0.66, a: 0.162, b: 0.14, bk: 0.112 }, { y: 0.78, a: 0.125, b: 0.102, bk: 0.1 }, { y: 0.87, a: 0.066, b: 0.062, bk: 0.07, z: 0.02 }]
  m.add(loft(rings, { seg: m.seg.torso }), { bone: BONE.torso, ...skin })
  bellyPlates(m, rings, 0.39, 0.8, 6, belly)
  // The neck rising in a curve, its plates in front, ridge spikes behind
  const neck = wyvern ? [[0, 0.8, 0.02], [0, 0.95, 0.01], [0, 1.06, 0.07], [0, 1.1, 0.17]] : [[0, 0.8, 0.03], [0, 0.92, 0.03], [0, 1.02, 0.08], [0, 1.08, 0.15]]
  m.add(tube(neck, [0.082, 0.062, 0.052, 0.05], { seg: m.seg.limb + 4 }), { bone: BONE.torso, ...skin })
  m.add(tube(neck.map(([x, y, z]) => [x, y - 0.012, z + 0.03]), [0.048, 0.04, 0.032, 0.026], { seg: m.seg.limb }), { bone: BONE.torso, ramp: belly, mat: MAT.scale })
  for (const [y, z] of [[1.07, 0.06], [1.0, 0.0], [0.91, -0.045], [0.82, -0.085], [0.7, -0.11], [0.57, -0.118]]) spike(m, [0, y - 0.01, z + 0.02], [0, y + 0.045, z - 0.055], 0.026, { bone: BONE.torso, ramp: wing, mat: MAT.bone })
  // The head: a long snout over an open jaw, and what glows inside it
  const [, hy, hz] = neck[3]
  const head = (rows) => rows.map(([z, y, a, up, down]) => [hz + z, hy + y, a, up, down])
  m.add(barrel(head([[-0.04, 0.025, 0.05, 0.05, 0.05], [0.015, 0.045, 0.086, 0.07, 0.055], [0.085, 0.032, 0.064, 0.046, 0.036], [0.16, 0.012, 0.047, 0.034, 0.026], [0.19, 0.004, 0.022, 0.018, 0.014]]), m.seg.limb + 4), { bone: BONE.head, ...skin })
  m.add(barrel(head([[-0.02, -0.025, 0.056, 0.022, 0.028], [0.07, -0.052, 0.042, 0.016, 0.02], [0.145, -0.068, 0.02, 0.01, 0.012]]), m.seg.limb), { bone: BONE.head, ...skin, shade: 0.85 })
  blob(m, [0, hy - 0.018, hz + 0.06], 0.034, 0.018, 0.07, { bone: BONE.head, ramp: fire ? 'fire' : 'blood', mat: fire ? MAT.glow : MAT.plain, line: 0 }, 8, 4)
  if (fire) for (const [dy, dz, r] of [[-0.04, 0.17, 0.028], [-0.028, 0.21, 0.018]]) spike(m, [0, hy + dy + 0.01, hz + dz - 0.04], [0, hy + dy, hz + dz + 0.03], r, { bone: BONE.head, ramp: 'fire', mat: MAT.glow, line: 0.4, prop: true })
  for (const [z, x, drop] of [[0.07, 0.048, 0.034], [0.115, 0.037, 0.034], [0.16, 0.024, 0.028]]) {
    spike(m, [x, hy + 0.004, hz + z], [x * 0.96, hy - drop, hz + z + 0.004], 0.008, { bone: BONE.head, mirror: true, ...bone, line: 0.4 })
    spike(m, [x * 0.86, hy - 0.062, hz + z - 0.025], [x * 0.88, hy - 0.035, hz + z - 0.02], 0.006, { bone: BONE.head, mirror: true, ...bone, line: 0.4 })
  }
  blob(m, [0.022, hy + 0.028, hz + 0.183], 0.009, 0.008, 0.008, { bone: BONE.head, ramp: 'night', line: 0, mirror: true }, 6, 3)
  horn(m, [[0.012, hy + 0.092, hz + 0.082], [0.05, hy + 0.1, hz + 0.05], [0.088, hy + 0.078, hz + 0.012]], 0.017, { bone: BONE.head, ...skin, mirror: true })
  eye(m, [0.05, hy + 0.062, hz + 0.068], 0.016, eyes, BONE.head, { mirror: true })
  // Horns, one to three pairs, swept back; frills at the jaw
  for (let i = 0; i < pairs; i++) {
    const x = 0.042 + i * 0.022, y = hy + 0.088 - i * 0.028, z = hz + 0.02 - i * 0.02
    horn(m, [[x, y, z], [x + 0.038 + i * 0.012, y + 0.085 - i * 0.02, z - 0.05], [x + 0.05 + i * 0.03, y + 0.12 - i * 0.045, z - 0.135]], 0.024 - i * 0.004, { bone: BONE.head, ...bone, mirror: true })
  }
  spike(m, [0.07, hy - 0.01, hz - 0.01], [0.135, hy - 0.035, hz - 0.075], 0.024, { bone: BONE.head, ramp: wing, mat: MAT.skin, mirror: true })
  if (spec.helm) {
    // A war serpent in harness: an iron plate over its brow and a collar trimmed in blood red
    m.add(barrel(head([[-0.02, 0.085, 0.066, 0.024, 0.01], [0.06, 0.086, 0.052, 0.022, 0.006], [0.13, 0.05, 0.03, 0.012, 0.004]]), m.seg.limb), { bone: BONE.head, ramp: 'iron', mat: MAT.metal })
    spike(m, [0, hy + 0.092, hz + 0.075], [0, hy + 0.17, hz + 0.12], 0.02, { bone: BONE.head, ramp: 'steel', mat: MAT.metal })
    for (const [y, z, r, ramp] of [[0.95, 0.012, 0.072, 'iron'], [0.915, 0.014, 0.077, 'blood']]) m.add(torus([0, y, z], r, 0.016, 'xz', 16), { bone: BONE.torso, ramp, mat: ramp === 'iron' ? MAT.metal : MAT.cloth })
  }
  if (!wyvern) {
    // Arms with claws, held before the belly
    limb(m, [[0.145, 0.71, 0.02], [0.225, 0.56, 0.05], [0.2, 0.47, 0.15]], [0.055, 0.034, 0.026], [BONE.armR, BONE.foreR], legs)
    blob(m, [0.2, 0.465, 0.162], 0.03, 0.027, 0.034, { bone: BONE.foreR, ...legs }, 8, 4)
    claws(m, [0.2, 0.458, 0.19], 0.012, { bone: BONE.foreR, mirror: true })
  }
  batWing(m, [0.07, wyvern ? 0.72 : 0.76, -0.1], { span: wyvern ? 0.405 : 0.4, rise: wyvern ? 0.44 : 0.38, ramp: scales, skin: wing, sweep: wyvern ? 0.3 : 0.45 })
  // The tail, round to one side along the ground
  m.add(tube([[0, 0.43, -0.1], [0.02, 0.25, -0.22], [0.12, 0.09, -0.27], [0.25, 0.05, -0.17], [0.31, 0.06, -0.04], [0.3, 0.1, 0.04]], [0.078, 0.056, 0.042, 0.028, 0.017, 0.008], { seg: m.seg.limb + 2 }), { bone: BONE.tail, ...skin, prop: true })
  spike(m, [0.3, 0.1, 0.035], [0.275, 0.17, 0.1], 0.028, { bone: BONE.tail, ramp: wing, mat: MAT.bone, prop: true })
  if (spec.hoard) {
    // What it sits on, and one coin it will not lend
    for (const [x, z, n] of [[0.19, 0.13, 3], [-0.2, 0.11, 2], [0.08, 0.2, 1], [-0.22, -0.04, 3], [-0.05, 0.215, 1]]) {
      for (let i = 0; i < n; i++) m.add(move(loft([{ y: 0, a: 0.036, b: 0.036, bk: 0.036 }, { y: 0.014, a: 0.036, b: 0.036, bk: 0.036 }], { seg: 10 }), x + (i % 2) * 0.006, 0.002 + i * 0.015, z), { bone: BONE.base, ramp: 'gold', mat: MAT.gold, line: 0.5, prop: true })
    }
    coin(m, [0.2, 0.52, 0.2], 0.038, { bone: BONE.foreR, ramp: 'gold', mat: MAT.gold, prop: true }, 0.012)
  }
  m.rig = { shoulder: [0.145, 0.71, 0.225, 0.56], thigh: [0.11, 0.28, 0.17, 0.12], hip: 0.45, neck: 0.98, top: 1.3, yaw: -0.32, gait: 'tailed' }
  return rest(0.7)
}

/* ── Golems ── */

export function golem(m, spec) {
  const { stone = 'stone', glow = 'glowAmber', moss = 'moss', brass = false, tall = 1 } = spec
  if (tall !== 1) m.frame = (g, bone) => ({ g: stretch(g, 1, tall, 1), bone })
  const skin = brass ? { ramp: stone, mat: MAT.gold, shade: 0.76 } : { ramp: stone, mat: MAT.stone }
  // A block of it: chiselled rock, or plates of brass with squared shoulders
  const block = (rx, ry, rz, seed) => (brass
    ? loft([{ y: -ry, a: rx * 0.72, b: rz * 0.72 }, { y: -ry * 0.72, a: rx, b: rz, hard: true }, { y: ry * 0.72, a: rx, b: rz, hard: true }, { y: ry, a: rx * 0.72, b: rz * 0.72 }].map(r => ({ ...r, bk: r.b, n: 3.4 })), { seg: m.seg.limb + 4 })
    : rock(rx, ry, rz, { seed, seg: m.seg.limb, rows: m.fine ? 6 : 5 }))
  const set = (c, rx, ry, rz, bone, seed, more) => m.add(move(block(rx, ry, rz, seed), ...c), { bone, ...skin, mirror: c[0] !== 0, ...more })
  set([0.108, 0.33, 0], 0.075, 0.1, 0.078, BONE.thighR, 2)
  set([0.118, 0.17, 0.008], 0.068, 0.092, 0.07, BONE.shinR, 3, { shade: 0.9 })
  set([0.122, 0.048, 0.035], 0.088, 0.048, 0.11, BONE.shinR, 4)
  set([0, 0.45, -0.005], 0.135, 0.075, 0.1, BONE.torso, 5, { shade: 0.85 })
  set([0, 0.67, 0], 0.225, 0.165, 0.15, BONE.torso, 6)
  set([0.228, 0.82, 0], 0.104, 0.09, 0.1, BONE.armR, 7)
  set([0.27, 0.64, 0.01], 0.062, 0.11, 0.07, BONE.armR, 8, { shade: 0.9 })
  set([0.292, 0.44, 0.03], 0.082, 0.13, 0.092, BONE.foreR, 9)
  set([0.295, 0.275, 0.055], 0.084, 0.072, 0.092, BONE.foreR, 10)
  // The small head, sunk between the shoulders, under a heavy brow
  set([0, 0.895, 0.045], 0.088, 0.08, 0.088, BONE.head, 11)
  m.add(move(block(0.082, 0.022, 0.05, 12), 0, 0.93, 0.108), { bone: BONE.head, ...skin, shade: 0.8 })
  eye(m, [0.034, 0.897, 0.136], 0.016, glow, BONE.head, { mirror: true })
  if (!brass) {
    // Light in the cracks, moss on the shoulders
    for (const pts of [[[0, 0.79, 0.165], [0.028, 0.735, 0.172], [0.004, 0.68, 0.176], [0.03, 0.61, 0.168]], [[0.028, 0.735, 0.172], [0.095, 0.715, 0.152], [0.12, 0.66, 0.14]]]) {
      m.add(tube(pts, pts.map((_, i) => 0.011 - i * 0.002), { seg: 4 }), { bone: BONE.torso, ramp: glow, mat: MAT.glow, line: 0.5, mirror: true })
    }
    m.add(tube([[0.292, 0.51, 0.135], [0.275, 0.45, 0.14], [0.3, 0.39, 0.128]], [0.009, 0.007, 0.003], { seg: 4 }), { bone: BONE.foreR, ramp: glow, mat: MAT.glow, line: 0.4, mirror: true })
    const green = { ramp: moss, mat: MAT.cloth, line: 0.5 }
    for (const [x, y, z, r, s] of [[0.235, 0.9, 0.01, 0.06, 21], [0.19, 0.89, 0.07, 0.035, 22], [0.11, 0.825, 0.11, 0.028, 23]]) m.add(move(rock(r, r * 0.45, r, { seed: s }), x, y, z), { bone: x > 0.2 ? BONE.armR : BONE.torso, mirror: true, ...green })
    for (const [x, y, z, r] of [[0.02, 0.97, 0.03, 0.05], [-0.05, 0.955, 0.06, 0.028]]) m.add(move(rock(r, r * 0.4, r, { seed: 24 }), x, y, z), { bone: BONE.head, prop: true, ...green })
  } else {
    // A furnace in the chest behind bars, rivets, a slit where two small eyes look out, and levers
    const iron = { ramp: 'iron', mat: MAT.metal }
    coin(m, [0, 0.68, 0.15], 0.082, { bone: BONE.torso, ramp: 'night' }, 0.026)
    coin(m, [0, 0.68, 0.162], 0.064, { bone: BONE.torso, ramp: 'fire', mat: MAT.skin, line: 0 }, 0.02)
    m.add(torus([0, 0.68, 0.176], 0.082, 0.016, 'xy', 18), { bone: BONE.torso, ramp: 'gold', mat: MAT.gold })
    for (const x of [-0.035, 0, 0.035]) m.add(move(box(0.012, 0.15, 0.01), x, 0.68, 0.186), { bone: BONE.torso, ...iron, line: 0.5 })
    m.add(move(box(0.14, 0.036, 0.016), 0, 0.47, 0.1), { bone: BONE.torso, ramp: 'night', line: 0.6 })
    blob(m, [0.026, 0.471, 0.112], 0.012, 0.012, 0.006, { bone: BONE.torso, ramp: 'bone', mat: MAT.glow, line: 0, mirror: true }, 6, 3)
    blob(m, [0.027, 0.47, 0.119], 0.005, 0.005, 0.003, { bone: BONE.torso, ramp: 'night', line: 0, mirror: true }, 5, 2)
    for (const [x, y] of [[0.16, 0.76], [0.175, 0.6], [0.09, 0.8], [0.1, 0.56]]) blob(m, [x, y, 0.135], 0.014, 0.014, 0.012, { bone: BONE.torso, ramp: 'gold', mat: MAT.gold, line: 0.4, mirror: true }, 6, 3)
    for (const [x, lean] of [[0.07, 0.05], [-0.11, -0.07]]) {
      m.add(tube([[x, 0.75, -0.14], [x + lean, 0.92, -0.22]], 0.012, { seg: 5 }), { bone: BONE.torso, ...iron, prop: true })
      blob(m, [x + lean, 0.935, -0.227], 0.028, 0.028, 0.028, { bone: BONE.torso, ramp: 'blood', mat: MAT.plain, prop: true }, 8, 4)
    }
  }
  // What it has lost still hangs about it
  if (spec.debris) for (const [x, y, z, r, s] of [[0.36, 0.98, 0.02, 0.04, 31], [-0.34, 1.02, -0.05, 0.03, 32], [-0.4, 0.62, 0.08, 0.024, 33], [0.19, 1.08, -0.08, 0.026, 34]]) m.add(move(rock(r, r, r, { seed: s }), x, y, z), { bone: BONE.torso, ...skin, prop: true })
  m.frame = null
  m.rig = { shoulder: [0.228, 0.82 * tall, 0.28, 0.55 * tall], thigh: [0.11, 0.25 * tall, 0.17 * tall, 0.09 * tall], hip: 0.43 * tall, neck: 0.84 * tall, top: 1.04 * tall, yaw: -0.22, gait: 'legs' }
  return rest(0.75)
}

/* ── Spiders ── */

/* Each leg on the right side: root, knee, foot and the bones it moves on */
const SPIDER_LEGS = [
  [[0.07, 0.47, 0.1], [0.2, 0.73, 0.2], [0.3, 0.004, 0.27], [BONE.armR, BONE.foreR]],
  [[0.085, 0.47, 0.05], [0.26, 0.77, 0.08], [0.385, 0.004, 0.11], [BONE.torso]],
  [[0.085, 0.47, -0.01], [0.265, 0.74, -0.1], [0.38, 0.004, -0.1], [BONE.thighR, BONE.shinR]],
  [[0.07, 0.47, -0.06], [0.215, 0.69, -0.23], [0.295, 0.004, -0.27], [BONE.torso]],
]

export function spider(m, spec) {
  const { coat = 'plum', mark = 'crimson', eyes = 'glowRed', woman } = spec
  const skin = { ramp: coat, mat: MAT.fur }
  // The great abdomen raised behind, its hourglass, and bristles
  m.add(move(turn(ball(0.165, 0.16, 0.2, { seg: 14, rows: 9 }), 'x', 0.38), 0, 0.6, -0.17), { bone: BONE.torso, ...skin })
  for (const [s, y, z, a] of [[-1, 0.772, -0.118, -0.92], [1, 0.788, -0.19, -1.3]]) m.add(move(turn(prism([[-0.055, s * 0.055], [0.055, s * 0.055], [0, 0]], 0.012), 'x', a), 0, y, z), { bone: BONE.torso, ramp: mark, mat: MAT.glow, line: 0.5 })
  for (const [x, y, z] of [[0.13, 0.69, -0.14], [0.14, 0.64, -0.25], [0.09, 0.74, -0.25], [0.155, 0.57, -0.16], [0.07, 0.68, -0.32]]) spike(m, [x * 0.9, y - 0.02, z], [x * 1.25, y + 0.045, z - 0.03], 0.013, { bone: BONE.torso, ...skin, mirror: true })
  blob(m, [0, 0.47, 0.02], 0.11, 0.085, 0.12, { bone: BONE.torso, ...skin }, 12, 7)
  if (!woman) {
    // Its face: eight eyes and the fangs under them
    blob(m, [0, 0.475, 0.13], 0.082, 0.072, 0.064, { bone: BONE.head, ...skin }, 10, 6)
    eye(m, [0.029, 0.492, 0.19], 0.02, eyes, BONE.head, { mirror: true })
    for (const [x, y, z, r] of [[0.062, 0.506, 0.168, 0.01], [0.015, 0.532, 0.175, 0.009], [0.048, 0.538, 0.158, 0.008]]) eye(m, [x, y, z], r, eyes, BONE.head, { mirror: true })
    m.add(tube([[0.03, 0.445, 0.175], [0.038, 0.375, 0.215]], [0.03, 0.02], { seg: m.seg.limb }), { bone: BONE.head, ...skin, mirror: true })
    horn(m, [[0.038, 0.375, 0.215], [0.034, 0.325, 0.232], [0.012, 0.295, 0.215]], 0.018, { bone: BONE.head, ramp: 'bone', mat: MAT.bone, mirror: true })
  }
  for (const [root, knee, foot, bones] of SPIDER_LEGS) {
    const mid = knee.map((v, i) => (v + foot[i]) / 2)
    mid[0] += 0.026
    m.add(tube([root, knee.map((v, i) => (v + root[i]) / 2 + (i === 1 ? 0.035 : 0)), knee], [0.03, 0.028, 0.022], { seg: m.seg.limb }), { bone: bones[0], ...skin, mirror: true })
    m.add(tube([knee, mid, foot], [0.022, 0.016, 0.004], { seg: m.seg.limb }), { bone: bones.at(-1), ...skin, mirror: true })
    blob(m, knee, 0.027, 0.027, 0.027, { bone: bones[0], ramp: coat, mat: MAT.fur, mirror: true, shade: 0.8 }, 7, 4)
  }
  if (spec.threads) for (const x of [-0.035, 0.03]) m.add(tube([[x * 2.2, 1.12, -0.2], [x, 0.74, -0.2]], 0.0035, { seg: 4 }), { bone: BONE.torso, ramp: 'white', line: 0, prop: true })
  if (woman) framed(m, woman, { scale: 0.8, at: [0, 0.03, 0.05] })
  m.rig = { shoulder: [0.07, 0.47, 0.2, 0.73], thigh: [0.085, 0.24, 0.23, 0.06], hip: 0.47, neck: 0.47, pivot: [0.1, -0.01], top: woman ? 1.18 : 0.95, yaw: woman ? -0.55 : -0.18, gait: 'crawl' }
  return rest(0.6)
}

/* ── Wings ── */

/* A feather lying along +x, pointed */
const feather = (len, w) => prism([[0, -w * 0.45], [len * 0.69, -w * 0.52], [len, 0], [len * 0.69, w * 0.52], [0, w * 0.45]], 0.008)

export function raven(m) {
  const plume = { ramp: 'soot', mat: MAT.fur }
  const sheen = { ramp: 'night', mat: MAT.fur }
  const horny = { ramp: 'iron', mat: MAT.leather }
  // Bird's legs and toes
  m.add(tube([[0.062, 0.31, -0.01], [0.072, 0.2, 0.025]], [0.05, 0.022], { seg: m.seg.limb }), { bone: BONE.thighR, ...plume, mirror: true })
  m.add(tube([[0.072, 0.2, 0.025], [0.07, 0.03, -0.002]], [0.017, 0.014], { seg: m.seg.small }), { bone: BONE.shinR, ...horny, mirror: true })
  for (const [dx, dz] of [[-0.035, 0.075], [0.002, 0.095], [0.042, 0.07], [0, -0.055]]) horn(m, [[0.07, 0.03, -0.002], [0.07 + dx * 0.6, 0.02, dz * 0.65], [0.07 + dx, 0.006, dz]], 0.011, { bone: BONE.shinR, ...horny, mirror: true })
  const rings = [{ y: 0.24, a: 0.035, b: 0.035, bk: 0.05, z: -0.04 }, { y: 0.31, a: 0.12, b: 0.11, bk: 0.135, z: -0.02 }, { y: 0.46, a: 0.165, b: 0.165, bk: 0.145 }, { y: 0.6, a: 0.152, b: 0.14, bk: 0.125, z: 0.012 }, { y: 0.73, a: 0.106, b: 0.098, bk: 0.096, z: 0.03 }, { y: 0.81, a: 0.078, b: 0.078, bk: 0.078, z: 0.045 }]
  m.add(loft(rings, { seg: m.seg.torso }), { bone: BONE.torso, ...plume })
  // Rows of breast feathers, pointed down
  for (const [y, n, len] of [[0.7, 3, 0.085], [0.63, 4, 0.095], [0.54, 5, 0.1], [0.44, 5, 0.1], [0.35, 4, 0.09]]) {
    const r = ringAt(rings, y)
    for (let i = 0; i < n; i++) {
      const a = Math.PI / 2 + (i - (n - 1) / 2) * 0.33
      const [x, , z] = ringPoint({ ...r, a: r.a + 0.008, b: r.b + 0.008, bk: r.bk }, a)
      m.add(move(turn(turn(feather(len, 0.048), 'z', -Math.PI / 2), 'y', Math.PI / 2 - a), x, y, z), { bone: BONE.torso, ...(i % 2 ? sheen : plume), line: 0.45 })
    }
  }
  blob(m, [0, 0.875, 0.06], 0.108, 0.1, 0.108, { bone: BONE.head, ...plume }, 14, 8)
  for (const [x, y, z] of [[0, 0.975, 0.03], [0.038, 0.955, 0.02], [-0.038, 0.955, 0.02]]) spike(m, [x, y - 0.025, z], [x * 1.9, y + 0.035, z - 0.065], 0.022, { bone: BONE.head, ...sheen })
  // The heavy beak, hooked, a little open
  m.add(tube([[0, 0.882, 0.14], [0, 0.868, 0.225], [0, 0.842, 0.285], [0, 0.808, 0.305]], [0.05, 0.034, 0.018, 0.002], { seg: m.seg.limb, flat: 0.72, thin: [1, 0, 0] }), { bone: BONE.head, ...horny })
  m.add(tube([[0, 0.838, 0.14], [0, 0.812, 0.22], [0, 0.806, 0.265]], [0.028, 0.017, 0.002], { seg: m.seg.small, flat: 0.72, thin: [1, 0, 0] }), { bone: BONE.head, ...horny, shade: 0.75 })
  eye(m, [0.05, 0.902, 0.148], 0.019, 'glowAmber', BONE.head, { mirror: true })
  // A scribe's spectacles
  for (const x of [-0.05, 0.05]) m.add(torus([x, 0.902, 0.172], 0.036, 0.005, 'xy', 14), { bone: BONE.head, ramp: 'gold', mat: MAT.gold, line: 0.4 })
  m.add(tube([[0, 0.915, 0.19], [0.016, 0.908, 0.178]], 0.004, { seg: 4 }), { bone: BONE.head, ramp: 'gold', mat: MAT.gold, line: 0, mirror: true })
  // Wings folded like sleeves: layers of long feathers on the arm bones
  for (const [bone, x, y, z, len, lean, i] of [[BONE.armR, 0.15, 0.68, 0.005, 0.2, 0.18, 0], [BONE.armR, 0.168, 0.64, -0.035, 0.24, 0.12, 1], [BONE.armR, 0.155, 0.63, 0.04, 0.17, 0.05, 2],
    [BONE.foreR, 0.19, 0.5, -0.02, 0.24, 0.16, 3], [BONE.foreR, 0.2, 0.5, 0.025, 0.2, 0.04, 4], [BONE.foreR, 0.185, 0.48, -0.06, 0.22, 0.28, 5]]) {
    m.add(move(turn(turn(feather(len, 0.085), 'z', -Math.PI / 2 + lean), 'y', 0.5), x, y, z), { bone, ...(i % 2 ? sheen : plume), mirror: true, line: 0.7 })
  }
  m.add(tube([[0.13, 0.71, 0.01], [0.18, 0.62, 0], [0.19, 0.5, -0.01]], [0.04, 0.032, 0.02], { seg: m.seg.limb }), { bone: BONE.armR, ...plume, mirror: true })
  // The tail feathers, down and back
  for (const [dx, len, i] of [[0, 0.25, 0], [0.05, 0.22, 1], [-0.05, 0.22, 1]]) m.add(move(turn(turn(feather(len, 0.075), 'z', -Math.PI / 2 + dx * 3), 'x', 0.75), dx, 0.33, -0.12 - i * 0.006), { bone: BONE.tail, ...(i ? plume : sheen), prop: dx !== 0 })
  // The red book clasped to the breast, the white quill, and the ink on the pedestal
  const book = (w, h, d, dz, o) => m.add(move(turn(box(w, h, d), 'z', 0.16), -0.035, 0.49, 0.19 + dz), { bone: BONE.torso, prop: true, ...o })
  book(0.15, 0.185, 0.045, 0, { ramp: 'blood', mat: MAT.leather })
  book(0.132, 0.17, 0.038, 0.008, { ramp: 'bone', mat: MAT.bone, line: 0 })
  book(0.15, 0.185, 0.012, 0.032, { ramp: 'blood', mat: MAT.leather })
  coin(m, [-0.035, 0.49, 0.231], 0.028, { bone: BONE.torso, ramp: 'gold', mat: MAT.gold, prop: true })
  m.add(tube([[0.13, 0.4, 0.17], [0.18, 0.56, 0.2], [0.245, 0.74, 0.19]], [0.007, 0.006, 0.002], { seg: 4 }), { bone: BONE.foreR, ramp: 'bone', mat: MAT.bone, prop: true })
  m.add(move(turn(prism([[0, -0.11], [0.034, -0.05], [0.04, 0.04], [0, 0.1], [-0.026, 0.02], [-0.02, -0.07]], 0.006), 'z', -0.33), 0.222, 0.69, 0.196), { bone: BONE.foreR, ramp: 'white', mat: MAT.cloth, prop: true })
  m.add(move(loft([{ y: 0, a: 0.032, b: 0.032, bk: 0.032 }, { y: 0.03, a: 0.04, b: 0.04, bk: 0.04 }, { y: 0.052, a: 0.018, b: 0.018, bk: 0.018 }, { y: 0.065, a: 0.022, b: 0.022, bk: 0.022 }], { seg: 10 }), -0.17, 0, 0.12), { bone: BONE.base, ramp: 'iron', mat: MAT.metal, prop: true })
  m.rig = { shoulder: [0.14, 0.68, 0.18, 0.5], thigh: [0.068, 0.2, 0.11, 0.04], hip: 0.31, neck: 0.78, top: 1.02, yaw: -0.3, gait: 'legs' }
  return rest(0.75)
}

export function phoenix(m) {
  const fire = { ramp: 'fire', mat: MAT.fur }
  const gold = { ramp: 'sun', mat: MAT.gold }
  const rings = [{ y: 0.42, a: 0.03, b: 0.03, bk: 0.04, z: -0.03 }, { y: 0.5, a: 0.095, b: 0.09, bk: 0.1 }, { y: 0.62, a: 0.125, b: 0.13, bk: 0.11 }, { y: 0.73, a: 0.09, b: 0.09, bk: 0.085, z: 0.02 }, { y: 0.84, a: 0.048, b: 0.048, bk: 0.05, z: 0.045 }]
  m.add(loft(rings, { seg: m.seg.torso }), { bone: BONE.torso, ...fire })
  bellyPlates(m, rings, 0.5, 0.76, 4, 'sun')
  blob(m, [0, 0.9, 0.065], 0.072, 0.07, 0.078, { bone: BONE.head, ...fire }, 12, 7)
  m.add(tube([[0, 0.905, 0.13], [0, 0.89, 0.185], [0, 0.856, 0.205]], [0.03, 0.017, 0.002], { seg: m.seg.limb, flat: 0.75, thin: [1, 0, 0] }), { bone: BONE.head, ...gold })
  spike(m, [0, 0.87, 0.125], [0, 0.85, 0.172], 0.016, { bone: BONE.head, ...gold })
  eye(m, [0.034, 0.915, 0.128], 0.014, 'glowAmber', BONE.head, { mirror: true })
  // A crest of flames, licking back
  for (const [x, h, lean] of [[0, 0.17, 0.06], [0.032, 0.12, 0.09], [-0.032, 0.12, 0.09]]) {
    m.add(tube([[x * 0.6, 0.945, 0.05], [x * 1.4, 0.945 + h * 0.55, 0.05 - lean * 0.3], [x * 1.9, 0.945 + h, 0.05 - lean * 1.5]], [0.03, 0.022, 0.002], { seg: m.seg.small, flat: 0.45, thin: [0, 0, 1] }), { bone: BONE.head, ramp: 'fire', mat: MAT.glow, line: 0.5 })
  }
  // Wings spread wide: two rows of long feathers
  const outer = m.d
  m.d = { ...outer, shoulder: 0.73, torso: 0.9 }
  wings(m, 'fire', { tips: 'crimson', size: 1.1 })
  m.d = outer
  for (const [len, angle] of [[0.24, 0.95], [0.27, 0.55], [0.25, 0.16], [0.2, -0.22]]) {
    m.add(move(turn(feather(len, 0.06), 'z', angle), 0.075, 0.69, -0.075), { bone: BONE.wingR, ramp: 'sun', mat: MAT.glow, line: 0.5, mirror: true })
  }
  // Long streamers of the tail, and talons drawn up
  for (const [x, len, ramp] of [[0, 0.4, 'fire'], [0.06, 0.32, 'crimson'], [-0.06, 0.32, 'crimson'], [0.11, 0.24, 'fire'], [-0.11, 0.24, 'fire']]) {
    const pts = [[x * 0.3, 0.47, -0.08], [x * 0.9, 0.47 - len * 0.45, -0.14], [x * 1.5, 0.47 - len * 0.82, -0.1], [x * 1.3, 0.47 - len, -0.02]]
    m.add(tube(pts, [0.026, 0.028, 0.02, 0.002], { seg: m.seg.small, flat: 0.35, thin: [0, 0, 1] }), { bone: BONE.tail, ramp, mat: MAT.fur, prop: x !== 0 })
    coin(m, [x * 1.5, 0.47 - len * 0.82, -0.085], 0.022, { bone: BONE.tail, ramp: 'sun', mat: MAT.glow, prop: x !== 0, line: 0.4 })
  }
  for (const k of [-1, 1]) horn(m, [[0.05, 0.48, 0.05], [0.058 + k * 0.012, 0.43, 0.085], [0.06 + k * 0.022, 0.395, 0.08]], 0.014, { bone: BONE.torso, ...gold, mirror: true })
  // Embers it has not yet burnt out
  for (const [x, y, z, r] of [[0.3, 0.36, 0.02, 0.014], [-0.26, 0.3, 0.06, 0.01], [0.2, 0.19, -0.05, 0.009], [-0.16, 0.16, 0, 0.013], [-0.34, 0.5, -0.02, 0.008]]) blob(m, [x, y, z], r, r * 1.3, r, { bone: BONE.torso, ramp: 'glowAmber', mat: MAT.glow, line: 0, prop: true }, 6, 3)
  m.rig = { shoulder: [0.08, 0.73, 0.2, 0.62], thigh: [0.06, 0.3, 0.1, 0.1], hip: 0.45, neck: 0.83, top: 1.08, float: 0.05, gait: 'float' }
  return rest(0.6)
}

export function moth(m) {
  const fur = { ramp: 'fur', mat: MAT.fur }
  const dark = { ramp: 'night', mat: MAT.fur }
  // Striped abdomen, furred thorax and ruff
  m.add(loft([{ y: 0.3, a: 0.015, b: 0.015, bk: 0.015 }, { y: 0.37, a: 0.062, b: 0.06, bk: 0.06 }, { y: 0.48, a: 0.085, b: 0.08, bk: 0.08 }, { y: 0.6, a: 0.062, b: 0.06, bk: 0.06 }], { seg: 14 }), { bone: BONE.torso, ...fur, shade: (x, y) => (Math.floor(y * 28) % 2 ? 0.55 : 1) })
  blob(m, [0, 0.67, 0], 0.092, 0.092, 0.088, { bone: BONE.torso, ...fur }, 12, 8)
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI * (-0.2 + (i / 8) * 1.4)
    spike(m, [Math.cos(a) * 0.07, 0.7 + Math.sin(a) * 0.055, 0.04], [Math.cos(a) * 0.14, 0.69 + Math.sin(a) * 0.11, 0.035], 0.026, { bone: BONE.torso, ...fur })
  }
  blob(m, [0, 0.81, 0.035], 0.076, 0.066, 0.066, { bone: BONE.head, ...dark }, 12, 7)
  eye(m, [0.042, 0.815, 0.088], 0.028, 'glowRed', BONE.head, { mirror: true })
  // Feathered antennae
  const horns = [[0.022, 0.862, 0.06], [0.07, 0.97, 0.08], [0.17, 1.03, 0.055]]
  m.add(tube(horns, [0.009, 0.007, 0.003], { seg: 4 }), { bone: BONE.head, ...dark, mirror: true })
  for (let i = 1; i <= 6; i++) {
    const t = i / 7, a = horns[t < 0.5 ? 0 : 1], b = horns[t < 0.5 ? 1 : 2], k = (t % 0.5) * 2
    const p = a.map((v, j) => v + (b[j] - v) * k)
    for (const [dx, dy] of [[0.034, -0.004], [-0.012, 0.032]]) spike(m, p, [p[0] + dx, p[1] + dy, p[2]], 0.004, { bone: BONE.head, ...fur, mirror: true, line: 0.3 })
  }
  // Two pairs of wings, each with its eye
  const upper = [[0, 0], [0.12, 0.18], [0.29, 0.27], [0.4, 0.25], [0.41, 0.14], [0.35, 0.03], [0.26, -0.01], [0.16, -0.04], [0.07, -0.035]]
  const lower = [[0, 0], [0.19, -0.015], [0.3, -0.1], [0.29, -0.2], [0.21, -0.27], [0.17, -0.34], [0.13, -0.25], [0.06, -0.17]]
  for (const [shape, root, ramp, spot, r] of [[upper, [0.05, 0.69, -0.05], 'plum', [0.29, 0.16], 0.062], [lower, [0.04, 0.6, -0.065], 'violet', [0.18, -0.16], 0.046]]) {
    const place = (g) => turn(move(g, ...root), 'y', 0.22, root)
    const add = (g, o) => m.add(place(g), { bone: BONE.wingR, mirror: true, ...o })
    add(prism(shape, 0.008), { ramp, mat: MAT.fur, shade: 0.85 })
    add(tube([...shape.slice(1), shape[0]].map(([x, y]) => [x, y, 0]), 0.008, { seg: 4 }), { ramp: 'night', mat: MAT.fur, line: 0.4 })
    for (const [x, y] of [shape[2], shape[4]]) add(tube([[0, 0, 0.006], [x * 0.9, y * 0.9, 0.006]], 0.004, { seg: 4 }), { ramp: 'night', line: 0 })
    for (const [k, c, mat, z] of [[1, 'gold', MAT.gold, 0.006], [0.66, 'night', MAT.plain, 0.009], [0.3, 'glowViolet', MAT.glow, 0.012]]) {
      add(move(prism(Array.from({ length: 12 }, (_, i) => [Math.cos((i / 12) * TAU) * r * k, Math.sin((i / 12) * TAU) * r * k]), 0.006), spot[0], spot[1], z), { ramp: c, mat, line: 0 })
    }
  }
  for (const [y, z, out] of [[0.62, 0.06, 0.1], [0.55, 0.07, 0.08], [0.48, 0.07, 0.07]]) horn(m, [[0.05, y, z - 0.02], [0.05 + out * 0.6, y - 0.03, z + 0.03], [0.05 + out * 0.7, y - 0.11, z + 0.045]], 0.012, { bone: BONE.torso, ...dark, mirror: true })
  m.rig = { shoulder: [0.08, 0.66, 0.2, 0.55], thigh: [0.06, 0.3, 0.1, 0.1], hip: 0.45, neck: 0.75, top: 1.05, float: 0.075, gait: 'float' }
  return rest(0.6)
}

/* ── Things with too many eyes or mouths ── */

export function watcher(m) {
  const flesh = { ramp: 'plum', mat: MAT.skin }
  blob(m, [0, 0.64, -0.02], 0.2, 0.19, 0.17, { bone: BONE.head, ...flesh }, 18, 12)
  // The great eye: white, iris, slit, a glint, and heavy lids
  blob(m, [0, 0.665, 0.11], 0.128, 0.118, 0.07, { bone: BONE.head, ramp: 'bone', mat: MAT.skin, line: 0.6 }, 16, 10)
  blob(m, [0, 0.66, 0.168], 0.068, 0.068, 0.026, { bone: BONE.head, ramp: 'glowGreen', mat: MAT.glow, line: 0.5 }, 14, 6)
  blob(m, [0, 0.66, 0.19], 0.018, 0.052, 0.012, { bone: BONE.head, ramp: 'night', line: 0 }, 8, 6)
  blob(m, [0.028, 0.69, 0.196], 0.012, 0.012, 0.006, { bone: BONE.head, ramp: 'white', mat: MAT.glow, line: 0, prop: true }, 6, 3)
  // Each lid from the middle out, and its mirror
  const lid = (up, lift) => Array.from({ length: 5 }, (_, i) => {
    const a = (0.5 + i / 8) * Math.PI
    return [-Math.cos(a) * 0.142, 0.665 + up * (Math.sin(a) * lift), 0.11 + Math.sin(a) * 0.072 + 0.012]
  })
  m.add(tube(lid(1, 0.116), [0.024, 0.023, 0.021, 0.018, 0.01], { seg: m.seg.limb, caps: 'end' }), { bone: BONE.head, ...flesh, mirror: true })
  m.add(tube(lid(-1, 0.108), [0.017, 0.016, 0.015, 0.013, 0.008], { seg: m.seg.limb, caps: 'end' }), { bone: BONE.head, ...flesh, shade: 0.85, mirror: true })
  for (const [a, b] of [[[0.112, 0.69, 0.14], [0.06, 0.668, 0.176]], [[0.098, 0.63, 0.152], [0.062, 0.64, 0.176]]]) m.add(tube([a, b], [0.006, 0.0015], { seg: 4 }), { bone: BONE.head, ramp: 'blood', line: 0, mirror: true })
  // A mouthful of teeth underneath
  blob(m, [0, 0.51, 0.1], 0.098, 0.038, 0.052, { bone: BONE.torso, ramp: 'night', line: 0.6, mat: MAT.plain }, 12, 6)
  for (const x of [0.018, 0.05, 0.078]) {
    spike(m, [x, 0.54, 0.15 - x * 0.35], [x, 0.503, 0.158 - x * 0.35], 0.012, { bone: BONE.torso, ramp: 'bone', mat: MAT.bone, mirror: true, line: 0.4 })
    spike(m, [x + 0.014, 0.478, 0.14 - x * 0.35], [x + 0.014, 0.508, 0.15 - x * 0.35], 0.01, { bone: BONE.torso, ramp: 'bone', mat: MAT.bone, mirror: true, line: 0.4 })
  }
  // Stalks with lesser eyes
  for (const [pts, bone, pair] of [[[[0, 0.8, -0.03], [0, 0.96, -0.01], [0, 1.03, 0.07]], BONE.head, false], [[[0.1, 0.77, -0.02], [0.2, 0.9, 0], [0.26, 0.955, 0.075]], BONE.armR, true], [[[0.17, 0.66, -0.02], [0.29, 0.72, 0.02], [0.355, 0.68, 0.085]], BONE.foreR, true]]) {
    m.add(tube(pts, [0.034, 0.02, 0.018], { seg: m.seg.limb }), { bone, ...flesh, mirror: pair })
    const [x, y, z] = pts[2]
    blob(m, [x, y, z], 0.042, 0.042, 0.04, { bone, ...flesh, mirror: pair }, 10, 6)
    eye(m, [x, y, z + 0.035], 0.019, 'glowGreen', bone, { mirror: pair })
  }
  // Tentacles, drifting
  for (const [x, z, sway, len] of [[0.045, 0.02, 1, 0.3], [0.11, -0.04, 1.6, 0.26], [0.06, -0.09, -0.5, 0.33]]) {
    const top = 0.5
    m.add(tube([[x, top, z], [x + 0.05 * sway, top - len * 0.45, z + 0.04], [x + 0.01 * sway, top - len * 0.78, z + 0.01], [x + 0.07 * sway, top - len, z + 0.055]], [0.036, 0.026, 0.017, 0.003], { seg: m.seg.limb }), { bone: BONE.hem, ...flesh, mirror: true })
  }
  m.rig = { shoulder: [0.12, 0.74, 0.22, 0.7], thigh: [0.06, 0.3, 0.1, 0.1], hip: 0.47, neck: 0.62, top: 1.04, float: 0.07, gait: 'float' }
  return rest(0.6)
}

export function devourer(m) {
  const hide = { ramp: 'blood', mat: MAT.skin }
  const tooth = { ramp: 'bone', mat: MAT.bone }
  const legs = { mirror: true, ...hide }
  limb(m, [[0.11, 0.3, -0.02], [0.14, 0.17, 0.05]], [0.08, 0.05], [BONE.thighR], legs)
  limb(m, [[0.14, 0.17, 0.05], [0.14, 0.04, 0.02]], [0.05, 0.035], [BONE.shinR], legs)
  blob(m, [0.14, 0.03, 0.055], 0.055, 0.03, 0.072, { bone: BONE.shinR, ...legs }, 8, 4)
  claws(m, [0.14, 0.028, 0.105], 0.018, { bone: BONE.shinR, mirror: true })
  // The body is mostly jaw: the lower one, the dark of the throat, the upper one that snaps
  blob(m, [0, 0.36, -0.01], 0.2, 0.11, 0.17, { bone: BONE.torso, ...hide }, 18, 9)
  blob(m, [0, 0.475, 0.05], 0.176, 0.085, 0.146, { bone: BONE.torso, ramp: 'night', line: 0 }, 14, 7)
  blob(m, [0, 0.47, 0.1], 0.07, 0.04, 0.08, { bone: BONE.torso, ramp: 'glowRed', mat: MAT.glow, line: 0 }, 10, 5)
  m.add(tube([[0, 0.45, 0.08], [0, 0.44, 0.2], [0.035, 0.38, 0.25], [0.075, 0.33, 0.24]], [0.05, 0.04, 0.03, 0.008], { seg: m.seg.limb, flat: 0.45, thin: [0, 1, 0] }), { bone: BONE.torso, ramp: 'crimson', mat: MAT.skin, prop: true })
  blob(m, [0, 0.66, -0.02], 0.235, 0.17, 0.2, { bone: BONE.head, ...hide }, 20, 11)
  for (let i = 0; i < 6; i++) {
    const a = 0.12 + i * 0.22
    const up = [Math.sin(a) * 0.19, 0.565 - (i % 2) * 0.004, 0.02 + Math.cos(a) * 0.155]
    spike(m, up, [up[0] * 1.02, up[1] - (i === 2 ? 0.085 : 0.055), up[2] + 0.012], i === 2 ? 0.022 : 0.015, { bone: BONE.head, ...tooth, mirror: true, line: 0.45 })
    const low = [Math.sin(a + 0.11) * 0.172, 0.425, 0.012 + Math.cos(a + 0.11) * 0.14]
    spike(m, low, [low[0] * 1.02, low[1] + (i === 1 ? 0.075 : 0.045), low[2] + 0.012], i === 1 ? 0.019 : 0.013, { bone: BONE.torso, ...tooth, mirror: true, line: 0.45 })
  }
  // Three eyes, hard brows and two horns
  eye(m, [0.092, 0.69, 0.16], 0.03, 'glowAmber', BONE.head, { mirror: true })
  eye(m, [0, 0.765, 0.16], 0.024, 'glowAmber', BONE.head)
  horn(m, [[0.035, 0.74, 0.175], [0.1, 0.728, 0.185], [0.17, 0.75, 0.13]], 0.024, { bone: BONE.head, ...hide, mirror: true })
  horn(m, [[0.14, 0.78, 0.0], [0.27, 0.87, -0.01], [0.28, 1.01, 0.07]], 0.052, { bone: BONE.head, ...tooth, mirror: true })
  for (const [y, z] of [[0.84, -0.04], [0.81, -0.13], [0.72, -0.2], [0.56, -0.19]]) spike(m, [0, y - 0.03, z + 0.02], [0, y + 0.05, z - 0.06], 0.035, { bone: y > 0.6 ? BONE.head : BONE.torso, ramp: 'soot', mat: MAT.bone })
  // Short arms that only reach to shovel food in
  limb(m, [[0.19, 0.46, 0.02], [0.3, 0.35, 0.06], [0.28, 0.27, 0.17]], [0.055, 0.035, 0.03], [BONE.armR, BONE.foreR], legs)
  claws(m, [0.28, 0.262, 0.2], 0.018, { bone: BONE.foreR, mirror: true })
  m.add(tube([[0, 0.34, -0.14], [0.05, 0.2, -0.26], [0.17, 0.11, -0.25], [0.27, 0.13, -0.14]], [0.07, 0.048, 0.032, 0.012], { seg: m.seg.limb }), { bone: BONE.tail, ...hide, prop: true })
  for (const [a, b] of [[[0.07, 0.19, -0.27], [0.07, 0.27, -0.33]], [[0.17, 0.12, -0.26], [0.19, 0.2, -0.32]], [[0.27, 0.13, -0.14], [0.33, 0.2, -0.09]]]) spike(m, a, b, 0.024, { bone: BONE.tail, ...tooth, prop: true })
  m.rig = { shoulder: [0.19, 0.46, 0.3, 0.35], thigh: [0.11, 0.17, 0.13, 0.05], hip: 0.3, neck: 0.48, top: 0.98, yaw: -0.2, gait: 'tailed' }
  return rest(0.7)
}

/* A hydra's head at `at`, looking along +z: its mood is in the lids and the brows */
function hydraHead(m, [x, y, z], k, { mood, eyes, bone, skin }) {
  const at = (dx, dy, dz) => [x + dx * k, y + dy * k, z + dz * k]
  const long = (rows) => rows.map(([dz, dy, a, up, down]) => [z + dz * k, y + dy * k, a * k, up * k, down * k])
  const o = { bone, ...skin }
  // The skull and jaws
  const half = (g, more) => m.add(move(g, x, 0, 0), { ...o, ...more })
  half(barrel(long([[-0.06, 0.005, 0.042, 0.042, 0.042], [-0.01, 0.02, 0.078, 0.062, 0.05], [0.055, 0.008, 0.056, 0.038, 0.032], [0.12, -0.006, 0.04, 0.027, 0.022], [0.14, -0.012, 0.016, 0.012, 0.01]]), m.seg.limb + 2))
  half(barrel(long([[-0.03, -0.042, 0.046, 0.018, 0.022], [0.05, -0.052, 0.035, 0.012, 0.016], [0.115, -0.05, 0.015, 0.008, 0.01]]), m.seg.limb), { shade: 0.82 })
  const bony = { bone, ramp: 'bone', mat: MAT.bone, line: 0.4 }
  for (const s of [-1, 1]) {
    for (const [dz, dx] of [[0.065, 0.04], [0.105, 0.028]]) spike(m, at(s * dx, -0.012, dz), at(s * dx, -0.042, dz + 0.004), 0.007 * k, bony)
    spike(m, at(s * 0.034, 0.062, -0.035), at(s * 0.065, 0.11, -0.115), 0.016 * k, bony)
  }
  // Eyes and brows: each head has its own, so they are not mirrored
  for (const s of [-1, 1]) {
    const lid = mood === 'tired' ? 0.45 : mood === 'side' && s < 0 ? 0.6 : 1
    const look = mood === 'side' ? 0.011 : 0
    m.add(move(ball(0.022 * k, 0.019 * k * lid, 0.012 * k, { seg: 8, rows: 4 }), ...at(s * 0.038, 0.035, 0.052)), { bone, ramp: 'night', line: 0, prop: true })
    m.add(move(ball(0.013 * k, 0.012 * k * lid, 0.01 * k, { seg: 8, rows: 4 }), ...at(s * 0.038 + look, 0.034, 0.061)), { bone, ramp: eyes, mat: MAT.glow, line: 0.3, prop: true })
    const slant = mood === 'angry' ? [0.046, 0.075] : mood === 'tired' ? [0.062, 0.047] : s > 0 ? [0.068, 0.078] : [0.052, 0.056]
    horn(m, [at(s * 0.012, slant[0], 0.066), at(s * 0.042, (slant[0] + slant[1]) / 2 + 0.006, 0.058), at(s * 0.07, slant[1], 0.028)], 0.013 * k, { ...o, prop: true, line: 0.4 })
  }
  for (const s of [-1, 1]) m.add(move(ball(0.007 * k, 0.006 * k, 0.006 * k, { seg: 6, rows: 3 }), ...at(s * 0.018, 0.012, 0.132)), { bone, ramp: 'night', line: 0, prop: true })
}

export function hydra(m, spec) {
  const skin = { ramp: 'teal', mat: MAT.scale }
  const legs = { mirror: true, ...skin }
  const eyes = spec.eyes || 'glowAmber'
  const big = spec.big || 1
  limb(m, [[0.11, 0.3, -0.02], [0.16, 0.16, 0.06]], [0.092, 0.055], [BONE.thighR], legs)
  limb(m, [[0.16, 0.16, 0.06], [0.155, 0.045, 0.02]], [0.055, 0.038], [BONE.shinR], legs)
  blob(m, [0.155, 0.032, 0.055], 0.06, 0.032, 0.08, { bone: BONE.shinR, ...legs }, 8, 4)
  claws(m, [0.155, 0.03, 0.115], 0.019, { bone: BONE.shinR, mirror: true })
  const rings = [{ y: 0.19, a: 0.05, b: 0.05, bk: 0.06 }, { y: 0.26, a: 0.165, b: 0.14, bk: 0.155, z: -0.01 }, { y: 0.39, a: 0.2, b: 0.172, bk: 0.17 }, { y: 0.51, a: 0.165, b: 0.13, bk: 0.135 }, { y: 0.59, a: 0.07, b: 0.06, bk: 0.075 }]
  m.add(loft(rings, { seg: m.seg.torso }), { bone: BONE.torso, ...skin })
  bellyPlates(m, rings, 0.24, 0.52, 4, spec.belly || 'moss')
  // The middle neck, and one on each side on the arm bones, so that they sway and lunge
  m.add(tube([[0, 0.48, 0.02], [0, 0.66, -0.035], [0, 0.82, 0.0], [0, 0.9, 0.07]], [0.082, 0.056, 0.047, 0.044], { seg: m.seg.limb + 2 }), { bone: BONE.torso, ...skin })
  limb(m, [[0.11, 0.47, 0], [0.22, 0.62, -0.03], [0.285, 0.73, 0.05]], [0.068, 0.046, 0.038], [BONE.armR, BONE.foreR], legs)
  hydraHead(m, [0, 0.935, 0.12], 1.12 * big, { mood: 'angry', eyes, bone: BONE.head, skin })
  hydraHead(m, [0.29, 0.755, 0.1], 0.92 * big, { mood: 'side', eyes, bone: BONE.foreR, skin })
  hydraHead(m, [-0.29, 0.755, 0.1], 0.92 * big, { mood: 'tired', eyes, bone: BONE.foreL, skin })
  // Ridge spines down the neck and back, and the tail curled to one side
  for (const [y, z] of [[0.87, -0.02], [0.77, -0.085], [0.66, -0.09], [0.54, -0.135], [0.42, -0.165]]) spike(m, [0, y - 0.02, z + 0.02], [0, y + 0.035, z - 0.06], 0.028, { bone: BONE.torso, ramp: 'moss', mat: MAT.bone })
  m.add(tube([[0, 0.3, -0.13], [0.03, 0.14, -0.27], [0.16, 0.06, -0.26], [0.27, 0.06, -0.12], [0.29, 0.09, 0.0]], [0.09, 0.06, 0.04, 0.024, 0.008], { seg: m.seg.limb }), { bone: BONE.tail, ...skin, prop: true })
  m.rig = { shoulder: [0.11, 0.47, 0.22, 0.62], thigh: [0.12, 0.16, 0.14, 0.05], hip: 0.3, neck: 0.82, top: spec.big ? 1.18 : 1.08, yaw: -0.18, gait: 'tailed' }
  return rest(0.65)
}

/* ── Twins ── */

export function twins(m, spec) {
  framed(m, spec.twin, { scale: 0.88, at: [0.175, 0.03, 0] })
  framed(m, spec.twin, { scale: 0.88, at: [-0.175, 0.03, 0], flip: true })
  // The clover they share, with a leaf too many
  const leaf = [[0, 0], [0.03, 0.035], [0.035, 0.075], [0.014, 0.088], [0, 0.074], [-0.014, 0.088], [-0.035, 0.075], [-0.03, 0.035]]
  for (let i = 0; i < 5; i++) {
    const place = (g) => move(turn(stretch(g, 1.5, 1.5, 1.2), 'z', (i / 5) * TAU + 0.25), 0, 0.68, 0.22)
    m.add(place(prism(leaf, 0.016)), { bone: BONE.torso, ramp: 'night', mat: MAT.cloth, prop: true })
    m.add(place(tube([[0, 0.008, 0.012], [0, 0.066, 0.012]], [0.006, 0.0025], { seg: 4 })), { bone: BONE.torso, ramp: 'glowGreen', mat: MAT.glow, line: 0, prop: true })
  }
  m.add(tube([[0, 0.67, 0.215], [0.016, 0.57, 0.215], [0.062, 0.5, 0.2]], [0.012, 0.009, 0.004], { seg: 5 }), { bone: BONE.torso, ramp: 'moss', mat: MAT.cloth, prop: true })
  blob(m, [0, 0.68, 0.245], 0.028, 0.028, 0.016, { bone: BONE.torso, ramp: 'glowGreen', mat: MAT.glow, line: 0.5, prop: true }, 8, 4)
  m.rig = { hip: 0.46, neck: 0.84, top: 1.18, float: 0.045, gait: 'float' }
  return rest(0)
}

export const BEASTS = { wolf, horse, dragon, golem, spider, raven, phoenix, moth, watcher, devourer, hydra, twins }
