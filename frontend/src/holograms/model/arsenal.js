/*
 * The giant weapons of the shop (holograms/weapons.js), as solids in the hand of the hero who wears one.
 * Made as everything else they hold (gear.js): where it is seen, round the hand posed at `hold`, and then
 * hung from the forearm. Too big on purpose: the biggest is about as tall as who carries it. What is
 * MAT.pulse is alive: its light beats and runs along it (material.js).
 */
import { aim, ball, box, loft, move, prism, stretch, tube, turn } from './loft.js'
import { aurora, horns, shaft, walls } from './bows.js'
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

/* ── Dom Robinaldo (bows.js) ── */

const inHand = (make) => (m, side, angles) => { const h = handAt(m.d, side, angles), u = unit([side * 0.05, -1, 0.12]); shaft(holder(m, side, angles), h.map((c, i) => c - u[i] * 0.16), u, 0.56, make) }
const bowOf = (make) => (m, side, angles) => make(holder(m, side, angles), handAt(m.d, side, angles), side)

export const ARSENAL = {
  weapon_guerreiro_lava: { hold: 'sword', make: lava },
  weapon_guerreiro_juizo: { hold: 'sword', make: judgement },
  weapon_guerreiro_amanhecer: { hold: 'sword', make: dawn },
  weapon_mago_abismo: { hold: 'staff', make: abyss },
  weapon_mago_alma: { hold: 'staff', make: soul },
  weapon_mago_tempestade: { hold: 'staff', make: storm },
  weapon_arqueiro_chifre: { hold: 'bow', make: bowOf(horns) },
  weapon_arqueiro_chifre_arrow: { hold: 'arrow', make: inHand({ wood: { ramp: 'soot', mat: MAT.wood }, head: { ramp: 'iron', mat: MAT.metal }, ramp: 'fire' }) },
  weapon_arqueiro_muralhas: { hold: 'bow', make: bowOf(walls) },
  weapon_arqueiro_aurora: { hold: 'bow', make: bowOf(aurora) },
  weapon_arqueiro_aurora_arrow: { hold: 'arrow', make: inHand({ wood: { ramp: 'silver', mat: MAT.metal }, head: { ramp: 'ice', mat: MAT.glow }, ramp: 'frost' }) },
}
