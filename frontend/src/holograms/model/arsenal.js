/*
 * The giant weapons of the shop (holograms/weapons.js), as solids in the hand of the hero who wears one.
 * Made as everything else they hold (gear.js): where it is seen, round the hand posed at `hold`, and then
 * hung from the forearm. Too big on purpose: the biggest is about as tall as who carries it. What is
 * MAT.pulse is alive: its light beats and runs along it (material.js).
 */
import { aim, ball, box, loft, move, prism, stretch, tube, turn } from './loft.js'
import { fist, handAt, holder } from './gear.js'
import { MAT } from './palette.js'
import { WEAPONS } from '../weapons.js'

const TAU = Math.PI * 2
const { cos, sin, abs, PI } = Math
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map(c => c / l) }
const rod = (a, b, r, seg = 6) => tube([a, b], r, { seg })
const solid = (rings, seg = 10) => loft(rings.map(([y, a, b = a]) => ({ y, a, b, bk: b })), { seg })
const wheel = (r, n, deep) => Array.from({ length: n * 4 }, (_, i) => { const a = ((i + 0.5) / (n * 4)) * TAU, q = i % 4 < 2 ? r : r * deep; return [cos(a) * q, sin(a) * q] })
const ring = (r, t, seg = 16, flat = 1) => tube(Array.from({ length: seg }, (_, i) => [cos((i / seg) * TAU) * r, sin((i / seg) * TAU) * r, 0]), t, { seg: 5, closed: true, flat })
const spike = (r, h, seg = 4) => solid([[0, r], [h, 0]], seg)

/*
 * A bench to make a weapon on: straight up from the hand at the origin, its face to z; it is then laid along
 * the way it points, `big` times as big. Its face looks between the front and the side of who holds it: my
 * hero is seen from behind and the rival's from the front, and neither shows the edge of a blade.
 */
const ROLL = 0.75
function bench(m, side, angles, id, big = 1, held = null) {
  const { way } = WEAPONS[id], add = holder(m, side, angles), h = handAt(m.d, side, angles)
  const u = unit([side * way[0], way[1], way[2]])
  if (held) fist(add, h, u, side, held)
  return (g, o) => add(aim(turn(big === 1 ? g : stretch(g, big, big, big), 'y', side * ROLL), u, h), o)
}

const BLACK = { ramp: 'soot', mat: MAT.stone }, IRON = { ramp: 'iron', mat: MAT.metal }, GOLD = { ramp: 'gold', mat: MAT.gold }
const LEATHER = { ramp: 'leather', mat: MAT.leather }, BONE = { ramp: 'bone', mat: MAT.bone }, WOOD = { ramp: 'brown', mat: MAT.wood }
const alive = (ramp, line = 0) => ({ ramp, mat: MAT.pulse, line })

/** A crack that gives light: a thin line on both faces of something `z` thick. */
const crack = (add, points, r, z, ramp) => { for (const s of [-1, 1]) add(tube(points.map(([x, y]) => [x, y, s * z]), points.map((_, i) => r * (1 - 0.7 * (i / (points.length - 1)))), { seg: 4 }), alive(ramp)) }

function grip(add, from, to, r, o = LEATHER) {
  add(rod([0, from, 0], [0, to, 0], r, 8), o)
  for (let y = from + 0.02; y < to; y += 0.032) add(move(turn(ring(r * 1.08, 0.006, 10), 'x', PI / 2), 0, y, 0), { ramp: 'brown', mat: MAT.leather, line: 0 })
}

/* ── Sir Godofredo ── */

const SIZE = 0.72 // what one hand can swing beside a shield half as tall as he is

