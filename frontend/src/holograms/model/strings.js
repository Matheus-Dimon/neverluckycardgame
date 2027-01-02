/*
 * The instruments of Lira Semitom, all of them with strings: her own ones (gear.js) and the giant ones of the shop
 * (arsenal.js). Each is made upright round the hand at the origin, its face to z and its body out towards x.
 * low: where the floor is, under the hand.
 */
import { ball, box, move, prism, stretch, tube, turn } from './loft.js'
import { MAT } from './palette.js'
import { CHAR, GOLD, IRON, SILVER, TAU, WOOD, alive, collar, crack, feather, flame, gem, grip, orb, plate, ring, rod, spike, star } from './shapes.js'

const { sin, cos, PI, abs } = Math
const mix = (a, b, k) => a + (b - a) * k
/** The point `k` of the way along a broken line. */
const along = (points, k) => { const at = k * (points.length - 1), i = Math.min(points.length - 2, Math.floor(at)); return points[i].map((v, j) => mix(v, points[i + 1][j], at - i)) }
const ICE = { ramp: 'ice', mat: MAT.glow, line: 0.6 }, EBONY = { ramp: 'night', mat: MAT.wood }

/* ── The harps ── */

/**
 * The column is what the hand holds; the box of the strings comes back up from its foot, and the neck closes it.
 * high, foot: where the column ends, over and under the hand; wide: how far the box goes.
 */
function harp(add, { high, foot, wide, thick = 1, strings, frame, string, many = frame }) {
  const neck = [[0, high, 0], [wide * 0.24, high + 0.08, 0], [wide * 0.52, high - 0.02, 0], [wide * 0.8, high - 0.1, 0], [wide, high - 0.06, 0]], chest = [[0.02, foot, 0], [wide * 0.46, mix(foot, high, 0.3), 0], [wide * 0.84, mix(foot, high, 0.62), 0], [wide, high - 0.08, 0]]
  add(tube([[0, foot, 0], [0, mix(foot, high, 0.5), 0], [0, high, 0]], [0.026 * thick, 0.021 * thick, 0.027 * thick], { seg: 8 }), frame)
  add(tube(neck, [0.032, 0.034, 0.03, 0.026, 0.02].map(r => r * thick), { seg: 7 }), frame)
  add(tube(chest, [0.05, 0.052, 0.042, 0.022].map(r => r * thick), { seg: 7 }), many)
  for (let i = 0; i < strings; i++) {
    const k = (i + 0.7) / strings, a = along(neck, 0.1 + k * 0.82), b = along(chest, 0.1 + k * 0.84)
    add(rod(a, b, 0.0042, 3), string(i))
  }
  return { neck, chest }
}

/** Her own: gilded wood, with a mask at the top of its column and a foot of lion. */
function gilded(add, low) {
  const o = { high: 0.52, foot: low + 0.07, wide: 0.36 }
  const { neck } = harp(add, { ...o, strings: 9, frame: GOLD, many: { ramp: 'gold', mat: MAT.wood }, string: (i) => ({ ramp: i % 3 ? 'bone' : 'plum', mat: MAT.glow, line: 0 }) })
  add(orb(0.042, 0, o.high + 0.03), GOLD)
  add(move(gem(0.02, 0.05), 0, o.high + 0.085, 0), alive('glowRed', 0.5))
  for (const [x, y] of neck.slice(1, 4)) add(orb(0.012, x, y + 0.03, 0.02, 6), { ...GOLD, line: 0.4 })
  for (const y of [-0.16, 0.14, 0.3]) add(collar(y, 0.027, 0.009), { ramp: 'plum', mat: MAT.metal, line: 0.4 })
  for (const [x, z] of [[-0.05, 0.04], [0.07, 0.05], [-0.04, -0.05], [0.08, -0.05]]) add(tube([[0.02, o.foot + 0.03, 0], [x, o.foot - 0.01, z], [x * 1.3, low + 0.005, z * 1.3]], [0.024, 0.018, 0.015], { seg: 5 }), GOLD)
  // A ribbon round the column, loose at its ends
  add(tube(Array.from({ length: 12 }, (_, i) => [0.03 * cos(i * 1.1), 0.1 + i * 0.03, 0.03 * sin(i * 1.1)]), 0.009, { seg: 4, flat: 0.5 }), { ramp: 'crimson', mat: MAT.cloth, line: 0.5 })
}

