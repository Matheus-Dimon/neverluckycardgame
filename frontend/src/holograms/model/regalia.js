/*
 * What a skin puts on a hero over what their picture shows (dress.js): helmets, mantles, crowns, beards on
 * fire. Solids in the units of the sculpted heroes (feet on 0, the eyes near 1.17, the top of the head near
 * 1.36), hung from the head or from the trunk. What is MAT.pulse is alive (material.js).
 */
import { aim, ball, box, loft, move, prism, sheet, stretch, tube, turn } from './loft.js'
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

/* The hood of Zebedelfo is deeper than a head: its brow is near z 0.17, its point near 1.52, and at 1.3 it is 0.18 wide */

/** A horn, a claw or a tongue of shadow: a path that gets thinner to nothing, buried where it begins. */
const tongue = (path, r, seg = 6) => tube(path, path.map((_, i) => (i ? r * (1 - (i - 1) / (path.length - 2)) ** 0.8 : r * 0.6) + 0.001), { seg })
/** A crescent of radius r with its horns up, `thick` at its middle. open: how far round it goes to each side. */
const crescent = (r, thick, open = 2.3, n = 15) => {
  const arc = Array.from({ length: n }, (_, i) => -PI / 2 + ((i / (n - 1)) * 2 - 1) * open)
  return tube(arc.map(a => [cos(a) * r, sin(a) * r, 0]), arc.map((_, i) => 0.0015 + thick * sin((i / (n - 1)) * PI)), { seg: 7 })
}
/** A cut stone, longer below than above. */
const gem = (r, up, down = up, seg = 4) => solid([[-down, 0], [0, r], [up, 0]], seg)
/** A cape from the shoulders to the heels, that the wind takes: wide at the floor, its edge as `edge` says (0 to 1 across → how much higher). */
const cloak = (m, { ramp, lining, wide, edge }) => m.add(sheet((u, v) => {
  const s = 1 - 2 * u, y = 0.07 + 0.89 * v + (v < 0.01 ? edge(u) : 0)
  return [s * (wide + (0.17 - wide) * v ** 0.8), y, -0.135 - 0.075 * (1 - v) + s * s * 0.05 - 0.022 * cos(s * 11) * (1 - v * 0.7)]
}, 14, 5), { bone: BONE.cape, ramp, lining, mat: MAT.cloth, two: true, inner: 1, prop: true })

