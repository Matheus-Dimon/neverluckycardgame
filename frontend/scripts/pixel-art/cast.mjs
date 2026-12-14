import { Picture } from './engine.mjs'
import { C, any, blob, both, but, ears, ell, face, hood, mirror, neck, noise, poly, ramp, shade, shoulders, skull, strands, stroke } from './faces.mjs'

/* The characters of the Story. Each one draws a portrait for a mood. */

export const W = 96
export const H = 112
const CX = 48
const picture = () => new Picture(W, H)

const TALKS = ['calm', 'happy', 'sad', 'angry', 'surprised']

function john(mood) {
  const p = picture()
  hood(p, { colors: C.night, top: 34, w: 30, cy: 70, back: true })
  shoulders(p, { colors: C.blue, top: 85, w: 38, seed: 8 })
  neck(p, {})
  // The collar of a cloak that has seen better days
  p.add({ shape: mirror(blob([[46, 98], [38, 88], [26, 78], [17, 86], [22, 104], [40, 110]]), CX), colors: C.night, round: 7, relief: strands(2.4, 3, 9, 6, 0.6) })
  p.add({ shape: ell(CX, 100, 4, 4), colors: C.iron, round: 3 }).dot(47, 99, '#8d97a0')
  ears(p, {})
  face(p, { mood, w: 16.5, jaw: 9.5, chin: 75, eyes: { color: '#6fa3c7' }, brow: '#15111b', gaunt: 0.75, tired: 0.8, soft: true })
  // A scar that the family cat left; the cat was fine
  p.path([[58, 41], [60, 46], [59, 55], [61, 59]], '#7d3f3c').path([[59, 42], [61, 46], [60, 55]], '#c08a74')
  const hair = any(
    blob([[48, 13], [62, 16], [69, 28], [69, 44], [66, 52], [63, 40], [60, 35], [57, 43], [53, 34], [49, 44], [44, 33], [39, 46], [36, 36], [33, 44], [31, 56], [27, 44], [27, 28], [35, 16]]),
    stroke([[50, 16, 3], [56, 8, 1]]), stroke([[40, 17, 3], [33, 10, 1]]), stroke([[64, 24, 3], [73, 22, 0.6]]), stroke([[30, 30, 3], [22, 29, 0.6]]), stroke([[66, 40, 2.5], [71, 50, 0.6]]),
  )
  p.add({ shape: hair, colors: C.black, round: 6, relief: strands(5, 2, 10, 3, 0.25), contrast: 1.35, light: -0.16, drop: [2, 4] })
  return p.candle().rim('#5c7ea3')
}

function james(mood) {
  const p = picture()
  shoulders(p, { colors: C.leather, top: 84, w: 43, seed: 2 })
  neck(p, { skin: C.tan, w: 9 })
  p.add({ shape: mirror(blob([[48, 96], [38, 84], [24, 80], [8, 90], [6, 104], [30, 102]]), CX), colors: C.fur, round: 8, relief: (x, y) => noise(x / 1.7, y / 3, 12) * 4, contrast: 1.2 })
  p.add({ shape: mirror(blob([[30, 30], [26, 44], [26, 64], [31, 74], [34, 58], [33, 36]]), CX), colors: C.grey, round: 5, relief: strands(3, 2, 9, 4), light: -0.1 })
  ears(p, { skin: C.tan })
  face(p, { mood, skin: C.tan, w: 17.5, jaw: 13, chin: 77, eyes: { color: '#8d9a6a', hidden: 1 }, brow: '#5b5a5f', age: 0.9, gaunt: 0.8, nose: 1.25, tired: 0.6 })
  const beard = blob([[31, 58], [35, 66], [41, 65], [48, 64], [55, 65], [61, 66], [65, 58], [64, 74], [58, 85], [48, 92], [38, 85], [32, 74]])
  p.add({ shape: but(beard, ell(CX, 68.5, 6.5, 1.8)), colors: C.grey, round: 7, relief: strands(4, 1.6, 8, 8), light: -0.04, contrast: 1.15, drop: [1, 2] })
  if (mood === 'happy') p.path([[42, 67], [45, 69], [51, 69], [54, 67]], '#b8a88c')
  if (mood === 'surprised') p.paint(ell(CX, 70, 3.5, 3), '#12070b')
  if (mood === 'angry') p.path([[43, 69], [48, 67], [53, 69]], '#12070b')
  // Receding hair, tied at the back, and the patch over the eye he bet (and lost)
  p.add({ shape: blob([[30, 44], [29, 28], [38, 18], [50, 16], [62, 22], [67, 34], [66, 46], [62, 34], [52, 25], [42, 26], [34, 34]]), colors: C.grey, round: 5, relief: strands(3.4, 2, 10, 5, -0.5) })
  p.path([[33, 33], [44, 39], [55, 46]], '#0d0a10').path([[60, 44], [66, 40]], '#0d0a10')
  p.add({ shape: blob([[50, 45], [61, 44], [62, 51], [56, 56], [50, 51]]), colors: C.leather, round: 4, light: -0.12, drop: [1, 1] })
  return p.candle().rim('#54718c')
}