/** The light of the north, shut in ice. big: 1 for her own, more for the one of the shop. */
function icy(add, low, grand = false) {
  const high = grand ? 0.66 : 0.5, foot = low + 0.05, wide = grand ? 0.56 : 0.36, glow = ['glowGreen', 'frost', 'glowViolet', 'frost']
  const { neck, chest } = harp(add, { high, foot, wide, thick: grand ? 1.25 : 1, strings: grand ? 12 : 8, frame: grand ? alive('frost', 0.7) : ICE, many: ICE, string: (i) => ({ ...alive(glow[i % 4]), line: 0 }) })
  const shard = (x, y, long, wide2, a) => add(plate([[0, 0], [wide2, long * 0.34], [wide2 * 0.5, long * 0.76], [0, long], [-wide2 * 0.5, long * 0.7], [-wide2, long * 0.3]], 0.02, a, x, y), long > 0.13 ? ICE : { ramp: 'white', mat: MAT.glow, line: 0.5 })
  for (const [i, [x, y]] of neck.entries()) shard(x, y, (grand ? 0.22 : 0.12) - abs(i - 1) * 0.022, grand ? 0.034 : 0.022, 0.3 - i * 0.2)
  for (let i = 1; i < (grand ? 7 : 4); i++) { const [x, y] = along(chest, i / (grand ? 7 : 4)); shard(x, y, grand ? 0.14 - i * 0.008 : 0.08, grand ? 0.026 : 0.018, -1.25) }
  for (const a of [-0.5, 0.1, 0.9]) shard(0.02, foot + 0.02, grand ? 0.13 : 0.08, 0.024, PI + a)
  if (!grand) return
  // The figurehead: a wing of the lights themselves, and the star the sailors look for
  for (let i = 0; i < 5; i++) add(plate(feather(0.32 - i * 0.035, 0.03), 0.012, 0.35 + i * 0.3, -0.02, high - 0.03 - i * 0.05), alive(i % 2 ? 'glowGreen' : 'glowViolet', 0.5))
  add(plate(star(0.085, 4, 0.24), 0.026, 0, 0, high + 0.27), { ramp: 'white', mat: MAT.glow, line: 0.6 })
  add(plate(star(0.055, 4, 0.3), 0.03, PI / 4, 0, high + 0.27), alive('glowGreen', 0))
  add(tube(Array.from({ length: 15 }, (_, i) => { const k = i / 14, a = k * 10; return [0.04 * cos(a), mix(foot + 0.05, high - 0.05, k), 0.04 * sin(a)] }), 0.007, { seg: 4 }), SILVER)
  grip(add, -0.07, 0.07, 0.033, { ramp: 'sapphire', mat: MAT.leather })
  for (const [x, y, r] of [[wide + 0.07, 0.28, 0.018], [wide + 0.04, 0.02, 0.014], [wide * 0.5, high + 0.24, 0.016]]) add(move(gem(r, r * 2.4), x, y, 0), alive('frost', 0.5))
}

/* ── Those with a neck ── */