/** A slab of black stone, chipped, with lava alive in its cracks. */
function lava(m, side, angles, { held } = {}) {
  const add = bench(m, side, angles, 'weapon_guerreiro_lava', SIZE, held), WIDE = 1.5
  const edge = [[0.082, 0.17], [0.098, 0.3], [0.086, 0.36], [0.104, 0.5], [0.092, 0.6], [0.108, 0.72], [0.094, 0.84], [0.1, 0.93], [0.04, 1.06]].map(([x, y]) => [x * WIDE, y]) // wider than the shields of the field
  const shape = [...edge, [0.004, 1.14], ...[...edge].reverse().map(([x, y], i) => [-x * (i % 2 ? 0.94 : 1.03), y - 0.012])]
  add(prism(shape, 0.05), BLACK)
  add(prism(shape.map(([x, y]) => [x * 0.72, 0.2 + (y - 0.17) * 0.92]), 0.066), { ...BLACK, ramp: 'night', line: 0 })
  // The core shows all along the middle, and breaks out to both edges
  crack(add, [[0.0, 0.18], [0.014, 0.3], [-0.016, 0.42], [0.012, 0.56], [-0.012, 0.7], [0.01, 0.84], [0, 1.05]], 0.04, 0.03, 'fire')
  for (const [x0, y0, x1, y1, x2, y2] of [[0.012, 0.3, 0.05, 0.35, 0.09, 0.34], [-0.014, 0.42, -0.05, 0.4, -0.094, 0.47], [0.01, 0.56, 0.052, 0.64, 0.088, 0.63], [-0.01, 0.7, -0.05, 0.76, -0.1, 0.74], [0.01, 0.84, 0.045, 0.86, 0.09, 0.93], [-0.012, 0.6, -0.04, 0.55, -0.07, 0.58]]) {
    crack(add, [[x0, y0], [x1 * WIDE, y1], [x2 * WIDE, y2]], 0.022, 0.031, 'fire')
  }
  // The guard: two horns of the same stone, round an ember
  for (const s of [-1, 1]) add(tube([[0, 0.12, 0], [s * 0.12, 0.12, 0], [s * 0.21, 0.16, 0], [s * 0.25, 0.27, 0]], [0.036, 0.034, 0.024, 0.002], { seg: 6 }), BLACK)
  add(move(ball(0.042, 0.042, 0.05, { seg: 10, rows: 6 }), 0, 0.13, 0), alive('fire', 0.6))
  grip(add, -0.15, 0.1, 0.028)
  add(move(ball(0.036, 0.036, 0.036, { seg: 8, rows: 5 }), 0, -0.17, 0), BLACK)
  add(move(ball(0.02, 0.02, 0.042, { seg: 7, rows: 4 }), 0, -0.17, 0), alive('fire'))
}

/** A block of dungeon stone on a pole, with a fire shut in it that shows on every side. */
function judgement(m, side, angles, { held } = {}) {
  const add = bench(m, side, angles, 'weapon_guerreiro_juizo', SIZE, held), y = 0.82, w = 0.21, h = 0.135, d = 0.125
  add(rod([0, -0.3, 0], [0, 0.7, 0], 0.021, 8), { ramp: 'soot', mat: MAT.metal })
  grip(add, -0.1, 0.12, 0.027)
  for (const at of [-0.28, 0.3, 0.6]) add(move(turn(ring(0.03, 0.012, 10), 'x', PI / 2), 0, at, 0), { ...GOLD, line: 0.5 })
  add(move(spike(0.03, -0.08, 6), 0, -0.3, 0), IRON)
  // The block, with its corners broken off
  const cut = 0.04, side8 = [[-w, -h + cut], [-w + cut, -h], [w - cut, -h], [w, -h + cut], [w, h - cut], [w - cut, h], [-w + cut, h], [-w, h - cut]]
  add(move(prism(side8, d * 2), 0, y, 0), BLACK)
  for (const s of [-1, 1]) {
    add(move(box(0.036, h * 2.14, d * 2.14), s * 0.15, y, 0), IRON) // the bands that hold it
    add(move(turn(prism([[-0.1, -0.09], [0.1, -0.09], [0.1, 0.09], [-0.1, 0.09]], 0.05), 'y', PI / 2), s * (w + 0.012), y, 0), BLACK)
    for (const [py, pz] of [[0.055, 0.06], [0.055, -0.06], [-0.055, 0.06], [-0.055, -0.06]]) add(move(turn(spike(0.028, 0.085), 'z', -s * PI / 2), s * (w + 0.03), y + py, pz), IRON)
  }
  // The core, bulging out of both faces, and the cracks it has opened
  for (const s of [-1, 1]) {
    add(move(ring(0.1, 0.02, 18), 0, y, s * d), IRON)
    add(move(ball(0.094, 0.094, 0.05, { seg: 14, rows: 8 }), 0, y, s * d), alive('fire'))
  }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.4; crack((g, o) => add(move(g, 0, y, 0), o), [[cos(a) * 0.1, sin(a) * 0.1], [cos(a + 0.2) * 0.14, sin(a + 0.2) * 0.115], [cos(a) * 0.2, sin(a) * 0.13]], 0.016, d + 0.002, 'fire') }
  add(move(solid([[0, 0.05, 0.05], [0.05, 0.035, 0.035], [0.13, 0, 0]], 4), 0, y + h, 0), { ...GOLD })
}