function bia(mood) {
  const p = picture()
  shoulders(p, { colors: C.moss, top: 86, w: 37, seed: 4 })
  // Hair down to the shoulders, behind
  p.add({ shape: blob([[48, 18], [66, 26], [71, 48], [72, 76], [67, 96], [57, 90], [39, 90], [29, 97], [24, 76], [25, 48], [30, 26]]), colors: C.red, round: 8, relief: strands(5, 2.4, 14, 5), light: -0.18, contrast: 1.2 })
  neck(p, { w: 6.5 })
  face(p, { mood, w: 15.5, jaw: 8.5, chin: 74, eyes: { color: '#74b06a' }, brow: '#5a1f18', thick: 1, gaunt: 0.25, nose: 0.8, soft: true, lips: '#7a3030' })
  p.add({ shape: mirror(blob([[47, 100], [40, 90], [27, 84], [18, 93], [28, 106], [44, 112]]), CX), colors: C.moss, round: 6, relief: strands(2, 3, 9, 3, 0.5) })
  p.add({ shape: any(blob([[48, 14], [60, 17], [67, 29], [68, 50], [66, 68], [62, 54], [61, 38], [52, 27], [42, 33], [36, 42], [34, 56], [30, 70], [28, 50], [29, 28], [37, 17]])), colors: C.red, round: 6, relief: strands(5, 2.2, 13, 9, 0.2), contrast: 1.25, drop: [2, 3] })
  // Her raven, who has an opinion about everything
  p.add({ shape: any(blob([[80, 70], [87, 73], [89, 84], [86, 98], [78, 102], [72, 92], [74, 78]]), blob([[74, 62], [81, 58], [88, 62], [88, 72], [80, 76], [74, 71]])), colors: C.night, round: 6, relief: strands(2.6, 2, 5, 6, 0.4), light: 0.05, contrast: 1.2 })
  p.add({ shape: poly([[75, 64], [64, 69], [75, 71]]), colors: C.iron, round: 3, light: 0.08 })
  p.dot(79, 65, mood === 'angry' ? '#ff5a3c' : '#e6c25a').dot(80, 65, '#0a0810')
  return p.candle().rim('#56798c')
}

// The cousin: everything he touches turns to gold, himself included
function teo(mood) {
  const p = picture()
  shoulders(p, { colors: C.blood, top: 83, w: 42, seed: 3 })
  neck(p, {})
  p.add({ shape: mirror(blob([[48, 104], [40, 88], [28, 78], [12, 86], [8, 102], [30, 108]]), CX), colors: C.white, round: 8, relief: (x, y) => noise(x / 2, y / 3, 4) * 4, light: -0.14 })
  ears(p, {})
  face(p, { mood, w: 16.5, jaw: 11, chin: 76, eyes: { color: '#c9a13b' }, brow: '#6d4a20', gaunt: 0.2, nose: 0.95, soft: true })
  p.add({ shape: blob([[48, 12], [63, 16], [70, 30], [69, 52], [66, 60], [64, 42], [58, 30], [46, 27], [37, 34], [32, 44], [30, 60], [27, 48], [27, 30], [34, 17]]), colors: C.blond, round: 7, relief: strands(4, 2.2, 14, 7, 0.5), contrast: 1.15 })
  p.add({ shape: both(any(ell(CX, 33, 22, 7)), but(() => true, ell(CX, 29, 21, 6))), colors: C.gold, round: 2, light: 0.08 })
  p.add({ shape: ell(CX, 101, 8, 8), colors: C.gold, round: 4, light: 0.05, bumps: [[CX, 101, 4, 4, 1.5]] }).paint(any(ell(45.5, 100, 1.3, 1.6), ell(50.5, 100, 1.3, 1.6)), '#2a140e').line(46, 104, 50, 104, '#2a140e')
  return p.candle().rim('#7f6a4a')
}