/** The body of a violin, its waist at the origin and its neck up: `k` times as big. */
const FIDDLE = [[0, 0.235], [0.055, 0.225], [0.105, 0.18], [0.112, 0.13], [0.088, 0.085], [0.062, 0.05], [0.058, 0.005], [0.08, -0.03], [0.12, -0.06], [0.142, -0.12], [0.132, -0.185], [0.085, -0.24], [0, -0.258]]
const fiddle = (k) => [...FIDDLE, ...FIDDLE.slice(1, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [x * k, y * k])

/** Body, fingerboard, scroll and strings, the waist at the origin and the neck, `neck` long, up. */
function violin(at, k, neck, { wood, belly = wood, inlay = GOLD, string = { ramp: 'bone', line: 0 }, deep = 0.07 } = {}) {
  at(prism(fiddle(k), deep * k), wood)
  at(prism(fiddle(k * 0.88), deep * k * 1.28), { ...belly, line: 0.4 })
  for (const s of [-1, 1]) for (const z of [-1, 1]) at(tube([[s * 0.058 * k, 0.045 * k, z * deep * k * 0.66], [s * 0.044 * k, 0, z * deep * k * 0.66], [s * 0.066 * k, -0.05 * k, z * deep * k * 0.66]], 0.0075 * k, { seg: 4 }), { ramp: 'night', line: 0, shade: 0.4 })
  for (const z of [-1, 1]) {
    at(move(box(0.03 * k, neck + 0.1 * k, 0.014 * k), 0, 0.1 * k + neck / 2, z * deep * k * 0.62), { ...EBONY, line: 0.5 })
    at(move(box(0.09 * k, 0.014 * k, 0.03 * k), 0, -0.06 * k, z * deep * k * 0.72), { ramp: 'bone', mat: MAT.bone, line: 0.5 })
    at(plate([[-0.03 * k, 0], [0.03 * k, 0], [0.016 * k, 0.11 * k], [-0.016 * k, 0.11 * k]], 0.016 * k, PI, 0, -0.1 * k, z * deep * k * 0.7), EBONY)
    for (const x of [-0.011, -0.004, 0.004, 0.011]) at(rod([x * k, -0.12 * k, z * deep * k * 0.95], [x * k * 0.8, 0.2 * k + neck, z * deep * k * 0.8], 0.0028 * k, 3), string)
  }
  at(rod([0, 0.18 * k, 0], [0, 0.22 * k + neck, 0], 0.02 * k, 7), wood)
  // The scroll, and its pegs
  const y = 0.24 * k + neck
  at(move(box(0.04 * k, 0.1 * k, 0.05 * k), 0, y + 0.02 * k, 0), wood)
  for (const [i, s] of [-1, 1, -1, 1].entries()) at(tube([[0, y - 0.012 * k + i * 0.02 * k, 0], [s * 0.05 * k, y - 0.012 * k + i * 0.02 * k, 0], [s * 0.064 * k, y - 0.012 * k + i * 0.02 * k, 0]], [0.006 * k, 0.006 * k, 0.013 * k], { seg: 5 }), EBONY)
  at(tube(Array.from({ length: 12 }, (_, i) => { const a = -PI / 2 - i * 0.72, r = (0.052 - i * 0.0036) * k; return [cos(a) * r, y + 0.115 * k + sin(a) * r, 0] }), Array.from({ length: 12 }, (_, i) => (0.02 - i * 0.001) * k), { seg: 6 }), inlay)
}

/** Her own at the ball: red varnish, black neck, and the stick goes in the same hand. */
function fiddler(add, low) {
  violin((g, o) => add(move(g, 0.03, -0.3, 0), o), 1.2, 0.22, { wood: { ramp: 'crimson', mat: MAT.wood }, belly: { ramp: 'red', mat: MAT.wood } })
  const a = [0.16, low + 0.08, 0.1], b = [-0.03, 0.42, 0.06]
  add(tube([a, along([a, b], 0.5).map((v, i) => v + [0.02, 0, 0.01][i]), b], 0.008, { seg: 5 }), WOOD)
  add(rod(a.map((v, i) => v + [0.03, 0.01, 0][i]), b.map((v, i) => v + [0.02, -0.01, 0][i]), 0.005, 4), { ramp: 'white', line: 0 })
}

/** What was left of the theatre's: a lyre of iron with the fire still in it. */
function lyre(add, k, string, { frame = IRON, horn = frame } = {}) {
  for (const s of [-1, 1]) add(tube([[s * 0.03, -0.14, 0], [s * 0.13, -0.08, 0], [s * 0.155, 0.04, 0], [s * 0.115, 0.17, 0], [s * 0.13, 0.27, 0], [s * 0.21, 0.33, 0]].map(p => p.map(v => v * k)), [0.032, 0.034, 0.028, 0.024, 0.02, 0.002].map(r => r * k), { seg: 7 }), horn)
  add(move(stretch(ball(0.1 * k, 0.075 * k, 0.045 * k, { seg: 10, rows: 6 }), 1, 1, 1), 0, -0.14 * k, 0), frame)
  add(rod([-0.16 * k, 0.2 * k, 0], [0.16 * k, 0.2 * k, 0], 0.016 * k, 7), frame)
  for (const s of [-1, 1]) add(orb(0.026 * k, s * 0.165 * k, 0.2 * k, 0, 7), frame)
  for (const x of [-0.064, -0.032, 0, 0.032, 0.064]) add(rod([x * k * 1.15, 0.2 * k, 0], [x * k * 0.7, -0.12 * k, 0.03 * k], 0.006 * k, 4), string)
}

const pole = (add, low, top, r, o) => add(tube([[0, low + 0.01, 0], [0.004, mix(low, top, 0.35), 0], [-0.003, mix(low, top, 0.7), 0], [0, top, 0]], [r * 0.85, r, r, r * 1.15], { seg: 7 }), o)

function burnt(add, low) {
  pole(add, low, 0.42, 0.018, CHAR)
  for (const y of [-0.2, 0.2, 0.36]) add(collar(y, 0.022, 0.009), IRON)
  lyre((g, o) => add(move(g, 0, 0.6, 0), o), 0.95, alive('fire'))
  for (const s of [-1, 1]) crack((g, o) => add(move(g, 0, 0.6, 0), o), [[s * 0.1, -0.1], [s * 0.145, -0.02], [s * 0.135, 0.09]], 0.012, 0.022, 'fire')
}

/** What she plays with no weapon of the shop (weapons.js, ARMS). */
export const HARPS = { gilded, violin: fiddler, ice: icy, lyre: burnt }

/* ── The giant ones of the shop ── */

/*
 * The lute and the mandolin are played as a guitar is: the hand at the origin has the neck, the body is at her belly
 * and the head goes up and away (weapons.js, GUITAR).
 */

/** A lute nobody can carry and everybody can hear: ribs of two woods, a rose of light and a head bent back. */
export function lute(add) {
  const y = -0.48, top = 0.24, body = (k, o) => [[0, 0.34], [0.05, 0.27], [0.13, 0.16], [0.205, 0.02], [0.215, -0.1], [0.165, -0.21], [0.08, -0.27], [0, -0.285]].map(([x, v]) => [x * k, v * k + o])
  const pear = (k, o = 0) => { const half = body(k, o); return [...half, ...half.slice(1, -1).reverse().map(([x, v]) => [-x, v])] }
  // The back, of ribs, and the table in front of it
  for (const [i, x] of [-0.15, -0.09, -0.03, 0.03, 0.09, 0.15].entries()) add(tube([[x * 0.1, y + 0.3, -0.03], [x * 0.95, y + 0.1, -0.075], [x * 1.25, y - 0.08, -0.085 + abs(x) * 0.25], [x * 0.7, y - 0.25, -0.03]], [0.02, 0.046, 0.056, 0.03], { seg: 6 }), i % 2 ? WOOD : { ramp: 'plum', mat: MAT.wood })
  add(prism(pear(1, y), 0.05), WOOD)
  add(prism(pear(0.92, y), 0.072), { ramp: 'blond', mat: MAT.wood, line: 0.5 })
  for (const z of [-1, 1]) {
    add(move(ring(0.072, 0.012, 16), 0, y + 0.02, z * 0.036), GOLD)
    add(move(prism(star(0.066, 6, 0.56), 0.006), 0, y + 0.02, z * 0.038), alive('nebula', 0))
    add(move(box(0.15, 0.022, 0.024), 0, y - 0.15, z * 0.042), { ramp: 'night', mat: MAT.wood })
    for (let i = 0; i < 6; i++) { const x = -0.03 + i * 0.012; add(rod([x * 1.3, y - 0.15, z * 0.056], [x * 0.8, top, z * 0.034], 0.0032, 3), { ramp: i % 2 ? 'bone' : 'nebula', mat: MAT.glow, line: 0 }) }
  }
  add(move(box(0.064, top - y - 0.25, 0.044), 0, (top + y + 0.25) / 2, 0), { ramp: 'night', mat: MAT.wood })
  for (let v = y + 0.34; v < top - 0.02; v += 0.055) add(move(box(0.072, 0.008, 0.052), 0, v, 0), { ...GOLD, line: 0 })
  // The head, bent back, with its pegs, and ribbons of everybody who asked for one more
  const head = (g, o) => add(move(g, 0, top - 0.5, 0), o)
  head(move(turn(box(0.085, 0.24, 0.036), 'x', -0.85), 0, 0.58, -0.085), WOOD)
  head(move(ball(0.034, 0.034, 0.034, { seg: 8, rows: 5 }), 0, 0.665, -0.18), GOLD)
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) head(tube([[s * 0.03, 0.53 + i * 0.045, -0.03 - i * 0.05], [s * 0.09, 0.53 + i * 0.045, -0.03 - i * 0.05], [s * 0.115, 0.53 + i * 0.045, -0.03 - i * 0.05]], [0.008, 0.008, 0.019], { seg: 5 }), GOLD)
  for (const [i, ramp] of ['crimson', 'plum', 'gold'].entries()) head(tube([[0.04, 0.5, 0], [0.11 + i * 0.03, 0.44 - i * 0.03, 0.02], [0.12 + i * 0.045, 0.3 - i * 0.04, 0.03 - i * 0.03], [0.17 + i * 0.03, 0.17 - i * 0.03, 0.01]], [0.01, 0.018, 0.016, 0.008], { seg: 4, flat: 0.35 }), { ramp, mat: MAT.cloth, line: 0.5 })
}

