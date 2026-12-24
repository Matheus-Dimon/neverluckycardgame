/*
 * The builders by archetype: biped (boots, trousers or plate, a tunic), robed (a long robe, wide
 * sleeves, shoes) and ghost (a robe that ends in rags over nothing). A roster line (roster.js) says
 * what each one wears and holds; here it is put together in order, from the feet up, with the arms
 * at rest around what they carry. A skeleton (spec.bones) trades its flesh for ribs.
 */
import { ball, box, loft, move, prism, tube, turn } from './loft.js'
import { BONE } from './rig.js'
import { MAT } from './palette.js'
import { arms, band, bandages, belt, cape, chestZ, collar, highCollar, legs, mantle, matOf, panel, plinth, shoulders, skirt, stole, strap, tail, torso, torsoRings, wings } from './parts.js'
import { buildBeard, buildHair, buildHead, buildHeadgear, faceZ, torus } from './head.js'
import { BACK, HOLD, ITEMS, PROPS, handAt } from './gear.js'
import { batWing, rock, wolfHead } from './monster.js'

/** How each arm rests: what it holds decides, unless the roster says otherwise. */
export function restPoses(spec, hero) {
  const side = (s) => {
    const thing = s > 0 ? spec.right : spec.left
    const name = thing?.pose || spec.both?.pose || (spec.both && ITEMS[spec.both.item].hold) || (thing?.item && ITEMS[thing.item].hold) || 'idle'
    const hold = HOLD[name]
    if (!hold) throw new Error(`Unknown pose: ${name}`)
    return { angles: thing?.angles || hold.angles, free: thing?.free ?? hold.free ?? (hero ? 1 : 0.85) }
  }
  return { l: side(-1), r: side(1) }
}

const gem = (m, ramp, x, y, z, r = 0.016, bone = BONE.torso) => m.add(move(ball(r, r * 1.2, r * 0.6, { seg: 8, rows: 4 }), x, y, z), { bone, ramp, mat: MAT.glow, line: 0.5, prop: x !== 0 })

/* How long a tunic, a robe, a panel or a cape is, by the body that wears it */
const lengthOf = (d, to, other = 'short') => (typeof to === 'number' ? to : {
  short: d.hip - 0.09, knee: d.knee + 0.015, shin: (d.knee + d.ankle) / 2, floor: 0.035,
}[to || other])

