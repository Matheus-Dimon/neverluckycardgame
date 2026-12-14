import { Picture } from './engine.mjs'
import { C, any, blob, both, but, ears, ell, face, hood, mirror, neck, noise, poly, ramp, shade, shoulders, skull, strands, stroke } from './faces.mjs'

/* The rivals of the Challenge mode, the same size as the portraits of the Story. They only have one mood: hungry. */

const W = 96, H = 112, CX = 48
const picture = () => new Picture(W, H)
const SCALE = ramp('#060609', '#11111a', '#1f2030', '#33344a', '#4f5068', '#787a90')
const SERPENT = ramp('#060a0a', '#0f1f1d', '#1d3a33', '#31594a', '#4f7f62', '#86ac7c', '#c6d89c')
const GUM = ramp('#12060b', '#3a1019', '#6b1d25', '#9a3a37')
const rows = (w, h, deep = 1.6) => (x, y) => {
  const r = Math.floor(y / h)
  return Math.sin((((x + (r % 2) * (w / 2)) % w) / w) * Math.PI) * deep * (1 - (y % h) / h * 0.7)
}
const horn = (p, s, points, colors = C.bone) => p.add({
  shape: stroke(points.map(([x, y, r]) => [CX + s * x, y, r])), colors, round: 5, relief: (x, y) => ((y + x * 0.4) % 4 < 1 ? -1.2 : 0),
})
const fang = (p, x, y, w, h) => p.add({ shape: poly([[x - w, y], [x + w, y], [x, y + h]]), colors: C.bone, round: 2, light: 0.12, shadow: 0.4, drop: [1, 1] })
const ember = (p, x, y, r, color) => p.paint(ell(x, y, r, r * 0.7), color).dot(x, y, '#fffbe0').glow(x, y, r * 4.5, color, 0.85)

function skeleton() {
  const p = picture()
  shoulders(p, { colors: C.leather, top: 88, w: 40, seed: 5 })
  p.add({ shape: mirror(blob([[46, 110], [40, 96], [24, 86], [10, 94], [8, 112]]), CX), colors: C.leather, round: 6, relief: strands(3, 3, 8, 5) })
  for (const y of [82, 88, 94, 100]) p.add({ shape: ell(CX, y, 5.4, 3), colors: C.bone, round: 3, light: -0.18 })
  skull(p, { cy: 50, lights: '#ff8a3c' })
  // A helmet that did not help
  p.add({ shape: but(blob([[48, 14], [64, 20], [71, 36], [70, 46], [26, 46], [25, 36], [32, 20]]), poly([[60, 10], [72, 14], [64, 30], [58, 24]])), colors: C.iron, round: 8, light: 0.06, relief: (x, y) => noise(x / 2, y / 2, 4) * 1.6, drop: [1, 5] })
  p.add({ shape: poly([[24, 41], [72, 41], [72, 46], [24, 46]]), colors: C.iron, round: 3, light: 0.1 })
  p.add({ shape: stroke([[78, 108, 2.2], [84, 24, 1.8]]), colors: C.leather, round: 2 }).add({ shape: poly([[80, 26], [90, 27], [86, 4]]), colors: C.iron, round: 3, light: 0.15 })
  return p.candle(48, 48, 36).rim('#5c7ea3')
}