/** The violin of the ball, as tall as a cello: a fan of eyes opens behind it and a mask looks over it. */
export function masked(add, low) {
  const y = low + 0.33, TEAL = { ramp: 'teal', mat: MAT.cloth, line: 0.6 }
  for (let i = 0; i < 9; i++) {
    const a = (i - 4) * 0.33, long = 0.44 - abs(i - 4) * 0.022
    add(plate(feather(long, 0.05), 0.01, a, 0, y - 0.1, -0.06), i % 2 ? TEAL : { ...TEAL, ramp: 'emerald' })
    const x = -sin(a) * long * 0.82, v = y - 0.1 + cos(a) * long * 0.82
    add(move(ball(0.036, 0.036, 0.012, { seg: 8, rows: 4 }), x, v, -0.05), { ...GOLD, line: 0.5 })
    add(move(ball(0.02, 0.02, 0.022, { seg: 7, rows: 4 }), x, v, -0.05), alive('glowBlue'))
  }
  violin((g, o) => add(move(g, 0, y, 0), o), 1.1, 0.3, { wood: { ramp: 'crimson', mat: MAT.wood }, belly: { ramp: 'red', mat: MAT.wood }, string: { ramp: 'glowBlue', mat: MAT.glow, line: 0 } })
  for (const s of [-0.09, 0.09]) add(collar(s, 0.034, 0.011), GOLD)
  // Half a smile and two holes, over the strings
  const mask = [[0, 0.02], [0.05, 0.05], [0.12, 0.04], [0.135, -0.01], [0.1, -0.06], [0.045, -0.055], [0, -0.035]]
  for (const z of [-1, 1]) {
    add(move(prism([...mask, ...mask.slice(1, -1).reverse().map(([x, v]) => [-x, v])], 0.02), 0, y + 0.16, z * 0.062), GOLD)
    for (const s of [-1, 1]) add(move(turn(stretch(ball(0.03, 0.014, 0.012, { seg: 8, rows: 4 }), 1, 1, 1), 'z', s * 0.25), s * 0.062, y + 0.158, z * 0.074), alive('glowBlue'))
  }
}

