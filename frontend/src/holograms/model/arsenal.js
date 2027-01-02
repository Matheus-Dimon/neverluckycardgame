/*
 * The giant weapons of the shop (holograms/weapons.js), as solids in the hand of the hero who wears one.
 * Made as everything else they hold (gear.js): where it is seen, round the hand posed at `hold`, and then
 * hung from the forearm. Too big on purpose: the biggest is about as tall as who carries it. What is
 * MAT.pulse is alive: its light beats and runs along it (material.js).
 */
import { aim, ball, box, loft, move, prism, stretch, tube, turn } from './loft.js'
import { antlers, aurora, hoard, horns, shaft, tavern, walls } from './bows.js'
import { belfry, lunar, rosary, seraph, smoking, tidal } from './chapel.js'
import { fist, handAt, holder } from './gear.js'
import { MAT } from './palette.js'
import { BONE, CHAR, GOLD, IRON, LEATHER, SILVER, STEEL, TAU, WOOD, alive, collar, crack, flame, gem, grip, orb, ring, rod, solid, spike, wheel } from './shapes.js'
import { ember, lute, masked, northern, starry, thunder } from './strings.js'
import { WEAPONS } from '../weapons.js'

const { cos, sin, abs, PI } = Math
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map(c => c / l) }

/*
 * A bench to make a weapon on: straight up from the hand at the origin, its face to z; it is then laid along
 * the way it points, `big` times as big. Its face looks between the front and the side of who holds it: my
 * hero is seen from behind and the rival's from the front, and neither shows the edge of a blade.
 */
const ROLL = 0.75
/* The instruments held by the neck, and how far to the side they look: a guitar lies flat against who plays it */
const BY_THE_NECK = { guitar: 0, fiddle: 0.4 }
function bench(m, side, angles, id, big = 1, held = null) {
  const { way } = WEAPONS[id], add = holder(m, side, angles), h = handAt(m.d, side, angles)
  const u = unit([side * way[0], way[1], way[2]])
  if (held) fist(add, h, u, side, held)
  const roll = BY_THE_NECK[WEAPONS[id].kind] ?? ROLL
  return (g, o) => add(aim(turn(big === 1 ? g : stretch(g, big, big, big), 'y', side * roll), u, h), o)
}

const BLACK = { ramp: 'soot', mat: MAT.stone }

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

/** The pan he wears on his head has a mother, and this is she. Breakfast is included. */
function pan(m, side, angles, { held } = {}) {
  const add = bench(m, side, angles, 'weapon_guerreiro_frigideira', SIZE, held), y = 0.8, r = 0.33
  const at = (g, o, z = 0) => add(move(turn(g, 'x', PI / 2), 0, y, z), o)
  at(solid([[-0.05, r * 0.86], [-0.035, r * 0.9], [0.045, r], [0.055, r], [0.055, r * 0.93], [0.02, r * 0.9]], 20), { ramp: 'soot', mat: MAT.metal })
  add(move(ring(r * 0.965, 0.017, 24), 0, y, 0.05), IRON)
  for (const k of [0.3, 0.62]) add(move(ring(r * k, 0.006, 20), 0, y, -0.052), { ...IRON, line: 0 })
  // What is for breakfast: two eggs, and the bacon; they have been there since the siege
  at(solid([[0, 0.3], [0.02, 0.3], [0.024, 0.28], [0.024, 0]], 18), alive('fire', 0), 0.005)
  for (const [x, v, q, turned] of [[-0.1, 0.09, 0.135, 0.3], [0.11, -0.06, 0.12, 1.4]]) {
    add(move(turn(prism(Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * TAU, w = q * (1 + 0.16 * sin(a * 3 + turned)); return [cos(a) * w, sin(a) * w] }), 0.022), 'z', turned), x, y + v, 0.036), { ramp: 'white', mat: MAT.gold, line: 0.6 })
    add(move(ball(q * 0.4, q * 0.4, 0.03, { seg: 9, rows: 5 }), x, y + v, 0.05), alive('sun', 0.5))
  }
  for (const [x, v, a] of [[0.11, 0.17, -0.7], [-0.12, -0.16, -0.5]]) add(move(turn(tube(Array.from({ length: 8 }, (_, i) => [-0.1 + i * 0.029, 0.014 * sin(i * 1.7), 0]), 0.02, { seg: 5, flat: 0.6 }), 'z', a), x, y + v, 0.042), { ramp: 'crimson', mat: MAT.skin, line: 0.5 })
  // A handle as long as a sword's, riveted on, with the hole to hang it from
  add(prism([[-0.03, -0.1], [0.03, -0.1], [0.036, 0.2], [0.055, y - r * 0.9], [-0.055, y - r * 0.9], [-0.036, 0.2]], 0.04), IRON)
  for (const v of [0.34, 0.41]) for (const z of [-1, 1]) add(orb(0.014, 0, v, z * 0.02, 6), { ...STEEL, line: 0.3 })
  add(move(ring(0.04, 0.014, 12), 0, -0.19, 0), IRON)
  grip(add, -0.14, 0.13, 0.037)
  // Dents, each one of somebody
  for (const [x, v, q] of [[0.15, 0.1, 0.05], [-0.13, -0.05, 0.065], [0.02, -0.19, 0.045]]) add(move(ball(q, q * 0.8, 0.012, { seg: 8, rows: 3 }), x, y + v, -0.046), { ramp: 'night', mat: MAT.metal, line: 0.4 })
}

