/*
 * What a skin puts on a hero over what their picture shows (dress.js): helmets, mantles, crowns, beards on
 * fire. Solids in the units of the sculpted heroes (feet on 0, the eyes near 1.17, the top of the head near
 * 1.36), hung from the head or from the trunk. What is MAT.pulse is alive (material.js).
 */
import { aim, ball, box, loft, move, prism, stretch, tube, turn } from './loft.js'
import { BONE } from './rig.js'
import { MAT } from './palette.js'

const TAU = Math.PI * 2
const { cos, sin, abs, PI } = Math
const solid = (rings, seg = 10) => loft(rings.map(([y, a, b = a, x = 0, z = 0]) => ({ y, a, b, bk: b, x, z })), { seg })
const ring = (r, t, seg = 18, deep = 1) => tube(Array.from({ length: seg }, (_, i) => [cos((i / seg) * TAU) * r, 0, sin((i / seg) * TAU) * r * deep]), t, { seg: 5, closed: true })
const alive = (ramp, line = 0.35) => ({ ramp, mat: MAT.pulse, line })
const on = (m, bone) => (g, o) => m.add(g, { bone, prop: true, ...o })
const crystal = (h, r, seg = 5) => solid([[-0.02, r * 0.5], [h * 0.3, r], [h, 0]], seg)

/** A tongue of fire `h` high: it bends as it goes up. */
export const flame = (h, r, bend = 0) => solid([[0, r * 0.5], [h * 0.16, r, r, bend * 0.02], [h * 0.42, r * 0.74, r * 0.74, bend * 0.2], [h * 0.72, r * 0.32, r * 0.32, bend * 0.62], [h, 0, 0, bend]], 7)
/** One of many colours: the heart of it is brighter. */
const fire = (add, g, x, y, z, line) => add(move(g, x, y, z), alive('fire', line))

const HEAD = 0.01 // how far to the front the middle of the head is
/** A round helmet from the brow up: [height, how wide] each ring. */
const shell = (rings, seg = 18, deep = 1) => loft(rings.map(([y, a]) => ({ y, a, b: a * deep, bk: a * deep, z: HEAD, n: 2.15 })), { seg, bottom: false, top: false })
/** Where the shell is at that angle (0: the front, PI/2: the hero's left side seen from the front's right). */
const round = (a, r, y, deep = 1) => [sin(a) * r, y, cos(a) * r * deep + HEAD]

/* ── Sir Godofredo ── */

/** Winter: the same pot, frozen, with a crown that the cold has grown on it. */
function frozenPot(m) {
  const add = on(m, BONE.head), ICE = { ramp: 'ice', mat: MAT.metal }
  add(shell([[1.2, 0.166], [1.225, 0.172], [1.25, 0.158], [1.38, 0.156], [1.42, 0.138], [1.44, 0.08], [1.446, 0]]), ICE)
  add(move(ring(0.168, 0.016), 0, 1.215, HEAD), { ramp: 'silver', mat: MAT.metal })
  add(move(ring(0.161, 0.009), 0, 1.3, HEAD), { ramp: 'silver', mat: MAT.metal, line: 0.4 })
  // A crown of crystals, the tallest over the brow
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * TAU, tall = 0.1 + 0.11 * (0.5 + 0.5 * cos(a)) + 0.035 * (i % 2), [x, y, z] = round(a, 0.14, 1.375)
    add(aim(crystal(tall, 0.026 + 0.006 * (i % 2)), [sin(a) * 0.42, 1, cos(a) * 0.42], [x, y, z]), i % 2 ? alive('frost') : { ramp: 'frost', mat: MAT.glow, line: 0.5 })
  }
  // Icicles from the brim, all round but over the eyes
  for (let i = 0; i < 13; i++) {
    const a = 0.75 + (i / 12) * (TAU - 1.5), long = 0.05 + 0.055 * abs(sin(i * 2.3)), [x, y, z] = round(a, 0.168, 1.205)
    add(move(solid([[-long, 0], [-long * 0.4, 0.008], [0.008, 0.015]], 5), x, y, z), { ramp: 'frost', mat: MAT.glow, line: 0.4 })
  }
  // The handle, caught in the ice
  add(tube([[0.15, 1.33, 0.02], [0.22, 1.345, 0.03], [0.3, 1.335, 0.04]], [0.022, 0.018, 0.02], { seg: 7 }), ICE)
  for (const [x, long] of [[0.2, 0.06], [0.245, 0.1], [0.29, 0.07]]) add(move(solid([[-long, 0], [0, 0.013]], 5), x, 1.33, 0.034), { ramp: 'frost', mat: MAT.glow, line: 0.3 })
}

