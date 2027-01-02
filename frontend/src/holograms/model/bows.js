/*
 * The bows of Dom Robinaldo, as solids in his hand: his own, the ones his skins give him (dress.js, bow.look)
 * and the giant ones of the shop (arsenal.js). Each is made round the hand `h` with `add`, which hangs it from
 * the forearm (gear.js, holder). What is MAT.pulse is alive: its light beats and runs along it (material.js).
 *
 * A bow stands in a plane: `out` goes away from the archer, where the arrow goes, `up` along the bow, and
 * `aside` across it. The string is on the side of the archer.
 */
import { aim, ball, box, loft, move, prism, stretch, tube, turn, warp } from './loft.js'
import { MAT } from './palette.js'

const TAU = Math.PI * 2
const { cos, sin, abs, sign, max, min, PI } = Math
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map(c => c / l) }
const mix = (a, b, k) => a.map((c, i) => c + (b[i] - c) * k)
const solid = (rings, seg = 8) => loft(rings.map(([y, a, b = a]) => ({ y, a, b, bk: b })), { seg })
const alive = (ramp, line = 0.35) => ({ ramp, mat: MAT.pulse, line })
const GOLD = { ramp: 'gold', mat: MAT.gold }, IRON = { ramp: 'iron', mat: MAT.metal }, STEEL = { ramp: 'steel', mat: MAT.metal }, SILVER = { ramp: 'silver', mat: MAT.metal }
const LEATHER = { ramp: 'leather', mat: MAT.leather }, WOOD = { ramp: 'brown', mat: MAT.wood }, HORN = { ramp: 'bone', mat: MAT.bone }, CHAR = { ramp: 'soot', mat: MAT.wood }

/** The plane of a bow held at h: at(out, up, aside) is a point of it, way(out, up, aside) a direction. */
function plane(add, h, side) {
  const out = unit([side * 0.75, 0, 0.66]), across = [-out[2], 0, out[0]]
  const way = (o, u, a = 0) => [out[0] * o + across[0] * a, u, out[2] * o + across[2] * a]
  const at = (o, u, a = 0) => way(o, u, a).map((c, i) => c + h[i])
  const line = (points, r, o = {}, look) => add(tube(points.map(p => at(...p)), r, { seg: 6, ...o }), look)
  /* A flat shape [[x, y]...] lying in the plane: its y along (o, u), its x across that; turned: how far it leans out of the plane */
  const plate = (shape, thick, [o, u, a = 0], [wo, wu], look, turned = 0) => {
    const l = Math.hypot(wo, wu) || 1, y = [wo / l, wu / l], x = [y[1], -y[0]], c = cos(turned), s = sin(turned)
    add(warp(prism(shape, thick), (px, py, pz) => { const e = px * c - pz * s, f = px * s + pz * c; return at(o + x[0] * e + y[0] * py, u + x[1] * e + y[1] * py, a + f) }), look)
  }
  return { add, at, way, line, plate, put: (g, p, look) => add(move(g, ...at(...p)), look), point: (g, p, d, look) => add(aim(g, way(...d), at(...p)), look) }
}

/* Shapes of the plates: a leaf, a feather, a fang; each from its root at 0 to `long` */
const LEAF = (long, wide) => [[0, 0], [wide * 0.7, long * 0.25], [wide, long * 0.48], [wide * 0.6, long * 0.76], [0, long], [-wide * 0.6, long * 0.76], [-wide, long * 0.48], [-wide * 0.7, long * 0.25]]
const FEATHER = (long, wide) => [[-wide * 0.3, 0], [wide * 0.3, 0], [wide, long * 0.55], [wide * 0.5, long * 0.84], [0, long], [-wide * 0.6, long * 0.7]]
const CUT = (r, long, low = long * 0.4) => solid([[-low, 0], [0, r], [long, 0]], 5) // a cut stone
const ringOf = (r, t, seg = 10) => tube(Array.from({ length: seg }, (_, i) => [cos((i / seg) * TAU) * r, 0, sin((i / seg) * TAU) * r]), t, { seg: 5, closed: true })

/*
 * A recurve of half a length `k`: curve(t), t from -1 to 1, is how far out and up it is there. The limbs come
 * back from the grip to where the string leaves them (NOCK) and their points curl out again, past it.
 */
const NOCK = 0.82
const recurve = (k, deep = 0.14, curl = 0.1) => (t) => { const a = abs(t); return [a < NOCK ? -deep * (a / NOCK) ** 1.8 : -deep + curl * ((a - NOCK) / (1 - NOCK)) ** 1.5, t * k] }
const STEPS = [-1, -0.93, -0.82, -0.66, -0.48, -0.28, -0.1, 0.1, 0.28, 0.48, 0.66, 0.82, 0.93, 1]
const taper = (thick, tip) => STEPS.map(t => tip + (thick - tip) * (1 - abs(t)) ** 0.6)

/** The string, from nock to nock. look: alive, it is a thread of light with a brighter one wound round it. */
function string(b, curve, look, thick = 0.005) {
  const [x, y] = curve(NOCK), back = x - 0.006
  b.line([[back, -y], [back, y]], thick, { seg: 4 }, look)
  for (const s of [-1, 1]) b.line([[back, s * (y - 0.02)], [back, s * (y + 0.012)]], thick * 1.9, { seg: 5 }, look.mat === MAT.pulse ? look : LEATHER)
  if (look.mat === MAT.pulse) b.line(Array.from({ length: 17 }, (_, i) => { const t = (i / 16) * 2 - 1; return [back + 0.009 * cos(i * 1.9), t * y * 0.94, 0.009 * sin(i * 1.9)] }), thick * 0.5, { seg: 3, caps: false }, { ...look, line: 0 })
}