/* What is worn on the chest, over everything */
const EMBLEMS = {
  cross(m, rings, e) {
    const d = m.d, y = e.y ?? d.chest - 0.01, z = chestZ(rings, y) + 0.016
    const ramp = e.ramp || 'gold'
    m.add(move(box(0.032, 0.13, 0.012), 0, y - 0.01, z), { bone: BONE.torso, ramp, mat: matOf(ramp), line: 0.6 })
    m.add(move(box(0.092, 0.03, 0.012), 0, y + 0.014, z + 0.002), { bone: BONE.torso, ramp, mat: matOf(ramp), line: 0.6 })
  },
  medallion(m, rings, e) {
    const d = m.d, y = e.y ?? d.chest - 0.015, z = chestZ(rings, y) + 0.014
    for (const s of [-1, 1]) m.add(tube([[s * d.hw * 0.62, d.neck - 0.005, chestZ(rings, d.neck - 0.02, s * 0.06) + 0.006], [s * 0.045, d.shoulder - 0.01, chestZ(rings, d.shoulder - 0.02, 0.045) + 0.012], [0, y + 0.02, z]], 0.0065, { seg: 4 }), { bone: BONE.torso, ramp: e.chain || 'gold', mat: MAT.gold, line: 0.4 })
    m.add(move(turn(prism(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return [Math.cos(a) * 0.04, Math.sin(a) * 0.04] }), 0.014), 'x', 0), 0, y - 0.01, z), { bone: BONE.torso, ramp: 'gold', mat: MAT.gold })
    gem(m, e.gem || 'glowRed', 0, y - 0.01, z + 0.012)
  },
  brooch(m, rings, e) {
    const d = m.d, y = d.neck - 0.035, z = chestZ(rings, y) + 0.012
    m.add(move(ball(0.028, 0.028, 0.014, { seg: 9, rows: 5 }), 0, y, z), { bone: BONE.torso, ramp: 'gold', mat: MAT.gold })
    gem(m, e.gem || 'glowRed', 0, y, z + 0.012, 0.013)
  },
  sun(m, rings, e) {
    const d = m.d, y = d.chest - 0.01, z = chestZ(rings, y) + 0.016
    const star = Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2, r = i % 2 ? 0.026 : 0.062; return [Math.cos(a) * r, Math.sin(a) * r] })
    m.add(move(prism(star, 0.01), 0, y, z), { bone: BONE.torso, ramp: e.ramp || 'gold', mat: MAT.gold, line: 0.6 })
    gem(m, 'glowAmber', 0, y, z + 0.008, 0.015)
  },
  buttons(m, rings, e) {
    const d = m.d
    for (const k of [0, 1, 2, 3]) {
      const y = d.waist + 0.04 + k * (d.shoulder - d.waist - 0.07) / 3
      m.add(move(ball(0.011, 0.011, 0.008, { seg: 6, rows: 3 }), e.x || 0, y, chestZ(rings, y, e.x || 0) + 0.008), { bone: BONE.torso, ramp: e.ramp || 'gold', mat: MAT.gold, line: 0.4, prop: !!e.x })
    }
  },
  gem(m, rings, e) {
    const d = m.d, y = d.chest - 0.01, z = chestZ(rings, y) + 0.012
    m.add(move(prism([[0, -0.06], [0.036, 0], [0, 0.06], [-0.036, 0]], 0.018, { ridge: 0.012 }), 0, y, z), { bone: BONE.torso, ramp: e.ramp || 'glowBlue', mat: MAT.glow, line: 0.6 })
  },
  // White fur with black tails: a king's
  ermine(m) {
    const d = m.d, T = d.torso
    for (const [x, y, z] of [[0.06, d.shoulder - 0.02, 0.145], [0.14, d.shoulder - 0.045, 0.11], [0.19, d.shoulder - 0.03, 0.04], [0.012, d.shoulder - 0.065, 0.14]].slice(0, m.fine ? 4 : 3)) {
      for (const s of [-1, 1]) m.add(move(ball(0.009, 0.02, 0.008, { seg: 6, rows: 3 }), s * x * T, y, z), { bone: BONE.torso, ramp: 'night', line: 0 })
    }
  },
  medals(m, rings) {
    const d = m.d, y = d.chest + 0.02
    for (const [i, ramp] of [[0, 'gold'], [1, 'silver'], [2, 'brass']]) {
      const x = -0.04 - i * 0.034, z = chestZ(rings, y, x) + 0.012
      m.add(move(box(0.02, 0.028, 0.008), x, y + 0.02, z - 0.002), { bone: BONE.torso, ramp: i === 1 ? 'blue' : 'blood', mat: MAT.cloth, line: 0.4, prop: true })
      m.add(move(ball(0.016, 0.016, 0.007, { seg: 8, rows: 3 }), x, y - 0.008, z), { bone: BONE.torso, ramp, mat: MAT.gold, line: 0.4, prop: true })
    }
  },
  dice(m, rings) {
    const d = m.d
    for (const [i, x] of [-0.085, -0.045, 0, 0.045, 0.085].entries()) {
      const y = d.shoulder - 0.03 - 0.035 * (1 - (x / 0.1) ** 2), z = chestZ(rings, y, x) + 0.016
      m.add(move(turn(box(0.028, 0.028, 0.028), 'z', 0.3 * (i - 2)), x, y, z), { bone: BONE.torso, ramp: 'bone', mat: MAT.bone, line: 0.5 })
      m.add(move(box(0.007, 0.007, 0.004), x, y, z + 0.015), { bone: BONE.torso, ramp: 'night', line: 0 })
    }
  },
  tags(m, rings) {
    const d = m.d, y = d.neck - 0.01
    m.add(torus([0, y, d.stoop], 0.072, 0.012, 'xz', 16), { bone: BONE.torso, ramp: 'iron', mat: MAT.metal })
    for (const x of [-0.05, 0, 0.05]) m.add(move(box(0.022, 0.05, 0.01), x, y - 0.045, chestZ(rings, y - 0.045, x) + 0.012), { bone: BONE.torso, ramp: 'bone', mat: MAT.bone, line: 0.5 })
  },
  jabot(m, rings, e) {
    const d = m.d
    for (const [i, w] of [[0, 0.075], [1, 0.062], [2, 0.046]]) {
      const y = d.neck - 0.045 - i * 0.036, z = chestZ(rings, y) + 0.012 + i * 0.001
      m.add(move(prism([[-w / 2, 0.02], [w / 2, 0.02], [w * 0.32, -0.022], [0, -0.012], [-w * 0.32, -0.022]], 0.012), 0, y, z), { bone: BONE.torso, ramp: e.ramp || 'white', mat: MAT.cloth, line: 0.5 })
    }
  },
  lacing(m, rings, e) {
    const d = m.d
    for (let i = 0; i < 4; i++) {
      const y = d.chest - 0.06 + i * 0.038, z = chestZ(rings, y) + 0.008
      for (const s of [-1, 1]) m.add(move(turn(box(0.05, 0.008, 0.006), 'z', s * 0.6), 0, y, z), { bone: BONE.torso, ramp: e.ramp || 'leather', line: 0 })
    }
  },
  patches(m, rings) {
    for (const [x, dy, ramp, t] of [[0.07, -0.02, 'blue', 0.2], [-0.075, -0.1, 'moss', -0.3], [0.02, -0.17, 'plum', 0.1]]) {
      const y = m.d.chest + dy, z = chestZ(rings, y, x) + 0.008
      m.add(move(turn(box(0.065, 0.06, 0.01), 'z', t), x, y, z), { bone: BONE.torso, ramp, mat: MAT.cloth, line: 0.5, prop: true })
      for (const s of [-1, 1]) m.add(move(box(0.008, 0.03, 0.004), x + s * 0.034, y, z + 0.006), { bone: BONE.torso, ramp: 'bone', line: 0, prop: true })
    }
  },
  rivets(m, rings) {
    const d = m.d
    for (const s of [-1, 1]) for (const [x, y] of [[0.075, d.shoulder - 0.02], [0.1, d.chest], [0.06, d.waist + 0.035]]) {
      m.add(move(ball(0.008, 0.008, 0.008, { seg: 6, rows: 2 }), s * x * d.torso, y, chestZ(rings, y, s * x * d.torso) + 0.004), { bone: BONE.torso, ramp: 'gold', mat: MAT.gold, line: 0 })
    }
  },
}

