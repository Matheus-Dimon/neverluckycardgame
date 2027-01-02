import { Picture, ramp, trace } from './engine.mjs'
import { C, any, blob, both, but, ell, face, hood, mirror, neck, noise, poly, shade, shoulders, strands, stroke } from './faces.mjs'

/*
 * The two heroines: the priestess, whose every cure heals more, and the enchantress, whose every spell is
 * an encore. As in heroes.mjs, each takes a kit: the base one is what everybody has, the others are the
 * skins, and here every skin has a drawing of its own (SKIN_PORTRAIT in src/utils/cosmeticLook.js).
 */
const CX = 48
const picture = () => new Picture(96, 112)
const SUN = ramp('#1a0e06', '#4a2a0c', '#8a5414', '#c88a22', '#f0bc3a', '#ffe27a', '#fffbe0')
const LINEN = ramp('#14110f', '#37302c', '#665a4f', '#988873', '#c8b896', '#ece0bf', '#fffbec')
const ROSE = ramp('#14040a', '#3a0c1a', '#741830', '#b42c48', '#e4566a', '#ff94a0', '#ffe0e0')
const PETAL = ramp('#1a0a12', '#46202e', '#844052', '#c06c7c', '#eaa0a8', '#ffd0d0', '#fff6f2')
const CRIMSON = ramp('#12040a', '#30081a', '#5a0e28', '#8a1a36', '#b8304c', '#e06476', '#ffc0c4')
const BRIAR = ramp('#050a06', '#0f2012', '#1d3a1e', '#33582a', '#557c38', '#86a850', '#c4d68a')
const ABYSS = ramp('#03060f', '#081630', '#0e2c54', '#174a7c', '#2a76a8', '#5cb0d0', '#c0f0f6')
const PEARL = ramp('#12141c', '#333a4a', '#606c80', '#93a2b2', '#c2d0d6', '#e8f2f0', '#ffffff')
const CORAL = ramp('#1a0608', '#4a1418', '#8a2c28', '#c8503c', '#f07f58', '#ffb48a', '#ffe8cc')
const FOAM = ramp('#04100f', '#0c302e', '#18585a', '#2c8a86', '#5cc0b0', '#a4ecd8', '#f0fff8')
const CINDER = ramp('#070609', '#15131a', '#28252e', '#413c46', '#625b64', '#8c8288', '#c0b4b0')
const EMBER = ramp('#1c0606', '#561008', '#a32a0c', '#e25a18', '#ff9a34', '#ffd470', '#fff6cc')
const FUCHSIA = ramp('#0e0412', '#2c0c30', '#561a54', '#862e78', '#b84e9c', '#e488c4', '#ffd0ee')
const PEACOCK = ramp('#03090c', '#07222a', '#0c424a', '#126c70', '#1f9c94', '#58d0b8', '#c8ffe8')
const INDIGO = ramp('#04040f', '#0c0c28', '#171a48', '#262c70', '#3e48a0', '#6a78d0', '#b4c0ff')
const AURORA = ramp('#021008', '#063420', '#0c6440', '#169a64', '#3cd48c', '#8affb8', '#e8fff0')
const SNOW = ramp('#101626', '#2c3a54', '#566a88', '#8ca2ba', '#bcd0de', '#e4f2f8', '#ffffff')

/** A piece of the figure drawn under that name, so that the sculptor (sculpt.mjs) knows what it is. */
const piece = (p, part, inst, draw) => {
  const before = [p.part, p.inst]
  p.part = part; p.inst = inst
  draw()
  ;[p.part, p.inst] = before
}
const sparkle = (p, x, y, r, color) => p.paint(any(poly([[x, y - r], [x + r * 0.3, y], [x, y + r], [x - r * 0.3, y]]), poly([[x - r, y], [x, y - r * 0.3], [x + r, y], [x, y + r * 0.3]])), color).glow(x, y, r * 3, color, 0.6)
const ring = (x, y, r, wide) => but(ell(x, y, r, r), ell(x, y, r - wide, r - wide))
const rose = (p, x, y, r, colors = ROSE) => {
  p.add({ shape: ell(x, y, r, r * 0.94), colors, round: r * 0.8, light: 0.08, drop: [1, 3], relief: (a, b) => Math.sin(Math.atan2(b - y, a - x) * 2 + Math.hypot(a - x, b - y) * 2.1) * 1.1 })
  return p.paint(ell(x - r * 0.1, y - r * 0.1, r * 0.22, r * 0.2), '#3a0c1a')
}
const leaf = (x, y, long, way, wide = 0.3) => {
  const at = (k, off) => [x + Math.cos(way) * long * k - Math.sin(way) * long * off, y + Math.sin(way) * long * k + Math.cos(way) * long * off]
  return poly([at(0, 0), at(0.3, wide), at(0.65, wide * 0.8), at(1, 0), at(0.65, -wide * 0.8), at(0.3, -wide)])
}
const note = (p, x, y, color, s = 1) => p.paint(ell(x, y, 2.2 * s, 1.7 * s), color).path([[x + 1.8 * s, y], [x + 1.8 * s, y - 8 * s], [x + 5 * s, y - 6 * s]], color).glow(x, y - 3, 8 * s, color, 0.55)