function zombies() {
  const p = picture()
  for (const [x, y, flip] of [[20, 46, -1], [77, 42, 1]]) {
    p.add({ shape: blob([[x - 20, 112], [x - 18, y + 34], [x, y + 24], [x + 18, y + 34], [x + 20, 112]]), colors: C.night, round: 8, relief: strands(3, 3, 10, 5) })
    face(p, { cx: x, cy: y, top: y - 23, chin: y + 25, w: 15, jaw: 9, skin: C.rot, mood: flip > 0 ? 'surprised' : 'sad', eyes: { blind: true }, brow: null, age: 1, gaunt: 1.5 })
  }
  p.darken(() => true, 0.5)
  shoulders(p, { colors: C.leather, top: 90, w: 38, seed: 4 })
  neck(p, { skin: C.rot, top: 72 })
  ears(p, { skin: C.rot, cy: 56 })
  face(p, { cy: 56, top: 28, chin: 84, w: 18, jaw: 12, skin: C.rot, mood: 'calm', eyes: { color: '#e6e08a', glow: true }, brow: '#17221d', age: 1.3, gaunt: 1.8, nose: 0.5, tired: 1 })
  // Half a jaw, the other half is on leave
  p.paint(blob([[38, 70], [56, 71], [60, 76], [52, 82], [40, 80]]), '#1a070b')
  for (let x = 40; x <= 57; x += 3) p.add({ shape: poly([[x - 1.2, 70], [x + 1.2, 70], [x, 75 + (x % 2)]]), colors: C.bone, round: 1, shadow: 0 })
  p.stain(blob([[56, 32], [66, 42], [64, 52], [56, 46]]), C.blood, 0).path([[33, 44], [39, 50], [36, 64], [40, 69]], '#17221d')
  for (const y of [50, 56, 62]) p.line(33, y, 40, y - 1, '#17221d')
  p.add({ shape: any(...[[36, 30, 30, 17], [44, 27, 42, 13], [55, 28, 60, 16]].map(([a, b, c, d]) => stroke([[a, b, 3], [c, d, 0.6]]))), colors: C.black, round: 2 })
  p.add({ shape: any(stroke([[14, 112, 6], [12, 92, 4.5]]), ...[[4, 80], [10, 76], [16, 77], [21, 83]].map(([x, y]) => stroke([[12, 92, 3], [x, y, 1.4]]))), colors: C.rot, round: 4, light: 0.06 })
  return p.candle(48, 56, 36).rim('#5f7f5a')
}

function spider() {
  const p = picture()
  for (const s of [-1, 1]) for (const [a, b, c, d] of [[24, 40, 44, 78], [32, 26, 47, 60], [36, 12, 45, 40], [26, 60, 38, 108]]) {
    p.add({ shape: stroke([[CX + s * 10, 78, 4], [CX + s * a, b, 2.8], [CX + s * c, d, 1]]), colors: C.black, round: 3, light: 0.06, relief: (x, y) => noise(x, y, 3) * 1.4 })
  }
  p.add({ shape: blob([[48, 78], [74, 88], [80, 118], [16, 118], [22, 88]]), colors: C.black, round: 12, relief: strands(3, 2, 4, 6) })
  p.paint(poly([[43, 98], [53, 98], [48, 105]]), '#a3222c').paint(poly([[48, 103], [53, 111], [43, 111]]), '#a3222c')
  neck(p, { skin: C.corpse, w: 6 })
  face(p, { skin: C.corpse, w: 16, jaw: 8, chin: 78, mood: 'smug', eyes: { black: true, color: '#c23040', glow: true }, brow: '#1d1a27', thick: 1, gaunt: 1.2, nose: 0.7, lips: '#5a1430', soft: true, tired: 1 })
  // Four eyes were not enough to see how many eyes she has
  for (const [x, y, r] of [[43, 38, 2], [53, 38, 2], [38, 41, 1.4], [58, 41, 1.4], [48, 33, 1.5]]) ember(p, x, y, r, '#e0384a')
  for (const s of [-1, 1]) fang(p, CX + s * 3.4, 69, 1.5, 7)
  p.add({ shape: any(blob([[48, 12], [63, 18], [70, 36], [72, 66], [66, 84], [63, 58], [60, 38], [48, 29], [36, 38], [33, 58], [30, 84], [24, 66], [26, 36], [33, 18]])), colors: C.black, round: 6, relief: strands(5, 2, 14, 4), light: -0.04, drop: [2, 3] })
  for (const [x, dx, h] of [[34, -5, 14], [41, -2, 18], [48, 0, 13], [55, 2, 18], [62, 5, 14]]) p.add({ shape: stroke([[x, 22, 2.4], [x + dx, 22 - h, 0.6]]), colors: C.gold, round: 2, light: -0.06 })
  p.add({ shape: both(ell(CX, 26, 21, 5), (x, y) => y > 24), colors: C.gold, round: 2 })
  return p.candle().rim('#7a5a8c')
}

