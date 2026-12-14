import { Picture } from './engine.mjs'
import { C, any, blob, both, but, ears, ell, face, mirror, neck, noise, poly, shade, shoulders, strands, stroke } from './faces.mjs'

/* The heroes the player can be. Same light and same colours as the characters of the Story. */

const CX = 48
const picture = () => new Picture(96, 112)

// Terror of locked doors. The helmet is the pot of the last inn that refused him a second bowl
function guerreiro(mood) {
  const p = picture()
  // A sword too big for the scabbard, the back and common sense
  p.add({ shape: poly([[79, -4], [91, -4], [82, 74], [74, 72]]), colors: C.steel, round: 4, light: -0.06, bumps: [[83, 34, 1.4, 60, 2]], shadow: 0 })
  p.add({ shape: stroke([[64, 69, 3], [92, 76, 3]]), colors: C.gold, round: 3, shadow: 0.5 })
  shoulders(p, { colors: C.blood, top: 82, w: 45, seed: 5 })
  neck(p, { skin: C.tan, w: 12 })
  // Pauldrons, with the spikes pointing at whoever asks
  for (const s of [-1, 1]) {
    for (const [dx, h] of [[25, 12], [34, 15], [42, 10]]) p.add({ shape: poly([[CX + s * (dx - 4), 88], [CX + s * (dx + 4), 89], [CX + s * (dx + 3), 88 - h]]), colors: C.iron, round: 3, light: 0.05 })
    p.add({ shape: ell(CX + s * 35, 99, 19, 15), colors: C.steel, round: 10, light: -0.06, drop: [1, 5], shadow: 0.7 })
    p.add({ shape: both(ell(CX + s * 35, 99, 19, 15), but(() => true, ell(CX + s * 35, 102, 18, 13))), colors: C.gold, round: 2, shadow: 0 })
    for (const dx of [26, 35, 44]) p.dot(CX + s * dx, 98, '#dde0d6').dot(CX + s * dx + 1, 99, '#171a24')
  }
  ears(p, { skin: C.tan, w: 19 })
  // The jaw came before him and will leave after
  face(p, { mood, skin: C.tan, top: 22, w: 19.5, jaw: 17.5, chin: 84, eyes: { color: '#6f9ab0' }, brow: '#5a1f14', thick: 3, gaunt: 0.1, nose: 1.7, age: 0.3 })
  p.stain(ell(CX, 59.5, 3.4, 2.4), C.blood, 0.16).stain(any(ell(CX - 12, 59, 4, 3), ell(CX + 12, 59, 4, 3)), C.red, -0.02)
  p.path([[58, 35], [61, 41], [60, 47]], '#7a4636').path([[57, 39], [63, 37]], '#7a4636')
  // Beard in two braids, each with a ring won in a duel against the other one
  const beard = blob([[29, 57], [33, 67], [40, 63], [48, 62], [56, 63], [63, 67], [67, 57], [68, 74], [63, 87], [48, 91], [33, 87], [28, 74]])
  p.add({ shape: but(beard, ell(CX, 69, 7, mood === 'happy' || mood === 'surprised' ? 3.6 : 2)), colors: C.red, round: 7, relief: strands(4.4, 2, 9, 7), contrast: 1.2, drop: [1, 3] })
  if (mood === 'surprised') p.paint(ell(CX, 69.5, 4, 3.2), '#12070b')
  else if (mood === 'happy') p.paint(ell(CX, 69, 6, 2.8), '#12070b').line(43, 67, 53, 67, '#e0d4b4').line(43, 68, 53, 68, '#b8a88c').line(50, 67, 50, 68, '#12070b')
  else p.path(mood === 'angry' ? [[42, 70], [48, 68], [54, 70]] : [[42, 68], [48, 69], [55, mood === 'smug' ? 66 : 68]], '#12070b')
  for (const s of [-1, 1]) {
    p.add({ shape: stroke([[CX + s * 9, 84, 6], [CX + s * 11, 96, 5], [CX + s * 10, 108, 3]]), colors: C.red, round: 5, relief: (x, y) => Math.sin(y * 1.1 + x * s * 0.8) * 2.2, contrast: 1.2 })
    p.add({ shape: ell(CX + s * 10.5, 101, 4.6, 2.2), colors: C.gold, round: 2 })
  }
  // Moustache
  p.add({ shape: mirror(blob([[48, 62], [40, 61], [32, 65], [23, 62], [28, 71], [38, 70], [47, 67]]), CX), colors: C.red, round: 4, relief: strands(2.6, 4, 2.4, 3), light: 0.06, contrast: 1.15, drop: [0, 2] })
  // The pot, dented by the ceiling of every tavern
  p.add({ shape: stroke([[70, 26, 2.6], [95, 18, 3.2]]), colors: C.iron, round: 3, light: 0.06 }).add({ shape: but(ell(91, 19, 4.4, 4), ell(91, 19, 1.6, 1.4)), colors: C.iron, round: 2, light: 0.08, shadow: 0 })
  p.add({ shape: blob([[25, 40], [25, 18], [31, 8], [48, 5], [65, 8], [71, 18], [71, 40], [48, 43]]), colors: C.steel, round: 10, light: -0.06, contrast: 1.1, bumps: [[38, 18, 6, 5, -5], [60, 27, 4, 5, -3]], relief: (x, y) => noise(x / 5, y / 5, 8) * 1.2, drop: [2, 5], shadow: 0.8 })
  p.add({ shape: poly([[23, 34], [73, 34], [73, 41], [23, 41]]), colors: C.steel, round: 3, light: 0.04, drop: [1, 4] })
  for (const x of [28, 41, 55, 68]) p.dot(x, 37, '#171a24').dot(x, 36, '#dde0d6')
  // What was left of the soup
  p.paint(any(stroke([[52, 5, 2], [53, 14, 1.6], [52, 19, 0.6]]), stroke([[58, 6, 2], [59, 11, 0.8]])), '#8a5a24').dot(52, 8, '#cd9434').dot(52, 9, '#cd9434')
  return p.candle(48, 48, 38).rim('#7f97a8')
}