/** The grip: bound with cord, closed by a ring at each end. */
function grip(b, [o, high], r, look, rim) {
  b.line([[o, -high], [o, high]], r, { seg: 8 }, look)
  for (let y = -high + 0.014; y < high - 0.006; y += 0.018) b.put(ringOf(r * 1.04, 0.0045, 8), [o, y], { ramp: 'brown', mat: MAT.leather, line: 0 })
  for (const s of [-1, 1]) b.put(ringOf(r * 1.18, 0.0085), [o, s * high], { ...rim, line: 0.5 })
}

/* ── His own, and those of his skins ── */
const LOOKS = {
  /** A war bow of yew: points of horn, bindings of leather and a plate of iron where the arrow goes by. */
  war(b, k) {
    const curve = recurve(k, 0.13, 0.085), on = (t) => curve(t)
    b.line(STEPS.map(on), taper(0.023, 0.009), { seg: 7, flat: 0.8 }, WOOD)
    for (const s of [-1, 1]) {
      b.line([0.88, 0.94, 1].map(t => on(s * t)), [0.014, 0.012, 0.003], {}, HORN)
      for (const t of [0.24, 0.3, 0.56, 0.62, 0.8]) b.line([on(s * t), on(s * (t + 0.022))], 0.0255 - 0.0125 * t, { caps: false }, LEATHER)
      b.line([on(s * 0.42), on(s * 0.47)], 0.022, { caps: false }, IRON)
    }
    grip(b, [0, 0.05], 0.025, LEATHER, IRON)
    b.plate([[-0.012, 0], [0.012, 0], [0.008, 0.075], [-0.004, 0.085]], 0.012, [0.018, 0.05], [0, 1], IRON)
    // A charm of two feathers on the lower limb
    const [x, y] = on(-0.52)
    b.line([[x + 0.012, y], [x + 0.03, y - 0.045]], 0.003, { seg: 4 }, LEATHER)
    for (const [d, ramp] of [[0.25, 'crimson'], [-0.3, 'white']]) b.plate(FEATHER(0.085, 0.014), 0.004, [x + 0.03, y - 0.042], [d, -1], { ramp, mat: MAT.cloth, line: 0.6 }, 0.5)
    string(b, curve, { ramp: 'bone', mat: MAT.plain, line: 0 }, 0.0042)
  },

  /** The ashes: a branch that never finished burning. Cracks of fire all along, thorns, and its two points in flames. */
  ember(b, k) {
    const curve = recurve(k, 0.15, 0.12)
    b.line(STEPS.map((t, i) => { const [o, u] = curve(t); return [o, u, 0.007 * sin(i * 2.3)] }), taper(0.03, 0.01), { seg: 6, flat: 0.85 }, CHAR)
    for (const s of [-1, 1]) {
      for (const aside of [-1, 1]) b.line([0.1, 0.2, 0.3, 0.42, 0.54, 0.66, 0.78].map((t, i) => { const [o, u] = curve(s * t); return [o + (i % 2 ? 0.012 : -0.006), u, aside * (0.026 - 0.016 * t)] }), 0.006, { seg: 4 }, alive('fire', 0))
      for (const [t, long] of [[0.26, 0.07], [0.44, 0.09], [0.62, 0.07], [0.76, 0.05]]) { const [o, u] = curve(s * t); b.plate([[-0.014, -0.012], [0.014, -0.012], [0.003, long]], 0.014, [o + 0.012, u], [1, s * 0.75], t === 0.44 ? alive('fire', 0.4) : CHAR) }
      const [o, u] = curve(s), tip = (long, r, d) => b.point(solid([[0, r * 0.6], [long * 0.25, r], [long * 0.6, r * 0.5], [long, 0]], 6), [o, u - s * 0.02], [d, s], alive('fire', 0.4))
      tip(0.13, 0.024, 0.5); tip(0.09, 0.018, -0.35)
      b.line([curve(s * 0.16), curve(s * 0.21)], 0.033, { caps: false }, IRON)
    }
    grip(b, [0, 0.05], 0.028, { ramp: 'soot', mat: MAT.leather }, IRON)
    b.put(ball(0.018, 0.022, 0.018, { seg: 7, rows: 5 }), [0.032, 0], alive('fire', 0.5))
    string(b, curve, alive('fire', 0), 0.0065)
  },

  /** The victor: two wings of gold open from a sun, and its arrows are its rays. */
  gilded(b, k) {
    const curve = recurve(k, 0.14, 0.13)
    b.line(STEPS.map(curve), taper(0.023, 0.009), { seg: 7, flat: 0.8 }, GOLD)
    for (const s of [-1, 1]) {
      // The feathers, longer towards the point
      for (const [i, t] of [0.17, 0.29, 0.41, 0.53, 0.65, 0.76].entries()) { const [o, u] = curve(s * t); b.plate(FEATHER(0.1 + 0.014 * i, 0.019), 0.008, [o + 0.008, u, 0.004 * (i % 2 ? 1 : -1)], [0.72 - i * 0.07, s], i % 2 ? SILVER : GOLD, 0.15) }
      for (const t of [0.12, 0.86]) b.line([curve(s * t), curve(s * (t + 0.03))], 0.026 - 0.009 * t, { caps: false }, SILVER)
      b.point(CUT(0.012, 0.05), curve(s), [0.6, s], alive('glowRed', 0.6))
    }
    grip(b, [0, 0.05], 0.025, { ramp: 'crimson', mat: MAT.leather }, GOLD)
    for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; b.plate([[-0.007, 0.022], [0.007, 0.022], [0, i % 2 ? 0.042 : 0.058]], 0.008, [0.036, 0], [cos(a), sin(a)], GOLD) }
    b.put(ball(0.023, 0.023, 0.023, { seg: 9, rows: 6 }), [0.036, 0], alive('glowRed', 0.7))
    string(b, curve, alive('sun', 0), 0.0055)
  },

  /*
   * The oldest tree of the wood bent itself into this one: two boughs wound round each other, bound with gold, with
   * their leaves still on, the sap alight between them, a heart of emerald over the hand and a shoot at each point.
   */
  grove(b, k) {
    const curve = recurve(k, 0.17, 0.15), BARK = { ramp: 'brown', mat: MAT.wood }, SAP = alive('glowGreen', 0)
    const steps = Array.from({ length: 27 }, (_, i) => (i / 26) * 2 - 1)
    const wound = (turned, far, t) => { const [o, u] = curve(t), a = t * 11 + turned, r = far * (1 - 0.55 * abs(t)); return [o + cos(a) * r, u, sin(a) * r] }
    b.line(steps.map(t => wound(0, 0.014, t)), steps.map(t => 0.008 + 0.015 * (1 - abs(t)) ** 0.6), { seg: 6 }, BARK)
    b.line(steps.map(t => wound(PI, 0.016, t)), steps.map(t => 0.006 + 0.011 * (1 - abs(t)) ** 0.6), { seg: 6 }, GOLD)
    b.line(steps.filter(t => abs(t) < 0.94).map(t => wound(PI / 2, 0.021, t)), 0.0052, { seg: 4 }, SAP)
    for (const s of [-1, 1]) {
      // Its leaves, outwards and alternating, each with its vein of light
      for (const [i, [t, long, d]] of [[0.2, 0.1, 0.5], [0.33, 0.125, 1], [0.45, 0.11, 0.3], [0.57, 0.12, 0.9], [0.69, 0.095, 0.25], [0.8, 0.08, 0.9]].entries()) {
        const [o, u] = curve(s * t), aside = i % 2 ? 0.014 : -0.014, leans = i % 2 ? 0.4 : -0.4
        b.plate(LEAF(long, long * 0.27), 0.007, [o + 0.008, u, aside], [1, s * d], GOLD, leans)
        b.plate(LEAF(long * 0.86, long * 0.19), 0.013, [o + 0.013, u + s * 0.003, aside], [1, s * d], { ramp: 'emerald', mat: MAT.cloth, line: 0.5 }, leans)
        b.plate([[-0.0025, 0], [0.0025, 0], [0, long * 0.72]], 0.018, [o + 0.015, u + s * 0.003, aside], [1, s * d], SAP, leans)
      }
      // The point curls round a stone, and a shoot comes out of it
      const [o, u] = curve(s)
      b.line([[o, u], [o + 0.045, u + s * 0.03], [o + 0.06, u + s * 0.075], [o + 0.03, u + s * 0.1], [o, u + s * 0.08]], [0.01, 0.0095, 0.008, 0.006, 0.002], {}, GOLD)
      b.point(CUT(0.017, 0.042, 0.03), [o + 0.02, u + s * 0.05], [0.1, s], alive('glowGreen', 0.6))
      b.plate(LEAF(0.1, 0.024), 0.008, [o + 0.058, u + s * 0.07], [0.5, s], { ramp: 'emerald', mat: MAT.cloth, line: 0.6 })
      b.line([curve(s * 0.13), curve(s * 0.175)], 0.033, { seg: 8, caps: false }, GOLD)
      // A drop of sap hangs from the string's end
      const [x, y] = curve(s * NOCK)
      b.line([[x - 0.006, y], [x - 0.02, y - 0.05]], 0.0025, { seg: 4 }, GOLD)
      b.point(CUT(0.01, 0.03, 0.02), [x - 0.02, y - 0.06], [0, 1], alive('glowGreen', 0.5))
    }
    grip(b, [0, 0.052], 0.027, { ramp: 'moss', mat: MAT.leather }, GOLD)
    b.point(CUT(0.03, 0.058, 0.058), [0.045, 0], [0, 1], alive('glowGreen', 0.7))
    for (const s of [-1, 1]) for (const aside of [-1, 1]) b.line([[0.02, s * 0.055, aside * 0.012], [0.055, s * 0.05, aside * 0.026], [0.07, s * 0.018, aside * 0.02]], [0.008, 0.007, 0.002], { seg: 5 }, GOLD)
    string(b, curve, SAP, 0.0065)
  },
}
export const BOW_LOOKS = Object.keys(LOOKS)