// Dice carved from the previous owners
function duda(mood) {
  const p = picture()
  shoulders(p, { colors: C.night, top: 86, w: 39, seed: 6 })
  p.add({ shape: blob([[48, 18], [67, 26], [72, 50], [70, 80], [66, 104], [54, 92], [42, 92], [30, 104], [26, 80], [24, 50], [29, 26]]), colors: C.white, round: 8, relief: strands(5, 2.6, 15, 4), light: -0.22, contrast: 1.2 })
  neck(p, { skin: C.ash, w: 6.5 })
  for (let i = 0; i < 7; i++) p.add({ shape: ell(33 + i * 5, 91 + Math.sin((i / 6) * Math.PI) * 7, 2.6, 3), colors: C.bone, round: 2 }).dot(33 + i * 5, 91 + Math.sin((i / 6) * Math.PI) * 7, '#2a1c1c')
  face(p, { mood, skin: C.ash, w: 15.5, jaw: 8.5, chin: 75, eyes: { color: '#b24bd1', glow: mood !== 'surprised' }, brow: '#2b2532', thick: 1, gaunt: 0.7, nose: 0.85, lips: '#3a1030', soft: true, tired: 1 })
  // War paint: the lower half of a skull
  for (let x = -7; x <= 7; x += 2) p.line(CX + x, 64, CX + x, 70, [34, 26, 38])
  p.stain(both(ell(CX, 40, 18, 20), (x) => x > CX), C.bone, 0.02)
  p.add({ shape: any(blob([[48, 16], [61, 19], [68, 32], [69, 56], [65, 74], [62, 54], [60, 36], [49, 24], [38, 33], [34, 54], [31, 74], [27, 56], [28, 32], [36, 19]])), colors: C.white, round: 6, relief: strands(5, 2.4, 14, 2, -0.2), contrast: 1.2, light: -0.05, drop: [2, 3] })
  // A crown of finger bones
  for (const [x, y, dx, h] of [[30, 28, -7, 15], [38, 21, -3, 18], [48, 18, 0, 17], [58, 21, 3, 18], [66, 28, 7, 15]]) {
    p.add({ shape: any(stroke([[x, y, 2.4], [x + dx, y - h, 1.4]]), ell(x + dx / 2, y - h / 2, 2.6, 2.2), ell(x, y, 3, 2.6)), colors: C.bone, round: 3 })
  }
  return p.candle().rim('#6d5a86')
}

// The brother who draws the names
function rafa(mood) {
  const p = picture()
  hood(p, { colors: C.leather, back: true })
  shoulders(p, { colors: C.leather, top: 84, w: 43, seed: 9 })
  neck(p, { skin: C.tan, w: 10 })
  face(p, { mood, skin: C.tan, w: 18.5, jaw: 15, chin: 79, eyes: { hidden: 'both' }, brow: null, age: 0.5, gaunt: 0, nose: 1.2 })
  // Justice is blind; he just likes the blindfold
  p.add({ shape: blob([[29, 44], [48, 42], [67, 44], [67, 54], [48, 56], [29, 54]]), colors: C.bone, round: 4, relief: strands(1.5, 9, 1.8, 3), light: -0.2, drop: [1, 2] })
  for (const x of [40, 56]) p.add({ shape: ell(x, 49.5, 3.2, 2.6), colors: C.blood, round: 3, shadow: 0 }).line(x, 52, x + 1, 60, '#641a21')
  hood(p, { colors: C.leather, top: 8, w: 29, opening: [19, 27] })
  shade(p, 20, 18, 0.45)
  p.add({ shape: blob([[34, 112], [32, 100], [40, 94], [56, 94], [64, 100], [62, 112]]), colors: C.iron, round: 6 })
  p.add({ shape: ell(CX, 95, 11, 2.6), colors: C.iron, round: 2, light: 0.1 }).paint(ell(CX, 95, 9, 1.6), '#07060a')
  for (const [x, a] of [[42, -0.3], [48, 0], [54, 0.3]]) p.add({ shape: poly([[x - 2, 96], [x + 2, 96], [x + 2 + a * 8, 86], [x - 2 + a * 8, 86]]), colors: C.bone, round: 2, light: 0.05 })
  return p.candle().rim('#5f6f7a')
}

