/*
 * The joints of a hologram. The relief is one mesh with no bones; these are the places where it bends
 * (shoulder, elbow, wrist, hip, knee, neck) and the shader that bends it there, so that arms and legs
 * move as arms and legs: from the joint, with the weight of the body over the foot on the ground.
 *
 * Angles in radians, lengths in the units of a figure (about 1.3 tall; a pixel of its picture is PX).
 *   arm: [forward, out to the side, elbow]   leg: how far the knee is raised (0 to 1)
 */
const PX = 0.56 / 128
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

/* Where the joints are, in pixels from the top of the picture and from its middle */
const HERO = { height: 464, inner: 46, outer: 64, shoulder: 190, elbow: 278, wrist: 345 }
const CARD = { height: 296, inner: 26, outer: 46, shoulder: 112, elbow: 165, wrist: 200 }

/**
 * The joints of one picture, and how free each arm is: a staff planted on the ground, or a tail on
 * that side, holds it. solid(x, y): whether the picture has something there.
 */
export function jointsOf({ w, h, hero, gait = 'legs', solid = () => false }) {
  const b = hero ? HERO : CARD
  const up = (y) => (b.height - y) * PX
  const planted = (side) => {
    let n = 0
    for (let y = Math.floor(h * 0.965); y < h; y++) for (let d = b.outer; d < w / 2; d += 2) if (solid(Math.floor(w / 2 + side * d), y)) n++
    return n > 4
  }
  const free = gait === 'whole' ? 0 : gait === 'tail' ? 0.3 : 1
  return {
    arm: [b.inner * PX, b.outer * PX, up(b.shoulder), up(b.elbow)],
    wrist: up(b.wrist),
    // The cards' arms are folded over what they hold: they go less far than a hero's, that hang free
    left: free * (planted(-1) ? 0.3 : 1) * (hero ? 1 : 0.7),
    right: free * (planted(1) ? 0.3 : 1) * (hero ? 1 : 0.7),
  }
}

export const restPose = () => ({ left: [0, 0, 0], right: [0, 0, 0], legs: [0, 0], shift: 0, dip: 0, tilt: 0, nod: 0 })

/** Standing: the weight goes slowly from one foot to the other and the rest of the body answers, late. */
export function standing(t, ph, p = restPose()) {
  const slow = Math.sin(t * 0.62 + ph), weight = slow * (1.5 - 0.5 * slow * slow) // it rests on each side
  const breath = Math.sin(t * 2.1 + ph)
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

/** What the shader takes, written into `u` (see BODY_GLSL). */
export function writePose(u, p, joints) {
  const put = (v, arm, free) => v.set(clamp(arm[0], -1.2, 2.6) * free, arm[1] * free, arm[2] * free)
  put(u.uArmL.value, p.left, joints.left)
  put(u.uArmR.value, p.right, joints.right)
  u.uLegs.value.set(p.legs[0], p.legs[1])
  u.uPose.value.set(p.shift, p.dip, p.tilt, p.nod)
}

/*
 * low: 0 at the hip, 1 at the sole. The joints' angles are weighted, not the places they lead to, so
 * the cloth and the skin between an arm and the body stretch instead of tearing; where they would stretch
 * too far (vCut), the arm comes apart from the body and nothing is drawn between them.
 */
export const BODY_UNIFORMS = `
uniform vec4 uArm;
uniform float uWrist;
uniform vec3 uArmL;
uniform vec3 uArmR;
uniform vec2 uLegs;
uniform vec2 uWalk;
uniform vec4 uPose;
varying float vCut;`
export const BODY_GLSL = `
  float pitch = 0.0;
  vCut = 0.0;
  float ax = abs(p.x), side = p.x < 0.0 ? -1.0 : 1.0;
  if (uHip > 0.0) {
    // The legs: thigh and shin. A cape beside them only follows
    float leg = smoothstep(0.008, 0.045, ax) * (1.0 - beside) * (1.0 - 0.75 * smoothstep(0.25, 0.34, ax));
    float ph = uWalk.x + (side < 0.0 ? 3.1416 : 0.0);
    float lift = side < 0.0 ? uLegs.x : uLegs.y;
    float th = (sin(ph) * ${STRIDE.toFixed(2)} * uWalk.y + lift * 1.15) * leg * smoothstep(0.0, 0.3, low);
    float kn = ((0.1 + max(0.0, cos(ph))) * 1.15 * uWalk.y + lift * 1.75) * leg;
    float d = uHip * low, k = uHip * 0.5;
    float dt = min(d, k), ds = max(d - k, 0.0);
    float shin = th - kn;
    float ang = mix(th, shin, smoothstep(k * 0.75, k * 1.25, d)) * step(0.0001, low);
    p.y += d - dt * cos(th) - ds * cos(shin) + p.z * sin(ang);
    p.z = p.z * cos(ang) + dt * sin(th) + ds * sin(shin);
    pitch += ang;
    // The arms: from the shoulder, and from the elbow on. Below the hand, the cape stays with the body
    float past = 1.0 - smoothstep(uWrist - 0.22, uWrist - 0.08, position.y);
    float out_ = smoothstep(uArm.x, uArm.y, ax);
    float w = out_ * (1.0 - past);
    vec3 before = p;
    vec3 arm = (side < 0.0 ? uArmL : uArmR) * w;
    float U = uArm.z - uArm.w, F = uArm.w - uWrist + 0.07;
    float down = max(uArm.z - position.y, 0.0);
    float au = min(down, U), af = min(max(down - U, 0.0), F);
    float fore = arm.x + arm.z;
    float aa = mix(arm.x, fore, smoothstep(U * 0.75, U * 1.25, down)) * smoothstep(0.0, 0.1, down);
    float z0 = p.z;
    p.y += au * (1.0 - cos(arm.x)) + af * (1.0 - cos(fore)) + (au + af) * (1.0 - cos(arm.y)) + z0 * sin(aa);
    p.z = z0 * cos(aa) + au * sin(arm.x) + af * sin(fore) - 0.2 * sin(arm.x) * max(position.y - uArm.z, 0.0);
    // Raised to the side, the arm's own width turns with it
    float wide = (ax - uArm.y - 0.05) * smoothstep(0.0, 0.12, down);
    p.x += side * ((au + af) * sin(arm.y) - wide * (1.0 - cos(arm.y)));
    p.y += wide * sin(arm.y);
    pitch += aa;
    vCut = length(p - before) * max(out_ * (1.0 - out_), past * (1.0 - past) * out_) * 4.0;
    // The weight: the hips over one foot, the shoulders back over the middle, the knees giving
    float up = 1.0 - low;
    p.x += uPose.x * up * (1.0 - 1.3 * h);
    p.y += uPose.x * 1.4 * p.x * up * (1.0 - h) - uPose.y * up;
    p.z += uPose.y * 1.6 * sin(3.1416 * low);
    // The head, over the neck
    float neck = max(position.y - uArm.z - 0.1, 0.0);
    p.x += uPose.z * neck;
    p.z += uPose.w * neck;
  } else {
    // Drawn whole (spiders, a moth): what is furthest out stirs
    float far = smoothstep(0.1, 0.27, ax);
    p.z += sin(uDrift * 1.7 + position.y * 9.0 + side) * 0.035 * far;
    p.y += sin(uDrift * 1.3 + position.y * 6.0 + side * 2.0) * 0.014 * far;
  }
  float cp = cos(pitch), sp = sin(pitch);
  n = vec3(n.x, n.y * cp + n.z * sp, n.z * cp - n.y * sp);`