function orc() {
  const p = picture()
  shoulders(p, { colors: C.leather, top: 80, w: 46, seed: 3 })
  for (const s of [-1, 1]) {
    p.add({ shape: ell(CX + s * 36, 96, 17, 14), colors: C.iron, round: 9, light: 0.02 })
    for (const [x, y, dx] of [[26, 88, 0], [36, 83, 4], [44, 90, 9]]) p.add({ shape: stroke([[CX + s * x, y, 3], [CX + s * (x + dx), y - 12, 0.6]]), colors: C.bone, round: 3 })
  }
  neck(p, { skin: C.orc, w: 14, top: 62 })
  for (const s of [-1, 1]) p.add({ shape: poly([[CX + s * 17, 46], [CX + s * 37, 36], [CX + s * 19, 60]]), colors: C.orc, round: 4, bumps: [[CX + s * 24, 48, 6, 3, -2]] })
  face(p, { skin: C.orc, w: 20, jaw: 17, chin: 81, top: 22, cy: 49, mood: 'angry', eyes: { color: '#ff6a2c', glow: true }, brow: '#13211c', thick: 3, age: 0.8, gaunt: 0.3, nose: 1.9 })
  p.add({ shape: ell(CX, 66, 11, 3), colors: GUM, flat: 0.15, shadow: 0 })
  for (const s of [-1, 1]) p.add({ shape: stroke([[CX + s * 9, 70, 3.2], [CX + s * 12, 62, 2.4], [CX + s * 11, 53, 0.7]]), colors: C.bone, round: 3, light: 0.05 })
  for (const x of [43, 48, 53]) fang(p, x, 64, 1.4, 4)
  p.add({ shape: but(ell(CX, 62, 4, 3.4), ell(CX, 61, 2.6, 2.2)), colors: C.gold, round: 1, shadow: 0 })
  p.path([[34, 34], [40, 44], [38, 58]], '#a9bb75').path([[35, 34], [41, 44], [39, 58]], '#13211c')
  p.add({ shape: any(blob([[42, 26], [40, 14], [46, 4], [52, 4], [58, 14], [54, 26]]), stroke([[50, 8, 4], [66, 12, 2], [72, 26, 0.8]])), colors: C.black, round: 5, relief: strands(4, 1.8, 8, 7) })
  p.stain(poly([[30, 52], [40, 54], [40, 57], [31, 56]]), C.blood, 0.05).stain(poly([[66, 52], [56, 54], [56, 57], [65, 56]]), C.blood, 0.05)
  return p.candle(48, 48, 38).rim('#7a8a4a')
}

function vampire() {
  const p = picture()
  shoulders(p, { colors: C.night, top: 86, w: 41, seed: 8 })
  p.add({ shape: mirror(blob([[44, 112], [34, 88], [30, 62], [16, 42], [8, 66], [12, 100], [24, 114]]), CX), colors: C.blood, round: 7, relief: strands(2.4, 4, 20, 6, 0.2), light: -0.08, shadow: 0 })
  p.add({ shape: mirror(stroke([[30, 64, 1.4], [16, 42, 1.4], [8, 66, 1.4], [12, 100, 1.4]]), CX), colors: C.night, round: 2, light: 0.1, shadow: 0 })
  neck(p, { skin: C.corpse, w: 7 })
  for (const s of [-1, 1]) p.add({ shape: poly([[CX + s * 15, 46], [CX + s * 25, 34], [CX + s * 18, 60]]), colors: C.corpse, round: 3 })
  face(p, { skin: C.corpse, w: 16, jaw: 8.5, chin: 78, mood: 'smug', eyes: { color: '#e0283a', glow: true }, brow: '#100e17', thick: 2, age: 0.5, gaunt: 1.3, nose: 1.2, lips: '#6b1d25', tired: 0.8 })
  for (const x of [44, 52]) fang(p, x, 68, 1.4, 5)
  p.path([[52, 73], [52, 78], [53, 82]], '#a3222c').dot(53, 84, '#a3222c')
  p.add({ shape: blob([[48, 44], [42, 33], [33, 36], [30, 50], [27, 40], [31, 20], [44, 13], [58, 14], [67, 24], [69, 42], [66, 50], [63, 36], [54, 33]]), colors: C.black, round: 7, relief: strands(4, 2, 16, 3, 0.4), contrast: 1.3, drop: [1, 3] })
  p.add({ shape: ell(CX, 98, 5, 6), colors: C.gold, round: 3 }).paint(ell(CX, 98, 2.8, 3.6), '#8f1c2a').dot(47, 96, '#ffb0a0')
  return p.candle(48, 50, 36).rim('#8a4a58')
}