/** The shadows: a cowl that ends in horns, torn over the eyes, with an eye that opens in the cloth. */
function shadeCowl(m) {
  const add = on(m, BONE.head), CLOTH = { ramp: 'shade', mat: MAT.cloth }, HORN = { ramp: 'shade', mat: MAT.bone }, LIT = alive('glowViolet', 0.4)
  // The torn lip: a beak between the eyes, and long shreds that close the hood at the sides
  for (const [a, long, w] of [[0, 0.1, 0.034], [0.3, 0.035, 0.03], [0.58, 0.075, 0.034], [0.86, 0.21, 0.04], [1.14, 0.33, 0.044], [1.42, 0.25, 0.042]]) for (const s of a ? [-1, 1] : [1]) {
    const at = (r, y) => round(s * a, r, y, 0.95), low = long * (s < 0 ? 0.88 : 1)
    add(tube([at(0.12, 1.42), at(0.18, 1.345), at(0.194, 1.285), at(0.19, 1.285 - low)], [w * 0.6, w, w * 0.8, 0.002], { seg: 6, flat: 0.4, thin: [sin(s * a), 0, cos(a)] }), CLOTH)
  }
  for (const s of [-1, 1]) {
    // Horns of the same cloth: out, up and in again, with the light running through their rings
    const horn = [[s * 0.12, 1.38, 0], [s * 0.22, 1.42, -0.01], [s * 0.3, 1.52, 0], [s * 0.315, 1.65, 0.02], [s * 0.255, 1.77, 0.05], [s * 0.17, 1.81, 0.08]]
    add(tube(horn, [0.062, 0.056, 0.045, 0.033, 0.02, 0.002], { seg: 8 }), HORN)
    for (const k of [1, 2, 3]) add(tube([horn[k], horn[k].map((c, i) => c + (horn[k + 1][i] - c) * 0.12)], [0.061, 0.05, 0.038][k - 1], { seg: 8, caps: false }), LIT)
    add(move(flame(0.15, 0.03, -s * 0.03), s * 0.18, 1.785, 0.075), LIT)
    // A smaller pair, behind the ears
    add(tongue([[s * 0.15, 1.27, -0.04], [s * 0.25, 1.27, -0.07], [s * 0.34, 1.33, -0.08], [s * 0.385, 1.46, -0.07]], 0.036), HORN)
    // There is no face: two eyes in the dark, and their light running out of the hood
    add(move(turn(ball(0.042, 0.02, 0.013, { seg: 9, rows: 5 }), 'z', s * 0.4), s * 0.06, 1.198, 0.13), alive('glowViolet', 0))
    add(tube([[s * 0.085, 1.212, 0.134], [s * 0.125, 1.238, 0.176], [s * 0.163, 1.285, 0.186], [s * 0.18, 1.35, 0.172]], [0.016, 0.0125, 0.0075, 0.001], { seg: 5 }), alive('glowViolet', 0))
  }
  // The eye of the hood, and its lashes
  for (const s of [-1, 1]) add(tube([[-0.096, 1.385, 0.15], [-0.04, 1.385 + s * 0.05, 0.185], [0.04, 1.385 + s * 0.05, 0.185], [0.096, 1.385, 0.15]], [0.003, 0.0125, 0.0125, 0.003], { seg: 5 }), HORN)
  add(move(ball(0.07, 0.04, 0.022, { seg: 10, rows: 6 }), 0, 1.385, 0.168), alive('glowViolet', 0.4))
  add(move(ball(0.011, 0.037, 0.009, { seg: 6, rows: 5 }), 0, 1.385, 0.187), { ramp: 'shade', mat: MAT.plain, line: 0, shade: 0.5 })
  for (const a of [-1, -0.5, 0, 0.5, 1]) add(aim(solid([[0, 0.012], [0.07 - 0.015 * abs(a), 0]], 4), [sin(a), cos(a), 0.2], [sin(a) * 0.08, 1.385 + cos(a) * 0.055, 0.166]), LIT)
  // The hood burns without light: black tongues, and violet ones among them, down to the nape
  for (const [i, [x, y, z, tall, r, back]] of [[0, 1.47, 0.0, 0.34, 0.058, 0.15], [-0.075, 1.44, -0.02, 0.23, 0.046, 0.35], [0.075, 1.44, -0.02, 0.25, 0.046, 0.35], [0, 1.44, -0.09, 0.3, 0.056, 0.7], [-0.09, 1.36, -0.11, 0.24, 0.046, 0.9], [0.09, 1.36, -0.11, 0.26, 0.046, 0.9], [0, 1.31, -0.16, 0.24, 0.05, 1.3]].entries()) {
    add(aim(flame(tall, r, 0.04 * (i % 2 ? 1 : -1)), [x * 3, 1, -back], [x, y, z]), CLOTH)
    if (i % 3 !== 1) add(aim(flame(tall * 0.62, r * 0.6, 0.03), [x * 4 + 0.12, 1, -back + 0.3], [x + 0.02, y + 0.02, z + 0.035]), LIT)
  }
}