/** Snow and ice on the shoulders, where the spikes of iron were. */
function frostMantle(m) {
  const add = on(m, BONE.torso)
  for (const s of [-1, 1]) for (const [x, y, z, tall, lean] of [[0.16, 0.9, 0.05, 0.14, 0.15], [0.225, 0.91, 0, 0.22, 0.4], [0.29, 0.87, 0, 0.17, 0.8], [0.2, 0.9, -0.06, 0.18, 0.3], [0.27, 0.89, 0.05, 0.1, 0.6]]) add(aim(crystal(tall, 0.026), [s * lean, 1, 0], [s * x, y, z]), tall > 0.15 ? alive('frost') : { ramp: 'ice', mat: MAT.glow, line: 0.5 })
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + 0.26; add(move(ball(0.045, 0.034, 0.042, { seg: 8, rows: 5 }), sin(a) * 0.165, 0.945 + 0.012 * cos(a * 3), cos(a) * 0.1 - 0.02), { ramp: 'white', mat: MAT.fur, line: 0.5 }) }
}

/** The solar paladin: wings of gold and the sun itself behind the head. */
function sunHelm(m) {
  const add = on(m, BONE.head), GOLD = { ramp: 'gold', mat: MAT.gold }, SILVER = { ramp: 'silver', mat: MAT.metal }
  add(shell([[1.2, 0.158], [1.24, 0.162], [1.34, 0.157], [1.41, 0.125], [1.455, 0.06], [1.47, 0]]), GOLD)
  add(move(ring(0.161, 0.015), 0, 1.215, HEAD), SILVER)
  for (const s of [-1, 1]) {
    // Its cheeks, down to the beard
    add(tube([[s * 0.152, 1.2, 0.04], [s * 0.15, 1.12, 0.06], [s * 0.128, 1.04, 0.085]], [0.036, 0.032, 0.008], { seg: 7, flat: 0.4, thin: [1, 0, 0] }), GOLD)
    // A wing of five feathers, open to the sky
    for (let i = 0; i < 5; i++) {
      const long = [0.3, 0.27, 0.225, 0.175, 0.12][i], a = [1.22, 0.98, 0.72, 0.42, 0.08][i]
      const feather = prism([[0, -0.018], [long * 0.7, -0.024], [long, 0.004], [long * 0.66, 0.024], [0, 0.018]].map(([x, y]) => [s * x, y]), 0.014)
      add(move(turn(turn(feather, 'z', s * a), 'y', s * 0.42), s * 0.155, 1.29 - i * 0.017, 0.0 - i * 0.004), i % 2 ? SILVER : GOLD)
    }
    add(move(ball(0.036, 0.036, 0.024, { seg: 10, rows: 6 }), s * 0.166, 1.285, 0.015), alive('sun', 0.6))
  }
  // The crest, and the sun over the brow
  add(tube([[0, 1.25, 0.17], [0, 1.38, 0.155], [0, 1.475, 0.05], [0, 1.47, -0.07], [0, 1.34, -0.16]], [0.012, 0.017, 0.021, 0.018, 0.01], { seg: 6 }), SILVER)
  add(move(ball(0.03, 0.03, 0.018, { seg: 10, rows: 6 }), 0, 1.29, 0.178), alive('sun', 0.6))
  for (let i = 0; i < 8; i++) add(move(turn(prism([[-0.008, 0.032], [0.008, 0.032], [0, i % 2 ? 0.052 : 0.068]], 0.01), 'z', (i / 8) * TAU), 0, 1.29, 0.174), GOLD)
  // And the other, behind them
  add(move(turn(ring(0.235, 0.012, 28), 'x', PI / 2), 0, 1.27, -0.15), alive('sun', 0.5))
  for (let i = 0; i < 16; i++) add(move(turn(prism([[-0.017, 0.25], [0.017, 0.25], [0, i % 2 ? 0.31 : 0.37]], 0.012), 'z', (i / 16) * TAU), 0, 1.27, -0.15), i % 2 ? GOLD : alive('sun', 0.5))
}