/** One of them, `len` from point to point. */
export const warBow = (add, h, side, len, look) => LOOKS[look](plane(add, h, side), len / 2)

/* ── The giant ones of the shop ── */

/** Two horns of a beast nobody has seen, its skull between them, and a string of fire. */
export function horns(add, h, side) {
  const b = plane(add, h, side), curve = (k) => [0.03 + 0.2 * sin(k * 2.2) - 0.3 * k * k, 0.05 + 0.6 * k - 0.02 * k * k], LAVA = alive('fire', 0)
  for (const s of [-1, 1]) {
    const on = (k, off = 0, aside = 0) => { const [o, u] = curve(k); return [o + off, s * u, aside] }, r = (k) => 0.06 - 0.036 * k
    // Dark and split by the heat near the skull, bone further on, and red hot at the point
    b.line([0, 0.1, 0.22, 0.34, 0.46].map(k => on(k)), [0.046, 0.06, 0.06, 0.055, 0.046], { seg: 9 }, { ramp: 'soot', mat: MAT.bone })
    b.line([0.4, 0.52, 0.64, 0.76, 0.86].map(k => on(k)), [0.046, 0.045, 0.038, 0.031, 0.024], { seg: 9 }, HORN)
    b.line([0.72, 0.82, 0.92, 1.05].map(k => on(k)), [0.036, 0.03, 0.02, 0.002], { seg: 7 }, alive('fire', 0.6))
    for (const k of [0.14, 0.21, 0.28, 0.35, 0.42, 0.49, 0.56, 0.63, 0.7]) b.line([on(k), on(k + 0.016)], r(k) * 1.13, { seg: 9, caps: false }, { ramp: k < 0.4 ? 'soot' : 'brown', mat: MAT.bone, line: 0.4 }) // its rings, as a horn grows
    for (const aside of [-1, 1]) {
      b.line([0.08, 0.15, 0.2, 0.27, 0.33, 0.4, 0.46, 0.54, 0.6].map((k, i) => on(k, i % 2 ? 0.02 : -0.016, aside * r(k) * 0.98)), [0.01, 0.011, 0.009, 0.011, 0.009, 0.01, 0.008, 0.006, 0.002], { seg: 4 }, LAVA)
      b.line([on(0.2, -0.016, aside * r(0.2)), on(0.24, -0.04, aside * 0.03)], [0.007, 0.002], { seg: 4 }, LAVA)
    }
    // Barbs along its back, the longest near the middle
    for (const [k, long, glow] of [[0.12, 0.075], [0.25, 0.11, true], [0.38, 0.13], [0.51, 0.1, true], [0.64, 0.07]]) {
      const [o, u] = on(k, r(k) * 0.5)
      b.line([[o, u], [o + long * 0.6, u + s * long * 0.3], [o + long * 0.85, u + s * long * 0.95]], [0.021, 0.014, 0.001], { seg: 6 }, glow ? alive('fire', 0.5) : HORN)
    }
    // Claws of iron that hold the horn, and a chain
    b.line([on(0.0), on(0.05)], 0.064, { seg: 9, caps: false }, IRON)
    for (const aside of [-1, 1]) b.line([on(0.02, 0.03, aside * 0.05), on(0.12, 0.03, aside * 0.055), on(0.19, 0.01, aside * 0.05)], [0.011, 0.01, 0.002], { seg: 5 }, IRON)
  }
  for (let i = 0; i < 5; i++) { const y = -0.1 - 0.036 * i; b.add(move(turn(stretch(ringOf(0.014, 0.0045, 7), 1, 1, 1.5), i % 2 ? 'x' : 'z', PI / 2), ...b.at(-0.05 - 0.004 * i, y)), { ...IRON, line: 0.3 }) }
  b.point(CUT(0.016, 0.04, 0.05), [-0.07, -0.3], [0, 1], alive('fire', 0.5))
  // The skull: its snout goes where the arrow goes
  b.point(solid([[-0.02, 0.03], [0.01, 0.05], [0.05, 0.045], [0.085, 0.03, 0.026], [0.14, 0.025, 0.018], [0.155, 0.01]], 9), [0.025, 0.012], [1, 0.04], HORN)
  b.point(solid([[0, 0.028], [0.05, 0.022, 0.014], [0.105, 0.014, 0.008]], 7), [0.045, -0.032], [1, -0.28], HORN)
  for (const aside of [-1, 1]) {
    b.put(ball(0.014, 0.012, 0.014, { seg: 7, rows: 5 }), [0.082, 0.03, aside * 0.034], alive('fire', 0.5))
    b.line([[0.05, 0.045, aside * 0.03], [0.02, 0.085, aside * 0.055], [-0.03, 0.1, aside * 0.075]], [0.014, 0.01, 0.001], { seg: 6 }, { ramp: 'soot', mat: MAT.bone })
    for (const o of [0.1, 0.125, 0.15]) b.point(solid([[0, 0.006], [0.022, 0]], 4), [o, -0.004, aside * 0.016], [0.15, -1], { ramp: 'white', mat: MAT.bone, line: 0.3 })
  }
  b.put(ball(0.02, 0.012, 0.016, { seg: 6, rows: 4 }), [0.095, -0.018], alive('fire', 0)) // the fire in its throat
  // The string, two flames wound round each other
  const [x, y] = curve(0.95)
  for (const turned of [0, PI]) b.line(Array.from({ length: 19 }, (_, i) => { const t = (i / 18) * 2 - 1, a = i * 1.15 + turned; return [x - 0.012 * (1 - t * t) + 0.009 * cos(a), t * y, 0.009 * sin(a)] }), 0.0075, { seg: 4 }, LAVA)
  grip(b, [0, 0.062], 0.034, { ramp: 'soot', mat: MAT.leather }, IRON)
}