// Two hundred years studying fire; in his defence, the tower was already old
function mago(mood) {
  const p = picture()
  // The staff
  p.add({ shape: stroke([[85, 40, 2.4], [82, 112, 3]]), colors: C.leather, round: 3, relief: strands(1.6, 2, 8, 3), shadow: 0 })
  for (const [x, y] of [[76, 33], [94, 33]]) p.add({ shape: stroke([[85, 43, 2.4], [x, y, 1.8], [x + (85 - x) * 0.35, y - 12, 0.8]]), colors: C.leather, round: 2, shadow: 0 })
  p.add({ shape: ell(85, 31, 6, 6), colors: C.violet, round: 5, light: 0.22, shadow: 0 }).dot(83, 28, '#fff0ff').dot(82, 29, '#f0d0ff').glow(85, 31, 19, '#b86bff', 0.95)
  shoulders(p, { colors: C.violet, top: 86, w: 39, seed: 12 })
  // White hair that has not been combed since the second explosion
  p.add({
    shape: any(
      blob([[48, 26], [68, 34], [75, 56], [73, 82], [62, 92], [34, 92], [23, 82], [21, 56], [28, 34]]),
      ...[[24, 50, 10, 45], [23, 62, 9, 63], [25, 74, 12, 82], [72, 52, 84, 49], [73, 68, 86, 72], [71, 80, 82, 90]].map(([x1, y1, x2, y2]) => stroke([[x1, y1, 5], [x2, y2, 0.6]])),
    ),
    colors: C.white, round: 8, relief: strands(5, 2.6, 11, 5), light: -0.18, contrast: 1.2,
  })
  face(p, { mood, w: 16, jaw: 10, chin: 78, eyes: { color: '#a56be0', glow: mood === 'angry' }, brow: null, age: 1.2, gaunt: 0.8, nose: 2, tired: 0.4 })
  p.stain(ell(CX, 59, 3.6, 2.8), C.blood, 0.18)
  // Beard down to wherever it is still on fire
  const beard = blob([[30, 58], [35, 68], [48, 64], [61, 68], [66, 58], [69, 78], [64, 98], [58, 113], [38, 113], [32, 98], [27, 78]])
  p.add({ shape: but(beard, ell(CX, 69.5, 5.5, mood === 'surprised' ? 3.8 : 1.8)), colors: C.white, round: 9, relief: strands(5, 2.2, 13, 14), light: -0.04, contrast: 1.15, drop: [1, 2] })
  if (mood === 'surprised') p.paint(ell(CX, 70, 4, 3.4), '#12070b')
  if (mood === 'happy') p.paint(ell(CX, 69.5, 5, 2.2), '#12070b').line(44, 68, 52, 68, '#d8c9a4')
  p.add({ shape: mirror(blob([[48, 63], [40, 62], [31, 68], [22, 79], [33, 76], [42, 70], [48, 67]]), CX), colors: C.white, round: 4, relief: strands(2.4, 4, 4, 9), light: 0.1, drop: [1, 3] })
  p.darken(ell(46, 112, 16, 11), 0.35)
  for (const [x, y] of [[38, 104], [44, 108], [51, 103], [56, 109], [47, 99]]) p.dot(x, y, '#ffb04a').dot(x + 1, y, '#e0521f').glow(x, y, 6, '#ff6a20', 0.7)
  // Eyebrows with a life of their own
  const lift = { angry: 3, surprised: -4, smug: -1, happy: -2 }[mood] || 0
  for (const s of [-1, 1]) {
    const up = mood === 'smug' && s > 0 ? -3 : 0
    p.add({ shape: stroke([[CX + s * 2, 45 + lift * 0.8 + up, 1.8], [CX + s * 10, 42 - Math.abs(lift) * 0.3 + up, 2.8], [CX + s * 21, 45 + up, 1.6], [CX + s * 27, 39 + up, 0.5]]), colors: C.white, round: 3, light: 0.14, relief: strands(1.6, 3, 2, 4), drop: [1, 2] })
  }
  // The hat: it was straight once
  p.add({ shape: blob([[24, 37], [31, 20], [38, 8], [50, 1], [66, 1], [78, 9], [81, 18], [72, 13], [64, 13], [64, 22], [72, 37], [48, 41]]), colors: C.violet, round: 9, relief: (x, y) => noise(x / 9 + y / 7, y / 5, 6) * 4.5, light: 0.04, contrast: 1.15, drop: [2, 5] })
  p.add({ shape: blob([[4, 42], [22, 33], [48, 31], [74, 33], [93, 42], [74, 44], [48, 41], [22, 44]]), colors: C.violet, round: 4, light: 0.08, drop: [1, 6], shadow: 0.8 })
  p.add({ shape: poly([[27, 29], [69, 29], [71, 35], [25, 35]]), colors: C.gold, round: 3, light: -0.04, shadow: 0.3 })
  for (const [x, y, r] of [[44, 18, 4], [57, 10, 2.8], [58, 23, 2.2]]) p.paint(any(poly([[x, y - r], [x + r * 0.35, y], [x, y + r], [x - r * 0.35, y]]), poly([[x - r, y], [x, y - r * 0.35], [x + r, y], [x, y + r * 0.35]])), '#efc85c')
  // A patch where the last spell went out through the top
  p.add({ shape: poly([[34, 21], [40, 22], [39, 28], [33, 27]]), colors: C.moss, round: 2, shadow: 0.2 }).dot(33, 22, '#dccda6').dot(40, 24, '#dccda6').dot(36, 29, '#dccda6')
  p.add({ shape: ell(81, 19, 3, 3), colors: C.gold, round: 2, light: 0.1 })
  return p.candle(46, 50, 38).rim('#8a6bc0')
}