/* ── The priestess ──────────────────────────────────────────── */
/* She has buried three bishops and cured everybody else. The crook has a bell so that the sick have time to run */
const PRIESTESS = {
  robe: LINEN, wimple: LINEN, lining: C.blood, trim: C.gold, stole: C.blood, stud: '#f0cb66', hair: C.brown, skin: C.pale, eye: '#f0c050', lips: '#9a3a3c', brow: '#3a2418', rim: '#e8c890', light: '#ffe08a', pole: C.leather, metal: C.gold,
  behind: (p, k) => piece(p, 'halo', 'rays', () => {
    const spokes = Array.from({ length: 24 }, (_, i) => { const a = (i * Math.PI) / 12, far = i % 2 ? 41 : 47; return stroke([[CX + Math.cos(a) * 33, 42 + Math.sin(a) * 33, i % 2 ? 0.8 : 1.3], [CX + Math.cos(a) * far, 42 + Math.sin(a) * far, 0.4]]) })
    p.add({ shape: both(any(ring(CX, 42, 35, 2.4), ...spokes), (x, y) => y < 82), colors: k.metal, round: 1.6, light: 0, shadow: 0 }).glow(CX, 40, 40, k.light, 0.3)
  }),
  // The crook curls round and the bell hangs in it
  head: (p, k) => {
    p.add({ shape: stroke([[86, 42, 2.4], [87, 30, 2.4], [84, 18, 2.4], [76, 13, 2.2], [70, 19, 1.8], [72, 25, 1]]), colors: k.metal, round: 2.4, light: 0.1, drop: [1, 3] })
    p.add({ shape: blob([[78, 20], [81.500, 22], [82.5, 29], [85, 34], [71, 34], [73.5, 29], [74.5, 22]]), colors: SUN, round: 4, light: 0.1, drop: [1, 3] }).add({ shape: ell(78, 35.6, 1.9, 1.9), colors: C.iron, round: 1.6, light: 0.1 })
    p.glow(78, 28, 15, k.light, 0.7)
  },
  // What closes the hood over the brow
  crown: (p, k) => {
    p.add({ shape: stroke([[31, 33, 1.5], [39, 27, 1.9], [48, 25, 2.1], [57, 27, 1.9], [65, 33, 1.5]]), colors: k.metal, round: 1.6, light: 0.14, drop: [0, 3] })
    p.add({ shape: poly([[48, 17], [51.6, 24], [48, 33], [44.4, 24]]), colors: EMBER, round: 2, light: 0.3, drop: [0, 3] }).glow(48, 25, 10, '#ff9a5a', 0.6)
  },
  clasp: (p, k) => {
    p.add({ shape: any(poly([[46, 89], [50, 89], [50, 109], [46, 109]]), poly([[41, 94], [55, 94], [55, 98], [41, 98]])), colors: k.metal, round: 1.6, light: 0.16, drop: [1, 3] }).paint(ell(48, 96, 1.6, 1.6), '#c83a2a').glow(48, 96, 9, k.light, 0.5)
  },
  extra: (p, k) => { for (const [x, y, r] of [[12, 62, 2.4], [20, 84, 1.8], [90, 62, 2], [10, 24, 2]]) sparkle(p, x, y, r, '#fff2c0'); p.glow(48, 60, 20, k.light, 0.12) },
}
// Skin "Jardim das Rosas": the cloister took her in and then took her over
const PRIESTESS_ROSES = {
  ...PRIESTESS, robe: CRIMSON, wimple: PETAL, lining: BRIAR, trim: BRIAR, stole: PETAL, stud: '#ffd0d0', hair: C.red, eye: '#ff7a8a', lips: '#c03048', brow: '#5a1c14', rim: '#ff9aa8', light: '#ff8a9a', pole: BRIAR, metal: SUN,
  behind: (p) => piece(p, 'halo', 'arch', () => {
    // An arch of briars, in flower
    for (const r of [40, 35]) p.add({ shape: both(any(...Array.from({ length: 15 }, (_, i) => { const a = Math.PI + (i * Math.PI) / 14, b = a + Math.PI / 14, q = r + (i % 2 ? 2 : -2), z = r + (i % 2 ? -2 : 2); return stroke([[CX + Math.cos(a) * q, 46 + Math.sin(a) * q, 1.7], [CX + Math.cos(b) * z, 46 + Math.sin(b) * z, 1.7]]) }), stroke([[CX - r, 46, 1.7], [CX - r - 2, 78, 1.5]]), stroke([[CX + r, 46, 1.7], [CX + r + 2, 78, 1.5]])), (x, y) => y < 80), colors: BRIAR, round: 1.6, light: 0.1, shadow: 0.3 })
    for (const [i, a] of [0.05, 0.35, 0.62, 0.95, 1.28, 1.6, 1.9, 2.22, 2.52, 2.8, 3.1].entries()) {
      const x = CX - Math.cos(a) * 38, y = 46 - Math.sin(a) * 38
      for (const s of [-1, 1]) p.add({ shape: leaf(x, y, 9, -a * s + s * 1.2, 0.28), colors: BRIAR, round: 1.6, light: 0.16 })
      rose(p, x, y, i % 2 ? 4 : 5.4, i % 3 ? ROSE : PETAL)
    }
    for (const [x, y] of [[9, 62], [87, 64], [8, 76], [88, 77]]) rose(p, x, y, 3.8)
  }),
  // A rose that never closes, and the thorns all the way down
  head: (p) => {
    for (const [y, s] of [[52, 1], [62, -1], [72, 1], [84, -1]]) p.add({ shape: poly([[86, y - 2], [86, y + 2], [86 + s * 6, y - 3]]), colors: BRIAR, round: 1.2, light: 0.2 })
    for (const [x, y, w] of [[86, 40, -0.5], [85, 42, 3.5]]) p.add({ shape: leaf(x, y, 13, w, 0.3), colors: BRIAR, round: 2, light: 0.14, drop: [1, 2] })
    for (const a of [0.3, 1.4, 2.5, 3.6, 4.7, 5.8]) p.add({ shape: ell(85 + Math.cos(a) * 6.4, 26 + Math.sin(a) * 6, 6, 5.4), colors: ROSE, round: 4, light: 0.04, drop: [1, 2] })
    rose(p, 85, 26, 6.4, ROSE)
    p.glow(85, 26, 17, '#ff6a80', 0.7)
  },
  crown: (p) => {
    for (const [x, y, r] of [[30, 33, 3.6], [35.5, 27, 4.4], [42, 23.4, 4], [48, 21.6, 5.2], [54.6, 23.4, 4], [61, 27, 4.4], [66, 33, 3.6]]) {
      for (const s of [-1, 1]) p.add({ shape: leaf(x, y, 8, -Math.PI / 2 + s * 0.9, 0.28), colors: BRIAR, round: 1.4, light: 0.18, drop: [0, 2] })
      rose(p, x, y, r, x === 48 ? PETAL : ROSE)
    }
  },
  clasp: (p) => { for (const s of [-1, 1]) p.add({ shape: leaf(48, 96, 13, s > 0 ? -0.2 : Math.PI + 0.2, 0.28), colors: BRIAR, round: 2, light: 0.16, drop: [1, 2] }); rose(p, 48, 96, 7); p.glow(48, 96, 10, '#ff6a80', 0.4) },
  extra: (p) => { for (const [x, y, a] of [[16, 88, 0.6], [24, 100, 2], [76, 62, 1.1], [70, 102, 2.6], [20, 70, 0.2]]) p.add({ shape: leaf(x, y, 6, a, 0.36), colors: ROSE, round: 1.4, light: 0.2, shadow: 0.3 }); p.glow(48, 52, 26, '#ff8a9a', 0.14) },
}
// Skin "Sacerdotisa das Marés": the temple sank with everybody in it. She went on with the service
const PRIESTESS_TIDES = {
  ...PRIESTESS, robe: ABYSS, wimple: PEARL, lining: FOAM, trim: PEARL, stole: FOAM, stud: '#ffffff', hair: FOAM, skin: C.ash, eye: '#7affea', glow: true, lips: '#3a6a7a', brow: '#0c302e', rim: '#6ae0e0', light: '#5ae0e0', pole: PEARL, metal: PEARL, floating: true,
  behind: (p) => piece(p, 'halo', 'shell', () => {
    // The shell that opens behind her, and the coral it stands on
    for (let i = 0; i < 11; i++) {
      const a = Math.PI + ((i + 0.5) * Math.PI) / 11, x = CX + Math.cos(a) * 42, y = 58 + Math.sin(a) * 54
      p.add({ shape: poly([[CX - 3, 70], [CX + 3, 70], [x + Math.sin(a) * 7, y - Math.cos(a) * 7], [x, y - 3], [x - Math.sin(a) * 7, y + Math.cos(a) * 7]]), colors: i % 2 ? PEARL : ABYSS, round: 3, light: i % 2 ? -0.16 : 0.06, shadow: 0.4 })
      p.add({ shape: ell(x, y, 3, 3), colors: PEARL, round: 2.6, light: 0.1 })
    }
    for (const s of [-1, 1]) for (const pts of [[[40, 84, 3.4], [44, 66, 2.6], [39, 52, 1.8], [43, 40, 0.6]], [[42, 66, 2.2], [36, 58, 1.5], [33, 49, 0.5]], [[40, 52, 1.6], [45, 47, 0.5]]]) p.add({ shape: stroke(pts.map(([x, y, r]) => [CX + s * x, y, r])), colors: CORAL, round: 2.4, light: 0.08, relief: (x, y) => noise(x, y, 5) * 1.4, drop: [1, 3] })
  }),
  // A trident, and the pearl between its points
  head: (p) => {
    p.add({ shape: any(stroke([[86, 44, 2.2], [86, 6, 0.8]]), stroke([[86, 36, 2], [76, 32, 2], [75, 20, 1.6], [77, 10, 0.5]]), stroke([[86, 36, 2], [95, 32, 2], [96, 20, 1.6], [94, 10, 0.5]])), colors: PEARL, round: 2, light: 0.16, drop: [1, 3] })
    p.add({ shape: ell(86, 31, 5, 5), colors: FOAM, round: 5, light: 0.3, drop: [1, 3] }).paint(ell(84.4, 29.4, 1.2, 1), '#ffffff').glow(86, 31, 18, '#5affea', 0.9)
  },
  crown: (p) => {
    for (const [x, h, d] of [[30, 13, -5], [37, 17, -3], [48, 21, 0], [59, 17, 3], [66, 13, 5]]) p.add({ shape: any(stroke([[x, 31 - (18 - Math.abs(x - 48)) * 0.3, 2], [x + d, 29 - h, 0.7]]), stroke([[x + d * 0.5, 20, 1.3], [x + d * 0.5 + (x < 48 ? -4 : 4), 14, 0.5]])), colors: CORAL, round: 1.8, light: 0.14, drop: [1, 2] })
    p.add({ shape: stroke([[29, 34, 2], [38, 27, 2.3], [48, 24.6, 2.6], [58, 27, 2.3], [67, 34, 2]]), colors: PEARL, round: 2, light: 0.14, relief: (x) => Math.sin(x * 1.7) * 1.2, drop: [0, 3] })
    p.add({ shape: ell(48, 25, 4, 4), colors: FOAM, round: 4, light: 0.34, drop: [0, 2] }).paint(ell(46.6, 23.6, 1, 0.9), '#ffffff').glow(48, 25, 13, '#5affea', 1)
  },
  clasp: (p) => {
    for (let i = 0; i < 7; i++) { const a = Math.PI * (0.12 + i * 0.127); p.add({ shape: poly([[48, 102], [48 + Math.cos(a) * 13 - 1.6, 102 - Math.sin(a) * 15], [48 + Math.cos(a) * 13 + 1.6, 102 - Math.sin(a) * 15]]), colors: PEARL, round: 1.6, light: i % 2 ? 0.1 : -0.04, drop: [1, 2] }) }
    p.add({ shape: ell(48, 99, 3, 3), colors: CORAL, round: 3, light: 0.3 })
  },
  extra: (p) => {
    for (const [x, y, r] of [[14, 30, 2.6], [20, 18, 1.6], [70, 66, 2], [17, 92, 2.4], [78, 88, 1.6], [26, 62, 1.4]]) p.paint(ring(x, y, r, 0.9), '#a8f4ee').speck(x - r * 0.4, y - r * 0.5, '#ffffff').glow(x, y, r * 3, '#5ae0e0', 0.35)
    for (const s of [-1, 1]) for (const [x, y] of [[13, 58], [15, 62], [13, 66]]) p.paint(ell(CX + s * x, y, 1, 0.8), '#7affea').glow(CX + s * x, y, 4, '#5affea', 0.5)
  },
}
// Skin "das Cinzas": the cathedral burnt for three days. She came out of it on the fourth
const PRIESTESS_ASHES = {
  ...PRIESTESS, robe: CINDER, wimple: C.night, lining: EMBER, trim: EMBER, stole: C.night, stud: '#ff9a34', hair: C.ash, skin: C.ash, eye: '#ff8a34', glow: true, lips: '#5a2a22', brow: '#15131a', rim: '#ff8a4a', light: '#ff7a2a', pole: C.iron, metal: C.iron,
  behind: (p) => piece(p, 'halo', 'window', () => {
    // What is left of the rose window, still hot
    p.add({ shape: both(any(ring(CX, 42, 43, 4), ring(CX, 42, 25, 2), ...Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6 + 0.13; return stroke([[CX + Math.cos(a) * 24, 42 + Math.sin(a) * 24, 1.3], [CX + Math.cos(a) * 42, 42 + Math.sin(a) * 42, 1.5]]) })), (x, y) => y < 84 && noise(x / 5, y / 5, 12) < 0.74), colors: CINDER, round: 2, light: 0.06, relief: (x, y) => noise(x / 2, y / 2, 4) * 2, shadow: 0 })
    p.paint(both(ring(CX, 42, 39.6, 1), (x, y) => y < 84 && noise(x / 3, y / 3, 7) > 0.45), '#ff7a2a').glow(CX, 40, 44, '#ff5a1a', 0.35)
    for (const s of [-1, 1]) for (const [x, y, h] of [[40, 82, 16], [33, 88, 12], [45, 72, 10]]) p.paint(blob([[CX + s * x, y - h], [CX + s * x + 3, y - h * 0.4], [CX + s * x + 3, y], [CX + s * x - 3, y], [CX + s * x - 3, y - h * 0.4]]), '#c8401a').paint(blob([[CX + s * x, y - h * 0.6], [CX + s * x + 1.7, y - 1], [CX + s * x - 1.7, y - 1]]), '#ffc050').glow(CX + s * x, y - h * 0.4, 12, '#ff6a1a', 0.6)
  }),
  // A censer on its chains, full of what is left
  head: (p) => {
    p.add({ shape: stroke([[86, 44, 2.4], [87, 28, 2.4], [84, 15, 2.3], [76, 9, 2], [70, 11, 1]]), colors: C.iron, round: 2.4, light: 0.16, drop: [1, 3] })
    for (const s of [-1, 0, 1]) p.path([[74, 11], [74 + s * 5, 26]], '#8c8288')
    p.add({ shape: both(ell(74, 28, 7, 8), (x, y) => y > 25), colors: C.iron, round: 4, light: 0.2, drop: [1, 3] }).add({ shape: both(ell(74, 25, 6.4, 6), (x, y) => y < 25), colors: C.iron, round: 3, light: 0.1 })
    p.paint(poly([[67.4, 24.6], [80.6, 24.6], [80, 27.4], [68, 27.4]]), '#ffc050')
    for (const x of [71, 74, 77]) p.paint(ell(x, 31, 0.9, 1.4), '#ff9a34')
    p.glow(74, 27, 18, '#ff6a1a', 1)
    for (const [x, y, r] of [[72, 14, 2], [68, 7, 2.6], [74, 2, 2.2]]) p.paint(ell(x, y, r, r * 0.8), '#5a5258')
  },
  crown: (p) => {
    p.add({ shape: but(poly([[28, 34], [31, 14], [37, 25], [41, 9], [46, 22], [49, 5], [53, 22], [58, 12], [60, 25], [66, 16], [68, 34], [48, 27]]), ell(57, 30, 2, 3)), colors: C.iron, round: 2.4, light: 0.1, relief: (x, y) => noise(x / 2, y / 2, 8) * 1.8, drop: [1, 4] })
    p.hair([[31, 30], [37, 26], [44, 28], [48, 23], [54, 27], [60, 25], [66, 30]], '#ff7a2a')
    for (const [x, y] of [[41, 11], [49, 7], [58, 14], [31, 16], [66, 18]]) p.glow(x, y, 7, '#ff6a1a', 0.7).speck(x, y, '#ffd470')
  },
  extra: (p) => {
    // The cloth still burns along its edges, and the cracks go up the skin
    for (const pts of [[[33, 60], [37, 64], [36, 70], [40, 74]], [[62, 44], [59, 50], [61, 56]]]) p.hair(pts, '#ff7a2a').glow(pts[1][0], pts[1][1], 5, '#ff5a1a', 0.6)
    p.stain((x, y) => p.rampAt(x, y) === CINDER && y > 86 && noise(x / 2.2, y / 4, 27) > 0.76, EMBER, 0.06)
    for (const [x, y] of [[16, 90], [26, 78], [72, 92], [78, 66], [22, 52], [84, 100], [60, 106], [12, 40]]) p.speck(x, y, '#ffd470').glow(x, y, 4, '#ff6a1a', 0.7)
  },
}
function sacerdotisa(mood, k = PRIESTESS) {
  const p = picture()
  if (!trace.on) {
    k.behind?.(p, k)
    p.add({ shape: stroke([[86, 40, 2.2], [84, 112, 2.6]]), colors: k.pole, round: 2.4, relief: strands(1.4, 2, 7, 3), shadow: 0 })
    k.head(p, k)
  }
  hood(p, { colors: k.lining, top: 9, w: 27, back: true })
  shoulders(p, { colors: k.robe, top: 86, w: 38, seed: 9 })
  p.add({ shape: blob([[48, 24], [63, 31], [68, 52], [71, 84], [66, 102], [30, 102], [25, 84], [28, 52], [33, 31]]), colors: k.hair, round: 8, relief: strands(4.6, 1.5, 13, 5), light: -0.2, contrast: 1.2 })
  neck(p, { skin: k.wimple, w: 9.5 }) // (a nun's: what is seen under the chin is cloth)
  face(p, { mood, fair: true, w: 15.4, jaw: 9.4, chin: 75, skin: k.skin, eyes: { color: k.eye, glow: k.glow || mood === 'angry' }, brow: k.brow, thick: 1.3, soft: true, gaunt: 0, nose: 0.6, lips: k.lips })
  // Hair that falls over the shoulders, out of the hood
  for (const s of [-1, 1]) p.add({ shape: blob([[CX + s * 7, 27], [CX + s * 14, 34], [CX + s * 17, 50], [CX + s * 19, 72], [CX + s * 24, 92], [CX + s * 21, 108], [CX + s * 14, 104], [CX + s * 15.5, 84], [CX + s * 13.5, 62], [CX + s * 13, 44]]), colors: k.hair, round: 4, relief: strands(3.6, 1.5, 11, s + 7), contrast: 1.2, light: 0.02, drop: [1, 3] })
  // The collar and the stole
  p.add({ shape: mirror(poly([[48, 92], [36, 82], [30, 86], [27, 114], [39, 114], [43, 100]]), CX), colors: k.stole, round: 4, light: 0, relief: strands(1.4, 2, 12, 4), drop: [1, 3] })
  for (const s of [-1, 1]) {
    p.add({ shape: stroke([[CX + s * 12, 83, 1.2], [CX + s * 5, 99, 1.3], [CX + s * 8.6, 114, 1.3]]), colors: k.trim, round: 1.4, light: 0.1 })
    for (const [x, y] of [[15.4, 97], [14.4, 106]]) p.paint(poly([[CX + s * x, y - 2.6], [CX + s * x + 1.8, y], [CX + s * x, y + 2.6], [CX + s * x - 1.8, y]]), k.stud)
  }
  // The hood, its trim and what stands on it
  hood(p, { colors: k.robe, top: 7, w: 28, opening: [17, 24] })
  p.add({ shape: both(but(blob([[48, 24.5], [65.4, 37], [67, 54], [62, 86], [34, 86], [29, 54], [30.6, 37]]), blob([[48, 28], [62.6, 39], [64, 54], [59, 90], [37, 90], [32, 54], [33.4, 39]])), (x, y) => y < 82), colors: k.trim, round: 1.6, light: 0.08, shadow: 0.5 })
  shade(p, 29, 9, 0.3)
  k.crown(p, k)
  k.clasp(p, k)
  k.extra?.(p, k)
  return p.candle(46, 50, 38).rim(k.rim)
}