/** Two blades of a glacier on the bone of what was asleep in it. */
function glacier(m, side, angles, { held } = {}) {
  const add = bench(m, side, angles, 'weapon_guerreiro_geada', SIZE, held), y = 0.8, ICE = { ramp: 'ice', mat: MAT.glow, line: 0.7 }
  add(tube([[0, -0.3, 0], [0.008, 0.1, 0], [-0.006, 0.5, 0], [0, 1.06, 0]], [0.026, 0.027, 0.026, 0.03], { seg: 7 }), BONE)
  for (const v of [-0.3, 0.3, 0.56]) add(move(ball(0.046, 0.034, 0.046, { seg: 8, rows: 5 }), 0, v, 0), BONE)
  for (const s of [-1, 1]) {
    const blade = (k) => [[0.02, -0.07], [0.13, -0.13], [0.2, -0.27], [0.3, -0.2], [0.365, -0.05], [0.375, 0.07], [0.33, 0.2], [0.22, 0.3], [0.16, 0.15], [0.02, 0.08]].map(([x, v]) => [s * (0.02 + (x - 0.02) * k), v * k])
    add(move(prism(blade(1), 0.036), 0, y, 0), ICE)
    add(move(prism(blade(0.78), 0.066), 0, y, 0), alive('frost', 0.5))
    add(move(prism([[s * 0.36, -0.1], [s * 0.4, 0.01], [s * 0.36, 0.13], [s * 0.345, 0.01]], 0.02), 0, y, 0), { ramp: 'white', mat: MAT.glow, line: 0 }) // the edge
    for (const [x, v, a, long] of [[0.16, 0.14, 0.35, 0.16], [0.24, 0.24, 0.75, 0.12], [0.16, -0.16, 2.5, 0.15], [0.1, -0.1, 2.9, 0.12]]) add(move(turn(gem(0.026, long, 0.02), 'z', -s * a), s * x, y + v, 0), { ramp: 'white', mat: MAT.glow, line: 0.5 })
    for (const z of [-1, 1]) add(tube([[s * 0.05, y, z * 0.036], [s * 0.15, y + 0.05, z * 0.036], [s * 0.22, y - 0.03, z * 0.036], [s * 0.3, y + 0.02, z * 0.03]], [0.01, 0.009, 0.007, 0.002], { seg: 4 }), SILVER)
  }
  // Bands of silver, and the heart of the glacier between the two
  for (const v of [y - 0.1, y + 0.1]) add(collar(v, 0.042, 0.016), SILVER)
  for (const z of [-1, 1]) add(move(gem(0.055, 0.075, 0.075, 6), 0, y, z * 0.03), alive('glowBlue', 0.6))
  add(move(gem(0.045, 0.2, 0.05, 6), 0, 1.08, 0), alive('frost', 0.7))
  for (const [v, long] of [[0.5, 0.12], [0.42, 0.08]]) for (const s of [-1, 1]) add(move(turn(spike(0.014, long, 5), 'z', PI), s * 0.022, v, 0), ICE) // icicles
  add(tube([[0.02, 0.58, 0.02], [0.07, 0.44, 0.03], [0.05, 0.3, 0.03]], [0.03, 0.036, 0.008], { seg: 6 }), { ramp: 'white', mat: MAT.fur })
  grip(add, -0.17, 0.14, 0.034, { ramp: 'blue', mat: MAT.leather })
}

