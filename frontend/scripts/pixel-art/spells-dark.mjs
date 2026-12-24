// The spells of the dark side. Each one is a scene: the place behind, the magic with its own light,
// a dark silhouette in front, and somebody who is not taking it the way it was meant.
import { C, R, any, air, arch, banner, beam, blob, bolt, both, box, bricks, but, candle, chain, column, cross, deadTree, ell, fire, glass, hex, hills, moon, motes, noise, poly, puffs, ramp, rays, ring, runeRing, sparks, spell, star, stars, stroke, tombstone } from './spell-kit.mjs'
import { bat, bead, cat, dog, fowl, frog, goat, goblin, lizard, owl, parrot, rat, worm, INK } from './critters.mjs'

/** A skull seen from the front; glow: the colour of the light in its sockets. */
function skull(p, x, y, r, { colors = C.bone, glow = null, light = 0.08, jaw = true, drop = [1, 3] } = {}) {
  p.add({ shape: any(ell(x, y, r, r * 0.95), jaw ? box(x - r * 0.56, y + r * 0.5, x + r * 0.56, y + r * 1.34) : () => false), colors, round: r, light, ...(drop && { drop }) })
  for (const k of [-1, 1]) {
    p.paint(ell(x + k * r * 0.42, y + r * 0.1, r * 0.31, r * 0.33), '#0a0608')
    if (glow) p.paint(ell(x + k * r * 0.42, y + r * 0.14, r * 0.15, r * 0.16), glow).glow(x + k * r * 0.42, y + r * 0.14, r * 0.9, glow, 0.55)
  }
  p.paint(poly([[x, y + r * 0.34], [x + r * 0.16, y + r * 0.66], [x - r * 0.16, y + r * 0.66]]), '#1c1010')
  if (jaw) for (const k of [-0.32, 0, 0.32]) p.hair([[x + r * k, y + r * 0.9], [x + r * k, y + r * 1.28]], '#2a1c1a')
}

/** A hand of bare bones: the wrist at x, y and the fingers toward the angle a. */
function claw(p, x, y, a, k = 1, { colors = C.bone, curl = 0.5, light = 0.14 } = {}) {
  const at = (d, side) => [x + Math.cos(a) * d * k - Math.sin(a) * side * k, y + Math.sin(a) * d * k + Math.cos(a) * side * k]
  p.add({ shape: blob([at(-0.6, -1.8), at(2.6, -2.6), at(3.6, 0), at(2.6, 2.6), at(-0.6, 1.8)]), colors, round: 2 * k, light })
  for (const [side, spread] of [[-1.9, -3.2], [-0.6, -1], [0.8, 1.2], [2, 3.4]]) {
    const knee = at(6, side + spread * 0.55), tip = at(8.6 - curl, side + spread * 0.55 - side * curl)
    p.add({ shape: stroke([[...at(3, side), 0.95 * k], [...knee, 0.75 * k]]), colors, round: 1.1, light: light + 0.04, shadow: 0.4 })
    p.add({ shape: stroke([[...knee, 0.8 * k], [...tip, 0.42 * k]]), colors, round: 1, light: light + 0.1, shadow: 0.4 })
    p.speck(...knee, '#3a2c28')
  }
  p.add({ shape: stroke([[...at(1, 2), 1 * k], [...at(3.4, 4.6), 0.75 * k], [...at(5.6, 4.2), 0.45 * k]]), colors, round: 1, light })
}