/* The small jokes and marks that no part covers */
const EXTRAS = {
  // Their own arrow, stuck through the hood
  hoodArrow(m) {
    const d = m.d
    const a = [-d.hw - 0.13, d.head + d.hh * 0.95, -0.06], b = [d.hw + 0.11, d.head + d.hh * 1.5, 0.05]
    m.add(tube([a, b], 0.0085, { seg: 5 }), { bone: BONE.head, ramp: 'brown', mat: MAT.wood, prop: true })
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...u), dir = u.map(v => v / l)
    m.add(move(turn(prism([[-0.024, -0.02], [0.024, -0.02], [0, 0.04]], 0.01), 'z', Math.atan2(-dir[0], dir[1])), ...b), { bone: BONE.head, ramp: 'steel', mat: MAT.metal, prop: true })
    for (const s of [-1, 1]) m.add(move(turn(prism([[0, 0], [s * 0.03, -0.015], [s * 0.028, -0.07], [0, -0.055]], 0.006), 'z', Math.atan2(-dir[0], dir[1])), a[0] + dir[0] * 0.075, a[1] + dir[1] * 0.075, a[2] + dir[2] * 0.075), { bone: BONE.head, ramp: 'crimson', mat: MAT.cloth, prop: true, two: false })
  },
  // The tip of the beard still smoulders
  emberBeard(m, spec) {
    const d = m.d, k = d.hw / 0.132
    const len = (spec.beard?.length || 0.19) * k
    const tip = [0.004, d.chin - len + 0.01, d.stoop + d.hd * 0.86 + 0.028]
    m.add(move(ball(0.018, 0.026, 0.018, { seg: 7, rows: 4 }), ...tip), { bone: BONE.head, ramp: 'fire', mat: MAT.glow, prop: true, line: 0.4 })
    for (const [dx, dy, r] of [[-0.03, -0.014, 0.008], [0.028, 0.012, 0.007], [0.01, -0.038, 0.006]]) m.add(move(ball(r, r, r, { seg: 5, rows: 3 }), tip[0] + dx, tip[1] + dy, tip[2] + 0.012), { bone: BONE.head, ramp: 'glowAmber', mat: MAT.glow, prop: true, line: 0 })
    for (const [dx, dy, r] of [[0.05, 0.03, 0.02], [0.07, 0.085, 0.016], [0.055, 0.135, 0.011]]) m.add(move(ball(r, r * 1.3, r, { seg: 7, rows: 4 }), tip[0] + dx, tip[1] + dy, tip[2] + 0.035), { bone: BONE.head, ramp: 'ash', mat: MAT.plain, prop: true, line: 0.5 })
  },
  hoodSkull(m) {
    const d = m.d, y = d.head + d.hh * 0.83, z = d.hd * 0.92 + d.stoop + 0.024
    m.add(move(ball(0.034, 0.032, 0.02, { seg: 9, rows: 5 }), 0, y, z), { bone: BONE.head, ramp: 'bone', mat: MAT.bone, prop: true })
    m.add(move(ball(0.018, 0.012, 0.012, { seg: 7, rows: 3 }), 0, y - 0.028, z + 0.004), { bone: BONE.head, ramp: 'bone', mat: MAT.bone, prop: true })
    for (const s of [-1, 1]) m.add(move(ball(0.008, 0.008, 0.004, { seg: 6, rows: 3 }), s * 0.012, y - 0.002, z + 0.02), { bone: BONE.head, ramp: 'night', line: 0, prop: true, shade: 0.3 })
  },
  thirdEye(m, spec) {
    const d = m.d, y = d.eye + 0.062 * (d.hw / 0.132)
    gem(m, spec.thirdEye || 'glowViolet', 0, y, faceZ(d, y) + 0.008, 0.016, BONE.head)
  },
  // Half a face of iron, a red eye in it
  halfMask(m) {
    const d = m.d, k = d.hw / 0.132
    const shape = [[0.008, -0.03], [0.09, -0.02], [0.098, 0.04], [0.07, 0.085], [0.01, 0.09]]
    const y = d.eye - 0.004
    const z = faceZ(d, y, 0.05 * k) + 0.012
    m.add(move(turn(prism(shape.map(([x, yy]) => [x * k, yy * k]), 0.02), 'y', 0.42, [0, 0, 0]), 0, y, z - 0.012), { bone: BONE.head, ramp: 'iron', mat: MAT.metal, prop: true })
    gem(m, 'glowRed', 0.046 * k, y + 0.002, z + 0.006, 0.014, BONE.head)
    m.add(torus([0.046 * k, y + 0.002, z + 0.002], 0.022 * k, 0.005, 'xy', 10), { bone: BONE.head, ramp: 'brass', mat: MAT.gold, prop: true, line: 0 })
  },
  earrings(m) {
    const d = m.d, x = d.hw + 0.008
    for (const s of [-1, 1]) m.add(torus([s * x, d.eye - 0.072, 0], 0.028, 0.006, 'xy', m.fine ? 10 : 8), { bone: BONE.head, ramp: 'gold', mat: MAT.gold, line: 0.4 })
  },
  neckBolts(m) {
    const d = m.d
    for (const s of [-1, 1]) {
      m.add(tube([[s * 0.045, d.chin - 0.03, d.stoop], [s * 0.1, d.chin - 0.03, d.stoop]], 0.014, { seg: 7 }), { bone: BONE.torso, ramp: 'iron', mat: MAT.metal })
      m.add(move(ball(0.012, 0.024, 0.024, { seg: 8, rows: 4 }), s * 0.102, d.chin - 0.03, d.stoop), { bone: BONE.torso, ramp: 'iron', mat: MAT.metal })
    }
  },
  // A thin streak of blood down a zombie's brow
  wound(m) {
    const d = m.d, y = d.eye + 0.07
    m.add(tube([[0.05, y + 0.03, faceZ(d, y + 0.03, 0.05) + 0.006], [0.062, y - 0.02, faceZ(d, y - 0.02, 0.062) + 0.008], [0.058, d.eye - 0.06, faceZ(d, d.eye - 0.06, 0.058) + 0.006]], [0.008, 0.012, 0.003], { seg: 5 }), { bone: BONE.head, ramp: 'blood', mat: MAT.plain, prop: true, line: 0.3 })
  },
  // The empty neck of the headless knight: a flame and two eyes in it
  stump(m) {
    const d = m.d
    m.add(band(torsoRings(d), d.neck - 0.015, d.neck + 0.022, 0.016, m.seg.torso), { bone: BONE.torso, ramp: 'iron', mat: MAT.metal, two: true, inner: 0.4 })
    // The soul left where the head was: tongues of flame that lick to one side and back
    for (const [x, y, r, t, lick] of [[0, 0, 0.052, 0.19, 0.03], [-0.034, 0.008, 0.028, 0.12, -0.03], [0.036, 0.014, 0.03, 0.14, 0.026]]) {
      const rows = [[0, 0.5, 0], [0.2, 1, 0], [0.45, 0.72, lick], [0.7, 0.36, lick * 0.3], [0.86, 0.18, -lick * 0.7], [1, 0, -lick * 0.2]]
      m.add(move(loft(rows.map(([at, w, off]) => ({ y: t * at, a: r * w, b: r * w * 0.8, x: off })), { seg: 9 }), x, d.neck + y, d.stoop), { bone: BONE.head, ramp: 'glowViolet', mat: MAT.glow, line: 0.6, prop: true })
    }
    for (const s of [-1, 1]) m.add(move(ball(0.017, 0.012, 0.01, { seg: 7, rows: 3 }), s * 0.036, d.neck + 0.1, d.stoop + 0.05), { bone: BONE.head, ramp: 'glowRed', mat: MAT.glow, line: 0.5 })
  },
  // Spots on a surgeon's coat
  blood(m) {
    const d = m.d, rings = torsoRings(d)
    for (const [x, y, rx, ry] of [[0.06, d.chest - 0.03, 0.028, 0.022], [-0.045, d.waist + 0.035, 0.018, 0.03], [0.02, d.chest - 0.11, 0.012, 0.012], [-0.08, d.chest + 0.015, 0.011, 0.014]]) {
      m.add(move(ball(rx, ry, 0.006, { seg: 7, rows: 3 }), x, y, chestZ(rings, y, x) + 0.003), { bone: BONE.torso, ramp: 'blood', line: 0, prop: true })
    }
  },
  // A sprig of healing leaves at the belt
  herbs(m) {
    const d = m.d
    for (const [dx, dy, a] of [[0, 0, 0.6], [-0.035, -0.03, 1.2], [0.01, 0.05, 0.1]]) {
      m.add(move(turn(prism([[0, -0.01], [0.028, 0.03], [0, 0.085], [-0.028, 0.03]], 0.01), 'z', a), -0.13 + dx, d.waist - 0.03 + dy, 0.09), { bone: BONE.torso, ramp: 'goblin', mat: MAT.cloth, prop: true })
    }
  },
  // Little flames on the tips of the hair: too close to the powder
  hairFlames(m) {
    const d = m.d, k = d.hw / 0.132
    for (const [x, y, z] of [[0.09, d.top + 0.075, 0], [-0.075, d.top + 0.07, -0.05], [0.012, d.top + 0.105, 0.02]]) {
      m.add(move(loft([{ y: -0.012, a: 0, b: 0 }, { y: 0.004, a: 0.015 * k, b: 0.015 * k }, { y: 0.045 * k, a: 0, b: 0 }], { seg: 7 }), x * k, y, z), { bone: BONE.head, ramp: 'fire', mat: MAT.glow, prop: true, line: 0.5 })
    }
  },
  // Stars sewn on a robe
  robeStars(m) {
    const d = m.d
    const star = Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2, r = i % 2 ? 0.008 : 0.022; return [Math.cos(a) * r, Math.sin(a) * r] })
    for (const [x, y, z] of [[0.095, d.hip - 0.06, 0.155], [-0.12, d.knee + 0.02, 0.155], [0.07, d.ankle + 0.08, 0.17], [-0.06, d.hip + 0.0, 0.145], [0.13, d.knee - 0.08, 0.135]]) {
      m.add(move(turn(prism(star, 0.008), 'y', x * 2.4), x, y, z), { bone: BONE.hem, ramp: 'sun', mat: MAT.glow, line: 0, prop: true })
    }
  },
  // A green stone set on the hood
  hoodGem(m) {
    const d = m.d
    gem(m, 'glowGreen', 0, d.head + d.hh * 0.92, d.hd * 0.86 + d.stoop + 0.045, 0.018, BONE.head)
  },
  // Red tears from under the blindfold
  bloodTears(m) {
    const d = m.d, k = d.hw / 0.132
    for (const s of [-1, 1]) m.add(tube([[s * 0.047 * k, d.eye - 0.02, faceZ(d, d.eye - 0.02, 0.047) + 0.012], [s * 0.05 * k, d.eye - 0.07, faceZ(d, d.eye - 0.07, 0.05) + 0.008]], [0.008, 0.004], { seg: 4 }), { bone: BONE.head, ramp: 'blood', line: 0, prop: true })
  },
  // Moss that took to the stone
  moss(m) {
    const d = m.d, green = { ramp: 'moss', mat: MAT.cloth, line: 0.5 }
    m.add(move(rock(0.052, 0.022, 0.045, { seed: 41 }), d.sx + 0.008, d.shoulder + 0.046, 0.012), { bone: BONE.armR, mirror: true, ...green })
    m.add(move(rock(0.05, 0.02, 0.045, { seed: 42 }), 0.035, d.top + 0.004, 0.02), { bone: BONE.head, prop: true, ...green })
    m.add(move(rock(0.026, 0.016, 0.02, { seed: 43 }), -0.07, d.chest + 0.05, chestZ(torsoRings(d), d.chest + 0.05, -0.07) + 0.004), { bone: BONE.torso, prop: true, ...green })
  },
  // A string of beads from the joined hands, and a small gold cross
  rosary(m, spec, pose) {
    const d = m.d, h = handAt(d, 1, pose.r.angles)
    const y = h[1] - 0.035, z = h[2] + 0.02
    for (const [x, dy] of [[0.034, 0], [0.03, -0.028], [0.022, -0.052], [0.011, -0.07]]) m.add(move(ball(0.009, 0.009, 0.009, { seg: 6, rows: 3 }), x, y + dy, z), { bone: BONE.torso, ramp: 'brown', mat: MAT.wood, mirror: true, line: 0.4 })
    m.add(move(box(0.016, 0.062, 0.01), 0, y - 0.107, z), { bone: BONE.torso, ramp: 'gold', mat: MAT.gold, line: 0.5 })
    m.add(move(box(0.044, 0.014, 0.01), 0, y - 0.096, z + 0.001), { bone: BONE.torso, ramp: 'gold', mat: MAT.gold, line: 0.5 })
  },
  // An hourglass at the belt: she keeps to the time
  hourglass(m) {
    const d = m.d, x = -0.135 * d.torso, y = d.waist - 0.075, z = 0.1
    const cone = (from, to) => loft([{ y: from, a: 0.028, b: 0.028, bk: 0.028 }, { y: to, a: 0.004, b: 0.004, bk: 0.004 }], { seg: 10 })
    for (const s of [-1, 1]) {
      m.add(move(cone(s * 0.042, 0), x, y, z), { bone: BONE.torso, ramp: s > 0 ? 'ice' : 'sun', mat: MAT.glow, prop: true, line: 0.5 })
      m.add(move(box(0.066, 0.012, 0.05), x, y + s * 0.048, z), { bone: BONE.torso, ramp: 'brass', mat: MAT.gold, prop: true })
    }
    m.add(tube([[x, y + 0.055, z], [x + 0.02, d.waist - 0.004, z - 0.008]], 0.005, { seg: 4 }), { bone: BONE.torso, ramp: 'leather', mat: MAT.leather, prop: true })
  },
  // Tablets of bone that drift round an archmage, a mark alight on each
  tablets(m) {
    const d = m.d
    for (const [x, y, z, t] of [[0.34, d.chest + 0.06, 0.03, 0.25], [-0.33, d.shoulder + 0.11, -0.02, -0.3], [-0.31, d.hip - 0.05, 0.08, 0.15], [0.29, d.knee + 0.03, 0.1, -0.2]]) {
      m.add(move(turn(box(0.072, 0.1, 0.018), 'z', t), x, y, z), { bone: BONE.torso, ramp: 'bone', mat: MAT.bone, prop: true })
      for (const [dy, w] of [[0.022, 0.036], [-0.004, 0.022], [-0.028, 0.04]]) m.add(move(turn(box(w, 0.008, 0.004), 'z', t), x - dy * Math.sin(t), y + dy * Math.cos(t), z + 0.011), { bone: BONE.torso, ramp: 'glowViolet', mat: MAT.glow, line: 0, prop: true })
    }
  },
  // A cross of two bones hung at the breast
  boneCross(m) {
    const d = m.d, rings = torsoRings(d), y = d.chest - 0.025, z = chestZ(rings, y) + 0.022
    const bone = { bone: BONE.torso, ramp: 'bone', mat: MAT.bone }
    m.add(tube([[0, y - 0.075, z], [0, y + 0.055, z]], 0.012, { seg: 5 }), bone)
    m.add(tube([[-0.045, y + 0.015, z + 0.004], [0.045, y + 0.015, z + 0.004]], 0.011, { seg: 5 }), bone)
    for (const [x, dy] of [[0, -0.078], [0, 0.058], [-0.048, 0.015], [0.048, 0.015]]) m.add(move(ball(0.018, 0.015, 0.013, { seg: 7, rows: 3 }), x, y + dy, z), bone)
    for (const s of [-1, 1]) m.add(tube([[s * 0.05, d.neck - 0.01, chestZ(rings, d.neck - 0.02, 0.05) + 0.006], [0, y + 0.06, z - 0.004]], 0.005, { seg: 4 }), { bone: BONE.torso, ramp: 'leather', mat: MAT.leather, line: 0.3 })
  },
  // The jailer's ring of keys
  keyring(m) {
    const d = m.d, x = 0.14 * d.torso, y = d.waist - 0.07, z = 0.085
    m.add(torus([x, y, z], 0.038, 0.007, 'xy', 14), { bone: BONE.torso, ramp: 'iron', mat: MAT.metal, prop: true })
    for (const [dx, a] of [[-0.022, -0.35], [0.004, 0], [0.028, 0.4]]) {
      const key = (g) => move(turn(g, 'z', a), x + dx, y - 0.034, z + 0.004)
      m.add(key(move(box(0.009, 0.07, 0.007), 0, -0.035, 0)), { bone: BONE.torso, ramp: 'brass', mat: MAT.gold, prop: true, line: 0.4 })
      m.add(key(move(box(0.022, 0.016, 0.007), 0.008, -0.064, 0)), { bone: BONE.torso, ramp: 'brass', mat: MAT.gold, prop: true, line: 0.4 })
    }
  },
  // A satchel on a strap, worn at the other hip
  satchel(m) {
    const d = m.d, x = -0.16 * d.torso, y = d.waist - 0.07, z = 0.04
    m.add(move(box(0.095, 0.092, 0.06), x, y, z), { bone: BONE.torso, ramp: 'leather', mat: MAT.leather, prop: true })
    m.add(move(box(0.101, 0.038, 0.068), x, y + 0.033, z), { bone: BONE.torso, ramp: 'brown', mat: MAT.leather, prop: true })
    m.add(move(box(0.018, 0.02, 0.008), x, y + 0.016, z + 0.037), { bone: BONE.torso, ramp: 'brass', mat: MAT.gold, prop: true, line: 0.3 })
  },
  // Vertebrae strung round the neck
  vertebrae(m) {
    const d = m.d, rings = torsoRings(d)
    for (let i = 0; i <= 3; i++) {
      const x = i * 0.029, y = d.neck - 0.045 - 0.04 * (1 - (i / 3.4) ** 2)
      m.add(move(ball(0.017, 0.015, 0.014, { seg: 7, rows: 3 }), x, y, chestZ(rings, y, x) + 0.016), { bone: BONE.torso, ramp: 'bone', mat: MAT.bone, mirror: i > 0, line: 0.5 })
    }
  },
  // Long white locks fallen over the shoulders
  strands(m) {
    const d = m.d
    for (const [x, z, len] of [[0.118, 0.05, 0.3], [0.135, -0.01, 0.34]]) {
      m.add(tube([[x * 0.85, d.head + d.hh * 0.45, z], [x * 1.12, d.chin, z + 0.02], [x * 1.05, d.head + d.hh * 0.45 - len, z + 0.07]], [0.02, 0.018, 0.002], { seg: 6, flat: 0.5, thin: [0, 0, 1] }), { bone: BONE.head, ramp: 'white', mat: MAT.hair, mirror: true, line: 0.6 })
    }
  },
  // A faint ring of violet behind the head
  violetRing(m) {
    const d = m.d
    m.add(torus([0, d.head + 0.35 * d.hh, -d.hd - 0.045], 0.19, 0.009, 'xy', m.fine ? 24 : 18), { bone: BONE.head, ramp: 'glowViolet', mat: MAT.glow, line: 0.5 })
  },
}