/** A blade of solid light on a sun of gold. */
function dawn(m, side, angles, { held } = {}) {
  const add = bench(m, side, angles, 'weapon_guerreiro_amanhecer', SIZE, held)
  const blade = (k, tip) => [[-0.052 * k, 0.17], [0.052 * k, 0.17], [0.072 * k, 0.32], [0.056 * k, 0.6], [0.066 * k, 0.96], [0, tip], [-0.066 * k, 0.96], [-0.056 * k, 0.6], [-0.072 * k, 0.32]]
  add(prism(blade(1.55, 1.2), 0.026), { ...GOLD, line: 0.8 })
  add(prism(blade(1.28, 1.17), 0.036), alive('sun'))
  add(prism([[-0.018, 0.18], [0.018, 0.18], [0.028, 0.9], [0, 1.1], [-0.028, 0.9]], 0.05), { ramp: 'silver', mat: MAT.glow, line: 0 })
  // The guard is a pair of wings, open
  for (const s of [-1, 1]) for (const [i, [len, a]] of [[0.25, 0.42], [0.21, 0.12], [0.165, -0.2], [0.115, -0.55]].entries()) {
    add(move(turn(prism([[0, -0.02], [len * 0.62, -0.026], [len, 0.004], [len * 0.6, 0.02], [0, 0.02]].map(([x, y]) => [s * x, y]), 0.022 - i * 0.003), 'z', s * a), s * 0.03, 0.13 - i * 0.012, 0), i % 2 ? { ramp: 'silver', mat: MAT.metal, line: 0.7 } : GOLD)
  }
  // And the sun behind it: twelve rays, one long, one short
  add(move(ring(0.092, 0.011, 20), 0, 0.13, 0), GOLD)
  for (let i = 0; i < 12; i++) add(move(turn(prism([[-0.012, 0.1], [0.012, 0.1], [0, i % 2 ? 0.15 : 0.185]], 0.012), 'z', (i / 12) * TAU), 0, 0.13, 0), alive('sun', 0.4))
  add(move(ball(0.046, 0.046, 0.05, { seg: 12, rows: 7 }), 0, 0.13, 0), alive('sun', 0.6))
  grip(add, -0.15, 0.08, 0.027, { ramp: 'white', mat: MAT.leather })
  add(move(solid([[-0.035, 0], [0, 0.03], [0.03, 0]], 6), 0, -0.165, 0), GOLD)
}

/* ── Zebedelfo ── */

/** A long staff from the floor to `top` (over the hand), with a bend or two in it. */
function pole(m, add, side, angles, top, r, o, sway = 0) {
  const low = 0.01 - handAt(m.d, side, angles)[1]
  add(tube(Array.from({ length: 9 }, (_, i) => { const k = i / 8; return [sway * sin(k * 9), low + (top - low) * k, sway * cos(k * 7 + 1)] }), [0.012, 0.016, 0.017, 0.019, 0.017, 0.019, 0.018, 0.021, 0.026].map(q => q * r), { seg: 7 }), o)
}

/** The head of a staff, drawn round `from`: `big` times as big, and set at `at`. */
const head = (add, from, at, big) => (g, o) => add(move(stretch(move(g, 0, -from, 0), big, big, big), 0, at, 0), o)

/** Claws that close round something `r` wide at height y. */
const claws = (add, n, y, r, reach, o, thick = 0.02) => {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + 0.5, c = cos(a), s = sin(a)
    add(tube([[0, y - r - 0.06, 0], [c * r * 0.9, y - r * 0.8, s * r * 0.9], [c * r * 1.24, y, s * r * 1.24], [c * r * 0.8, y + reach, s * r * 0.8]], [thick * 1.3, thick * 1.15, thick * 0.85, 0.002], { seg: 5 }), o)
  }
}