export const SPELLS_DARK = {
  // Everything signed; nothing read
  41: () => spell({
    place: air(R.hell, 0.04, 0.4, { seed: 101, wave: 0.4 }),
    back: (p) => {
      p.glow(32, 24, 30, '#c83818', 0.3)
      // The other party, waiting
      p.add({ shape: any(blob([[32, 6], [42, 10], [45, 20], [40, 28], [52, 34], [58, 48], [60, 66], [4, 66], [6, 48], [12, 34], [24, 28], [19, 20], [22, 10]]), poly([[23, 13], [13, 9], [10, -1], [17, 5], [27, 8]]), poly([[41, 13], [51, 9], [54, -1], [47, 5], [37, 8]])), colors: R.void, flat: 0.16, shadow: 0 })
      for (const k of [-1, 1]) p.paint(poly([[32 + k * 9, 13], [32 + k * 2.6, 17], [32 + k * 7, 18]]), '#ffc030').glow(32 + k * 6, 16, 8, '#ff9020', 0.6)
      p.add({ shape: box(0, 66, 64, 90), colors: R.wood, round: 1, light: -0.14, shadow: 0, relief: (x, y) => ((y % 7) < 0.8 ? -1.4 : noise(x / 7, y / 1.5, 3)) })
    },
    light: [[30, 44, 30, 0.2, '#ff8a3a', 0.25]],
    mid: (p) => {
      // The contract, with its rolled ends
      p.add({ shape: poly([[18, 23], [46, 21], [48, 62], [20, 64]]), colors: C.bone, round: 3, light: 0.12, drop: [2, 4], relief: (x, y) => noise(x / 6, y / 9, 7) * 1.6 })
      for (const [y, x1, x2] of [[21.6, 15, 48], [63, 18, 51]]) {
        p.add({ shape: stroke([[x1 + 2, y + 0.6, 3], [x2 - 2, y - 0.8, 3]]), colors: C.bone, round: 3, light: 0.04, drop: [1, 3] })
        for (const x of [x1 + 1, x2 - 1]) p.add({ shape: ell(x, y - (x === x1 + 1 ? -0.4 : 0.6), 1.8, 3), colors: C.leather, round: 2, light: 0.06 })
      }
      p.add({ shape: cross(32.4, 25, 2.4, 6, 0.6), colors: C.blood, round: 1, light: 0.1, shadow: 0 })
      // The clauses, each smaller than the one before
      for (let i = 0; i < 3; i++) for (let x = 22; x < 43; x += 5.4) p.path([[x + noise(x, i, 2), 33 + i * 3.4], [x + 3.6 + noise(i, x, 3), 33 + i * 3.4]], '#2a1420')
      for (let i = 0; i < 4; i++) for (let x = 22; x < 44; x += 2.6) p.hair([[x, 44 + i * 1.8], [x + 1.4 + noise(x, i, 5), 44 + i * 1.8]], '#4a2e30')
      for (let i = 0; i < 3; i++) for (let x = 23; x < 45; x += 1.4) if (noise(x, i, 8) > 0.3) p.speck(x, 51.6 + i * 1.2, '#6a4a3a')
      p.path([[24, 58.6], [27, 55.6], [28, 59.4], [31, 55], [32.6, 58.4], [36, 56.6], [39, 58]], '#8a0c10').hair([[23, 60.6], [40, 59.4]], '#5a3a2a')
      // The seal and its ribbons
      for (const k of [-1, 1]) p.add({ shape: poly([[43 + k, 58], [43 + k * 4.6, 70], [43 + k * 1.6, 67.6]]), colors: C.blood, round: 1.4, light: 0.06 })
      p.add({ shape: ell(43, 57.6, 4.4, 4.2), colors: C.crimson, round: 3.4, light: 0.14, relief: (x, y) => noise(x, y, 4) * 1.4, drop: [1, 3] })
      p.paint(star(43, 57.6, 2.6, 0.4), '#3a0608')
      // The quill, still dripping
      p.add({ shape: blob([[43, 50], [44, 42], [49, 34], [56, 26], [63, 23], [62, 30], [59, 32], [61, 34], [56, 40], [57, 42], [50, 47]]), colors: C.white, round: 3, light: 0.12, drop: [2, 4] })
      for (let i = 0; i < 6; i++) p.hair([[45.4 + i * 2.6, 46 - i * 3.6], [45 + i * 2.6 - 1.4, 40 - i * 3.4]], '#8a86a0').hair([[45.4 + i * 2.6, 46 - i * 3.6], [50 + i * 2.6, 44 - i * 3.6]], '#8a86a0')
      p.add({ shape: stroke([[38.8, 58.4, 0.5], [44, 50, 0.9], [62, 24, 0.35]]), colors: C.brass, round: 1, light: 0.2 })
      p.paint(poly([[38.6, 58.8], [42, 52.4], [44.4, 54]]), '#8a0c10').paint(ell(38.4, 60.8, 1, 1.4), '#c01c20')
    },
    fx: (p) => {
      motes(p, 30, 2, 4, 62, 60, '#ff9a34', { seed: 103, tail: [0.4, -1.8] })
      p.glow(38, 60, 6, '#ff3020', 0.6)
    },
    front: (p) => {
      for (const [x, h] of [[58, 20], [52.6, 12]]) candle(p, x, 68, h, { colors: C.night, w: 2 })
      p.add({ shape: ell(56, 69.4, 8, 2), colors: C.iron, round: 2, light: 0.1 })
    },
    rim: [40, 36, '#e87838'],
    critter: (p) => {
      // Somebody finally reads the fine print
      goblin(p, 10, 63, { s: 1.12, colors: C.violet, cloth: C.night, imp: true, mouth: 'o' })
      p.add({ shape: stroke([[16, 54.6, 1.1], [20.6, 50.4, 1.1]]), colors: C.leather, round: 1.4, light: 0.18 })
      p.add({ shape: ell(25, 46.6, 6.4, 6.2), colors: C.brass, round: 2.4, light: 0.2, drop: [1, 3] })
      p.add({ shape: ell(25, 46.6, 4.8, 4.6), colors: C.ice, flat: 0.66, shadow: 0 })
      // What the glass shows, grown large
      p.path([[21.4, 45], [24, 45]], '#2a1420').path([[25.4, 45], [28.4, 45]], '#2a1420').path([[22, 48.4], [25.6, 48.4]], '#8a0c10').path([[26.8, 48.4], [28, 48.4]], '#8a0c10')
      p.hair([[22, 43.4], [23.6, 42.4]], '#ffffff')
    },
  }),

  // A handshake that does not warm up
  42: () => spell({
    place: (p) => { air(R.frost, 0.08, 0.55, { seed: 107 })(p); stars(p, 16, 5, 30) },
    back: (p) => {
      moon(p, 46, 13, 5, ramp('#5a7c90', '#9ac0cc', '#e4f8f8'))
      hills(p, 52, 14, R.frost, { seed: 61, light: -0.12, sx: 9, peaks: true })
      hills(p, 62, 6, R.night, { seed: 63, light: -0.06 })
      for (const [x, w, h] of [[10, 2.4, 16], [16, 1.6, 9], [22, 2, 12], [29, 1.2, 6], [52, 1.6, 8], [58, 2.6, 18], [3, 1.4, 8]]) p.add({ shape: poly([[x - w, -1], [x + w, -1], [x, h]]), colors: C.ice, round: 2, light: -0.14, shadow: 0.2 })
    },
    light: [[32, 31, 26, 0.24, '#8ee0ff', 0.35]],
    aura: (p) => {
      p.glow(31, 31, 17, '#d8fbff', 0.6)
      for (const [r, c] of [[14, '#9ae0f0'], [20, '#5890a8']]) p.each(ring(31, 31, r, r * 0.8, 0.8), (x, y, i) => { if (noise(x / 3, y / 3, 9) > 0.45) p.fixed[i] = hex(c) })
    },
    mid: (p) => {
      // Ice grows out of the grip, behind it
      for (const [x, y, dx, dy, w] of [[29, 28, -4, -15, 3], [36, 28, 4, -13, 2.6], [27, 37, -6, 11, 2.6], [35, 36, 2, 14, 3], [23, 28, -10, -7, 2], [41, 33, 8, 9, 1.8]]) {
        p.add({ shape: poly([[x - w * 0.7, y], [x + dx, y + dy], [x + w * 0.7, y]]), colors: C.ice, round: 2, light: 0.02, drop: [1, 2] })
        p.hair([[x, y], [x + dx * 0.9, y + dy * 0.9]], '#e4fbff')
      }
      // The living arm
      p.add({ shape: stroke([[-6, 43, 8], [12, 35, 5.6]]), colors: C.blue, round: 6, drop: [1, 3], relief: (x, y) => noise(x / 6, y / 2, 3) * 2 })
      p.add({ shape: stroke([[9.6, 36.4, 6.2], [14, 34.4, 6]]), colors: C.leather, round: 4, light: 0.06 })
      p.add({ shape: stroke([[14, 34.2, 4.6], [24, 32.6, 3.8]]), colors: C.steel, round: 4, light: 0.04, relief: (x) => (x % 3.4 < 0.7 ? -1.4 : 0) })
      p.add({ shape: blob([[23, 27], [31, 27.6], [35, 31], [34, 36.6], [27, 38], [22.6, 35]]), colors: C.steel, round: 4, light: 0.1, drop: [1, 3] })
      // The dead one, closing on it
      for (const [y1, y2, r] of [[19, 27.6, 2], [26, 33, 1.6]]) p.add({ shape: stroke([[70, y1, r], [42, y2, r * 0.78]]), colors: C.bone, round: r, light: 0.08, drop: [1, 3] })
      p.add({ shape: ell(41.6, 29, 2.6, 4.4), colors: C.bone, round: 2.4, light: 0.04 })
      p.add({ shape: stroke([[70, 23, 8], [54, 25, 4.6]]), colors: C.night, round: 5, light: 0.1, relief: (x, y) => noise(x / 5, y / 2, 6) * 2.6, drop: [1, 4] })
      p.add({ shape: blob([[40, 25], [35, 23.6], [29, 26], [30, 29], [36, 29.6], [42, 32]]), colors: C.bone, round: 2.6, light: 0.16 })
      for (const [y, x, up] of [[27.6, 24.6, 3], [30.8, 23.4, 1.4], [34, 24.4, 0]]) {
        p.add({ shape: stroke([[36, y - 0.6, 1.2], [30, y - up * 0.35, 1.05]]), colors: C.bone, round: 1.3, light: 0.14, shadow: 0.6 })
        p.add({ shape: stroke([[30, y - up * 0.35, 1.05], [x, y + 1.8 - up * 0.3, 0.55]]), colors: C.bone, round: 1.2, light: 0.22, shadow: 0.6 })
        p.speck(30, y - up * 0.35, '#3a2c28')
      }
      p.add({ shape: stroke([[38, 33, 1.3], [33, 39, 1.1], [27.6, 38.6, 0.6]]), colors: C.bone, round: 1.3, light: 0.1 })
      // Frost takes the steel
      p.stain(both(box(19, 24, 33, 40), (x, y) => noise(x / 2.4, y / 2.4, 12) > 0.45), C.ice, 0.04)
      for (const [x, y, len] of [[14, 39, 7], [19, 37.4, 5], [28, 38, 6], [52, 30, 5]]) p.add({ shape: poly([[x - 1.2, y - 1], [x + 1.2, y - 1], [x, y + len]]), colors: C.ice, round: 1.4, light: 0.14, shadow: 0.2 })
    },
    fx: (p) => {
      motes(p, 34, 2, 4, 62, 62, '#e8fcff', { seed: 109, plus: true })
      for (const [x, y] of [[33, 14], [30, 50], [46, 42]]) p.paint(star(x, y, 3.4, 0.2), '#ffffff').glow(x, y, 8, '#8ee0ff', 0.6)
      p.path([[3, 30], [9, 28], [14, 30], [19, 27]], '#8cc8d8').path([[44, 56], [50, 54], [56, 56], [62, 53]], '#8cc8d8')
    },
    front: (p) => {
      for (const [x, h, lean] of [[57, 24, -2], [62, 34, 1], [51, 13, -3]]) p.add({ shape: poly([[x - 4, 72], [x + lean, 72 - h], [x + 4, 72]]), colors: C.ice, round: 3, light: -0.04, relief: (a) => (a - x > 0 ? -1 : 1) })
      puffs(p, [[46, 74, 6], [58, 73, 7], [20, 77, 7], [34, 78, 6]], R.frost, { light: 0.2, seed: 17 })
    },
    rim: [31, 24, '#c8f4ff'],
    critter: (p) => {
      // The rat that asked for something cold
      rat(p, 11, 64.2, { s: 0.94, up: true })
      const cube = box(3, 50, 18, 66)
      p.paint(but(cube, box(4, 51, 17, 65)), '#b8ecf8')
      p.paint(both(box(4, 51, 17, 65), (x, y) => (Math.floor(x * 2) + Math.floor(y * 2) * 2) % 9 === 0), '#8ecce0')
      p.add({ shape: poly([[3, 50], [7, 46.4], [22, 46.4], [18, 50]]), colors: C.ice, round: 1.4, light: 0.24 })
      p.add({ shape: poly([[18, 50], [22, 46.4], [22, 62.4], [18, 66]]), colors: C.ice, round: 1.4, light: -0.06 })
      p.path([[5, 53], [5, 59]], '#ffffff').path([[6.6, 53], [9.4, 53]], '#ffffff')
    },
  }),

  // Life goes from one side to the other, minus the fee
  43: () => spell({
    place: (p) => bricks(p, box(0, 0, 64, 90), R.void, { bw: 12, bh: 7, light: -0.08, seed: 33 }),
    back: (p) => {
      p.add({ shape: arch(14, 24, 13, 62), colors: R.night, round: 2, light: -0.16, shadow: 0.4 })
      glass(p, 52, 18, 7, 44, ['#5a0c14', '#7a1420', '#3a0c2a', '#8a2418'])
      p.add({ shape: box(0, 66, 64, 90), colors: R.stone, round: 1, light: -0.2, shadow: 0 })
    },
    light: [[14, 36, 20, 0.14, '#c03028', 0.3], [46, 46, 24, 0.22, '#ff4a30', 0.3]],
    mid: (p) => {
      // The one being drained, going grey
      p.add({ shape: blob([[4, 40], [20, 38], [27, 46], [28, 70], [-2, 70], [-1, 46]]), colors: C.blue, round: 7, light: -0.12, drop: [1, 3] })
      p.add({ shape: ell(13, 30, 6.6, 7.6), colors: C.ash, round: 6, light: 0.04, drop: [1, 3] })
      p.add({ shape: both(ell(12.4, 27.4, 8, 8), (x, y) => y < 27), colors: C.iron, round: 6, light: 0.18 })
      p.add({ shape: box(4, 26, 21.6, 28.4), colors: C.iron, round: 1.4, light: 0.3 })
      for (const k of [-2.6, 2.4]) { p.paint(ell(13.6 + k, 30.6, 1.3, 1.1), '#e8e4e0'); p.speck(13.6 + k, 30.6, INK) }
      p.hair([[9, 28.8], [12.4, 29.6]], INK).hair([[18, 28.8], [15, 29.6]], INK)
      p.paint(ell(14.6, 35.4, 1.8, 2.2), '#1a0a10')
      p.add({ shape: stroke([[10, 46, 3], [8, 58, 2.6], [12, 64, 2.2]]), colors: C.steel, round: 3, light: -0.08 })
      // The stream of life
      const flow = [[18, 45], [26, 40], [30, 30], [38, 26], [45, 31], [46, 39], [46, 45]]
      p.add({ shape: stroke(flow.map(([x, y], i) => [x, y, 1.6 + Math.sin(i * 1.7) * 0.5 + i * 0.12])), colors: C.crimson, round: 2.4, light: 0.24, shadow: 0.3 })
      p.path(flow, '#ff8a70')
      p.path(flow.map(([x, y], i) => [x + (i % 2 ? 1.6 : -1.4), y + 1.6]), '#d8302a')
      // The skull cup
      p.add({ shape: poly([[40, 60], [52, 60], [49, 65], [52, 68], [40, 68], [43, 65]]), colors: C.brass, round: 2.4, light: 0.04, drop: [1, 3] })
      skull(p, 46, 52, 8, { light: 0.04, jaw: false, glow: '#ff3020' })
      p.add({ shape: ell(46, 45.4, 8.6, 2.6), colors: C.brass, round: 2, light: 0.2 })
      p.add({ shape: ell(46, 45, 6.8, 1.7), colors: C.crimson, round: 1.6, light: 0.24, shadow: 0 })
      p.add({ shape: ell(46, 58.6, 4, 2), colors: C.brass, round: 2, light: 0.1 })
      // A bony hand lifts it
      p.add({ shape: stroke([[68, 70, 4], [56, 66, 2.2]]), colors: C.bone, round: 2.4, light: -0.04 })
      claw(p, 56, 66, Math.PI * 1.06, 0.94, { curl: 2.2, light: 0.04 })
      p.add({ shape: stroke([[70, 74, 8], [60, 69, 4.4]]), colors: C.night, round: 5, light: 0.04, relief: (x, y) => noise(x / 4, y / 2, 3) * 2 })
    },
    fx: (p) => {
      for (const [x, y, r] of [[23, 36, 1], [34, 22, 0.8], [42, 22, 1.1], [52, 34, 0.7], [27, 48, 0.9], [40, 41, 0.7]]) p.paint(ell(x, y, r, r * 1.5), '#e83c30').speck(x - 0.4, y - 0.8, '#ffb4a0')
      p.glow(46, 45, 11, '#ff5038', 0.7).glow(30, 30, 10, '#ff3a28', 0.4).glow(18, 44, 8, '#ff5038', 0.6)
      motes(p, 14, 18, 14, 54, 48, '#ff7a60', { seed: 111 })
    },
    front: (p) => {
      for (const [x, h] of [[4, 14], [60, 10]]) candle(p, x, 74, h, { colors: C.blood, w: 2 })
    },
    rim: [34, 30, '#e85040'],
    critter: (p) => {
      // A very small guest, a very long straw
      bat(p, 27, 16, { s: 1.32, straw: [31.4, 31] })
    },
  }),

  // Somebody remembers a pot left on the fire
  44: () => spell({
    place: air(R.void, 0.04, 0.44, { seed: 113, wave: 0.6, sx: 9, sy: 7 }),
    back: (p) => {
      for (const [x, y, c] of [[8, 58, '#c878ff'], [56, 8, '#c878ff'], [59, 54, '#8ae06a'], [30, 6, '#c878ff']]) for (const k of [-1.6, 1.6]) p.paint(ell(x + k, y, 0.9, 0.6), c).glow(x + k, y, 3, c, 0.5)
      for (const [pts, seed] of [[[[66, 72, 5], [52, 62, 3.4], [50, 52, 2], [55, 48, 0.8]], 3], [[[-4, 72, 4], [10, 66, 3], [16, 70, 1.6], [20, 66, 0.6]], 5], [[[66, 4, 4], [54, 2, 2.4], [48, 7, 1.2], [50, 11, 0.5]], 7]]) p.add({ shape: stroke(pts), colors: R.void, round: 4, light: 0.06, relief: (a, b) => noise(a, b, seed) * 1.2 })
    },
    light: [[44, 38, 24, 0.2, '#b060e8', 0.3]],
    mid: (p) => {
      // The mouth of the deep
      p.add({ shape: blob([[66, 12], [46, 18], [33, 32], [34, 39], [44, 44], [42, 46], [36, 46], [40, 56], [52, 62], [66, 60]]), colors: R.void, round: 9, light: 0.04, relief: (x, y) => noise(x / 5, y / 5, 11) * 2, drop: [2, 3] })
      p.add({ shape: blob([[34, 35], [42, 27], [50, 25], [62, 28], [66, 40], [62, 52], [50, 56], [42, 49], [36, 43]]), colors: C.black, flat: 0.1, shadow: 0 })
      for (const [x, y, dx, dy] of [[39, 31, 0, 6], [44, 27.6, 0.4, 7], [49.6, 26, 0, 5.4], [55, 27, -0.4, 6.4], [40, 46, 0.6, -5], [45, 51, 0.4, -6.4], [51, 53.6, 0, -5.4], [57, 53, -0.4, -6]]) p.add({ shape: poly([[x - 2.2, y], [x + dx, y + dy], [x + 2.2, y]]), colors: C.bone, round: 1.8, light: 0.06 })
      p.add({ shape: blob([[60, 44], [52, 42], [44, 42], [40, 39.4], [42, 37], [50, 36], [60, 37], [66, 41]]), colors: C.plum, round: 3.4, light: 0.14, relief: (x, y) => noise(x, y, 4) })
      p.hair([[44, 39.6], [52, 39], [60, 40]], '#3a0c28')
      p.add({ shape: stroke([[64, 27, 4], [50, 21.4, 3.4], [39, 27, 2.6], [32.6, 35, 1.4]]), colors: C.violet, round: 3.4, light: 0.1, drop: [1, 3] })
      p.add({ shape: stroke([[64, 55, 4.4], [50, 58.6, 3.6], [40, 52, 2.6], [32.6, 40, 1.2]]), colors: C.violet, round: 3.4, light: -0.04 })
      p.add({ shape: ell(52, 14, 3.4, 2.4), colors: C.bone, round: 2, light: -0.1 }).paint(ell(52, 14, 1.2, 1.6), '#e8c040').speck(52, 14, INK)
      // The listener
      p.add({ shape: blob([[4, 50], [20, 48], [27, 57], [28, 72], [-4, 72], [-3, 57]]), colors: C.steel, round: 7, light: -0.12, drop: [1, 3] })
      p.add({ shape: ell(15, 40, 7.4, 8.4), colors: C.tan, round: 7, light: -0.02, drop: [1, 3] })
      p.add({ shape: blob([[7, 38], [8, 32], [14, 30], [21, 32], [23, 36], [18, 34.4], [13, 36], [11, 42], [8, 45]]), colors: C.brown, round: 3, light: 0.08 })
      p.add({ shape: ell(20.4, 41, 2.4, 3), colors: C.blush, round: 2, light: 0.04 })
      p.hair([[20.4, 39.6], [21.4, 41], [20.2, 42.4]], '#7a3a30')
      for (const [x, y] of [[10.4, 39.6], [15.4, 39.6]]) { bead(p, x, y, 1.7, { white: true, look: [0.3, -0.5] }) }
      p.hair([[8.4, 36.6], [11.6, 36]], INK).hair([[13.8, 36], [17, 37]], INK).hair([[11.4, 45.4], [14.6, 45.4]], '#4a1a14')
    },
    fx: (p) => {
      for (const [r, c] of [[4, '#e4c8ff'], [7, '#b080e8'], [10, '#7a4cb0']]) p.each(ring(33, 40, r, r, 0.8), (x, y, i) => { if (x < 33 - r * 0.45) p.fixed[i] = hex(c) })
      motes(p, 20, 20, 24, 40, 60, '#d8a8ff', { seed: 117, plus: true })
    },
    rim: [40, 36, '#b070e0'],
    critter: (p) => {
      // Did it leave something on the fire?
      for (const [x, y, r] of [[13, 29, 1.2], [10.6, 26, 1.8]]) p.add({ shape: ell(x, y, r, r), colors: C.white, round: r, light: 0.1, shadow: 0 })
      p.add({ shape: any(ell(14, 14, 11.4, 9), ell(8, 18, 6, 5), ell(21, 18, 6, 5), ell(14, 9, 7.4, 5)), colors: C.white, round: 3, light: 0.16, drop: [1, 3] })
      fire(p, 14, 23.6, 5, 'fire', { w: 4.6, glow: false })
      p.add({ shape: blob([[7.4, 12], [20.6, 12], [19.8, 17], [17, 19.4], [11, 19.4], [8.2, 17]]), colors: C.iron, round: 4, light: 0.06 })
      for (const s of [-1, 1]) p.add({ shape: ring(14 + s * 7.6, 14.6, 2, 2, 0.9), colors: C.iron, round: 1, light: 0.24 })
      p.add({ shape: stroke([[6.8, 12, 0.9], [21.2, 12, 0.9]]), colors: C.iron, round: 1, light: 0.3 })
      // Boiling over, and the lid gives up
      p.add({ shape: any(ell(10, 11, 2.2, 1.8), ell(13.6, 10, 2.6, 2.2), ell(17.4, 11, 2.4, 1.8), stroke([[18.6, 11.6, 1], [19.6, 16, 0.8], [19.4, 18.4, 0.4]]), stroke([[9.6, 11.6, 0.9], [9, 15, 0.5]])), colors: C.ice, round: 2, light: 0.2, shadow: 0.3 })
      p.add({ shape: stroke([[9.4, 9, 0.8], [18.6, 5.6, 0.8]]), colors: C.iron, round: 1.2, light: 0.24, drop: [1, 1] })
      p.add({ shape: ell(13.6, 6, 1.4, 1.2), colors: C.leather, round: 1.2, light: 0.16 })
      for (const x of [5.6, 22.4]) p.hair([[x, 9], [x + 0.8, 7], [x, 5.4]], '#8a8890')
    },
  }),

  // Until death, and past it
  45: () => spell({
    place: air(R.void, 0.04, 0.42, { seed: 119, wave: 0.3 }),
    back: (p) => {
      bricks(p, box(0, 0, 64, 90), R.void, { bw: 15, bh: 9, light: -0.14, seed: 35 })
      p.glow(32, 34, 26, '#a02858', 0.3)
      runeRing(p, 32, 34, 25, 25, '#c03860', '#60203c', { signs: 18 })
      runeRing(p, 32, 34, 18, 18, '#702848', '#401830', { signs: 9 })
    },
    light: [[32, 36, 24, 0.24, '#ff4060', 0.25]],
    aura: (p) => p.glow(32, 36, 14, '#ff5068', 0.75),
    mid: (p) => {
      // The living hand, from the left
      p.add({ shape: stroke([[-6, 20, 8], [14, 30, 5]]), colors: C.blue, round: 6, drop: [1, 3], relief: (x, y) => noise(x / 6, y / 2, 5) * 2 })
      p.add({ shape: stroke([[12, 29, 4.4], [21, 34, 3.4]]), colors: C.tan, round: 4, light: 0.04 })
      p.add({ shape: blob([[19, 31], [26, 32], [30, 37], [27, 41.6], [21, 40], [18.6, 35]]), colors: C.tan, round: 4, light: 0.06, drop: [1, 3] })
      for (const [x1, y1, x2, y2] of [[27, 33.4, 34, 37], [28, 36.4, 34.6, 41], [26.6, 39.4, 32, 44.6]]) p.add({ shape: stroke([[x1, y1, 1.6], [x2, y2, 1.1]]), colors: C.tan, round: 1.6, light: 0.1, shadow: 0.6 })
      p.add({ shape: stroke([[22, 31.6, 1.8], [27, 28.4, 1.5], [31, 30, 1]]), colors: C.tan, round: 1.8, light: 0.14 })
      // The dead one, from the right
      p.add({ shape: stroke([[70, 52, 8], [50, 42, 5]]), colors: C.moss, round: 6, light: -0.06, drop: [1, 3], relief: (x, y) => noise(x / 3, y / 3, 8) * 3 })
      p.add({ shape: stroke([[52, 43, 4], [43, 38.6, 3]]), colors: C.corpse, round: 4, light: 0.02, relief: (x, y) => noise(x / 1.6, y / 1.6, 2) * 1.6 })
      p.add({ shape: blob([[45, 35], [38, 33], [33, 36], [36, 41.6], [42, 43], [46, 40]]), colors: C.corpse, round: 4, light: 0.06, drop: [1, 3] })
      for (const [x1, y1, x2, y2] of [[36, 34.6, 29, 34.4], [35.6, 38, 28.6, 38.6]]) p.add({ shape: stroke([[x1, y1, 1.5], [x2, y2, 0.9]]), colors: C.corpse, round: 1.4, light: 0.14, shadow: 0.6 })
      for (const [x, y] of [[29, 34.4], [28.6, 38.6]]) p.speck(x - 0.4, y, '#e8d8a0')
      // The chain that binds both wrists
      chain(p, 14, 24, 21, 42, C.crimson, { r: 2.8, light: 0.22 })
      chain(p, 50, 32, 43, 48, C.crimson, { r: 2.8, light: 0.22 })
      chain(p, 20, 43, 44, 49, C.crimson, { r: 2.4, light: 0.16 })
      p.add({ shape: ell(32, 49.6, 4, 4.4), colors: C.iron, round: 3, light: 0.14, drop: [1, 3] })
      p.paint(any(ell(32, 48.8, 1.4, 1.4), box(31.4, 49, 32.6, 52.4)), '#ff5068')
    },
    fx: (p) => {
      sparks(p, 32, 36, 16, 7, 14, { colors: ['#a02040', '#ff5070', '#ffd0d8'], seed: 9, len: 2.6 })
      p.paint(star(31.6, 36, 4.4, 0.24), '#ffe4e8').glow(32, 36, 9, '#ff7088', 0.8)
      motes(p, 18, 8, 12, 56, 56, '#ff6078', { seed: 121 })
    },
    rim: [32, 34, '#f06078'],
    critter: (p) => {
      // Not what either rat had in mind
      rat(p, 17, 63, { d: -1, s: 1.06 })
      rat(p, 47, 63, { d: 1, s: 1.06, colors: ramp('#0c0807', '#2a1c14', '#4a3222', '#6e4c30', '#946c44', '#b89464') })
      p.add({ shape: stroke([[28, 58, 0.7], [32, 56.4, 0.8], [36, 58.4, 0.7]]), colors: C.blush, round: 1, light: 0.14, shadow: 0.3 })
      p.add({ shape: ell(32, 56.6, 2.2, 1.9), colors: C.blush, round: 2, light: 0.2 })
      p.hair([[30.6, 55.6], [33.4, 57.6]], '#7a3c38').hair([[30.8, 57.6], [33, 55.6]], '#7a3c38')
      for (const s of [-1, 1]) for (const k of [0, 2.4]) p.hair([[32 + s * 27, 56 + k], [32 + s * 30, 56 + k]], '#d8c8c0')
    },
  }),

  // The crypt left the door open and winter walked out
  46: () => spell({
    place: (p) => { air(R.frost, 0.16, 0.62, { seed: 127, wave: 0.4 })(p) },
    back: (p) => {
      hills(p, 40, 8, R.night, { seed: 71, light: -0.08, sx: 12 })
      // The crypt
      p.add({ shape: any(box(14, 18, 50, 60), poly([[10, 20], [32, 3], [54, 20]])), colors: R.stone, round: 3, light: -0.02, relief: (x, y) => noise(x / 2, y / 2, 15) * 1.6, drop: [2, 3] })
      p.add({ shape: poly([[10, 20], [32, 3], [54, 20], [50, 22], [32, 9], [14, 22]]), colors: R.stone, round: 2, light: 0.14 })
      skull(p, 32, 14, 3.4, { colors: R.stone, light: 0.14, drop: [1, 2] })
      for (const x of [16, 44]) column(p, x + 2, 22, 60, 4, R.stone, { light: 0.04 })
      p.add({ shape: arch(32, 34, 10, 60), colors: R.night, flat: 0.06, shadow: 0.4 })
      for (const [x, h] of [[24, 29], [27, 26], [37, 25], [40, 30], [31, 23]]) p.add({ shape: poly([[x - 1.2, h - 3], [x + 1.2, h - 3], [x, h + 3]]), colors: C.ice, round: 1.4, light: 0.02, shadow: 0 })
    },
    light: [[32, 46, 24, 0.14, '#a8ecff', 0.45]],
    aura: (p) => {
      // What blows out of it
      for (const [y, dir, len, c] of [[34, -1, 30, '#9ad4e4'], [40, 1, 30, '#c8f0f8'], [46, -1, 34, '#e8fcff'], [52, 1, 30, '#9ad4e4'], [30, 1, 22, '#6ca8c0'], [56, -1, 24, '#c8f0f8']]) {
        const pts = Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [32 + dir * t * len, y + Math.sin(t * 5 + y) * 3 * t + (y - 44) * t * 0.6] })
        p.path(pts, c)
        p.path(pts.slice(2, 7).map(([a, b]) => [a, b + 1.4]), c)
      }
      p.glow(32, 44, 16, '#e0faff', 0.6)
    },
    mid: (p) => {
      // Those who were standing near the door
      for (const [x, y, k] of [[10, 44, 1], [56, 46, 0.86]]) {
        p.add({ shape: blob([[x - 7 * k, y + 5 * k], [x + 7 * k, y + 5 * k], [x + 9 * k, y + 22 * k], [x - 9 * k, y + 22 * k]]), colors: C.blue, round: 5, light: -0.06 })
        p.add({ shape: ell(x, y, 4.4 * k, 5 * k), colors: C.ash, round: 4, light: 0.04 })
        p.add({ shape: both(ell(x, y - 1.4 * k, 5.6 * k, 5.6 * k), (a, b) => b < y - 1.4 * k), colors: C.steel, round: 4, light: 0.04, drop: [1, 3] })
        for (const s of [-1.6, 1.6]) p.hair([[x + s - 0.8, y + 0.6], [x + s + 0.8, y + 0.6]], INK)
        p.paint(ell(x, y + 3.4 * k, 1, 1.3), '#20101a')
        p.stain(both(box(x - 10 * k, y - 8, x + 10 * k, y + 24 * k), (a, b) => noise(a / 2.2, b / 2.2, 19) > 0.42), C.ice, -0.02)
        for (const [dx, dy] of [[-6, 4], [-2.6, 6.6], [3, 5.6], [6.6, 4]]) p.add({ shape: poly([[x + dx * k - 1, y + dy * k], [x + dx * k + 1, y + dy * k], [x + dx * k, y + (dy + 4.6) * k]]), colors: C.ice, round: 1.2, light: 0.1, shadow: 0 })
      }
    },
    fx: (p) => {
      motes(p, 70, 2, 2, 62, 66, '#ffffff', { seed: 129, tail: [-1.2, 0.8] })
      motes(p, 22, 4, 4, 60, 60, '#d8f8ff', { seed: 131, plus: true })
    },
    front: (p) => {
      puffs(p, [[2, 70, 8], [14, 73, 8], [27, 76, 7], [40, 75, 8], [62, 70, 8], [52, 76, 7]], ramp('#1c3040', '#34566a', '#5c8494', '#90b4bc', '#c4dcdc', '#eef8f4'), { light: 0.1, seed: 23 })
    },
    rim: [32, 40, '#c0f0ff'],
    critter: (p) => {
      // Somebody made the best of it
      const snow = ramp('#2c4050', '#587484', '#8caab4', '#bcd4d8', '#e4f0f0', '#ffffff')
      p.add({ shape: ell(42, 60, 8.4, 6.6), colors: snow, round: 7, light: 0.1, drop: [1, 3], relief: (a, b) => noise(a / 1.6, b / 1.6, 5) * 1.2 })
      p.add({ shape: ell(42, 50.6, 6, 5), colors: snow, round: 5, light: 0.14, drop: [1, 3], relief: (a, b) => noise(a / 1.6, b / 1.6, 6) })
      for (const y of [48.8, 52.4]) p.paint(ell(42, y, 0.8, 0.8), '#241c20')
      for (const s of [-1, 1]) p.add({ shape: stroke([[42 + s * 5, 50, 0.8], [42 + s * 11, 45.6, 0.7]]), colors: C.bone, round: 1, light: 0.1 }).add({ shape: ell(42 + s * 11.4, 45.2, 1.3, 1.3), colors: C.bone, round: 1.2, light: 0.14 })
      skull(p, 42, 40.6, 5.2, { light: 0.06 })
      p.add({ shape: poly([[42.6, 41.6], [52.6, 43.8], [42.6, 44.2]]), colors: C.fire, round: 1.4, light: 0.04, drop: [1, 2] })
      for (const x of [45, 48]) p.hair([[x, 42.4], [x - 0.4, 43.6]], '#8a3a10')
      p.add({ shape: stroke([[36.4, 45.8, 1.5], [47.4, 45.8, 1.5], [49, 52, 1.1]]), colors: C.crimson, round: 1.6, light: 0.08 })
    },
  }),

  // Get up, there is work
  47: () => spell({
    place: (p) => { air(R.grave, 0.14, 0.54, { seed: 133 })(p); stars(p, 14, 9, 28) },
    back: (p) => {
      moon(p, 48, 17, 9.6, ramp('#5a7a44', '#a8c878', '#e8f8c0'))
      hills(p, 44, 8, R.night, { seed: 73, light: -0.08 })
      deadTree(p, 6, 52, 32, R.night, { seed: 17 })
      for (const [x, y, h, kind] of [[16, 50, 8, 'cross'], [52, 50, 9, 'round'], [60, 54, 7, 'cross']]) tombstone(p, x, y, 3.4, h, R.stone, { kind, light: -0.2, lean: (x - 30) / 200 })
      hills(p, 56, 4, R.grave, { seed: 75, light: -0.26 })
    },
    light: [[32, 56, 28, 0.24, '#7ae050', 0.4]],
    aura: (p) => {
      p.glow(32, 58, 22, '#b4ff80', 0.65)
      for (const [x, s] of [[13, 1], [51, -1], [23, -1]]) p.path(Array.from({ length: 10 }, (_, i) => [x + Math.sin(i * 0.9 + x) * 3 * s, 60 - i * 4.4]), '#64ac48').path(Array.from({ length: 7 }, (_, i) => [x + Math.sin(i * 0.9 + x) * 3 * s + 1.2, 56 - i * 4.4]), '#327a34')
    },
    mid: (p) => {
      p.paint(ell(32, 61, 17, 4), '#050a06')
      // The first one up, arms to the sky
      p.add({ shape: stroke([[32, 62, 2.2], [31, 40, 1.8]]), colors: C.bone, round: 2, light: 0.02, relief: (x, y) => (y % 3 < 0.8 ? -1.2 : 0) })
      for (const [y, w] of [[43, 8], [47, 8.6], [51, 7.4], [55, 6]]) for (const s of [-1, 1]) p.add({ shape: stroke([[31.4, y - 1.4, 1], [31.4 + s * w * 0.72, y - 0.8, 1.15], [31.4 + s * w * 0.8, y + 2, 0.9], [31.4 + s * w * 0.3, y + 2.4, 0.6]]), colors: C.bone, round: 1.2, light: 0.1, drop: [1, 2] })
      for (const s of [-1, 1]) {
        p.add({ shape: stroke([[31 + s * 4, 40, 1.7], [31 + s * 14, 39, 1.3]]), colors: C.bone, round: 1.6, light: 0.08, drop: [1, 3] })
        p.add({ shape: stroke([[31 + s * 14, 39, 1.5], [31 + s * 17, 28, 1.1]]), colors: C.bone, round: 1.5, light: 0.12 })
        p.add({ shape: ell(31 + s * 14, 39, 1.9, 1.9), colors: C.bone, round: 1.6, light: 0.04 })
        claw(p, 31 + s * 17, 28, -Math.PI / 2 + s * 0.25, 0.92, { curl: 0.6 })
      }
      skull(p, 31, 30, 7.6, { glow: '#aaff60', light: 0.1 })
      p.hair([[27, 23.6], [29.4, 26], [28.4, 28]], '#4a3a30')
      // And two more on the way
      for (const [x, y, s] of [[12, 55, 1], [51, 55, -1]]) {
        skull(p, x, y, 4.6, { glow: '#aaff60', light: -0.02 })
        claw(p, x + s * 8, y + 5, -Math.PI / 2 + s * 0.4, 0.8, { curl: 1 })
      }
    },
    fx: (p) => {
      motes(p, 34, 6, 14, 58, 60, '#d4ff90', { seed: 137, tail: [0, -1.6] })
      for (const [x, y, r] of [[20, 50, 2], [44, 46, 1.6], [46, 56, 2.2], [18, 60, 1.4], [39, 38, 1]]) p.paint(blob([[x - r, y], [x, y - r * 0.8], [x + r, y + r * 0.2], [x, y + r]]), '#412819').speck(x - r * 0.4, y - r * 0.4, '#84592f')
    },
    front: (p) => {
      p.add({ shape: (x, y) => y > 63 - Math.max(0, 1 - Math.abs(x - 32) / 24) * 4 - noise(x / 4, 3, 7) * 3, colors: R.wood, round: 3, light: -0.06, relief: (x, y) => noise(x / 2, y / 2, 21) * 3, shadow: 0 })
      tombstone(p, 59, 76, 4.4, 22, R.stone, { kind: 'cross', lean: 0.18, light: -0.06 })
    },
    rim: [32, 56, '#90e060'],
    critter: (p) => worm(p, 13.6, 66, { s: 1.16 }),
  }),

  // One touch is enough
  48: () => spell({
    place: air(R.night, 0.06, 0.4, { seed: 139, wave: 0.2 }),
    back: (p) => {
      p.glow(22, 40, 26, '#3a5890', 0.3)
      for (const [y, x1] of [[52, 0], [58, 34]]) p.hair([[x1, y], [x1 + 30, y]], '#263251')
      p.add({ shape: box(0, 64, 64, 90), colors: R.wood, round: 1, light: -0.16, shadow: 0, relief: (x, y) => ((x % 11) < 0.7 ? -1.4 : noise(x / 1.5, y / 7, 3)) })
      // The visitor
      p.add({ shape: blob([[44, 3], [56, 8], [60, 22], [58, 30], [68, 40], [70, 68], [30, 68], [36, 44], [34, 30], [34, 16]]), colors: C.black, round: 9, light: 0.04, relief: (x, y) => noise(x / 3.4, y / 11, 9) * 3, drop: [2, 3] })
      p.add({ shape: blob([[44, 9], [52, 14], [53, 26], [47, 32], [40, 28], [38, 17]]), colors: C.black, flat: 0.04, shadow: 0.7 })
      skull(p, 45, 20, 6, { colors: C.bone, light: -0.16, glow: '#b8e8ff', drop: null })
      // The scythe
      p.add({ shape: stroke([[64, 66, 1.2], [57, 2, 1.2]]), colors: R.wood, round: 1.4, light: 0.2 })
      p.add({ shape: poly([[58, 1], [44, -1], [30, 3], [22, 12], [33, 7], [44, 5], [57, 7]]), colors: C.steel, round: 2, light: 0.14, drop: [1, 2] })
      p.path([[23, 11.4], [33, 6.4], [44, 4.4], [56, 6]], '#e8f4ff')
    },
    light: [[20, 44, 26, 0.2, '#70b8ff', 0.25]],
    aura: (p) => {
      p.glow(20, 34, 14, '#9ad8ff', 0.7)
      // What leaves
      p.path([[20, 30], [17, 24], [21, 19], [18, 13], [21, 9]], '#9ad0f0').path([[21, 29], [20, 23], [24, 18], [23, 12]], '#5890c0')
    },
    mid: (p) => {
      // The candle of a life
      p.add({ shape: poly([[12, 62], [30, 62], [27, 66], [15, 66]]), colors: C.brass, round: 2.4, light: 0.04, drop: [1, 3] })
      p.add({ shape: stroke([[21, 62, 2.4], [21, 56, 1.6], [21, 52, 3]]), colors: C.brass, round: 3, light: 0.08 })
      p.add({ shape: ell(21, 51, 6.4, 1.8), colors: C.brass, round: 2, light: 0.2 })
      p.add({ shape: any(box(17.6, 39, 24.4, 51), stroke([[18, 40, 1.2], [17.4, 46, 1.4]]), stroke([[23.6, 40, 1], [24.2, 43, 1.2]])), colors: C.bone, round: 3.4, light: 0.04, relief: (x) => (x % 2.6 < 0.6 ? -0.8 : 0) })
      p.hair([[21, 39], [21, 36.6]], '#1a0f10')
      p.add({ shape: blob([[21, 29], [23, 33], [22.6, 36.4], [21, 37.4], [19.4, 36.4], [19, 33]]), colors: ramp('#1c3c78', '#3a78c0', '#78c0f0', '#d8f8ff'), round: 2.4, light: 0.3, shadow: 0 })
      // The finger that puts it out
      p.add({ shape: stroke([[52, 46, 7], [42, 41, 3.6]]), colors: C.black, round: 5, light: 0.14, relief: (x, y) => noise(x / 4, y / 2, 11) * 2.6, drop: [1, 4] })
      p.add({ shape: stroke([[42, 40.4, 1.5], [35, 36.6, 1.2]]), colors: C.bone, round: 1.6, light: 0.1 })
      p.add({ shape: stroke([[42, 43, 1.1], [36, 39.4, 1]]), colors: C.bone, round: 1.2, light: -0.02 })
      p.add({ shape: ell(34, 36.4, 2.8, 2.6), colors: C.bone, round: 2.2, light: 0.14 })
      p.add({ shape: stroke([[33, 35.4, 1.25], [28, 33.4, 1]]), colors: C.bone, round: 1.3, light: 0.18, shadow: 0.6 })
      p.add({ shape: stroke([[28, 33.4, 1], [23.4, 33.8, 0.5]]), colors: C.bone, round: 1.2, light: 0.24, shadow: 0.6 })
      for (const [y, x] of [[37.6, 27], [40, 28.4], [42, 31]]) p.add({ shape: stroke([[34, y - 0.6, 1], [30.4, y + 0.6, 0.8], [x, y + 0.2, 0.55]]), colors: C.bone, round: 1, light: 0.1, shadow: 0.6 })
      p.speck(28, 33.4, '#3a2c28')
    },
    fx: (p) => {
      p.paint(star(23.6, 33.6, 3, 0.24), '#ffffff').glow(23.6, 33.6, 7, '#b8e8ff', 0.8)
      motes(p, 16, 6, 8, 38, 40, '#b8e0ff', { seed: 141, plus: true })
    },
    rim: [20, 34, '#80c0f0'],
    critter: (p) => {
      // It saw nothing, it heard nothing, it is already gone
      lizard(p, 45.4, 64, { s: 1.22 })
      p.hair([[52, 51], [52, 54.6]], '#e8e0d0').hair([[50.4, 52.4], [53.6, 52.4]], '#e8e0d0')
    },
  }),

  // The drain had opinions
  56: () => spell({
    place: (p) => bricks(p, box(0, 0, 64, 90), R.grave, { bw: 11, bh: 6, light: -0.04, seed: 37 }),
    back: (p) => {
      p.add({ shape: arch(32, 30, 27, 62), colors: R.night, round: 2, light: -0.2, shadow: 0.5 })
      for (const [y, x1, x2] of [[10, -2, 20], [16, 46, 66]]) {
        p.add({ shape: stroke([[x1, y, 3], [x2, y, 3]]), colors: C.iron, round: 3, light: -0.04, drop: [1, 3] })
        for (const x of [x1 < 0 ? x2 : x1]) p.add({ shape: ell(x, y, 2, 4), colors: C.iron, round: 2, light: 0.14 })
      }
      for (const [x, y] of [[20, 14], [46, 20]]) p.paint(ell(x, y + 2, 0.9, 1.6), '#9ae060').path([[x, y - 2], [x, y]], '#64ac48')
      p.add({ shape: box(0, 62, 64, 90), colors: R.stone, round: 1, light: -0.14, shadow: 0 })
    },
    light: [[32, 54, 30, 0.2, '#8ae040', 0.45]],
    aura: (p) => {
      puffs(p, [[10, 52, 8], [20, 44, 9], [33, 50, 11], [47, 43, 9], [56, 51, 8], [27, 30, 6], [39, 26, 7], [46, 16, 4], [22, 20, 4]], ramp('#0e2a18', '#1c4a26', '#327a34', '#64ac48', '#b4e678'), { light: -0.04, seed: 29 })
      p.glow(32, 50, 22, '#b4f070', 0.45)
    },
    mid: (p) => {
      // What the fog ate
      p.add({ shape: ell(19, 40, 12, 12.6), colors: C.steel, round: 3, light: 0.08, drop: [1, 4] })
      p.add({ shape: ell(19, 40, 9.6, 10.2), colors: C.blue, round: 7, light: -0.02, shadow: 0 })
      p.add({ shape: any(box(17.6, 31, 20.4, 49), box(11, 37, 27, 40)), colors: C.brass, round: 1.4, light: 0.14, shadow: 0.3 })
      for (const [x, y, r] of [[25, 34, 4], [13.6, 47, 3.4], [24, 49, 2.4], [28.4, 42, 2.6]]) {
        p.paint(ell(x, y, r, r * 0.9), '#b4e678')
        p.paint(ell(x + 0.2, y + 0.2, r - 0.9, (r - 0.9) * 0.9), '#0a140c')
      }
      for (const [x, y, len] of [[13, 50, 8], [22, 52, 11], [27, 47, 6]]) p.add({ shape: stroke([[x, y - 2, 1.2], [x, y + len * 0.6, 0.7], [x, y + len, 1.1]]), colors: C.steel, round: 1.4, light: 0.06, shadow: 0.3 })
      // A blade gone soft
      p.add({ shape: stroke([[41, 56, 1.6], [40, 46, 1.6]]), colors: C.leather, round: 1.8, light: 0.1 })
      p.add({ shape: ell(41.2, 57.4, 2, 2), colors: C.brass, round: 1.8, light: 0.18 })
      p.add({ shape: stroke([[34, 46, 1.4], [46, 45, 1.4]]), colors: C.brass, round: 1.6, light: 0.18 })
      p.add({ shape: stroke([[40, 44.6, 2.6], [40, 30, 2.4], [42.6, 21, 2.2], [48, 19.4, 1.8], [51, 24, 1], [51, 29, 0.5]]), colors: C.steel, round: 2.4, light: 0.16, drop: [1, 3] })
      p.path([[40, 43], [40, 31], [42.6, 22.4], [47, 20.6]], '#ffffff')
      for (const [x, y] of [[51, 32.6], [49.6, 37], [38, 26]]) p.paint(ell(x, y, 0.9, 1.4), '#c8f090')
    },
    fx: (p) => {
      for (const [x, y, r] of [[9, 30, 2], [30, 38, 3], [39, 46, 1.8], [36, 14, 1.6], [56, 20, 2.2], [50, 8, 1.2], [6, 46, 1.4]]) p.paint(ring(x, y, r, r, 0.7), '#c8f488').speck(x - r * 0.4, y - r * 0.4, '#ffffff')
      motes(p, 26, 4, 10, 60, 56, '#d8ff98', { seed: 143 })
    },
    front: (p) => {
      // The grate it came through
      p.add({ shape: ell(20, 67, 17, 5), colors: C.iron, round: 3, light: -0.08 })
      p.paint(ell(20, 67, 13.6, 3.2), '#2a5a20')
      for (let x = 9; x < 33; x += 4.4) p.add({ shape: both(stroke([[x, 63, 0.9], [x + 1, 71, 0.9]]), ell(20, 67, 15.4, 4.4)), colors: C.iron, round: 1, light: 0.14, shadow: 0 })
    },
    rim: [32, 50, '#a8f060'],
    critter: (p) => {
      // To some it is just a warm bath
      p.add({ shape: ell(47, 63.6, 13, 4), colors: ramp('#1c4a26', '#327a34', '#64ac48', '#b4e678'), round: 3, light: 0.06 })
      frog(p, 47, 62.4, { s: 1.28, content: true })
      // A folded towel on the head, like anybody at the baths
      p.add({ shape: blob([[42, 48.6], [44, 46.6], [50, 46.4], [52.4, 48.4], [51.4, 50.4], [43, 50.4]]), colors: C.white, round: 2.4, light: 0.14, drop: [1, 2] })
      p.path([[43, 49], [51.4, 49]], '#c02828').hair([[44, 47.6], [50.4, 47.4]], '#b0a8b0')
      p.add({ shape: both(ell(47, 63.6, 13, 4), (a, b) => b > 62.6), colors: ramp('#1c4a26', '#327a34', '#64ac48', '#b4e678'), round: 2, light: 0.1, shadow: 0 })
      for (const [x, y, r] of [[36, 60.6, 1.6], [58, 61, 2], [55, 57, 1]]) p.paint(ring(x, y, r, r, 0.7), '#e8ffc0')
    },
  }),

  // Stay a while longer
  57: () => spell({
    place: (p) => bricks(p, box(0, 0, 64, 90), R.stone, { bw: 13, bh: 8, light: -0.18, seed: 39 }),
    back: (p) => {
      for (const x of [13, 51]) {
        p.add({ shape: arch(x, 24, 9, 54), colors: R.night, round: 2, light: -0.14, shadow: 0.5 })
        skull(p, x, 33, 3, { colors: R.stone, light: 0.06, drop: [1, 2] })
      }
      column(p, 32, 6, 52, 4, R.stone, { light: -0.1 })
      p.add({ shape: box(0, 52, 64, 90), colors: R.stone, round: 1, light: -0.04, shadow: 0, relief: (x, y) => ((y % 6) < 0.7 || ((x + Math.floor(y / 6) * 7) % 14) < 0.7 ? -1.6 : 0) })
      // The floor gives way
      for (const pts of [[[20, 66], [14, 62], [8, 63], [2, 59]], [[26, 67], [32, 61], [40, 62]], [[22, 68], [24, 76], [20, 84]]]) p.path(pts, '#060408').path(pts.map(([x, y]) => [x, y - 0.6]), '#5c7e52')
    },
    light: [[22, 62, 24, 0.14, '#70d060', 0.45]],
    aura: (p) => { p.glow(22, 66, 17, '#a0f070', 0.55) },
    mid: (p) => {
      p.paint(ell(21, 66, 17, 4.6), '#050a06')
      // Legs that were leaving
      for (const [x1, x2, k, y] of [[11, 7, -0.1, 62], [27, 33, 0.06, 57]]) {
        p.add({ shape: stroke([[x1 + 8, -4, 5.4], [x1 + 3, 22, 4.6], [x1, 36, 3.6]]), colors: C.brown, round: 4.6, light: -0.04, drop: [1, 4], relief: (a, b) => noise(a / 2, b / 6, 3) * 1.6 })
        p.add({ shape: stroke([[x1 + 1, 32, 4], [x2 + 2, y - 8, 3]]), colors: C.steel, round: 3.6, light: 0.06, drop: [1, 3] })
        p.add({ shape: ell(x1 + 1.4, 33, 4.6, 3.6), colors: C.steel, round: 3, light: 0.14 })
        p.add({ shape: blob([[x2 - 1, y - 9], [x2 + 5, y - 9], [x2 + 6, y - 4], [x2 + 13, y - 2], [x2 + 13, y + 1.6], [x2 - 2, y + 1.6]]), colors: C.leather, round: 3, light: 0.08, drop: [1, 3] })
        p.add({ shape: stroke([[x2 - 1, y - 8.4, 1.1], [x2 + 5, y - 8.4, 1.1]]), colors: C.iron, round: 1, light: 0.2 })
      }
      // Hands that would rather they stayed
      for (const [x, y, tx, ty, a] of [[1, 74, 5.6, 62, -1.05], [22, 76, 19.4, 64, -2.15], [46, 72, 43, 59, -2.25]]) {
        p.add({ shape: stroke([[x, y, 2.2], [tx, ty, 1.7]]), colors: C.bone, round: 2, light: 0.02, drop: [1, 3] })
        claw(p, tx, ty, a, 1.3, { curl: 3.6, light: 0.2 })
      }
    },
    fx: (p) => {
      motes(p, 24, 2, 40, 44, 68, '#c8ff90', { seed: 147, tail: [0, -1.4] })
      puffs(p, [[3, 66, 2.6], [37, 68, 3], [26, 63, 2]], R.smoke, { light: 0.16, seed: 31 })
      for (const k of [0, 3]) p.hair([[38 + k, 38 + k], [42 + k, 36 + k]], '#c8b8a0')
    },
    front: (p) => {
      candle(p, 61, 70, 16, { w: 2 })
      p.add({ shape: ell(61, 71, 5, 1.6), colors: C.iron, round: 1.6, light: 0.1 })
    },
    rim: [22, 62, '#90d870'],
    critter: (p) => {
      // And it was only passing through
      p.add({ shape: stroke([[58, 72, 1.3], [55.4, 58.6, 1]]), colors: C.bone, round: 1.3, light: 0.06 })
      goblin(p, 48, 60.6, { s: 1.24, hop: true, mouth: 'o' })
      claw(p, 55.2, 60.6, -Math.PI * 0.72, 0.58, { curl: 3.4, light: 0.18 })
      for (const [x, y] of [[38.6, 42], [58, 42.6], [59.6, 46]]) p.paint(ell(x, y, 0.6, 1.1), '#b8e0f0')
    },
  }),

  // Do not look back. Do not look at all
  58: () => spell({
    place: (p) => { air(R.void, 0.06, 0.4, { seed: 149, wave: 0.6 })(p); stars(p, 18, 25, 44) },
    back: (p) => {
      puffs(p, [[2, 24, 9], [12, 30, 7], [62, 24, 9], [52, 31, 7], [6, 4, 7], [58, 2, 8]], R.void, { light: 0.06, seed: 33 })
      hills(p, 56, 6, R.night, { seed: 77, light: -0.2 })
    },
    light: [[32, 20, 28, 0.14, '#b060d0', 0.3], [30, 50, 20, 0.2, '#d8e850', 0.3]],
    aura: (p) => {
      // The look, falling
      const cone = poly([[28, 24], [36, 24], [42, 50], [20, 50]])
      p.paint(both(cone, (x, y) => (Math.floor(x * 2) + Math.floor(y * 2) * 3) % 5 === 0), '#98a82c')
      p.paint(both(poly([[30.4, 24], [33.6, 24], [37, 50], [26, 50]]), (x, y) => (Math.floor(x * 2) + Math.floor(y * 2)) % 2 === 0), '#c8d850')
      p.glow(32, 36, 12, '#e8f860', 0.35)
    },
    mid: (p) => {
      // The eye over everything
      p.add({ shape: blob([[4, 18], [16, 6], [32, 2], [48, 6], [60, 18], [48, 28], [32, 32], [16, 28]]), colors: C.plum, round: 8, light: -0.04, relief: (x, y) => noise(x / 3, y / 3, 13) * 2, drop: [2, 4] })
      p.add({ shape: blob([[9, 18], [20, 10], [32, 8], [44, 10], [55, 18], [44, 25], [32, 28], [20, 25]]), colors: C.bone, round: 8, light: 0, shadow: 0.6 })
      for (const pts of [[[10, 18], [15, 16.6], [17, 19], [21, 18]], [[54, 18], [49, 20], [47, 16.6], [43, 17]], [[14, 22], [18, 21], [21, 22.6]], [[50, 14], [46, 13.6], [44, 12]]]) p.path(pts, '#a82028')
      p.add({ shape: ell(32, 18, 9.6, 9.4), colors: ramp('#2a3008', '#5a6810', '#8ea01c', '#c8d830', '#f0fc70'), round: 7, light: 0.14, relief: (x, y) => Math.sin(Math.atan2(y - 18, x - 32) * 16) * 0.8 })
      p.paint(blob([[32, 9.6], [34, 14], [34.6, 18], [34, 22], [32, 26.4], [30, 22], [29.4, 18], [30, 14]]), '#0c0610')
      p.paint(ell(28.6, 14, 1.6, 1.6), '#ffffff').speck(36, 22, '#f8ffd8')
      for (const [x, y, ex, ey] of [[11, 12, 5, 5], [19, 6.6, 16, -0.6], [32, 4, 32, -3], [45, 6.6, 48, -0.6], [53, 12, 59, 5]]) p.add({ shape: stroke([[x, y, 1.4], [ex, ey, 0.4]]), colors: C.black, round: 1.4, light: 0.2 })
      p.add({ shape: stroke([[6, 17, 2.2], [20, 7.4, 2.4], [32, 5.6, 2.4], [44, 7.4, 2.4], [58, 17, 2.2]]), colors: C.plum, round: 2.4, light: 0.14, drop: [1, 3] })
      // The soldier with the shield that was not enough
      p.add({ shape: blob([[18, 50], [30, 48], [33, 60], [32, 74], [14, 74], [13, 60]]), colors: C.blue, round: 6, light: -0.14 })
      p.add({ shape: ell(20, 46, 5.4, 6), colors: C.tan, round: 5, light: -0.04 })
      p.add({ shape: both(ell(20, 43.6, 6.8, 6.8), (x, y) => y < 43.6), colors: C.iron, round: 5, light: 0.14, drop: [1, 3] })
      bead(p, 19, 46.4, 1.4, { white: true, look: [0.5, -0.4] })
      bead(p, 23, 46.2, 1.2, { white: true, look: [0.5, -0.4] })
      p.paint(ell(21.4, 50, 1.2, 1.4), '#1a0a10')
      p.add({ shape: blob([[24, 46], [34, 44], [44, 47], [43, 59], [34, 68], [25, 60]]), colors: C.steel, round: 4, light: 0.08, drop: [1, 4] })
      p.add({ shape: blob([[26.6, 48.4], [34, 46.8], [41.4, 49.2], [40.6, 58], [34, 64.6], [27.6, 58.4]]), colors: C.crimson, round: 6, shadow: 0 })
      p.paint(ell(32.6, 51, 4, 3.6), '#140a10')
      for (const pts of [[[32.6, 51], [27, 56], [28, 60]], [[32.6, 51], [39, 55], [38, 61]], [[32.6, 51], [33, 58], [31, 64]], [[32.6, 51], [40, 48.6]]]) p.path(pts, '#140a10')
      p.paint(ring(32.6, 51, 4.6, 4.2, 0.8), '#e8f860')
    },
    fx: (p) => {
      sparks(p, 32.6, 50, 14, 5, 11, { colors: ['#8a9820', '#e8f860', '#ffffff'], seed: 11, len: 2.4 })
      motes(p, 16, 14, 30, 50, 52, '#e0f070', { seed: 151 })
    },
    rim: [32, 26, '#c8d850'],
    critter: (p) => {
      // It tries to give one back
      cat(p, 51, 64.6, { s: 1.14, cross: true })
      for (const [x, y] of [[44, 46.6], [59, 46.6]]) p.paint(star(x, y, 2.4, 0.24), '#e8c040')
    },
  }),

  // The gods accept what the goat leaves
  59: () => spell({
    place: air(R.hell, 0.04, 0.36, { seed: 153, wave: 0.4 }),
    back: (p) => {
      bricks(p, box(0, 0, 64, 90), R.hell, { bw: 13, bh: 8, light: -0.24, seed: 41 })
      p.add({ shape: arch(32, 20, 18, 56), colors: R.night, round: 2, light: -0.18, shadow: 0.5 })
      // The idol
      p.add({ shape: any(blob([[32, 9], [39, 13], [40, 22], [36, 28], [44, 34], [47, 56], [17, 56], [20, 34], [28, 28], [24, 22], [25, 13]]), poly([[26, 14], [17, 12], [15, 4], [21, 9], [29, 10]]), poly([[38, 14], [47, 12], [49, 4], [43, 9], [35, 10]])), colors: R.stone, round: 5, light: -0.14, relief: (x, y) => noise(x / 2.4, y / 2.4, 17) * 1.8 })
      for (const k of [-1, 1]) p.paint(poly([[32 + k * 5.6, 17], [32 + k * 1.6, 19.4], [32 + k * 5, 20.6]]), '#ff5030').glow(32 + k * 3.6, 19, 6, '#ff3018', 0.7)
      for (const x of [27, 30, 33, 36]) p.hair([[x, 23.4], [x + 1, 25.4]], '#c8b8a0')
      p.add({ shape: box(0, 66, 64, 90), colors: R.stone, round: 1, light: -0.2, shadow: 0 })
    },
    light: [[32, 42, 26, 0.18, '#ff6030', 0.3]],
    mid: (p) => {
      // The altar
      p.add({ shape: poly([[10, 50], [46, 50], [44, 70], [12, 70]]), colors: R.stone, round: 3, light: 0.02, drop: [2, 3], relief: (x, y) => noise(x / 2, y / 2, 19) * 1.6 })
      p.add({ shape: poly([[7, 46], [49, 46], [47, 52], [9, 52]]), colors: R.stone, round: 2, light: 0.2, drop: [1, 3] })
      for (const x of [17, 24, 31, 38]) p.path([[x, 57], [x + 2, 55], [x + 3.4, 58], [x + 1.4, 62], [x + 3, 64]], '#8a1c18')
      p.add({ shape: blob([[17, 37], [33, 37], [31, 43], [27, 45], [23, 45], [19, 43]]), colors: C.brass, round: 4, light: 0.04, drop: [1, 3] })
      p.add({ shape: ell(25, 37, 8.4, 2.2), colors: C.brass, round: 1.6, light: 0.2 })
      p.add({ shape: ell(25, 36.8, 6.6, 1.4), colors: C.crimson, round: 1.4, light: 0.24, shadow: 0 })
      p.path([[18.6, 38], [18, 43], [18.4, 47]], '#c01c20').paint(ell(18.6, 52.6, 1, 2), '#a01418')
      // The knife of the occasion
      p.add({ shape: poly([[33, 46], [44, 43.4], [46, 45], [34, 48]]), colors: C.steel, round: 1.4, light: 0.2 })
      p.add({ shape: stroke([[44, 44.6, 1.2], [49.4, 43.4, 1.2]]), colors: C.leather, round: 1.4, light: 0.1 })
    },
    fx: (p) => {
      for (const [x, y] of [[22, 33], [28, 34]]) p.path(Array.from({ length: 6 }, (_, i) => [x + Math.sin(i * 1.3 + x) * 2.4, y - i * 4]), '#c8302a')
      p.glow(25, 34, 9, '#ff4028', 0.6)
      motes(p, 20, 6, 8, 50, 44, '#ff7040', { seed: 157, tail: [0, -1.4] })
      // The coin that never reached the bowl
      p.add({ shape: ell(10, 34, 2.8, 2.8), colors: C.gold, round: 2, light: 0.2 })
      p.path([[14, 30], [11, 27.6], [9, 30]], '#f8e0a0').path([[18, 34], [15.4, 31]], '#c8a860')
    },
    front: (p) => {
      for (const [x, y, h] of [[4, 68, 24], [11, 74, 16]]) candle(p, x, y, h, { colors: C.blood, w: 2.2 })
    },
    rim: [28, 30, '#f07040'],
    critter: (p) => {
      // Offering received
      const hide = ramp('#0a080c', '#1c1820', '#302a34', '#4a424c', '#6a6068', '#8e8488')
      p.add({ shape: blob([[50, 60], [66, 56], [68, 74], [50, 76], [46, 68]]), colors: hide, round: 7, light: 0.06, drop: [1, 3] })
      goat(p, 52, 57, { d: -1, s: 1.12, colors: hide })
      p.add({ shape: ell(42.6, 52.6, 3, 2.8), colors: C.gold, round: 2, light: 0.24, drop: [1, 2] })
      p.paint(ring(42.6, 52.6, 1.9, 1.7, 0.6), '#8a5c14')
      for (const k of [0, 2.4]) p.hair([[39 - k, 57 + k], [37.6 - k, 58.4 + k]], '#d8c8b0')
    },
  }),

  // Not a word out of anybody
  60: () => spell({
    place: (p) => bricks(p, box(0, 0, 64, 90), R.stone, { bw: 10, bh: 7, light: -0.26, seed: 43 }),
    back: (p) => {
      // The ossuary wall
      for (let row = 0; row < 4; row++) for (let i = 0; i < 6; i++) {
        const x = 4 + i * 12.4 + (row % 2) * 6, y = 7 + row * 14
        p.add({ shape: arch(x, y - 1, 5.2, y + 7), colors: R.night, flat: 0.14, shadow: 0.4 })
        skull(p, x, y, 3.4, { colors: R.smoke, light: 0.02 - row * 0.03, drop: null })
      }
    },
    light: [[28, 38, 26, 0.3, '#80e8c0', 0.3]],
    aura: (p) => {
      p.glow(28, 44, 20, '#a0f8d0', 0.4)
      p.path(Array.from({ length: 16 }, (_, i) => [2 + i * 4.2, 44 + Math.sin(i * 0.8) * 9]), '#4ab890')
      p.path(Array.from({ length: 14 }, (_, i) => [6 + i * 4.2, 49 + Math.sin(i * 0.8 + 1.4) * 8]), '#2a7860')
    },
    mid: (p) => {
      // The one who was about to say the word
      p.add({ shape: blob([[12, 52], [40, 52], [46, 74], [6, 74]]), colors: C.violet, round: 7, light: -0.1, drop: [1, 3] })
      p.add({ shape: ell(26, 38, 9, 10.4), colors: C.tan, round: 8, light: -0.04, drop: [1, 4] })
      p.add({ shape: blob([[15, 34], [14, 24], [22, 18], [30, 17], [38, 24], [37, 34], [34, 28], [26, 29], [18, 29]]), colors: C.violet, round: 5, light: 0.1, drop: [1, 3] })
      for (const x of [22, 30]) { bead(p, x, 35.6, 2.1, { white: true, look: [x < 26 ? 0.5 : -0.5, 0.6] }) }
      p.hair([[19, 31], [24, 32.4]], INK).hair([[33, 31], [28, 32.4]], INK)
      p.add({ shape: stroke([[26, 36.6, 1], [26, 40, 1.4]]), colors: C.tan, round: 1.4, light: 0.12 })
      // Cloth from the grave over the mouth
      const rag = ramp('#14382c', '#2a6450', '#4a9c7c', '#7ccca8', '#b8f0d0', '#e8fff0')
      p.add({ shape: stroke([[16, 42, 2.6], [26, 44.4, 3.4], [36, 42, 2.6]]), colors: rag, round: 2.6, light: 0.04, relief: (x, y) => noise(x, y / 2, 23) * 1.6, drop: [1, 3] })
      p.add({ shape: stroke([[36, 42, 2.4], [46, 38, 1.8], [54, 42, 1.2], [60, 36, 0.6]]), colors: rag, round: 2, light: 0.04 })
      p.add({ shape: stroke([[16, 42, 2.4], [8, 46, 1.6], [3, 42, 0.8], [-2, 46, 0.5]]), colors: rag, round: 2, light: -0.04 })
      for (const y of [43.4, 46]) p.hair([[19, y - 1], [26, y], [33, y - 1.2]], '#2a6450')
      for (const [x, y, a] of [[9, 56, -0.7], [44, 56, -2.5]]) claw(p, x, y, a, 1, { colors: rag, curl: 1.4, light: 0.08 })
    },
    fx: (p) => {
      // The word, which will not be heard today
      p.add({ shape: any(ell(49, 19, 11, 8), poly([[41, 23], [36, 31], [47, 26]])), colors: C.white, round: 3, light: 0.14, drop: [1, 2] })
      for (const x of [43, 49, 55]) p.paint(star(x, 19, 2.6, 0.34), '#4a3a50')
      p.path([[41, 12.6], [58, 25.4]], '#c01c28').path([[41.6, 12], [58.6, 24.8]], '#c01c28').path([[58, 12.6], [41, 25.4]], '#c01c28').path([[58.6, 13.2], [41.6, 26]], '#c01c28')
      motes(p, 22, 4, 26, 60, 62, '#b8ffd8', { seed: 161, plus: true })
    },
    front: (p) => {
      p.add({ shape: stroke([[38, 66.6, 1.4], [64, 65, 1.4]]), colors: C.bone, round: 1.6, light: 0.06 })
      for (const [x, y] of [[38, 65.6], [38, 68]]) p.add({ shape: ell(x, y, 1.6, 1.6), colors: C.bone, round: 1.4, light: 0.1 })
    },
    rim: [26, 44, '#90f0c8'],
    critter: (p) => parrot(p, 52, 64.6, { d: -1, s: 1.28 }),
  }),

  // Paid in drops, written down to the last one
  61: () => spell({
    place: (p) => bricks(p, box(0, 0, 64, 90), R.stone, { bw: 12, bh: 8, light: -0.18, seed: 45 }),
    back: (p) => {
      p.add({ shape: arch(40, 24, 18, 60), colors: R.hell, round: 2, light: -0.1, shadow: 0.5 })
      for (const [x, len] of [[24, 16], [56, 24], [62, 12]]) chain(p, x, -2, x, len, C.iron, { r: 1.8, light: -0.06 })
      p.add({ shape: box(0, 62, 64, 90), colors: R.wood, round: 1, light: -0.08, shadow: 0, relief: (x, y) => ((y % 8) < 0.8 ? -1.4 : noise(x / 8, y / 1.6, 3)) })
    },
    light: [[38, 42, 24, 0.22, '#ff4438', 0.28]],
    mid: (p) => {
      // The jar of the tithe
      p.add({ shape: blob([[30, 30], [46, 30], [52, 40], [51, 60], [46, 66], [30, 66], [25, 60], [24, 40]]), colors: ramp('#141824', '#26304a', '#3c4c68', '#60748c', '#90a8b4'), round: 9, light: 0, drop: [2, 3] })
      p.add({ shape: blob([[26, 45], [50, 45], [49.4, 59], [45, 64.4], [31, 64.4], [26.6, 59]]), colors: C.crimson, round: 8, light: 0.02, shadow: 0 })
      p.add({ shape: ell(38, 45, 12, 1.8), colors: C.crimson, round: 1.6, light: 0.3, shadow: 0 })
      for (const [y, w] of [[38, 4], [45, 6], [52, 4], [59, 6]]) p.path([[28, y], [28 + w, y]], '#e8d8b0')
      p.path([[28, 34], [27, 42]], '#d8f0f4').path([[29.4, 33.4], [29, 37]], '#d8f0f4').path([[48, 56], [47, 62]], '#c87878')
      p.add({ shape: box(31, 26, 45, 30.6), colors: C.brass, round: 2, light: 0.14, drop: [1, 3] })
      // A finger pays
      p.add({ shape: stroke([[-4, 4, 8], [14, 13, 4.8]]), colors: C.blue, round: 6, light: -0.04, drop: [1, 3] })
      p.add({ shape: blob([[12, 9], [20, 11], [25, 16], [22, 20], [15, 18.4]]), colors: C.tan, round: 4, light: 0.06, drop: [1, 3] })
      p.add({ shape: stroke([[21, 14, 2], [31, 17.4, 1.5], [36.6, 19, 1.2]]), colors: C.tan, round: 2, light: 0.12 })
      for (const k of [0, 2.6]) p.add({ shape: stroke([[20 - k * 0.6, 17.6 + k, 1.4], [25 - k, 21 + k * 0.6, 1]]), colors: C.tan, round: 1.4, light: -0.02 })
      p.paint(ell(37.4, 20.6, 1.1, 1.3), '#e8282a')
      // The collector steadies the jar
      p.add({ shape: stroke([[70, 46, 7], [58, 50, 3.4]]), colors: C.black, round: 5, light: 0.12, relief: (x, y) => noise(x / 4, y / 2, 13) * 2.4 })
      p.add({ shape: stroke([[59, 49.6, 1.6], [54, 51, 1.4]]), colors: C.bone, round: 1.6, light: 0.1 })
      claw(p, 55, 50.6, Math.PI * 0.98, 0.88, { curl: 2.4, light: 0.12 })
    },
    fx: (p) => {
      for (const [y, r] of [[25, 1.2], [33, 1.5], [41, 1.2]]) p.paint(any(ell(37.6, y, r, r), poly([[37.6, y - r * 2.6], [37.6 + r * 0.9, y - r * 0.4], [37.6 - r * 0.9, y - r * 0.4]])), '#e8282a').speck(37, y - 0.4, '#ffb0a8')
      for (const [x, y] of [[33, 44], [42, 43.4], [44, 44.4]]) p.paint(ell(x, y, 0.7, 0.9), '#ff6458')
      p.glow(38, 45, 12, '#ff3a30', 0.45)
    },
    front: (p) => candle(p, 61, 70, 18, { colors: C.bone, w: 2 }),
    rim: [38, 40, '#e85848'],
    critter: (p) => {
      // Accounts are accounts
      p.add({ shape: blob([[6, 56], [18, 56], [22, 70], [2, 70]]), colors: C.night, round: 5, light: 0.12, drop: [1, 3] })
      skull(p, 12, 48.6, 6, { light: 0.06 })
      for (const k of [-1, 1]) {
        p.paint(ring(12 + k * 2.6, 49.2, 2.8, 2.8, 0.75), '#e8c060')
        p.paint(ell(12 + k * 2.6, 49.2, 0.8, 0.8), '#e8f4ff')
      }
      p.hair([[11.8, 49], [12.2, 49]], '#e8c060')
      p.add({ shape: poly([[10, 60], [22, 57.4], [25, 66], [13, 69]]), colors: C.bone, round: 1.8, light: 0.14, drop: [1, 3] })
      p.path([[18, 58.4], [20.6, 67]], '#8d7a5c')
      for (const [x, y] of [[13, 62], [13.6, 64.6], [20.4, 60.6], [21.4, 63.4]]) for (let k = 0; k < 3; k++) p.hair([[x + k * 1.1, y - k * 0.2], [x + k * 1.1 + 0.4, y + 1.6 - k * 0.2]], '#5a0c10')
      p.add({ shape: stroke([[19.4, 61.6, 0.5], [26, 48, 0.5]]), colors: C.bone, round: 1, light: 0.2 })
      p.add({ shape: blob([[23, 54], [24.6, 46], [30, 40], [29.4, 47], [25.6, 53]]), colors: C.white, round: 2, light: 0.12, drop: [1, 2] })
      for (const [x, y] of [[8, 62], [19.6, 62.6]]) p.add({ shape: ell(x, y, 1.8, 1.5), colors: C.bone, round: 1.4, light: 0.16 })
    },
  }),

  // Some assembly required
  62: () => spell({
    place: (p) => { air(R.night, 0.1, 0.46, { seed: 163 })(p); stars(p, 18, 41, 30) },
    back: (p) => {
      moon(p, 49, 14, 5)
      hills(p, 46, 7, R.night, { seed: 81, light: -0.16 })
      deadTree(p, 58, 54, 30, R.night, { seed: 23 })
      deadTree(p, 5, 58, 20, R.night, { seed: 29 })
      hills(p, 58, 4, R.grave, { seed: 83, light: -0.22 })
    },
    light: [[30, 36, 26, 0.16, '#70d870', 0.3], [30, 62, 26, 0.22, '#90f060', 0.35]],
    aura: (p) => {
      runeRing(p, 30, 62, 27, 8, '#b4ff80', '#3e7a30', { signs: 16 })
      runeRing(p, 30, 62, 18, 5.2, '#64ac48', '#2a5a24', { signs: 9 })
      p.paint(both(poly([[14, 62], [46, 62], [38, 2], [22, 2]]), (x, y) => (Math.floor(x * 2) + Math.floor(y * 2) * 3) % 13 === 0), '#4a9a40')
    },
    mid: (p) => {
      // It comes together, piece by piece
      p.add({ shape: stroke([[30, 29, 1.6], [30, 47, 1.5]]), colors: C.bone, round: 1.6, light: 0.02, relief: (x, y) => (y % 2.8 < 0.8 ? -1.2 : 0) })
      for (const [y, w] of [[31.4, 7.6], [35, 8.2], [38.6, 7], [42, 5.4]]) for (const s of [-1, 1]) p.add({ shape: stroke([[30, y - 1, 0.9], [30 + s * w * 0.75, y - 0.4, 1.1], [30 + s * w * 0.78, y + 2, 0.8], [30 + s * w * 0.26, y + 2.2, 0.55]]), colors: C.bone, round: 1.1, light: 0.12, drop: [1, 2] })
      p.add({ shape: blob([[23.6, 47], [30, 46], [36.4, 47], [34, 52.4], [30, 50.6], [26, 52.4]]), colors: C.bone, round: 2.6, light: 0.08, drop: [1, 2] })
      for (const [x, y] of [[27, 49], [33, 49]]) p.paint(ell(x, y, 1.1, 1), '#1c1010')
      // One leg, so far
      p.add({ shape: stroke([[26, 51, 1.6], [23.4, 60, 1.3]]), colors: C.bone, round: 1.5, light: 0.1 })
      p.add({ shape: stroke([[23.4, 60, 1.2], [23, 68, 0.9]]), colors: C.bone, round: 1.3, light: 0.06 })
      for (const [x, y] of [[26, 51.4], [23.4, 60]]) p.add({ shape: ell(x, y, 1.9, 1.9), colors: C.bone, round: 1.6, light: 0.14 })
      p.add({ shape: stroke([[23, 68.4, 1.1], [19.4, 69, 0.8]]), colors: C.bone, round: 1, light: 0.14 })
      p.add({ shape: ell(34.4, 52.6, 1.7, 1.5), colors: C.bone, round: 1.4, light: 0.04 })
      // Arms: one pointing at what is missing, one asking
      p.add({ shape: stroke([[36.6, 30.6, 1.4], [43, 36, 1.1], [41, 45, 0.9]]), colors: C.bone, round: 1.4, light: 0.12, drop: [1, 2] })
      claw(p, 41, 45, Math.PI * 0.56, 0.7, { curl: 1.4 })
      p.add({ shape: stroke([[23.4, 30.6, 1.4], [15, 33, 1.1], [13, 25, 0.9]]), colors: C.bone, round: 1.4, light: 0.12, drop: [1, 2] })
      claw(p, 13, 25, -Math.PI * 0.55, 0.7, { curl: 0.2 })
      // The skull, leaning to look
      skull(p, 32, 20, 7, { glow: '#aaff60', light: 0.1 })
      p.hair([[25.6, 15.6], [30, 14.4]], '#2a1c1a').hair([[38.4, 14], [34, 14.6]], '#2a1c1a')
    },
    fx: (p) => {
      for (const [x, y, dx, dy] of [[9, 42, 8, -3], [52, 30, -8, 3], [12, 12, 6, 4]]) {
        p.path([[x - dx * 0.9, y - dy * 0.9], [x - dx * 0.2, y - dy * 0.2]], '#64ac48')
        p.add({ shape: stroke([[x, y, 0.9], [x + dx * 0.5, y + dy * 0.5, 0.9]]), colors: C.bone, round: 1.2, light: 0.2, shadow: 0 })
        for (const [a, b] of [[x, y - 0.8], [x, y + 0.8], [x + dx * 0.5, y + dy * 0.5 - 0.8], [x + dx * 0.5, y + dy * 0.5 + 0.8]]) p.add({ shape: ell(a, b, 0.9, 0.9), colors: C.bone, round: 0.9, light: 0.2, shadow: 0 })
      }
      motes(p, 30, 4, 10, 58, 62, '#d4ff90', { seed: 167, tail: [0, -1.4] })
    },
    rim: [30, 58, '#90e860'],
    critter: (p) => {
      // Finders keepers
      dog(p, 44, 63.6, { s: 1.04 })
      for (const [y, x] of [[53, 34], [57, 32], [61, 35]]) p.hair([[x - 3, y], [x + 2, y]], '#c8d8c0')
    },
  }),

  // The cure is worse, and it is free
  63: () => spell({
    place: air(R.smoke, 0.16, 0.66, { seed: 169, wave: 0.5 }),
    back: (p) => {
      p.glow(32, 12, 34, '#7a9438', 0.35)
      for (const [x, w, top] of [[-4, 24, 18], [44, 26, 14], [20, 25, 30]]) {
        p.add({ shape: any(box(x, top + 8, x + w, 64), poly([[x - 2, top + 10], [x + w / 2, top - 4], [x + w + 2, top + 10]])), colors: R.night, round: 2, light: x === 20 ? -0.04 : 0.02, relief: (a, b) => (b % 5 < 0.7 ? -0.8 : 0), drop: [1, 2] })
        p.path([[x - 1, top + 9.4], [x + w / 2, top - 3], [x + w + 1, top + 9.4]], '#56678a')
      }
      for (const [x, y] of [[5, 34], [57, 28]]) p.add({ shape: box(x - 3, y, x + 3, y + 7), colors: R.warm, round: 1, light: 0.2, shadow: 0.4 }).paint(box(x - 0.4, y, x + 0.4, y + 7), '#150c10')
      for (const [x, y] of [[9, 52], [53, 50]]) {
        p.add({ shape: arch(x, y - 4, 5, y + 12), colors: R.wood, round: 2, light: 0.04, shadow: 0.4 })
        p.path([[x - 3.6, y - 3], [x + 3.6, y + 6]], '#c02820').path([[x + 3.6, y - 3], [x - 3.6, y + 6]], '#c02820').path([[x - 3, y - 3.4], [x + 4, y + 5.4]], '#c02820')
      }
      p.add({ shape: box(0, 63, 64, 90), colors: R.stone, round: 1, light: -0.14, shadow: 0, relief: (x, y) => noise(Math.floor(x / 5 + (Math.floor(y / 4) % 2) / 2), Math.floor(y / 4), 3) * 2 })
    },
    light: [[46, 46, 18, 0.18, '#a0c838', 0.4], [28, 32, 24, 0.12]],
    aura: (p) => {
      const miasma = ramp('#1a2408', '#2e4410', '#4c6a18', '#769428', '#a8bc48')
      puffs(p, [[50, 48, 5], [56, 40, 6], [50, 32, 4.4], [58, 56, 5], [4, 62, 7], [13, 59, 5], [60, 66, 6]], miasma, { light: 0, seed: 35 })
      p.glow(52, 44, 13, '#c8e858', 0.4)
    },
    mid: (p) => {
      // The doctor makes house calls
      p.add({ shape: blob([[20, 34], [36, 34], [43, 50], [46, 72], [32, 68], [20, 73], [10, 70], [14, 48]]), colors: C.black, round: 8, light: 0.1, drop: [2, 3], relief: (x, y) => noise(x / 3, y / 11, 17) * 3 })
      for (const y of [40, 45.4, 51]) p.add({ shape: ell(27, y, 1.3, 1.3), colors: C.brass, round: 1.2, light: 0.1 })
      p.add({ shape: stroke([[18, 37, 2], [28, 34.6, 2.4], [38, 37, 2]]), colors: C.leather, round: 2, light: 0.04 })
      p.add({ shape: ell(27, 25, 7.4, 8.4), colors: C.black, round: 6, light: 0.12, drop: [1, 3] })
      // The beak
      p.add({ shape: blob([[22, 23], [31, 22], [37, 26], [44, 33], [46, 38], [40, 36], [32, 33], [24, 32]]), colors: C.bone, round: 4.4, light: -0.02, drop: [1, 3] })
      p.hair([[26, 29.6], [34, 30.4], [44, 36.4]], '#6a5844')
      for (const [x, y] of [[36, 30], [38.6, 31.6]]) p.speck(x, y, '#2a1c14')
      for (const x of [23.4, 31]) {
        p.add({ shape: ell(x, 24, 3, 3), colors: C.brass, round: 2, light: 0.16 })
        p.paint(ell(x, 24, 2, 2), '#4a0c10').speck(x - 0.8, 23, '#ffd0c0')
      }
      p.add({ shape: ell(26, 17, 14, 3), colors: C.black, round: 2.4, light: 0.22, drop: [2, 3] })
      p.add({ shape: blob([[18.6, 16], [20, 8], [27, 6.4], [33, 9], [34, 16]]), colors: C.black, round: 5, light: 0.16, drop: [1, 2] })
      p.add({ shape: stroke([[19, 14.6, 1.1], [33.6, 14.6, 1.1]]), colors: C.blood, round: 1.2, light: 0.14 })
      // Sleeve, glove and censer
      p.add({ shape: stroke([[35, 40, 4], [43, 46, 3]]), colors: C.black, round: 3.4, light: 0.2, drop: [1, 3] })
      p.add({ shape: ell(44.4, 46.6, 2.6, 2.6), colors: C.leather, round: 2.2, light: 0.12 })
      for (const s of [-1, 1]) p.path([[44.6, 47], [50 + s * 3.6, 55]], '#8a8890')
      p.add({ shape: ell(50, 58, 5, 4.4), colors: C.brass, round: 4, light: 0.02, drop: [1, 3] })
      p.add({ shape: ell(50, 54.8, 4, 1.6), colors: C.brass, round: 1.6, light: 0.22 })
      for (const k of [-2.4, 0, 2.4]) p.paint(ell(50 + k, 58.4, 0.7, 1.2), '#c8f050')
    },
    fx: (p) => {
      for (const [x, y] of [[40, 14], [46, 22], [12, 28], [58, 24], [8, 44], [36, 8]]) p.speck(x, y, '#141008').speck(x + 0.6, y, '#141008').speck(x - 0.4, y - 0.6, '#b8c8a0').speck(x + 1, y - 0.6, '#b8c8a0')
      motes(p, 22, 34, 24, 62, 62, '#c8e858', { seed: 171 })
    },
    rim: [52, 46, '#b0d850'],
    critter: (p) => {
      // At least one of them covers its mouth
      rat(p, 9.6, 66, { s: 1.2, up: true })
      p.add({ shape: blob([[12, 49.6], [19, 49], [20.4, 54.6], [15.6, 57], [12.4, 54]]), colors: C.white, round: 2.4, light: 0.14, drop: [1, 2] })
      p.hair([[14, 51], [17, 54.6]], '#a8a0b0')
      for (const [x, y, dx, dy] of [[22, 49, 3, -2], [23, 53, 3.6, 0], [22, 56.6, 3, 1.6]]) p.hair([[x, y], [x + dx, y + dy]], '#d8d8c8')
    },
  }),

  // Night came early and nobody was told
  64: () => spell({
    place: (p) => { air(R.night, 0.04, 0.34, { seed: 173 })(p); stars(p, 44, 47, 48) },
    back: (p) => {
      p.glow(32, 20, 30, '#8a70c8', 0.4)
      rays(p, 32, 20, 34, 14.6, 26, ['#c8b0e8', '#6a50a0'], { width: 0.02 })
      p.add({ shape: ell(32, 20, 15.4, 15.4), colors: ramp('#a080d0', '#d8c0f8', '#fff8ff'), round: 4, light: 0.2, shadow: 0 })
      p.add({ shape: ell(31.2, 20.6, 13.8, 13.8), colors: C.black, flat: 0.02, shadow: 0.3 })
      p.paint(star(43.4, 11, 6, 0.14), '#ffffff')
      hills(p, 44, 10, R.night, { seed: 85, light: -0.04, sx: 10, peaks: true })
      hills(p, 55, 6, R.frost, { seed: 87, light: -0.1 })
    },
    light: [[32, 20, 30, 0.1], [32, 56, 30, 0.14, '#9ac8ff', 0.25]],
    mid: (p) => {
      // Where they stood is where they dozed off
      for (const [x, y, lean, k] of [[14, 40, 0.16, 1], [32, 45, -0.1, 0.88]]) {
        p.add({ shape: stroke([[x + 8 * k, y + 26 * k, 0.8], [x + 7 * k, y - 14 * k, 0.8]]), colors: R.wood, round: 1.2, light: 0.26 })
        p.add({ shape: poly([[x + 7 * k, y - 21 * k], [x + 9.2 * k, y - 14 * k], [x + 4.8 * k, y - 14 * k]]), colors: C.steel, round: 1.2, light: 0.2 })
        p.add({ shape: blob([[x - 7 * k, y + 7 * k], [x + 7 * k, y + 7 * k], [x + 9 * k, y + 28 * k], [x - 9 * k, y + 28 * k]]), colors: C.blue, round: 6, light: -0.08, drop: [1, 3] })
        const hx = x + lean * 20
        p.add({ shape: ell(hx, y + 2 * k, 5 * k, 5.6 * k), colors: C.ash, round: 4.4, light: 0.04, drop: [1, 3] })
        p.add({ shape: both(ell(hx + lean * 6, y - 0.4 * k, 6.4 * k, 6.4 * k), (a, b) => b < y - 0.2 * k), colors: C.steel, round: 5, light: 0.06, drop: [1, 3] })
        for (const s of [-1.9, 1.9]) p.hair([[hx + s - 1, y + 2 * k], [hx + s, y + 3 * k], [hx + s + 1, y + 2 * k]], INK)
        p.paint(ell(hx, y + 5.6 * k, 0.9, 1), '#2a1420')
        p.add({ shape: ell(x + 6.6 * k, y + 10 * k, 2 * k, 1.8 * k), colors: C.ash, round: 1.6, light: 0.1 })
        p.stain(both(box(x - 10, y - 8, x + 11, y + 30), (a, b) => noise(a / 2, b / 2, 25) > 0.58), C.ice, -0.04)
      }
    },
    fx: (p) => {
      for (const [x, y, k] of [[13.6, 31, 1], [10.6, 25, 1.3], [7, 18, 1.7], [39, 38, 0.9]]) p.path([[x - 1.6 * k, y - 1.6 * k], [x + 1.6 * k, y - 1.6 * k], [x - 1.6 * k, y + 1.6 * k], [x + 1.6 * k, y + 1.6 * k]], '#d8e8ff')
      motes(p, 26, 2, 40, 62, 66, '#d8f4ff', { seed: 177, plus: true })
    },
    front: (p) => {
      for (let x = 0; x < 34; x += 4) p.add({ shape: poly([[x - 2.4, 72], [x + noise(x, 3, 5) * 2 - 1, 62 + noise(x, 7, 9) * 5], [x + 2.4, 72]]), colors: C.ice, round: 1.6, light: -0.12, shadow: 0.2 })
      p.add({ shape: stroke([[70, 66, 3.6], [52, 60.6, 2.4], [40, 62, 1]]), colors: R.wood, round: 3, light: 0.1, relief: (a, b) => noise(a, b * 2, 5) * 1.6 })
    },
    rim: [32, 22, '#c0a8f0'],
    critter: (p) => {
      // It had only just woken up
      owl(p, 51, 60.8, { s: 1.14 })
      p.paint(ell(51, 49.6, 1.9, 2.4), '#2a0c10').paint(ell(51, 50.8, 1.1, 0.9), '#c85a50')
      for (const x of [48.15, 53.85]) p.paint(both(ell(x, 46.9, 3.1, 3.1), (a, b) => b < 46.7), '#63482e').hair([[x - 2.6, 46.8], [x + 2.6, 46.8]], INK)
    },
  }),

  // He goes where the strings say
  65: () => spell({
    place: air(R.void, 0.06, 0.4, { seed: 179, wave: 0.3 }),
    back: (p) => {
      for (const s of [-1, 1]) p.add({ shape: poly([[32 + s * 36, -2], [32 + s * 18, -2], [32 + s * 24, 24], [32 + s * 21, 48], [32 + s * 28, 68], [32 + s * 36, 70]]), colors: C.blood, round: 8, light: -0.1, relief: (x, y) => Math.sin(x * 1.15 + y * 0.06) * 3.4 })
      p.add({ shape: box(0, 66, 64, 90), colors: R.wood, round: 1, light: -0.06, shadow: 0, relief: (x, y) => ((x % 9) < 0.8 ? -1.6 : noise(x, y / 6, 3)) })
      p.add({ shape: box(-1, 65, 65, 68), colors: R.wood, round: 1.4, light: 0.2, shadow: 0.5 })
    },
    light: [[32, 46, 24, 0.24, '#b070ff', 0.25]],
    aura: (p) => {
      p.glow(32, 12, 18, '#a060f0', 0.55)
      p.paint(both(poly([[24, 14], [42, 14], [52, 68], [12, 68]]), (x, y) => (Math.floor(x * 2) + Math.floor(y * 2) * 3) % 17 === 0), '#6c3c94')
    },
    mid: (p) => {
      // The hand that rules
      p.add({ shape: stroke([[56, -8, 9], [44, 2, 5.4]]), colors: C.black, round: 7, light: 0.14, drop: [1, 3] })
      p.add({ shape: blob([[46, -2], [34, 0], [24, 4], [24, 8], [34, 10], [44, 9], [49, 4]]), colors: C.violet, round: 5, light: -0.02, drop: [1, 4] })
      for (const [pts] of [[[[30, 6, 2.2], [20, 8, 1.7], [15, 13, 0.7]]], [[[33, 9, 2], [28, 14, 1.5], [27, 19, 0.6]]], [[[41, 9, 2], [43, 15, 1.5], [40, 20, 0.6]]]]) p.add({ shape: stroke(pts), colors: C.violet, round: 2, light: 0.08, drop: [1, 2] })
      // The control bars
      p.add({ shape: stroke([[18, 15, 1.4], [46, 12, 1.4]]), colors: R.wood, round: 1.6, light: 0.3, drop: [1, 3] })
      p.add({ shape: stroke([[30, 9, 1.3], [34, 19, 1.3]]), colors: R.wood, round: 1.4, light: 0.18 })
      // The puppet
      const at = { head: [33, 34], lh: [13, 34], rh: [50, 44], lf: [25, 67], rf: [43, 62] }
      p.add({ shape: stroke([[26, 43, 2.8], [18, 40, 2.4], [...at.lh, 2]]), colors: C.steel, round: 2.6, light: 0.02, drop: [1, 3] })
      p.add({ shape: stroke([[40, 43, 2.8], [48, 38, 2.4], [...at.rh, 2]]), colors: C.steel, round: 2.6, light: 0.02, drop: [1, 3] })
      p.add({ shape: stroke([[30, 54, 3], [27, 60, 2.6], [...at.lf, 2]]), colors: C.steel, round: 2.8, light: -0.04 })
      p.add({ shape: stroke([[37, 54, 3], [45, 54, 2.6], [...at.rf, 2]]), colors: C.steel, round: 2.8, light: -0.04 })
      p.add({ shape: blob([[25, 40], [41, 40], [39, 52], [37, 56], [29, 56], [27, 52]]), colors: C.steel, round: 6, light: 0.06, drop: [1, 3] })
      p.add({ shape: cross(33, 42, 4, 12, 1.1), colors: C.crimson, round: 1.2, light: 0.04, shadow: 0.2 })
      p.add({ shape: stroke([[27, 52.4, 1.3], [39, 52.4, 1.3]]), colors: C.leather, round: 1.4, light: 0.1 })
      for (const [x, y] of [at.lf, at.rf]) p.add({ shape: ell(x + 1, y + 1, 3.6, 2.2), colors: C.leather, round: 2, light: 0.06 })
      for (const [x, y] of [at.lh, at.rh]) p.add({ shape: ell(x, y, 2.6, 2.6), colors: C.iron, round: 2.2, light: 0.2 })
      p.add({ shape: ell(33, 33, 6.4, 6.8), colors: C.steel, round: 5.4, light: 0.08, drop: [1, 4] })
      p.add({ shape: stroke([[28, 29.4, 1], [33, 27.6, 1.2], [39, 29.4, 1]]), colors: C.iron, round: 1.2, light: 0.2 })
      p.paint(box(28.4, 31.6, 37.8, 35), '#0c0610')
      for (const x of [30.6, 35.4]) p.paint(ell(x, 33.3, 1.2, 1), '#e8c0ff').glow(x, 33.3, 4.4, '#a050ff', 0.75)
      p.add({ shape: stroke([[34, 27, 1.6], [40, 24, 2], [44, 28, 0.6]]), colors: C.crimson, round: 2, light: 0.08 })
    },
    fx: (p) => {
      for (const [x1, y1, x2, y2] of [[19, 15, 13, 33], [25, 14.4, 30, 28], [45, 12.4, 50, 43], [38, 13, 37, 28], [22, 15, 25, 65], [42, 13, 44, 60]]) {
        p.path([[x1, y1], [x2, y2]], '#c8a0f8')
        p.speck((x1 + x2) / 2, (y1 + y2) / 2, '#ffffff')
      }
      motes(p, 18, 10, 14, 56, 62, '#d0a0ff', { seed: 181, plus: true })
    },
    rim: [32, 14, '#b080f0'],
    critter: (p) => {
      // A very small one, taking it well
      p.add({ shape: stroke([[50, 40, 0.8], [62, 39, 0.8]]), colors: R.wood, round: 1, light: 0.34 })
      for (const [x1, x2, y2] of [[52, 51.6, 51], [60, 57.4, 49]]) p.hair([[x1, 40], [x2, y2]], '#e8d8ff')
      rat(p, 54.6, 62.6, { s: 0.98, up: true })
      p.add({ shape: stroke([[56, 57, 0.9], [59.6, 53, 0.7]]), colors: C.blush, round: 1, light: 0.2 })
      p.paint(ell(60, 52.6, 1.1, 1.1), '#e8a09a')
      for (const k of [0, 2]) p.hair([[61.4 + k * 0.4, 50 - k], [62.6 + k * 0.4, 48.4 - k]], '#e8e0d8')
    },
  }),

  // They have the numbers. The goose has the nerve
  66: () => spell({
    place: (p) => { air(R.void, 0.1, 0.5, { seed: 183, wave: 0.5 })(p); stars(p, 10, 49, 24) },
    back: (p) => {
      moon(p, 42, 16, 9, ramp('#4a0c14', '#8a1c20', '#d8483a'))
      p.glow(42, 16, 20, '#c02828', 0.4)
      hills(p, 34, 6, R.night, { seed: 89, light: -0.12 })
      // Rank behind rank
      const rank = (n, y, k, colors, light, seed) => {
        for (let i = 0; i < n; i++) {
          const x = -2 + (i + 0.5) * (68 / n) + noise(i, seed, 3) * 3 - 1.5, top = y + noise(i, seed, 7) * 3
          p.hair([[x + 3.4 * k, top + 14 * k], [x + 3.4 * k, top - 9 * k]], '#56678a').speck(x + 3.4 * k, top - 10 * k, '#c8d0e8')
          p.add({ shape: any(ell(x, top, 3.4 * k, 4 * k), blob([[x - 5 * k, top + 3 * k], [x + 5 * k, top + 3 * k], [x + 6 * k, top + 26 * k], [x - 6 * k, top + 26 * k]])), colors, round: 3 * k, light, drop: [1, 2] })
          p.add({ shape: poly([[x - 3.6 * k, top - 1], [x - 4.6 * k, top - 6 * k], [x - 1, top - 3 * k]]), colors, round: 1, light: light + 0.06 })
          p.add({ shape: poly([[x + 3.6 * k, top - 1], [x + 4.6 * k, top - 6 * k], [x + 1, top - 3 * k]]), colors, round: 1, light: light + 0.06 })
          for (const s of [-1.4, 1.4]) p.speck(x + s * k, top + 0.4, '#ff4030').speck(x + s * k + 0.5, top + 0.4, '#ff4030')
        }
      }
      rank(11, 30, 0.6, R.night, 0.1, 11)
      rank(8, 37, 0.8, R.void, 0.02, 13)
      p.add({ shape: box(0, 66, 64, 90), colors: R.stone, round: 1, light: -0.26, shadow: 0 })
    },
    light: [[42, 16, 34, 0.08], [14, 60, 18, 0.16, '#c8d8ff', 0.2]],
    mid: (p) => {
      // The front line
      const shade = ramp('#020103', '#08050c', '#100a18', '#1c1228', '#2c1c3c', '#442c5c')
      for (const [x, y, k] of [[31, 36, 1.06], [52, 40, 1.14]]) {
        banner(p, x - 9 * k, y - 26 * k, 9 * k, 14 * k, shade, { bottom: y + 30 })
        p.add({ shape: blob([[x - 9 * k, y + 8 * k], [x, y + 5 * k], [x + 9 * k, y + 8 * k], [x + 11 * k, y + 34 * k], [x - 11 * k, y + 34 * k]]), colors: shade, round: 7, light: 0.1, drop: [2, 3], relief: (a, b) => noise(a / 3, b / 8, x) * 3 })
        for (const s of [-1, 1]) p.add({ shape: ell(x + s * 8 * k, y + 10 * k, 4.6 * k, 4 * k), colors: shade, round: 3, light: 0.24, drop: [1, 3] })
        p.add({ shape: ell(x, y, 5.6 * k, 6.4 * k), colors: shade, round: 5, light: 0.18, drop: [1, 4] })
        for (const s of [-1, 1]) p.add({ shape: stroke([[x + s * 4 * k, y - 3 * k, 1.5 * k], [x + s * 8.6 * k, y - 7 * k, 1 * k], [x + s * 8 * k, y - 12 * k, 0.4]]), colors: shade, round: 1.6, light: 0.3 })
        p.paint(box(x - 4 * k, y - 1, x + 4 * k, y + 1.6 * k), '#030104')
        for (const s of [-1, 1]) p.paint(ell(x + s * 2.2 * k, y + 0.3, 1.3 * k, 0.9 * k), '#ff5030').glow(x + s * 2.2 * k, y + 0.3, 4.4, '#ff2818', 0.75)
        p.add({ shape: stroke([[x + 10 * k, y + 30 * k, 0.9], [x + 12 * k, y - 8 * k, 0.9]]), colors: C.iron, round: 1.2, light: 0.1 })
        p.add({ shape: poly([[x + 12.4 * k, y - 16 * k], [x + 14.6 * k, y - 8 * k], [x + 9.8 * k, y - 8 * k]]), colors: C.steel, round: 1.4, light: 0.04 })
      }
    },
    fx: (p) => {
      motes(p, 30, 2, 8, 62, 64, '#ff5040', { seed: 187, tail: [0, -1.2] })
      puffs(p, [[24, 70, 6], [38, 72, 7], [52, 71, 6], [62, 68, 6]], R.void, { light: 0.14, seed: 37 })
    },
    rim: [42, 16, '#d04840'],
    critter: (p) => {
      // Halt
      p.glow(14, 56, 14, '#e8e8ff', 0.2)
      fowl(p, 13.6, 64.4, { goose: true, open: true, s: 1.34 })
      for (const [x1, y1, x2, y2] of [[26, 41, 29.6, 38.6], [27, 45, 31.4, 44.6], [24.6, 37.6, 26.4, 34]]) p.path([[x1, y1], [x2, y2]], '#f4f0e8')
    },
  }),

  // The end of the world, forecast: heavy, with rats taking precautions
  67: () => spell({
    place: air(R.hell, 0.14, 0.72, { seed: 189, wave: 0.5, sx: 9, sy: 4 }),
    back: (p) => {
      p.glow(32, 46, 34, '#ffa030', 0.35)
      p.lighten(ell(33, 17, 34, 19), (x, y) => 0.42 * Math.max(0, 1 - Math.hypot((x - 33) / 34, (y - 17) / 19)))
      p.glow(33, 17, 26, '#ff8020', 0.35)
      // The last dragon, black against its own fire
      const dragon = any(
        poly([[30, 16], [20, 8], [6, 7], [-3, 12], [7, 13], [3, 20], [13, 17], [12, 25], [21, 20], [24, 27], [31, 22]]),
        poly([[36, 16], [45, 7], [58, 4], [68, 9], [58, 11], [63, 18], [52, 16], [53, 24], [45, 19], [42, 26], [35, 22]]),
        blob([[30, 14], [36, 14], [38, 24], [35, 31], [31, 26], [28, 20]]),
        stroke([[31, 17, 3], [27, 11, 2], [29, 5, 2.4], [24, 4, 1]]),
        stroke([[34, 28, 2.4], [39, 34, 1.4], [46, 34, 0.7], [49, 30, 0.4]]),
        poly([[29, 4], [32, 0], [31, 5]]))
      p.add({ shape: dragon, colors: R.void, flat: 0.06, shadow: 0 })
      p.paint((x, y) => dragon(x, y) && !dragon(x, y + 0.9), '#e86a1c')
      p.paint(ell(26, 4, 0.8, 0.8), '#ffd040').glow(26, 4, 4, '#ffa020', 0.7)
      p.path([[23, 4.6], [18, 6], [14, 5]], '#f8b040').path([[23, 5.4], [19, 8], [17, 12]], '#e87020')
      // The city: spires and roofs cut against the blaze
      const city = any(
        box(-1, 50, 9, 68), poly([[-2, 51], [4, 42], [10, 51]]),
        box(11, 55, 19, 68), poly([[10, 56], [15, 49], [20, 56]]),
        box(22, 48, 28, 68), poly([[21, 49], [25, 37], [29, 49]]), box(24.6, 31, 25.6, 38), box(23, 33, 27, 34),
        box(30, 56, 41, 68), poly([[29, 57], [35.5, 50], [42, 57]]),
        box(43, 49, 49, 68), box(42, 46, 44, 49), box(45, 46, 47, 49), box(48, 46, 50, 49),
        box(52, 54, 65, 68), poly([[50, 55], [58, 46], [66, 55]]))
      p.add({ shape: city, colors: R.night, flat: 0.04, shadow: 0 })
      p.paint((x, y) => city(x, y) && !city(x, y - 0.9), '#a83c14')
      for (const [x, y] of [[3, 56], [6, 61], [14, 60], [25, 53], [25, 60], [33, 61], [37, 61], [46, 54], [46, 61], [56, 59], [60, 59]]) p.paint(box(x, y, x + 1.4, y + 2.6), '#ffb030').glow(x + 0.7, y + 1.3, 3, '#ff8018', 0.5)
      for (const [x, y, h] of [[15, 50, 8], [35, 51, 10], [58, 47, 9], [4, 43, 6]]) fire(p, x, y, h, 'fire', { sway: (x - 32) / 40 })
    },
    light: [[32, 52, 36, 0.14, '#ff9020', 0.2]],
    aura: (p) => {
      for (const [x, y, len, r] of [[16, 36, 26, 4.4], [50, 30, 22, 3.6], [36, 46, 16, 2.6], [61, 45, 14, 2]]) {
        for (const [k, w, c] of [[1, 1, '#7a1c10'], [0.74, 0.7, '#d85018'], [0.48, 0.46, '#f8a830'], [0.24, 0.26, '#fff0a0']]) p.paint(stroke([[x, y, r * w * 1.3], [x + len * k * 0.62, y - len * k, 0.3]]), c)
        p.glow(x, y, r * 3, '#ffb040', 0.55)
      }
    },
    mid: (p) => {
      for (const [x, y, r] of [[16, 36, 4.6], [50, 30, 3.8], [36, 46, 2.8], [61, 45, 2.2]]) {
        // A jagged rock, white hot on the side that leads
        const jag = Array.from({ length: 9 }, (_, i) => {
          const k = (1 + (noise(i, x, 3) - 0.5) * 0.7) * r, turn = (i / 9) * Math.PI * 2
          return [x + Math.cos(turn) * k, y + Math.sin(turn) * k]
        })
        p.add({ shape: poly(jag), colors: ramp('#070302', '#150806', '#26100a', '#3c1a0e', '#5a2a14', '#7e421c'), round: r * 0.8, light: 0.1, relief: (a, b) => noise(a * 1.1, b * 1.1, 7) * 3.4, drop: [1, 2] })
        for (const [i, j] of [[2, 3], [3, 4], [4, 5]]) p.path([jag[i], jag[j]], '#ffb030')
        p.path([jag[3], jag[4]], '#fff0a0').hair([[x - r * 0.5, y + r * 0.2], [x, y], [x + r * 0.2, y - r * 0.5]], '#ff8a20').glow(x - r * 0.5, y + r * 0.5, r * 1.6, '#ffb030', 0.5)
      }
    },
    fx: (p) => { motes(p, 46, 2, 2, 62, 64, '#ffc848', { seed: 191, tail: [0.5, -1.6] }) },
    front: (p) => {
      column(p, 5, 34, 72, 5, R.night, { broken: true, light: 0.02 })
      p.add({ shape: (x, y) => y > 64 - Math.max(0, 1 - Math.abs(x - 46) / 16) * 7 - noise(x / 3.4, 9, 5) * 4, colors: R.stone, round: 3, light: -0.24, relief: (x, y) => noise(x / 3, y / 3, 27) * 3, shadow: 0 })
      p.add({ shape: stroke([[18, 68, 2], [34, 62, 1.6]]), colors: R.wood, round: 2, light: 0.04 })
    },
    rim: [32, 40, '#ffb040'],
    critter: (p) => {
      // Prepared
      rat(p, 45.6, 62.6, { s: 1.14, up: true })
      p.add({ shape: stroke([[50.6, 56, 0.7], [48.4, 40.6, 0.7]]), colors: C.bone, round: 1, light: 0.14 })
      p.add({ shape: both(ell(48, 44.6, 13, 9.4), (x, y) => y < 43.6 - Math.abs(Math.sin((x - 48) * 0.72)) * 2.2), colors: C.blue, round: 7, light: 0.12, drop: [1, 3] })
      for (const k of [-8.4, 0, 8.4]) p.hair([[48, 35.4], [48 + k * 0.6, 37.6], [48 + k, 42]], '#0e1c34')
      p.add({ shape: ell(48, 34.6, 0.9, 1.4), colors: C.brass, round: 1, light: 0.2 })
      p.add({ shape: ell(50.4, 55.6, 1.6, 1.4), colors: C.blush, round: 1.2, light: 0.16 })
      p.path([[50.6, 56], [51, 58], [53, 57.6]], '#c8b090')
    },
  }),
}