// Mother superior of a tavern, with three skulls that always agree
function sonia(mood) {
  const p = picture()
  p.add({ shape: blob([[48, 20], [70, 30], [76, 60], [80, 112], [16, 112], [20, 60], [26, 30]]), colors: C.night, round: 10, relief: strands(3, 4, 16, 6), shadow: 0 })
  shoulders(p, { colors: C.blood, top: 88, w: 36, seed: 7 })
  neck(p, { skin: C.pale, w: 7 })
  face(p, { mood, w: 16, jaw: 9, chin: 76, eyes: { color: '#d8542f' }, brow: '#25161a', thick: 1, age: 0.45, gaunt: 0.7, nose: 0.95, lips: '#a3222c', tired: 0.7 })
  p.add({ shape: but(blob([[48, 22], [66, 28], [70, 52], [68, 78], [60, 96], [36, 96], [28, 78], [26, 52], [30, 28]]), blob([[48, 33], [61, 38], [64, 52], [60, 70], [48, 80], [36, 70], [32, 52], [35, 38]])), colors: C.ash, round: 4, light: -0.12, relief: strands(2, 3, 12, 8), drop: [2, 3] })
  p.add({ shape: poly([[27, 34], [69, 34], [71, 26], [25, 26]]), colors: C.iron, round: 4 })
  for (const x of [32, 48, 64]) skull(p, { cx: x, cy: x === 48 ? 13 : 17, scale: 0.42, jaw: false, lights: '#ff5a2c', cracks: false })
  return p.candle().rim('#7a4a4a')
}

// Inquisitor and headmaster: the same job, really
function acaso(mood) {
  const p = picture()
  shoulders(p, { colors: C.night, top: 80, w: 43, seed: 11 })
  neck(p, { skin: C.ash, w: 8 })
  face(p, { mood, skin: C.ash, w: 16, jaw: 9, chin: 79, top: 26, eyes: { hidden: 'both' }, brow: '#4a4750', age: 1, gaunt: 1.1, nose: 1.4 })
  // Spectacles that see only option C
  for (const s of [-1, 1]) {
    const x = CX + s * 7.8
    p.add({ shape: ell(x, 50, 6.3, 5.8), colors: C.gold, round: 2, light: -0.08, drop: [1, 1] }).paint(ell(x, 50, 4.6, 4.2), mood === 'surprised' ? '#5c8f6e' : '#8ff0a0')
    p.glow(x, 50, 12, '#54d47a', mood === 'surprised' ? 0.25 : 0.7).line(x - 3, 52, x + 1, 47, '#eafff0')
  }
  p.line(46, 49, 50, 49, '#cd9434')
  p.add({ shape: mirror(blob([[44, 100], [36, 84], [33, 68], [24, 62], [20, 84], [28, 108]]), CX), colors: C.night, round: 5, relief: strands(1.6, 4, 12, 2), light: 0.06 })
  p.add({ shape: poly([[44, 86], [52, 86], [54, 112], [42, 112]]), colors: C.bone, round: 4, light: -0.1 }).line(48, 92, 48, 104, '#641a21').line(45, 96, 51, 96, '#641a21')
  // The hat, wide as his self-esteem
  p.add({ shape: blob([[30, 36], [31, 16], [38, 7], [58, 7], [65, 16], [66, 36]]), colors: C.night, round: 9, relief: strands(1.6, 3, 9, 4), light: 0.05 })
  p.add({ shape: blob([[4, 40], [24, 33], [48, 31], [72, 33], [92, 40], [72, 43], [48, 40], [24, 43]]), colors: C.night, round: 4, light: 0.05, drop: [1, 6], shadow: 0.8 })
  p.add({ shape: poly([[30, 28], [66, 28], [66, 33], [30, 33]]), colors: C.blood, round: 3, shadow: 0 }).add({ shape: but(ell(CX, 30.5, 4, 4), ell(CX, 30.5, 2, 2)), colors: C.gold, round: 2, shadow: 0 })
  return p.candle().rim('#4f7a66')
}