/* ── The enchantress ────────────────────────────────────────── */
/* She tuned a harp with the strings of a gallows, and since then the whole of it is in the key of whoever listens */
const ENCHANTRESS = {
  dress: FUCHSIA, cape: C.night, trim: SUN, hair: C.black, streak: FUCHSIA, skin: C.tan, eye: '#ff8ad8', lips: '#b8306a', brow: '#1a0e18', rim: '#f08ad0', light: '#ff8ad8', frame: SUN, strings: '#ffe8f6',
  // The harp at her side, taller than her head
  instrument: (p, k) => {
    for (let i = 0; i < 9; i++) p.hair([[6 + i * 2.4, 34 + Math.sin(i * 0.5) * 5 - i * 0.6], [12 + i * 2.1, 110 - i * 4.6]], i % 3 ? k.strings : k.light)
    p.add({ shape: stroke([[4, 112, 3], [3, 70, 2.6], [5, 34, 2.6], [3, 24, 2]]), colors: k.frame, round: 2.6, light: 0.06, drop: [1, 3] })
    p.add({ shape: stroke([[3, 24, 3], [10, 30, 2.8], [19, 27, 2.6], [27, 31, 2.4], [30, 38, 1.2]]), colors: k.frame, round: 2.6, light: 0.14, drop: [1, 3] })
    p.add({ shape: stroke([[4, 112, 4], [18, 90, 4], [29, 62, 3.2], [30, 38, 2]]), colors: k.frame, round: 3, light: 0, drop: [1, 3] })
    p.add({ shape: any(ell(3, 21, 4, 4), ell(30, 36, 3, 3)), colors: k.frame, round: 3, light: 0.18 })
    p.glow(14, 62, 26, k.light, 0.5)
  },
  behind: (p, k) => piece(p, 'halo', 'score', () => {
    // Five lines of music that go round her, and the notes on them
    for (const r of [32, 35.4, 38.8, 42.2, 45.600]) p.add({ shape: both(but(ell(CX + 2, 46, r, r * 0.94), ell(CX + 2, 46, r - 0.9, r * 0.94 - 0.9)), (x, y) => y < 78 && x > 30), colors: k.frame, round: 1, light: 0, shadow: 0 })
    for (const [a, r, s] of [[-1.5, 38, 1], [-1.02, 42, 0.9], [-0.56, 36, 1], [-0.14, 41, 0.9], [0.3, 37, 0.9]]) note(p, CX + 2 + Math.cos(a) * r, 46 + Math.sin(a) * r * 0.94, k.note || '#ffd0ee', s)
  }),
  // A hat with a feather, as those who sing for their supper
  crown: (p, k) => {
    p.add({ shape: blob([[24, 31], [27, 17], [38, 8], [56, 7], [69, 14], [72, 27], [60, 23], [46, 24], [34, 28]]), colors: k.dress, round: 7, light: 0.06, relief: (x, y) => noise(x / 5, y / 3, 6) * 2.6, drop: [1, 4] })
    p.add({ shape: stroke([[22, 33, 2.2], [34, 28.6, 2.6], [47, 26, 2.6], [61, 26, 2.6], [74, 30, 1.8]]), colors: k.trim, round: 2, light: 0.1, drop: [0, 4] })
    p.add({ shape: blob([[62, 20], [70, 6], [84, -2], [92, 2], [84, 9], [76, 18], [66, 24]]), colors: PETAL, round: 3, light: 0.08, relief: (x, y) => Math.sin((x - y) * 1.1) * 1.2, drop: [1, 3] }).hair([[64, 21], [74, 9], [88, 1]], '#fff6f2')
    p.add({ shape: ell(63, 22, 3.4, 3.4), colors: k.streak, round: 3, light: 0.34, drop: [0, 2] }).glow(63, 22, 9, k.light, 0.8)
  },
  extra: (p, k) => { for (const [x, y, r] of [[80, 96, 2.2], [24, 20, 1.8], [90, 84, 1.8]]) sparkle(p, x, y, r, '#ffe0f4'); note(p, 76, 76, k.light, 0.9) },
}
// Skin "Baile de Máscaras": nobody knows who invited her. Nobody has left either
const ENCHANTRESS_BALL = {
  ...ENCHANTRESS, dress: PEACOCK, cape: PEACOCK, trim: SUN, hair: C.red, streak: PEACOCK, skin: C.pale, eye: '#58f0d0', lips: '#a8202c', brow: null, rim: '#5ae0c8', light: '#4ae8c8', strings: '#e0fff4', frame: C.leather,
  // A fan of eyes, as wide as the room
  behind: (p) => piece(p, 'halo', 'fan', () => {
    for (let i = 0; i < 13; i++) {
      const a = Math.PI * (1.02 + (i * 0.96) / 12), far = i % 2 ? 44 : 50, x = CX + Math.cos(a) * far * 0.92, y = 58 + Math.sin(a) * far
      p.add({ shape: stroke([[CX + Math.cos(a) * 16, 58 + Math.sin(a) * 16, 2], [x, y, 5.4]]), colors: i % 2 ? PEACOCK : AURORA, round: 3, light: i % 2 ? 0 : -0.1, relief: (u, v) => Math.sin((u * Math.sin(a) - v * Math.cos(a)) * 2) * 1.1, shadow: 0.4 })
      p.add({ shape: ell(x, y, 4.6, 4.6), colors: SUN, round: 2, light: 0.04 }).paint(ell(x, y, 3, 3), '#126c70').paint(ell(x, y, 1.6, 1.6), '#1a1650').glow(x, y, 6, '#4ae8c8', 0.35)
    }
  }),
  // A violin, and its bow
  instrument: (p) => {
    p.add({ shape: stroke([[17, 60, 2], [14, 18, 1.6]]), colors: C.night, round: 1.8, light: 0.1 })
    p.add({ shape: but(blob([[17, 54], [26, 58], [27, 68], [22, 75], [29, 83], [30, 97], [19, 106], [7, 99], [7, 84], [13, 76], [8, 70], [8, 59]]), any(ell(25, 76, 2.4, 4), ell(9.6, 77, 2, 4))), colors: ramp('#120604', '#3a140a', '#6e2a12', '#a8481c', '#d8762c', '#f8b45a', '#ffe8b0'), round: 7, light: 0.08, drop: [1, 4] })
    for (const s of [-1, 1]) p.hair([[18 + s * 5, 78], [18 + s * 4, 83], [18 + s * 6, 89]], '#1a0804')
    p.add({ shape: poly([[14, 86], [24, 86], [23, 89], [15, 89]]), colors: C.bone, round: 1, light: 0.2 })
    for (const d of [-1.6, -0.5, 0.6, 1.700]) p.hair([[14 + d * 0.7, 18], [18.6 + d, 98]], '#f8f0d8')
    p.add({ shape: any(ell(13, 13, 3.4, 3.4), ell(10, 20, 1.5, 1.2), ell(18, 24, 1.5, 1.2)), colors: C.night, round: 2.4, light: 0.16 })
    p.add({ shape: stroke([[2, 96, 1.1], [36, 30, 0.8]]), colors: C.leather, round: 1, light: 0.24, drop: [1, 3] }).hair([[4.4, 97], [37, 33]], '#ffffff')
  },
  // The mask, half of it, and the plumes that stand on it
  crown: (p, k) => {
    for (const [x1, y1, x2, y2, c] of [[60, 26, 74, 4, 0], [54, 22, 62, -2, 1], [48, 21, 48, -3, 0], [42, 22, 34, -2, 1], [36, 26, 22, 4, 0]]) p.add({ shape: stroke([[x1, y1, 2], [(x1 + x2) / 2 + (x2 - x1) * 0.1, (y1 + y2) / 2, 4.6], [x2, y2, 1.4]]), colors: c ? PEACOCK : AURORA, round: 3, light: 0.08, relief: (x, y) => Math.sin(y * 1.4 + x * 0.5) * 1.1, drop: [1, 3] })
    const mask = blob([[27, 36], [36, 33], [48, 38], [60, 33], [69, 36], [72, 30], [70, 48], [62, 59], [54, 56], [48, 61], [42, 56], [34, 59], [26, 48], [24, 30]])
    p.add({ shape: but(mask, any(...[-1, 1].map(s => poly([[CX + s * 2.6, 50], [CX + s * 6, 46.4], [CX + s * 12, 46.6], [CX + s * 14, 49.6], [CX + s * 9, 54], [CX + s * 4.600, 53.4]])))), colors: SUN, round: 4, light: 0.06, relief: (x, y) => Math.sin(Math.abs(x - 48) * 0.9 + y * 0.5) * 0.9, drop: [1, 4] })
    for (const s of [-1, 1]) { p.hair([[CX + s * 3, 44], [CX + s * 9, 41], [CX + s * 17, 44], [CX + s * 21, 40]], '#8a5414'); p.add({ shape: leaf(CX + s * 15, 41, 8, s > 0 ? -0.5 : Math.PI + 0.5, 0.3), colors: PEACOCK, round: 1.6, light: 0.2 }) }
    p.add({ shape: poly([[48, 32], [51.4, 38], [48, 45], [44.6, 38]]), colors: PEACOCK, round: 2, light: 0.4, drop: [0, 2] }).glow(48, 38, 11, k.light, 0.9)
  },
  extra: (p) => { for (const [x, y] of [[82, 86], [74, 70], [88, 66]]) sparkle(p, x, y, 2, '#fff2b0') },
}
// Skin "Voz da Aurora": the lights in the sky come down when she sings. They have not gone back up
const ENCHANTRESS_AURORA = {
  ...ENCHANTRESS, dress: INDIGO, cape: INDIGO, trim: SNOW, hair: SNOW, streak: AURORA, skin: C.ash, eye: '#8affc0', glow: true, lips: '#5a6aa0', brow: '#8ca2ba', rim: '#7affc0', light: '#5affb0', strings: '#c8ffe4', frame: SNOW, note: '#c8ffe4',
  behind: (p) => piece(p, 'halo', 'aurora', () => {
    // The curtain of light that hangs behind her
    for (const [off, colors, l] of [[0, AURORA, -0.02], [9, INDIGO, 0.16], [17, FUCHSIA, 0]]) p.add({
      shape: (x, y) => { const top = 2 + off + Math.sin(x / 9 + off) * 6 + Math.abs(x - 48) * 0.16, low = top + 30 + noise(x / 2, off, 5) * 22; return y > top && y < low && noise(x / 1.4, off, 9) > (y - top) / (low - top) * 0.8 },
      colors, flat: 0.5, shade: (x, y) => 1.5 - (y - off) / 52 + l, shadow: 0,
    })
    p.glow(30, 22, 26, '#3cd48c', 0.5).glow(70, 24, 24, '#8a5ae0', 0.4)
  }),
  // A harp of ice, whose strings are the light itself
  instrument: (p, k) => {
    for (let i = 0; i < 10; i++) { const x1 = 6 + i * 2.5, y1 = 30 + i * 0.5, x2 = 11 + i * 2, y2 = 110 - i * 5; p.hair([[x1, y1], [x2, y2]], ['#5affb0', '#8affc8', '#a0a0ff', '#e0a0ff'][i % 4]).glow((x1 + x2) / 2, (y1 + y2) / 2, 6, ['#3cd48c', '#8a5ae0'][i % 2], 0.35) }
    for (const pts of [[[2, 112], [0, 70], [3, 22], [8, 12], [9, 30], [7, 70], [9, 112]], [[3, 30], [8, 16], [14, 27], [20, 14], [24, 27], [33, 18], [33, 36], [20, 33], [10, 35]], [[3, 112], [14, 92], [25, 62], [29, 32], [35, 34], [32, 66], [20, 98], [12, 114]]]) p.add({ shape: poly(pts), colors: SNOW, round: 3, light: 0.12, relief: (x, y) => noise(x / 3, y / 5, 4) * 2, drop: [1, 3] })
    for (const [x, y] of [[8, 14], [20, 16], [33, 20]]) sparkle(p, x, y, 2.6, '#ffffff')
    p.glow(14, 62, 26, k.light, 0.5)
  },
  // A crown of icicles, and the star the sailors look for
  crown: (p, k) => {
    for (const [x, h, w] of [[27, 12, 3], [33, 18, 3.2], [40, 22, 3.4], [48, 28, 4.2], [56, 22, 3.4], [63, 18, 3.2], [69, 12, 3]]) p.add({ shape: poly([[x - w, 31 - (20 - Math.abs(x - 48)) * 0.3], [x + w, 31 - (20 - Math.abs(x - 48)) * 0.3], [x + (x - 48) * 0.16, 27 - h]]), colors: SNOW, round: 2.4, light: 0.1, drop: [1, 3] })
    p.add({ shape: stroke([[25, 35, 1.8], [36, 28.6, 2.2], [48, 26, 2.4], [60, 28.6, 2.2], [71, 35, 1.8]]), colors: k.trim, round: 2, light: 0.16, drop: [0, 3] })
    sparkle(p, 48, 24, 7, '#eafff4')
    p.glow(48, 24, 15, '#5affb0', 0.9)
  },
  extra: (p) => {
    p.stain((x, y) => p.rampAt(x, y) === SNOW && y > 62 && x > 20 && x < 78 && noise(x / 3, y / 13, 23) > 0.6, AURORA, 0.02)
    for (const [x, y] of [[20, 96], [30, 104], [66, 98], [76, 104], [70, 90], [26, 90]]) p.speck(x, y, '#ffffff').glow(x, y, 3.4, '#8affc0', 0.6)
    for (const s of [-1, 1]) p.hair([[CX + s * 9, 50], [CX + s * 14, 48], [CX + s * 17, 43]], '#8affc0').glow(CX + s * 9, 50, 9, '#5affb0', 0.5)
  },
}
// Skin "das Cinzas": the theatre caught fire in the second act. She finished the song
const ENCHANTRESS_ASHES = {
  ...ENCHANTRESS, dress: CINDER, cape: C.black, trim: EMBER, hair: C.black, streak: EMBER, skin: C.ash, eye: '#ff9a34', glow: true, lips: '#5a2018', brow: '#0c0a10', rim: '#ff8a4a', light: '#ff7a2a', strings: '#ffb060', frame: C.iron,
  behind: (p) => piece(p, 'halo', 'curtain', () => {
    // The curtain of the theatre, burning from the hem up
    for (const s of [-1, 1]) p.add({ shape: both(poly([[CX + s * 8, -2], [CX + s * 50, -2], [CX + s * 50, 84], [CX + s * 34, 80], [CX + s * 40, 50], [CX + s * 28, 20]]), (x, y) => y < 76 + noise(x / 2, 3, 5) * 12), colors: C.blood, round: 6, light: -0.06, relief: (x) => Math.sin(x * 0.9) * 2.6, shadow: 0 })
    p.stain((x, y) => p.rampAt(x, y) === C.blood && y > 48 + noise(x / 3, 2, 8) * 26, CINDER, 0)
    for (let x = 2; x < 96; x += 7) if (Math.abs(x - CX) > 27) { const y = 78 + noise(x, 3, 4) * 8, h = 12 + noise(x, 1, 6) * 12; p.paint(blob([[x, y - h], [x + 3.4, y - h * 0.3], [x + 3, y + 2], [x - 3, y + 2], [x - 3.400, y - h * 0.3]]), '#c8401a').paint(blob([[x, y - h * 0.6], [x + 1.9, y], [x - 1.9, y]]), '#ffc050').glow(x, y - h * 0.3, 12, '#ff6a1a', 0.55) }
  }),
  // A lyre of iron, with what burnt still red in it
  instrument: (p) => {
    for (const d of [-5, -2.5, 0, 2.5, 5]) p.hair([[17 + d, 42], [17 + d * 0.7, 92]], '#ffb060').glow(17 + d, 66, 5, '#ff6a1a', 0.5)
    for (const s of [-1, 1]) p.add({ shape: stroke([[17 + s * 6, 96, 3], [17 + s * 14, 80, 3], [17 + s * 12, 58, 2.6], [17 + s * 8, 44, 2.4], [17 + s * 13, 32, 2], [17 + s * 17, 34, 0.8]]), colors: C.iron, round: 2.6, light: 0.16, relief: (x, y) => noise(x / 2, y / 2, 8) * 1.6, drop: [1, 3] })
    p.add({ shape: stroke([[5, 42, 2], [29, 42, 2]]), colors: C.iron, round: 2, light: 0.2, drop: [1, 3] })
    p.add({ shape: blob([[17, 90], [26, 94], [25, 106], [17, 111], [9, 106], [8, 94]]), colors: C.iron, round: 4, light: 0.1, drop: [1, 3] })
    for (const pts of [[[5, 84], [4, 74], [7, 66]], [[30, 88], [30, 78], [28, 68]], [[12, 98], [17, 102], [22, 97]]]) p.hair(pts, '#ff7a2a').glow(pts[1][0], pts[1][1], 8, '#ff5a1a', 0.7)
  },
  crown: (p) => {
    // A rose of cloth, singed, and a veil with holes in it
    p.add({ shape: both(but(blob([[48, 10], [66, 18], [73, 40], [74, 62], [66, 56], [62, 42], [48, 36], [34, 42], [30, 56], [22, 62], [23, 40], [30, 18]]), ell(66, 46, 2, 3)), (x, y) => noise(x / 2.4, y / 2.4, 14) < 0.8), colors: C.black, round: 4, light: 0.12, relief: strands(2, 2.4, 9, 6), drop: [1, 3] })
    p.add({ shape: stroke([[28, 32, 1.4], [38, 26, 1.8], [48, 24, 2], [58, 26, 1.8], [68, 32, 1.4]]), colors: C.iron, round: 1.6, light: 0.2, drop: [0, 3] })
    for (const a of [0.3, 1.5, 2.7, 3.9, 5.1]) p.add({ shape: ell(33 + Math.cos(a) * 5, 22 + Math.sin(a) * 4.6, 4.6, 4.2), colors: CINDER, round: 3, light: 0.06, drop: [1, 2] })
    rose(p, 33, 22, 4.8, EMBER)
    p.glow(33, 22, 13, '#ff6a1a', 0.8)
  },
  extra: (p) => {
    for (const pts of [[[62, 42], [59, 49], [61, 56], [58, 61]], [[36, 66], [39, 70], [37, 75]]]) p.hair(pts, '#ff7a2a').glow(pts[1][0], pts[1][1], 5, '#ff5a1a', 0.6)
    p.stain((x, y) => p.rampAt(x, y) === CINDER && y > 86 && noise(x / 2.2, y / 4, 31) > 0.78, EMBER, 0.06)
    for (const [x, y] of [[40, 104], [72, 92], [78, 66], [84, 100], [62, 106], [88, 46], [80, 28]]) p.speck(x, y, '#ffd470').glow(x, y, 4, '#ff6a1a', 0.7)
  },
}
function encantadora(mood, k = ENCHANTRESS) {
  const p = picture()
  if (!trace.on) k.behind?.(p, k)
  // Hair down to where the portrait ends, blown to one side
  p.add({ shape: blob([[48, 17], [66, 25], [72, 48], [78, 74], [88, 92], [82, 106], [66, 104], [30, 104], [20, 96], [23, 70], [25, 44], [31, 25]]), colors: k.hair, round: 10, relief: strands(5, 1.7, 13, 11, 0.16), light: -0.16, contrast: 1.25, shadow: 0 })
  shoulders(p, { colors: k.cape, top: 89, w: 37, seed: 14 })
  neck(p, { skin: k.skin, w: 7.6 })
  // Bare collarbones, the collar of the dress up behind them
  p.add({ shape: blob([[48, 80], [58, 84], [67, 92], [62, 104], [48, 107], [34, 104], [29, 92], [38, 84]]), colors: k.skin, round: 8, light: 0.06, bumps: [[40, 92, 6, 1.2, 1.4], [56, 92, 6, 1.2, 1.4]], shadow: 0.3 })
  for (const s of [-1, 1]) p.add({ shape: blob([[CX + s * 13, 90], [CX + s * 16, 72], [CX + s * 26, 62], [CX + s * 27, 78], [CX + s * 30, 92], [CX + s * 22, 104]]), colors: k.cape, round: 4, light: 0.02, relief: strands(1.6, 2, 9, 5), drop: [1, 4] })
  p.add({ shape: poly([[48, 101], [64, 94], [84, 102], [84, 114], [12, 114], [12, 102], [32, 94]]), colors: k.dress, round: 6, light: 0.06, relief: strands(2, 2.4, 9, 9), drop: [1, 3] })
  p.add({ shape: stroke([[14, 101, 1.4], [32, 93.6, 1.6], [48, 100.6, 1.7], [64, 93.6, 1.6], [82, 101, 1.4]]), colors: k.trim, round: 1.5, light: 0.14, drop: [0, 2] })
  // A ribbon round the neck, with a stone of her colour
  p.add({ shape: stroke([[39.4, 82, 1.6], [48, 84.6, 1.8], [56.6, 82, 1.6]]), colors: k.choker || C.night, round: 1.6, light: 0.1, drop: [0, 2] }).paint(ell(48, 85, 1.7, 1.9), k.light).glow(48, 85, 5, k.light, 0.6)
  face(p, { mood, fair: true, w: 15, jaw: 9, chin: 75, skin: k.skin, eyes: { color: k.eye, glow: k.glow || mood === 'angry' }, brow: k.brow, thick: 1.2, soft: true, gaunt: 0, nose: 0.55, lips: k.lips })
  // The locks in front, one of them the colour of her music
  p.add({ shape: blob([[50, 21], [62, 25], [67, 40], [68, 56], [74, 78], [82, 96], [74, 104], [66, 90], [63, 70], [62.5, 50], [58, 36], [48, 29]]), colors: k.hair, round: 5, relief: strands(4, 1.5, 12, 4, 0.1), contrast: 1.2, drop: [1, 3] })
  p.add({ shape: blob([[50, 21], [38, 24], [30, 34], [28, 52], [27, 72], [20, 92], [28, 102], [33, 88], [34, 68], [33.5, 50], [37, 37], [48, 29]]), colors: k.hair, round: 5, relief: strands(4, 1.5, 12, 8, -0.1), contrast: 1.2, drop: [1, 3] })
  p.add({ shape: stroke([[56, 27, 1.2], [63, 40, 1.9], [65, 58, 1.8], [70, 78, 1.8], [77, 98, 1]]), colors: k.streak, round: 2, light: 0.1, relief: strands(1.4, 1, 6, 3) })
  for (const s of [-1, 1]) p.add({ shape: ell(CX + s * 15.5, 62, 1.5, 2.4), colors: k.trim, round: 1.4, light: 0.24 }).glow(CX + s * 15.5, 62, 4, k.light, 0.4)
  // A pendant: a tuning fork
  p.hair([[37, 88], [42, 93], [48, 96], [54, 93], [59, 88]], '#e8c870')
  p.add({ shape: any(stroke([[48, 106, 1], [48, 101, 1]]), stroke([[46, 94.500, 0.9], [46, 100, 1], [48, 102, 1], [50, 100, 1], [50, 94.5, 0.9]])), colors: k.trim, round: 1.2, light: 0.24, drop: [1, 2] })
  if (!trace.on) k.instrument(p, k)
  shade(p, 27, 8, 0.2)
  k.crown(p, k)
  k.extra?.(p, k)
  return p.candle(50, 50, 38).rim(k.rim)
}

const MOODS = ['calm', 'smug', 'happy', 'angry', 'surprised']
/** The colours of the skins, for the rest of their bodies (lower.mjs). */
export const HEROINE_KITS = {
  sacerdotisa: PRIESTESS, 'sacerdotisa-rosas': PRIESTESS_ROSES, 'sacerdotisa-mares': PRIESTESS_TIDES, 'sacerdotisa-cinzas': PRIESTESS_ASHES,
  encantadora: ENCHANTRESS, 'encantadora-baile': ENCHANTRESS_BALL, 'encantadora-aurora': ENCHANTRESS_AURORA, 'encantadora-cinzas': ENCHANTRESS_ASHES,
}
export const HEROINES = Object.fromEntries(Object.entries(HEROINE_KITS).map(([who, kit]) => [who, [(mood) => (who.startsWith('s') ? sacerdotisa : encantadora)(mood, kit), MOODS]]))
