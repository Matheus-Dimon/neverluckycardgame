/*
 * How a unit rests once it has struck, until it may strike again (stage.js says when): down on one knee
 * like a soldier who has done their part, the weapon planted, or its creature's equivalent (a wolf lies
 * down, a war horse bows, what floats sinks and bows its head). `restFor` works the angles out of the
 * figure's own joints, so that any proportions put the knee and the foot on the floor; DOWN_GLSL applies
 * them in the vertex shader (material.js), as far in as `uDown` says (0 standing, 1 at rest).
 */
import * as THREE from 'three'
import { armPose, armUnpose } from './rig.js'

const { sin, cos, acos, max, min, PI } = Math
const clamp = (v, a, b) => max(a, min(b, v))

/* What is planted point down (or head down): from the hand to its end, and the way it was made (as
 * gear.js makes it for the right hand) */
const PLANTED = { sword: [0.5, [0.1, 1, 0.22]], greatsword: [0.73, [0.1, 1, 0.22]], mace: [0.43, [0.14, 1, 0.3]], axe: [0.44, [0.1, 1, 0.12]] }
/* What is held upright by a shaft that reaches the ground */
const POLES = new Set(['staff', 'spear', 'halberd', 'scythe', 'pitchfork', 'trident', 'lance', 'banner', 'cane', 'shovel', 'mop'])
const IDLE_HANDS = new Set(['idle', 'fists', 'hip'])

/** What a hand has to do: 'plant', 'pole', 'bow', 'hold' (it stays as it is) or 'free'. */
function handOf(spec, side) {
  const thing = side > 0 ? spec.right : spec.left
  const item = thing?.item
  if (item in PLANTED) return 'plant'
  if (POLES.has(item)) return 'pole'
  if (item === 'bow') return 'bow'
  if (item === 'claws') return 'free'
  if (item || spec.both) return 'hold'
  return thing?.pose && !IDLE_HANDS.has(thing.pose) ? 'hold' : 'free'
}

/*
 * The angles [forward, out, elbow] that bring the grip nearest a point, found by trying, once per
 * figure. near: the angles to stay close to.
 */
function reach(d, side, grip, to, near) {
  const cost = (f, o, e) => {
    const h = armPose(grip, side, true, d, [f, o, e])
    return (h[0] - to[0]) ** 2 + (h[1] - to[1]) ** 2 + (h[2] - to[2]) ** 2 + 0.002 * ((o - near[1]) ** 2 + 0.3 * (f - near[0]) ** 2 + 0.3 * (e - near[2]) ** 2)
  }
  let best = [near[0], near[1], near[2]], low = Infinity
  let mid = [0.7, 0.15, 1.25], span = [1.7, 1, 1.25]
  for (let pass = 0; pass < 3; pass++) {
    for (let i = -6; i <= 6; i++) for (let j = -4; j <= 4; j++) for (let k = -5; k <= 5; k++) {
      const f = mid[0] + (span[0] * i) / 6, o = clamp(mid[1] + (span[1] * j) / 4, -0.85, 1.3), e = clamp(mid[2] + (span[2] * k) / 5, 0, 2.5)
      const c = cost(f, o, e)
      if (c < low) { low = c; best = [f, o, e] }
    }
    mid = best
    span = span.map(s => s / 5)
  }
  return best
}

/*
 * A weapon hangs from the forearm and would tip over with it: the turns about its grip (x, then z)
 * that leave it at the pitch `to` (0 upright, PI point down, forward of those if asked) once the arm
 * has its angles and the trunk its lean. u: its direction as it was made, at the arm's `hold`.
 */
function upright(d, side, grip, hold, angles, u, lean, to) {
  const made = armUnpose(armPose(grip, side, true, d, hold).map((v, i) => v + u[i]), side, true, d, hold).map((v, i) => v - grip[i])
  const at = armPose(grip, side, true, d, angles)
  const [x, y, z] = armPose(grip.map((v, i) => v + made[i]), side, true, d, angles).map((v, i) => v - at[i])
  let turn = to - lean - Math.atan2(z, y)
  // A blade goes down point first ahead of the body; the rest straightens the short way
  turn = to > PI / 2 ? ((turn % (2 * PI)) + 2 * PI) % (2 * PI) : Math.atan2(sin(turn), cos(turn))
  return [turn, Math.atan(x / (y * cos(turn) - z * sin(turn)))]
}

