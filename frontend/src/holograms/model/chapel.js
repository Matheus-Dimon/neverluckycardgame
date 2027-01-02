/*
 * What Sister Serafina leans on: her own croziers (gear.js) and the giant ones of the shop (arsenal.js). Each is
 * made upright round the hand at the origin, its face to z. low: where the floor is, under the hand.
 */
import { ball, box, move, prism, stretch, tube, turn } from './loft.js'
import { MAT } from './palette.js'
import { CHAR, GOLD, IRON, SILVER, TAU, WOOD, alive, collar, crack, feather, flame, gem, grip, leaf, orb, plate, ring, rod, solid, spike, star } from './shapes.js'

const { sin, cos, PI, abs } = Math
const mix = (a, b, k) => a + (b - a) * k
const THORN = { ramp: 'moss', mat: MAT.wood }, CORAL = { ramp: 'crimson', mat: MAT.bone }, PEARL = { ramp: 'silver', mat: MAT.glow, line: 0.5 }
const pole = (add, low, top, r, o, sway = 0) => add(tube(Array.from({ length: 8 }, (_, i) => { const k = i / 7; return [sway * sin(k * 9), mix(low + 0.01, top, k), sway * cos(k * 7 + 1)] }), [0.85, 1, 0.95, 1.05, 1, 1.05, 1, 1.25].map(q => q * r), { seg: 7 }), o)

/** A bell that hangs from (x, y): `r` wide at its mouth. */
function bell(add, x, y, r, look = GOLD) {
  add(move(ring(r * 0.22, r * 0.07, 9), x, y, 0), look)
  add(move(solid([[-r * 2, r], [-r * 1.86, r * 1.02], [-r * 1.5, r * 0.78], [-r * 0.9, r * 0.62], [-r * 0.42, r * 0.5], [-r * 0.2, r * 0.26], [-r * 0.14, 0]], 14), x, y, 0), look)
  add(move(turn(ring(r * 1.01, r * 0.09, 16), 'x', PI / 2), x, y - r * 1.9, 0), look)
  add(rod([x, y - r * 1.5, 0], [x, y - r * 2.16, 0], r * 0.07, 5), IRON)
  add(orb(r * 0.2, x, y - r * 2.2, 0, 8), alive('sun', 0.4))
}

/** A crook that comes back over itself, from `top` up: `r` how wide it turns. */
const crook = (add, top, r, thick, look, turns = 11) => add(tube([[0, top, 0], ...Array.from({ length: turns }, (_, i) => { const a = PI - (i / (turns - 1)) * 4.3, q = r * (1 - 0.045 * i); return [r + cos(a) * q, top + 0.09 + sin(a) * q, 0] })], [thick * 1.1, ...Array.from({ length: turns }, (_, i) => thick * (1.05 - (0.72 * i) / turns))], { seg: 7 }), look)

/** A rose in bloom that looks up and a little to whoever smells it: petals in rings, each one more open. */
function rose(add, x, y, r, look = { ramp: 'crimson', mat: MAT.cloth }, heart = alive('glowRed', 0)) {
  add(move(ball(r * 0.34, r * 0.42, r * 0.34, { seg: 8, rows: 6 }), x, y + r * 0.34, 0), heart)
  for (const [ringAt, many, far, high, wide, open] of [[0, 4, 0.26, 0.34, 0.34, 0.2], [1, 5, 0.52, 0.16, 0.44, 0.55], [2, 7, 0.8, -0.08, 0.46, 0.95]]) for (let i = 0; i < many; i++) {
    const a = (i / many) * TAU + ringAt * 0.7
    add(move(turn(move(turn(ball(wide * r, r * 0.46, r * 0.13, { seg: 8, rows: 5 }), 'x', open), 0, high * r, far * r), 'y', a), x, y, 0), { ...look, line: 0.6 })
  }
}

const thorns = (add, from, to, step, r, look = THORN) => { for (let y = from, i = 0; y < to; y += step, i++) add(move(turn(turn(spike(0.014, 0.055), 'z', -1.15), 'y', i * 2.1), cos(i * 2.1) * r, y, -sin(i * 2.1) * r), look) }

