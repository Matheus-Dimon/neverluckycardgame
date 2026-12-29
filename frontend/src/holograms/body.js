/*
 * How a figure stands, runs and strikes: poses as numbers, written into the uniforms the shader turns
 * the joints with (model/material.js; the skeleton is in model/rig.js).
 *
 * Angles in radians. arm: [forward, out to the side, elbow]   leg: how far the knee is raised (0 to 1)
 */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

/*
 * From the hip down, by gait (gaits.js): how much of the stride the figure takes, how far its cloth or its
 * tail sways, and how far a tail beside the legs wags (in the units of a figure).
 */
export const GAIT = {
  legs: { stride: 1, sway: 0, wag: 0 }, tailed: { stride: 0.8, sway: 0, wag: 0.035 }, robe: { stride: 0.35, sway: 0.01, wag: 0 },
  tail: { stride: 0, sway: 0.03, wag: 0 }, float: { stride: 0, sway: 0.045, wag: 0 }, whole: { stride: 0, sway: 0, wag: 0 }, crawl: { stride: 0.35, sway: 0, wag: 0 },
}

export const restPose = () => ({ left: [0, 0, 0], right: [0, 0, 0], legs: [0, 0], shift: 0, dip: 0, tilt: 0, nod: 0 })

/** Standing: the weight goes slowly from one foot to the other and the rest of the body answers, late. breath: how full they are, -1 to 1, for who breathes in a way of their own. */
export function standing(t, ph, p = restPose(), breath = Math.sin(t * 2.1 + ph)) {
  const slow = Math.sin(t * 0.62 + ph), weight = slow * (1.5 - 0.5 * slow * slow) // it rests on each side
  p.shift = 0.024 * weight
  p.dip = 0.006 + 0.006 * (1 - weight * weight) // both knees give as it crosses
  p.legs[0] = 0.07 * Math.max(0, weight); p.legs[1] = 0.07 * Math.max(0, -weight) // the free knee is loose
  p.left[0] = 0.1 * Math.sin(t * 1.05 + ph - 0.6) + 0.04 * Math.sin(t * 0.41 + ph * 3)
  p.right[0] = 0.1 * Math.sin(t * 0.93 + ph + 2.2) + 0.04 * Math.sin(t * 0.37 + ph * 5)
  p.left[1] = 0.05 + 0.03 * breath - 0.03 * weight
  p.right[1] = 0.05 + 0.03 * breath + 0.03 * weight
  p.left[2] = 0.16 + 0.1 * Math.sin(t * 1.05 + ph - 1.3) // the forearm follows the arm, behind it
  p.right[2] = 0.16 + 0.1 * Math.sin(t * 0.93 + ph + 1.5)
  p.tilt = -0.05 * Math.sin(t * 0.62 + ph - 0.7)
  p.nod = 0.03 * Math.sin(t * 1.3 + ph - 0.9)
  return p
}

/** Running: each arm goes with the other side's leg. phase: the stride's, as the shader takes it. */
export function running(phase, p) {
  const s = Math.sin(phase)
  p.right[0] = -0.75 * s; p.left[0] = 0.75 * s
  p.right[2] = 1.0 - 0.35 * s; p.left[2] = 1.0 + 0.35 * s
  p.right[1] = p.left[1] = 0.1
  p.shift = 0.02 * Math.cos(phase)
  p.dip = 0.012 * Math.abs(Math.cos(phase))
  p.legs[0] = p.legs[1] = 0
  p.nod = 0.1
  return p
}

const mix = (a, b, k) => a + (b - a) * k
const to = (arm, f, o, e, k) => { arm[0] = mix(arm[0], f, k); arm[1] = mix(arm[1], o, k); arm[2] = mix(arm[2], e, k) }

/**
 * The gesture of a blow. style: 'melee' | 'bow' | 'slam' | 'cast'; drawn: how far it is drawn back
 * (0 to 1); thrown: how far it has gone out; gone: how far it has settled again. The stronger arm is
 * the right one unless that one is held (a planted staff).
 */
export function striking(style, { drawn = 0, thrown = 0, gone = 0 }, p, joints) {
  const strong = joints.right >= joints.left ? p.right : p.left
  const other = strong === p.right ? p.left : p.right
  const d = drawn * (1 - thrown), k = thrown * (1 - gone)
  if (style === 'melee') {
    to(strong, 2.1, 0.45, 0.9, d); to(other, -0.45, 0.35, 0.5, d)
    to(strong, 0.35, 0.05, 0.1, k); to(other, -0.7, 0.4, 0.8, k)
    p.dip += 0.05 * d + 0.03 * k
  } else if (style === 'bow') {
    to(p.left, 1.35, 0.12, 0.05, Math.max(d, k)); to(p.right, 1.1, 0.3, d * 1.5, d); to(p.right, 0.2, 0.75, 0.9, k)
    p.dip += 0.02 * d
  } else if (style === 'slam') {
    to(p.left, 2.2, 0.35, 0.5, d); to(p.right, 2.2, 0.35, 0.5, d)
    to(p.left, 0.5, 0.15, 0.1, k); to(p.right, 0.5, 0.15, 0.1, k)
    p.dip += 0.02 * d + 0.085 * k
  } else {
    // The spell is gathered between the hands and thrown with both
    to(p.left, 0.75, 0.35, 1.3, d); to(p.right, 0.75, 0.35, 1.3, d)
    to(p.left, 1.5, 0.18, 0.05, k); to(p.right, 1.5, 0.18, 0.05, k)
    p.dip += 0.035 * d
  }
  p.nod += 0.12 * k - 0.1 * d
  return p
}

/** How far the body comes down so that the foot that carries it stays on the ground. */
export const strideDrop = (hip, phase, amount) => hip * (1 - Math.cos(STRIDE * amount * Math.sin(phase)))
export const STRIDE = 0.62 // how far each thigh goes, at a full stride

/** The pose as it is drawn follows the one asked for, so that no joint jumps. */
export function follow(now, target, k) {
  for (const side of ['left', 'right']) for (let i = 0; i < 3; i++) now[side][i] += (target[side][i] - now[side][i]) * k
  for (let i = 0; i < 2; i++) now.legs[i] += (target.legs[i] - now.legs[i]) * k
  for (const part of ['shift', 'dip', 'tilt', 'nod']) now[part] += (target[part] - now[part]) * k
  return now
}

/** What the shader takes, written into `u` (see model/material.js). */
export function writePose(u, p, joints) {
  const put = (v, arm, free) => v.set(clamp(arm[0], -1.2, 2.6) * free, arm[1] * free, arm[2] * free)
  put(u.uArmL.value, p.left, joints.left)
  put(u.uArmR.value, p.right, joints.right)
  u.uLegs.value.set(p.legs[0], p.legs[1])
  u.uPose.value.set(p.shift, p.dip, p.tilt, p.nod)
}