/** Neither is there a beard: locks of pale shadow that curl as smoke does, and go out in light. */
function shadeBeard(m) {
  const add = on(m, BONE.head)
  for (const [x, z, long, r, bend] of [[0, 0.075, 0.42, 0.046, 0.03], [-0.045, 0.07, 0.34, 0.042, -0.045], [0.048, 0.07, 0.37, 0.042, 0.04], [-0.088, 0.05, 0.24, 0.036, -0.06], [0.09, 0.05, 0.27, 0.036, 0.062], [0.022, 0.095, 0.26, 0.034, -0.05], [-0.024, 0.09, 0.3, 0.032, 0.045]]) {
    const at = (k, out, dz) => [x * 1.3 + bend * out, 1.06 - long * k, z + dz]
    const path = [[x * 0.8, 1.07, z - 0.06], at(0.14, 0, 0.012), at(0.46, -0.75, 0.05), at(0.78, 0.35, 0.05), at(1, 1.7, 0.065), at(0.93, 2.7, 0.08)]
    add(tube(path.slice(0, 5), [r * 0.5, r, r * 0.76, r * 0.44, r * 0.16], { seg: 6 }), { ramp: 'wraith', mat: MAT.hair, shade: (_, y) => 0.4 + 0.5 * Math.min(1, Math.max(0, (y - 0.72) / 0.28)) })
    add(tube(path.slice(3), [r * 0.48, r * 0.26, 0.001], { seg: 6 }), alive('glowViolet', 0.35))
  }
}

/** Its shoulders come undone in shadow, and a fan of it stands behind the head. */
function shadeVeil(m) {
  const add = on(m, BONE.torso), CLOTH = { ramp: 'shade', mat: MAT.cloth }, LIT = alive('glowViolet', 0.35)
  // A mantle in shreds
  add(loft([{ y: 0.79, a: 0.33, b: 0.17, bk: 0.17 }, { y: 0.87, a: 0.29, b: 0.155, bk: 0.155 }, { y: 0.94, a: 0.19, b: 0.115, bk: 0.115 }], { seg: 20, bottom: false, top: false, jag: 0.075 }), { ...CLOTH, two: true, inner: 0.4 })
  for (const s of [-1, 1]) {
    // The collar: blades of cloth, each with a vein of light
    for (const [out, tall, from] of [[0.2, 0.34, 0.1], [0.36, 0.4, 0.15], [0.5, 0.32, 0.19], [0.58, 0.18, 0.22]]) {
      const path = [[s * from, 0.88, -0.1], [s * (from + (out - from) * 0.45), 0.9 + tall * 0.55, -0.17], [s * out, 0.92 + tall, -0.15]]
      add(tube(path, [0.05, 0.04, 0.001], { seg: 6, flat: 0.35, thin: [0, 0, 1] }), CLOTH)
      add(tube(path.map(([x, y, z], i) => [x, y, z + [0.024, 0.02, 0.004][i]]), [0.007, 0.008, 0.001], { seg: 4 }), LIT)
    }
    // Shreds that rise from the shoulders and curl in
    for (const [x, y, z, dx, dy, r] of [[0.17, 0.88, 0.05, 0.06, 0.2, 0.03], [0.235, 0.86, 0.0, 0.13, 0.24, 0.036], [0.28, 0.82, 0.03, 0.14, 0.13, 0.03]]) add(tongue([[s * x, y, z], [s * (x + dx * 0.6), y + dy * 0.3, z], [s * (x + dx), y + dy * 0.72, z - 0.01], [s * (x + dx * 0.7), y + dy * 1.2, z - 0.02]], r), CLOTH)
  }
  // The clasp: a crescent lying on its back over a coal of the same fire
  add(move(crescent(0.056, 0.014), 0, 0.85, 0.175), { ramp: 'wraith', mat: MAT.metal })
  add(move(ball(0.026, 0.032, 0.018, { seg: 8, rows: 6 }), 0, 0.858, 0.178), LIT)
  cloak(m, { ramp: 'shade', lining: 'shade', wide: 0.46, edge: u => [0, 0.2, 0.05, 0.26, 0.02, 0.15, 0.24, 0.03, 0.2, 0.06, 0.28, 0, 0.17, 0.05, 0.1][Math.round(u * 14)] })
}