/** The ashes: a pot of cast iron split by the fire inside it, with the horns of what came out of there. */
function castIron(m) {
  const add = on(m, BONE.head), IRON = { ramp: 'night', mat: MAT.metal, shade: 0.8 }
  add(shell([[1.195, 0.164], [1.225, 0.17], [1.25, 0.16], [1.37, 0.158], [1.41, 0.14], [1.435, 0.09], [1.44, 0]]), IRON)
  add(move(ring(0.168, 0.017), 0, 1.212, HEAD), { ramp: 'iron', mat: MAT.metal })
  add(move(box(0.03, 0.1, 0.02), 0, 1.165, 0.158), { ramp: 'iron', mat: MAT.metal }) // over the nose
  for (const s of [-1, 1]) {
    add(tube([[s * 0.158, 1.2, 0.02], [s * 0.156, 1.11, 0.045], [s * 0.13, 1.03, 0.08]], [0.04, 0.036, 0.006], { seg: 7, flat: 0.4, thin: [1, 0, 0] }), IRON)
    // Horns that go out, forward and up, and burn at the points
    const horn = [[s * 0.14, 1.3, 0.01], [s * 0.225, 1.31, 0.02], [s * 0.29, 1.38, 0.05], [s * 0.3, 1.48, 0.08], [s * 0.255, 1.57, 0.1]]
    add(tube(horn, [0.05, 0.046, 0.037, 0.025, 0.012], { seg: 8 }), { ramp: 'soot', mat: MAT.bone })
    for (const k of [1, 2]) add(tube([horn[k], horn[k].map((c, i) => c + (horn[k + 1][i] - c) * 0.16)], [0.05, 0.042][k - 1], { seg: 8, caps: false }), alive('fire', 0.4))
    add(tube([horn[3], horn[4], [s * 0.2, 1.63, 0.1]], [0.027, 0.018, 0.001], { seg: 7 }), alive('fire', 0.5))
  }
  // Where it has split
  for (const path of [[[-0.5, 1.23], [-0.38, 1.28], [-0.52, 1.33], [-0.4, 1.39]], [[0.42, 1.235], [0.56, 1.29], [0.44, 1.34]], [[0.06, 1.26], [-0.05, 1.32], [0.08, 1.385]], [[2.2, 1.24], [2.4, 1.31], [2.25, 1.38]], [[-2.3, 1.24], [-2.5, 1.32], [-2.3, 1.39]], [[3.1, 1.25], [3.25, 1.33]]]) {
    add(tube(path.map(([a, y]) => round(a, 0.158, y)), path.map((_, i) => 0.013 - 0.003 * i), { seg: 5 }), alive('fire', 0))
  }
  // The fire comes out at the top
  for (const [x, z, tall, r, bend] of [[0, 0.01, 0.26, 0.06, 0.05], [-0.07, 0.03, 0.17, 0.045, -0.05], [0.07, 0.02, 0.18, 0.045, 0.06], [0, 0.075, 0.13, 0.036, 0.03], [0.03, -0.07, 0.2, 0.046, -0.03], [-0.06, -0.06, 0.15, 0.04, -0.05]]) fire(add, flame(tall, r, bend), x, 1.415, z, 0.45)
}

/** Horns of slag on the shoulders, still hot, and a collar of coals. */
function coalMantle(m) {
  const add = on(m, BONE.torso)
  for (const s of [-1, 1]) {
    for (const [x, y, z, tall, lean, r] of [[0.16, 0.9, 0.05, 0.13, 0.1, 0.03], [0.225, 0.91, -0.01, 0.2, 0.35, 0.038], [0.295, 0.87, 0, 0.17, 0.85, 0.034]]) {
      const way = [s * lean, 1, 0], l = Math.hypot(...way), tip = way.map((c, i) => [s * x, y, z][i] + (c / l) * tall * 0.55)
      add(aim(solid([[-0.02, r], [tall * 0.6, r * 0.62]], 6), way, [s * x, y, z]), { ramp: 'soot', mat: MAT.stone })
      add(aim(flame(tall * 0.75, r * 0.72, s * 0.02), way, tip), alive('fire', 0.4))
    }
    add(tube([[s * 0.13, 0.9, 0.12], [s * 0.2, 0.87, 0.165], [s * 0.25, 0.9, 0.15], [s * 0.31, 0.86, 0.12]], [0.007, 0.011, 0.009, 0.004], { seg: 5 }), alive('fire', 0))
  }
}

/* ── Zebedelfo ── */