/* ── A person (and what is built like one, the golems): one knee on the ground ── */
function kneel(spec, body, kneeSide, rest) {
  const [sx, shoulder, ex, ey] = body.shoulder
  const [lx, knee, thigh] = body.thigh
  const { hip, size = 1 } = body
  const thK = 0.08 // the thigh of the knee on the ground, all but upright
  const low = knee * 0.16 + thigh * cos(thK) // the hips, with that knee resting on the floor
  const thF = acos(clamp((low - knee) / thigh, -0.99, 0.99)) // the other thigh, its shin upright and the foot flat
  const drop = hip - low, back = -thigh * 0.3, lean = 0.22
  const down = [thK, PI / 2 + 0.08 + thK], up = [thF, thF]
  const front = -kneeSide
  const at = [front * lx * 1.15, knee, back + thigh * sin(thF)] // the raised knee
  const high = shoulder - drop
  const d = { sx, shoulder, ex, ey }
  // A point of the field in the arm's own frame: the trunk's lean and the way down taken back
  const toArm = ([x, y, z]) => {
    const dy = y + drop - hip, dz = z - back, c = cos(lean), s = sin(lean)
    return [x, hip + dy * c + dz * s, dz * c - dy * s]
  }
  const grip = (side) => [side * (ex + 0.013 * size), ey - (shoulder - ey) * 0.93 - 0.045 * size, 0.004]
  const held = (side) => (side > 0 ? body.rest.r : body.rest.l)
  const hands = { [-1]: handOf(spec, -1), 1: handOf(spec, 1) }
  const planted = hands[1] === 'plant' ? 1 : hands[-1] === 'plant' ? -1 : 0
  let hilt = null
  if (planted) {
    const thing = planted > 0 ? spec.right : spec.left
    const long = thing.len ? thing.len + 0.05 : PLANTED[thing.item][0]
    hilt = [kneeSide * 0.035, min(long * size * 0.99, high - 0.07), min(at[2] + 0.055, 0.2)] // within the plinth
  }
  const arms = {}, turns = { [-1]: [0, 0], 1: [0, 0] }
  for (const side of [-1, 1]) {
    const hand = hands[side], h = held(side)
    if (side === planted) {
      const thing = side > 0 ? spec.right : spec.left
      const [x, y, z] = thing.dir || PLANTED[thing.item][1]
      arms[side] = reach(d, side, grip(side), toArm(hilt), h)
      turns[side] = upright(d, side, grip(side), h, arms[side], [side * x, y, z], lean, PI - 0.08)
    } else if (hand === 'free' && planted) {
      // Both hands on the pommel
      arms[side] = reach(d, side, grip(side), toArm([hilt[0] - planted * 0.012, hilt[1] + 0.035, hilt[2] - 0.012]), [0.6, 0, 1.2])
    } else if (hand === 'pole' || hand === 'bow') {
      const y = hand === 'bow' ? max(0.34 * size, high - 0.2) : high - 0.16
      arms[side] = reach(d, side, grip(side), toArm([side * (sx + 0.075), y, back + 0.19]), h)
      // A bow tips forward, so that a nocked arrow looks at the floor
      turns[side] = upright(d, side, grip(side), h, arms[side], [0, 1, 0], lean, hand === 'bow' ? 0.55 : 0)
    } else if (hand === 'free') {
      arms[side] = side === front
        ? reach(d, side, grip(side), toArm([at[0], at[1] + 0.075, at[2] - 0.045]), [0.6, 0.1, 0.9]) // on the raised knee
        : reach(d, side, grip(side), toArm([side * (sx + 0.06), 0.04, back + 0.07]), [0.25, 0.15, 0.2]) // down towards the floor
    } else arms[side] = h
  }
  return {
    ...rest, drop, back, lean, bow: 0.2, curve: [thigh, thF], kneeSide,
    legs: kneeSide < 0 ? [...down, ...up] : [...up, ...down],
    arms, turns, cape: 0.42, wing: 0.45, cloth: 1,
  }
}