/** A flail whose head is what is left of a star: it has to be kept on a chain. */
function comet(m, side, angles, { held } = {}) {
  const add = bench(m, side, angles, 'weapon_guerreiro_mangual', SIZE, held), y = 0.9, x = 0.1
  add(rod([0, -0.26, 0], [0, 0.46, 0], 0.03, 8), CHAR)
  for (const v of [-0.24, 0.16, 0.3, 0.45]) add(collar(v, 0.037, 0.014), IRON)
  crack(add, [[0, 0.17], [0.01, 0.25], [-0.008, 0.34], [0, 0.44]], 0.016, 0.026, 'fire')
  add(move(solid([[0, 0.05], [0.05, 0.04], [0.07, 0.016]], 8), 0, 0.46, 0), IRON)
  // The chain, pulled tight by what flies at the end of it
  for (let i = 0; i < 6; i++) { const k = i / 5; add(move(turn(stretch(ring(0.032, 0.012, 8), 0.78, 1.25, 1), 'y', i % 2 ? PI / 2 : 0), x * k * k, 0.53 + k * 0.18, 0), i % 2 ? IRON : { ramp: 'soot', mat: MAT.metal }) }
  // The star: rock, split by the fire it has inside, and bound so that it stays one
  add(move(ball(0.185, 0.185, 0.185, { seg: 12, rows: 9 }), x, y, 0), BLACK)
  for (const turned of [0.4, PI / 2 + 0.3]) add(move(turn(tube(Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * TAU, q = 0.186 + 0.008 * sin(i * 5); return [cos(a) * q, sin(a) * q, 0.02 * sin(i * 2.7)] }), 0.017, { seg: 4, closed: true }), 'y', turned), x, y, 0), alive('fire'))
  add(move(turn(ring(0.19, 0.022, 18), 'x', PI / 2), x, y, 0), IRON)
  const spikes = [[0, 1, 0], [0, -0.2, 1], [0, -0.2, -1], [1, 0.1, 0], [-1, 0.1, 0], [0.7, 0.7, 0.3], [-0.7, 0.7, 0.3], [0.6, 0.3, 0.8], [-0.6, 0.3, 0.8], [0.6, 0.5, -0.7], [-0.6, 0.5, -0.7], [0.7, -0.6, 0.4], [-0.7, -0.6, 0.4]]
  for (const [i, d] of spikes.entries()) { const u = unit(d); add(aim(spike(0.042, 0.13, 5), u, [x + u[0] * 0.165, y + u[1] * 0.165, u[2] * 0.165]), i % 3 ? IRON : alive('fire', 0.5)) }
  for (const [dx, long, r, lean] of [[0, 0.26, 0.06, 0.1], [0.09, 0.19, 0.045, -0.35], [-0.09, 0.2, 0.045, 0.45]]) add(move(turn(flame(long, r), 'z', lean), x + dx, y + 0.13, -0.03), alive('fire', 0.5))
  grip(add, -0.2, 0.12, 0.037, { ramp: 'blood', mat: MAT.leather })
  add(move(gem(0.034, 0.03, 0.06), 0, -0.3, 0), alive('fire', 0.5))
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
  const add = bench(m, side, angles, 'weapon_mago_tempestade'), top = head(add, 0.86, 0.95, 1.26), y = 0.86
  pole(m, add, side, angles, 0.76, 1.1, STEEL)
  for (const at of [0.14, 0.44]) add(move(turn(ring(0.028, 0.012, 10), 'x', PI / 2), 0, at, 0), { ...GOLD, line: 0.5 })
  top(move(solid([[0, 0.022], [0.05, 0.05], [0.07, 0.02]], 8), 0, 0.64, 0), GOLD)
  claws(top, 3, y, 0.118, 0.17, { ramp: 'silver', mat: MAT.metal }, 0.024)
  top(move(ball(0.112, 0.112, 0.112, { seg: 16, rows: 11 }), 0, y, 0), alive('glowBlue', 0.6))
  // A bolt stands in it, and the clouds go round
  for (const s of [-1, 1]) top(move(prism([[0.012, 0.085], [-0.04, -0.005], [-0.008, -0.005], [-0.022, -0.085], [0.04, 0.02], [0.008, 0.02]], 0.02), 0, y, s * 0.112), { ramp: 'silver', mat: MAT.glow, line: 0 })
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, r = 0.158 + 0.012 * sin(i * 2.4), q = 0.034 + 0.012 * abs(sin(i * 1.7)); add(move(ball(q * 1.35, q * 0.8, q, { seg: 7, rows: 4 }), cos(a) * r, y - 0.05 + 0.02 * sin(i * 2.1), sin(a) * r), { ramp: i % 3 ? 'grey' : 'sapphire', mat: MAT.plain, line: 0.6 }) }
}