/** A crystal as big as a head, held in claws of iron. */
function abyss(m, side, angles) {
  const add = bench(m, side, angles, 'weapon_mago_abismo'), top = head(add, 0.86, 0.95, 1.36), y = 0.86
  pole(m, add, side, angles, 0.74, 1.15, { ramp: 'soot', mat: MAT.wood }, 0.006)
  for (const at of [0.2, 0.5, 0.66]) add(move(turn(ring(0.03, 0.011, 10), 'x', PI / 2), 0, at, 0), { ramp: 'violet', mat: MAT.metal, line: 0.5 })
  claws(top, 4, y, 0.1, 0.1, IRON, 0.022)
  top(move(turn(solid([[-0.17, 0], [-0.05, 0.096], [0.05, 0.1], [0.14, 0.058], [0.22, 0]], 6), 'y', 0.3), 0, y, 0), alive('glowViolet', 0.7))
  top(move(turn(solid([[-0.12, 0], [0.02, 0.05], [0.15, 0]], 6), 'y', 0.8), 0, y + 0.01, 0.052), { ramp: 'glowViolet', mat: MAT.glow, line: 0 })
  for (const [a, lean, long] of [[0.9, 0.62, 0.15], [2.7, 0.75, 0.12], [4.6, 0.58, 0.14]]) top(move(turn(turn(solid([[-0.02, 0], [0.03, 0.03], [long, 0]], 5), 'z', -lean), 'y', a), cos(a) * 0.06, y - 0.12, -sin(a) * 0.06), alive('glowViolet', 0.5))
}

/** Twisted bones that end in a horned skull, with somebody still in it. */
function soul(m, side, angles) {
  const add = bench(m, side, angles, 'weapon_mago_alma'), top = head(add, 0.86, 0.95, 1.3), y = 0.84, low = 0.01 - handAt(m.d, side, angles)[1]
  for (const s of [0, PI]) add(tube(Array.from({ length: 13 }, (_, i) => { const k = i / 12, a = k * 8 + s, r = 0.016 + 0.006 * sin(k * 20); return [cos(a) * r, low + (0.8 - low) * k, sin(a) * r] }), 0.0155, { seg: 5 }), BONE)
  for (const [at, r] of [[0.16, 0.036], [0.42, 0.034], [0.66, 0.044]]) add(move(ball(r, r * 0.6, r, { seg: 8, rows: 4 }), 0, at, 0), BONE) // the joints
  for (const s of [-1, 1]) for (const [at, long] of [[0.56, 0.11], [0.62, 0.13]]) add(tube([[0, at, 0], [s * long * 0.8, at + 0.02, 0.03], [s * long, at + 0.1, 0.05]], [0.013, 0.011, 0.002], { seg: 5 }), BONE) // ribs
  top(move(ball(0.105, 0.1, 0.108, { seg: 12, rows: 8 }), 0, y + 0.02, 0), BONE)
  top(move(ball(0.062, 0.045, 0.06, { seg: 10, rows: 5 }), 0, y - 0.075, 0.034), { ...BONE, shade: 0.86 })
  for (let i = -2; i < 3; i++) top(move(box(0.014, 0.026, 0.012), i * 0.019, y - 0.052, 0.09 - abs(i) * 0.006), { ...BONE, line: 0.4 })
  // The horns, and what looks out of the eyes and burns over the crown
  for (const s of [-1, 1]) {
    top(tube([[s * 0.075, y + 0.06, 0], [s * 0.16, y + 0.1, 0], [s * 0.2, y + 0.19, 0.01], [s * 0.165, y + 0.29, 0.03]], [0.034, 0.028, 0.018, 0.002], { seg: 6 }), { ramp: 'brown', mat: MAT.bone })
    top(move(ball(0.03, 0.032, 0.022, { seg: 8, rows: 5 }), s * 0.042, y + 0.012, 0.09), alive('glowGreen'))
  }
  top(move(prism([[-0.012, 0], [0.012, 0], [0, 0.026]], 0.02), 0, y - 0.034, 0.1), { ramp: 'night', line: 0, shade: 0.4 })
  for (const [x, z, r, long] of [[0, 0, 0.05, 0.2], [0.045, -0.02, 0.032, 0.13], [-0.045, -0.02, 0.032, 0.15]]) top(move(solid([[-0.02, r * 0.5], [0.03, r], [long * 0.55, r * 0.55], [long, 0]], 7), x, y + 0.09, z), alive('glowGreen'))
  top(rod([0, y - 0.1, 0], [0, y + 0.1, 0], 0.03, 6), alive('glowGreen'))
}