/** A lyre of horns that came out of the theatre after the theatre: whoever plays it plays the fire. */
export function ember(add, low) {
  const y = 0.68, at = (g, o) => add(move(g, 0, y, 0), o)
  pole(add, low, 0.5, 0.024, CHAR)
  crack(add, [[0.0, -0.4], [0.012, -0.24], [-0.01, -0.1], [0.008, 0.1], [-0.008, 0.28], [0, 0.44]], 0.013, 0.018, 'fire')
  for (const v of [-0.18, 0.16, 0.42]) add(collar(v, 0.03, 0.012), IRON)
  lyre(at, 1.55, alive('fire'), { horn: { ramp: 'soot', mat: MAT.bone } })
  for (const s of [-1, 1]) {
    crack(at, [[s * 0.1, -0.2], [s * 0.21, -0.09], [s * 0.235, 0.06], [s * 0.19, 0.2], [s * 0.19, 0.34]], 0.018, 0.034, 'fire')
    // The points of the horns burn, and thorns of iron keep the hands away
    at(move(turn(flame(0.2, 0.036), 'z', -s * 0.5), s * 0.3, 0.48, 0), alive('fire', 0.5))
    for (const [x, v, a] of [[0.25, -0.06, 1.9], [0.27, 0.1, 1.5], [0.22, 0.24, 1.2]]) at(move(turn(spike(0.018, 0.09), 'z', -s * a), s * x, v, 0), IRON)
  }
  at(move(ball(0.07, 0.05, 0.09, { seg: 9, rows: 6 }), 0, -0.21, 0), alive('fire', 0.4))
  for (const [x, long, r] of [[0, 0.2, 0.045], [-0.1, 0.13, 0.03], [0.1, 0.15, 0.03]]) at(move(flame(long, r), x, 0.32, 0), alive('fire', 0.5))
}