/** The stars: a moon stands on the hood, and the orbits of a small sky go round behind it. */
function moonCrown(m) {
  const add = on(m, BONE.head), GOLD = { ramp: 'gold', mat: MAT.gold }, STAR = alive('frost', 0.5)
  add(move(crescent(0.15, 0.04, 2.56, 21), 0, 1.68, 0.02), GOLD)
  add(move(gem(0.034, 0.105, 0.09, 5), 0, 1.695, 0.02), STAR)
  for (const s of [-1, 1]) add(move(aim(solid([[0, 0.022], [0.062, 0]], 4), [s, 0.08, 0]), 0, 1.695, 0.02), STAR)
  // The circlet, a stone on the brow, and stars that hang from it down both sides
  const band = (a) => round(a, 0.199 - 0.012 * cos(a), 1.255 + 0.1 * Math.max(0, cos(a)) ** 1.4, 0.95)
  add(tube(Array.from({ length: 17 }, (_, i) => band(((i / 16) * 2 - 1) * 1.75)), 0.0095, { seg: 5 }), GOLD)
  add(move(gem(0.034, 0.055, 0.066), 0, 1.372, 0.19), STAR)
  for (const s of [-1, 1]) for (const [k, a] of [0.42, 0.8, 1.15, 1.5].entries()) {
    const [x, y, z] = band(s * a), drop = [0.035, 0.075, 0.12, 0.175][k]
    add(tube([[x, y, z], [x * 1.02, y - drop, z * 1.02]], 0.003, { seg: 4 }), { ...GOLD, line: 0.2 })
    add(move(gem(0.014, 0.024, 0.03), x * 1.02, y - drop, z * 1.02), k % 2 ? alive('nebula', 0.4) : STAR)
  }
  // The orbits, each leaning its own way, with who goes round on them
  const behind = (g) => move(g, 0, 1.36, -0.17)
  for (const [r, t, lean, side, worlds] of [[0.41, 0.0105, 1.45, 0.12, [[0.6, 0.046, 'nebula'], [3.5, 0.03, 'frost']]], [0.325, 0.0075, 1.2, -0.42, [[2.4, 0.036, 'sun'], [5.4, 0.024, 'frost']]], [0.25, 0.006, 1.3, 0.55, [[1.4, 0.022, 'nebula']]]]) {
    const tilt = (g) => behind(turn(turn(g, 'x', lean), 'z', side))
    add(tilt(ring(r, t, 36)), GOLD)
    for (const [a, big, ramp] of worlds) {
      const [x, z] = [cos(a) * r, sin(a) * r]
      add(tilt(move(ball(big, big, big, { seg: 9, rows: 6 }), x, 0, z)), alive(ramp, 0.5))
      if (big > 0.04) add(tilt(move(ring(big * 1.65, 0.005, 16), x, 0, z)), { ...GOLD, line: 0.2 })
    }
  }
  for (let i = 0; i < 12; i++) add(behind(turn(turn(move(prism([[-0.012, 0], [0.012, 0], [0, i % 3 ? 0.04 : 0.085]], 0.008), 0, 0.418, 0), 'z', (i / 12) * TAU + 0.12), 'x', 1.45 - PI / 2)), GOLD)
}