/** Wings of ice that never melts, grown from a star, with the light of the north shut inside. */
export function aurora(add, h, side) {
  const b = plane(add, h, side), curve = (k) => [0.05 + 0.17 * sin(k * 2.4) - 0.26 * k * k, 0.05 + 0.63 * k], ICE = { ramp: 'ice', mat: MAT.glow, line: 0.6 }
  // A long crystal from p to q: wide in the plane of the bow, thin across it, its widest nearer its root
  const slab = (p, q, wide, thick, look) => { const d = [q[0] - p[0], q[1] - p[1]], long = Math.hypot(...d); b.plate([[0, 0], [wide, long * 0.36], [wide * 0.55, long * 0.74], [0, long], [-wide * 0.5, long * 0.7], [-wide * 0.62, long * 0.34]], thick, p, d, look) }
  for (const s of [-1, 1]) {
    const on = (k, off = 0, aside = 0) => { const [o, u] = curve(k); return [o + off, s * u, aside] }
    for (const [a, c, wide] of [[-0.01, 0.3, 0.046], [0.17, 0.5, 0.052], [0.37, 0.7, 0.048], [0.56, 0.88, 0.04], [0.74, 1.09, 0.031]]) { slab(on(a), on(c, 0.01), wide, 0.026, alive('frost', 0.7)); slab(on(a + 0.03), on(c - 0.05, 0.01), wide * 0.5, 0.04, { ramp: 'white', mat: MAT.glow, line: 0 }) }
    // The feathers of the wing, each longer and further back than the one before
    for (const [i, [k, long]] of [[0.1, 0.1], [0.21, 0.14], [0.32, 0.17], [0.43, 0.185], [0.54, 0.175], [0.65, 0.15], [0.76, 0.12], [0.87, 0.085]].entries()) {
      const p = on(k, 0.014, i % 2 ? 0.01 : -0.01), d = 0.55 + 0.12 * i
      slab(p, [p[0] + long * 0.72, p[1] + s * long * d, p[2]], 0.019, 0.013, i % 2 ? ICE : alive('glowBlue', 0.6))
    }
    // Silver that climbs the ice, in its own curls
    b.line(Array.from({ length: 13 }, (_, i) => { const k = 0.02 + i * 0.062, a = i * 1.35; return on(k, 0.03 * cos(a), 0.024 * sin(a)) }), 0.0055, { seg: 4 }, SILVER)
    b.point(CUT(0.014, 0.05, 0.03), on(1.06, 0.012), [0.3, s], { ramp: 'white', mat: MAT.glow, line: 0.5 })
    // Shards that broke off and never fell
    for (const [k, off, long] of [[0.28, 0.2, 0.03], [0.5, 0.235, 0.04], [0.72, 0.18, 0.028], [0.9, 0.12, 0.022]]) b.point(CUT(long * 0.36, long, long * 0.7), on(k + 0.12, off), [0.4, s], alive('frost', 0.5))
    for (const [k, long] of [[0.2, 0.07], [0.4, 0.05], [0.6, 0.06]]) if (s < 0) b.point(solid([[0, 0.008], [long, 0]], 5), on(k, -0.02), [0, -1], ICE) // icicles
  }
  const [x, y] = curve(0.985)
  b.line([[x, -y], [x, y]], 0.0062, { seg: 4 }, alive('frost', 0))
  for (const k of [-0.66, -0.33, 0.33, 0.66]) b.point(CUT(0.01, 0.018, 0.018), [x, y * k], [0, 1], alive('frost', 0.4))
  grip(b, [0, 0.056], 0.029, { ramp: 'blue', mat: MAT.leather }, SILVER)
  // The star over the hand, in a ring of silver
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + PI / 6; b.plate([[-0.011, 0.012], [0.011, 0.012], [0.004, 0.055], [0, 0.085], [-0.004, 0.055]], 0.014, [0.064, 0], [cos(a), sin(a)], i % 2 ? SILVER : ICE) }
  b.line(Array.from({ length: 16 }, (_, i) => [0.064 + 0.05 * cos((i / 16) * TAU), 0.05 * sin((i / 16) * TAU)]), 0.006, { seg: 5, closed: true }, SILVER)
  b.put(ball(0.027, 0.027, 0.027, { seg: 9, rows: 6 }), [0.064, 0], alive('frost', 0.6))
}

