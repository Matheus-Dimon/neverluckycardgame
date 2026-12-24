import { C, Picture, R, any, air, arch, banner, beam, blob, bolt, both, box, bricks, but, candle, chain, column, cross, deadTree, ell, fire, glass, hex, hills, moon, motes, noise, poly, puffs, ramp, rays, ring, rimToward, runeRing, sparks, spell, star, stars, stroke, tombstone, town } from './spell-kit.mjs'
import { bead, cat, crow, donkey, duck, fowl, goblin, mole, rat, snail, tortoise, INK } from './critters.mjs'

const BOOKS = [C.blood, C.blue, C.moss, C.leather, C.brown]

/** A shelf of books against the wall, dim. */
const shelf = (p, x, y, w, seed) => {
  for (let i = x; i < x + w; i += 2.6) {
    const h = 6 + noise(i, seed, 4) * 3.4
    p.add({ shape: box(i, y - h, i + 2.2, y), colors: BOOKS[Math.floor(noise(i, seed + 1, 3) * 5)], round: 1, light: -0.22, shadow: 0 })
    p.hair([[i + 0.3, y - h + 2], [i + 1.8, y - h + 2]], '#8a6c3a')
  }
  p.add({ shape: box(x - 1, y, x + w + 1, y + 2), colors: R.wood, round: 1, light: -0.06 })
}