/** A storm shut in a ball, between claws of metal, with its own clouds round it. */
function storm(m, side, angles) {
  const add = bench(m, side, angles, 'weapon_mago_tempestade'), top = head(add, 0.86, 0.95, 1.26), y = 0.86, STEEL = { ramp: 'steel', mat: MAT.metal }
  pole(m, add, side, angles, 0.76, 1.1, STEEL)
  for (const at of [0.14, 0.44]) add(move(turn(ring(0.028, 0.012, 10), 'x', PI / 2), 0, at, 0), { ...GOLD, line: 0.5 })
  top(move(solid([[0, 0.022], [0.05, 0.05], [0.07, 0.02]], 8), 0, 0.64, 0), GOLD)
  claws(top, 3, y, 0.118, 0.17, { ramp: 'silver', mat: MAT.metal }, 0.024)
  top(move(ball(0.112, 0.112, 0.112, { seg: 16, rows: 11 }), 0, y, 0), alive('glowBlue', 0.6))
  // A bolt stands in it, and the clouds go round
  for (const s of [-1, 1]) top(move(prism([[0.012, 0.085], [-0.04, -0.005], [-0.008, -0.005], [-0.022, -0.085], [0.04, 0.02], [0.008, 0.02]], 0.02), 0, y, s * 0.112), { ramp: 'silver', mat: MAT.glow, line: 0 })
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, r = 0.158 + 0.012 * sin(i * 2.4), q = 0.034 + 0.012 * abs(sin(i * 1.7)); add(move(ball(q * 1.35, q * 0.8, q, { seg: 7, rows: 4 }), cos(a) * r, y - 0.05 + 0.02 * sin(i * 2.1), sin(a) * r), { ramp: i % 3 ? 'grey' : 'sapphire', mat: MAT.plain, line: 0.6 }) }
}

/* ── Dom Robinaldo ── */

/** Each half of a bow: `shape(k)` for k from 0 (the grip) to 1 (the tip) gives [out, up]; both of them, and where the ends are. */
function limbs(m, side, angles, shape) {
  const add = holder(m, side, angles), h = handAt(m.d, side, angles), out = unit([side * 0.75, 0, 0.66]), across = [-out[2], 0, out[0]]
  const spot = (k, s, off = 0, aside = 0) => { const [o, up] = shape(k); return [h[0] + out[0] * (o + off) + across[0] * aside, h[1] + s * up, h[2] + out[2] * (o + off) + across[2] * aside] }
  return { add, h, out, across, spot }
}

/** The arrow in the other hand, or on the string: from its tail along u. */
function shaft(add, tail, u, long, { wood, head, ramp, wide = 0.03, r = 0.01 }) {
  const at = (k) => tail.map((c, i) => c + u[i] * k)
  add(rod(tail, at(long), r, 6), wood)
  add(aim(prism([[-wide, 0], [0, 0.03], [wide, 0], [0, wide * 3.4]], 0.014), u, at(long - 0.01)), head)
  add(move(ball(wide * 0.8, wide * 0.8, wide * 0.8, { seg: 8, rows: 5 }), ...at(long + wide * 0.6)), alive(ramp))
  for (const turned of [0, PI / 2]) add(aim(turn(prism([[-0.034, 0], [0, 0.025], [0.034, 0], [0.03, 0.08], [0, 0.11], [-0.03, 0.08]], 0.005), 'y', turned), u, at(0)), { ramp, mat: MAT.glow, line: 0.4 })
}
const inHand = (make) => (m, side, angles) => { const h = handAt(m.d, side, angles), u = unit([side * 0.05, -1, 0.12]); shaft(holder(m, side, angles), h.map((c, i) => c - u[i] * 0.16), u, 0.56, make) }