/* ── Her own ── */
export const CROZIERS = {
  /** The crook, and the bell that gives the sick time to run. */
  bell(add, low) {
    pole(add, low, 0.52, 0.016, WOOD, 0.004)
    for (const y of [-0.14, 0.14, 0.48]) add(collar(y, 0.021, 0.009), GOLD)
    crook(add, 0.52, 0.085, 0.017, GOLD)
    bell(add, 0.085, 0.66, 0.05)
  },
  /** A branch that flowers wherever it is set down. */
  rose(add, low) {
    pole(add, low, 0.55, 0.016, THORN, 0.01)
    thorns(add, -0.3, 0.45, 0.09, 0.016)
    for (const a of [0.9, 3.0, 5.1]) add(move(turn(turn(prism(leaf(0.13, 0.034), 0.008), 'z', -1.1), 'y', a), 0, 0.54, 0), { ramp: 'moss', mat: MAT.cloth, line: 0.6 })
    rose(add, 0, 0.6, 0.095)
  },
  /** A trident that came up with the temple. */
  tide(add, low) {
    pole(add, low, 0.5, 0.016, SILVER, 0.004)
    for (const y of [-0.1, 0.2, 0.44]) add(collar(y, 0.02, 0.009), PEARL)
    add(tube([[-0.1, 0.78, 0], [-0.105, 0.63, 0], [-0.06, 0.54, 0], [0, 0.52, 0], [0.06, 0.54, 0], [0.105, 0.63, 0], [0.1, 0.78, 0]], [0.002, 0.014, 0.017, 0.02, 0.017, 0.014, 0.002], { seg: 6 }), SILVER)
    add(tube([[0, 0.5, 0], [0, 0.7, 0], [0, 0.86, 0]], [0.018, 0.014, 0.002], { seg: 6 }), SILVER)
    add(orb(0.036, 0, 0.585, 0.02), alive('glowBlue', 0.5))
  },
  /** What is left of the cathedral, on a chain. */
  censer(add, low) {
    pole(add, low, 0.5, 0.017, CHAR, 0.005)
    for (const y of [-0.12, 0.2, 0.46]) add(collar(y, 0.022, 0.01), IRON)
    crook(add, 0.5, 0.085, 0.017, IRON)
    for (const s of [-1, 0, 1]) add(rod([0.085, 0.62, 0], [0.085 + s * 0.045, 0.5, 0], 0.004, 4), IRON)
    add(move(ball(0.056, 0.05, 0.056, { seg: 9, rows: 6 }), 0.085, 0.47, 0), IRON)
    add(move(turn(ring(0.053, 0.014, 12), 'x', PI / 2), 0.085, 0.49, 0), alive('fire'))
    add(move(flame(0.1, 0.026), 0.085, 0.52, 0), alive('fire', 0.4))
  },
}

/* ── The giant ones of the shop ── */

/** The bell of the cathedral itself, with the beam it hung from. */
export function belfry(add, low) {
  pole(add, low, 0.56, 0.026, WOOD, 0.004)
  for (const y of [-0.16, 0.16, 0.36, 0.52]) add(collar(y, 0.032, 0.012), GOLD)
  crook(add, 0.54, 0.17, 0.032, GOLD, 13)
  // Leaves of gold that climb the crook
  for (const [x, y, a] of [[-0.01, 0.66, 0.9], [0.06, 0.8, 0.3], [0.2, 0.83, -0.6], [0.32, 0.76, -1.5]]) add(plate(leaf(0.1, 0.03), 0.02, a, x, y), GOLD)
  const LIGHT = alive('sun')
  bell(add, 0.18, 0.78, 0.15)
  for (const z of [-1, 1]) { // a cross of light on both faces of it
    add(move(box(0.02, 0.12, 0.012), 0.18, 0.56, z * 0.105), LIGHT)
    add(move(box(0.072, 0.02, 0.012), 0.18, 0.585, z * 0.1), LIGHT)
  }
  add(move(turn(ring(0.118, 0.008, 16), 'x', PI / 2), 0.18, 0.66, 0), alive('sun', 0.4))
  grip(add, -0.1, 0.1, 0.034, { ramp: 'blood', mat: MAT.leather })
  // The rope that whoever wants to live pulls
  add(tube([[0.18, 0.44, 0], [0.19, 0.34, 0.01], [0.17, 0.24, -0.01], [0.185, 0.14, 0]], [0.009, 0.01, 0.01, 0.018], { seg: 5 }), { ramp: 'crimson', mat: MAT.cloth })
}