function necromancer() {
  const p = picture()
  hood(p, { colors: C.violet, back: true, w: 31 })
  shoulders(p, { colors: C.violet, top: 84, w: 43, seed: 10 })
  face(p, { skin: C.ash, w: 16, jaw: 8, chin: 78, mood: 'angry', eyes: { color: '#6af0b0', glow: true }, brow: '#25222f', age: 1.3, gaunt: 1.7, nose: 1.2, tired: 1 })
  p.add({ shape: blob([[38, 70], [48, 74], [58, 70], [56, 88], [49, 108], [42, 92]]), colors: C.grey, round: 5, relief: strands(4, 1.8, 12, 5) })
  hood(p, { colors: C.violet, top: 6, w: 30, opening: [18, 26], peak: 4 })
  shade(p, 26, 16, 0.4)
  skull(p, { cx: 48, cy: 17, scale: 0.36, jaw: false, cracks: false })
  for (const s of [-1, 1]) p.add({ shape: stroke([[CX + s * 7, 16, 2], [CX + s * 17, 10, 1.6], [CX + s * 19, 0, 0.6]]), colors: C.bone, round: 2 })
  // The staff and its smoke
  p.add({ shape: stroke([[80, 114, 2.4], [79, 52, 2]]), colors: C.leather, round: 2, relief: strands(2, 2, 5, 3) })
  skull(p, { cx: 79, cy: 40, scale: 0.55, lights: '#6af0b0', cracks: false })
  for (let i = 0; i < 26; i++) {
    const t = i / 26
    p.dot(79 + Math.sin(i * 0.7) * (2 + t * 7), 25 - t * 24, i % 3 ? '#2f7a5c' : '#8ff0c4')
  }
  return p.candle(46, 50, 38).rim('#5a8c7a')
}

function golem() {
  const p = picture()
  const rock = (points, light = 0, round = 7) => p.add({ shape: poly(points), colors: C.stone, round, light, relief: (x, y) => noise(x / 4, y / 4, 6) * 4 + noise(x / 1.6, y / 1.6, 2) * 1.2, shadow: 0.7 })
  rock([[-4, 112], [-2, 84], [14, 70], [34, 76], [38, 112]], -0.1)
  rock([[58, 112], [62, 74], [82, 68], [98, 84], [100, 112]], -0.14)
  rock([[26, 114], [30, 84], [48, 78], [68, 84], [72, 114]], -0.06)
  rock([[24, 26], [38, 12], [62, 13], [74, 28], [76, 58], [66, 82], [30, 82], [20, 58]], 0.03, 10)
  // A forehead that has stopped many arguments
  rock([[20, 36], [34, 30], [62, 30], [77, 37], [74, 46], [56, 44], [48, 49], [40, 44], [22, 46]], 0.08, 5)
  rock([[43, 46], [53, 46], [57, 62], [39, 62]], 0.06, 5)
  for (const s of [-1, 1]) p.paint(poly([[CX + s * 8, 46], [CX + s * 23, 46], [CX + s * 20, 54], [CX + s * 10, 54]]), '#08070b') && ember(p, CX + s * 15, 50, 2.6, '#ffa23c')
  p.paint(poly([[32, 67], [64, 67], [62, 74], [34, 74]]), '#0a080c')
  for (let x = 35; x < 62; x += 5) rock([[x, 66], [x + 4, 66], [x + 4, 71], [x, 71]], 0.05, 2)
  for (const path of [[[30, 18], [35, 24], [32, 31]], [[66, 62], [62, 70], [66, 80]], [[12, 78], [18, 90], [12, 104]], [[84, 76], [80, 90], [88, 106]], [[48, 86], [44, 96], [51, 110]]]) {
    p.path(path, '#e8802e')
    const [x, y] = path[1]
    p.glow(x, y, 11, '#e8702a', 0.6)
  }
  for (const [x, y, rx, ry] of [[30, 16, 12, 5], [10, 76, 12, 5], [84, 72, 12, 4], [62, 14, 8, 3]]) p.stain((a, b) => ell(x, y, rx, ry)(a, b) && noise(a / 2, b / 2, 3) > 0.35, C.moss, 0.06)
  return p.candle(48, 46, 42).rim('#6f7f8a')
}