/** The tavern's own: the staves of a barrel, its hoops, the barrel it still serves from, and a lantern at each end. */
export function tavern(add, h, side) {
  const b = plane(add, h, side), curve = (t) => { const a = abs(t); return [0.06 - 0.24 * a * a + (a > 0.84 ? 0.5 * (a - 0.84) : 0), t * 0.66] }, BEER = alive('sun', 0), FOAM = { ramp: 'white', mat: MAT.fur, line: 0.5 }
  const steps = [0.06, 0.2, 0.36, 0.52, 0.68, 0.82, 0.94, 1]
  for (const s of [-1, 1]) {
    // Three staves to a side, a finger of light between them
    for (const [aside, ramp] of [[-0.034, 'brown'], [0, 'leather'], [0.034, 'brown']]) b.line(steps.map(t => { const [o, u] = curve(s * t); return [o, u, aside * (1.15 - 0.6 * t)] }), steps.map(t => 0.036 - 0.015 * t), { seg: 6, flat: 0.7 }, { ramp, mat: MAT.wood })
    for (const t of [0.24, 0.5, 0.74]) { b.line([curve(s * t), curve(s * (t + 0.05))], 0.07 - 0.03 * t, { seg: 9, caps: false }, IRON); for (const aside of [-1, 1]) { const [o, u] = curve(s * (t + 0.025)); b.put(ball(0.009, 0.009, 0.009, { seg: 5, rows: 3 }), [o + 0.03, u, aside * (0.05 - 0.03 * t)], { ...GOLD, line: 0 }) } }
    // The lantern at its end, always lit: there is always somebody coming back
    const [o, u] = curve(s), y = u + (s > 0 ? -0.09 : -0.07)
    b.line([[o, u], [o + 0.07, u + 0.03], [o + 0.12, u]], [0.014, 0.011, 0.008], {}, IRON)
    b.line([[o + 0.12, u], [o + 0.12, y + 0.04]], 0.004, { seg: 4 }, IRON)
    b.put(solid([[-0.05, 0.03], [-0.045, 0.036], [-0.035, 0.03]], 6), [o + 0.12, y], IRON)
    b.put(solid([[-0.036, 0.026], [0.02, 0.026]], 6), [o + 0.12, y], alive('glowAmber', 0.5))
    b.put(solid([[0.02, 0.038], [0.05, 0.012], [0.055, 0]], 6), [o + 0.12, y], IRON)
  }
  // The barrel over the hand, its tap, and a mug under it that is never full
  const keg = [0.15, 0.085]
  b.point(solid([[-0.1, 0], [-0.098, 0.068], [-0.05, 0.084], [0.05, 0.084], [0.098, 0.068], [0.1, 0]], 12), keg, [1, 0], WOOD)
  for (const z of [-0.075, -0.03, 0.03, 0.075]) b.point(move(ringOf(0.083 - abs(z) * 0.09, 0.009, 12), 0, z, 0), keg, [1, 0], IRON)
  b.line([[keg[0] + 0.1, 0.06], [keg[0] + 0.14, 0.06], [keg[0] + 0.145, 0.035]], [0.013, 0.012, 0.01], {}, GOLD)
  b.line([[keg[0] + 0.125, 0.06], [keg[0] + 0.125, 0.095]], [0.008, 0.014], {}, GOLD)
  b.line([[keg[0] + 0.146, 0.035], [keg[0] + 0.148, -0.05]], 0.008, { seg: 5 }, BEER)
  b.put(solid([[-0.045, 0.036], [0.03, 0.04], [0.03, 0.03]], 9), [keg[0] + 0.15, -0.085], { ramp: 'silver', mat: MAT.metal })
  for (const [x, a] of [[0.012, 0.012], [-0.014, -0.01], [0.002, 0.02]]) b.put(ball(0.024, 0.02, 0.024, { seg: 7, rows: 4 }), [keg[0] + 0.15 + x, -0.05, a], FOAM)
  b.line([[keg[0] + 0.187, -0.065], [keg[0] + 0.215, -0.085], [keg[0] + 0.185, -0.115]], 0.008, {}, { ramp: 'silver', mat: MAT.metal })
  b.line([[0.07, -0.03], [0.09, 0.02]], 0.016, {}, IRON)
  // The string is the rope of the flags of the last feast
  const [x, y] = curve(0.9)
  b.line([[x, -y], [x, y]], 0.007, { seg: 5 }, { ramp: 'blond', mat: MAT.hair })
  for (const [i, t] of [-0.78, -0.56, -0.34, 0.34, 0.56, 0.78].entries()) b.plate([[-0.036, 0], [0.036, 0], [0, 0.07]], 0.006, [x, y * t], [-1, -0.25], { ramp: ['crimson', 'gold', 'moss'][i % 3], mat: MAT.cloth, line: 0.5 }, 0.3)
  grip(b, [0.045, 0.06], 0.036, LEATHER, IRON)
}