/** "His beard caught fire and he liked it": there is nothing else left of it. */
function fireBeard(m) {
  const add = on(m, BONE.head)
  // The locks hang and lick outwards; the longest in the middle
  for (const [x, y, z, long, r, bend] of [[0, 1.09, 0.1, 0.34, 0.075, 0.03], [-0.055, 1.09, 0.1, 0.27, 0.058, -0.05], [0.06, 1.09, 0.095, 0.29, 0.058, 0.055], [-0.105, 1.1, 0.07, 0.2, 0.046, -0.08], [0.108, 1.1, 0.07, 0.21, 0.046, 0.085], [0.02, 1.08, 0.135, 0.24, 0.05, -0.04], [-0.03, 1.085, 0.13, 0.18, 0.044, 0.05]]) add(move(stretch(flame(long, r, bend), 1, -1, 0.8), x, y, z), alive('fire', 0.45))
  // And flames go up from it, beside the face
  for (const s of [-1, 1]) for (const [x, y, z, tall, r] of [[0.128, 1.08, 0.075, 0.15, 0.03], [0.15, 1.04, 0.04, 0.2, 0.034], [0.11, 0.98, 0.12, 0.12, 0.028]]) add(move(flame(tall, r, s * 0.04), s * x, y, z), alive('glowAmber', 0.4))
}

/** A crown of burnt antlers over the hood, a coal between them. */
function cinderCrown(m) {
  const add = on(m, BONE.head), WOOD = { ramp: 'soot', mat: MAT.wood }
  for (const s of [-1, 1]) {
    add(tube([[s * 0.09, 1.36, 0.03], [s * 0.17, 1.44, 0.03], [s * 0.21, 1.55, 0.02], [s * 0.18, 1.67, 0.03]], [0.026, 0.022, 0.016, 0.004], { seg: 6 }), WOOD)
    for (const [a, b, c] of [[[0.17, 1.44, 0.03], [0.24, 1.47, 0.05], [0.285, 1.55, 0.06]], [[0.205, 1.53, 0.02], [0.27, 1.59, 0.0], [0.28, 1.67, 0.0]], [[0.2, 1.58, 0.02], [0.14, 1.63, 0.05], [0.125, 1.7, 0.06]]]) {
      add(tube([a, b, c].map(([x, y, z]) => [s * x, y, z]), [0.017, 0.013, 0.004], { seg: 5 }), WOOD)
      add(move(flame(0.075, 0.017, s * 0.015), s * c[0], c[1] - 0.012, c[2]), alive('fire', 0.4))
    }
    add(move(flame(0.09, 0.02, 0), s * 0.18, 1.645, 0.03), alive('fire', 0.4))
  }
  add(move(ball(0.034, 0.042, 0.026, { seg: 8, rows: 6 }), 0, 1.36, 0.155), alive('fire', 0.6))
  add(tube([[-0.12, 1.35, 0.1], [-0.05, 1.35, 0.152], [0.05, 1.35, 0.152], [0.12, 1.35, 0.1]], 0.012, { seg: 5 }), { ramp: 'brass', mat: MAT.gold, line: 0.5 })
  // Coals on the shoulders, under the smoke
  const body = on(m, BONE.torso)
  for (const s of [-1, 1]) for (const [x, y, z, tall] of [[0.19, 0.87, 0.06, 0.12], [0.26, 0.85, 0.02, 0.17], [0.22, 0.88, -0.05, 0.14]]) { body(move(ball(0.034, 0.024, 0.034, { seg: 6, rows: 4 }), s * x, y, z), { ramp: 'soot', mat: MAT.stone }); body(move(flame(tall, 0.026, s * 0.025), s * x, y + 0.01, z), alive('fire', 0.4)) }
}

/* ── Dom Robinaldo ── */

/** Every arrow on the back is already burning. */
function burningQuiver(m) {
  const add = on(m, BONE.torso)
  for (const [x, y, tall, r] of [[0.155, 1.12, 0.2, 0.04], [0.21, 1.15, 0.25, 0.046], [0.262, 1.11, 0.19, 0.038]]) { add(move(flame(tall, r, 0.04), x, y, -0.09), alive('fire', 0.45)); add(move(ball(0.022, 0.03, 0.022, { seg: 7, rows: 5 }), x, y, -0.09), { ramp: 'soot', mat: MAT.stone, line: 0.4 }) }
  // The edge of the mantle has caught it too
  for (const s of [-1, 1]) for (const [x, y, z, tall] of [[0.17, 0.86, 0.1, 0.09], [0.24, 0.84, 0.05, 0.13], [0.28, 0.82, -0.02, 0.1]]) add(move(flame(tall, 0.024, s * 0.03), s * x, y, z), alive('fire', 0.4))
}