/** A rose as big as a head, on a branch as thick as an arm. It has eaten two gardeners. */
export function rosary(add, low) {
  pole(add, low, 0.66, 0.024, THORN, 0.014)
  add(tube(Array.from({ length: 16 }, (_, i) => { const k = i / 15, a = k * 15; return [0.036 * cos(a), mix(low + 0.05, 0.66, k), 0.036 * sin(a)] }), 0.011, { seg: 5 }), THORN)
  thorns(add, low + 0.12, 0.6, 0.075, 0.034, { ramp: 'crimson', mat: MAT.bone, line: 0.6 })
  for (const [y, a, long] of [[0.6, 0.4, 0.24], [0.62, 2.1, 0.22], [0.58, 3.6, 0.25], [0.61, 5.2, 0.21], [0.3, 1.2, 0.15], [-0.22, 4.2, 0.14]]) {
    const at = (g, o) => add(move(turn(turn(g, 'z', -1.15), 'y', a), 0, y, 0), o)
    at(prism(leaf(long, long * 0.28), 0.012), { ramp: 'moss', mat: MAT.cloth, line: 0.7 })
    at(prism([[-0.003, 0], [0.003, 0], [0, long * 0.8]], 0.02), { ramp: 'emerald', mat: MAT.glow, line: 0 })
  }
  rose(add, 0, 0.76, 0.2)
  for (const [x, y, r] of [[0.17, 0.5, 0.06], [-0.15, 0.4, 0.05]]) { add(tube([[0, y - 0.13, 0], [x * 0.6, y - 0.07, 0], [x, y - 0.01, 0]], [0.014, 0.011, 0.009], { seg: 5 }), THORN); rose(add, x, y, r, { ramp: 'plum', mat: MAT.cloth }) }
  grip(add, -0.08, 0.1, 0.04, { ramp: 'blood', mat: MAT.leather })
}

/** The great censer that hung from the dome, still lit. It came down with the dome. */
export function smoking(add, low) {
  pole(add, low, 0.6, 0.026, CHAR, 0.006)
  crack(add, [[0, -0.42], [0.012, -0.26], [-0.01, -0.12], [0.01, 0.16], [-0.008, 0.34], [0, 0.56]], 0.014, 0.02, 'fire')
  for (const y of [-0.15, 0.15, 0.4, 0.57]) add(collar(y, 0.033, 0.013), IRON)
  crook(add, 0.58, 0.16, 0.03, IRON, 12)
  for (const [x, y, a] of [[-0.02, 0.68, 1.3], [0.03, 0.82, 0.5], [0.17, 0.87, -0.1], [0.31, 0.79, -0.9]]) add(move(turn(spike(0.02, 0.09), 'z', a), x, y, 0), IRON)
  const x = 0.17, y = 0.47
  for (const a of [0, TAU / 3, (2 * TAU) / 3]) for (let i = 0; i < 4; i++) add(move(turn(stretch(ring(0.02, 0.006, 7), 1, 1.5, 1), 'y', a + i * 1.5), x + cos(a) * 0.028 * i, y + 0.28 - i * 0.045, sin(a) * 0.028 * i), { ...IRON, line: 0.4 })
  // Its bowl, the fire seen through the windows, and a spire over it
  add(move(solid([[-0.16, 0], [-0.13, 0.05], [-0.06, 0.12], [-0.01, 0.135], [0, 0.11]], 10), x, y, 0), IRON)
  add(move(solid([[-0.02, 0.1], [0.05, 0.095], [0.06, 0]], 10), x, y, 0), alive('fire'))
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; add(rod([x + cos(a) * 0.118, y - 0.01, sin(a) * 0.118], [x + cos(a) * 0.11, y + 0.07, sin(a) * 0.11], 0.012, 5), IRON); add(move(spike(0.016, 0.07), x + cos(a) * 0.115, y + 0.08, sin(a) * 0.115), IRON) }
  add(move(solid([[0.06, 0.125], [0.08, 0.12], [0.14, 0.05], [0.19, 0.035], [0.2, 0]], 10), x, y, 0), IRON)
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.3; add(move(flame(0.11, 0.024, 6), x + cos(a) * 0.125, y + 0.03, sin(a) * 0.125), alive('fire', 0.4)) }
  add(move(gem(0.026, 0.05, 0.07), x, y - 0.19, 0), alive('fire', 0.5))
  grip(add, -0.09, 0.1, 0.035, { ramp: 'soot', mat: MAT.leather })
}