// A head of serpent, seen from the side. s: where it looks
function serpent(p, x, y, s, size, eye) {
  const X = (v) => x + s * v * size, Y = (v) => y + v * size
  p.add({ shape: poly([[X(4), Y(4)], [X(27), Y(7)], [X(22), Y(13)], [X(6), Y(13)], [X(-4), Y(8)]]), colors: SERPENT, round: 4 * size, light: -0.16, relief: rows(4, 3) })
  p.paint(poly([[X(6), Y(3)], [X(26), Y(2)], [X(25), Y(8)], [X(8), Y(7)]]), '#4a1019')
  p.add({ shape: blob([[X(-12), Y(-4)], [X(-4), Y(-12)], [X(8), Y(-12)], [X(18), Y(-6)], [X(29), Y(-3)], [X(29), Y(3)], [X(14), Y(4)], [X(0), Y(8)], [X(-10), Y(6)]]), colors: SERPENT, round: 8 * size, relief: rows(4, 3), bumps: [[X(6), Y(-8), 6 * size, 3 * size, 2]] })
  for (const v of [13, 18, 24]) fang(p, X(v), Y(2), 1.2 * size + 0.3, 5 * size)
  for (const [a, b] of [[-12, -20], [-5, -24], [2, -20]]) p.add({ shape: stroke([[X(a + 10), Y(-8), 2 * size], [X(a), Y(b), 0.5]]), colors: C.bone, round: 2 })
  ember(p, X(8), Y(-5), 2 * size, eye)
}
function hydra() {
  const p = picture()
  const necks = (points, light) => p.add({ shape: stroke(points), colors: SERPENT, round: 9, relief: rows(5, 4, 2), light })
  necks([[44, 114, 12], [22, 84, 8], [16, 56, 6.5], [26, 34, 6]], -0.22)
  serpent(p, 26, 24, 1, 0.8, '#f0c040')
  necks([[60, 114, 12], [80, 86, 8], [84, 62, 7], [74, 46, 6]], -0.22)
  serpent(p, 74, 38, -1, 0.85, '#f0c040')
  p.darken(() => true, 0.75)
  necks([[48, 118, 18], [40, 100, 14], [42, 84, 11], [52, 74, 9]], -0.04)
  serpent(p, 50, 66, -1, 1.35, '#ff6a2c')
  p.path([[12, 72], [6, 74], [2, 71]], '#a3222c').path([[6, 74], [2, 78]], '#a3222c')
  return p.candle(44, 60, 42).rim('#5a9a84')
}