/** The third tower, or what he found of it. It is still falling, and he is still holding it. */
function tower(m, side, angles) {
  const add = bench(m, side, angles, 'weapon_mago_torre'), y = 0.66, ROCK = { ramp: 'stone', mat: MAT.stone }, DARK = { ramp: 'grey', mat: MAT.stone, line: 0.5 }
  pole(m, add, side, angles, 0.56, 1.2, WOOD, 0.006)
  for (const v of [0.18, 0.44]) add(collar(v, 0.032, 0.012), IRON)
  // The root of it, torn off the hill
  add(move(solid([[-0.13, 0], [-0.08, 0.07], [0, 0.12], [0.03, 0.13]], 8), 0, y, 0), { ramp: 'brown', mat: MAT.stone })
  add(move(solid([[0, 0.115], [0.03, 0.11], [0.3, 0.1], [0.31, 0.128], [0.35, 0.13], [0.35, 0]], 12), 0, y, 0), ROCK)
  for (const [v, k] of [[0.06, 0], [0.12, 1], [0.18, 0], [0.24, 1]]) for (let i = 0; i < 6; i++) { const a = ((i + k * 0.5) / 6) * TAU; add(move(turn(box(0.045, 0.032, 0.014), 'y', a), sin(a) * (0.111 - v * 0.04), y + v, cos(a) * (0.111 - v * 0.04)), DARK) }
  // Its battlements, but where it broke; and its windows, where somebody is still studying
  for (const i of [0, 1, 2, 3, 4, 7]) { const a = (i / 8) * TAU; add(move(turn(box(0.05, 0.055, 0.036), 'y', a), sin(a) * 0.112, y + 0.375, cos(a) * 0.112), ROCK) }
  for (const [a, v] of [[0, 0.2], [1.6, 0.1], [3.2, 0.2], [4.6, 0.12]]) add(move(turn(prism([[-0.02, -0.035], [0.02, -0.035], [0.02, 0.012], [0, 0.038], [-0.02, 0.012]], 0.02), 'y', a), sin(a) * 0.104, y + v, cos(a) * 0.104), alive('glowViolet', 0.5))
  add(move(box(0.05, 0.09, 0.02), 0, y + 0.05, 0.112), { ramp: 'brown', mat: MAT.wood })
  // The explosion, that has not finished
  for (const [x, z, long, r] of [[0, 0, 0.26, 0.07], [0.05, 0.03, 0.17, 0.045], [-0.05, -0.02, 0.19, 0.045]]) add(move(flame(long, r), x, y + 0.34, z), alive('glowViolet', 0.5))
  for (const [x, v, z, a] of [[0.2, 0.42, 0.04, 0.5], [-0.18, 0.47, 0.05, 1.2], [0.14, 0.56, -0.05, 2], [-0.12, 0.33, -0.16, 0.8], [0.22, 0.24, -0.06, 2.6], [-0.22, 0.2, 0, 0.3]]) add(move(turn(turn(box(0.06, 0.036, 0.04), 'z', a), 'y', a * 2), x, y + v, z), a > 1.9 ? DARK : ROCK)
  add(move(turn(solid([[0, 0.085], [0.14, 0]], 8), 'z', -0.7), 0.15, y + 0.66, 0), { ramp: 'violet', mat: MAT.wood }) // the roof, on its way out
  add(rod([0.26, y + 0.77, 0], [0.33, y + 0.83, 0], 0.005, 4), IRON)
  add(move(prism([[0, 0], [0.08, 0.02], [0, 0.05]], 0.008), 0.32, y + 0.82, 0), { ramp: 'crimson', mat: MAT.cloth, line: 0.5 })
  grip(add, -0.08, 0.1, 0.031)
}

