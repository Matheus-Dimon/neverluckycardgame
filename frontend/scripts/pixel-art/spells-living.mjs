import { C, R, air, any, arch, beam, blob, both, box, bricks, but, candle, chain, column, deadTree, ell, fire, glass, hills, moon, motes, noise, poly, puffs, ramp, rays, ring, runeRing, sparks, spell, star, stars, stroke, tombstone, town } from './spell-kit.mjs'
import { INK, bead, cat, crow, duck, goblin, mole, rat, snail } from './critters.mjs'

const spirit = ramp('#1c3040', '#2e5468', '#4a8098', '#78b0c0', '#b0dce0', '#eefcff')
/** A soul: a head, hollow eyes and a body that ends in mist. */
const soul = (p, x, y, k, { colors = spirit, lean = 0, open = false, glow = '#8ad8ff' } = {}) => {
  p.add({ shape: blob([[x, y - 8 * k], [x + 6 * k, y - 3 * k], [x + 7 * k, y + 8 * k], [x + (8 + lean) * k, y + 20 * k], [x + (3 + lean) * k, y + 26 * k], [x + lean * k, y + 20 * k], [x + (lean - 4) * k, y + 25 * k], [x - 7 * k, y + 14 * k], [x - 7 * k, y + 2 * k], [x - 5 * k, y - 5 * k]]), colors, round: 6, light: 0.02, relief: (a, b) => noise(a / 2.2, b / 8, x) * 2.4, drop: [1, 2] })
  for (const s of [-1, 1]) p.paint(ell(x + s * 2.3 * k, y, 1.5 * k, 1.8 * k), '#0d1c28')
  p.paint(open ? ell(x, y + 5 * k, 1.6 * k, 2.4 * k) : ell(x, y + 4.4 * k, 1.8 * k, 0.5 * k), '#0d1c28')
  return p.glow(x, y + 4 * k, 15 * k, glow, 0.4)
}