// She has seen the future and it was about her
function fortuna(mood) {
  const p = picture()
  p.add({ shape: but(ell(CX, 34, 40, 34), ell(CX, 26, 33, 29)), colors: C.gold, round: 4, light: -0.08, shadow: 0 })
  hood(p, { colors: C.violet, back: true, w: 30 })
  shoulders(p, { colors: C.violet, top: 85, w: 41, seed: 12 })
  neck(p, { skin: C.dark, w: 7 })
  face(p, { mood, skin: C.dark, w: 16, jaw: 9, chin: 76, eyes: { blind: true }, brow: '#1b1218', thick: 1, age: 0.7, gaunt: 0.9, nose: 1.1, lips: '#4a1a4a' })
  // The third eye, the only one that works
  p.paint(blob([[41, 36], [48, 32], [55, 36], [48, 40]]), '#f3e3a0').paint(ell(CX, 36, 2.4, 2.6), '#7a2ab0').dot(47.5, 35.5, '#12060f').glow(CX, 36, 15, '#c07bff', 0.75)
  for (const s of [-1, 1]) p.line(CX + s * 8, 54, CX + s * 9, 66, '#c9a13b')
  hood(p, { colors: C.violet, top: 12, w: 29, opening: [17.5, 25] })
  for (let i = 0; i < 9; i++) {
    const t = (i / 8) * Math.PI
    p.add({ shape: ell(CX - Math.cos(t) * 18, 46 - Math.sin(t) * 19, 2, 2), colors: C.gold, round: 2, light: 0.12, shadow: 0.3 })
  }
  for (const [x, y] of [[36, 98], [48, 103], [60, 98]]) p.add({ shape: ell(x, y, 3.4, 4.2), colors: C.gold, round: 3 })
  return p.candle().rim('#7c5aa0')
}

// Executioner by trade, gambler by vocation
function barao(mood) {
  const p = picture()
  // The wheel he uses for both
  p.add({ shape: but(ell(CX, 44, 44, 42), ell(CX, 44, 37, 35)), colors: C.leather, round: 4, light: -0.06, shadow: 0 })
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.15
    p.add({ shape: stroke([[CX, 44, 2], [CX + Math.cos(a) * 41, 44 + Math.sin(a) * 39, 2]]), colors: C.leather, round: 2, light: -0.12, shadow: 0 })
    p.add({ shape: ell(CX + Math.cos(a) * 41, 44 + Math.sin(a) * 39, 3, 3), colors: C.iron, round: 2, shadow: 0 })
  }
  shoulders(p, { colors: C.night, top: 82, w: 46, seed: 14 })
  p.add({ shape: mirror(blob([[46, 110], [38, 92], [26, 82], [8, 84], [0, 98], [10, 112]]), CX), colors: C.fur, round: 8, relief: (x, y) => noise(x / 1.8, y / 3, 21) * 4.5, contrast: 1.2 })
  neck(p, { w: 8 })
  face(p, { mood, w: 17, jaw: 13, chin: 78, top: 26, eyes: { color: '#e05a35', glow: mood !== 'surprised' }, brow: '#17111a', thick: 3, age: 0.6, gaunt: 0.6, nose: 1.15 })
  p.add({ shape: any(stroke([[47, 64, 2.6], [40, 65, 2.2], [32, 60, 0.8]]), stroke([[49, 64, 2.6], [56, 65, 2.2], [64, 60, 0.8]]), blob([[43, 75], [53, 75], [50, 86], [48, 89], [46, 86]])), colors: C.black, round: 3, light: 0.08, shadow: 0.4, drop: [0, 1] })
  // An iron mask covers the half that lost a bet
  p.add({ shape: both(blob([[48, 28], [62, 32], [67, 46], [64, 60], [54, 63], [50, 52]]), () => true), colors: C.iron, round: 4, light: 0.04, bumps: [[56, 50, 5, 4, -3]], drop: [-1, 1] }).paint(ell(56, 50, 3, 1.8), '#0a070b').dot(56, 50, '#ff7a3c').glow(56, 50, 9, '#ff5a2c', 0.8)
  for (const [x, y] of [[54, 34], [62, 40], [61, 57]]) p.dot(x, y, '#9aa0a0')
  p.add({ shape: blob([[27, 34], [29, 4], [36, 2], [60, 2], [67, 4], [69, 34]]), colors: C.night, round: 8, relief: strands(1, 3, 8, 3), light: 0.07 })
  p.add({ shape: poly([[28, 24], [68, 24], [69, 31], [27, 31]]), colors: C.blood, round: 3, shadow: 0 })
  p.add({ shape: ell(CX, 34, 29, 4.6), colors: C.night, round: 4, light: 0.1, drop: [1, 5], shadow: 0.8 })
  return p.candle().rim('#6a5360')
}