/** A mandolin cut from a star that fell on the right note. */
export function starry(add) {
  const y = -0.48, top = 0.26, NIGHT = { ramp: 'sapphire', mat: MAT.gold }, at = (g, o) => add(move(g, 0, y, 0), o)
  add(move(box(0.056, top - y, 0.05), 0, (top + y) / 2, 0), { ramp: 'night', mat: MAT.wood })
  for (let v = -0.14; v < top; v += 0.06) add(move(box(0.066, 0.008, 0.058), 0, v, 0), { ...SILVER, line: 0 })
  at(prism(star(0.31, 5, 0.56), 0.07), NIGHT)
  at(prism(star(0.268, 5, 0.56), 0.088), { ramp: 'nebula', mat: MAT.gold, line: 0.5 })
  for (const z of [-1, 1]) {
    at(move(ring(0.095, 0.013, 18), 0, 0, z * 0.046), SILVER)
    at(move(ball(0.082, 0.082, 0.02, { seg: 12, rows: 6 }), 0, 0, z * 0.042), alive('glowViolet'))
    for (const x of [-0.018, -0.006, 0.006, 0.018]) add(rod([x, top, z * 0.034], [x, y - 0.14, z * 0.066], 0.0036, 3), { ramp: 'white', mat: MAT.glow, line: 0 })
    at(move(box(0.1, 0.018, 0.03), 0, -0.14, z * 0.05), SILVER)
  }
  for (let i = 0; i < 5; i++) { const a = PI / 2 + (i / 5) * TAU; at(move(gem(0.026, 0.045, 0.045), cos(a) * 0.315, sin(a) * 0.315, 0), { ramp: 'white', mat: MAT.glow, line: 0.5 }) }
  // What goes round it: a ring, and the two small ones that were born with it
  at(turn(turn(ring(0.38, 0.008, 28), 'x', 0.3), 'z', 0.35), { ...SILVER, line: 0.5 })
  for (const [x, v, r, ramp] of [[0.35, 0.17, 0.034, 'frost'], [-0.34, -0.16, 0.026, 'sun']]) at(move(prism(star(r * 1.6, 5), 0.02), x, v, 0), alive(ramp, 0.5))
  // The head: four pegs of silver, and a star smaller than the other
  add(move(box(0.084, 0.17, 0.04), 0, top + 0.08, 0), NIGHT)
  for (const s of [-1, 1]) for (const v of [0.04, 0.11]) add(tube([[s * 0.03, top + v, 0], [s * 0.08, top + v, 0], [s * 0.104, top + v, 0]], [0.008, 0.008, 0.018], { seg: 5 }), SILVER)
  add(move(prism(star(0.075, 5), 0.05), 0, top + 0.21, 0), alive('glowViolet', 0.5))
}