/** The antlers of the king of the wood, who is well and wants them back. Emeralds have grown where the moss was. */
export function antlers(add, h, side) {
  const b = plane(add, h, side), curve = (k) => [0.04 + 0.2 * sin(k * 2.5) - 0.24 * k * k, 0.05 + 0.6 * k], HORN2 = { ramp: 'bone', mat: MAT.bone }, SAP = alive('glowGreen', 0), LEAF2 = { ramp: 'emerald', mat: MAT.cloth, line: 0.6 }
  for (const s of [-1, 1]) {
    const on = (k, off = 0, aside = 0) => { const [o, u] = curve(k); return [o + off, s * u, aside] }
    const beam = [0, 0.16, 0.32, 0.48, 0.64, 0.8, 0.94, 1.08]
    b.line(beam.map(k => on(k)), beam.map(k => 0.046 - 0.036 * k), { seg: 8 }, HORN2)
    for (const aside of [-1, 1]) b.line([0.05, 0.16, 0.28, 0.4, 0.52, 0.66, 0.8].map((k, i) => on(k, i % 2 ? 0.014 : -0.012, aside * (0.043 - 0.034 * k))), [0.009, 0.01, 0.009, 0.008, 0.007, 0.006, 0.002], { seg: 4 }, SAP)
    // Its points, each with one of its own
    for (const [i, [k, long, up]] of [[0.12, 0.2, 0.75], [0.34, 0.26, 0.9], [0.56, 0.24, 1.1], [0.78, 0.18, 1.4]].entries()) {
      const [o, u] = on(k, 0.02), aside = i % 2 ? 0.02 : -0.02, tip = [o + long * 0.9, u + s * long * up, aside * 2]
      b.line([[o, u], [o + long * 0.5, u + s * long * up * 0.25, aside], [o + long * 0.82, u + s * long * up * 0.62, aside * 1.6], tip], [0.028, 0.022, 0.015, 0.002], { seg: 6 }, HORN2)
      if (i < 3) b.line([[o + long * 0.5, u + s * long * up * 0.25, aside], [o + long * 0.78, u + s * long * 0.12, aside * 0.5], [o + long * 1.02, u + s * long * 0.2, 0]], [0.016, 0.011, 0.001], { seg: 5 }, HORN2)
      b.point(CUT(0.019, 0.055, 0.02), [o + long * 0.5, u + s * long * up * 0.32, aside], [0.5, s], alive('glowGreen', 0.6))
      for (const d of [-0.6, 0.5]) b.plate(LEAF(0.085, 0.024), 0.007, [o + 0.02, u + s * 0.02, aside * 1.4], [0.5 + d * 0.3, s * d], LEAF2, d)
    }
    // Moss hangs from it, and a bud at the end that is about to open
    for (const [k, long] of [[0.26, 0.1], [0.5, 0.08], [0.72, 0.09]]) { const [o, u] = on(k, -0.03); b.line([[o, u], [o - 0.012, u - long * 0.6], [o + 0.004, u - long]], [0.016, 0.012, 0.002], { seg: 5 }, { ramp: 'moss', mat: MAT.fur, line: 0.5 }) }
    b.line([on(0.02), on(0.09)], 0.053, { seg: 9, caps: false }, GOLD)
    const [o, u] = on(1.05)
    for (const a of [-0.5, 0, 0.5]) b.plate(LEAF(0.1, 0.026), 0.008, [o, u], [a + 0.1, s], LEAF2, a)
    b.point(CUT(0.018, 0.05, 0.02), [o, u + s * 0.02], [0.1, s], alive('glowGreen', 0.5))
  }
  const [x, y] = curve(0.95)
  string2(b, x - 0.012, y, SAP)
  grip(b, [0.006, 0.055], 0.032, { ramp: 'moss', mat: MAT.leather }, GOLD)
  b.point(CUT(0.038, 0.072, 0.072), [0.075, 0], [0, 1], alive('glowGreen', 0.7))
  for (const s of [-1, 1]) b.line([[0.03, s * 0.07], [0.085, s * 0.075], [0.115, s * 0.03]], [0.013, 0.011, 0.002], { seg: 5 }, GOLD)
}
/** Two threads of light wound round each other, from -y to y at x. */
const string2 = (b, x, y, look) => { for (const turned of [0, PI]) b.line(Array.from({ length: 17 }, (_, i) => { const t = (i / 16) * 2 - 1, a = i * 1.3 + turned; return [x + 0.006 * cos(a), t * y, 0.006 * sin(a)] }), 0.0055, { seg: 4 }, look) }