function twin(p, cx, cy, mood, flip) {
  const o = { cx, cy }
  hood(p, { ...o, colors: C.moss, top: cy - 40, w: 24, back: true })
  p.add({ shape: blob([[cx, cy + 32], [cx + 20, cy + 36], [cx + 31, cy + 62], [cx + 31, 130], [cx - 31, 130], [cx - 31, cy + 62], [cx - 20, cy + 36]]), colors: C.moss, round: 10, relief: strands(3, 4, 18, flip ? 3 : 8) })
  face(p, { ...o, mood, skin: C.corpse, top: cy - 23, chin: cy + 24, w: 14.5, jaw: 8.5, eyes: { color: '#7be36a', glow: mood !== 'surprised' }, brow: '#26302b', thick: 1, gaunt: 1, nose: 0.85, tired: 1 })
  hood(p, { ...o, colors: C.moss, top: cy - 40, w: 24, opening: [15.5, 24] })
  // A black clover, with one leaf too many
  const y = cy + 43
  for (const [dx, dy] of [[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4]]) p.add({ shape: ell(cx + dx, y + dy, 2.8, 2.8), colors: C.gold, round: 2, shadow: 0.3 })
}
function trevo(mood) {
  const p = picture()
  twin(p, 65, 44, mood, true)
  p.darken(() => true, 0.72)
  twin(p, 33, 56, mood, false)
  return p.candle().rim('#4d7d62')
}

// Undefeated, unscratched, unbearable
function vitor(mood) {
  const p = picture()
  for (const s of [-1, 1]) for (let i = 4; i >= 0; i--) {
    p.add({ shape: stroke([[CX + s * 19, 40 - i * 3, 3.4], [CX + s * (29 + i), 34 - i * 5, 3.2], [CX + s * (37 + i * 0.6), 24 - i * 5.4, 0.8]]), colors: C.white, round: 3, light: -0.12 + i * 0.02, shadow: 0.5, drop: [1, 3] })
  }
  shoulders(p, { colors: C.steel, top: 82, w: 44, folds: 0, seed: 4 })
  neck(p, { w: 8 })
  for (const [y, w] of [[104, 21], [96, 19], [88, 16]]) {
    p.add({ shape: mirror(blob([[16, y - 8], [16 + w * 0.8, y - 2], [18 + w, y + 10], [16, y + 14], [16 - w, y + 10], [16 - w * 0.7, y - 3]]), CX), colors: C.gold, round: 8, light: -0.08, drop: [1, 5], shadow: 0.7 })
  }
  p.add({ shape: blob([[34, 112], [34, 92], [40, 86], [56, 86], [62, 92], [62, 112]]), colors: C.gold, round: 6, light: -0.1 })
  face(p, { mood, w: 16, jaw: 11.5, chin: 76, eyes: { color: '#5fb0d8' }, brow: '#7a5524', gaunt: 0.4, nose: 1, soft: true })
  // The helm, open so that everyone can see his face
  const open = blob([[48, 34], [61, 38], [64, 50], [61, 66], [55, 80], [41, 80], [35, 66], [32, 50], [35, 38]])
  p.add({ shape: but(blob([[48, 12], [63, 17], [70, 32], [70, 58], [66, 78], [58, 88], [38, 88], [30, 78], [26, 58], [26, 32], [33, 17]]), open), colors: C.gold, round: 6, depth: 1.2, contrast: 1.1, bumps: [[CX, 24, 2, 14, 3]], drop: [2, 4], shadow: 0.7 })
  p.add({ shape: poly([[46, 36], [50, 36], [49.5, 60], [46.5, 60]]), colors: C.gold, round: 2, light: 0.05, drop: [1, 1] })
  if (mood === 'surprised' || mood === 'sad') p.path([[62, 18], [58, 24], [62, 29], [59, 36]], '#1c0f0c').path([[63, 19], [59, 24]], '#1c0f0c')
  return p.candle().rim('#a98a55')
}