/* ── The creatures, by what they are (model/beasts.js): angles that do not hang on their size ── */
const CREATURES = {
  // Down on its belly, the forepaws stretched ahead, the head still up
  wolf: (hip) => ({ drop: hip * 0.66, bow: 0.12, legs: [1.1, 2.4, 1.1, 2.4], arms: { [-1]: [-0.9, 0.07, 2.4], 1: [-0.9, 0.07, 2.4] } }),
  // A war horse kneels: forelegs folded back under it, the head low, the rider bowing with it
  horse: (hip) => ({ drop: hip * 0.25, lean: 0.34, bow: 0.42, legs: [0.5, 1.05, 0.5, 1.05], arms: { [-1]: [0.36, 0.05, -1.75], 1: [0.36, 0.05, -1.75] } }),
  // Crouched with the wings folded and the head low
  dragon: (hip) => ({ drop: hip * 0.38, lean: 0.3, bow: 0.42, legs: [0.85, 1.9, 0.85, 1.9], arms: { [-1]: [0.5, 0.06, 0.1], 1: [0.5, 0.06, 0.1] }, wing: 0.6 }),
  spider: () => ({ crouch: 0.42, lean: 0.14, bow: 0.14 }),
  raven: (hip) => ({ drop: hip * 0.34, lean: 0.2, bow: 0.46, legs: [0.75, 1.6, 0.75, 1.6] }),
  devourer: (hip) => ({ drop: hip * 0.32, lean: 0.08, bow: 0.3, legs: [0.8, 1.55, 0.8, 1.55], arms: { [-1]: [0.25, 0.1, 0.1], 1: [0.25, 0.1, 0.1] } }),
  hydra: (hip) => ({ drop: hip * 0.3, lean: 0.2, bow: 0.5, legs: [0.75, 1.45, 0.75, 1.45], arms: { [-1]: [0.4, 0.2, 0.15], 1: [0.4, 0.2, 0.15] } }),
  phoenix: () => ({ drop: 0.12, float: 1, lean: 0.18, bow: 0.5, wing: 0.85 }),
  moth: () => ({ drop: 0.2, float: 1, lean: 0.12, bow: 0.35, wing: 0.65 }),
  watcher: () => ({ drop: 0.18, float: 1, lean: 0.12, bow: 0.3 }),
  twins: () => ({ drop: 0.08, float: 1, lean: 0.22, bow: 0.25 }),
  // Ghosts and whatever else floats: down to the plinth, bowed low
  hover: () => ({ drop: 0.09, float: 1, lean: 0.34, bow: 0.4 }),
}

/**
 * The rest of a figure. spec: its roster line; body: what build.js made of it; kneeSide: which leg
 * goes to the ground (-1 left, 1 right: the one the camera sees). The angles are those at rest.
 */
export function restFor(spec, body, kneeSide = -1) {
  const kind = spec?.beast || (body.float > 0 ? 'hover' : 'kneel')
  const rest = {
    kind, drop: 0, back: 0, lean: 0, bow: 0, curve: null, kneeSide, legs: [0, 0, 0, 0], arms: { [-1]: body.rest.l, 1: body.rest.r },
    turns: { [-1]: [0, 0], 1: [0, 0] }, cape: 0, wing: 0, float: 0, crouch: 0, cloth: 0,
  }
  const made = kind === 'kneel' || kind === 'golem' ? kneel(spec || {}, body, kneeSide, rest) : { ...rest, ...(CREATURES[kind] || CREATURES.hover)(body.hip) }
  // A ghost's staff or scythe stays upright while it bows
  if (kind === 'hover') for (const side of [-1, 1]) if (['pole', 'bow'].includes(handOf(spec || {}, side))) made.turns = { ...made.turns, [side]: [-made.lean, 0] }
  // Where the head goes, for the frames that wear something over or behind it
  const tall = max(0, body.height - body.hip)
  made.head = { y: made.drop + tall * (1 - cos(made.lean)) + made.crouch * body.height, z: made.back + tall * sin(made.lean) }
  return made
}

/** The hips' way down at `k` of the rest: a kneeling figure keeps its front foot on the floor all the way. */
export const dropAt = (rest, k) => (rest.curve ? rest.curve[0] * (1 - cos(rest.curve[1] * k)) : rest.drop * k)

/** The uniforms of the rest, standing. All zero: a Vector4 is made with w = 1. */
export const downUniforms = () => {
  const four = () => ({ value: new THREE.Vector4(0, 0, 0, 0) })
  return { uDown: { value: 0 }, uDownBody: four(), uDownLegs: four(), uDownArmL: four(), uDownArmR: four(), uDownMore: four(), uDownTwist: four() }
}

/**
 * Writes the pose `k` of the way into the rest. live: what moves while it rests — rise (a breath lifts
 * the trunk), lean, peek (the head lifts a moment) — and jolt, a blow that shakes the arms.
 */
export function writeDown(u, rest, k, { rise = 0, lean = 0, peek = 0, jolt = 0 } = {}) {
  u.uDown.value = k
  if (!rest) return
  u.uDownBody.value.set(dropAt(rest, k) - rise * k, rest.back * k, (rest.lean + lean) * k, (rest.bow - peek) * k)
  u.uDownLegs.value.set(rest.legs[0] * k, rest.legs[1] * k, rest.legs[2] * k, rest.legs[3] * k)
  for (const [side, v] of [[-1, u.uDownArmL.value], [1, u.uDownArmR.value]]) {
    const a = rest.arms[side]
    v.set(a[0] - jolt * 0.45, a[1] + jolt * 0.22, a[2], rest.turns[side][0] * k)
  }
  u.uDownMore.value.set(rest.cape * k, rest.wing * k, rest.float, rest.crouch * k)
  u.uDownTwist.value.set(rest.turns[-1][1] * k, rest.turns[1][1] * k, rest.kneeSide, rest.cloth)
}