/** The harp of the north: taller than who plays it. */
export const northern = (add, low) => icy(add, low, true)

/** A cello strung with the storm: black as its cloud, and every string a bolt of it. */
export function thunder(add, low) {
  const k = 1.72, y = low + 0.53, BLACK = { ramp: 'night', mat: MAT.wood }
  violin((g, o) => add(move(g, 0, y, 0), o), k, 0.42, { wood: BLACK, belly: { ramp: 'sapphire', mat: MAT.wood }, inlay: SILVER, string: alive('glowBlue'), deep: 0.066 })
  add(rod([0, low + 0.005, 0], [0, low + 0.1, 0], 0.014), SILVER)
  // The storm got out by the sides
  for (const s of [-1, 1]) {
    for (const [x, v, a, long] of [[0.17, 0.3, 0.95, 0.15], [0.19, 0.22, 1.3, 0.11], [0.22, -0.1, 1.5, 0.15], [0.24, -0.22, 1.85, 0.13]]) add(plate([[-0.03, 0], [0.03, 0], [0.012, long * 0.5], [0.03, long * 0.46], [0, long], [-0.004, long * 0.56], [-0.022, long * 0.6]], 0.03, -s * a, s * x, y + v), { ramp: 'silver', mat: MAT.metal, line: 0.6 })
    crack((g, o) => add(move(g, 0, y, 0), o), [[s * 0.06, 0.34], [s * 0.14, 0.26], [s * 0.1, 0.16], [s * 0.15, 0.06]], 0.016, 0.076, 'glowBlue')
    crack((g, o) => add(move(g, 0, y, 0), o), [[s * 0.06, -0.14], [s * 0.15, -0.2], [s * 0.11, -0.29], [s * 0.17, -0.36]], 0.018, 0.076, 'glowBlue')
  }
  grip(add, -0.06, 0.08, 0.04, { ramp: 'blue', mat: MAT.leather })
  // Over the scroll, the cloud it came from
  const top = y + 0.24 * k + 0.42 + 0.2
  for (const [x, v, z, r] of [[0, 0.1, 0, 0.075], [0.085, 0.085, 0.02, 0.055], [-0.085, 0.08, 0, 0.058], [0.03, 0.14, -0.04, 0.05], [-0.04, 0.13, 0.03, 0.048]]) add(move(ball(r * 1.25, r * 0.8, r, { seg: 7, rows: 5 }), x, top - 0.05 + v, z), { ramp: 'sapphire', mat: MAT.fur, line: 0.5 })
  for (const s of [-1, 1]) add(plate([[0.012, 0.085], [-0.04, -0.005], [-0.008, -0.005], [-0.022, -0.085], [0.04, 0.02], [0.008, 0.02]], 0.02, 0, s * 0.1, top - 0.03, s * 0.04), alive('glowBlue'))
  // And the bow it is played with, thrown across it
  add(tube([[-0.3, y - 0.3, 0.1], [0.02, y + 0.06, 0.13], [0.3, y + 0.42, 0.1]], 0.011, { seg: 5 }), SILVER)
  add(rod([-0.28, y - 0.31, 0.1], [0.32, y + 0.4, 0.1], 0.006, 4), alive('glowBlue'))
}