/** The beard and the tower burnt: this is what they burnt with. A bowl of coals that horns hold up. */
function pyre(m, side, angles) {
  const add = bench(m, side, angles, 'weapon_mago_braseiro'), y = 0.76
  pole(m, add, side, angles, 0.64, 1.25, CHAR, 0.008)
  crack(add, [[0, -0.4], [0.012, -0.2], [-0.01, 0], [0.012, 0.2], [-0.008, 0.4], [0, 0.6]], 0.014, 0.02, 'fire')
  for (const v of [0.16, 0.38, 0.6]) add(collar(v, 0.034, 0.013), IRON)
  // Its bowl, with teeth, and a face beaten into it
  add(move(solid([[-0.14, 0.03], [-0.1, 0.08], [-0.02, 0.165], [0.05, 0.185], [0.065, 0.19], [0.065, 0.15]], 12), 0, y, 0), IRON)
  add(move(turn(ring(0.19, 0.017, 18), 'x', PI / 2), 0, y + 0.06, 0), { ramp: 'brass', mat: MAT.gold })
  add(move(ball(0.155, 0.05, 0.155, { seg: 12, rows: 6 }), 0, y + 0.055, 0), alive('fire', 0))
  for (let i = 0; i < 7; i++) { const a = i * 2.4, q = 0.03 + 0.016 * i; add(move(turn(box(0.05, 0.04, 0.045), 'y', a), cos(a) * q, y + 0.1, sin(a) * q), i % 2 ? CHAR : { ramp: 'soot', mat: MAT.stone }) }
  for (const z of [-1, 1]) { for (const s of [-1, 1]) add(move(turn(ball(0.028, 0.013, 0.012, { seg: 7, rows: 4 }), 'z', s * 0.4), s * 0.05, y - 0.025, z * 0.155), alive('fire')); add(move(prism([[-0.06, 0.01], [0.06, 0.01], [0.04, -0.016], [0.02, 0], [0, -0.02], [-0.02, 0], [-0.04, -0.016]], 0.014), 0, y - 0.07, z * 0.125), alive('fire')) }
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + PI / 4, c = cos(a), s = sin(a); add(tube([[c * 0.1, y - 0.1, s * 0.1], [c * 0.22, y - 0.03, s * 0.22], [c * 0.255, y + 0.12, s * 0.255], [c * 0.19, y + 0.26, s * 0.19]], [0.03, 0.028, 0.02, 0.002], { seg: 6 }), { ramp: 'brown', mat: MAT.bone }) }
  for (const [x, z, long, r] of [[0, 0, 0.42, 0.085], [0.075, 0.03, 0.28, 0.055], [-0.075, 0.02, 0.31, 0.055], [0.01, -0.075, 0.25, 0.05]]) add(move(flame(long, r, 8), x, y + 0.09, z), alive('fire', 0.5))
  add(move(flame(0.2, 0.04), 0, y + 0.12, 0.03), { ramp: 'sun', mat: MAT.glow, line: 0 })
  grip(add, -0.08, 0.1, 0.032, { ramp: 'soot', mat: MAT.leather })
  for (const [a, long] of [[0.9, 0.2], [3.6, 0.16]]) for (let i = 0; i < 4; i++) add(move(turn(stretch(ring(0.018, 0.006, 7), 1, 1.5, 1), 'y', a + i * 1.5), cos(a) * 0.17, y - 0.06 - (i * long) / 4, sin(a) * 0.17), { ...IRON, line: 0.3 })
}