/* A spine, ribs round a dark hollow and a pelvis: the trunk of a skeleton */
function ribs(m, spec) {
  const d = m.d, T = d.torso
  const bone = { bone: BONE.torso, ramp: spec.skin, mat: MAT.bone }
  m.add(tube([[0, d.hip - 0.02, -0.02], [0, d.waist, -0.045], [0, d.chest, -0.05], [0, d.neck + 0.01, -0.006]], 0.02, { seg: m.seg.limb }), bone)
  for (let y = d.hip + 0.035; y < d.waist + 0.05; y += 0.036) m.add(move(ball(0.032, 0.013, 0.03, { seg: 8, rows: 3 }), 0, y, -0.04), bone)
  m.add(move(ball(0.082 * T, 0.098, 0.04, { seg: 10, rows: 6 }), 0, d.chest - 0.02, -0.012), { bone: BONE.torso, ramp: 'night', line: 0 })
  for (let i = 0; i < 5; i++) {
    const y = d.shoulder - 0.024 - i * 0.043
    const w = T * (0.112 + 0.026 * Math.sin((i + 1) * 0.7)) - (i === 4 ? 0.022 : 0)
    m.add(tube([[0.012, y + 0.012, -0.055], [w * 0.8, y + 0.004, -0.045], [w, y - 0.006, 0.022], [w * 0.68, y - 0.022, 0.078], [0.022, y - 0.03, 0.092]], [0.012, 0.013, 0.012, 0.011, 0.009], { seg: m.seg.small }), { ...bone, mirror: true })
  }
  m.add(tube([[0, d.shoulder - 0.022, 0.092], [0, d.chest - 0.03, 0.104], [0, d.chest - 0.1, 0.094]], [0.018, 0.019, 0.01], { seg: m.seg.small }), bone)
  m.add(tube([[0.01, d.neck - 0.025, 0.066], [d.sx * 0.5, d.shoulder + 0.018, 0.055], [d.sx - 0.01, d.shoulder + 0.004, 0.008]], 0.013, { seg: m.seg.small }), { ...bone, mirror: true })
  m.add(move(ball(0.066 * T, 0.04, 0.05, { seg: 10, rows: 5 }), 0, d.hip - 0.022, -0.012), bone)
  m.add(move(turn(prism([[0.012, -0.024], [0.085, -0.004], [0.105, 0.058], [0.062, 0.072], [0.02, 0.028]], 0.024), 'y', 0.3), 0, d.hip - 0.014, -0.022), { ...bone, mirror: true })
}