/* The spells of 1 January 2027: the light side's, by number. */
export const SPELLS_LIVING_LIGHT = {
  // It rained all month, nobody complained, and now there is not a barn big enough
  72: () => spell({
    place: air(R.dawn, 0.2, 0.86, { seed: 12, wave: 0.22 }),
    back: (p) => {
      p.add({ shape: ell(20, 30, 10, 10), colors: ramp('#e8a84a', '#ffd878', '#fff4c8'), round: 10, light: 0.2, shadow: 0 }).glow(20, 30, 30, '#ffc25a', 0.5)
      hills(p, 46, 8, R.dusk, { seed: 5, light: -0.06, sx: 14 })
      // The barn, already bursting
      p.add({ shape: poly([[42, 48], [42, 33], [50, 24], [58, 33], [58, 48]]), colors: C.crimson, round: 2, light: -0.06, shadow: 0 })
      p.paint(box(47, 38, 53, 48), '#1a0a0a').paint(poly([[46, 48], [47, 42], [50, 40], [54, 43], [55, 48]]), '#d8a030')
      // Fields to the horizon
      p.add({ shape: (x, y) => y > 46 + Math.sin(x / 9) * 1.6, colors: C.gold, round: 2, light: -0.2, shadow: 0, relief: (x, y) => Math.sin((x - 32) * 26 / (y - 34)) * 2 })
    },
    light: [[20, 32, 34, 0.16, '#ffd28a', 0.3], [34, 60, 24, 0.14]],
    mid: (p) => {
      // The horn of plenty, and everything that comes out of it
      p.add({ shape: stroke([[5, 45, 1.2], [9, 52, 4], [20, 58, 8], [30, 60, 11]]), colors: C.brass, round: 7, light: -0.1, drop: [1, 4], relief: (x, y) => Math.sin((x + y * 0.4) * 1.5) * 1.6 })
      p.add({ shape: ring(32, 60, 6.4, 12, 2), colors: C.brass, round: 2, light: 0.14 })
      const fruit = [[36, 66, 5, C.crimson], [45, 68, 5.4, C.gold], [40, 59, 4.6, C.grass], [53, 69, 4.2, C.crimson], [48, 60, 4.4, C.fire], [36, 53, 3.6, C.plum], [43, 52, 3.2, C.plum], [39.5, 48, 3, C.plum]]
      for (const [x, y, r, colors] of fruit) p.add({ shape: ell(x, y, r, r * 0.94), colors, round: r, light: 0.14, drop: [1, 3] }).speck(x - r * 0.4, y - r * 0.5, '#fff6d8')
      for (const [x, y] of [[36, 61.4], [45, 63], [53, 65]]) p.hair([[x, y], [x + 1, y - 2]], '#3a2414')
      // A loaf, and the pumpkin nobody can lift
      p.add({ shape: blob([[50, 76], [56, 70], [63, 72], [65, 78], [58, 81]]), colors: C.leather, round: 4, light: 0.28, drop: [1, 3] })
      for (const x of [55, 58, 61]) p.hair([[x - 1, 76.6], [x + 1, 73.4]], '#f0d8a0')
    },
    fx: (p) => motes(p, 26, 4, 24, 60, 64, '#ffe08a', { seed: 41, plus: true }),
    front: (p) => {
      for (const [x, h] of [[2, 30], [7, 22], [12, 27], [17, 18], [60, 20]]) {
        p.path([[x, 92], [x + 1, 92 - h]], '#a8782a')
        for (let i = 0; i < 5; i++) for (const s of [-1, 1]) p.add({ shape: ell(x + 1 + s * 1.5, 92 - h + i * 2.4, 1.3, 1.6), colors: C.gold, round: 1, light: 0.2, shadow: 0.2 })
      }
    },
    rim: [20, 30, '#ffd28a'],
    critter: (p) => mole(p, 16, 84),
  }),

  // The bigger they come, the better they fit in the jar
  73: () => spell({
    place: (p) => bricks(p, box(0, 0, 64, 90), R.stone, { bw: 12, bh: 8, light: -0.2, seed: 31 }),
    back: (p) => {
      column(p, 6, 8, 70, 4, R.stone)
      column(p, 58, 8, 70, 4, R.stone)
      beam(p, [32, -2, 6], [32, 70, 17], 0.3)
      // The shadow of who he was a moment ago
      p.add({ shape: any(ell(32, 24, 9, 10), blob([[14, 42], [22, 32], [42, 32], [50, 42], [52, 64], [12, 64]]), poly([[24, 20], [16, 6], [29, 15]]), poly([[40, 20], [48, 6], [35, 15]])), colors: R.void, flat: 0.16, shadow: 0 })
      p.add({ shape: box(0, 68, 64, 90), colors: R.stone, round: 1, light: -0.06, shadow: 0, relief: (x, y) => ((Math.floor(x / 9) + Math.floor(y / 5)) % 2 ? 0.8 : -0.8) })
    },
    light: [[32, 62, 24, 0.24, '#fff0b0', 0.35]],
    aura: (p) => {
      runeRing(p, 32, 72, 22, 6, '#ffe08a', '#c8903a')
      // What was taken from him goes up
      for (const [x, y, r] of [[24, 46, 2.4], [40, 40, 2], [30, 34, 1.6], [37, 52, 1.8]]) p.paint(star(x, y, r), '#fff0b0').glow(x, y, 6, '#ffd45a', 0.5)
    },
    mid: (p) => {
      // The armour, empty, in a heap around him
      p.add({ shape: blob([[10, 66], [16, 57], [24, 58], [26, 68], [18, 73], [11, 72]]), colors: C.iron, round: 5, light: 0.14, drop: [1, 3] })
      p.paint(ell(21, 62, 3, 3.4), '#07060a')
      p.add({ shape: blob([[40, 62], [47, 56], [56, 60], [57, 70], [48, 74], [41, 71]]), colors: C.iron, round: 5, light: 0.1, drop: [1, 3] })
      for (const s of [-1, 1]) p.add({ shape: stroke([[48 + s * 5, 60, 1.8], [48 + s * 9, 54, 1.4], [48 + s * 8, 48, 0.5]]), colors: C.bone, round: 1.5, light: 0.1 })
      p.add({ shape: stroke([[8, 78, 1.6], [56, 79, 1.2]]), colors: C.iron, round: 1.4, light: 0.24 })
      p.add({ shape: poly([[50, 74], [60, 76], [60, 82], [50, 83]]), colors: C.iron, round: 2, light: 0.2 })
      // And he, as he is: one and one
      p.add({ shape: blob([[28, 66], [36, 66], [38, 76], [26, 76]]), colors: C.leather, round: 3, light: 0.14, drop: [1, 3] })
      p.add({ shape: ell(32, 61, 5, 5.2), colors: C.goblin, round: 4, light: 0.1 })
      for (const s of [-1, 1]) {
        p.add({ shape: poly([[32 + s * 4, 59], [32 + s * 11, 56], [32 + s * 5, 63]]), colors: C.goblin, round: 1.6, light: 0.08 })
        bead(p, 32 + s * 2, 60.6, 1.5, { white: true, look: [0, -0.6] })
      }
      p.paint(ell(32, 64.4, 1.3, 1), INK)
    },
    rim: [32, 40, '#ffe8b0'],
    critter: (p) => snail(p, 14, 82),
  }),

  // It weighs everybody by the same measure. That is the problem
  80: () => spell({
    place: air(R.dusk, 0.1, 0.5, { seed: 44, wave: 0.4 }),
    back: (p) => {
      puffs(p, [[8, 8, 12], [56, 10, 13], [30, 2, 10], [46, 24, 7], [14, 26, 7]], R.smoke, { light: -0.04, seed: 8 })
      for (const x of [3, 61]) column(p, x, 16, 74, 5, R.warm)
      p.add({ shape: box(0, 70, 64, 90), colors: R.warm, round: 1, light: -0.1, shadow: 0 })
    },
    light: [[32, 24, 34, 0.18, '#ffd27a', 0.4], [32, 66, 24, 0.1]],
    aura: (p) => rays(p, 32, 16, 24, 9, 36, ['#8a5a20', '#c8903a']),
    mid: (p) => {
      // Justice, in stone: blindfolded, and with a sword all the same
      p.add({ shape: blob([[26, 24], [38, 24], [43, 32], [44, 56], [47, 74], [17, 74], [20, 56], [21, 32]]), colors: C.bone, round: 7, light: -0.02, relief: (x) => Math.sin((x - 32) * 1.1) * 1.6, drop: [1, 4] })
      p.add({ shape: ell(32, 17, 6, 7), colors: C.bone, round: 5, light: 0.24 })
      p.add({ shape: blob([[25, 18], [25, 10], [32, 6.5], [39, 10], [39, 18], [36, 12], [28, 12]]), colors: C.bone, round: 3, light: 0.02, relief: (x) => Math.sin(x * 2) })
      p.add({ shape: poly([[25.4, 14.4], [38.6, 14.4], [38.6, 18], [25.4, 18]]), colors: C.crimson, round: 1.4, light: 0.08 }).add({ shape: poly([[38, 15], [44, 20], [41, 24]]), colors: C.crimson, round: 1.2, light: 0.04 })
      p.hair([[30.4, 21], [33.6, 21]], '#5a4838')
      // The arm up, and the balance that hangs from it
      p.add({ shape: stroke([[25, 29, 2.8], [20, 20, 2.3], [25, 8, 1.9], [29, 2, 1.8]]), colors: C.bone, round: 2.4, light: 0.06, shadow: 0 })
      p.add({ shape: stroke([[9, 12, 1.3], [32, 3, 1.8], [56, -2, 1.3]]), colors: C.brass, round: 1.8, light: 0.2, shadow: 0 })
      for (const [x, y, h] of [[10, 12, 34], [55, -1, 30]]) {
        for (const s of [-1, 0, 1]) p.path([[x, y], [x + s * 7.4, y + h]], s ? '#cf9a3a' : '#8a6424')
        p.add({ shape: both(ell(x, y + h, 9, 6), (a, b) => b > y + h - 0.6), colors: C.brass, round: 3, light: 0.14, drop: [1, 3] })
      }
      // The heavy pan: a giant who was sure of himself. The light one: a field mouse
      p.add({ shape: blob([[4, 45], [6, 36], [10, 33], [15, 36], [17, 45]]), colors: C.iron, round: 4, light: 0.06 })
      p.add({ shape: ell(10.6, 32, 3.6, 3.8), colors: C.tan, round: 3, light: 0.06 })
      for (const s of [-1, 1]) { p.add({ shape: poly([[10.6 + s * 2.6, 30], [10.6 + s * 7, 25], [10.6 + s * 4, 31]]), colors: C.bone, round: 1, light: 0.1 }); bead(p, 10.6 + s * 1.5, 31.8, 0.9) }
      p.hair([[9, 34.2], [12.2, 34.2]], INK)
      p.add({ shape: stroke([[38, 32, 2.6], [45, 42, 2.2], [43, 50, 2]]), colors: C.bone, round: 2.4, light: 0.04 })
      p.add({ shape: poly([[42, 46], [44.6, 46], [44, 78], [43.3, 82], [42.6, 78]]), colors: C.steel, round: 1.4, light: 0.24 }).add({ shape: poly([[38.6, 51], [48, 51], [48, 53], [38.6, 53]]), colors: C.brass, round: 1, light: 0.2 })
      rat(p, 53, 28.4, { s: 0.6 })
    },
    fx: (p) => motes(p, 20, 6, 30, 58, 70, '#ffd98a', { seed: 46 }),
    rim: [32, 10, '#f8c868'],
    critter: (p) => cat(p, 20, 74),
  }),

  // Whoever learned the chorus cannot die before the last verse
  82: () => spell({
    place: (p) => bricks(p, box(0, 0, 64, 90), R.stone, { bw: 13, bh: 8, light: -0.18, seed: 15 }),
    back: (p) => {
      glass(p, 32, 20, 12, 46, ['#8a6a1c', '#b8862c', '#7a1c22', '#1f4a78'])
      // The pipes of the organ, on both sides
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
        const x = 32 + s * (17 + i * 4.4), top = 10 - i * 4
        p.add({ shape: box(x - 1.9, top, x + 1.9, 58), colors: C.brass, round: 2, light: -0.06 })
        p.paint(poly([[x - 1.4, 50], [x + 1.4, 50], [x, 46]]), '#1a0f08')
      }
      p.add({ shape: box(0, 58, 64, 90), colors: R.wood, round: 2, light: -0.08, shadow: 0 })
    },
    light: [[32, 30, 32, 0.22, '#ffe08a', 0.4], [32, 62, 26, 0.18, '#ffe8a0', 0.3]],
    aura: (p) => { rays(p, 32, 30, 28, 15, 40, ['#8a6420', '#e0b040']); p.glow(32, 30, 24, '#ffe08a', 0.6) },
    mid: (p) => {
      const gold = ramp('#3a2208', '#7a4c14', '#c0862a', '#f0c04a', '#ffe894', '#fffbe0')
      // Those who sing: armour, light and no face
      for (const [x, y, k] of [[13, 48, 0.86], [51, 48, 0.86], [32, 42, 1.12]]) {
        p.add({ shape: blob([[x - 6 * k, y + 6 * k], [x + 6 * k, y + 6 * k], [x + 10 * k, y + 12 * k], [x + 9 * k, y + 32 * k], [x - 9 * k, y + 32 * k], [x - 10 * k, y + 12 * k]]), colors: gold, round: 6, light: -0.06, drop: [1, 4], relief: (a, b) => (Math.floor(b) % 6 === 0 ? -1.4 : 0) })
        for (const s of [-1, 1]) p.add({ shape: ell(x + s * 8.6 * k, y + 10 * k, 4.4 * k, 3.8 * k), colors: C.steel, round: 3, light: 0.14 })
        p.add({ shape: ell(x, y, 5.6 * k, 6.4 * k), colors: C.steel, round: 4.6, light: 0.1, drop: [1, 3] })
        p.paint(ell(x, y + 1.4 * k, 3.6 * k, 3.8 * k), '#fff6c8').paint(ell(x, y + 3.2 * k, 1.5 * k, 1.9 * k), '#a8641c').glow(x, y + 1, 11 * k, '#ffe08a', 0.8)
        for (const s of [-1, 1]) p.paint(ell(x + s * 1.7 * k, y + 0.2 * k, 0.6 * k, 0.8 * k), '#a8641c')
        p.paint(ring(x, y - 9 * k, 6 * k, 1.9 * k, 0.9), '#fff0a0').glow(x, y - 9 * k, 8 * k, '#ffd45a', 0.5)
      }
      p.add({ shape: poly([[22, 62], [32, 65], [42, 62], [42, 70], [32, 73], [22, 70]]), colors: C.bone, round: 2, light: 0.18, drop: [1, 3] })
      p.hair([[32, 65], [32, 73]], '#6e5440')
    },
    fx: (p) => {
      for (const [x, y] of [[8, 30], [21, 20], [44, 18], [57, 32], [25, 8], [40, 6]]) { p.paint(ell(x, y, 1.6, 1.2), '#fff6c8').path([[x + 1.2, y], [x + 1.2, y - 5.4], [x + 3.6, y - 4]], '#fff6c8').glow(x, y - 2, 6, '#ffd45a', 0.6) }
      motes(p, 18, 6, 8, 58, 44, '#ffe8a0', { seed: 61 })
    },
    rim: [32, 24, '#ffe08a'],
    critter: (p) => duck(p, 52, 80),
  }),

  // A heart with a mane, and the one it was borrowed for
  83: () => spell({
    place: (p) => bricks(p, box(0, 0, 64, 90), R.warm, { bw: 13, bh: 8, light: -0.18, seed: 27 }),
    back: (p) => {
      for (const x of [4, 60]) column(p, x, 6, 74, 5, R.warm)
      p.add({ shape: box(0, 70, 64, 90), colors: R.warm, round: 1, light: -0.08, shadow: 0 })
    },
    light: [[32, 32, 34, 0.24, '#ffb04a', 0.45], [32, 72, 22, 0.14, '#ffc25a', 0.3]],
    aura: (p) => { rays(p, 32, 32, 24, 15, 40, ['#8a3a14', '#e08a2a']); p.glow(32, 32, 26, '#ffa83a', 0.6) },
    mid: (p) => {
      // The mane: two rounds of locks, the long ones behind
      const locks = (n, from, to, wide, colors, light, turn) => {
        for (let i = 0; i < n; i++) {
          const a = ((i + turn) / n) * Math.PI * 2, sway = a + 0.16, reach = to + Math.sin(i * 2.7) * 1.8
          const at = (angle, r) => [32 + Math.cos(angle) * r, 33 + Math.sin(angle) * r * 1.04]
          p.add({ shape: poly([at(a - wide, from), at(a + wide, from), at(sway, reach)]), colors, round: 3, light, relief: (x, y) => Math.sin(Math.atan2(y - 33, x - 32) * 34) * 1.2, drop: [1, 2] })
        }
      }
      locks(16, 15, 28, 0.3, C.leather, 0.16, 0)
      p.add({ shape: ell(32, 33, 18, 18.6), colors: C.leather, round: 6, light: 0.16, shadow: 0 })
      locks(14, 14, 24, 0.32, C.fire, 0.06, 0.5)
      p.add({ shape: ell(32, 33, 16, 16.6), colors: C.fire, round: 6, light: 0.02, shadow: 0 })
      locks(13, 12, 20, 0.34, C.gold, 0.06, 0.2)
      // The heart, which has a face: it is a lion's
      p.add({ shape: blob([[32, 24.5], [36, 20], [42, 20.4], [45.6, 26], [44, 34], [38, 42], [32, 48], [26, 42], [20, 34], [18.4, 26], [22, 20.4], [28, 20]]), colors: C.crimson, round: 9, light: 0.22, drop: [1, 4] })
      p.add({ shape: stroke([[32, 24, 2.2], [32.6, 17, 2], [37, 12.6, 1.6]]), colors: C.crimson, round: 2, light: 0.14 })
      p.add({ shape: stroke([[30, 23, 1.8], [27, 16.6, 1.4]]), colors: C.crimson, round: 1.6, light: 0.04 })
      for (const s of [-1, 1]) {
        p.paint(poly([[32 + s * 3.4, 30.4], [32 + s * 10, 26.6], [32 + s * 9, 31.6], [32 + s * 5, 32.4]]), '#fff0a0').glow(32 + s * 7, 30, 6, '#ffd45a', 0.7)
        p.paint(ell(32 + s * 6.4, 30, 0.8, 1.7), '#3a0d0c')
        p.hair([[32 + s * 2.6, 28.2], [32 + s * 10.6, 24.2]], '#26060c')
        p.hair([[32 + s * 5, 36.4], [32 + s * 12, 35]], '#ffe8b0').hair([[32 + s * 5, 37.6], [32 + s * 11, 38.4]], '#ffe8b0')
      }
      p.paint(poly([[29.6, 33.6], [34.4, 33.6], [32, 36]]), '#1a0508')
      // The roar
      p.paint(blob([[28, 37.6], [32, 36.8], [36, 37.6], [35.4, 42], [32, 44.4], [28.6, 42]]), '#1a0508')
      for (const s of [-1, 1]) p.paint(poly([[32 + s * 3.4, 37.6], [32 + s * 1.5, 37.6], [32 + s * 2.5, 40.6]]), '#fff6d8')
      p.paint(ell(32, 42.6, 1.8, 1.2), '#c8404a')
    },
    fx: (p) => { sparks(p, 32, 33, 18, 27, 34, { seed: 9 }); motes(p, 20, 6, 8, 58, 60, '#ffd98a', { seed: 23 }) },
    rim: [32, 34, '#ffc25a'],
    critter: (p) => cat(p, 32, 80),
  }),
}