/** The whole of the sky, at a scale he can lose at home. */
function orrery(m, side, angles) {
  const add = bench(m, side, angles, 'weapon_mago_planetario'), y = 0.92, BRASS = { ramp: 'brass', mat: MAT.gold }
  pole(m, add, side, angles, 0.64, 1.15, { ramp: 'sapphire', mat: MAT.metal })
  for (const v of [0.16, 0.36, 0.56]) { add(collar(v, 0.032, 0.012), GOLD); add(move(gem(0.012, 0.02), 0, v, 0.032), alive('frost', 0)) }
  add(move(solid([[-0.05, 0.02], [0, 0.065], [0.02, 0.07], [0.03, 0.03]], 10), 0, 0.66, 0), GOLD)
  for (const s of [-1, 1]) add(tube([[0, 0.66, 0], [s * 0.17, 0.72, 0], [s * 0.28, 0.86, 0], [s * 0.275, 0.98, 0]], [0.022, 0.02, 0.016, 0.012], { seg: 6 }), GOLD) // the fork it turns in
  // The sun in the middle, and its rings, each with who lives on it
  add(move(ball(0.082, 0.082, 0.082, { seg: 13, rows: 9 }), 0, y, 0), alive('sun', 0.5))
  for (let i = 0; i < 8; i++) add(move(turn(prism([[-0.012, 0.085], [0.012, 0.085], [0, i % 2 ? 0.115 : 0.135]], 0.012), 'z', (i / 8) * TAU), 0, y, 0), alive('sun', 0.3))
  const orbit = (q, t, lean, turned, who, look = BRASS) => {
    const place = (g) => move(turn(turn(g, 'x', lean), 'z', turned), 0, y, 0)
    add(place(ring(q, t, 30, 0.7)), look)
    for (const [a, r, ramp, belt] of who) {
      add(place(move(ball(r, r, r, { seg: 9, rows: 6 }), cos(a) * q, sin(a) * q, 0)), ramp === 'moon' ? SILVER : alive(ramp, 0.6))
      if (belt) add(place(move(turn(ring(r * 1.7, r * 0.2, 14), 'x', 1.1), cos(a) * q, sin(a) * q, 0)), { ...GOLD, line: 0.4 })
    }
  }
  orbit(0.165, 0.009, 1.15, 0.3, [[0.6, 0.026, 'frost'], [3.5, 0.02, 'glowRed']])
  orbit(0.23, 0.011, 1.35, -0.5, [[2.2, 0.04, 'nebula', true]], GOLD)
  orbit(0.29, 0.013, 0.25, 0, [[0.95, 0.03, 'glowGreen'], [2.9, 0.036, 'sapphire'], [5.2, 0.022, 'moon']], GOLD)
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; add(move(turn(box(0.008, i % 3 ? 0.02 : 0.036, 0.02), 'z', a - PI / 2), cos(a) * 0.29, y + sin(a) * 0.29 * cos(0.25), sin(a) * 0.29 * sin(0.25)), { ...SILVER, line: 0 }) }
  add(move(gem(0.03, 0.1, 0.03), 0, y + 0.31, 0.07), alive('frost', 0.6))
  grip(add, -0.08, 0.1, 0.031, { ramp: 'blue', mat: MAT.leather })
}