/** Two horns of a beast nobody has seen, and a string of fire. */
function horns(m, side, angles) {
  const { add, h, out, spot } = limbs(m, side, angles, k => [0.03 + 0.2 * sin(k * 2.2) - 0.3 * k * k, 0.05 + 0.6 * k - 0.02 * k * k])
  for (const s of [-1, 1]) {
    add(tube([0, 0.15, 0.32, 0.5, 0.68, 0.84].map(k => spot(k, s)), [0.042, 0.06, 0.057, 0.047, 0.035, 0.026], { seg: 8 }), BONE)
    add(tube([0.68, 0.8, 0.9, 1.03].map(k => spot(k, s)), [0.038, 0.031, 0.021, 0.002], { seg: 7 }), alive('fire', 0.6)) // the points burn
    for (const k of [0.12, 0.22, 0.32, 0.42, 0.52, 0.62]) { // its rings, as a horn grows
      const a = spot(k, s), b = spot(k + 0.012, s), r = 0.063 - 0.035 * k
      add(tube([a, b], r, { seg: 8, caps: false }), { ramp: 'brown', mat: MAT.bone, line: 0 })
    }
    add(tube([spot(0.3, s, 0.04), spot(0.36, s, 0.1), spot(0.46, s, 0.13)], [0.024, 0.016, 0.002], { seg: 5 }), BONE) // a barb outwards
  }
  add(tube([-1, -0.5, 0, 0.5, 1].map(k => { const [x, y, z] = spot(0.97, Math.sign(k) || 1); return [x - out[0] * 0.012 * (1 - k * k), k ? h[1] + (y - h[1]) * abs(k) : h[1], z - out[2] * 0.012 * (1 - k * k)] }), 0.011, { seg: 5 }), alive('fire'))
  add(rod([h[0], h[1] - 0.075, h[2]], [h[0], h[1] + 0.075, h[2]], 0.033, 9), LEATHER)
  for (const s of [-1, 1]) add(move(turn(ring(0.037, 0.011, 10), 'x', PI / 2), h[0], h[1] + s * 0.078, h[2]), { ...IRON, line: 0.5 })
}

/** Blades of ice that never melts, one after another, in the shape of a bow. */
function aurora(m, side, angles) {
  const { add, h, out, across, spot } = limbs(m, side, angles, k => [0.05 + 0.17 * sin(k * 2.4) - 0.26 * k * k, 0.05 + 0.63 * k])
  const slab = (a, b, wide, thick, o) => { // a long crystal from a to b: wide outwards, thin across
    const mid = a.map((c, i) => c + (b[i] - c) * 0.42), corner = (p, q, t) => p.map((c, i) => c + out[i] * q + across[i] * t)
    const ringAt = (p, k) => [corner(p, wide * k, 0), corner(p, 0, thick * k), corner(p, -wide * k * 0.6, 0), corner(p, 0, -thick * k)]
    const p = [a, ...ringAt(mid, 1), b], g = { p: p.flat(), t: [], uv: p.flatMap((_, i) => [i % 2, i / 5]), seams: [] }
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; g.t.push(0, 1 + j, 1 + i, 5, 1 + i, 1 + j) }
    const n = (i) => g.p.slice(i * 3, i * 3 + 3), e = (q, r) => q.map((c, i) => c - r[i]), [t0, t1, t2] = g.t.slice(0, 3).map(n), u = e(t1, t0), v = e(t2, t0)
    const facing = (u[1] * v[2] - u[2] * v[1]) * (t1[0] - mid[0]) + (u[2] * v[0] - u[0] * v[2]) * (t1[1] - mid[1]) + (u[0] * v[1] - u[1] * v[0]) * (t1[2] - mid[2])
    if (facing < 0) for (let i = 0; i < g.t.length; i += 3) [g.t[i + 1], g.t[i + 2]] = [g.t[i + 2], g.t[i + 1]]
    add(g, o)
  }
  for (const s of [-1, 1]) {
    for (const [a, b, wide] of [[0, 0.34, 0.052], [0.22, 0.62, 0.056], [0.48, 0.84, 0.046], [0.7, 1.06, 0.034]]) slab(spot(a, s), spot(b, s, 0.012), wide, 0.024, alive('frost', 0.7))
    for (const [k, long] of [[0.24, 0.12], [0.5, 0.14], [0.74, 0.1]]) slab(spot(k, s, 0.01), spot(k + 0.12, s, long), 0.02, 0.014, { ramp: 'ice', mat: MAT.glow, line: 0.6 }) // the edge it cuts with
  }
  add(rod(spot(0.99, -1), spot(0.99, 1), 0.006, 4), alive('frost'))
  add(rod([h[0], h[1] - 0.07, h[2]], [h[0], h[1] + 0.07, h[2]], 0.029, 8), { ramp: 'silver', mat: MAT.metal })
  add(move(ball(0.034, 0.034, 0.034, { seg: 10, rows: 6 }), h[0] + out[0] * 0.05, h[1], h[2] + out[2] * 0.05), alive('frost', 0.6))
}