function dragon() {
  const p = picture()
  for (const s of [-1, 1]) {
    p.add({ shape: poly([[CX + s * 10, 96], [CX + s * 30, 30], [CX + s * 47, 8], [CX + s * 46, 46], [CX + s * 50, 64], [CX + s * 44, 112]]), colors: C.blood, round: 6, light: -0.3, relief: strands(2, 4, 20, 5), shadow: 0 })
    for (const [x, y] of [[47, 8], [46, 46], [44, 100]]) p.add({ shape: stroke([[CX + s * 14, 92, 2.4], [CX + s * x, y, 1]]), colors: SCALE, round: 2, light: -0.06, shadow: 0 })
  }
  p.add({ shape: blob([[34, 120], [32, 94], [38, 70], [58, 70], [64, 94], [62, 120]]), colors: SCALE, round: 10, relief: rows(7, 5, 2.4), light: -0.1 })
  for (const s of [-1, 1]) {
    horn(p, s, [[12, 36, 5], [24, 24, 4], [28, 8, 2.4], [22, -4, 0.8]])
    horn(p, s, [[17, 50, 3], [28, 46, 2], [35, 38, 0.6]])
    horn(p, s, [[15, 58, 2.4], [25, 60, 1.4], [31, 56, 0.5]])
  }
  p.add({ shape: blob([[48, 24], [62, 30], [68, 44], [62, 58], [60, 74], [56, 88], [40, 88], [36, 74], [34, 58], [28, 44], [34, 30]]), colors: SCALE, round: 11, relief: rows(5, 4, 1.4), light: 0.04, bumps: [[CX, 54, 4, 22, 3], [40, 45, 7, 3, 3], [56, 45, 7, 3, 3], [43, 78, 3, 3, 2.4], [53, 78, 3, 3, 2.4]] })
  for (const s of [-1, 1]) {
    p.paint(poly([[CX + s * 4, 51], [CX + s * 15, 45], [CX + s * 14, 51], [CX + s * 7, 54]]), '#1a0806')
    ember(p, CX + s * 10, 50, 2.4, '#ff7a24')
    p.paint(ell(CX + s * 5, 78, 1.6, 1.2), '#ff7a24').glow(CX + s * 5, 78, 7, '#ff5a14', 0.6)
  }
  p.paint(poly([[37, 84], [59, 84], [55, 95], [41, 95]]), '#f08a2c').paint(poly([[42, 86], [54, 86], [52, 93], [44, 93]]), '#ffe08a').glow(CX, 92, 30, '#ff6a1c', 0.8)
  for (const x of [39, 44, 52, 57]) fang(p, x, 83, 1.7, 6)
  for (let y = 26; y < 70; y += 8) p.add({ shape: poly([[46, y + 5], [50, y + 5], [48, y - 4]]), colors: C.bone, round: 2, light: -0.14 })
  return p.candle(48, 58, 40).rim('#8a5a4a')
}

function lich() {
  const p = picture()
  hood(p, { colors: C.blue, back: true, w: 32, top: 14 })
  shoulders(p, { colors: C.night, top: 86, w: 44, seed: 13 })
  for (const s of [-1, 1]) {
    p.add({ shape: blob([[CX + s * 18, 92], [CX + s * 34, 80], [CX + s * 50, 92], [CX + s * 50, 112], [CX + s * 24, 112]]), colors: C.steel, round: 8, light: -0.12 })
    for (const [x, h] of [[26, 14], [36, 22], [45, 16]]) p.add({ shape: poly([[CX + s * (x - 3), 88], [CX + s * (x + 3), 88], [CX + s * (x + 3), 88 - h]]), colors: C.steel, round: 2 })
  }
  for (const y of [84, 91, 98]) p.add({ shape: ell(CX, y, 5.4, 3), colors: C.corpse, round: 3, light: -0.18 })
  skull(p, { cy: 52, colors: C.corpse, lights: '#5ad0ff' })
  p.add({ shape: mirror(blob([[30, 30], [34, 40], [30, 60], [31, 84], [22, 100], [18, 70], [21, 40]]), CX), colors: C.white, round: 4, relief: strands(5, 1.8, 12, 4), light: -0.14 })
  // A crown that nobody dared to inherit
  const spikes = [[27, 18, -4], [37, 24, -2], [48, 30, 0], [59, 24, 2], [69, 18, 4]].map(([x, h, dx]) => poly([[x - 4.5, 34], [x + 4.5, 34], [x + dx, 34 - h]]))
  p.add({ shape: any(...spikes, poly([[23, 30], [73, 30], [71, 40], [25, 40]])), colors: C.steel, round: 4, light: 0.06, drop: [1, 5] })
  for (const x of [33, 48, 63]) p.paint(ell(x, 35, 2, 2.6), '#2aa0e0').dot(x - 0.5, 34, '#dff6ff').glow(x, 35, 9, '#2a90e0', 0.6)
  p.add({ shape: ell(CX, 108, 8, 7), colors: C.blue, round: 5 })
  ember(p, CX, 107, 3, '#5ad0ff')
  return p.candle(48, 52, 38).rim('#5aa0c8')
}

export const MONSTERS = { esqueleto: skeleton, zumbis: zombies, aranha: spider, orc, vampiro: vampire, necromante: necromancer, golem, hidra: hydra, dragao: dragon, lich }