/* ── Sister Serafina (chapel.js) and Lira Semitom (strings.js) ── */

/** What is made round an upright hand: make(add, low), low being where the floor is under it. */
const upright = (id, make) => (m, side, angles) => make(bench(m, side, angles, id), 0.01 - handAt(m.d, side, angles)[1])
const POLES = {
  weapon_sacerdotisa_sino: belfry, weapon_sacerdotisa_rosas: rosary, weapon_sacerdotisa_turibulo: smoking, weapon_sacerdotisa_lua: lunar, weapon_sacerdotisa_mares: tidal, weapon_sacerdotisa_serafim: seraph,
  weapon_encantadora_alaude: lute, weapon_encantadora_violino: masked, weapon_encantadora_lira: ember, weapon_encantadora_bandolim: starry, weapon_encantadora_harpa: northern, weapon_encantadora_violoncelo: thunder,
}

/* ── Dom Robinaldo (bows.js) ── */

const inHand = (make) => (m, side, angles) => { const h = handAt(m.d, side, angles), u = unit([side * 0.05, -1, 0.12]); shaft(holder(m, side, angles), h.map((c, i) => c - u[i] * 0.16), u, 0.56, make) }
const bowOf = (make) => (m, side, angles) => make(holder(m, side, angles), handAt(m.d, side, angles), side)

export const ARSENAL = {
  weapon_guerreiro_lava: { hold: 'sword', make: lava },
  weapon_guerreiro_juizo: { hold: 'sword', make: judgement },
  weapon_guerreiro_amanhecer: { hold: 'sword', make: dawn },
  weapon_guerreiro_frigideira: { hold: 'sword', make: pan },
  weapon_guerreiro_geada: { hold: 'sword', make: glacier },
  weapon_guerreiro_mangual: { hold: 'sword', make: comet },
  weapon_mago_abismo: { hold: 'staff', make: abyss },
  weapon_mago_alma: { hold: 'staff', make: soul },
  weapon_mago_tempestade: { hold: 'staff', make: storm },
  weapon_mago_torre: { hold: 'staff', make: tower },
  weapon_mago_braseiro: { hold: 'staff', make: pyre },
  weapon_mago_planetario: { hold: 'staff', make: orrery },
  weapon_arqueiro_chifre: { hold: 'bow', make: bowOf(horns) },
  weapon_arqueiro_chifre_arrow: { hold: 'arrow', make: inHand({ wood: { ramp: 'soot', mat: MAT.wood }, head: { ramp: 'iron', mat: MAT.metal }, ramp: 'fire' }) },
  weapon_arqueiro_muralhas: { hold: 'bow', make: bowOf(walls) },
  weapon_arqueiro_aurora: { hold: 'bow', make: bowOf(aurora) },
  weapon_arqueiro_aurora_arrow: { hold: 'arrow', make: inHand({ wood: { ramp: 'silver', mat: MAT.metal }, head: { ramp: 'ice', mat: MAT.glow }, ramp: 'frost' }) },
  weapon_arqueiro_taverna: { hold: 'bow', make: bowOf(tavern) },
  weapon_arqueiro_taverna_arrow: { hold: 'arrow', make: inHand({ wood: WOOD, head: STEEL, ramp: 'sun' }) },
  weapon_arqueiro_galhada: { hold: 'bow', make: bowOf(antlers) },
  weapon_arqueiro_galhada_arrow: { hold: 'arrow', make: inHand({ wood: BONE, head: { ramp: 'emerald', mat: MAT.glow }, ramp: 'glowGreen' }) },
  weapon_arqueiro_dragoes: { hold: 'bow', make: bowOf(hoard) },
  weapon_arqueiro_dragoes_arrow: { hold: 'arrow', make: inHand({ wood: GOLD, head: GOLD, ramp: 'glowRed' }) },
  ...Object.fromEntries(Object.entries(POLES).map(([id, make]) => [id, { hold: WEAPONS[id].kind in BY_THE_NECK ? 'neck' : 'staff', make: upright(id, make) }])),
}