/* The knobs of the joints, for limbs that are bare bone */
function knobs(m, spec) {
  const d = m.d
  const at = (x, y, z, r, bone) => m.add(move(ball(r, r, r, { seg: 7, rows: 4 }), x, y, z), { bone, ramp: spec.skin, mat: MAT.bone, mirror: true })
  at(d.sx, d.shoulder - 0.004, 0, 0.036, BONE.armR)
  at(d.ex, d.ey, 0, 0.028, BONE.foreR)
  at(d.wx, d.wy, 0, 0.02, BONE.foreR)
  at(d.lx, d.knee, 0.004, 0.034, BONE.shinR)
  at(d.lx * 1.05, d.ankle, 0, 0.024, BONE.shinR)
}

/* What a ghost has for legs: rags trailing to a point */
function wisp(m, ramp, from, lower) {
  const ring = lower(from + 0.05)
  const row = (y, k, z) => ({ y, a: ring.a * k, b: ring.b * k, bk: ring.bk * k, z })
  m.add(loft([row(0.015, 0.04, -0.075), row(from * 0.42, 0.25, -0.045), row(from * 0.78, 0.52, -0.016), row(from + 0.075, 0.8, 0)], { seg: m.seg.torso, bottom: false, top: false }), { bone: BONE.hem, ramp, mat: MAT.cloth, two: true, inner: 0.5, shade: 0.7 })
  for (const [x, z, len] of [[0.12, 0.07, 0.11], [0.05, 0.13, 0.085], [0.13, -0.08, 0.13]]) m.add(tube([[x, from + 0.05, z], [x * 1.12, from - len * 0.4, z * 1.1], [x * 0.92, from - len, z * 0.8]], [0.03, 0.018, 0.002], { seg: 5, flat: 0.35, thin: [0, 0, 1] }), { bone: BONE.hem, ramp, mat: MAT.cloth, mirror: true, line: 0.6 })
}