/** Two dragons of gold that bite the two ends of the same string. They have been arguing about a coin since the mould. */
export function hoard(add, h, side) {
  const b = plane(add, h, side), curve = (k) => [0.05 + 0.19 * sin(k * 2.7) - 0.22 * k * k, 0.05 + 0.56 * k], RUBY = alive('glowRed', 0.5)
  for (const s of [-1, 1]) {
    const on = (k, off = 0, aside = 0) => { const [o, u] = curve(k); return [o + off, s * u, aside] }, r = (k) => 0.056 - 0.026 * k
    const body = [0, 0.14, 0.3, 0.46, 0.62, 0.78, 0.92]
    b.line(body.map(k => on(k)), body.map(r), { seg: 9 }, GOLD)
    for (let k = 0.08; k < 0.9; k += 0.085) b.line([on(k), on(k + 0.014)], r(k) * 1.1, { seg: 9, caps: false }, { ...GOLD, ramp: 'brass', line: 0.3 }) // its scales, by rings
    b.line([0.06, 0.22, 0.4, 0.58, 0.76, 0.9].map(k => on(k, r(k) * 0.94)), [0.012, 0.014, 0.013, 0.012, 0.01, 0.004], { seg: 5 }, alive('sun', 0)) // the fire goes up the belly
    for (let i = 0; i < 7; i++) { const k = 0.14 + i * 0.11, [o, u] = on(k, -r(k) * 0.8); b.plate([[-0.016, 0], [0.018, 0], [0.004, 0.05 - i * 0.003]], 0.01, [o, u], [-1, s * 0.5], RUBY) } // the crest
    // A wing of each, half open
    const [wo, wu] = on(0.34, 0.03)
    for (const aside of [-1, 1]) {
      const bone = [[0.06, 0.13], [0.15, 0.17], [0.2, 0.06]]
      b.line([[wo, wu, aside * 0.03], [wo + bone[0][0], wu + s * bone[0][1], aside * 0.07], [wo + bone[1][0], wu + s * bone[1][1], aside * 0.1]], [0.015, 0.011, 0.002], { seg: 5 }, GOLD)
      for (const [dx, dy] of [[0.17, 0.08], [0.15, 0.0], [0.1, -0.05]]) b.line([[wo + 0.06, wu + s * 0.13, aside * 0.07], [wo + dx, wu + s * dy, aside * 0.09]], [0.009, 0.002], { seg: 4 }, GOLD)
      b.plate([[0, 0], [0.15, 0.035], [0.13, 0.085], [0.145, 0.13], [0.09, 0.14], [0.05, 0.13]].map(([px, py]) => [px * -s, py]), 0.006, [wo + 0.01, wu + s * 0.02, aside * 0.075], [1, s * 0.32], { ramp: 'crimson', mat: MAT.cloth, line: 0.5 })
    }
    // The head: it looks back along the string, horns and all
    const [o, u] = on(0.97), way = [-0.5, s * 0.55]
    b.point(solid([[-0.04, 0.034], [0.01, 0.05, 0.044], [0.05, 0.036, 0.034], [0.11, 0.024, 0.022], [0.128, 0.008]], 9), [o + 0.01, u], way, GOLD)
    b.point(solid([[0, 0.02], [0.07, 0.016, 0.01], [0.09, 0.004]], 7), [o - 0.03, u - s * 0.025], [-0.9, s * 0.25], GOLD)
    for (const aside of [-1, 1]) {
      b.put(ball(0.011, 0.011, 0.009, { seg: 6, rows: 4 }), [o - 0.018, u + s * 0.04, aside * 0.036], RUBY)
      b.line([[o + 0.02, u + s * 0.02, aside * 0.03], [o + 0.075, u + s * 0.06, aside * 0.045], [o + 0.09, u + s * 0.12, aside * 0.04]], [0.014, 0.011, 0.001], { seg: 5 }, { ramp: 'silver', mat: MAT.metal })
      b.line([[o + 0.01, u - s * 0.01, aside * 0.036], [o + 0.05, u - s * 0.02, aside * 0.065]], [0.012, 0.001], { seg: 5 }, GOLD)
    }
    b.line([on(0.0), on(0.06)], 0.065, { seg: 9, caps: false }, { ramp: 'silver', mat: MAT.metal })
    // Coins that got caught on it
    for (const [k, off] of [[0.2, 0.1], [0.52, 0.12]]) { const [co, cu] = on(k, off); b.line([[co - off + 0.03, cu], [co, cu - 0.03]], 0.003, { seg: 4 }, GOLD); b.point(solid([[-0.005, 0], [-0.005, 0.024], [0.005, 0.024], [0.005, 0]], 10), [co, cu - 0.05], [0.1, 0, 1], { ...GOLD, ramp: 'sun' }) }
  }
  const [x, y] = curve(0.93)
  string2(b, x - 0.07, y + 0.02, alive('glowRed', 0))
  grip(b, [0.0, 0.056], 0.034, { ramp: 'crimson', mat: MAT.leather }, GOLD)
  // What they are arguing about: a ruby the size of a fist, in a sun of gold
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; b.plate([[-0.011, 0.034], [0.011, 0.034], [0, i % 2 ? 0.066 : 0.088]], 0.014, [0.08, 0], [cos(a), sin(a)], GOLD) }
  b.point(solid([[-0.04, 0], [-0.016, 0.04], [0.014, 0.04], [0.044, 0]], 8), [0.08, 0], [0, 0, 1], alive('glowRed', 0.7))
}

/** The arrow on the string or in the other hand, from its tail along u: a head with barbs, and its feathers. */
export function shaft(add, tail, u, long, { wood, head, ramp, wide = 0.03, r = 0.01 }) {
  const at = (k) => tail.map((c, i) => c + u[i] * k)
  add(tube([tail, at(long)], r, { seg: 6 }), wood)
  for (const k of [0.3, 0.34, 0.86]) add(tube([at(long * k), at(long * k + r)], r * 1.45, { seg: 6, caps: false }), { ramp, mat: MAT.glow, line: 0 })
  for (const turned of [0, PI / 2]) add(aim(turn(prism([[-wide, -0.012], [-wide * 0.3, 0.02], [wide * 0.3, 0.02], [wide, -0.012], [wide * 0.55, wide * 1.5], [0, wide * 3.6], [-wide * 0.55, wide * 1.5]], 0.01), 'y', turned), u, at(long - 0.01)), head)
  add(move(ball(wide * 0.62, wide * 0.62, wide * 0.62, { seg: 7, rows: 5 }), ...at(long + wide * 0.75)), alive(ramp, 0))
  for (const turned of [0, PI / 2]) add(aim(turn(prism([[-0.034, -0.02], [0, 0.02], [0.034, -0.02], [0.032, 0.07], [0, 0.115], [-0.032, 0.07]], 0.005), 'y', turned), u, at(0)), { ramp, mat: MAT.glow, line: 0.4 })
}