// He always hits what he aims at, as long as he is told afterwards what it was
function arqueiro(mood) {
  const p = picture()
  // The bow behind, and the quiver
  p.add({ shape: stroke([[12, 2, 1.2], [5, 20, 2.6], [10, 46, 3], [3, 72, 2.6], [13, 100, 1.2]]), colors: C.leather, round: 3, light: 0.04, shadow: 0 }).line(12, 2, 13, 100, '#b8a88c')
  for (const [x, y, c] of [[72, 58, '#bb4a37'], [79, 54, '#dccda6'], [86, 60, '#bb4a37']]) {
    p.add({ shape: stroke([[x, y + 4, 1], [x - 3, 94, 1]]), colors: C.leather, round: 1, light: 0.2, shadow: 0 })
    p.paint(poly([[x - 3, y], [x, y - 4], [x + 3, y], [x + 2, y + 11], [x - 2, y + 11]]), c).line(x, y - 3, x - 1, y + 11, '#2e1f1d')
  }
  p.add({ shape: poly([[66, 82], [90, 78], [94, 112], [68, 112]]), colors: C.leather, round: 5, relief: strands(1.4, 3, 9, 2), shadow: 0.4 })
  shoulders(p, { colors: C.moss, top: 86, w: 37, seed: 7 })
  neck(p, { skin: C.pale, w: 6.5 })
  // A ruff, because elegance comes before breathing
  for (let i = 0; i < 9; i++) {
    const a = (i / 8) * Math.PI
    p.add({ shape: ell(CX - Math.cos(a) * 21, 84 + Math.sin(a) * 9, 5.4, 6), colors: C.white, round: 5, light: -0.12, bumps: [[CX - Math.cos(a) * 21, 85 + Math.sin(a) * 9, 1.6, 4, -3]], drop: [1, 2], shadow: 0.5 })
  }
  ears(p, { w: 15 })
  // Long face, one eye shut: he is always aiming
  const aiming = mood !== 'surprised'
  face(p, { mood, w: 15, jaw: 8, chin: 80, eyes: { color: '#7fae5a', hidden: aiming ? 1 : 0 }, brow: '#3a2416', thick: 2, gaunt: 0.7, nose: 1.5 })
  if (aiming) p.path([[51, 50], [53, 51], [57, 51], [60, 49]], '#1c1114').path([[52, 53], [58, 53]], '#85594f').line(60, 48, 62, 47, '#56363c').line(60, 50, 62, 51, '#56363c')
  // Hair to the jaw, curled every night with two arrows
  p.add({ shape: mirror(blob([[34, 32], [28, 44], [27, 60], [23, 70], [28, 76], [34, 70], [33, 56], [36, 42]]), CX), colors: C.brown, round: 4, relief: strands(3.4, 2, 7, 6, 0.3), contrast: 1.2, light: 0.04, drop: [1, 3] })
  // Moustache in two perfect spirals
  for (const s of [-1, 1]) {
    p.add({ shape: any(stroke([[CX + s, 64, 2.2], [CX + s * 8, 65, 2], [CX + s * 15, 62, 1.5], [CX + s * 18, 57, 1.2], [CX + s * 15, 54, 1], [CX + s * 13, 57, 0.7]])), colors: C.brown, round: 2, light: 0.12, drop: [0, 2], shadow: 0.45 })
  }
  p.add({ shape: blob([[44, 73], [48, 71.5], [52, 73], [50.5, 82], [48, 88], [45.5, 82]]), colors: C.brown, round: 3, relief: strands(1.6, 1.4, 6, 4), light: 0.08 })
  // The hat and a feather that has its own room at the inns
  p.add({ shape: blob([[23, 38], [27, 22], [40, 14], [58, 14], [70, 23], [74, 36], [48, 40]]), colors: C.moss, round: 9, relief: (x, y) => noise(x / 7, y / 5, 3) * 3, light: 0.08, drop: [2, 5] })
  p.add({ shape: blob([[8, 33], [24, 33], [48, 31], [74, 32], [93, 43], [74, 41], [48, 39], [24, 42], [10, 40]]), colors: C.moss, round: 4, light: 0.12, drop: [1, 6], shadow: 0.75 })
  p.add({ shape: poly([[26, 28], [71, 27], [73, 33], [24, 34]]), colors: C.leather, round: 3, light: 0.04, shadow: 0.3 }).add({ shape: but(ell(62, 30.5, 4, 4), ell(62, 30.5, 2, 2)), colors: C.gold, round: 2, shadow: 0.3 })
  p.add({ shape: blob([[62, 30], [69, 16], [81, 5], [95, 3], [95, 13], [91, 24], [80, 29], [68, 31]]), colors: C.blood, round: 5, relief: (x, y) => ((x * 0.8 + y * 1.4) % 5 < 1.4 ? -1.8 : 0), light: 0.16, contrast: 1.2, drop: [1, 4] }).path([[63, 30], [72, 19], [83, 11], [93, 7]], '#efc85c')
  // An arrow through it: one of his
  p.add({ shape: stroke([[16, 8, 1], [56, 24, 1]]), colors: C.leather, round: 1, light: 0.25, shadow: 0.3 })
  p.paint(poly([[9, 3], [14, 2], [21, 8], [19, 12], [12, 10]]), '#dccda6').line(11, 5, 20, 10, '#641a21').paint(poly([[55, 21], [64, 27], [54, 26]]), '#a7aeae')
  if (mood === 'surprised') p.dot(37, 33, '#dfe8f0').dot(37, 34, '#8fb4cc')
  shade(p, 38, 8, 0.12)
  return p.candle(46, 50, 38).rim('#7c9a72')
}

const MOODS = ['calm', 'smug', 'happy', 'angry', 'surprised']
export const HEROES = { guerreiro: [guerreiro, MOODS], mago: [mago, MOODS], arqueiro: [arqueiro, MOODS] }