/** The moon, on loan. Nobody has looked up yet. */
export function lunar(add, low) {
  pole(add, low, 0.5, 0.022, { ramp: 'sapphire', mat: MAT.metal }, 0.003)
  for (const y of [-0.14, 0.16, 0.46]) { add(collar(y, 0.029, 0.011), SILVER); add(move(gem(0.014, 0.022), 0, y, 0.03), alive('frost', 0)) }
  const y = 0.79, r = 0.235
  const moon = (k, thick, look, z = 0) => { // a crescent, open to one side
    const out = Array.from({ length: 19 }, (_, i) => { const a = -2.35 + (i / 18) * 4.7 + PI; return [cos(a) * r * k, sin(a) * r * k] }), inn = Array.from({ length: 15 }, (_, i) => { const a = -2.02 + (i / 14) * 4.04 + PI; return [0.088 * k + cos(a) * r * 0.79 * k, sin(a) * r * 0.79 * k] }).reverse()
    add(move(prism([...out, ...inn], thick), 0, y, z), look)
  }
  moon(1, 0.07, SILVER)
  moon(0.93, 0.086, alive('frost', 0.3))
  for (const [a, k, q] of [[2.3, 0.88, 0.022], [3.3, 0.9, 0.03], [3.9, 0.88, 0.018]]) for (const z of [-1, 1]) add(move(ball(q, q, 0.008, { seg: 8, rows: 3 }), cos(a) * r * k, y + sin(a) * r * k, z * 0.043), { ramp: 'silver', mat: MAT.metal, line: 0.3 }) // its seas
  // What it holds: a tear of light; and the stars on their threads
  add(move(gem(0.062, 0.12, 0.1, 6), 0.06, y - 0.01, 0), alive('wraith', 0.6))
  add(move(ring(0.085, 0.008, 18), 0.06, y, 0), SILVER)
  for (const [x, from, long, q] of [[0.16, y - 0.16, 0.12, 0.034], [0.04, y - 0.235, 0.1, 0.028], [-0.09, y - 0.21, 0.13, 0.03]]) { add(rod([x, from, 0], [x, from - long, 0], 0.0035, 4), { ...SILVER, line: 0 }); add(move(prism(star(q, 5), 0.014), x, from - long - q, 0), alive('sun', 0.4)) }
  add(move(solid([[0, 0.03], [0.05, 0.05], [0.07, 0.02]], 8), 0, 0.49, 0), SILVER)
  grip(add, -0.09, 0.1, 0.031, { ramp: 'night', mat: MAT.leather })
}

/** The trident that sank the temple. It says it was an accident. */
export function tidal(add, low) {
  pole(add, low, 0.54, 0.024, { ramp: 'teal', mat: MAT.metal }, 0.004)
  add(tube(Array.from({ length: 18 }, (_, i) => { const k = i / 17, a = k * 13; return [0.032 * cos(a), mix(low + 0.04, 0.54, k), 0.032 * sin(a)] }), 0.01, { seg: 5 }), CORAL)
  const prong = (points, r) => add(tube(points, r, { seg: 7 }), SILVER)
  for (const s of [-1, 1]) {
    prong([[0, 0.52, 0], [s * 0.12, 0.54, 0], [s * 0.21, 0.64, 0], [s * 0.2, 0.8, 0], [s * 0.235, 0.98, 0]], [0.036, 0.032, 0.028, 0.022, 0.002])
    add(plate([[0, 0], [0.055, -0.05], [0.02, 0.06]], 0.022, 0, s > 0 ? 0.215 : -0.215, 0.9), SILVER)
    // Coral that took to it
    for (const [x, y, a, long] of [[0.17, 0.56, 2, 0.1], [0.22, 0.68, 1.5, 0.12], [0.1, 0.51, 2.6, 0.08]]) { const q = s * a; add(tube([[s * x, y, 0], [s * x + sin(q) * long * 0.6, y + cos(q) * long * 0.6, 0.02], [s * x + sin(q) * long, y + cos(q) * long + 0.03, 0.01]], [0.015, 0.011, 0.003], { seg: 5 }), CORAL) }
  }
  prong([[0, 0.5, 0], [0, 0.72, 0], [0, 0.94, 0], [0, 1.14, 0]], [0.036, 0.026, 0.03, 0.002])
  for (const s of [-1, 1]) add(plate([[0, 0], [s * 0.06, -0.05], [0, 0.08]], 0.022, 0, 0, 0.94), SILVER)
  add(orb(0.085, 0, 0.64, 0.03, 12), alive('glowBlue', 0.6))
  for (let i = 0; i < 5; i++) { const a = PI + 0.35 + (i / 4) * (PI - 0.7); add(plate(feather(0.13, 0.03), 0.018, a - PI / 2 + PI, 0, 0.6, 0.05), PEARL) }
  // The sea goes round it, and throws its spray
  for (const [q, v, lean, r] of [[0.27, 0.66, 0.28, 0.02], [0.33, 0.74, -0.35, 0.013]]) add(move(turn(turn(tube(Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * TAU; return [cos(a) * q, 0.02 * sin(a * 5), sin(a) * q] }), r, { seg: 5, closed: true }), 'x', 0.12), 'z', lean), 0, v, 0), alive(r > 0.015 ? 'glowBlue' : 'frost', 0.4))
  for (const [x, y, r] of [[0.3, 0.86, 0.018], [-0.33, 0.6, 0.02], [-0.12, 1.02, 0.014], [0.13, 1.08, 0.016]]) add(orb(r, x, y, 0, 6), PEARL)
  grip(add, -0.09, 0.1, 0.038, { ramp: 'sapphire', mat: MAT.leather })
}