/**
 * Puts a figure together. m: the Model (build.js); spec: its roster line. Returns how the arms rest.
 */
export function compose(m, spec, hero) {
  const d = m.d
  const ghost = spec.arch === 'ghost'
  const robed = spec.arch === 'robed' || ghost
  const skin = spec.skin
  m.skin = skin
  const top = typeof spec.torso === 'string' ? { ramp: spec.torso } : spec.torso || { ramp: skin }
  const rings = torsoRings(d, top.grow || 0)
  const mat = top.mat ?? matOf(top.ramp)

  if (spec.bones) {
    const thin = { ...d, limb: d.limb * 0.46 }
    m.d = thin
    legs(m, { kind: 'bare', ...spec.legs, skin })
    m.d = d
    ribs(m, spec)
    knobs(m, spec)
  } else {
    if (!ghost && !spec.noLegs) legs(m, { kind: robed ? 'shoes' : 'boots', ramp: top.ramp, ...spec.legs, skin })
    torso(m, rings, top.ramp, mat)
  }
  // A torn hem carries no trim
  const skirtBase = ghost ? { ramp: top.ramp, to: 0.17, flare: 0.92, jag: 0.06, ...spec.robe, trim: null } : robed ? { ramp: top.ramp, to: 'floor', flare: 1, ...spec.robe } : spec.tunic
  const skirtSpec = skirtBase ? { ...skirtBase, to: lengthOf(d, skirtBase.to) } : null
  const lower = skirtSpec ? skirt(m, rings, skirtSpec.ramp, skirtSpec) : null
  if (ghost) {
    wisp(m, skirtSpec.ramp, skirtSpec.to, lower)
    m.rig.float = 0.045
    m.rig.gait = 'float'
  }

  for (const p of [].concat(spec.panel || [])) {
    const high = p.top ?? d.shoulder - 0.05, low = lengthOf(d, p.to, 'knee')
    const opts = { wide: p.wide ?? 0.085, back: p.back, out: p.out ?? 0.014, flare: p.flare ?? 0.12 }
    panel(m, rings, p.ramp, { ...opts, top: high, bottom: d.waist - 0.008, lower, bone: BONE.torso })
    if (low < d.waist - 0.02) panel(m, rings, p.ramp, { ...opts, wide: opts.wide * 1.08, top: d.waist - 0.008, bottom: low, lower, bone: BONE.hem })
    if (p.trim) for (const s of [-1, 1]) m.add(tube([[s * opts.wide * 0.96, high, chestZ(rings, high, s * opts.wide * 0.96) + opts.out], [s * opts.wide, d.waist, chestZ(rings, d.waist, s * opts.wide) + opts.out]], 0.008, { seg: 4 }), { bone: BONE.torso, ramp: p.trim, mat: matOf(p.trim), line: 0 })
  }
  if (spec.belt !== false && !spec.bones) belt(m, rings, spec.belt || {})
  // A breastplate: a ridge down the middle and a gorget round the neck
  if (spec.plate) {
    const ramp = spec.plate.trim || 'steel'
    m.add(tube([0, 0.3, 0.6, 1].map(k => { const y = d.shoulder + 0.01 - (d.shoulder + 0.01 - d.waist - 0.03) * k; return [0, y, chestZ(rings, y) + 0.003] }), 0.008, { seg: 4 }), { bone: BONE.torso, ramp, mat: matOf(ramp, MAT.metal), line: 0 })
    m.add(band(rings, d.neck - 0.02, d.neck + 0.012, 0.014, m.seg.torso), { bone: BONE.torso, ramp, mat: matOf(ramp, MAT.metal) })
    m.add(band(rings, d.waist + 0.02, d.waist + 0.04, 0.009, m.seg.torso), { bone: BONE.torso, ramp: spec.plate.ramp || top.ramp, mat: MAT.metal, line: 0.5, shade: 0.85 })
    if (m.fine) EMBLEMS.rivets(m, rings)
  }
  if (spec.bones) {
    m.d = { ...d, limb: d.limb * 0.46 }
    arms(m, { kind: 'sleeve', ramp: skin, ...spec.arms, skin })
    m.d = d
  } else arms(m, { kind: robed ? 'wide' : 'sleeve', ramp: top.ramp, ...spec.arms, skin })
  for (const s of [].concat(spec.shoulders || [])) shoulders(m, s.kind, s.ramp, s.trim, s.only)
  if (spec.mantle) mantle(m, spec.mantle.ramp || spec.mantle, spec.mantle)
  if (spec.cape) cape(m, rings, spec.cape.ramp, { ...spec.cape, to: lengthOf(d, spec.cape.to, 'shin'), lower })
  if (spec.collar) collar(m, rings, spec.collar.ramp || spec.collar, spec.collar)
  if (spec.highCollar) highCollar(m, spec.highCollar.ramp, spec.highCollar.lining, spec.highCollar)
  if (spec.stole) {
    const opts = { to: (skirtSpec?.to ?? d.knee) + 0.04, ...(typeof spec.stole === 'object' ? spec.stole : {}) }
    stole(m, rings, lower, spec.stole.ramp || spec.stole, opts)
  }
  if (spec.strap) strap(m, rings, spec.strap)
  if (spec.bandages) bandages(m, rings, spec.bandages)
  if (spec.wings?.bat) batWing(m, [0.06, d.shoulder - 0.05, -0.11 * Math.sqrt(d.torso)], spec.wings)
  else if (spec.wings) wings(m, spec.wings.ramp, spec.wings)
  if (spec.tail) tail(m, spec.tail.ramp, spec.tail.tip)
  for (const e of [].concat(spec.emblem || [])) {
    const item = typeof e === 'string' ? { kind: e } : e
    EMBLEMS[item.kind](m, rings, item)
  }

  if (spec.head === 'wolf') {
    const fur = { bone: BONE.torso, ramp: skin, mat: MAT.fur }
    m.add(tube([[0, d.neck - 0.05, d.stoop * 0.4], [0, d.chin + 0.07, d.stoop + 0.004]], [0.09, 0.072], { seg: m.seg.limb + 4 }), fur)
    wolfHead(m, [0, d.head - 0.01, d.stoop - 0.012], 1.42 * d.hw / 0.132, { ramp: skin, eyes: spec.eyes || 'glowAmber' })
  } else if (!spec.headless) {
    buildHead(m, spec)
    // Under a pot the hair stops at its brim
    const pot = [].concat(spec.hat || []).some(h => h.kind === 'pot')
    for (const h of [].concat(spec.hair || [])) buildHair(m, pot ? { ...h, upTo: 0.45 } : h)
    buildBeard(m, spec.beard)
    buildHeadgear(m, spec.hat)
  }

  const pose = restPoses(spec, hero)
  if (spec.right?.item) ITEMS[spec.right.item].make(m, 1, pose.r.angles, spec.right)
  if (spec.left?.item) ITEMS[spec.left.item].make(m, -1, pose.l.angles, spec.left)
  if (spec.both) ITEMS[spec.both.item].make(m, 1, pose.r.angles, { both: true, ...spec.both })
  for (const b of [].concat(spec.back || [])) {
    const item = typeof b === 'string' ? { item: b } : b
    BACK[item.item](m, item)
  }
  for (const p of [].concat(spec.prop || [])) PROPS[p.item](m, p.side ?? -1, p)
  for (const name of [].concat(spec.extra || [])) EXTRAS[name](m, spec, pose)

  if (!spec.noPlinth) plinth(m)
  return pose
}
