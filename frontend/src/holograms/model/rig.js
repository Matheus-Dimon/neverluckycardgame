/*
 * The skeleton of the figures: one bone per vertex, no weights (the parts overlap and pauldrons, cops
 * and belts hide the joints). The angles are those of body.js and the dances; the shader (material.js)
 * turns each bone, and armPose/armUnpose do the same here, so that a sword is made where it will
 * be seen and holds there.
 */
export const BONE = {
  torso: 0, head: 1, armL: 2, foreL: 3, armR: 4, foreR: 5, thighL: 6, shinL: 7, thighR: 8, shinR: 9,
  cape: 10, hem: 11, base: 12, tail: 13, wingL: 14, wingR: 15,
}
export const BONES = Object.keys(BONE).length

const MIRRORED = { 2: 4, 4: 2, 3: 5, 5: 3, 6: 8, 8: 6, 7: 9, 9: 7, 14: 15, 15: 14 }
export const mirrorBone = (bone) => MIRRORED[bone] ?? bone

/*
 * Measures in the units of a figure, feet on y = 0: ankle, knee, hip, waist, chest, shoulder (the
 * arms' pivot), neck, chin, eye, head (its centre) and top of the head; hw, hh, hd the half width,
 * height and depth of the head; sx/ex/wx the shoulder, elbow and wrist from the middle, ey/wy their
 * heights; lx each leg from the middle. torso and limb widen or narrow.
 */
const UNIT = {
  ankle: 0.075, knee: 0.29, hip: 0.51, waist: 0.61, chest: 0.76, shoulder: 0.855, neck: 0.925, chin: 0.955,
  eye: 1.093, head: 1.11, hw: 0.132, hh: 0.155, hd: 0.128,
  sx: 0.185, ex: 0.202, ey: 0.665, wx: 0.212, wy: 0.49, lx: 0.072, torso: 1, limb: 1,
}
// Five heads tall, for the heroes on their altars
const HERO = {
  ankle: 0.075, knee: 0.312, hip: 0.55, waist: 0.675, chest: 0.855, shoulder: 0.972, neck: 1.042, chin: 1.068,
  eye: 1.178, head: 1.193, hw: 0.108, hh: 0.125, hd: 0.108,
  sx: 0.19, ex: 0.21, ey: 0.765, wx: 0.222, wy: 0.57, lx: 0.078, torso: 1.04, limb: 1,
}
// Three heads tall: children and goblins
const SMALL = {
  ankle: 0.07, knee: 0.22, hip: 0.39, waist: 0.47, chest: 0.59, shoulder: 0.685, neck: 0.745, chin: 0.775,
  eye: 0.925, head: 0.943, hw: 0.155, hh: 0.168, hd: 0.148,
  sx: 0.152, ex: 0.17, ey: 0.53, wx: 0.182, wy: 0.385, lx: 0.064, torso: 0.86, limb: 0.9,
}
const BUILDS = {
  man: {},
  woman: { sx: 0.165, ex: 0.182, wx: 0.192, torso: 0.9, limb: 0.88, hw: 0.126, hips: 1.12 },
  thin: { sx: 0.172, ex: 0.19, wx: 0.2, torso: 0.86, limb: 0.82 },
  old: { sx: 0.176, ex: 0.195, torso: 0.95, limb: 0.95, stoop: 0.022 },
  fat: { sx: 0.2, ex: 0.228, wx: 0.238, torso: 1.16, limb: 1.1, belly: 0.05 },
  big: { sx: 0.218, ex: 0.236, wx: 0.244, lx: 0.096, torso: 1.34, limb: 1.38, hw: 0.126, hh: 0.148, hd: 0.122, shoulder: 0.87, neck: 0.935 },
}

export function proportions(build = 'man', hero = false) {
  const base = build === 'kid' || build === 'goblin' ? SMALL : hero ? HERO : UNIT
  const extra = base === SMALL ? {} : BUILDS[build] || {}
  const d = { stoop: 0, belly: 0, ...base, ...extra }
  // Heroes keep their own proportions, wider or narrower as their build says
  if (hero && base === HERO && extra.sx) {
    d.sx = HERO.sx * (extra.sx / UNIT.sx)
    d.ex = HERO.ex * (extra.ex / UNIT.ex)
    d.wx = HERO.wx * ((extra.wx ?? UNIT.wx) / UNIT.wx)
    d.hw = HERO.hw * ((extra.hw ?? UNIT.hw) / UNIT.hw)
    d.hh = HERO.hh
    d.hd = HERO.hd
    d.shoulder = HERO.shoulder
    d.neck = HERO.neck
    d.lx = HERO.lx * ((extra.lx ?? UNIT.lx) / UNIT.lx)
  }
  d.top = d.head + d.hh
  return d
}

const rotX = ([x, y, z], a, [px, py, pz]) => {
  const c = Math.cos(a), s = Math.sin(a), b = y - py, d = z - pz
  return [x, py + b * c - d * s, pz + b * s + d * c]
}
const rotZ = ([x, y, z], a, [px, py]) => {
  const c = Math.cos(a), s = Math.sin(a), b = x - px, d = y - py
  return [px + b * c - d * s, py + b * s + d * c, z]
}

export const shoulderOf = (d, side) => [side * d.sx, d.shoulder, 0]
export const elbowOf = (d, side) => [side * d.ex, d.ey, 0]

/** A point of the arm (side -1 or 1) after the angles [forward, out, elbow]. */
export function armPose(p, side, forearm, d, [fwd, out, elbow]) {
  const q = forearm ? rotX(p, -elbow, elbowOf(d, side)) : p
  const s = shoulderOf(d, side)
  return rotX(rotZ(q, side * out, s), -fwd, s)
}

/** The point of the arm that lands on q once posed. */
export function armUnpose(q, side, forearm, d, [fwd, out, elbow]) {
  const s = shoulderOf(d, side)
  const p = rotZ(rotX(q, fwd, s), -side * out, s)
  return forearm ? rotX(p, elbow, elbowOf(d, side)) : p
}
