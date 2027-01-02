/*
 * The small pieces the weapons are put together from (arsenal.js, strings.js, chapel.js), each at the origin
 * and, if it is long, along y. add(geometry, look): who puts them in somebody's hand.
 */
import { ball, loft, move, prism, tube, turn } from './loft.js'
import { MAT } from './palette.js'

export const TAU = Math.PI * 2
const { cos, sin, PI } = Math
export const rod = (a, b, r, seg = 6) => tube([a, b], r, { seg })
export const solid = (rings, seg = 10) => loft(rings.map(([y, a, b = a]) => ({ y, a, b, bk: b })), { seg })
/** A cog of n teeth. */
export const wheel = (r, n, deep) => Array.from({ length: n * 4 }, (_, i) => { const a = ((i + 0.5) / (n * 4)) * TAU, q = i % 4 < 2 ? r : r * deep; return [cos(a) * q, sin(a) * q] })
/** A hoop that looks at z. */
export const ring = (r, t, seg = 16, flat = 1) => tube(Array.from({ length: seg }, (_, i) => [cos((i / seg) * TAU) * r, sin((i / seg) * TAU) * r, 0]), t, { seg: 5, closed: true, flat })
/** One that goes round a pole, at height y. */
export const collar = (y, r, t, seg = 10) => move(turn(ring(r, t, seg), 'x', PI / 2), 0, y, 0)
export const spike = (r, h, seg = 4) => solid([[0, r], [h, 0]], seg)
/** A cut stone that stands on its point: `long` over the middle and `low` under it. */
export const gem = (r, long, low = long * 0.6, seg = 5) => solid([[-low, 0], [0, r], [long, 0]], seg)
/** A flat star of n points that looks at z. */
export const star = (r, n = 5, inner = 0.45) => Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * TAU + PI / 2, q = i % 2 ? r * inner : r; return [cos(a) * q, sin(a) * q] })
/** A leaf and a feather, flat, from their root at 0 to `long`. */
export const leaf = (long, wide) => [[0, 0], [wide * 0.7, long * 0.25], [wide, long * 0.48], [wide * 0.6, long * 0.76], [0, long], [-wide * 0.6, long * 0.76], [-wide, long * 0.48], [-wide * 0.7, long * 0.25]]
export const feather = (long, wide) => [[-wide * 0.3, 0], [wide * 0.3, 0], [wide, long * 0.55], [wide * 0.5, long * 0.84], [0, long], [-wide * 0.6, long * 0.7]]
/** A flat shape set at (x, y, z), its y leaning `a` from straight up, towards -x. */
export const plate = (shape, thick, a, x = 0, y = 0, z = 0) => move(turn(prism(shape, thick), 'z', a), x, y, z)
export const orb = (r, x = 0, y = 0, z = 0, seg = 9) => move(ball(r, r, r, { seg, rows: Math.round(seg * 0.65) }), x, y, z)

export const IRON = { ramp: 'iron', mat: MAT.metal }, STEEL = { ramp: 'steel', mat: MAT.metal }, SILVER = { ramp: 'silver', mat: MAT.metal }, GOLD = { ramp: 'gold', mat: MAT.gold }
export const LEATHER = { ramp: 'leather', mat: MAT.leather }, BONE = { ramp: 'bone', mat: MAT.bone }, WOOD = { ramp: 'brown', mat: MAT.wood }, CHAR = { ramp: 'soot', mat: MAT.wood }
/** Light that beats and runs along what gives it. */
export const alive = (ramp, line = 0) => ({ ramp, mat: MAT.pulse, line })

/** A crack that gives light: a thin line on both faces of something `z` thick. */
export const crack = (add, points, r, z, ramp) => { for (const s of [-1, 1]) add(tube(points.map(([x, y]) => [x, y, s * z]), points.map((_, i) => r * (1 - 0.7 * (i / (points.length - 1)))), { seg: 4 }), alive(ramp)) }

export function grip(add, from, to, r, o = LEATHER) {
  add(rod([0, from, 0], [0, to, 0], r, 8), o)
  for (let y = from + 0.02; y < to; y += 0.032) add(collar(y, r * 1.08, 0.006), { ramp: 'brown', mat: MAT.leather, line: 0 })
}

/** A flame `long` high and `r` wide. */
export const flame = (long, r, seg = 7) => solid([[-r * 0.3, r * 0.5], [long * 0.22, r], [long * 0.58, r * 0.52], [long, 0]], seg)