/** A siege engine that somebody decided to carry: a tower of steel and oak with arms of banded wood, gears, a furnace and a lance for a bolt. */
export function walls(add, h) {
  // Made flat, pointing to z; the hand is under its middle
  const at = (g, o) => add(move(stretch(g, 1.28, 1.28, 1), h[0], h[1] + 0.06, h[2]), o), BRASS = { ramp: 'brass', mat: MAT.gold }, rod = (p, q, r, seg = 5) => tube([p, q], r, { seg })
  const beam = (x, y, z, w, tall, long, o) => at(move(box(w, tall, long), x, y, z), o)
  const cog = (r, n, deep) => Array.from({ length: n * 4 }, (_, i) => { const a = ((i + 0.5) / (n * 4)) * TAU, q = i % 4 < 2 ? r : r * deep; return [cos(a) * q, sin(a) * q] })
  beam(0, 0, 0.12, 0.07, 0.066, 0.74, WOOD)
  beam(0, -0.06, -0.19, 0.05, 0.11, 0.14, WOOD) // the butt, shod with steel
  beam(0, -0.06, -0.265, 0.058, 0.118, 0.014, STEEL)
  beam(0, -0.055, 0, 0.034, 0.1, 0.05, LEATHER) // where it is held
  for (const z of [-0.14, -0.06, 0.2, 0.36]) { beam(0, 0, z, 0.084, 0.08, 0.026, BRASS); for (const s of [-1, 1]) at(move(ball(0.007, 0.007, 0.007, { seg: 5, rows: 3 }), s * 0.043, 0.022, z), { ...STEEL, line: 0 }) }
  // The wall it is named after: battlements of stone on both sides of the groove
  for (const s of [-1, 1]) {
    beam(s * 0.034, 0.042, 0.1, 0.018, 0.022, 0.42, { ramp: 'stone', mat: MAT.stone })
    for (let i = 0; i < 6; i++) beam(s * 0.034, 0.064, -0.09 + i * 0.076, 0.02, 0.026, 0.038, { ramp: 'stone', mat: MAT.stone, line: 0.6 })
    for (const z of [0.06, 0.1, 0.14]) beam(s * 0.0355, -0.002, z, 0.004, 0.034, 0.018, alive('fire', 0)) // the furnace, behind its bars
  }
  // Its arms, thick, banded, bent back by the string
  const arm = (k) => [k * 0.44, 0.03 + 0.05 * k * k, 0.44 - 0.17 * k * k]
  for (const s of [-1, 1]) {
    at(tube([0, 0.25, 0.5, 0.75, 1].map(k => arm(s * k)), [0.05, 0.048, 0.042, 0.034, 0.024], { seg: 7 }), WOOD)
    at(tube([0.06, 0.3, 0.55, 0.8].map(k => { const [x, y, z] = arm(s * k); return [x, y, z + 0.04 - 0.012 * k] }), [0.018, 0.017, 0.014, 0.01], { seg: 5 }), STEEL) // a spring of steel along them
    for (const k of [0.16, 0.36, 0.56, 0.76]) at(tube([arm(s * k), arm(s * (k + 0.045))], 0.058 - 0.022 * k, { seg: 7, caps: false }), { ...BRASS, line: 0.6 })
    for (const k of [0.27, 0.47, 0.67]) { const [x, y, z] = arm(s * k); at(move(turn(solid([[0, 0.014], [0.055, 0]], 4), 'x', PI / 2), x, y, z + 0.035), IRON) } // spikes ahead
    // The wheel at its end, where the cable goes round
    const [x, y, z] = arm(s)
    at(move(turn(ringOf(0.03, 0.011, 10), 'z', 0), x, y + 0.002, z), IRON)
    at(move(ball(0.014, 0.02, 0.014, { seg: 6, rows: 4 }), x, y, z), BRASS)
    at(aim(solid([[0, 0.018], [0.09, 0]], 5), [s, 0.35, 0.5], [x + s * 0.02, y, z]), IRON)
    for (const dy of [-0.006, 0.014]) at(rod([x, y + dy, z - 0.02], [0, 0.045 + dy * 0.5, 0.02], 0.005, 4), { ramp: 'bone', line: 0.4 })
    // The gears that wind it, one in the teeth of the other, and the crank
    for (const [r, n, dy, dz, look] of [[0.088, 9, 0, 0.02, IRON], [0.046, 7, 0.012, 0.145, BRASS], [0.034, 6, -0.03, -0.085, STEEL]]) at(move(turn(prism(cog(r, n, 0.78), 0.024), 'y', PI / 2), s * 0.062, dy, dz), { ...look, line: 0.7 })
    at(move(turn(turn(ringOf(0.05, 0.007, 12), 'z', PI / 2), 'y', 0), s * 0.077, 0, 0.02), BRASS)
    at(move(ball(0.016, 0.022, 0.022, { seg: 7, rows: 4 }), s * 0.082, 0, 0.02), alive('fire', 0.5))
  }
  at(tube([[0.085, 0, 0.02], [0.125, 0, 0.02], [0.125, -0.055, -0.01], [0.165, -0.055, -0.01]], 0.009, { seg: 6 }), IRON)
  // The bolt: as long as a lance, its point red hot
  shaft((g, o) => at(g, o), [0, 0.064, -0.1], [0, 0, 1], 0.76, { wood: { ramp: 'leather', mat: MAT.wood }, head: STEEL, ramp: 'fire', wide: 0.046, r: 0.016 })
}