/** The hood goes up in flames from the brow to the nape, and a mask of iron keeps the face from it. */
function flameCrest(m) {
  const add = on(m, BONE.head)
  for (const [y, z, tall, r, back] of [[1.36, 0.14, 0.13, 0.036, 0.15], [1.42, 0.09, 0.2, 0.048, 0.3], [1.44, 0.01, 0.25, 0.054, 0.5], [1.42, -0.07, 0.23, 0.05, 0.8], [1.34, -0.14, 0.18, 0.042, 1.2], [1.23, -0.17, 0.13, 0.034, 1.6]]) add(aim(flame(tall, r, 0.02), [0, 1, -back], [0, y, z]), alive('fire', 0.45))
  // Half a mask: a jaw of plates with the heat behind it
  add(loft([{ y: 0.96, a: 0.07, b: 0.05, z: 0.075 }, { y: 1.0, a: 0.105, b: 0.06, z: 0.075 }, { y: 1.08, a: 0.115, b: 0.055, z: 0.075 }].map(r => ({ ...r, bk: 0.03 })), { seg: 12 }), { ramp: 'soot', mat: MAT.metal })
  for (const x of [-0.05, -0.025, 0, 0.025, 0.05]) add(move(box(0.009, 0.055, 0.02), x, 1.03, 0.13 - abs(x) * 0.25), alive('fire', 0))
}

/** The victor's laurel, all of gold, and a ruby on the brow. */
function laurel(m) {
  const add = on(m, BONE.head), GOLD = { ramp: 'gold', mat: MAT.gold }
  const leaf = (long, wide) => prism([[0, 0], [wide, long * 0.4], [0, long], [-wide, long * 0.4]], 0.012)
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) {
    const a = 0.2 + i * 0.29, [x, y, z] = round(a, 0.178, 1.3 + 0.012 * i, 0.98)
    for (const up of [1, -0.35]) add(aim(leaf(0.098 - i * 0.003, 0.024), [s * cos(a) * 0.9 + s * sin(a) * 0.35, up, -sin(a) * 0.9 + cos(a) * 0.35], [s * x, y, z]), { ...GOLD, line: 0.7 })
  }
  add(move(ball(0.03, 0.038, 0.022, { seg: 8, rows: 6 }), 0, 1.31, 0.19), alive('glowRed', 0.7))
  add(move(turn(ring(0.04, 0.009, 14), 'x', PI / 2), 0, 1.31, 0.185), GOLD)
  // A long feather of gold, where the other one was of a crow
  for (const [i, tilt] of [0, 0.28, 0.56].entries()) add(move(turn(turn(prism([[0, 0], [0.03, 0.1], [0.022, 0.24 - i * 0.03], [0, 0.31 - i * 0.04], [-0.02, 0.2], [-0.014, 0.08]], 0.01), 'z', -0.45 - tilt), 'y', 0.5), 0.15, 1.33, -0.02), i % 2 ? { ramp: 'white', mat: MAT.plain } : GOLD)
}

/** Plates of gold on the shoulders, wings folded behind, and a sun on the chest. */
function goldPlate(m) {
  const add = on(m, BONE.torso), GOLD = { ramp: 'gold', mat: MAT.gold }, SUN = { ramp: 'brass', mat: MAT.gold }
  for (const s of [-1, 1]) {
    for (const [i, [x, y, w, h]] of [[0.215, 0.885, 0.098, 0.05], [0.25, 0.835, 0.092, 0.046], [0.275, 0.785, 0.08, 0.042]].entries()) add(move(turn(ball(w, h, 0.095 - i * 0.006, { seg: 12, rows: 6 }), 'z', -s * (0.35 + i * 0.2)), s * x, y, 0.005), i % 2 ? SUN : GOLD)
    add(aim(solid([[0, 0.026], [0.13, 0]], 5), [s * 0.8, 1, 0], [s * 0.27, 0.91, 0]), SUN)
    // Folded wings: long feathers down the back that show at both sides
    for (let i = 0; i < 5; i++) {
      const long = 0.5 - i * 0.055, a = 0.35 + i * 0.24
      add(move(turn(prism([[0, 0.03], [0.034, -long * 0.5], [0, -long], [-0.034, -long * 0.5]], 0.012), 'z', s * a), s * 0.12, 0.92 + i * 0.035, -0.125 - i * 0.008), i % 2 ? { ramp: 'silver', mat: MAT.metal, line: 0.8 } : GOLD)
    }
  }
  add(move(ball(0.044, 0.044, 0.024, { seg: 12, rows: 6 }), 0, 0.8, 0.142), alive('glowRed', 0.7))
  for (let i = 0; i < 12; i++) add(move(turn(prism([[-0.013, 0.044], [0.013, 0.044], [0, i % 2 ? 0.075 : 0.1]], 0.014), 'z', (i / 12) * TAU), 0, 0.8, 0.136), SUN)
}

export const REGALIA = { frozenPot, frostMantle, sunHelm, castIron, coalMantle, fireBeard, cinderCrown, burningQuiver, flameCrest, laurel, goldPlate }