/* …and the dark side's. */
export const SPELLS_LIVING_DARK = {
  // It asks for very little: one of yours
  70: () => spell({
    place: (p) => bricks(p, box(0, 0, 64, 90), R.hell, { bw: 12, bh: 7, light: -0.26, seed: 23 }),
    back: (p) => {
      p.add({ shape: arch(32, 24, 17, 66), colors: R.hell, flat: 0.16, shadow: 0.5 })
      for (const s of [-1, 1]) { chain(p, 32 + s * 24, -2, 32 + s * 24, 26); p.add({ shape: both(ell(32 + s * 24, 29, 5, 4), (x, y) => y > 28), colors: C.iron, round: 2, light: 0.1 }); fire(p, 32 + s * 24, 28, 8) }
      p.add({ shape: box(0, 66, 64, 90), colors: R.hell, round: 1, light: -0.14, shadow: 0 })
    },
    light: [[32, 34, 28, 0.2, '#ff5a2a', 0.35]],
    aura: (p) => { p.glow(32, 34, 26, '#ff3a1a', 0.6); runeRing(p, 32, 70, 27, 7, '#ff5a3a', '#8c2a1a') },
    mid: (p) => {
      // The altar, and the channels cut in it
      p.add({ shape: poly([[10, 60], [54, 60], [58, 66], [54, 82], [10, 82], [6, 66]]), colors: R.stone, round: 4, light: 0.12, drop: [1, 4], relief: (x, y) => noise(x / 3, y / 3, 6) * 1.6 })
      p.paint(poly([[30, 61], [34, 61], [35, 66], [34, 80], [30, 80], [29, 66]]), '#8c1a1a').hair([[31, 62], [31, 79]], '#e0452a')
      for (const s of [-1, 1]) p.hair([[32, 63], [32 + s * 12, 64], [32 + s * 18, 67]], '#8c1a1a')
      // The knife hangs by itself, point down
      p.add({ shape: blob([[32, 58], [28.6, 50], [30.4, 42], [27.6, 35], [29, 27], [35, 27], [36.4, 35], [33.6, 42], [35.4, 50]]), colors: C.iron, round: 3, light: 0.24, drop: [1, 3] })
      p.hair([[32, 29], [31.4, 42], [32, 56]], '#ff6a4a').glow(32, 44, 12, '#ff3a1a', 0.6)
      p.add({ shape: poly([[22, 24], [42, 24], [44, 21], [40, 27.6], [24, 27.6], [20, 21]]), colors: C.brass, round: 2, light: 0.14 })
      p.add({ shape: box(29.6, 11, 34.4, 24), colors: C.blood, round: 2, light: 0.14, relief: (x, y) => Math.sin((y + x * 0.4) * 2) * 1.2 })
      p.add({ shape: ell(32, 8, 4.6, 4.6), colors: C.bone, round: 3.6, light: 0.14 })
      for (const s of [-1, 1]) p.paint(ell(32 + s * 1.8, 8, 1.2, 1.3), INK).speck(32 + s * 1.8, 8, '#ff5a3a')
    },
    fx: (p) => { sparks(p, 32, 58, 14, 6, 20, { from: -Math.PI, to: 0, colors: ['#8c1a1a', '#e0452a', '#ffb08a'], seed: 9 }); motes(p, 14, 10, 30, 54, 60, '#ff7a3a', { seed: 18, tail: [0, -2] }) },
    front: (p) => { candle(p, 6, 86, 12); candle(p, 11, 89, 7); candle(p, 58, 86, 10) },
    rim: [32, 40, '#ff6a3a'],
    // The volunteer has just understood
    critter: (p) => goblin(p, 46, 76),
  }),

  // The first one pulls the second, and the second did nothing wrong
  73: () => spell({
    place: air(R.void, 0.12, 0.4, { seed: 29, wave: 0.44 }),
    back: (p) => {
      for (const x of [4, 60]) { column(p, x, 10, 80, 5, R.void); }
      puffs(p, [[10, 74, 10], [30, 80, 12], [54, 76, 11]], R.void, { light: 0.1, seed: 6 })
    },
    light: [[32, 40, 32, 0.16, '#9a6aff', 0.3]],
    mid: (p) => {
      const violet = ramp('#1a1030', '#36205c', '#5c3a92', '#8a62c8', '#c0a0f0', '#f2e8ff')
      // The three, tied by what holds them in
      soul(p, 14, 22, 0.94, { colors: violet, glow: '#a070ff', open: true, lean: 3 })
      soul(p, 50, 26, 0.94, { colors: violet, glow: '#a070ff', open: true, lean: -3 })
      soul(p, 32, 40, 1.3, { colors: spirit, glow: '#8ad8ff', open: true })
      chain(p, -2, 6, 14, 32, C.iron, { r: 2.4, light: 0.16 })
      chain(p, 14, 33, 32, 50, C.iron, { r: 2.4, light: 0.2 })
      chain(p, 32, 50, 50, 37, C.iron, { r: 2.4, light: 0.2 })
      chain(p, 50, 37, 66, 12, C.iron, { r: 2.4, light: 0.16 })
      for (const [x, y] of [[14, 33], [32, 50], [50, 37]]) p.add({ shape: ring(x, y, 3.6, 3.6, 1.6), colors: C.iron, round: 1.4, light: 0.24, drop: [1, 3] }).glow(x, y, 8, '#c8a0ff', 0.7)
    },
    fx: (p) => { for (const [x, y] of [[23, 42], [41, 44], [6, 18], [59, 23]]) { p.paint(star(x, y, 3.4), '#f4e8ff').glow(x, y, 8, '#b080ff', 0.7) } motes(p, 20, 4, 10, 60, 66, '#c8a0ff', { seed: 33, tail: [0, 2] }) },
    front: (p) => {
      // The hand that holds the other end
      p.add({ shape: stroke([[70, 92, 8], [56, 82, 6]]), colors: C.night, round: 5, light: 0.08 })
      p.add({ shape: ell(51, 79, 5, 4.4), colors: C.bone, round: 3, light: 0.14 })
      for (let i = 0; i < 4; i++) p.add({ shape: stroke([[48 + i * 2.4, 76, 1.2], [46.6 + i * 2.5, 81, 1]]), colors: C.bone, round: 1, light: 0.2 })
      chain(p, 47, 79, 26, 90, C.iron, { r: 2, light: 0.1 })
    },
    rim: [32, 36, '#b890ff'],
    critter: (p) => cat(p, 15, 82),
  }),

  // And then, for the first time in the whole dungeon, one could think
  77: () => spell({
    place: air(R.night, 0.14, 0.5, { seed: 52, wave: 0.3 }),
    back: (p) => {
      stars(p, 18, 21, 30)
      moon(p, 52, 12, 5)
      hills(p, 52, 7, R.night, { seed: 41, light: -0.16 })
      town(p, 60, R.night, { seed: 23, lights: null })
      p.add({ shape: box(0, 64, 64, 90), colors: R.grave, round: 2, light: -0.16, shadow: 0, relief: (x, y) => noise(x / 4, y / 3, 5) * 2 })
    },
    light: [[32, 34, 30, 0.2, '#8a7ac8', 0.3]],
    aura: (p) => { for (const r of [18, 23, 28]) p.paint(but(ring(32, 32, r, r, 0.9), (x) => Math.abs(x - 32) < 5), r === 23 ? '#6a5ab0' : '#3e3478'); p.glow(32, 32, 24, '#7a6ad0', 0.5) },
    mid: (p) => {
      // A mouth as big as the sky, sewn
      const lips = ramp('#1a0a14', '#3c1428', '#6a2440', '#984058', '#c87080', '#f0a8b0')
      p.add({ shape: blob([[10, 32], [18, 24], [27, 21], [32, 23.5], [37, 21], [46, 24], [54, 32], [44, 33.6], [32, 33], [20, 33.6]]), colors: lips, round: 5, light: 0.1, drop: [1, 3] })
      p.add({ shape: blob([[10, 32], [20, 34], [32, 33.4], [44, 34], [54, 32], [46, 42], [32, 46], [18, 42]]), colors: lips, round: 6, light: 0.02, drop: [1, 4] })
      p.path([[11, 32.4], [20, 33.8], [32, 33.2], [44, 33.8], [53, 32.4]], '#0c0408')
      for (let i = 0; i < 7; i++) {
        const x = 14 + i * 6, d = i % 2 ? 1.6 : -1.6
        p.add({ shape: stroke([[x - d, 26 + Math.abs(i - 3) * 0.9, 0.9], [x + d, 41 - Math.abs(i - 3) * 1.1, 0.9]]), colors: C.bone, round: 1, light: 0.2, drop: [1, 2] })
        for (const y of [26 + Math.abs(i - 3) * 0.9, 41 - Math.abs(i - 3) * 1.1]) p.paint(ell(x + (y < 34 ? -d : d), y, 1, 0.9), '#14060c')
      }
      // The needle, still hanging from its thread
      p.path([[52, 38], [57, 46], [54, 54]], '#e0d4b4')
      p.add({ shape: stroke([[54, 53, 1.1], [50, 66, 0.4]]), colors: C.steel, round: 1, light: 0.3 })
      // Words that fell to the ground
      const shards = [[12, 70], [22, 74], [34, 71], [44, 76], [30, 79], [14, 80]]
      for (const [i, [x, y]] of shards.entries()) p.add({ shape: poly([[x - 3, y + 1], [x - 1, y - 2.4], [x + 3, y - 1], [x + 2, y + 2]]), colors: R.void, round: 1.4, light: 0.24 }).hair([[x - 1, y], [x + 1, y - 0.6 + (i % 2)]], '#b0a4f4')
    },
    rim: [32, 32, '#9a8ae0'],
    critter: (p) => crow(p, 51, 76),
  }),

  // One bell for each. It is going to be a long night
  82: () => spell({
    place: air(R.grave, 0.16, 0.5, { seed: 71, wave: 0.34 }),
    back: (p) => {
      moon(p, 14, 13, 7, ramp('#4a7a4a', '#8ac87a', '#dcffc0'))
      hills(p, 50, 8, R.grave, { seed: 19, light: -0.16 })
      deadTree(p, 6, 60, 32, R.night, { seed: 31 })
      p.add({ shape: (x, y) => y > 62 - noise(x / 8, 2, 7) * 3, colors: R.grave, round: 2, light: -0.12, shadow: 0, relief: (x, y) => noise(x / 3, y / 2, 4) * 2 })
      for (const [x, y, h, k] of [[10, 60, 8], [22, 57, 7, 'cross'], [56, 60, 9], [46, 56, 6, 'cross']]) tombstone(p, x, y, 3, h, R.stone, { kind: k || 'round' })
    },
    light: [[34, 40, 30, 0.2, '#8aff7a', 0.3], [32, 72, 24, 0.14, '#8aff7a', 0.25]],
    aura: (p) => { for (const r of [11, 16, 21]) p.paint(both(ring(34, 20, r, r, 0.8), (x, y) => y > 14), '#5a9a5a'); p.glow(34, 24, 22, '#8aff6a', 0.5) },
    mid: (p) => {
      // The bell that nobody rings
      p.add({ shape: stroke([[20, 3, 2], [50, 3, 2]]), colors: R.wood, round: 2, light: 0.1 })
      for (const x of [22, 48]) p.add({ shape: stroke([[x, 3, 1.8], [x, 62, 2.2]]), colors: R.wood, round: 2, light: 0.04 })
      p.add({ shape: blob([[35, 5], [41, 8], [42, 18], [46, 27], [24, 27], [28, 18], [29, 8]]), colors: C.iron, round: 6, light: 0.14, drop: [1, 4], relief: (x, y) => (Math.floor(y) === 20 ? -2 : 0) })
      p.add({ shape: poly([[23, 25], [47, 25], [48, 29], [22, 29]]), colors: C.iron, round: 2, light: 0.24 })
      p.add({ shape: ell(33, 31, 2.6, 2.6), colors: C.brass, round: 2, light: 0.14 })
      p.paint(ell(35, 16, 2.6, 2.8), '#0a1408').paint(ell(34, 15.6, 0.8, 0.9), '#b8ff7a').paint(ell(36.4, 15.6, 0.8, 0.9), '#b8ff7a')
      // The one that gets up again: the biggest of them
      const dead = ramp('#0c1a10', '#1e3a24', '#3a6a3c', '#62a058', '#a4d884', '#eaffd0')
      p.add({ shape: blob([[25, 50], [45, 50], [51, 58], [50, 78], [20, 78], [19, 58]]), colors: C.iron, round: 7, light: 0.02, drop: [1, 4], relief: (x, y) => (Math.floor(y) % 7 === 0 ? -1.6 : 0) })
      for (const s of [-1, 1]) {
        p.add({ shape: ell(35 + s * 14, 55, 6, 5), colors: C.iron, round: 4, light: 0.14 })
        p.add({ shape: stroke([[35 + s * 15, 58, 2.6], [35 + s * 20, 66, 2.2], [35 + s * 15, 74, 2]]), colors: dead, round: 2.4, light: 0.06 })
      }
      p.add({ shape: ell(35, 44, 6.4, 7.2), colors: dead, round: 5, light: 0.1, drop: [1, 3] })
      p.add({ shape: poly([[28, 41], [42, 41], [41, 36.6], [35, 34.6], [29, 36.6]]), colors: C.iron, round: 2.4, light: 0.16 })
      for (const s of [-1, 1]) p.paint(ell(35 + s * 2.6, 44, 1.8, 1.5), INK).paint(ell(35 + s * 2.6, 44, 0.9, 0.8), '#eaffb0').glow(35 + s * 2.6, 44, 6, '#8aff5a', 0.8)
      p.hair([[32, 48.4], [38, 48.4]], INK)
    },
    fx: (p) => { for (const [x, y, k] of [[11, 42, 0.46], [57, 38, 0.46], [54, 18, 0.36]]) soul(p, x, y, k, { colors: ramp('#16301c', '#2c5a34', '#4e9050', '#86c878', '#d0f8b0', '#f4ffe4'), glow: '#8aff7a', open: true }); motes(p, 16, 8, 50, 58, 76, '#b8ff8a', { seed: 77, tail: [0, -2] }) },
    front: (p) => puffs(p, [[4, 84, 8], [20, 88, 8], [42, 87, 9], [60, 84, 8]], R.grave, { light: 0.16, seed: 14 }),
    rim: [34, 22, '#a0f080'],
    critter: (p) => rat(p, 12, 77),
  }),
}