/*
 * The shader's side: placed before main() in material.js, which calls these where each bone is posed.
 * It takes rx, ry, rz and the joints from there.
 */
export const DOWN_GLSL = `
uniform float uDown;
uniform vec4 uDownBody; // the hips' way down and back, the trunk's lean, the bow of the head
uniform vec4 uDownLegs; // thigh and knee: the left leg, then the right
uniform vec4 uDownArmL, uDownArmR; // forward, out, elbow; how far a held weapon has turned about x
uniform vec4 uDownMore; // the cape's trail, the wings folding, how much of the float is given up, a crouch
uniform vec4 uDownTwist; // the weapons' turns about z (left, right), the leg on its knee (-1, 1), cloth over the legs
attribute float aProp; // 1: held or worn, not the body itself

// A held weapon turns about the hand that holds it (a: the arm's angles): upright, or planted point down
void downPlant(inout vec3 p, inout vec3 n, vec3 a, float side, float swing, float twist) {
  if (aProp < 0.5 || (swing == 0.0 && twist == 0.0)) return;
  vec3 g = vec3(side * (uShoulder.z + 0.013), uShoulder.w - (uShoulder.y - uShoulder.w) * 0.93 - 0.045, 0.004);
  vec3 gn = vec3(0.0);
  vec3 shoulder = vec3(side * uShoulder.x, uShoulder.y, uPivot.x);
  rx(g, gn, -a.z, vec3(side * uShoulder.z, uShoulder.w, uPivot.x));
  rz(g, gn, side * a.y, shoulder);
  rx(g, gn, -a.x, shoulder);
  rx(p, n, swing, g);
  rz(p, n, twist, g);
}

// A robe follows the leg under it: over the raised thigh and down its shin, and trailing behind on the floor
void downDrape(inout vec3 q, inout vec3 m, float th, float kn, float front) {
  float below = smoothstep(0.0, 0.12, uHip - q.y);
  float shin = front * smoothstep(uThigh.y + 0.06, uThigh.y - 0.06, q.y);
  rx(q, m, kn * shin, vec3(0.0, uThigh.y, uPivot.y));
  rx(q, m, mix(0.3 * uDown, -th, front) * below, vec3(0.0, uHip, uPivot.y));
}
void downCloth(inout vec3 p, inout vec3 n) {
  float front = smoothstep(-0.05, 0.06, position.z);
  float right = mix(step(0.0, uDownTwist.z), smoothstep(-0.07, 0.07, position.x), front);
  vec3 l = position, ln = normal, r = position, rn = normal;
  downDrape(l, ln, uDownLegs.x, uDownLegs.y, front);
  downDrape(r, rn, uDownLegs.z, uDownLegs.w, front);
  vec3 q = mix(l, r, right);
  vec3 m = normalize(mix(ln, rn, right));
  rx(q, m, uDownBody.z * smoothstep(uHip - 0.02, uHip + 0.06, position.y), vec3(0.0, uHip, uPivot.y));
  q.y -= uDownBody.x;
  q.z += uDownBody.y;
  float k = smoothstep(0.0, 0.3, uDown);
  p = mix(p, q, k);
  n = normalize(mix(n, m, k));
}

// The trunk, and all that hangs on it, leans over the hips and comes down with them
void downTrunk(inout vec3 p, inout vec3 n) {
  rx(p, n, uDownBody.z, vec3(0.0, uHip, uPivot.y));
  p.y -= uDownBody.x;
  p.z += uDownBody.y;
}

// What floats hovers (and settles at rest), what crawls presses down, and nothing goes through the floor:
// a shaft stands on it, a robe, a cape and a tail pool there
void downFloor(inout vec3 p, int bone) {
  p.y += uFloat * (0.8 + 0.2 * sin(uDrift * 1.06)) * (1.0 - uDownMore.z * uDown);
  p.y *= 1.0 - uDownMore.w;
  p.x *= 1.0 + 0.3 * uDownMore.w;
  if (uDown > 0.0 && p.y < 0.004) {
    if (bone == 10 || bone == 11 || bone == 13) p.xz *= 1.0 + (0.004 - p.y) * 0.5;
    p.y = 0.004;
  }
}
`