/** A siege engine that somebody decided to carry: arms of banded wood, gears, and a lance for a bolt. */
function walls(m, side, angles) {
  const add = holder(m, side, angles), h = handAt(m.d, side, angles)
  // Made flat, pointing to z; the hand is under its middle
  const at = (g, o) => add(move(stretch(g, 1.28, 1.28, 1), h[0], h[1] + 0.06, h[2]), o)
  const beam = (x, y, z, w, tall, long, o) => at(move(box(w, tall, long), x, y, z), o)
  beam(0, 0, 0.12, 0.075, 0.07, 0.74, WOOD)
  beam(0, -0.055, -0.2, 0.05, 0.1, 0.13, WOOD) // the butt
  beam(0, -0.05, 0, 0.034, 0.09, 0.05, LEATHER) // where it is held
  for (const z of [-0.08, 0.14, 0.34]) beam(0, 0, z, 0.088, 0.084, 0.034, { ramp: 'brass', mat: MAT.gold })
  // Its arms, thick, banded, bent back by the string
  const arm = (k) => [k * 0.44, 0.03 + 0.05 * k * k, 0.44 - 0.17 * k * k]
  for (const s of [-1, 1]) {
    at(tube([0, 0.25, 0.5, 0.75, 1].map(k => arm(s * k)), [0.05, 0.048, 0.042, 0.034, 0.024], { seg: 6 }), WOOD)
    for (const k of [0.22, 0.5, 0.78]) at(tube([arm(s * k), arm(s * (k + 0.05))], 0.055 - 0.022 * k, { seg: 6, caps: false }), { ramp: 'brass', mat: MAT.gold, line: 0.6 })
    at(move(spike(0.024, 0.07), ...arm(s)), IRON)
    at(rod(arm(s * 0.97), [0, 0.045, 0.02], 0.007, 4), { ramp: 'bone', line: 0.4 })
    // A gear on each side, that winds it
    at(move(turn(prism(wheel(0.09, 9, 0.78), 0.026), 'y', PI / 2), s * 0.062, 0.0, 0.02), IRON)
    at(move(turn(prism(wheel(0.044, 7, 0.76), 0.026), 'y', PI / 2), s * 0.064, 0.012, 0.135), { ramp: 'brass', mat: MAT.gold, line: 0.7 })
    at(move(ball(0.016, 0.022, 0.022, { seg: 7, rows: 4 }), s * 0.08, 0, 0.02), GOLD)
  }
  // The bolt: as long as a lance, its point red hot
  const lance = [0, 0.062, -0.1]
  shaft((g, o) => at(g, o), lance, [0, 0, 1], 0.76, { wood: { ramp: 'leather', mat: MAT.wood }, head: { ramp: 'steel', mat: MAT.metal }, ramp: 'fire', wide: 0.044, r: 0.017 })
}

export const ARSENAL = {
  weapon_guerreiro_lava: { hold: 'sword', make: lava },
  weapon_guerreiro_juizo: { hold: 'sword', make: judgement },
  weapon_guerreiro_amanhecer: { hold: 'sword', make: dawn },
  weapon_mago_abismo: { hold: 'staff', make: abyss },
  weapon_mago_alma: { hold: 'staff', make: soul },
  weapon_mago_tempestade: { hold: 'staff', make: storm },
  weapon_arqueiro_chifre: { hold: 'bow', make: horns },
  weapon_arqueiro_chifre_arrow: { hold: 'arrow', make: inHand({ wood: { ramp: 'soot', mat: MAT.wood }, head: { ramp: 'iron', mat: MAT.metal }, ramp: 'fire' }) },
  weapon_arqueiro_muralhas: { hold: 'bow', make: walls },
  weapon_arqueiro_aurora: { hold: 'bow', make: aurora },
  weapon_arqueiro_aurora_arrow: { hold: 'arrow', make: inHand({ wood: { ramp: 'silver', mat: MAT.metal }, head: { ramp: 'ice', mat: MAT.glow }, ramp: 'frost' }) },
}