// Chosen by Luck herself, who never asked anybody else
function fortunato(mood) {
  const p = picture()
  // An eclipse for a halo
  p.add({ shape: but(ell(CX, 42, 44, 42), ell(CX, 42, 38, 36)), colors: C.gold, round: 3, light: 0.05, shadow: 0 })
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2
    p.add({ shape: stroke([[CX + Math.cos(a) * 37, 42 + Math.sin(a) * 35, 1.8], [CX + Math.cos(a) * 29, 42 + Math.sin(a) * 27, 0.5]]), colors: C.gold, round: 2, light: -0.12, shadow: 0 })
  }
  shoulders(p, { colors: C.white, top: 84, w: 43, seed: 15, folds: 3 })
  p.add({ shape: mirror(blob([[46, 112], [40, 94], [28, 84], [12, 88], [4, 102], [8, 112]]), CX), colors: C.gold, round: 7, relief: (x, y) => ((x + y) % 7 < 1.5 ? -1.4 : 0), light: -0.06 })
  p.add({ shape: blob([[48, 20], [67, 28], [72, 52], [72, 84], [66, 100], [58, 80], [38, 80], [30, 100], [24, 84], [24, 52], [29, 28]]), colors: C.white, round: 8, relief: strands(4.4, 2.4, 15, 6), light: -0.16 })
  face(p, { mood, skin: C.ash, w: 16.5, jaw: 11, chin: 78, eyes: { color: '#ffc94a', glow: mood !== 'surprised' && mood !== 'sad' }, brow: '#c9c5b8', thick: 2, age: 1.1, gaunt: 1.1, nose: 1.2 })
  // Cracks mended with gold: he has been lucky to last this long
  p.path([[60, 36], [56, 41], [59, 46], [64, 52], [60, 60], [62, 66]], '#f6c64a').path([[59, 46], [53, 44]], '#cd9434').path([[36, 60], [40, 64], [37, 69]], '#cd9434')
  const beard = blob([[32, 58], [36, 67], [48, 64], [60, 67], [64, 58], [65, 78], [58, 98], [48, 111], [38, 98], [31, 78]])
  p.add({ shape: but(beard, ell(CX, 68.5, 6, 1.8)), colors: C.white, round: 8, relief: strands(4.4, 2, 13, 14), light: -0.06, drop: [1, 2] })
  if (mood === 'surprised') p.paint(ell(CX, 70, 3.4, 3), '#12070b')
  const spikes = []
  for (const [x, h] of [[28, 13], [38, 17], [48, 24], [58, 17], [68, 13]]) spikes.push(poly([[x - 4, 32], [x, 32 - h], [x + 4, 32]]))
  p.add({ shape: any(...spikes, poly([[24, 28], [72, 28], [70, 37], [26, 37]])), colors: C.gold, round: 4, light: 0.04, drop: [1, 4] })
  for (const [x, c] of [[34, '#a3222c'], [48, '#7a2ab0'], [62, '#a3222c']]) p.paint(ell(x, 32.5, 2, 2.4), c).dot(x - 0.5, 31.5, '#ffd9d0')
  return p.candle().glow(CX, 8, 26, '#ffca5a', 0.35).rim('#c9a860')
}

const RIVAL = ['calm', 'smug', 'happy', 'angry', 'surprised', 'sad']
export const CAST = {
  john: [john, TALKS], james: [james, TALKS], bia: [bia, TALKS],
  teo: [teo, RIVAL], duda: [duda, RIVAL], rafa: [rafa, RIVAL], sonia: [sonia, RIVAL], acaso: [acaso, RIVAL], fortuna: [fortuna, RIVAL],
  barao: [barao, RIVAL], trevo: [trevo, RIVAL], vitor: [vitor, RIVAL], fortunato: [fortunato, RIVAL],
}