/** Moons on the shoulders, a chain of stars between them and a cape of night, lined with a nebula. */
function starMantle(m) {
  const add = on(m, BONE.torso), GOLD = { ramp: 'gold', mat: MAT.gold }, STAR = alive('frost', 0.45)
  for (const s of [-1, 1]) {
    add(move(turn(crescent(0.085, 0.026, 2.4), 'z', -s * 0.5), s * 0.275, 0.955, 0), GOLD)
    add(move(gem(0.021, 0.055, 0.04, 5), s * 0.285, 0.965, 0), STAR)
    for (const [x, z, long, ramp] of [[0.19, 0.125, 0.15, 'frost'], [0.25, 0.1, 0.23, 'nebula'], [0.3, 0.045, 0.17, 'frost']]) {
      add(tube([[s * x, 0.86, z], [s * (x + 0.014), 0.86 - long, z + 0.012]], 0.0035, { seg: 4 }), { ...GOLD, line: 0.2 })
      add(move(gem(0.017, 0.027, 0.036), s * (x + 0.014), 0.85 - long, z + 0.012), alive(ramp, 0.4))
    }
  }
  const chain = Array.from({ length: 9 }, (_, i) => { const k = (i / 8) * 2 - 1; return [k * 0.2, 0.83 + 0.05 * k * k, 0.165 - 0.045 * k * k] })
  add(tube(chain, 0.006, { seg: 5 }), GOLD)
  add(move(turn(ring(0.042, 0.0075, 18), 'x', PI / 2), 0, 0.79, 0.17), GOLD)
  add(move(gem(0.02, 0.036, 0.036, 5), 0, 0.79, 0.172), alive('nebula', 0.5))
  // (scalloped, a star at each point of it)
  cloak(m, { ramp: 'sapphire', lining: 'nebula', wide: 0.44, edge: u => 0.075 * abs(sin(u * PI * 3.5)) })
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

/** A leaf of gold with another of emerald over it and its vein alight, from (0, 0, 0) up, its face to z. */
const leafPlate = (long, wide, ramp = 'emerald') => {
  const shape = (l, w, y = 0) => [[0, 0], [w * 0.72, l * 0.24], [w, l * 0.48], [w * 0.58, l * 0.76], [0, l], [-w * 0.58, l * 0.76], [-w, l * 0.48], [-w * 0.72, l * 0.24]].map(([a, b]) => [a, b + y])
  return [[prism(shape(long, wide), 0.01), { ramp: 'gold', mat: MAT.gold, line: 0.7 }], [move(prism(shape(long * 0.84, wide * 0.72, long * 0.05), 0.01), 0, 0, 0.006), { ramp, mat: MAT.cloth, line: 0.3 }], [move(prism([[-0.004, long * 0.05], [0.004, long * 0.05], [0, long * 0.84]], 0.008), 0, 0, 0.011), alive('glowGreen', 0)]]
}

/** The lord of the wood: antlers of gold where the light comes to rest, a circlet of leaves and a heart of emerald that hangs between them. */
function stagCrown(m) {
  const add = on(m, BONE.head), GOLD = { ramp: 'gold', mat: MAT.gold }, LIT = alive('glowGreen', 0.5)
  for (const s of [-1, 1]) {
    const X = (path) => path.map(([x, y, z]) => [s * x, y, z]), beam = [[0.085, 1.36, 0.02], [0.17, 1.44, 0.0], [0.28, 1.5, -0.02], [0.375, 1.58, -0.01], [0.415, 1.7, 0.03], [0.385, 1.82, 0.07]]
    add(tube(X(beam), [0.036, 0.034, 0.03, 0.025, 0.018, 0.003], { seg: 8 }), GOLD)
    for (const [path, r] of [[[[0.15, 1.42, 0.0], [0.15, 1.52, 0.04], [0.185, 1.62, 0.07]], 0.021], [[[0.25, 1.485, -0.015], [0.25, 1.6, 0.0], [0.285, 1.71, 0.03]], 0.02], [[[0.35, 1.55, -0.015], [0.43, 1.575, -0.03], [0.5, 1.65, -0.03]], 0.018], [[[0.41, 1.66, 0.015], [0.475, 1.72, 0.01], [0.505, 1.8, 0.02]], 0.014], [[[0.12, 1.395, 0.01], [0.2, 1.375, 0.07], [0.245, 1.42, 0.13]], 0.017]]) {
      add(tube(X(path), [r, r * 0.72, 0.002], { seg: 6 }), GOLD)
      const [x, y, z] = path[2]
      add(move(gem(0.014, 0.034, 0.022), s * x, y, z), LIT)
    }
    add(move(gem(0.016, 0.04, 0.026), s * 0.385, 1.825, 0.07), LIT)
    // The sap winds up them
    add(tube(Array.from({ length: 19 }, (_, i) => { const k = (i / 18) * 4.2, a = Math.floor(k), f = k - a, c = beam[a].map((v, j) => v + (beam[a + 1][j] - v) * f), r = 0.037 - 0.004 * k; return [s * c[0] + cos(i * 1.5) * r * 0.5, c[1] + cos(i * 1.5) * r * 0.85, c[2] + sin(i * 1.5) * r] }), 0.0058, { seg: 4 }), alive('glowGreen', 0))
    // Leaves that still grow on them, and some that hang by a thread
    for (const [x, y, z, way, long] of [[0.2, 1.465, 0.02, [0.5, -0.5, 0.8], 0.085], [0.3, 1.52, 0.0, [0.3, -0.9, 0.6], 0.09], [0.39, 1.62, 0.01, [0.9, 0.1, 0.6], 0.08], [0.1, 1.385, 0.03, [0.7, 0.35, 0.8], 0.1], [0.1, 1.37, 0.0, [0.9, -0.3, 0.5], 0.1]]) for (const [g, o] of leafPlate(long, long * 0.27)) add(aim(g, [s * way[0], way[1], way[2]], [s * x, y, z]), o)
    for (const [x, y, z, drop] of [[0.28, 1.48, -0.02, 0.11], [0.43, 1.57, -0.03, 0.15]]) {
      add(tube([[s * x, y, z], [s * x, y - drop, z]], 0.003, { seg: 4 }), { ...GOLD, line: 0.2 })
      add(move(gem(0.016, 0.026, 0.04), s * x, y - drop - 0.02, z), LIT)
    }
    // The circlet, leaf after leaf from the brow to the nape
    for (let i = 0; i < 8; i++) { const a = 0.3 + i * 0.31, [x, y, z] = round(a, 0.184, 1.3 + 0.008 * i, 0.98); add(aim(prism([[0, 0], [0.021, 0.036], [0, 0.088], [-0.021, 0.036]], 0.011), [s * (cos(a) * 0.75 + sin(a) * 0.3), 0.8, -sin(a) * 0.75 + cos(a) * 0.3], [s * x, y, z]), { ...GOLD, line: 0.7 }) }
  }
  add(tube(Array.from({ length: 21 }, (_, i) => { const a = ((i / 20) * 2 - 1) * 2.6; return round(a, 0.186, 1.285 + 0.02 * (1 - cos(a)), 0.98) }), 0.011, { seg: 6 }), GOLD)
  add(move(solid([[-0.062, 0], [-0.01, 0.044, 0.018], [0.02, 0.044, 0.018], [0.09, 0]], 6), 0, 1.33, 0.19), GOLD)
  add(move(gem(0.029, 0.066, 0.046, 6), 0, 1.332, 0.202), alive('glowGreen', 0.7))
  // The heart of the forest, in its two rings
  const heart = (g) => move(g, 0, 1.69, 0.02)
  add(heart(gem(0.055, 0.125, 0.105, 6)), alive('glowGreen', 0.8))
  for (const [r, t, x, z] of [[0.105, 0.008, 0.35, 0.3], [0.135, 0.006, -0.3, -0.45]]) { add(heart(turn(turn(ring(r, t, 24), 'x', x), 'z', z)), GOLD) }
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.5; add(heart(turn(turn(move(gem(0.011, 0.02, 0.02), cos(a) * 0.135, 0, sin(a) * 0.135), 'x', -0.3), 'z', -0.45)), i % 2 ? alive('glowAmber', 0.4) : LIT) }
}