/** Three pairs of wings round an eye that has seen what you did. Do not be afraid, it says. */
export function seraph(add, low) {
  const y = 0.8, WHITE = { ramp: 'white', mat: MAT.cloth, line: 0.6 }
  pole(add, low, 0.64, 0.023, GOLD)
  for (const v of [-0.16, 0.16, 0.4]) { add(collar(v, 0.031, 0.012), { ramp: 'white', mat: MAT.metal, line: 0.5 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; add(move(turn(turn(prism(leaf(0.06, 0.014), 0.008), 'x', 0.5), 'y', a), sin(a) * 0.024, v, cos(a) * 0.024), { ...GOLD, line: 0.4 }) } }
  // Each pair, feather by feather: up, out and down
  for (const s of [-1, 1]) for (const [lean, long, many, drop] of [[0.5, 0.36, 5, 0.06], [1.35, 0.33, 5, 0], [2.3, 0.28, 4, -0.07]]) {
    for (let i = 0; i < many; i++) { const a = lean + (i - (many - 1) / 2) * 0.17, l = long * (1 - 0.1 * abs(i - (many - 1) / 2)); add(plate(feather(l, 0.036), 0.012, -s * a, s * 0.05, y + drop, -0.025 + i * 0.006), i % 2 ? WHITE : { ...WHITE, ramp: 'sun', mat: MAT.glow }) }
    add(tube([[s * 0.03, y + drop, 0], [s * (0.05 + sin(lean) * 0.1), y + drop + cos(lean) * 0.1, 0.01], [s * (0.05 + sin(lean) * 0.19), y + drop + cos(lean) * 0.19, 0]], [0.026, 0.022, 0.01], { seg: 6 }), GOLD)
  }
  // The eye, its rays and the ring that turns round it
  add(move(stretch(ball(0.1, 0.1, 0.062, { seg: 14, rows: 9 }), 1, 0.78, 1), 0, y, 0.005), { ramp: 'white', mat: MAT.glow, line: 0.7 })
  for (const z of [-1, 1]) { add(move(ball(0.05, 0.056, 0.018, { seg: 10, rows: 5 }), 0, y, z * 0.056), alive('glowBlue')); add(move(ball(0.014, 0.04, 0.012, { seg: 6, rows: 4 }), 0, y, z * 0.07), { ramp: 'night', line: 0, shade: 0.4 }) }
  add(move(ring(0.15, 0.013, 24), 0, y, 0), GOLD)
  for (let i = 0; i < 12; i++) add(move(turn(prism([[-0.011, 0.16], [0.011, 0.16], [0, i % 2 ? 0.21 : 0.25]], 0.012), 'z', (i / 12) * TAU), 0, y, 0.03), alive('sun', 0.4))
  add(move(turn(ring(0.1, 0.011, 20), 'x', 1.25), 0, y + 0.36, 0), alive('sun', 0.5))
  add(move(flame(0.13, 0.03), 0, y + 0.3, 0), alive('sun', 0.4))
  grip(add, -0.09, 0.1, 0.033, { ramp: 'white', mat: MAT.leather })
}