export const SPELLS_LIGHT = {
  // A page before the bell: the words rise from the book and gather into a shield
  41: () => spell({
    place: (p) => bricks(p, box(0, 0, 64, 90), R.warm, { bw: 11, bh: 7, light: -0.2 }),
    back: (p) => {
      // The window, and the morning in it
      p.add({ shape: arch(32, 25, 13.5, 52), colors: R.stone, round: 3, light: 0.08 })
      p.add({ shape: arch(32, 25, 11, 50), colors: R.dawn, flat: 0.5, shadow: 0, shade: (x, y) => 0.25 + (y / 50) * 1.6 })
      p.add({ shape: ell(32, 46, 6, 6), colors: ramp('#e8a84a', '#ffd878', '#fff4c8'), round: 6, light: 0.2, shadow: 0 })
      p.add({ shape: both(arch(32, 25, 11, 50), (x, y) => y > 47 - noise(x / 5, 2, 3) * 5), colors: R.night, flat: 0.35, shadow: 0 })
      p.path([[32, 7], [32, 50]], '#1a1210').path([[21, 27], [43, 27]], '#1a1210').path([[21, 39], [43, 39]], '#1a1210')
      shelf(p, -2, 30, 16, 2)
      shelf(p, -2, 46, 16, 5)
      shelf(p, 50, 30, 16, 7)
      shelf(p, 50, 46, 16, 9)
      for (const [a, b, w] of [[20, -2, 7], [32, 8, 6], [42, 2, 5]]) p.lighten(poly([[a, 10], [a + w, 8], [a + w + b + 6, 66], [a + b - 2, 66]]), 0.09)
    },
    light: [[32, 30, 30, 0.14, '#ffd28a', 0.3], [32, 52, 24, 0.2, '#ffd878', 0.35]],
    aura: (p) => {
      // The shield the words make
      const shield = (k) => blob([[32, 14 - 2 * k], [32 + 8 * k, 17], [32 + 7 * k, 27], [32, 34 + 2 * k], [32 - 7 * k, 27], [32 - 8 * k, 17]])
      p.paint(but(shield(1.12), shield(0.9)), '#f6d878')
      p.paint(both(shield(0.86), (x, y) => (Math.floor(x * 2) + Math.floor(y * 2)) % 4 === 0), '#a8802c')
      p.paint(cross(32, 17, 3.6, 13, 0.7), '#fff6c8').glow(32, 23, 15, '#ffd25a', 0.55)
    },
    mid: (p) => {
      // The lectern and the open book
      p.add({ shape: poly([[29, 58], [35, 58], [37, 74], [27, 74]]), colors: R.wood, round: 3, light: -0.04 })
      p.add({ shape: poly([[13, 52], [51, 52], [55, 59], [9, 59]]), colors: R.wood, round: 2.6, light: 0.06, drop: [1, 3] })
      for (const s of [-1, 1]) p.add({ shape: blob([[32, 48], [32 + s * 9, 44.6], [32 + s * 19, 46.4], [32 + s * 21, 55], [32 + s * 10, 53], [32, 56.4]]), colors: C.bone, round: 3.4, light: 0.16, relief: (x, y) => Math.sin((y - Math.abs(x - 32) * 0.16) * 2.2) * 0.22 })
      for (const s of [-1, 1]) for (let k = 0; k < 4; k++) p.hair([[32 + s * 3.4, 49.6 + k * 1.5], [32 + s * 9, 46.8 + k * 1.6], [32 + s * 17.4, 48 + k * 1.7]], '#6e5440')
      p.hair([[32, 48.4], [32, 56]], '#4a3428')
      p.paint(poly([[33.4, 49], [35.6, 48.6], [36.6, 63], [35.2, 61.6], [33.8, 63]]), '#a02830')
      // A page on its way over
      p.add({ shape: poly([[32.4, 48], [37, 40.6], [46, 41.6], [41.6, 46], [33.6, 52]]), colors: C.white, round: 2, light: 0.2, shadow: 0.3 })
      p.hair([[35, 45], [42, 43.4]], '#8d7a5c').hair([[35, 47.4], [40.6, 45.4]], '#8d7a5c')
    },
    fx: (p) => {
      // The words that rise
      const glyphs = [[14, 43], [12, 36], [15, 29], [21, 21], [50, 44], [53, 36], [50, 28], [43, 20], [24, 40], [40, 37], [19, 45], [45, 43]]
      glyphs.forEach(([x, y], i) => {
        const c = i % 3 ? '#f8d878' : '#fff6d0'
        p.hair([[x - 1, y + 1], [x, y - 1], [x + 1, y + 0.4]], c)
        if (i % 2) p.hair([[x - 0.8, y - 0.2], [x + 1.4, y - 0.8]], c)
        else p.speck(x + 1.6, y - 1.6, c)
      })
      motes(p, 26, 8, 14, 56, 50, '#ffe8a0', { seed: 21, tail: [0, -2] })
    },
    front: (p) => {
      candle(p, 7, 66, 14)
      candle(p, 12, 68, 9, { w: 1.5 })
      p.add({ shape: ell(9.5, 67.6, 7, 2), colors: C.brass, round: 2, light: -0.1 })
    },
    critter: (p) => {
      // The squire dozes: two pages, if the battle is late
      p.add({ shape: blob([[46, 63], [53, 59], [61, 62], [63, 80], [44, 80]]), colors: C.leather, round: 6, drop: [1, 3] })
      p.add({ shape: ell(53, 54, 5.4, 5.6), colors: C.blush, round: 5, light: 0.02 })
      p.add({ shape: ell(54.6, 58.6, 1.6, 1.8), colors: C.night, flat: 0.2, shadow: 0.3 })
      p.hair([[49.6, 55], [51, 55.8], [52.4, 55]], INK).hair([[55.6, 55], [57, 55.6], [58.4, 54.8]], INK)
      p.add({ shape: both(ell(53.4, 51, 7.6, 7.6), (x, y) => y < 52 - (x - 53.4) * 0.16), colors: C.iron, round: 5, light: 0.14, drop: [1, 3] })
      p.add({ shape: stroke([[45.6, 53.4, 1.1], [61.4, 50.6, 1.1]]), colors: C.iron, round: 1.2, light: 0.22 })
      p.add({ shape: stroke([[46, 64, 2], [50, 68, 1.8]]), colors: C.leather, round: 2 })
      p.paint(ring(59, 47, 2, 2, 0.7), '#e8f0ff').paint(ring(61, 41.6, 1.4, 1.4, 0.6), '#aebce0').speck(62, 37, '#8a98c0')
    },
  }),

  // A prayer sends the arrow where it is needed
  42: () => spell({
    place: (p) => { air(R.night, 0.2, 0.55, { seed: 12 })(p); stars(p, 34, 5, 44) },
    back: (p) => {
      moon(p, 15, 19, 7.6)
      hills(p, 56, 10, R.night, { seed: 6, light: -0.26 })
      // The wall and its tower
      bricks(p, any(box(0, 62, 64, 90), box(0, 58, 6, 63), box(11, 58, 19, 63), box(24, 58, 30, 63), box(46, 56, 52, 63), box(57, 56, 64, 63)), R.stone, { bw: 9, bh: 5, light: -0.12 })
      bricks(p, any(box(48, 38, 64, 58), box(46.5, 33, 50, 38), box(53, 33, 57, 38), box(60, 33, 64, 38)), R.stone, { bw: 7, bh: 5, light: -0.16, seed: 7 })
      p.paint(arch(56, 46, 1.6, 52), '#f0b048').glow(56, 47, 8, '#e8902a', 0.5)
    },
    light: [[42, 22, 26, 0.3, '#ffd878', 0.4], [50, 50, 15, 0.26, '#8a9ac8', 0.3]],
    aura: (p) => {
      for (let i = 0; i < 9; i++) p.path([[6 + i * 1.8, 66 - i * 1.4 - (i % 2) * 2], [30 + i * 1.2, 38 - i * 1.6]], i % 3 ? '#b8862c' : '#f0c860')
      p.path([[13, 56], [42, 23]], '#fff1b0')
      p.glow(28, 40, 16, '#ffd25a', 0.3).glow(46, 17, 14, '#fff0a0', 0.75)
    },
    mid: (p) => {
      p.add({ shape: stroke([[14, 54, 0.9], [44, 20, 0.9]]), colors: R.wood, round: 1.4, light: 0.3 })
      p.add({ shape: poly([[53, 10], [50.4, 21.6], [47, 19], [44.2, 21.4], [42.6, 18], [44, 14.6]]), colors: C.gold, round: 3, light: 0.24, drop: [1, 2] })
      p.hair([[52, 11], [44.4, 19.6]], '#fff8d8')
      for (const [a, b] of [[14, 54], [18.4, 49]]) {
        p.add({ shape: poly([[a, b], [a - 6.4, b - 0.6], [a - 3, b - 6], [a + 2.4, b - 3]]), colors: C.white, round: 1.4, light: 0.16 })
        p.add({ shape: poly([[a, b], [a + 0.6, b + 6.4], [a + 5.4, b + 2], [a + 3, b - 3]]), colors: C.white, round: 1.4, light: -0.06 })
      }
    },
    fx: (p) => {
      // The halo round the point, and the sparks of the blessing
      p.each(ring(46.6, 17.4, 9.6, 9.6, 1.2), (x, y, i) => { if ((x - 46.6) + (y - 17.4) > -6 || (x - 46.6) - (y - 17.4) > 6) p.fixed[i] = [255, 232, 150] })
      for (const [x, y, r] of [[34, 22, 3], [52, 30, 2.2], [24, 33, 2], [38, 40, 1.6], [58, 6, 1.6]]) p.paint(star(x, y, r), '#fff6d0').glow(x, y, r * 3, '#ffd878', 0.5)
    },
    front: (p) => {
      // The blessing: a sleeve and two fingers raised
      p.add({ shape: blob([[-6, 60], [6, 57], [13, 61], [12, 70], [0, 80], [-8, 80]]), colors: C.white, round: 5, light: -0.16, relief: (x, y) => noise(x / 4, y / 9, 3) * 2.4 })
      p.add({ shape: stroke([[11.4, 58.6, 1.4], [13.8, 67, 1.4]]), colors: C.gold, round: 1.5, light: 0.06 })
      p.add({ shape: ell(15, 59.4, 4, 4.4), colors: C.blush, round: 3.4, light: -0.06 })
      for (const [a, b, c, d] of [[14.6, 57, 16.4, 46.6], [17.6, 57.6, 21, 49]]) p.add({ shape: stroke([[a, b, 1.5], [c, d, 1.1]]), colors: C.blush, round: 1.6, light: 0.02 })
      p.add({ shape: stroke([[16.6, 61.4, 1.4], [21.6, 58.6, 1]]), colors: C.blush, round: 1.4, light: -0.08 })
    },
    rim: [46, 17, '#f8d878'],
    critter: (p) => {
      // Clipped on the way past
      crow(p, 49, 56.4, { d: -1, s: 1.12, open: true, colors: ramp('#0c0c18', '#1e2038', '#343a5c', '#535a82', '#7a82a8', '#a8b0cc') })
      p.hair([[44, 45], [47, 46.6]], INK)
      for (const [x, y, k] of [[58, 45, 1], [61, 52, -1], [56, 39, -1]]) p.add({ shape: stroke([[x, y, 0.4], [x + k * 2, y + 1.4, 1], [x + k * 4, y + 3.6, 0.3]]), colors: C.night, round: 1, light: 0.3, shadow: 0 })
    },
  }),

  // Three blows and a prayer, in whatever order
  43: () => spell({
    place: (p) => bricks(p, box(0, 0, 64, 90), R.warm, { bw: 10, bh: 6, light: -0.24, seed: 9 }),
    back: (p) => {
      // The mouth of the furnace and the tools on the wall
      p.add({ shape: arch(12, 30, 12, 52), colors: R.stone, round: 4, light: 0.02 })
      p.paint(arch(12, 31, 8.6, 50), '#180604')
      fire(p, 8, 49, 11, 'fire', { sway: 1, glow: false })
      fire(p, 15, 49.4, 15, 'fire', { sway: -1.6, glow: false })
      fire(p, 19, 49.6, 8, 'fire', { sway: 0.6, glow: false })
      p.add({ shape: box(1, 50, 23, 53), colors: R.stone, round: 1.4, light: 0.1 })
      chain(p, 46, -2, 46, 16, C.iron, { light: -0.1 })
      chain(p, 58, -2, 58, 26, C.iron, { light: -0.1 })
      p.add({ shape: any(stroke([[55, 26, 0.9], [61, 26, 0.9]]), stroke([[58, 26, 0.9], [58, 34, 0.9]])), colors: C.iron, round: 1, light: -0.02 })
    },
    light: [[12, 40, 36, 0.24, '#ff7a24', 0.4], [33, 50, 30, 0.3, '#ffb040', 0.35]],
    mid: (p) => {
      // The anvil
      p.add({ shape: poly([[24, 62], [42, 62], [39, 68], [41, 78], [25, 78], [27, 68]]), colors: C.iron, round: 4, light: -0.02 })
      p.add({ shape: poly([[10, 53], [20, 54], [48, 54], [48, 62], [22, 62], [15, 58]]), colors: C.iron, round: 3, light: 0.08, drop: [1, 3] })
      p.add({ shape: box(21, 53, 49, 55.4), colors: C.steel, round: 1.4, light: 0.1 })
      // The blade, still white with heat
      p.add({ shape: poly([[9, 50.4], [15, 48.6], [48, 48.6], [53, 50.8], [48, 53.2], [15, 53.2]]), colors: ramp('#8a2a10', '#d8601c', '#f8a838', '#fff0a8', '#fffdf0'), round: 2, light: 0.24, shadow: 0.3 })
      p.hair([[14, 50.8], [47, 50.8]], '#fffdf0')
      p.add({ shape: stroke([[50, 46.6, 1.2], [50, 55.6, 1.2]]), colors: C.gold, round: 1.4, light: 0.1 })
      p.add({ shape: any(stroke([[51, 51, 1.3], [58, 51, 1.3]]), ell(59.6, 51, 2, 2)), colors: R.wood, round: 1.6, light: 0.06 })
      // The hammer, on its way up again
      p.add({ shape: stroke([[50, 33, 1.5], [33, 27, 1.5]]), colors: R.wood, round: 2, light: 0.16 })
      p.add({ shape: poly([[31.4, 17.6], [39, 20.4], [35.6, 37], [28, 34.4]]), colors: C.iron, round: 3, light: 0.16, drop: [1, 3] })
      p.hair([[32, 19], [28.8, 33.4]], '#c8ccd0')
    },
    fx: (p) => {
      // The prayer: a ring of light over the steel, and the sparks of the last blow
      p.paint(ring(31, 42.6, 11, 2.8, 0.9), '#ffe27a').glow(31, 42.6, 12, '#ffd25a', 0.45)
      sparks(p, 32, 48, 30, 5, 22, { from: -Math.PI - 0.2, to: 0.2, len: 3.4, seed: 4 })
      p.paint(star(32, 48, 5.4, 0.24), '#fff6c8').glow(32, 48.6, 13, '#ffb040', 0.8)
      for (const [a, b] of [[0, 0], [3.4, 2.4]]) p.hair([[38 + a, 15 + b], [43 + a, 18 + b], [46 + a, 24 + b]], '#8a6a50')
    },
    front: (p) => {
      // The smith's arm: rolled sleeve, forearm, leather wrist and fist
      p.add({ shape: stroke([[76, 8, 8], [63, 19, 5.6]]), colors: C.blood, round: 5, light: -0.08, relief: (x, y) => noise(x / 2, y / 5, 4) * 2.4, drop: [1, 3] })
      p.add({ shape: stroke([[64.6, 15.6, 2.4], [60.4, 22, 2.4]]), colors: C.blood, round: 2.4, light: 0.08 })
      p.add({ shape: stroke([[61.6, 20.6, 4.4], [57, 24.4, 4.8], [52.4, 31, 3]]), colors: C.tan, round: 4.4, light: 0.02, bumps: [[58, 23, 3, 3, 1.6]] })
      p.add({ shape: stroke([[55.6, 27, 3.7], [52.6, 31, 3.2]]), colors: C.leather, round: 2.6, light: 0.12, relief: (x, y) => Math.sin((x + y) * 1.7) * 0.6 })
      p.add({ shape: ell(49.6, 33.2, 3.9, 3.7), colors: C.tan, round: 3, light: 0.06 })
      for (const k of [-1.8, 0.2, 2.2]) p.hair([[47, 31.4 + k], [51.4, 32.4 + k]], '#5a3426')
      p.add({ shape: stroke([[52.4, 34.6, 1.4], [48.6, 37, 1.1]]), colors: C.tan, round: 1.4, light: -0.02 })
    },
    rim: [30, 48, '#f0a040'],
    critter: (p) => cat(p, 11.4, 66.4, { s: 0.95, puffed: true, colors: C.fur, eye: '#f8e070' }),
  }),

  // Who swears on the shield can never lower it again
  44: () => spell({
    place: (p) => bricks(p, box(0, 0, 64, 90), R.stone, { bw: 13, bh: 8, light: -0.22, seed: 5 }),
    back: (p) => {
      p.add({ shape: ell(32, 17, 14.4, 14.4), colors: R.stone, round: 4, light: 0.06 })
      p.paint(ell(32, 17, 11.6, 11.6), '#0b0810')
      const panes = ['#8a2028', '#22508a', '#a87c20', '#22508a', '#8a2028', '#2a6a3a']
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2, b = a + 0.44
        p.paint(poly([[32 + Math.cos(a) * 4, 17 + Math.sin(a) * 4], [32 + Math.cos(a) * 11, 17 + Math.sin(a) * 11], [32 + Math.cos(b) * 11, 17 + Math.sin(b) * 11], [32 + Math.cos(b) * 4, 17 + Math.sin(b) * 4]]), panes[i % 6])
      }
      p.paint(ell(32, 17, 3, 3), '#e8b848').glow(32, 17, 22, '#d89a48', 0.3)
      column(p, 6, 14, 66, 3.8, R.warm)
      column(p, 58, 14, 66, 3.8, R.warm)
      p.add({ shape: box(0, 66, 64, 90), colors: R.stone, round: 1, light: -0.18, shadow: 0 })
    },
    light: [[32, 40, 28, 0.2, '#ffe09a', 0.3]],
    aura: (p) => { rays(p, 32, 40, 24, 17, 31, ['#a8802c', '#f0cc68']); p.glow(32, 40, 22, '#ffe08a', 0.45) },
    mid: (p) => {
      const kite = (k) => blob([[32, 40 - 20 * k], [32 + 14.4 * k, 40 - 16.6 * k], [32 + 13.6 * k, 40], [32, 40 + 25 * k], [32 - 13.6 * k, 40], [32 - 14.4 * k, 40 - 16.6 * k]])
      p.add({ shape: kite(1), colors: C.gold, round: 3, light: 0.08, drop: [1, 4] })
      p.add({ shape: kite(0.82), colors: C.blue, round: 9, shadow: 0, light: 0.02 })
      p.add({ shape: cross(32, 25, 8, 27, 1.8), colors: C.gold, round: 1.8, light: 0.2 })
      for (const [x, y] of [[21, 25], [43, 25], [21.4, 40], [42.6, 40], [32, 61]]) p.paint(ell(x, y, 0.9, 0.9), '#321a12').speck(x - 0.5, y - 0.6, '#fff0b0')
      for (const pts of [[[24, 29], [27.4, 34], [25.6, 37]], [[38, 47], [41, 51]]]) p.hair(pts, '#0a1220').hair(pts.map(([a, b]) => [a + 0.5, b + 0.5]), '#677fa1')
    },
    fx: (p) => {
      // The oath binds: two chains of light round shield and hand
      const gold = ramp('#6e4410', '#a8721c', '#e8b848', '#fbe284', '#fffbe8')
      chain(p, 12, 29, 52, 53, gold, { r: 2.7, light: 0.14 })
      chain(p, 14, 57, 50, 31, gold, { r: 2.7, light: 0.14 })
      motes(p, 22, 12, 20, 52, 60, '#fff0b0', { seed: 31, plus: true })
    },
    front: (p) => {
      // The gauntlet laid on the shield
      p.add({ shape: stroke([[72, 68, 7], [56, 56, 4.8], [48, 48, 3.8]]), colors: C.steel, round: 5, light: -0.08, drop: [1, 4] })
      for (const [x, y] of [[57, 56.8], [53, 53]]) p.add({ shape: stroke([[x + 2.8, y - 4.6, 1], [x - 2.6, y + 3.4, 1]]), colors: C.iron, round: 1.2, light: 0.16 })
      p.add({ shape: ell(45.4, 45.6, 4.4, 4.2), colors: C.steel, round: 3, light: 0.06 })
      for (const [a, b] of [[37, 40.4], [37.6, 44], [39, 47.6]]) p.add({ shape: stroke([[44.6, b + 0.6, 1.4], [a, b - 0.6, 1.1]]), colors: C.steel, round: 1.5, light: 0.12 })
      p.add({ shape: stroke([[45, 42, 1.5], [41.4, 36.4, 1.1]]), colors: C.steel, round: 1.5, light: 0.12 })
    },
    rim: [32, 40, '#e8c060'],
    critter: (p) => snail(p, 12.4, 66, { s: 0.92 }),
  }),

  // No witnesses, no defence, no appeal
  45: () => spell({
    place: (p) => {
      air(R.dusk, 0.14, 0.62, { seed: 7, wave: 0.34 })(p)
      puffs(p, [[6, 6, 13], [20, 2, 11], [58, 8, 14], [44, 1, 11], [4, 20, 9], [61, 22, 9]], R.smoke, { light: -0.14, seed: 3 })
    },
    back: (p) => {
      hills(p, 58, 7, R.night, { seed: 3, light: -0.3 })
      beam(p, [32, 0, 3], [32, 62, 17], 0.16)
      column(p, 10, 26, 64, 3.6, R.stone, { broken: true, light: -0.14 })
      column(p, 55, 34, 64, 3.6, R.stone, { broken: true, light: -0.18 })
      column(p, 1, 40, 64, 3, R.stone, { light: -0.22 })
      p.add({ shape: box(0, 62, 64, 90), colors: R.stone, round: 1, light: -0.14, shadow: 0, relief: (x, y) => noise(x / 4, y / 2, 6) * 2 })
    },
    light: [[32, 14, 30, 0.26, '#ffe8a0', 0.35], [32, 60, 30, 0.34, '#ffd878', 0.45]],
    aura: (p) => {
      for (const [x1, x2] of [[29, 22], [35, 42]]) p.hair([[x1, 2], [x2, 56]], '#d8a850')
      p.glow(32, 10, 18, '#fff4c0', 0.7)
    },
    mid: (p) => {
      // The sword of the sentence
      const light = ramp('#8a5414', '#c88a22', '#f0c040', '#ffe27a', '#fff6c8', '#ffffff')
      p.add({ shape: poly([[29.4, 17], [34.6, 17], [34, 50], [32, 58], [30, 50]]), colors: light, round: 2.6, light: 0.22, bumps: [[32, 34, 0.8, 30, 1.6]], drop: [1, 2] })
      p.hair([[32, 19], [32, 52]], '#fffdf0')
      p.add({ shape: any(stroke([[20.6, 14.4, 0.9], [27, 16.6, 2], [37, 16.6, 2], [43.4, 14.4, 0.9]]), ell(32, 16.4, 3.4, 3)), colors: C.gold, round: 2.2, light: 0.2 })
      p.add({ shape: stroke([[32, 14, 1.3], [32, 5, 1.3]]), colors: C.leather, round: 1.6, light: 0.2 })
      p.add({ shape: ell(32, 3.6, 2.6, 2.6), colors: C.gold, round: 2.4, light: 0.24 })
      p.paint(ell(32, 16.4, 1.3, 1.3), '#c03a3a').speck(31.4, 15.8, '#ffd9c0')
      // The ground that gives way under it
      for (const [a, b] of [[14, 68], [20, 63], [46, 64], [52, 69], [31, 72]]) p.add({ shape: poly([[a - 3, b + 1], [a - 0.6, b - 2.6], [a + 3, b - 0.6], [a + 1.4, b + 1.6]]), colors: R.stone, round: 1.6, light: 0.2 })
    },
    fx: (p) => {
      runeRing(p, 32, 59.4, 22, 6.4, '#ffe27a', '#c88a22', { signs: 12 })
      for (const pts of [[[32, 59], [24, 63], [18, 62], [10, 67]], [[32, 59], [40, 64], [47, 62], [56, 66]], [[32, 59], [29, 66], [33, 70]]]) p.path(pts, '#ffd878').hair(pts.map(([a, b]) => [a, b + 0.8]), '#2a0e08')
      sparks(p, 32, 58, 22, 6, 20, { from: -Math.PI + 0.2, to: -0.2, len: 4, seed: 15, colors: ['#e8a03a', '#ffd878', '#fffbe8'] })
      p.glow(32, 58, 18, '#fff0b0', 0.85)
    },
    critter: (p) => mole(p, 50.6, 66, { s: 1.16 }),
  }),

  // The ground turns holy. Whoever stands on it, not so much
  46: () => spell({
    place: (p) => { air(R.night, 0.16, 0.6, { seed: 17 })(p); stars(p, 26, 9, 30) },
    back: (p) => {
      // A chapel in ruins
      p.add({ shape: any(poly([[10, 50], [10, 24], [15, 18], [18, 24], [21, 14], [24, 26], [27, 30], [27, 50]]), poly([[36, 50], [36, 32], [41, 28], [44, 36], [47, 22], [53, 16], [57, 24], [57, 50]])), colors: R.night, flat: 0.34, shadow: 0 })
      for (const [x, y] of [[17, 33], [50, 31]]) p.paint(arch(x, y, 2.6, y + 8), '#0a0c16')
      p.paint(cross(53, 8, 2.4, 8, 0.6), '#161c30')
      hills(p, 55, 5, R.night, { seed: 8, light: -0.34 })
      for (const [x, h, w, k] of [[9, 26, 2.6, 0.16], [18, 40, 2, 0.14], [46, 42, 2, 0.14], [55, 28, 2.6, 0.16], [32, 52, 8, 0.18]]) beam(p, [x, 58 - h, w * 0.4], [x, 58, w], k)
      // The ground, in stones that shrink with distance
      p.add({ shape: box(0, 50, 64, 90), colors: R.stone, round: 1, light: -0.2, shadow: 0, relief: (x, y) => { const d = y - 46, row = Math.floor(Math.sqrt(d) * 2.6); return (((x - 32) / (d * 0.5 + 3) + row * 0.5 + 40) % 2 < 0.16 || (Math.sqrt(d) * 2.6) % 1 < 0.16 ? -1.3 : 0) + noise(x / 2, y / 2, 5) * 0.9 } })
    },
    light: [[32, 54, 36, 0.36, '#ffcf6a', 0.42], [32, 34, 22, 0.16, '#ffe8a0', 0.3]],
    mid: (p) => {
      p.add({ shape: cross(32, 14, 11, 42, 2.4), colors: ramp('#a8721c', '#e8b840', '#fbe284', '#fff6c8', '#ffffff'), round: 2.4, light: 0.3, shadow: 0 })
      p.hair([[32, 17], [32, 53]], '#ffffff').hair([[23, 27.6], [41, 27.6]], '#ffffff')
    },
    fx: (p) => {
      runeRing(p, 32, 57, 29, 9, '#ffe27a', '#c88a22')
      p.glow(32, 26, 16, '#fff4c0', 0.6)
      for (const [x, y, h] of [[4, 56, 9], [11, 62.4, 11], [20, 49.6, 8], [28, 65.6, 12], [44, 49.6, 8], [56, 52, 9], [61, 58, 7], [17, 64.6, 7]]) fire(p, x, y, h, 'holy', { sway: (x - 32) / 18 })
      motes(p, 24, 6, 8, 58, 56, '#fff0b0', { seed: 41, tail: [0, -2.4] })
    },
    front: (p) => {
      tombstone(p, 4, 72, 2, 20, R.night, { kind: 'cross', lean: -0.12, light: -0.06 })
      tombstone(p, 61, 76, 3.6, 14, R.night, { lean: 0.14, light: -0.1 })
    },
    rim: [32, 54, '#f0c060'],
    critter: (p) => {
      goblin(p, 48.6, 62, { s: 0.94, hop: true, d: -1 })
      puffs(p, [[46, 63.6, 2.6], [51, 64.6, 2.2], [55, 61, 1.8], [56.6, 56.4, 1.4]], R.smoke, { light: 0.34 })
      fire(p, 46.4, 63.4, 4, 'holy', { glow: false })
      for (const k of [-1, 1]) p.hair([[48.6 + k * 8.6, 44], [48.6 + k * 10, 41]], '#c8d8f0')
    },
  }),

  // They arrive with pitchforks, pots and plenty of goodwill
  47: () => spell({
    place: (p) => air(R.dawn, 0.12, 0.6, { seed: 23, wave: 0.26 })(p),
    back: (p) => {
      p.add({ shape: ell(14, 38, 7, 7), colors: ramp('#d8742a', '#f8a83a', '#ffd878'), round: 7, light: 0.2, shadow: 0 })
      p.glow(14, 38, 22, '#e8782a', 0.35)
      hills(p, 48, 9, R.night, { seed: 12, light: -0.16, sx: 13 })
      town(p, 50, R.night, { seed: 9, low: 4 })
      p.add({ shape: poly([[24, 90], [29, 50], [35, 50], [44, 90]]), colors: R.wood, round: 3, light: -0.14, shadow: 0 })
      hills(p, 60, 4, R.grave, { seed: 4, light: -0.26 })
      p.darken(poly([[22, 90], [28, 56], [36, 56], [46, 90]]), 0.8)
    },
    light: [[50, 24, 20, 0.22, '#ffa040', 0.4], [32, 40, 30, 0.12]],
    aura: (p) => {
      // The call of the horn
      for (const [r, c] of [[6, '#f0cb66'], [10, '#c8a04c'], [14, '#8a7040']]) p.each(ring(17, 33, r, r, 0.9), (x, y, i) => { if (x < 15.6 && y < 37) p.fixed[i] = c === '#f0cb66' ? [240, 203, 102] : c === '#c8a04c' ? [200, 160, 76] : [138, 112, 64] })
    },
    mid: (p) => {
      banner(p, 33, 8, 17, 16, C.blue, { emblem: (q, x, y) => q.add({ shape: poly([[x - 5, y + 3], [x - 5.6, y - 3], [x - 2.4, y], [x, y - 4], [x + 2.4, y], [x + 5.6, y - 3], [x + 5, y + 3]]), colors: C.brass, round: 1.6, light: 0.24, shadow: 0.3 }), bottom: 66 })
      // Three of the village, pot, hood and straw hat
      const man = (x, y, cloth, skin) => {
        p.add({ shape: blob([[x - 6, y + 9], [x - 2, y + 6], [x + 2, y + 6], [x + 6, y + 9], [x + 7, 90], [x - 7, 90]]), colors: cloth, round: 5, drop: [1, 3], relief: (a, b) => noise(a / 2.4, b / 8, x) * 1.6 })
        p.add({ shape: ell(x, y, 4.6, 5), colors: skin, round: 4, light: -0.04 })
        // Creases in the cloth, a rope round the middle and a patch sewn on in a hurry
        for (const [dx, lean] of [[-3.6, -1.2], [-0.6, 0.4], [3.2, 1.3]]) p.hair([[x + dx, y + 13], [x + dx + lean * 0.5, y + 19], [x + dx + lean, y + 30]], '#1c1014').hair([[x + dx + 0.6, y + 21], [x + dx + lean + 0.6, y + 30]], '#1c1014')
        p.add({ shape: stroke([[x - 5.8, y + 15, 0.8], [x, y + 16.2, 0.8], [x + 5.8, y + 15, 0.8]]), colors: C.leather, round: 0.8, light: 0.3, shadow: 0.4 })
        p.add({ shape: box(x + 1.2, y + 22.6, x + 4.8, y + 26), colors: C.brown, round: 0.8, light: 0.1, shadow: 0.3 })
        for (const t of [1.8, 3, 4.2]) p.hair([[x + t, y + 22], [x + t, y + 23.4]], '#d8c090')
        for (const k of [-1, 1]) bead(p, x + k * 1.7, y - 0.4, 0.75)
        p.hair([[x - 2, y + 2.6], [x, y + 2], [x + 2, y + 2.6]], '#3a1c1a')
        p.add({ shape: poly([[x - 3.4, y + 5.4], [x, y + 8.6], [x + 3.4, y + 5.4], [x + 3, y + 6.8], [x, y + 10.4], [x - 3, y + 6.8]]), colors: C.bone, round: 1.2, light: -0.06, shadow: 0.3 })
        p.add({ shape: box(x - 6.4, y + 17.4, x + 6.4, y + 19.8), colors: C.leather, round: 1.4, light: -0.02 })
        p.add({ shape: box(x - 1.3, y + 17.2, x + 1.3, y + 20), colors: C.brass, round: 1, light: 0.2 })
      }
      const arm = (points, cloth, skin) => {
        p.add({ shape: stroke(points), colors: cloth, round: 2.4, light: 0.08, drop: [1, 2] })
        const [x, y] = points[points.length - 1]
        p.add({ shape: ell(x, y, 2, 2), colors: skin, round: 2, light: 0.04 })
      }
      man(19, 44, C.leather, C.tan)
      p.add({ shape: stroke([[22.4, 46, 0.9], [28, 44, 2.6], [31, 38.4, 3.4]]), colors: C.brass, round: 2.4, light: 0.2 })
      man(46, 47, C.moss, C.blush)
      man(33, 40, C.crimson, C.tan)
      // The pot, the hood, the hat
      p.add({ shape: any(both(ell(33, 38.6, 6, 6), (x, y) => y < 38.4), box(26.4, 37.4, 39.6, 39.4)), colors: C.iron, round: 3, light: 0.2, drop: [1, 3] })
      p.add({ shape: stroke([[39, 36, 1.1], [44.6, 34.6, 1]]), colors: C.iron, round: 1.4, light: 0.2 })
      p.add({ shape: but(ell(19, 42.6, 5.8, 6.4), ell(19, 45, 4, 4.6)), colors: C.brown, round: 2.6, light: 0.1 })
      p.add({ shape: any(ell(46, 43.4, 8.4, 2), both(ell(46, 43, 4.4, 4.6), (x, y) => y < 43)), colors: C.blond, round: 2, light: -0.02 })
      // Arms: one holds the horn, one the torch, one the fork
      arm([[15, 54, 2.2], [13, 58, 2], [10.4, 54, 1.8]], C.leather, C.tan)
      arm([[23, 54, 2.2], [27, 51, 1.8], [27.4, 45, 1.5]], C.leather, C.tan)
      arm([[38, 50, 2.2], [44, 52, 1.8], [50.6, 46, 1.5]], C.crimson, C.tan)
      // Pitchforks and a torch
      for (const [x, y] of [[9, 24], [54, 21]]) {
        p.add({ shape: stroke([[x, y + 7, 0.9], [x + 2, 78, 0.9]]), colors: R.wood, round: 1.4, light: 0.2 })
        p.add({ shape: any(stroke([[x - 3, y + 7, 0.8], [x + 3, y + 7, 0.8]]), stroke([[x - 3, y + 7, 0.8], [x - 3, y, 0.5]]), stroke([[x, y + 7, 0.8], [x, y - 1, 0.5]]), stroke([[x + 3, y + 7, 0.8], [x + 3, y, 0.5]])), colors: C.steel, round: 1.2, light: 0.2 })
      }
      p.add({ shape: stroke([[50, 33, 1.1], [52.4, 52, 1.1]]), colors: R.wood, round: 1.4, light: 0.1 })
      p.add({ shape: ell(50, 33, 2, 2.6), colors: C.leather, round: 1.6 })
      arm([[50, 56, 2.2], [53.6, 58, 1.8], [54.6, 54, 1.4]], C.moss, C.blush)
    },
    fx: (p) => { fire(p, 49.6, 31.6, 11, 'fire', { sway: -1.6 }); motes(p, 14, 42, 8, 62, 30, '#f8a838', { seed: 8, tail: [-1.4, -1.4] }) },
    front: (p) => {
      for (const [x, h] of [[2, 62], [9, 65], [16, 63]]) p.add({ shape: poly([[x - 2, 90], [x - 2, h + 2], [x, h - 1], [x + 2, h + 2], [x + 2, 90]]), colors: R.wood, round: 2, light: -0.12, relief: (a) => Math.sin(a * 3) * 0.5 })
      p.add({ shape: stroke([[-2, 70, 1.4], [20, 68, 1.4]]), colors: R.wood, round: 1.6, light: -0.06 })
    },
    critter: (p) => {
      // She also answered the call
      fowl(p, 52.6, 66, { d: -1, s: 0.98, open: true })
      p.add({ shape: any(both(ell(48.6, 53.4, 3.8, 3.8), (x, y) => y < 53.2), box(44, 52.4, 53.2, 54)), colors: C.iron, round: 2, light: 0.24, drop: [1, 2] })
      p.add({ shape: stroke([[52.6, 51, 0.7], [56.6, 49.6, 0.6]]), colors: C.iron, round: 1, light: 0.2 })
    },
  }),

  // The heavens do not miss. Sometimes they are only late
  48: () => spell({
    place: (p) => {
      air(R.night, 0.14, 0.5, { seed: 29, wave: 0.4 })(p)
      puffs(p, [[8, 8, 15], [28, 4, 14], [50, 6, 16], [62, 16, 11], [2, 20, 10], [40, 14, 10], [18, 16, 11]], R.smoke, { light: -0.04, seed: 7 })
    },
    back: (p) => {
      // Somebody up there is looking
      p.paint(blob([[37, 10], [46, 5.4], [55, 10], [46, 13.6]]), '#e8d8a0').paint(ell(46, 9.6, 3, 3), '#c8902c').paint(ell(46, 9.6, 1.3, 2.2), '#1a0e08').speck(45, 8.4, '#ffffff')
      p.path([[36, 6.6], [44, 3], [55, 6]], '#0c0b10').path([[36, 7.6], [44, 4], [56, 7]], '#0c0b10')
      p.glow(46, 9.6, 13, '#ffd878', 0.4)
      hills(p, 54, 8, R.night, { seed: 14, light: -0.22 })
      p.add({ shape: any(box(3, 34, 11, 60), box(2, 31, 4.6, 34), box(6, 31, 8, 34), box(9.4, 31, 12, 34)), colors: R.night, flat: 0.16, shadow: 0 })
      p.paint(box(6, 40, 7.4, 43), '#d8902a')
      p.add({ shape: box(0, 58, 64, 90), colors: R.stone, round: 1, light: -0.16, shadow: 0, relief: (x, y) => noise(x / 3, y / 2, 9) * 2.2 })
    },
    light: [[30, 34, 32, 0.24, '#fff0a0', 0.3], [32, 62, 24, 0.4, '#fff4b0', 0.45]],
    aura: (p) => p.glow(32, 30, 20, '#fff4a0', 0.55).glow(32, 62, 20, '#ffffff', 0.7),
    mid: (p) => {
      // The crater
      p.add({ shape: but(ell(32, 65, 19, 6.4), ell(32, 63.6, 14, 3.8)), colors: R.stone, round: 2.4, light: 0.14, relief: (x, y) => noise(x / 1.6, y / 1.6, 3) * 3 })
      p.paint(ell(32, 63.8, 13.4, 3.4), '#140c08')
      for (const [a, b, r] of [[10, 52, 2.4], [52, 49, 2], [16, 42, 1.4], [49, 39, 1.3], [56, 58, 2.2]]) p.add({ shape: poly([[a - r, b], [a, b - r * 1.2], [a + r, b - 0.3], [a + r * 0.4, b + r]]), colors: R.stone, round: 1.4, light: 0.2 })
    },
    fx: (p) => {
      bolt(p, [[30, 10], [36.6, 24], [28.4, 29], [35.4, 41], [30, 45], [32, 54]], { wide: 3.4 })
      bolt(p, [[36.6, 24], [45, 29], [46.4, 36]], { wide: 1.2 })
      bolt(p, [[28.4, 29], [19, 33], [18, 39]], { wide: 1.1 })
      sparks(p, 32, 56, 18, 6, 18, { from: -Math.PI, to: 0, len: 3.4, seed: 19, colors: ['#e8c050', '#fff0a0', '#ffffff'] })
      p.paint(star(32, 53.4, 6, 0.22), '#ffffff')
    },
    critter: (p) => {
      // What was left standing
      for (const [x, lean] of [[27.6, -1], [36.4, 1]]) {
        p.add({ shape: blob([[x - 2.6, 54.6], [x + 2.6, 54.6], [x + 3, 61], [x + lean * 5.6, 63], [x + lean * 5.4, 65.4], [x - 3, 65.4], [x - 2.8, 61]]), colors: C.leather, round: 2.4, light: 0.16, drop: [1, 2] })
        p.add({ shape: box(x - 3.2, 54, x + 3.2, 56.2), colors: C.brown, round: 1.2, light: 0.22, shadow: 0.3 })
        p.paint(ell(x, 54.2, 2.4, 0.9), '#0a0606').hair([[x - 2, 60], [x + 2, 60]], '#1a0f0c').speck(x + lean * 2.4, 62.6, '#e8c878')
      }
      puffs(p, [[27, 50.6, 2.4], [25.4, 46, 2], [27.4, 41.6, 1.4], [37, 51, 2], [39, 47, 1.6]], R.smoke, { light: 0.3, seed: 2 })
    },
  }),

  // The forecast said sun. The captain disagreed
  56: () => spell({
    place: (p) => air(R.dawn, 0.34, 0.6, { seed: 33, wave: 0.2 })(p),
    back: (p) => {
      p.add({ shape: ell(13, 19, 7.4, 7.4), colors: ramp('#f0b040', '#ffe27a', '#fff8d0'), round: 7, light: 0.2, shadow: 0 })
      rays(p, 13, 19, 14, 9.6, 14.6, ['#ffd878', '#f0b040'])
      p.glow(13, 19, 20, '#ffc850', 0.4)
      // The cloud that came with the captain
      puffs(p, [[44, 2, 16], [60, 10, 14], [30, -3, 11], [56, 24, 8]], R.smoke, { light: -0.22, seed: 13 })
      hills(p, 56, 9, R.night, { seed: 16, light: -0.2, sx: 12 })
      for (const [x, y] of [[22, 46], [31, 49]]) banner(p, x, y, 6, 6, C.blood, { bottom: 58 })
      hills(p, 64, 4, R.grave, { seed: 18, light: -0.2 })
    },
    light: [[13, 19, 26, 0.2, '#ffc850', 0.3]],
    mid: (p) => {
      const arrow = (x, y, k, lean = 0.5) => { // the point, size and slope
        const dx = lean, dy = -Math.sqrt(1 - lean * lean), long = 20 * k
        p.add({ shape: stroke([[x + dx * 2 * k, y + dy * 2 * k, 0.55 * k + 0.2], [x + dx * long, y + dy * long, 0.6 * k + 0.2]]), colors: R.wood, round: 1, light: 0.4, shadow: 0.3 })
        p.add({ shape: poly([[x, y], [x + dx * 5 * k - dy * 2.6 * k, y + dy * 5 * k + dx * 2.6 * k], [x + dx * 3.4 * k, y + dy * 3.4 * k], [x + dx * 5 * k + dy * 2.6 * k, y + dy * 5 * k - dx * 2.6 * k]]), colors: C.steel, round: 1.4, light: 0.24, shadow: 0 })
        const tx = x + dx * long, ty = y + dy * long
        for (const s of [-1, 1]) p.add({ shape: poly([[tx - dx * 4 * k, ty - dy * 4 * k], [tx - s * dy * 3.2 * k, ty + s * dx * 3.2 * k], [tx + dx * 3 * k - s * dy * 2.8 * k, ty + dy * 3 * k + s * dx * 2.8 * k], [tx + dx * k, ty + dy * k]]), colors: s < 0 ? C.white : C.crimson, round: 1, light: 0.14, shadow: 0 })
        p.hair([[tx + dx * 3 * k, ty + dy * 3 * k], [tx + dx * (long * 0.9), ty + dy * (long * 0.9)]], '#f8e0b0')
      }
      // Far, small and many; near, big
      for (const [x, y] of [[20, 30], [30, 36], [42, 33], [52, 40], [37, 24], [58, 30], [26, 20], [48, 22], [16, 40]]) arrow(x, y, 0.45)
      for (const [x, y] of [[24, 48], [40, 46], [55, 52], [33, 36.6]]) arrow(x, y, 0.72)
      arrow(8, 61, 1.1, 0.52)
      arrow(30, 62, 1.25, 0.46)
      arrow(45, 34, 1.05, 0.5)
    },
    fx: (p) => {
      for (const [x, y] of [[8, 62], [30, 63]]) {
        sparks(p, x, y, 8, 2, 7, { from: -Math.PI, to: 0, len: 2, colors: ['#b08850', '#d8b070', '#f0d8a0'], seed: x })
        puffs(p, [[x - 3, y + 1, 2], [x + 3.4, y + 1.4, 1.8]], R.wood, { light: 0.3 })
      }
    },
    front: (p) => {
      // A shield that did its part
      const kite = blob([[2, 58], [13, 54], [22, 60], [19, 74], [11, 84], [3, 72]])
      p.add({ shape: kite, colors: C.iron, round: 4, light: -0.06, drop: [1, 3] })
      p.add({ shape: cross(12.4, 58, 6, 20, 1.3), colors: C.crimson, round: 1.4, light: -0.02 })
      for (const [x, y] of [[9, 62], [17, 66]]) {
        p.add({ shape: stroke([[x, y, 0.8], [x + 5, y - 11, 0.8]]), colors: R.wood, round: 1.2, light: 0.2 })
        for (const s of [-1, 1]) p.add({ shape: poly([[x + 5, y - 11], [x + 5 + s * 2.4, y - 12], [x + 6.6 + s * 1.6, y - 15], [x + 6, y - 12]]), colors: s < 0 ? C.white : C.crimson, round: 1, light: 0.14, shadow: 0 })
        p.hair([[x - 1.4, y - 0.4], [x + 1.4, y + 1]], '#0a0606')
      }
    },
    rim: [13, 19, '#d8a850'],
    critter: (p) => {
      // Someone found shelter
      p.add({ shape: blob([[42.6, 56], [51.6, 54.6], [60.6, 56], [62, 66], [59.6, 78], [43.6, 78], [41.2, 66]]), colors: R.wood, round: 6, light: 0.08, relief: (x) => ((x - 41) % 4.2 < 0.8 ? -1.4 : 0), drop: [1, 3] })
      for (const y of [59, 70]) p.add({ shape: stroke([[41.6, y, 1], [51.6, y + 1.4, 1], [61.6, y, 1]]), colors: C.iron, round: 1.2, light: 0.2 })
      p.paint(box(44.6, 51.4, 58.6, 55.4), '#0a0606')
      for (const x of [48.8, 54.4]) bead(p, x, 53.2, 1.5, { white: true, look: [-0.6, -0.5] })
      p.add({ shape: poly([[42.6, 51.6], [44, 47.4], [59, 44.6], [61, 49]]), colors: R.wood, round: 2, light: 0.2, drop: [1, 2] })
      p.add({ shape: stroke([[53, 46.4, 0.7], [57.6, 36.6, 0.7]]), colors: R.wood, round: 1, light: 0.3 })
      for (const s of [-1, 1]) p.add({ shape: poly([[57.6, 36.6], [57.6 + s * 2, 35], [59 + s, 32.4], [58.8, 35]]), colors: s < 0 ? C.white : C.crimson, round: 1, light: 0.2, shadow: 0 })
    },
  }),

  // It rises once. For some it is also the last
  57: () => spell({
    place: (p) => air(R.hell, 0.3, 0.66, { seed: 37, wave: 0.22 })(p),
    back: (p) => {
      p.glow(32, 31, 40, '#ffb040', 0.5)
      // What is left of a city
      p.add({ shape: any(poly([[0, 62], [0, 48], [5, 48], [5, 44], [9, 52], [13, 50], [14, 62]]), poly([[46, 62], [48, 46], [52, 50], [53, 40], [57, 42], [58, 50], [64, 46], [64, 62]]), poly([[18, 62], [21, 54], [24, 56], [26, 62]])), colors: R.night, flat: 0.12, shadow: 0 })
      p.add({ shape: (x, y) => y > 60 - noise(x / 8, 3, 6) * 4, colors: R.wood, round: 2, light: -0.18, shadow: 0, relief: (x, y) => noise(x / 3, y / 1.6, 8) * 2.4 })
      for (const pts of [[[12, 68], [20, 64], [28, 66]], [[40, 64], [46, 70], [56, 68]], [[26, 76], [34, 70], [33, 62]]]) p.path(pts, '#a83a14').hair(pts.map(([a, b]) => [a, b - 0.6]), '#f8a838')
    },
    light: [[32, 31, 34, 0.2], [32, 64, 26, 0.24, '#ff9a3a', 0.3]],
    aura: (p) => {
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2 + 0.06, r = i % 2 ? 40 : 29
        p.paint(poly([[32 + Math.cos(a - 0.075) * 17, 31 + Math.sin(a - 0.075) * 17], [32 + Math.cos(a) * r, 31 + Math.sin(a) * r], [32 + Math.cos(a + 0.075) * 17, 31 + Math.sin(a + 0.075) * 17]]), i % 2 ? '#f0a83a' : '#e06a20')
      }
      p.glow(32, 31, 24, '#ffdf80', 0.8)
    },
    mid: (p) => {
      p.add({ shape: ell(32, 31, 18, 18), colors: ramp('#8a3010', '#c85818', '#f09428', '#fbc848'), round: 6, light: 0.12, relief: (x, y) => noise(x / 2.4, y / 2.4, 5) * 2 })
      p.add({ shape: ell(32, 31, 14.6, 14.6), colors: ramp('#d88028', '#f4b038', '#fbda62', '#fff2a8', '#fffbe0'), round: 14, light: 0.24, shadow: 0, relief: (x, y) => noise(x / 3, y / 3, 8) * 1.4 })
      // The judge: an eye, half closed over the town
      p.paint(blob([[20.6, 32], [26.4, 27], [32, 25.6], [37.6, 27], [43.4, 32], [37.6, 36.4], [32, 37.6], [26.4, 36.4]]), '#6a2008')
      p.paint(blob([[23, 32], [32, 27.6], [41, 32], [32, 36]]), '#fff6d0')
      p.paint(ell(32, 32.6, 4, 4.2), '#c05a14').paint(ell(32, 33, 1.6, 3), '#1e0802').paint(ell(30.4, 30.8, 0.9, 0.9), '#ffffff')
      p.add({ shape: blob([[20, 31], [26, 25.4], [32, 23.6], [38, 25.4], [44, 31], [38, 29.6], [32, 29], [26, 29.6]]), colors: ramp('#a84a14', '#e08a28', '#f8c850'), round: 2.4, light: 0.1, shadow: 0.5 })
      for (const s of [-1, 1]) p.add({ shape: stroke([[32 + s * 3, 21, 1], [32 + s * 9, 19.6, 1.6], [32 + s * 14, 23, 0.5]]), colors: ramp('#7a2a08', '#b4521c', '#e8862a'), round: 1.6, light: 0.1 })
    },
    fx: (p) => {
      for (const [x, h, sway] of [[13, 9, -2], [20, 7, -1], [46, 8, 1], [53, 11, 2.4]]) fire(p, x, 63 - noise(x / 8, 3, 6) * 4, h, 'fire', { sway })
      motes(p, 30, 2, 40, 62, 66, '#ffc850', { seed: 51, tail: [0.6, -2.6] })
    },
    front: (p) => deadTree(p, 3, 76, 34, R.wood, { seed: 4, light: -0.34 }),
    rim: [32, 31, '#ffb050'],
    critter: (p) => {
      // He greets every sunrise. This one greets back
      bricks(p, poly([[42, 63.6], [44, 60.4], [52, 61], [59, 59.6], [62, 64], [62, 78], [42, 78]]), R.stone, { bw: 7, bh: 4.4, light: 0.02, seed: 4 })
      fowl(p, 51, 61, { rooster: true, open: true, d: -1, s: 1.06, tail: ramp('#08100e', '#102c28', '#1c4a3c', '#2e6c50', '#50906a', '#84b488') })
      puffs(p, [[59, 47, 2.6], [61, 41.6, 2], [59, 37, 1.3]], R.smoke, { light: 0.3, seed: 6 })
      fire(p, 60, 50.4, 4.4, 'fire', { glow: false })
      for (const [a, b] of [[38.4, 44], [37, 48]]) p.hair([[a, b], [a - 3, b - 1]], '#fff0c0')
    },
  }),

  // Blessed three times, two of them just in case
  58: () => spell({
    place: (p) => bricks(p, box(0, 0, 64, 90), R.stone, { bw: 12, bh: 7, light: -0.2, seed: 12 }),
    back: (p) => {
      p.add({ shape: arch(32, 22, 17, 56), colors: R.stone, round: 4, light: 0.06 })
      p.add({ shape: arch(32, 23, 13.4, 56), colors: R.night, round: 2, light: -0.14, shadow: 0.4 })
      // A saint in the niche, hands together
      p.add({ shape: blob([[32, 20], [37, 24], [38, 32], [42, 56], [22, 56], [26, 32], [27, 24]]), colors: R.stone, round: 4, light: -0.22, relief: (x, y) => noise(x / 2, y / 9, 6) * 2 })
      p.add({ shape: ell(32, 25, 4, 4.6), colors: R.stone, round: 3, light: -0.1 })
      p.paint(ring(32, 19, 6, 2, 0.8), '#c8a050')
      column(p, 5, 18, 68, 3.6, R.warm)
      column(p, 59, 18, 68, 3.6, R.warm)
      p.add({ shape: box(0, 68, 64, 90), colors: R.stone, round: 1, light: -0.16, shadow: 0 })
    },
    light: [[32, 52, 30, 0.22, '#bfe8ff', 0.35], [5, 30, 14, 0.2, '#ff9a3a', 0.3], [59, 30, 14, 0.2, '#ff9a3a', 0.3]],
    aura: (p) => {
      p.glow(32, 50, 20, '#d8f4ff', 0.55)
      for (const [x, h] of [[24, 26], [32, 30], [40, 24]]) p.hair([[x, 54 - h], [x, 50 - h]], '#8fc8e0')
      motes(p, 24, 14, 18, 50, 50, '#e8fbf4', { seed: 61, plus: true })
    },
    mid: (p) => {
      // The font
      p.add({ shape: poly([[26, 66], [38, 66], [36, 76], [42, 80], [22, 80], [28, 76]]), colors: R.stone, round: 3, light: 0.04 })
      p.add({ shape: both(ell(32, 56, 22, 13), (x, y) => y > 55), colors: R.stone, round: 7, light: 0.14, drop: [1, 4] })
      for (const x of [15, 23, 32, 41, 49]) p.hair([[x, 58 + Math.abs(x - 32) * 0.02], [32 + (x - 32) * 0.72, 66 - Math.abs(x - 32) * 0.08]], '#14101a')
      p.add({ shape: ell(32, 55, 22.6, 4.8), colors: R.stone, round: 2.4, light: 0.26 })
      p.add({ shape: ell(32, 54.8, 19, 3.2), colors: C.ice, flat: 0.62, shadow: 0 })
      p.add({ shape: cross(32, 60, 2.6, 8, 0.8), colors: C.brass, round: 1, light: 0.2 })
      // The flask, poured by a steady hand
      p.add({ shape: blob([[46, 9], [53, 10], [60, 19], [55, 28], [47, 27], [41, 19]]), colors: C.steel, round: 6, light: 0.1, drop: [1, 3] })
      p.add({ shape: stroke([[44, 21, 3], [36.4, 27, 1.8]]), colors: C.steel, round: 2.4, light: 0.12 })
      p.add({ shape: cross(50.6, 13.4, 3.4, 11, 1), colors: C.brass, round: 1.2, light: 0.2 })
      p.add({ shape: stroke([[64, 34, 5], [56, 26, 3.4]]), colors: C.white, round: 4, light: -0.08, relief: (x, y) => noise(x / 3, y / 3, 2) * 2 })
      p.add({ shape: ell(54.6, 24.6, 3.6, 3.4), colors: C.blush, round: 3, light: 0.04 })
      for (const k of [0, 2.2]) p.hair([[52, 22 + k], [56, 24.6 + k]], '#7a4a3a')
    },
    fx: (p) => {
      p.path([[36, 28.6], [34.6, 34], [34, 42], [34.6, 54]], '#e8fbf4').path([[37, 29], [36, 36], [36, 44], [36.6, 53]], '#8fd0ec').path([[35, 30], [33, 38], [32.6, 46]], '#cfeef8')
      // The crown of the splash
      for (const [x, y] of [[24, 49], [27.4, 45], [31, 48], [39, 45.6], [43, 49.4], [46.4, 46]]) p.path([[x, 55 - (x - 35) * 0.02], [x + (x - 35) * 0.14, y]], '#cfeef8').paint(ell(x + (x - 35) * 0.18, y - 1.4, 1, 1.4), '#e8fbf4')
      for (const [x, y] of [[19, 38], [22, 30], [44, 38], [49, 41], [15, 47], [52, 49], [28, 36]]) p.paint(ell(x, y, 0.8, 1.2), '#bfe8ff').speck(x, y - 1.2, '#ffffff')
      for (const [x, y] of [[20, 22], [45, 34], [14, 34]]) p.paint(star(x, y, 2.6), '#f0fcff').glow(x, y, 6, '#bfe8ff', 0.5)
    },
    front: (p) => {
      for (const [x, h] of [[4, 24], [11, 15]]) candle(p, x, 70, h)
      p.add({ shape: ell(7.6, 71.4, 8, 2), colors: C.brass, round: 2, light: -0.12 })
    },
    rim: [32, 52, '#bfe8ff'],
    critter: (p) => {
      // Someone is taking the blessing more seriously
      duck(p, 22, 55, { s: 1.02 })
      p.paint(ring(26.4, 42.6, 4.6, 1.6, 0.8), '#ffe27a').glow(26.4, 42.6, 8, '#ffd25a', 0.55)
      p.hair([[13.6, 55.6], [17, 56.2]], '#e8fbf4').hair([[27, 56.4], [31, 55.6]], '#e8fbf4')
    },
  }),

  // The king marches in front. In front of the rearguard
  59: () => spell({
    place: (p) => air(R.dawn, 0.1, 0.66, { seed: 63, wave: 0.2 })(p),
    back: (p) => {
      p.glow(20, 36, 30, '#e8923a', 0.3)
      hills(p, 44, 8, R.night, { seed: 22, light: -0.06, sx: 14 })
      // The castle they left
      p.add({ shape: any(box(6, 28, 22, 46), box(4, 20, 9, 30), box(19, 22, 24, 30), box(11, 24, 16, 30), poly([[4, 20], [6.5, 13], [9, 20]]), poly([[19, 22], [21.5, 15], [24, 22]])), colors: R.night, flat: 0.3, shadow: 0 })
      for (const [x, y] of [[6, 24], [21, 26], [10, 34], [17, 36]]) p.paint(box(x, y, x + 1, y + 2), '#f0b048')
      hills(p, 50, 4, R.grave, { seed: 6, light: -0.18 })
      p.add({ shape: poly([[0, 90], [13, 45], [17, 45], [50, 90]]), colors: R.wood, round: 3, light: -0.08, shadow: 0, relief: (x, y) => noise(x / 2, y / 2, 6) * 2 })
    },
    light: [[30, 16, 22, 0.2, '#ffc868', 0.3]],
    aura: (p) => { rays(p, 30, 11, 18, 6, 22, ['#a8802c', '#d8a848']) },
    mid: (p) => {
      // The royal standard
      banner(p, 27, 9, 20, 19, C.blue, { pole: C.brass, bottom: 80, emblem: (q, x, y) => q.add({ shape: poly([[x - 6, y + 4], [x - 7, y - 4], [x - 3, y], [x, y - 5.6], [x + 3, y], [x + 7, y - 4], [x + 6, y + 4]]), colors: C.brass, round: 1.8, light: 0.24, shadow: 0.3 }) })
      // Spears, helmets and shields of those who march
      const man = (x, y, k, shield) => {
        p.add({ shape: stroke([[x + 6.4 * k, y + 20 * k, 0.8], [x + 6.4 * k, y - 16 * k, 0.8]]), colors: R.wood, round: 1.4, light: 0.2 })
        p.add({ shape: poly([[x + 6.4 * k, y - 23 * k], [x + 8.4 * k, y - 16 * k], [x + 4.4 * k, y - 16 * k]]), colors: C.steel, round: 1.2, light: 0.24 })
        p.add({ shape: blob([[x - 4 * k, y + 5 * k], [x + 4 * k, y + 5 * k], [x + 7 * k, y + 11 * k], [x + 7 * k, y + 40 * k], [x - 7 * k, y + 40 * k], [x - 7 * k, y + 11 * k]]), colors: C.crimson, round: 5, light: -0.06, drop: [1, 3] })
        p.add({ shape: ell(x, y + 1 * k, 4 * k, 4.6 * k), colors: C.tan, round: 3.4, light: -0.12 })
        p.add({ shape: any(both(ell(x, y - 0.6 * k, 5 * k, 5.6 * k), (a, b) => b < y + 0.4 * k), box(x - 0.8, y - 1 * k, x + 0.8, y + 4 * k)), colors: C.steel, round: 4, light: 0.06, drop: [1, 3] })
        p.add({ shape: box(x - 5.2 * k, y - 0.6 * k, x + 5.2 * k, y + 1 * k), colors: C.gold, round: 1, shadow: 0.3 })
        p.paint(box(x - 3 * k, y + 1.4 * k, x - 1 * k, y + 2.6 * k), '#120a0c').paint(box(x + 1 * k, y + 1.4 * k, x + 3 * k, y + 2.6 * k), '#120a0c')
        if (shield) {
          p.add({ shape: ell(x - 4.6 * k, y + 16 * k, 6 * k, 7 * k), colors: C.steel, round: 2, light: 0.1, drop: [1, 3] })
          p.add({ shape: ell(x - 4.6 * k, y + 16 * k, 4.6 * k, 5.6 * k), colors: C.blue, round: 4, shadow: 0 })
          p.add({ shape: ell(x - 4.6 * k, y + 16 * k, 1.6 * k, 1.8 * k), colors: C.brass, round: 1.4, light: 0.2 })
        }
      }
      man(20, 38, 0.6), man(36, 38, 0.6), man(52, 36, 0.62)
      man(12, 45, 0.82, true), man(45, 45, 0.82)
      man(28, 52, 1, true)
    },
    front: (p) => {
      // The drum that gives the step
      p.add({ shape: box(3, 57, 19, 68), colors: C.crimson, round: 6, light: 0.04, drop: [1, 3] })
      p.add({ shape: ell(11, 68, 8, 2.6), colors: C.brass, round: 2 })
      p.add({ shape: ell(11, 57, 8, 2.8), colors: C.bone, round: 2, light: 0.1 })
      for (let x = 4.4; x < 18; x += 3.4) p.path([[x, 58.6], [x + 1.7, 66.6], [x + 3.4, 58.6]], '#d8b060')
      for (const [a, b, c, d] of [[3, 46, 9.4, 55.6], [21, 47, 13, 55.4]]) p.add({ shape: any(stroke([[a, b, 0.7], [c, d, 0.7]]), ell(a, b, 1.5, 1.5)), colors: C.bone, round: 1.2, light: 0.14 })
    },
    rim: [30, 14, '#e8b860'],
    critter: (p) => {
      // And His Majesty, well protected
      p.add({ shape: blob([[46, 62], [58, 62], [61, 80], [43, 80]]), colors: C.plum, round: 5, drop: [1, 3] })
      p.add({ shape: stroke([[46.4, 63, 2.2], [58, 63.6, 2.2]]), colors: C.white, round: 2, light: 0.1 })
      for (const x of [48, 52, 56]) p.speck(x, 63.4, '#141018')
      p.add({ shape: ell(52, 56, 5, 5.2), colors: C.blush, round: 4.4, light: 0.02 })
      p.add({ shape: blob([[47, 57], [52, 62.6], [57, 57], [54.6, 60], [52, 59], [49.4, 60]]), colors: C.brown, round: 2, light: 0.04 })
      for (const k of [-1.8, 1.8]) bead(p, 52 + k, 55, 1, { white: true, look: [-0.5, 0] })
      p.hair([[48.6, 52.6], [51, 53.4]], INK).hair([[55.4, 52.6], [53, 53.4]], INK)
      p.add({ shape: poly([[46.6, 51.4], [46, 45], [49.4, 48], [52, 43.6], [54.6, 48], [58, 45], [57.4, 51.4]]), colors: C.brass, round: 2, light: 0.22, drop: [1, 2] })
      p.paint(ell(52, 49.4, 1, 1), '#c03a3a')
      p.add({ shape: blob([[35.6, 57], [44, 55], [50, 58], [49, 70], [43, 76], [37, 69]]), colors: C.iron, round: 4, light: 0.14, drop: [1, 3] })
      p.add({ shape: cross(43, 58.4, 4, 13, 1), colors: C.brass, round: 1, light: 0.14 })
      for (const y of [61, 66]) p.add({ shape: ell(49.4, y, 1.6, 1.8), colors: C.blush, round: 1.4, light: 0.06 })
    },
  }),

  // No arrow goes through who prays behind a wall
  60: () => spell({
    place: (p) => { air(R.night, 0.18, 0.55, { seed: 67 })(p); stars(p, 20, 15, 30) },
    back: (p) => {
      hills(p, 52, 10, R.night, { seed: 31, light: -0.2 })
      p.glow(8, 46, 16, '#c85a20', 0.45).glow(56, 48, 14, '#c85a20', 0.4)
      for (const [x, y, h] of [[6, 47, 6], [10, 48, 4], [57, 49, 5]]) fire(p, x, y, h, 'fire', { glow: false })
      hills(p, 60, 5, R.grave, { seed: 9, light: -0.3 })
    },
    light: [[32, 36, 34, 0.24, '#ffd878', 0.35]],
    aura: (p) => {
      // The wall of light: pointed arches side by side
      for (const [x, ys, w] of [[14, 34, 8], [50, 34, 8], [32, 26, 11]]) {
        p.paint(but(arch(x, ys, w, 64), arch(x, ys + 0.6, w - 1.3, 64)), '#f6d870')
        p.paint(both(arch(x, ys + 0.6, w - 1.3, 64), (a, b) => (Math.floor(a * 2) + Math.floor(b * 2)) % 2 === 0), '#5e4620')
        p.paint(both(arch(x, ys + 0.6, w - 1.3, 64), (a, b) => (Math.floor(a * 2) + Math.floor(b * 2) * 2) % 7 === 0), '#c89c40')
        p.paint(but(arch(x, ys + 4, w - 3.6, 62), arch(x, ys + 4.4, w - 4.4, 62)), '#d8ac4c')
        p.paint(cross(x, ys - w * 0.6, 2.8, 10, 0.6), '#fff6c8')
      }
      p.glow(32, 36, 28, '#ffe08a', 0.45)
    },
    fx: (p) => {
      // What broke against it
      for (const [x, y, s] of [[19, 17, -1], [45, 20, 1], [7, 31, -1], [58, 40, 1], [41, 9, 1]]) {
        p.paint(star(x, y, 4, 0.22), '#fffbe8').glow(x, y, 8, '#ffd878', 0.6)
        sparks(p, x, y, 6, 2, 6, { from: s > 0 ? -Math.PI * 0.7 : -Math.PI, to: s > 0 ? 0 : -Math.PI * 0.3, len: 1.6, seed: x })
      }
    },
    mid: (p) => {
      // Arrows that came to nothing
      for (const [x, y, dx, dy] of [[19, 17, -9, -6], [45, 20, 10, -7], [7, 31, -7, 3], [58, 40, 6, -2], [41, 9, 7, -8]]) {
        // Point first against the wall, bent back by the blow
        const tip = [x + dx * 0.2, y + dy * 0.2], end = [x + dx * 1.5, y + dy * 1.5]
        p.add({ shape: stroke([[...tip, 0.8], [...end, 0.8]]), colors: R.wood, round: 1.4, light: 0.34, shadow: 0 })
        p.add({ shape: poly([[x, y], [tip[0] + dy * 0.17, tip[1] - dx * 0.17], [tip[0] - dy * 0.17, tip[1] + dx * 0.17]]), colors: C.steel, round: 1.2, light: 0.26, shadow: 0 })
        p.add({ shape: poly([[x + dx * 1.15, y + dy * 1.15], [end[0] + dx * 0.16 + dy * 0.26, end[1] + dy * 0.16 - dx * 0.26], end, [end[0] + dx * 0.16 - dy * 0.26, end[1] + dy * 0.16 + dx * 0.26]]), colors: C.crimson, round: 1.2, light: 0.24, shadow: 0 })
      }
      for (const [x, y, lean] of [[26, 60, 0.3], [38, 62, -0.4], [20, 64, 0.5]]) p.add({ shape: stroke([[x, y, 0.6], [x + lean * 9, y - 9, 0.6]]), colors: R.wood, round: 1.2, light: 0.3 }).add({ shape: poly([[x + lean * 9, y - 9], [x + lean * 9 - 2.4, y - 11], [x + lean * 11, y - 12.6]]), colors: C.white, round: 1, light: 0.2 })
    },
    rim: [32, 34, '#e8c060'],
    critter: (p) => {
      // Praying, but behind a door
      p.add({ shape: blob([[41, 58], [52, 56], [59, 66], [58, 82], [38, 82], [37, 68]]), colors: C.brown, round: 6, light: 0.02, drop: [1, 3], relief: (a, b) => noise(a / 2, b / 7, 4) * 2 })
      p.add({ shape: ell(48.6, 55, 5.4, 5.8), colors: C.blush, round: 5, light: 0.04 })
      p.add({ shape: but(ell(48.6, 54.6, 6.6, 7), ell(48.6, 56.6, 4.4, 5.6)), colors: C.brown, round: 2.6, light: 0.08 })
      p.add({ shape: ell(48.6, 50.6, 3, 1.6), colors: C.blush, round: 2, light: 0.14 })
      for (const k of [-1.8, 1.8]) p.hair([[48.6 + k - 1, 55.4], [48.6 + k, 54.6], [48.6 + k + 1, 55.4]], INK)
      p.hair([[47.6, 59.4], [49.6, 59.4]], '#5a2a26')
      p.add({ shape: poly([[49.6, 58], [62, 57], [63, 80], [50.4, 82]]), colors: R.wood, round: 2.4, light: 0.16, relief: (a) => (a % 3.4 < 0.7 ? -1.3 : 0), drop: [1, 3] })
      for (const y of [61, 72]) p.add({ shape: box(49.8, y, 62.8, y + 1.8), colors: C.iron, round: 1, light: 0.2 })
      p.add({ shape: stroke([[57, 66, 0.6], [62, 60, 0.6]]), colors: R.wood, round: 1, light: 0.3 })
      for (const k of [0, 2]) p.add({ shape: stroke([[46.6 + k, 66, 1.1], [47.6 + k, 60.6, 0.8]]), colors: C.blush, round: 1.2, light: 0.1 })
    },
  }),

  // Bell, book and candle
  61: () => spell({
    place: (p) => bricks(p, box(0, 0, 64, 90), R.stone, { bw: 11, bh: 7, light: -0.24, seed: 17 }),
    back: (p) => {
      glass(p, 46, 20, 8, 44, ['#6a1418', '#8a1c1c', '#4a1030', '#7a3a10'])
      for (const x of [2, 30, 63]) column(p, x, 8, 66, 2.8, R.stone, { light: -0.12 })
      beam(p, [46, 14, 7], [30, 66, 18], 0.1)
      p.add({ shape: box(0, 66, 64, 90), colors: R.stone, round: 1, light: -0.18, shadow: 0 })
    },
    light: [[46, 26, 22, 0.1, '#c83a20', 0.4], [32, 50, 24, 0.18, '#ff9a5a', 0.25]],
    mid: (p) => {
      // The bell, rung
      p.add({ shape: stroke([[2, -2, 1.6], [34, 3.4, 1.6]]), colors: R.wood, round: 2, light: 0.04 })
      p.add({ shape: stroke([[19, 1, 1.2], [20, 8, 1.2]]), colors: C.iron, round: 1.4, light: 0.2 })
      p.add({ shape: blob([[16.6, 8], [23.4, 7], [27, 16], [33, 27], [31, 30], [8, 33], [6.6, 30], [12, 19]]), colors: C.brass, round: 8, light: 0.02, drop: [1, 4] })
      p.add({ shape: stroke([[7.4, 31.4, 1.6], [32.4, 28.4, 1.6]]), colors: C.brass, round: 2, light: 0.2 })
      p.hair([[12.6, 22], [27.6, 20]], '#613619').hair([[11.4, 25], [29, 23]], '#613619')
      p.add({ shape: any(ell(22.4, 34.6, 2.4, 2.6), stroke([[20, 29, 0.8], [22.4, 34, 0.8]])), colors: C.iron, round: 2, light: 0.2 })
      // The book, shut and chained
      p.add({ shape: poly([[13, 50], [47, 45], [53, 58], [19, 64]]), colors: C.blood, round: 3, light: 0.12, drop: [1, 4] })
      for (const [x, y] of [[16, 51.6], [46, 47.4], [50.4, 56.4], [21, 61]]) p.add({ shape: ell(x, y, 2.2, 1.6), colors: C.brass, round: 1.4, light: 0.22, shadow: 0.2 })
      p.add({ shape: poly([[19, 64], [53, 58], [53, 63], [20, 69]]), colors: C.bone, round: 1.4, light: 0.1, relief: (x, y) => ((y * 2) % 2 < 1 ? 0.5 : -0.3) })
      p.add({ shape: poly([[13, 50], [19, 64], [20, 69], [13.6, 55]]), colors: C.blood, round: 2, light: -0.16 })
      chain(p, 12, 61, 52, 49, C.iron, { r: 2.2, light: 0.18 })
      p.add({ shape: ell(33, 55, 4, 3.6), colors: C.crimson, round: 2.4, light: 0.24 })
      p.hair([[31.6, 53.4], [34.4, 56.6]], '#3a0a0c').hair([[34.4, 53.4], [31.6, 56.6]], '#3a0a0c')
      // The candle, just put out
      candle(p, 56, 58, 16, { lit: false, w: 2.6 })
      p.add({ shape: ell(56, 59, 7, 2.2), colors: C.brass, round: 2, light: 0.06 })
    },
    fx: (p) => {
      for (const [r, a] of [[16, '#d8b060'], [20, '#a8844c'], [24, '#6e5838']]) p.each(ring(20, 22, r, r, 0.9), (x, y, i) => { if (Math.abs(y - 22) < r * 0.45) p.fixed[i] = hex(a) })
      p.path([[56, 40], [55, 36], [58, 32], [54.6, 28], [57, 22], [55.4, 17]], '#a8a2b0').path([[56.4, 38], [59, 34], [57, 31]], '#8f8999')
      p.speck(56, 40.6, '#ff7a24').glow(56, 41, 5, '#ff7a24', 0.6)
      for (const [x, y] of [[9, 60], [14, 68], [46, 66], [52, 55]]) p.hair([[x, y], [x - 2.6, y - 1.6]], '#c8b8a0')
    },
    front: (p) => {
      // The finger that casts out
      p.add({ shape: stroke([[76, 26, 9], [59, 32, 5.6]]), colors: C.crimson, round: 6, light: -0.08, relief: (x, y) => noise(x / 6, y / 2, 3) * 2.4 })
      p.add({ shape: stroke([[62, 28, 2.2], [59.6, 36.6, 2.2]]), colors: C.gold, round: 2, light: 0.1 })
      p.add({ shape: ell(55, 33.6, 4.4, 4.2), colors: C.pale, round: 3.4, light: 0.04 })
      p.add({ shape: stroke([[53.4, 32.4, 1.6], [42.6, 37, 1.1]]), colors: C.pale, round: 1.8, light: 0.1 })
      for (const k of [0, 2.4]) p.add({ shape: stroke([[53, 35.6 + k, 1.3], [50.4, 36.6 + k, 1]]), colors: C.pale, round: 1.4, light: -0.06 })
      p.paint(ell(52.6, 31.8, 1.2, 1.2), '#c03a3a').speck(52.2, 31.2, '#ffd9c0')
    },
    rim: [33, 54, '#c87040'],
    critter: (p) => {
      // Shown the door, with everything it owns
      p.add({ shape: stroke([[4, 55, 0.9], [23, 41, 0.9]]), colors: R.wood, round: 1.4, light: 0.34 })
      // All it owns, tied in a cloth
      for (const [x, y] of [[20.4, 34.6], [26.6, 34]]) p.add({ shape: poly([[23.4, 39], [x, y], [x + 2.4, y + 1.4]]), colors: C.blue, round: 1.4, light: 0.2 })
      p.add({ shape: blob([[23, 38], [28.6, 40], [29.4, 45], [24.6, 48.4], [19, 46], [19.6, 40.6]]), colors: C.blue, round: 4, light: 0.18, drop: [1, 2] })
      for (const [x, y] of [[21.6, 42], [25.4, 41], [26.6, 45], [23, 45.6]]) p.paint(ell(x, y, 0.7, 0.7), '#e8e0c8')
      goblin(p, 11.6, 64, { s: 1.22, d: -1, imp: true, colors: C.violet, cloth: C.night, mouth: 'flat' })
      p.path([[14.4, 50.6], [15, 53]], '#8fd0ec').speck(15.4, 53.6, '#e8fbf4')
    },
  }),

  // The same in every way but the signature
  62: () => spell({
    place: (p) => bricks(p, box(0, 0, 64, 90), R.warm, { bw: 13, bh: 8, light: -0.26, seed: 21 }),
    back: (p) => {
      for (const s of [-1, 1]) p.add({ shape: poly([[32 + s * 34, -2], [32 + s * 14, -2], [32 + s * 22, 30], [32 + s * 26, 66], [32 + s * 34, 70]]), colors: C.blood, round: 7, light: -0.02, relief: (x) => Math.sin(x * 1.1) * 3 })
      p.add({ shape: box(0, -2, 64, 5), colors: C.blood, round: 3, light: 0.02 })
      for (let x = 2; x < 64; x += 6) p.paint(poly([[x, 5], [x + 4, 5], [x + 2, 8.4]]), '#c8a048')
      p.add({ shape: box(0, 66, 64, 90), colors: R.stone, round: 1, light: -0.14, shadow: 0, relief: (x, y) => ((Math.floor(x / 9) + Math.floor(y / 5)) % 2 ? 0.8 : -0.8) })
    },
    light: [[41, 34, 24, 0.24, '#c8b0ff', 0.35], [18, 44, 22, 0.14, '#ffc878', 0.25]],
    mid: (p) => {
      // The great mirror
      p.add({ shape: ell(43, 30, 18, 26), colors: C.brass, round: 4, light: 0.04, drop: [1, 4], relief: (x, y) => noise(x / 1.4, y / 1.4, 6) * 1.6 })
      p.add({ shape: ell(43, 30, 15, 23), colors: R.void, flat: 0.5, shade: (x, y) => 0.7 + Math.sin(Math.hypot((x - 43) * 1.4, y - 30) / 2.2) * 0.3, shadow: 0.5 })
      p.add({ shape: ell(43, 3.6, 3, 3), colors: C.brass, round: 3, light: 0.2 })
      p.paint(ell(43, 3.6, 1.2, 1.2), '#8a3cc0')
      const king = (x, y, copy) => {
        p.add({ shape: blob([[x - 5, y + 8], [x + 5, y + 8], [x + 10, y + 16], [x + 11, y + 40], [x - 11, y + 40], [x - 10, y + 16]]), colors: copy ? C.plum : C.crimson, round: 6, drop: [1, 4], relief: (a, b) => noise(a / 3, b / 9, 5) * 1.6 })
        p.add({ shape: blob([[x - 7, y + 8], [x, y + 13], [x + 7, y + 8], [x + 4, y + 16], [x, y + 18], [x - 4, y + 16]]), colors: copy ? C.ash : C.white, round: 2.4, light: 0.06 })
        for (const k of [-3, 0, 3]) p.speck(x + k, y + 13.6 - Math.abs(k) * 0.6, '#141018')
        p.add({ shape: ell(x, y + 1, 6.4, 7.4), colors: copy ? C.corpse : C.blush, round: 5.6, light: -0.02 })
        p.add({ shape: blob([[x - 6.4, y + 3], [x - 3, y + 6.6], [x, y + 5.6], [x + 3, y + 6.6], [x + 6.4, y + 3], [x + 4.6, y + 11], [x, y + 13.6], [x - 4.6, y + 11]]), colors: copy ? C.ash : C.brown, round: 3, light: 0.02 })
        for (const k of [-2.4, 2.4]) { if (copy) p.paint(ell(x + k, y, 1.3, 1), '#e8c8ff').glow(x + k, y, 4, '#9a4aff', 0.7); else bead(p, x + k, y, 1.1, { white: true, look: [0.3, 0] }) }
        p.hair([[x - 4.4, y - 2.6], [x - 1.2, y - 1.6]], INK).hair([[x + 4.4, y - 2.6], [x + 1.2, y - 1.6]], INK)
        p.hair(copy ? [[x - 1.6, y + 8], [x, y + 7.2], [x + 2.4, y + 7.6]] : [[x - 1.6, y + 7.6], [x + 1.6, y + 7.6]], '#2a0e0e')
        p.add({ shape: poly([[x - 7.4, y - 4], [x - 8, y - 12], [x - 3.8, y - 8], [x, y - 14], [x + 3.8, y - 8], [x + 8, y - 12], [x + 7.4, y - 4]]), colors: copy ? C.iron : C.brass, round: 2.2, light: copy ? 0.14 : 0.2, drop: [1, 3] })
        p.paint(ell(x, y - 6, 1.3, 1.3), copy ? '#8a3cc0' : '#c03a3a')
      }
      king(43, 26, true)
      king(16, 30, false)
      // Both sign. One of them cannot write
      for (const [x, y, lean, copy] of [[2.4, 49, -1.6, false], [47, 46, 1.6, true]]) {
        p.add({ shape: poly([[x, y], [x + 14, y + lean], [x + 14.6, y + 12 + lean], [x + 0.6, y + 12]]), colors: C.bone, round: 2.4, light: copy ? 0.08 : 0.18, drop: [1, 3] })
        if (copy) p.path([[x + 4.6, y + 4], [x + 10, y + 9.6]], '#1a1a3a').path([[x + 10, y + 4], [x + 4.6, y + 9.6]], '#1a1a3a')
        else p.path([[x + 2.4, y + 8], [x + 4.6, y + 4], [x + 6, y + 8.4], [x + 8.4, y + 3], [x + 9.4, y + 7.6], [x + 12, y + 5]], '#1a1a3a').hair([[x + 2.6, y + 10], [x + 12.4, y + 8.6]], '#8d7a5c')
        p.add({ shape: ell(x + (copy ? 13.4 : 2), y + (copy ? 11 : 11.6), 2.6, 2.4), colors: copy ? C.corpse : C.blush, round: 2, light: 0.08 })
      }
    },
    fx: (p) => {
      // One step out of the glass
      for (const [rx, ry] of [[9, 4], [13, 6]]) p.each(ring(40, 55, rx, ry, 0.8), (x, y, i) => { p.fixed[i] = [200, 176, 255] })
      for (const [x, y] of [[30, 16], [55, 46], [30, 50], [56, 20]]) p.paint(star(x, y, 3), '#f4e8ff').glow(x, y, 7, '#b080ff', 0.6)
    },
    rim: [43, 26, '#b090e8'],
    critter: (p) => {
      // The jester, who has to choose whom to mock
      const x = 31.4, y = 54
      p.add({ shape: blob([[x - 4.6, y + 4], [x + 4.6, y + 4], [x + 6, y + 14], [x - 6, y + 14]]), colors: C.teal, round: 4, drop: [1, 3] })
      p.add({ shape: poly([[x, y + 4], [x + 5, y + 4], [x + 6, y + 14], [x, y + 14]]), colors: C.brass, round: 3, light: 0.06, shadow: 0 })
      p.add({ shape: ell(x, y, 4.2, 4.4), colors: C.blush, round: 3.8, light: 0.06 })
      for (const [s, colors] of [[-1, C.teal], [1, C.brass]]) {
        p.add({ shape: stroke([[x + s * 1.4, y - 3.2, 2.4], [x + s * 6, y - 6.6, 1.3], [x + s * 8.4, y - 2.8, 0.5]]), colors, round: 2, light: 0.14 })
        p.add({ shape: ell(x + s * 8.6, y - 1.8, 1.3, 1.3), colors: C.brass, round: 1.2, light: 0.24 })
      }
      bead(p, x - 1.6, y - 0.4, 1, { white: true, look: [-0.5, -0.3] })
      bead(p, x + 1.6, y - 0.8, 1.1, { white: true, look: [0.4, -0.4] })
      p.hair([[x - 1.2, y + 2.4], [x, y + 1.8], [x + 1.4, y + 2.6]], '#4a1a1a')
      p.add({ shape: stroke([[x + 4, y + 7, 1.2], [x + 8, y + 4, 1], [x + 5.6, y - 3, 0.8]]), colors: C.blush, round: 1.2, light: 0.04 })
    },
  }),

  // The crown is heavy. Whoever bears it, grows
  63: () => spell({
    place: (p) => bricks(p, box(0, 0, 64, 90), R.stone, { bw: 14, bh: 9, light: -0.14, seed: 25 }),
    back: (p) => {
      glass(p, 8, 14, 5.4, 40)
      glass(p, 56, 14, 5.4, 40)
      beam(p, [32, -2, 7], [32, 66, 19], 0.14)
      // The shadow is already twice the man
      const shade = any(blob([[32, 8], [42, 11], [46, 20], [41, 27], [52, 31], [57, 42], [54, 66], [10, 66], [7, 42], [12, 31], [23, 27], [18, 20], [22, 11]]), poly([[18, 13], [19, 0], [26, 7], [32, -1], [38, 7], [45, 0], [46, 13]]))
      p.lighten(ell(32, 30, 40, 46), (x, y) => 0.3 * Math.max(0, 1 - Math.hypot(x - 32, (y - 30) * 0.8) / 42))
      p.add({ shape: shade, colors: R.void, flat: 0.12, shadow: 0 })
      p.add({ shape: box(0, 66, 64, 90), colors: R.stone, round: 1, light: -0.1, shadow: 0 })
    },
    light: [[32, 22, 24, 0.14, '#ffd878', 0.3], [32, 56, 20, 0.14]],
    aura: (p) => { rays(p, 32, 21, 26, 11, 27, ['#a8802c', '#e8c060']); p.glow(32, 22, 18, '#ffe08a', 0.6) },
    mid: (p) => {
      // He kneels
      p.add({ shape: blob([[24, 49], [40, 49], [46, 56], [48, 68], [38, 70], [32, 66], [20, 70], [16, 68], [18, 56]]), colors: C.blue, round: 6, drop: [1, 4] })
      for (const s of [-1, 1]) {
        p.add({ shape: ell(32 + s * 11, 51.4, 6, 5), colors: C.steel, round: 4, light: 0.08, drop: [1, 3] })
        p.add({ shape: stroke([[32 + s * 13, 54, 2.6], [32 + s * 14, 61, 2.2], [32 + s * 4, 61, 2]]), colors: C.steel, round: 2.4, light: -0.02 })
      }
      p.add({ shape: cross(32, 51, 4.6, 15, 1.2), colors: C.gold, round: 1.2, light: 0.14 })
      p.add({ shape: ell(32, 44.4, 6, 6.6), colors: C.tan, round: 5, light: -0.04 })
      p.add({ shape: blob([[26, 42], [28, 37.6], [33, 36.6], [38, 39], [38.6, 45], [35, 40.4], [29, 40.6]]), colors: C.brown, round: 2.4, light: 0.06 })
      for (const k of [-2.2, 2.2]) p.hair([[32 + k - 1, 45], [32 + k + 1, 45]], INK)
      p.hair([[31, 48], [33, 48]], '#4a1a14')
      p.add({ shape: ell(32, 58, 3.4, 3), colors: C.tan, round: 2.6, light: 0.06 })
      p.hair([[32, 56], [32, 60]], '#5a3426')
      // The crown, on its way down
      p.add({ shape: poly([[21.4, 27], [19, 13.6], [25.6, 20], [32, 10.6], [38.4, 20], [45, 13.6], [42.6, 27]]), colors: C.brass, round: 3, light: 0.16, drop: [1, 3] })
      p.add({ shape: poly([[21, 25.4], [43, 25.4], [42.4, 31], [21.6, 31]]), colors: C.brass, round: 2, light: 0.24 })
      for (const [x, c] of [[25.6, '#2a5a9a'], [32, '#c03a3a'], [38.4, '#2a7a4a']]) p.paint(ell(x, 28.2, 1.5, 1.5), c).speck(x - 0.5, 27.4, '#ffffff')
      for (const [x, y] of [[19, 13], [32, 10], [45, 13]]) p.add({ shape: ell(x, y - 0.6, 1.5, 1.5), colors: C.bone, round: 1.4, light: 0.24 })
    },
    fx: (p) => {
      for (const x of [22, 32, 42]) p.hair([[x, 33], [x, 36.4]], '#f8e0a0')
      motes(p, 22, 16, 6, 48, 56, '#fff0b0', { seed: 71, plus: true })
    },
    front: (p) => {
      // The sceptre and the orb, held ready
      p.add({ shape: stroke([[52, 90, 1.5], [58, 46, 1.5]]), colors: C.brass, round: 1.8, light: 0.18 })
      p.add({ shape: ell(58.4, 43.4, 3.4, 3.4), colors: C.ice, round: 3, light: 0.3 }).speck(57.2, 42, '#ffffff').glow(58.4, 43.4, 9, '#bfe8ff', 0.6)
      p.add({ shape: ell(54.6, 64, 3.6, 3.6), colors: C.blush, round: 3, light: -0.08 })
      p.add({ shape: stroke([[66, 76, 6], [56, 66, 3.4]]), colors: C.plum, round: 4, light: -0.06 })
    },
    rim: [32, 20, '#f0c860'],
    critter: (p) => {
      // Not everyone can carry one
      p.add({ shape: ell(12, 66.4, 9, 2.6), colors: C.crimson, round: 2.4, light: 0.1 })
      rat(p, 11.4, 65.6, { s: 0.94 })
      p.add({ shape: poly([[9, 59], [7.6, 50.6], [11.6, 54.4], [15, 49], [18.4, 54.4], [22.4, 50.6], [21, 59]]), colors: C.brass, round: 2.4, light: 0.18, drop: [1, 3] })
      p.paint(ell(15, 56.4, 1.2, 1.2), '#c03a3a')
      for (const k of [0, 3]) p.hair([[3.4 + k, 57 - k], [5 + k, 59 - k]], '#e8d8c0')
    },
  }),

  // A thousand set out. They came back with stories
  64: () => spell({
    place: (p) => air(R.dawn, 0.1, 0.7, { seed: 73, wave: 0.18 })(p),
    back: (p) => {
      p.add({ shape: ell(44, 42, 11, 11), colors: ramp('#c8641c', '#f09a30', '#ffcc60', '#fff0a8'), round: 11, light: 0.2, shadow: 0 })
      p.glow(44, 42, 30, '#f0a030', 0.45)
      // Lances to the edge of the world
      hills(p, 47, 6, R.dusk, { seed: 44, light: -0.1, sx: 15 })
      for (let i = 0; i < 26; i++) {
        const x = i * 2.6 - 2 + noise(i, 2, 5) * 1.6, y = 46 + noise(i / 3, 4, 2) * 3
        p.hair([[x, y], [x + 1.4, y - 5 - noise(i, 6, 3) * 3]], '#1c0b13').speck(x + 1.6, y - 6 - noise(i, 6, 3) * 3, '#f8d890')
      }
      hills(p, 56, 5, R.warm, { seed: 46, light: -0.14, sx: 13 })
    },
    light: [[44, 42, 30, 0.14]],
    mid: (p) => {
      const horse = ramp('#0c080a', '#241612', '#42281a', '#684026', '#8e5c34', '#b88850')
      // The charger rears
      p.add({ shape: stroke([[43, 56, 3.6], [47, 66, 2.2], [45, 74, 1.4]]), colors: horse, round: 3, light: -0.12 })
      p.add({ shape: stroke([[23, 46, 3], [14, 49, 2], [15, 56, 1.4]]), colors: horse, round: 2.6, light: -0.16 })
      p.add({ shape: stroke([[44, 52, 2], [52, 56, 3], [56, 66, 1.4], [54, 70, 0.6]]), colors: C.night, round: 3, light: 0.16, relief: (x, y) => noise(x / 1.4, y / 5, 3) * 2 })
      p.add({ shape: blob([[22, 39], [33, 36], [45, 43], [48, 54], [42, 60], [32, 54], [22, 48]]), colors: horse, round: 8, drop: [1, 4] })
      p.add({ shape: stroke([[26, 43, 6], [19, 31, 4], [18, 25, 3.2]]), colors: horse, round: 5, light: 0.06 })
      p.add({ shape: blob([[19, 20], [15, 22], [8, 31], [9, 35], [13, 35], [18, 30], [22, 27]]), colors: horse, round: 4, light: 0.08, drop: [1, 2] })
      p.add({ shape: poly([[17, 21], [18.6, 15.6], [21, 21]]), colors: horse, round: 1.6, light: 0.06 })
      p.add({ shape: blob([[18, 19], [14, 22], [9, 30], [11, 31], [15, 28], [19, 25], [21, 21]]), colors: C.steel, round: 3, light: 0.14 })
      bead(p, 15.4, 25.4, 1.1)
      p.add({ shape: stroke([[21, 19, 1.6], [26, 26, 2.6], [30, 35, 2], [33, 38, 0.8]]), colors: C.night, round: 2.4, light: 0.2, relief: (x, y) => noise(x, y / 4, 5) * 2 })
      p.path([[10, 34], [18, 41], [28, 37]], '#c8a048')
      p.add({ shape: stroke([[34, 58, 2.4], [27, 63, 1.8], [30, 72, 1.3]]), colors: horse, round: 2.6, light: 0.02 })
      p.add({ shape: stroke([[25, 50, 2.6], [16, 57, 1.8], [19, 62, 1.3]]), colors: horse, round: 2.6, light: 0.06 })
      for (const [x, y] of [[30, 72], [19, 62], [45, 74], [15, 56]]) p.add({ shape: ell(x, y, 2, 1.4), colors: C.iron, round: 1.4, light: 0.1 })
      // The knight
      p.add({ shape: blob([[26, 36], [44, 40], [46, 52], [38, 55], [28, 46]]), colors: C.white, round: 4, light: 0.02, drop: [1, 3] })
      p.add({ shape: cross(37, 39.6, 3.6, 13, 1), colors: C.crimson, round: 1, light: 0.06 })
      p.add({ shape: blob([[31, 24], [41, 24], [42, 37], [37, 42], [30, 37]]), colors: C.steel, round: 5, light: 0.04, drop: [1, 3] })
      p.add({ shape: stroke([[36, 46, 3], [32, 56, 2.2], [33, 61, 1.8]]), colors: C.steel, round: 2.4, light: 0.1 })
      p.add({ shape: any(both(ell(34.6, 18.6, 5, 5.6), (x, y) => y < 22), box(29.6, 18, 39.6, 24)), colors: C.steel, round: 4, light: 0.1, drop: [1, 3] })
      p.paint(box(30, 19.4, 36, 20.8), '#0c0a10').paint(box(33.6, 14, 34.8, 24), '#c8a048')
      p.add({ shape: stroke([[36, 13.6, 2], [43, 10, 2.4], [49, 14, 0.8]]), colors: C.crimson, round: 2.2, light: 0.1 })
      // The banner he carries
      banner(p, 46, 3, 17, 15, C.white, { bottom: 36, emblem: (q, x, y) => q.add({ shape: cross(x, y - 6, 3.4, 12, 1), colors: C.crimson, round: 1, light: 0.1, shadow: 0 }) })
      p.add({ shape: stroke([[41, 30, 2.4], [46.4, 33, 2]]), colors: C.steel, round: 2.2, light: 0.1 })
    },
    fx: (p) => puffs(p, [[8, 66, 6], [22, 74, 6], [40, 76, 7], [50, 70, 4], [2, 72, 5]], R.warm, { light: 0.24, seed: 8 }),
    rim: [44, 42, '#f8b848'],
    critter: (p) => donkey(p, 50.6, 66, { d: -1, s: 0.94, colors: ramp('#100e12', '#2c2830', '#4e4a52', '#747078', '#9c98a0', '#c6c2c4') }),
  }),

  // Those who fell for the kingdom answer
  65: () => spell({
    place: (p) => { air(R.night, 0.18, 0.56, { seed: 79 })(p); stars(p, 24, 33, 34) },
    back: (p) => {
      moon(p, 52, 16, 6)
      hills(p, 46, 6, R.night, { seed: 51, light: -0.2 })
      p.add({ shape: any(box(2, 34, 16, 56), poly([[2, 34], [9, 24], [16, 34]])), colors: R.night, flat: 0.24, shadow: 0 })
      p.paint(arch(9, 40, 2.6, 48), '#e8b04a').glow(9, 42, 8, '#d8902a', 0.5)
      deadTree(p, 60, 56, 30, R.night, { seed: 9 })
      hills(p, 56, 5, R.grave, { seed: 53, light: -0.24 })
      for (const [x, y, h] of [[7, 60, 8], [57, 62, 9], [46, 56, 6], [19, 55, 6]]) tombstone(p, x, y, 3, h, R.stone, { light: -0.1, lean: (x - 32) / 260 })
    },
    light: [[32, 36, 34, 0.16, '#ffe8a0', 0.25], [32, 62, 24, 0.28, '#fff0b0', 0.4]],
    aura: (p) => {
      for (const x of [15, 32, 49]) p.paint(both(box(x - 6, 0, x + 6, 62), (a, b) => (Math.floor(a * 2) + Math.floor(b * 2) * 3) % (Math.abs(a - x) < 3 ? 9 : 17) === 0), '#b89c58')
    },
    mid: (p) => {
      const spirit = ramp('#1c3040', '#2e5468', '#4a8098', '#78b0c0', '#b0dce0', '#eefcff')
      for (const [x, y, k] of [[14, 33, 0.86], [50, 33, 0.86], [32, 24, 1.08]]) {
        p.add({ shape: blob([[x, y - 9 * k], [x + 7 * k, y - 5 * k], [x + 8 * k, y + 6 * k], [x + 11 * k, y + 20 * k], [x + 5 * k, y + 27 * k], [x + 3 * k, y + 36 * k], [x - 2 * k, y + 28 * k], [x - 8 * k, y + 30 * k], [x - 10 * k, y + 20 * k], [x - 8 * k, y + 6 * k], [x - 7 * k, y - 5 * k]]), colors: spirit, round: 7, light: -0.06, relief: (a, b) => noise(a / 2.4, b / 9, x) * 2.6, drop: [1, 2] })
        p.add({ shape: ell(x, y, 4.6 * k, 5.6 * k), colors: spirit, round: 4, light: 0.22 })
        for (const s of [-1, 1]) p.paint(ell(x + s * 1.8 * k, y - 0.4, 1.2 * k, 1.4 * k), '#0d1c28').speck(x + s * 1.8 * k - 0.4, y - 1, '#fff6c8')
        p.hair([[x - 1.6, y + 3 * k], [x + 1.6, y + 3 * k]], '#1c3040')
        for (const s of [-1, 1]) p.add({ shape: ell(x + s * 1.6 * k, y + 12 * k, 2 * k, 1.8 * k), colors: spirit, round: 2, light: 0.28 })
        p.paint(ring(x, y - 10.4 * k, 6 * k, 2 * k, 0.9), '#ffe27a').glow(x, y - 10.4 * k, 9 * k, '#ffd25a', 0.55)
      }
      // The palm of the martyr
      p.hair([[32, 37], [35, 22]], '#c8b060')
      for (let i = 0; i < 6; i++) for (const s of [-1, 1]) p.hair([[32.4 + i * 0.44, 35 - i * 2.2], [32.4 + i * 0.44 + s * 3.4, 32 - i * 2.2]], i % 2 ? '#e8d080' : '#a8a850')
    },
    fx: (p) => { motes(p, 36, 6, 12, 58, 62, '#fff6d0', { seed: 81, tail: [0, -2] }) },
    front: (p) => {
      for (let x = -2; x < 24; x += 4.4) p.add({ shape: any(box(x, 62 + (x % 3), x + 1.4, 90), poly([[x - 0.6, 63 + (x % 3)], [x + 0.7, 58 + (x % 3)], [x + 2, 63 + (x % 3)]])), colors: R.night, round: 1.2, light: 0.02 })
      p.add({ shape: stroke([[-2, 68, 0.8], [23, 70, 0.8]]), colors: R.night, round: 1, light: 0.04 })
    },
    rim: [32, 40, '#b8d8e8'],
    critter: (p) => {
      // The gravedigger had just finished
      tombstone(p, 52, 72, 7.4, 13, R.stone, { light: 0.02 })
      p.add({ shape: ell(50, 54.4, 5, 5.2), colors: C.tan, round: 4.4, light: 0.04 })
      p.add({ shape: any(ell(50, 50.4, 8, 2), both(ell(50, 50, 4.6, 4.6), (x, y) => y < 50)), colors: C.leather, round: 2, light: 0.1, drop: [1, 2] })
      for (const k of [-1.9, 1.9]) bead(p, 50 + k, 54, 1.5, { white: true, look: [-0.6, -0.6] })
      p.paint(ell(50, 58.2, 1.2, 1.6), INK)
      p.add({ shape: blob([[46.6, 56.4], [48, 59.6], [46, 61]]), colors: C.grey, round: 1.4 })
      for (const x of [44.6, 56]) p.add({ shape: ell(x, 60.4, 2, 1.7), colors: C.tan, round: 1.6, light: 0.1 })
      p.add({ shape: stroke([[59.6, 46, 0.8], [57, 66, 0.8]]), colors: R.wood, round: 1.2, light: 0.24 })
      p.add({ shape: poly([[57.6, 45.6], [61.8, 46.4], [61, 40.6], [59.4, 39], [58, 40.2]]), colors: C.iron, round: 2, light: 0.22 })
    },
  }),

  // Once a century, and the century starts today
  66: () => spell({
    place: (p) => air(R.dawn, 0.16, 0.6, { seed: 83, wave: 0.3 })(p),
    back: (p) => {
      // The sky opens
      puffs(p, [[4, 6, 13], [16, -2, 11], [60, 6, 13], [48, -3, 11], [2, 22, 8], [63, 24, 9]], R.smoke, { light: 0.02, seed: 21 })
      p.glow(32, 22, 40, '#ffd878', 0.35)
      hills(p, 50, 8, R.night, { seed: 55, light: -0.14, sx: 12 })
      hills(p, 58, 5, R.grave, { seed: 57, light: -0.16 })
    },
    light: [[32, 22, 40, 0.22, '#ffe090', 0.3], [32, 60, 26, 0.16]],
    aura: (p) => { rays(p, 32, 22, 30, 11, 40, ['#fff6d0', '#e8b848'], { width: 0.028 }); p.glow(32, 22, 22, '#fff4c0', 0.9) },
    mid: (p) => {
      // The dry tree that flowered
      deadTree(p, 14, 66, 34, R.wood, { seed: 14, light: -0.04, spread: 1.2 })
      for (let i = 0; i < 26; i++) {
        const a = noise(i, 3, 9) * Math.PI * 2, r = Math.sqrt(noise(i, 7, 4)) * 13
        const x = 14 + Math.cos(a) * r * 1.1, y = 39 + Math.sin(a) * r * 0.8
        p.add({ shape: ell(x, y, 1.7, 1.5), colors: ramp('#7a3048', '#b85a70', '#e898a8', '#ffd8dc'), round: 1.6, light: 0.2, shadow: 0.2 })
        p.speck(x, y, '#fff6c8')
      }
      // The dove
      p.add({ shape: poly([[30, 21], [13.6, 7], [19, 15.6], [14.4, 16], [22, 21], [18, 23], [28, 25.6]]), colors: C.white, round: 2.4, light: 0.2, drop: [1, 2] })
      p.add({ shape: blob([[27, 21], [34, 17.6], [39, 19.6], [44, 17.6], [42, 23], [35, 28], [27, 26]]), colors: C.white, round: 5, light: 0.24, drop: [1, 2] })
      p.add({ shape: poly([[34, 19], [41.6, 2], [41, 11.6], [47, 8.6], [44, 15.6], [48, 14.6], [40.6, 22]]), colors: C.white, round: 2.4, light: 0.16, drop: [1, 2] })
      p.add({ shape: poly([[27.6, 23], [20, 30], [26, 28.6], [24, 33], [31, 27]]), colors: C.white, round: 1.6, light: 0.04 })
      p.add({ shape: poly([[43.6, 19], [47, 20], [43.4, 21.4]]), colors: C.brass, round: 1, light: 0.2 })
      bead(p, 40.6, 20, 0.9)
      p.hair([[46, 20], [50, 24], [52, 23]], '#5c8c38').paint(ell(49.4, 22.4, 1.4, 0.8), '#7aac48').paint(ell(51, 25, 1.4, 0.8), '#5c8c38')
    },
    fx: (p) => {
      motes(p, 30, 4, 28, 60, 62, '#fff0b0', { seed: 85, plus: true })
      for (const [x, y] of [[24, 40], [46, 36], [54, 30]]) p.paint(star(x, y, 3), '#fffbe8').glow(x, y, 7, '#ffd878', 0.6)
    },
    front: (p) => {
      // Those who waited for it
      for (const [x, y, s] of [[29, 62, 1], [43, 60, -1]]) {
        p.add({ shape: blob([[x - 5 * s, y + 3], [x + 1 * s, y + 1], [x + 5 * s, y + 7], [x + 7 * s, y + 24], [x - 8 * s, y + 24]]), colors: R.night, round: 5, light: -0.02 })
        p.add({ shape: ell(x, y - 1, 3.8, 4), colors: R.night, round: 3, light: 0.04 })
        p.add({ shape: stroke([[x + 1 * s, y + 6, 1.4], [x + 6 * s, y + 1, 1.1], [x + 7 * s, y - 5, 0.9]]), colors: R.night, round: 1.4, light: 0.06 })
      }
    },
    rim: [32, 20, '#ffe090'],
    critter: (p) => tortoise(p, 52, 66, { d: -1, s: 1.04 }),
  }),

  // All are called. Two of them come back
  67: () => spell({
    place: (p) => air(R.hell, 0.1, 0.56, { seed: 89, wave: 0.44, sx: 8, sy: 4 })(p),
    back: (p) => {
      p.glow(32, 30, 30, '#ffb040', 0.3)
      bolt(p, [[52, -2], [47, 9], [53, 13], [48, 26], [50, 34]], { wide: 1.6 })
      bolt(p, [[11, -2], [15, 8], [8, 14], [12, 24]], { wide: 1.2 })
      town(p, 60, R.night, { seed: 17, low: 3 })
      p.add({ shape: (x, y) => y > 60 - noise(x / 7, 5, 4) * 4, colors: R.stone, round: 2, light: -0.18, shadow: 0, relief: (x, y) => noise(x / 3, y / 2, 4) * 2.4 })
    },
    light: [[32, 18, 26, 0.14, '#ffd060', 0.3], [32, 64, 26, 0.2, '#9ad8a0', 0.25]],
    aura: (p) => {
      // The trumpet's blast
      for (const [r, c] of [[7, '#ffe08a'], [11, '#d8a848'], [15, '#a87830']]) p.each(ring(21, 14, r, r, 0.9), (x, y, i) => { if (x > 23 && y > 8 && y < 26 && x + y > 36) p.fixed[i] = hex(c) })
    },
    mid: (p) => {
      // The great balance
      p.add({ shape: stroke([[36, 62, 1.8], [36, 20, 1.4]]), colors: C.brass, round: 2, light: 0.08 })
      p.add({ shape: poly([[30, 66], [42, 66], [39, 60], [33, 60]]), colors: C.brass, round: 2.4, light: 0.04 })
      p.add({ shape: stroke([[18, 29, 1.3], [36, 22, 1.8], [54, 15, 1.3]]), colors: C.brass, round: 2, light: 0.2 })
      p.add({ shape: ell(36, 19, 3.6, 3.6), colors: C.brass, round: 3, light: 0.24 }).paint(ell(36, 19, 1.3, 1.3), '#c03a3a')
      for (const [x, y, h] of [[18, 29, 17], [54, 15, 17]]) {
        p.path([[x, y], [x - 7, y + h]], '#cf9a3a').path([[x, y], [x + 7, y + h]], '#cf9a3a').path([[x, y], [x, y + h - 2]], '#8a6424')
        p.add({ shape: both(ell(x, y + h, 8.6, 5), (a, b) => b > y + h - 0.4), colors: C.brass, round: 3, light: 0.14, drop: [1, 2] })
      }
      p.add({ shape: ell(18, 42.4, 4, 4.2), colors: C.bone, round: 3.4, light: 0.1 })
      for (const k of [-1.5, 1.5]) p.paint(ell(18 + k, 42.4, 1, 1.1), INK)
      p.hair([[16.6, 45.4], [19.4, 45.4]], INK)
      p.add({ shape: blob([[50, 22], [56, 23.6], [60, 30], [57, 31], [54, 28], [51.4, 27]]), colors: C.white, round: 1.6, light: 0.24 }).hair([[50.6, 23], [58, 30]], '#8a7a5c')
      // The trumpet from above
      p.add({ shape: stroke([[-3, 2, 1.2], [10, 8, 1.4], [17, 11.6, 2.4], [21, 14, 4.6]]), colors: C.brass, round: 2.6, light: 0.14, drop: [1, 3] })
      p.add({ shape: ell(21.6, 14.4, 2.4, 4.6), colors: C.brass, round: 2, light: 0.24 }).paint(ell(21.8, 14.4, 1.1, 3), '#321a12')
      // Two come back
      for (const [x, h] of [[11, 54], [49, 51]]) {
        p.paint(ell(x, 67, 7.4, 2.2), '#07050a')
        p.add({ shape: stroke([[x - 1.4, 68, 1.3], [x - 1, h + 8, 1]]), colors: C.bone, round: 1.3, light: 0.12 })
        p.add({ shape: stroke([[x + 1.6, 68, 1.1], [x + 1.2, h + 8, 0.9]]), colors: C.bone, round: 1.2, light: -0.06 })
        p.add({ shape: ell(x, h + 6, 3.2, 2.8), colors: C.bone, round: 2.4, light: 0.14 })
        for (const [dx, tx, ty] of [[-2.4, -6.4, -1], [-0.9, -2.6, -5], [0.8, 1.8, -5.6], [2.4, 5.6, -3]]) {
          const knee = [x + (dx + tx) / 2, h + 3.4 + ty / 2]
          p.add({ shape: stroke([[x + dx, h + 5, 1], [...knee, 0.8]]), colors: C.bone, round: 1.1, light: 0.16, shadow: 0.4 })
          p.add({ shape: stroke([[...knee, 0.85], [x + tx, h + ty, 0.45]]), colors: C.bone, round: 1, light: 0.22, shadow: 0.4 })
          p.speck(...knee, '#3a2c28')
        }
        p.add({ shape: stroke([[x + 2.4, h + 7.4, 1], [x + 6, h + 6, 0.8], [x + 6.8, h + 3, 0.5]]), colors: C.bone, round: 1, light: 0.08 })
      }
    },
    fx: (p) => {
      motes(p, 34, 2, 6, 62, 62, '#f8a838', { seed: 91, tail: [-1, -1.8] })
      p.glow(11, 66, 9, '#7fe08a', 0.45).glow(49, 66, 9, '#7fe08a', 0.45)
    },
    front: (p) => tombstone(p, 62, 78, 3, 16, R.night, { kind: 'cross', lean: 0.2, light: -0.06 }),
    rim: [36, 30, '#f0b848'],
    critter: (p) => {
      // Five more minutes
      const x = 28.4, y = 56
      p.paint(ell(x, 67, 9, 2.4), '#07050a')
      p.add({ shape: stroke([[x, 68, 1.6], [x, y + 5, 1.4]]), colors: C.bone, round: 1.4, light: 0.08 })
      for (const k of [0, 2.4]) p.add({ shape: stroke([[x - 4.4, y + 7 + k, 0.7], [x, y + 8 + k, 0.8], [x + 4.4, y + 7 + k, 0.7]]), colors: C.bone, round: 1, light: 0.12 })
      p.add({ shape: any(ell(x, y, 5.4, 5.4), box(x - 3, y + 3, x + 3, y + 6.6)), colors: C.bone, round: 5, light: 0.1, drop: [1, 3] })
      p.paint(ell(x - 2.2, y + 0.4, 1.7, 1.7), INK).paint(ell(x + 2.2, y + 0.4, 1.7, 1.7), INK)
      p.hair([[x - 4, y - 1.4], [x - 0.8, y + 0.2]], '#ad9b78').hair([[x + 4, y - 1.4], [x + 0.8, y + 0.2]], '#ad9b78')
      for (const k of [-1.6, 0, 1.6]) p.hair([[x + k, y + 4], [x + k, y + 5.8]], '#2a1c1a')
      p.add({ shape: blob([[x - 5.6, y - 2.6], [x - 3, y - 6.4], [x + 3, y - 7], [x + 9, y - 4.6], [x + 10.4, y + 0.4], [x + 7, y - 2.4], [x + 4.6, y - 3.4]]), colors: C.blue, round: 2.6, light: 0.14, relief: (a) => (a % 3 < 1 ? -1 : 0), drop: [1, 2] })
      p.add({ shape: ell(x + 10.6, y + 1.4, 1.6, 1.6), colors: C.white, round: 1.4, light: 0.1 })
      for (const s of [-1, 1]) p.add({ shape: stroke([[x + s * 4, y + 9, 0.9], [x + s * 8.6, y + 6, 0.8], [x + s * 5.8, y + 1.6, 0.7]]), colors: C.bone, round: 0.9, light: 0.14 })
    },
  }),
}