/** His armour is made of leaves, one over the other, and a fan of them stands behind the head as the wings of a beetle would. */
function leafMantle(m) {
  const add = on(m, BONE.torso), GOLD = { ramp: 'gold', mat: MAT.gold }, LIT = alive('glowGreen', 0.5)
  const leaf = (at, way, long, wide, roll = 0, ramp) => { for (const [g, o] of leafPlate(long, wide, ramp)) add(aim(turn(g, 'y', roll), way, at), o) }
  for (const s of [-1, 1]) {
    // The fan: five great leaves, each lower and further out than the one before
    for (const [i, [out, tall, long]] of [[0.28, 1, 0.5], [0.62, 1, 0.47], [0.98, 0.9, 0.42], [1.25, 0.55, 0.36], [1.3, 0.1, 0.29]].entries()) leaf([s * (0.07 + i * 0.022), 0.93 - i * 0.028, -0.135 - i * 0.004], [s * out, tall, -0.22], long, 0.062, s * 0.25, i % 2 ? 'emerald' : 'moss')
    // The shoulders, from the lowest row up
    for (const [x, y, z, way, long, roll] of [
      [0.255, 0.86, 0.06, [0.75, -0.9, 0.3], 0.19, 0.5], [0.27, 0.86, -0.01, [0.95, -0.85, 0], 0.2, 1.3], [0.25, 0.86, -0.07, [0.8, -0.9, -0.4], 0.18, 2.3],
      [0.21, 0.91, 0.085, [0.75, -0.55, 0.45], 0.18, 0.4], [0.225, 0.92, 0.0, [1, -0.45, 0], 0.19, 1.45], [0.2, 0.92, -0.07, [0.8, -0.4, -0.5], 0.17, 2.4],
    ]) leaf([s * x, y, z], [s * way[0], way[1], way[2]], long, 0.048, s * roll)
    add(aim(gem(0.022, 0.1, 0.02, 5), [s * 0.9, 1, 0], [s * 0.24, 0.95, 0]), LIT)
    // And the ones that fall over the chest, smaller
    for (const [x, y, z, out, long] of [[0.15, 0.9, 0.135, 0.28, 0.15], [0.095, 0.885, 0.16, 0.1, 0.13]]) leaf([s * x, y, z], [s * out, -1, 0.16], long, 0.036)
    // A chain from the shoulder to the clasp, with its drops
    const chain = Array.from({ length: 7 }, (_, i) => { const k = i / 6; return [s * (0.03 + 0.19 * k), 0.79 + 0.07 * k - 0.05 * sin(k * PI), 0.178 - 0.05 * k * k] })
    add(tube(chain, 0.0055, { seg: 5 }), GOLD)
    for (const i of [2, 4]) add(move(gem(0.012, 0.016, 0.032), chain[i][0], chain[i][1] - 0.022, chain[i][2]), LIT)
  }
  add(move(turn(ring(0.05, 0.011, 18), 'x', PI / 2), 0, 0.79, 0.178), GOLD)
  add(move(ball(0.038, 0.038, 0.024, { seg: 11, rows: 6 }), 0, 0.79, 0.178), alive('glowGreen', 0.7))
  for (let i = 0; i < 6; i++) add(move(turn(prism([[-0.011, 0.05], [0.011, 0.05], [0, 0.088]], 0.01), 'z', (i / 6) * TAU), 0, 0.79, 0.174), GOLD)
}

/** His arrows are shoots of light, and the quiver flowers. */
function lightQuiver(m) {
  const add = on(m, BONE.torso), LIT = alive('glowGreen', 0.4)
  for (const [i, [x, y, lean]] of [[0.15, 1.1, -0.06], [0.2, 1.15, 0.05], [0.25, 1.12, 0.16], [0.285, 1.05, 0.28]].entries()) {
    const way = [lean, 1, -0.05]
    add(aim(solid([[-0.16, 0.008], [0.02, 0.008]], 5), way, [x, y, -0.1]), { ramp: 'gold', mat: MAT.gold, line: 0.4 })
    for (const roll of [0, PI / 2]) add(aim(turn(prism([[0, -0.02], [0.03, 0.02], [0.026, 0.09], [0, 0.125], [-0.026, 0.09], [-0.03, 0.02]], 0.006), 'y', roll), way, [x, y, -0.1]), i % 2 ? alive('glowAmber', 0.4) : LIT)
  }
  for (const [x, y, way, long] of [[0.14, 1.0, [-0.5, 0.8, 0.5], 0.1], [0.28, 0.97, [0.9, 0.5, 0.3], 0.12], [0.24, 1.0, [0.5, 0.9, 0.6], 0.09]]) for (const [g, o] of leafPlate(long, long * 0.28)) add(aim(g, way, [x, y, -0.07]), o)
}

export const REGALIA = { frozenPot, frostMantle, sunHelm, castIron, coalMantle, fireBeard, cinderCrown, shadeCowl, shadeBeard, shadeVeil, moonCrown, starMantle, burningQuiver, flameCrest, laurel, goldPlate, stagCrown, leafMantle, lightQuiver }
