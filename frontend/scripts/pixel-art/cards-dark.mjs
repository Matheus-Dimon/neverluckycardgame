import { C, CX, any, batWings, beard, blob, body, bones, book, both, bow, but, card, crown, ell, face, flame, gore, hair, hand, helmet, hood, longHair, mirror, mitre, moustache, neck, noise, orb, plate, pole, poly, ramp, strands, stroke, sword, wings } from './card-kit.mjs'

const INK = '#0d080c'
const cross = (x, y, w, h, k = 1.5) => any(poly([[x - k, y], [x + k, y], [x + k, y + h], [x - k, y + h]]), poly([[x - w, y + h * 0.28], [x + w, y + h * 0.28], [x + w, y + h * 0.28 + k * 2], [x - w, y + h * 0.28 + k * 2]]))
/** The eye of whoever is not a person: yellowed, veined, sunk in the dark under a heavy lid. */
const eye = (p, x, y, size, color, { look = 0, white = '#b5a06a', slit = false } = {}) => {
  const r = size > 2.6 ? size * 0.74 : size * 0.85, s = x < CX ? -1 : 1
  p.darken(ell(x, y, r + 2.4, r + 1.8), 0.5).paint(ell(x, y, r + 0.9, r + 0.5), INK)
  if (r < 1.9) return p.paint(ell(x, y, r, r - 0.2), color || '#c03a2a').speck(x - 0.5, y - 0.5, '#ffd9c0').glow(x, y, r * 3, color || '#c03a2a', 0.4)
  // The lid falls towards the middle of the face
  const lid = (a) => y - r * 0.42 - (a - x) * s * 0.4
  const seen = (shape) => both(shape, (a, b) => b > lid(a))
  p.paint(seen(ell(x, y, r, r - 0.1)), white)
  for (const k of [-0.5, 0.2, 0.8]) p.hair([[x + Math.cos(k) * r * 0.95, y + Math.sin(k) * r * 0.8], [x + Math.cos(k) * r * 0.5, y + Math.sin(k + 0.3) * r * 0.5]], '#7a2a20')
  p.hair([[x - r, lid(x - r)], [x + r, lid(x + r)]], '#050305')
  if (slit) return p.paint(seen(ell(x + look, y, r * 0.26, r * 0.95)), INK).glow(x, y, r * 2, white, 0.25)
  return p.paint(seen(ell(x + look, y + 0.2, r * 0.5, r * 0.56)), color).paint(seen(ell(x + look, y + 0.2, r * 0.22, r * 0.34)), INK).speck(x + look - r * 0.25, y - 0.2, '#ffffff')
}
const tusk = (p, x, y, h, lean = 0) => p.add({ shape: poly([[x - 1.8, y], [x + 1.8, y], [x + lean, y - h]]), colors: C.bone, round: 1.5, light: 0.12, shadow: 0.3 })
const horns = (p, colors, { y = 20, out = 13, up = 14 } = {}) => {
  for (const s of [-1, 1]) p.add({ shape: stroke([[CX + s * 8, y, 3.2], [CX + s * out, y - up * 0.45, 2.6], [CX + s * (out - 1), y - up, 0.6]]), colors, round: 3, relief: (x, b) => (Math.floor(b) % 3 ? 0 : -1), light: 0.06 })
}

/* The cards of the dark, by number (see CARD_OPTIONS.P2 in constants.js): the dungeon and its staff. */
export const DARK = {
  // Loses his head easily, and then throws it
  1: () => card('grave', p => {
    p.add({ shape: stroke([[CX, 52, 2.4], [CX, 96, 2.4]]), colors: C.bone, round: 2, relief: (x, y) => (Math.floor(y) % 4 === 0 ? -1.5 : 0) })
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) p.add({ shape: stroke([[CX + s * 2, 58 + i * 7, 1.4], [CX + s * (13 - i), 56 + i * 7, 1.8], [CX + s * (15 - i), 62 + i * 7, 1.2]]), colors: C.bone, round: 2, shadow: 0.3 })
    // The head is already being taken off
    bones(p, { cx: 34, cy: 28, lights: '#ffb04a', jaw: 3 })
    p.paint(poly([[25, 14], [31, 18], [28, 20], [33, 24]].concat([[30, 20], [33, 18]])), '#241617')
    for (const [x, y, s] of [[51, 34, -1], [16, 34, 1]]) p.add({ shape: any(stroke([[x - s * 6, 60, 2], [x - s * -3, 46, 1.8], [x, y, 1.8]]), ...[-2, 0, 2].map(k => stroke([[x, y, 1.3], [x + s * 3, y - 4 + k * 1.5, 0.9]]))), colors: C.bone, round: 1.5, light: 0.06 })
  }, [34, 28, '#e8a24a', 0.35]),

  // Blows darts
  2: () => card('lair', p => {
    body(p, C.leather, { w: 15, top: 54 })
    for (const s of [-1, 1]) p.add({ shape: blob([[CX + s * 8, 28], [CX + s * 20, 20], [CX + s * 31, 18], [CX + s * 24, 32], [CX + s * 10, 40]]), colors: C.goblin, round: 4, bumps: [[CX + s * 18, 28, 7, 4, -2.5]], light: -0.02 })
    face(p, { skin: C.goblin, w: 14, top: 14, jaw: 8, chin: 50, eyes: null, brows: null, mouth: null, nose: 0, ears: false, warts: 3, cheeks: 2 })
    eye(p, 25.5, 29, 5, '#d8a020', { look: 1.4 })
    eye(p, 38.5, 29, 5.6, '#d8a020', { look: -1.4 })
    p.add({ shape: stroke([[22, 22, 1.2], [28, 24, 1.6]]), colors: C.black, round: 1 }).add({ shape: stroke([[36, 23, 1.6], [43, 20, 1.2]]), colors: C.black, round: 1 })
    p.add({ shape: blob([[31, 32], [34, 32], [38, 38], [35, 41], [30, 40], [29, 37]]), colors: C.goblin, round: 3, light: 0.12 })
    p.add({ shape: stroke([[33, 46, 2.2], [62, 58, 2.6]]), colors: C.leather, round: 2, light: 0.2, relief: (x) => (Math.floor(x) % 8 === 0 ? -2 : 0) })
    p.paint(ell(61.5, 58, 1.6, 2), INK)
    gore(p, [[48, 50, 6]])
    hand(p, 43, 52, C.goblin)
    hand(p, 27, 50, C.goblin, 3)
    for (const [x, y] of [[57, 49], [60, 46], [52, 47], [61, 66], [55, 66]]) p.dot(x, y, '#c8f0e0').dot(x + 1, y, '#7ab8a0')
    for (let i = -1; i < 2; i++) p.add({ shape: stroke([[CX + i * 4, 15, 1.4], [CX + i * 7, 7 + Math.abs(i) * 2, 0.5]]), colors: C.red, round: 1.5 })
  }),

  // Still carries the candle
  3: () => card('grave', p => {
    body(p, C.white, { w: 17 })
    p.add({ shape: poly([[22, 50], [42, 50], [40, 60], [32, 64], [24, 60]]), colors: C.crimson, round: 2 })
    neck(p, C.goblin, 4)
    face(p, { skin: C.goblin, w: 12, jaw: 9, eyes: null, brows: 'up', brow: C.black, mouth: 'missing', nose: 1, warts: 2 })
    eye(p, 26.5, 33, 4.6, '#8a8a30', { look: -1.5 })
    eye(p, 38, 34, 3.2, '#8a8a30', { look: 1.2 })
    hair(p, C.black, [[19, 32], [18, 20], [26, 14], [38, 14], [46, 20], [45, 32], [42, 26], [22, 26]])
    for (const x of [22, 26, 37]) p.line(x, 42 - (x % 3), x + 3, 45 - (x % 3), '#1d2a12')
    p.add({ shape: poly([[46, 48], [54, 48], [54, 72], [46, 72]]), colors: C.bone, round: 3, light: 0.06, relief: strands(1.6, 4, 1.5, 4) })
    flame(p, 50, 45, 1.2)
    gore(p, [[28, 46, 9], [40, 40, 5], [24, 56, 8]])
    hand(p, 50, 74, C.goblin, 4)
  }, [50, 42, '#ffa83a', 0.5]),

  // Five more minutes
  4: () => card('grave', p => {
    body(p, C.corpse, { w: 20 })
    neck(p, C.ash)
    p.add({ shape: blob([[6, 34], [16, 28], [20, 40], [18, 58], [8, 60], [3, 48]]), colors: C.white, round: 6, light: -0.06 })
    face(p, { skin: C.ash, w: 12.5, jaw: 9.5, eyes: null, brows: 'sad', brow: C.soot, mouth: null, nose: 1.4, warts: 2 })
    p.path([[23, 33], [25, 35], [28, 35], [30, 33]], INK)
    eye(p, 38, 33, 3.4, '#8a9a5a')
    p.add({ shape: both(ell(38, 33, 4.6, 4.2), (x, y) => y < 34), colors: C.ash, round: 2, light: -0.1, shadow: 0 }).line(34, 34, 42, 34, INK)
    p.paint(ell(CX, 44, 4, 4), INK).paint(ell(CX, 46, 2.6, 1.5), '#8c2a30').line(29, 41, 30, 41, '#f0e6c8').line(34, 41, 35, 41, '#f0e6c8')
    // What is left of the hair, and the earth of the grave still on it
    p.add({ shape: any(...[[22, 24, 16, 34], [26, 20, 22, 10], [33, 19, 36, 8], [40, 21, 47, 12], [43, 25, 50, 33]].map(([a, b, c, d]) => stroke([[a, b, 1.6], [c, d, 0.4]]))), colors: C.soot, round: 1.5, light: 0.04 })
    for (const [x, y] of [[24, 22], [39, 20], [45, 27]]) p.dot(x, y, '#3a2a1a')
  }),

  // She has been taking names
  5: () => card('lair', p => {
    for (let i = 0; i < 7; i++) p.line(CX, 34, CX + Math.cos(i * 0.9) * 60, 34 + Math.sin(i * 0.9) * 60, '#4d4650')
    for (const r of [14, 23, 32]) for (let i = 0; i < 7; i++) p.line(CX + Math.cos(i * 0.9) * r, 34 + Math.sin(i * 0.9) * r, CX + Math.cos((i + 1) * 0.9) * r, 34 + Math.sin((i + 1) * 0.9) * r, '#4d4650')
    for (const s of [-1, 1]) for (const [a, b, c, d] of [[18, 30, 30, 40], [22, 42, 31, 60], [20, 56, 29, 78], [15, 14, 28, 6]]) p.add({ shape: stroke([[CX + s * 8, 46, 2.4], [CX + s * a, b, 2], [CX + s * c, d, 0.7]]), colors: C.soot, round: 2, light: 0.12 })
    p.add({ shape: ell(CX, 74, 17, 16), colors: C.plum, round: 12, relief: strands(2, 2, 3, 4) })
    p.add({ shape: any(poly([[27, 66], [37, 66], [32, 74]]), poly([[32, 74], [37, 82], [27, 82]])), colors: C.crimson, round: 3, light: 0.2, shadow: 0 })
    p.add({ shape: blob([[CX, 16], [45, 22], [47, 36], [42, 48], [CX, 53], [22, 48], [17, 36], [19, 22]]), colors: C.plum, round: 9, relief: strands(2, 2, 3, 7), drop: [1, 4] })
    eye(p, 25.5, 35, 4.6, '#c02a3a', { look: 1 })
    eye(p, 38.5, 35, 4.6, '#c02a3a', { look: -1 })
    for (const [x, y, r] of [[21, 27, 2], [28, 25, 2.2], [36, 25, 2.2], [43, 27, 2]]) eye(p, x, y, r, '#c02a3a')
    for (const s of [-1, 1]) p.add({ shape: stroke([[CX + s * 9, 29, 1.3], [CX + s * 3, 31, 1.3]]), colors: C.black, round: 1 }).add({ shape: stroke([[CX + s * 3, 45, 1.8], [CX + s * 4, 50, 1.4], [CX + s * 1.5, 54, 0.5]]), colors: C.bone, round: 1.5, light: 0.1 })
    p.path([[28, 43], [31, 42], [33, 42], [36, 43]], INK)
    // What it left of the last one
    for (const s of [-1, 1]) p.add({ shape: stroke([[CX + s * 6, 51, 2.2], [CX + s * 9, 58, 1.8], [CX + s * 3, 65, 0.5]]), colors: C.bone, round: 1.5, light: 0.06 })
    gore(p, [[27, 63, 8], [37, 62, 10], [31, 58, 4]])
  }),

  // Counts to two
  6: () => card('hell', p => {
    body(p, C.leather, { w: 26 })
    for (const s of [-1, 1]) p.add({ shape: ell(CX + s * 21, 60, 11, 9), colors: C.goblin, round: 8 })
    neck(p, C.goblin, 8)
    face(p, { skin: C.goblin, w: 15, top: 16, jaw: 13, chin: 52, eyes: 'angry', color: '#e03a20', gap: 6, brows: 'angry', brow: C.black, mouth: null, nose: 1.5, warts: 2 })
    p.paint(poly([[23, 43], [41, 43], [39, 49], [25, 49]]), INK)
    for (const x of [28, 32, 36]) p.paint(poly([[x - 1.6, 43], [x + 1.6, 43], [x, 46]]), '#f0e6c8')
    tusk(p, 24, 49, 9, -1)
    tusk(p, 40, 49, 9, 1)
    // Iron through the brow, and the axe that put it there in others
    for (const s of [-1, 1]) p.add({ shape: stroke([[CX + s * 9, 20, 3.4], [CX + s * 17, 12, 2.6], [CX + s * 16, 2, 0.6]]), colors: C.iron, round: 3, light: 0.06 })
    p.add({ shape: poly([[19, 19], [45, 19], [44, 23.5], [20, 23.5]]), colors: C.iron, round: 2, light: 0.04, drop: [0, 2] })
    pole(p, 54, 96, 50, 58, C.leather, 2)
    p.add({ shape: blob([[46, 46], [57, 48], [64, 58], [60, 70], [52, 66], [46, 62]]), colors: C.iron, round: 4, light: 0.12, drop: [1, 4] })
    hand(p, 53, 80, C.goblin, 5)
    gore(p, [[29, 47, 8], [36, 49, 12], [55, 52, 6], [59, 60, 5]])
  }, [38, 10, '#ff8a2a', 0.5]),

  // Writes down your last words before you say them
  7: () => card('night', p => {
    p.add({ shape: blob([[CX, 40], [46, 50], [52, 74], [50, 98], [14, 98], [12, 74], [18, 50]]), colors: C.soot, round: 10, relief: strands(2.4, 2.6, 12, 5) })
    p.add({ shape: blob([[CX, 12], [44, 18], [47, 32], [42, 46], [CX, 50], [22, 46], [17, 32], [20, 18]]), colors: C.soot, round: 8, relief: strands(2, 2, 5, 9), light: 0.06, drop: [1, 3] })
    for (const [a, b, c, d] of [[28, 13, 22, 5], [32, 12, 32, 3], [36, 13, 42, 6]]) p.add({ shape: stroke([[a, b, 2], [c, d, 0.5]]), colors: C.soot, round: 1.5, light: 0.1 })
    eye(p, 25, 28, 5.4, '#e03a20', { look: 0.6 })
    eye(p, 39, 28, 5.4, '#e03a20', { look: -0.6 })
    p.add({ shape: blob([[28, 34], [36, 34], [37, 40], [33, 52], [29, 40]]), colors: C.iron, round: 4, light: 0.02 }).line(30, 41, 35, 41, INK)
    book(p, 25, 77, C.blood, 14)
    for (const y of [73, 76, 79]) p.line(15, y, 22, y + 1, '#5a1a20')
    p.add({ shape: stroke([[36, 82, 0.8], [44, 68, 2.6], [54, 50, 0.8]]), colors: C.white, round: 2, relief: strands(1, 1, 3, 4) })
    p.add({ shape: blob([[38, 76], [46, 70], [54, 72], [52, 84], [42, 84]]), colors: C.soot, round: 3, relief: strands(1.6, 2, 6, 4), light: 0.06 })
    gore(p, [[33, 49, 8], [31, 46, 3], [20, 76, 5]])
  }),

  // The kiss is free
  8: () => card('night', p => {
    p.add({ shape: mirror(poly([[CX, 60], [24, 40], [12, 26], [8, 60], [14, 80], [CX, 80]]), CX), colors: C.crimson, round: 5, light: -0.1 })
    longHair(p, C.black, { w: 14, long: 64 })
    body(p, C.night, { w: 18 })
    neck(p, C.ash, 4)
    face(p, { skin: C.pale, w: 11, jaw: 7, eyes: 'wink', color: '#c02a3a', brows: 'one', brow: C.black, mouth: 'pout', nose: 0.8, ears: false, cheeks: 1 })
    for (const s of [-1, 1]) p.dot(CX + s * 2, 46, '#f6ecd2').dot(CX + s * 2, 47, '#f6ecd2')
    hair(p, C.black, [[19, 40], [17, 24], [24, 13], [32, 20], [40, 13], [47, 24], [45, 40], [43, 28], [32, 22], [21, 28]])
    p.paint(ell(CX, 56, 2.4, 2.4), '#d03a3a').dot(31, 55, '#ffd0c0')
    bow(p, 15, 72, 19, { colors: C.crimson, s: -1 })
    hand(p, 12, 72, C.pale, 3)
    hand(p, 25, 72, C.pale, 3)
    p.path([[CX - 2, 48], [CX - 2, 51]], '#8c1a24').dot(CX - 2, 52, '#b3261f')
  }),

  // Wakes the dead by shouting
  9: () => card('grave', p => {
    body(p, C.night, { w: 21 })
    hood(p, C.plum, { back: true, top: 9 })
    face(p, { skin: C.pale, w: 11.5, eyes: 'cross', color: '#4aa05a', brows: 'angry', brow: C.black, mouth: null, nose: 1.6, ears: false })
    p.paint(ell(CX, 44.5, 5, 4.6), INK).paint(ell(CX, 47, 3.4, 1.8), '#8c2a30').line(28, 41, 36, 41, '#f0e6c8')
    hair(p, C.black, [[20, 26], [22, 17], [32, 14], [42, 17], [44, 26], [38, 21], [32, 27], [26, 21]])
    hood(p, C.plum, { hole: [12.5, 16.5], top: 8, w: 17 })
    pole(p, 52, 96, 52, 44, C.leather)
    bones(p, { cx: 52, cy: 36, s: 0.55, lights: '#5aff7a' })
    hand(p, 52, 72, C.pale, 4)
    // The neighbours get up
    for (const [x, y] of [[8, 76], [20, 84]]) p.add({ shape: any(stroke([[x, 96, 2.6], [x, y, 2.2]]), ...[-3, -1, 1, 3].map(k => stroke([[x, y, 1.6], [x + k * 1.4, y - 6 + Math.abs(k) * 0.7, 0.9]]))), colors: C.goblin, round: 2, light: 0.08 })
    for (const [x, r] of [[10, 4], [10, 8]]) p.path([[x + r, 40 - r], [x - r / 2 + 2, 44], [x + r, 48 + r]], '#8ac890')
  }, [50, 36, '#5aff7a', 0.45]),

  // Cannot find the helmet
  10: () => card('night', p => {
    body(p, C.night, { w: 24 })
    plate(p, C.soot, C.crimson, { w: 20, size: 12 })
    p.add({ shape: ell(CX, 51, 11, 4.6), colors: C.iron, round: 3, light: 0.1 }).paint(ell(CX, 51, 8.4, 3), INK)
    // Empty collar, with smoke where the head should be
    p.add({ shape: blob([[CX, 50], [27, 42], [32, 34], [26, 26], [31, 17], [29, 8], [37, 16], [35, 25], [41, 34], [37, 42]]), colors: C.plum, round: 5, light: 0.08, relief: (x, y) => noise(x / 3, y / 3, 4) * 4 })
    for (const s of [-1, 1]) p.paint(ell(CX + s * 4 + 1, 34, 2, 2.4), '#ff5a3a').dot(CX + s * 4 + 1, 34, '#fff0c0').glow(CX + s * 4, 34, 10, '#ff4a2a', 0.8)
    // Here it is, upside down under the arm
    p.add({ shape: blob([[38, 62], [58, 60], [60, 76], [54, 88], [43, 88], [37, 78]]), colors: C.iron, round: 7, light: 0.06, drop: [1, 4] })
    p.paint(poly([[42, 71], [56, 69], [56, 73], [42, 75]]), INK).line(49, 62, 49, 86, '#0d0c14')
    p.add({ shape: stroke([[58, 60, 2.4], [62, 50, 1.6], [60, 42, 0.6]]), colors: C.crimson, round: 2 })
    sword(p, 12, 78, 8, 30, { colors: C.soot, hilt: C.crimson, w: 3 })
    hand(p, 12, 83, C.soot, 4.6)
  }, [34, 32, '#ff4a2a', 0.35]),

  // The recipe asks for a little bit of you
  11: () => card('lair', p => {
    for (const s of [-1, 1]) hair(p, C.red, [[CX + s * 8, 24], [CX + s * 17, 28], [CX + s * 21, 44], [CX + s * 17, 60], [CX + s * 11, 50]])
    body(p, C.plum, { w: 19 })
    neck(p, C.goblin, 4)
    face(p, { skin: C.goblin, w: 11.5, jaw: 6, chin: 51, eyes: 'side', color: '#c03a2a', brows: 'evil', brow: C.red, mouth: 'missing', nose: 2, warts: 4, ears: false })
    p.add({ shape: blob([[17, 25], [25, 12], [32, 1], [42, -2], [52, 6], [44, 7], [42, 14], [47, 25], [CX, 28]]), colors: C.night, round: 6, light: 0.08, relief: (x, y) => noise(x / 6, y / 4, 5) * 3, drop: [1, 4] })
    p.add({ shape: ell(CX, 25, 26, 4.2), colors: C.night, round: 3, light: 0.12, drop: [1, 4] })
    p.add({ shape: poly([[20, 18], [44, 18], [46, 23], [18, 23]]), colors: C.crimson, round: 2 })
    p.add({ shape: both(ell(CX, 78, 20, 15), (x, y) => y > 72), colors: C.soot, round: 8, light: 0.06, drop: [1, 4] })
    p.add({ shape: ell(CX, 72, 21, 4.4), colors: C.soot, round: 2, light: 0.18 })
    p.paint(ell(CX, 72, 17.5, 2.8), '#b0243a').paint(ell(27, 71.5, 5, 1), '#f0606a')
    for (const [x, y, r] of [[22, 66, 2.4], [40, 64, 3], [31, 61, 1.6], [46, 58, 1.6]]) p.paint(but(ell(x, y, r, r), ell(x, y, r - 1, r - 1)), '#f0707a').dot(x - 1, y - 1, '#ffffff')
    p.add({ shape: stroke([[44, 72, 1.8], [46, 64, 1.8]]), colors: C.bone, round: 2, light: 0.1 }).add({ shape: any(ell(44.5, 62, 2, 2), ell(48, 62.5, 2, 2)), colors: C.bone, round: 2, light: 0.1 })
    pole(p, 22, 71, 12, 50, C.leather, 1.6)
    hand(p, 13, 54, C.goblin, 3.8)
  }, [32, 70, '#ff4a5a', 0.45]),

  // The diagnosis is always the same, and so is the price
  12: () => card('grave', p => {
    body(p, C.soot, { w: 21 })
    p.add({ shape: blob([[CX, 14], [42, 18], [47, 32], [44, 48], [CX, 56], [20, 48], [17, 32], [22, 18]]), colors: C.leather, round: 7, relief: (x, y) => (Math.abs(x - 32) < 0.8 && y < 26 ? -2 : 0) })
    for (const s of [-1, 1]) p.add({ shape: ell(CX + s * 7, 32, 5.6, 5.6), colors: C.brass, round: 2, light: 0.1 }).paint(ell(CX + s * 7, 32, 3.8, 3.8), '#173a30').paint(ell(CX + s * 7, 32, 2.2, 2.4), '#7affc0').dot(CX + s * 7 - 1, 30, '#ffffff').glow(CX + s * 7, 32, 8, '#5affb0', 0.5)
    p.add({ shape: blob([[26, 37], [37, 36], [38, 44], [30, 58], [20, 68], [23, 54]]), colors: C.bone, round: 5, light: 0, drop: [2, 3] }).path([[34, 46], [28, 56], [21, 66]], '#5a4838')
    p.dot(28, 46, INK).dot(29, 46, INK)
    p.add({ shape: poly([[21, 3], [43, 3], [45, 20], [19, 20]]), colors: C.soot, round: 4, light: 0.06, drop: [1, 3] })
    p.add({ shape: ell(CX, 20, 23, 3.8), colors: C.soot, round: 3, light: 0.14, drop: [1, 4] })
    p.add({ shape: poly([[20, 14], [44, 14], [45, 18], [20, 18]]), colors: C.crimson, round: 1.5 })
    // The bill
    p.add({ shape: poly([[42, 60], [60, 57], [62, 84], [44, 87]]), colors: C.bone, round: 2, light: 0.12, drop: [1, 3] })
    for (const y of [64, 68, 72]) p.line(46, y, 57, y - 2, '#6b5a44')
    p.paint(ell(54, 79, 3.4, 3.4), '#b83226').dot(53, 78, '#f09080')
    hand(p, 43, 76, C.leather, 4)
    pole(p, 8, 96, 14, 60, C.leather)
    hand(p, 11, 78, C.leather, 4)
  }, [32, 32, '#5affb0', 0.25]),

  // Bonus: whoever stays, lives
  13: () => card('dusk', p => {
    body(p, C.leather, { w: 27 })
    for (const s of [-1, 1]) {
      p.add({ shape: ell(CX + s * 22, 61, 12, 10), colors: C.blush, round: 8 })
      bones(p, { cx: CX + s * 22, cy: 56, s: 0.6, lights: null })
    }
    neck(p, C.blush, 9)
    face(p, { w: 15, top: 15, jaw: 14, chin: 52, gap: 6, eyes: 'angry', color: '#7a4a1a', brows: 'angry', brow: C.red, mouth: 'teeth', nose: 2 })
    hair(p, C.red, [[CX - 4, 22], [CX - 5, 8], [CX, 2], [CX + 5, 8], [CX + 4, 22]])
    moustache(p, C.red, { w: 13, y: 41, curl: -1.6 })
    p.add({ shape: stroke([[22, 24, 0.8], [27, 40, 0.8]]), colors: C.crimson, round: 1, light: 0.16 })
    p.add({ shape: stroke([[10, 92, 2], [26, 74, 2.2], [40, 80, 2.2], [54, 70, 2]]), colors: C.bone, round: 2, light: 0.06 })
    p.add({ shape: any(ell(52, 67, 3, 3), ell(56, 71, 3, 3), ell(9, 90, 3, 3), ell(13, 94, 3, 3)), colors: C.bone, round: 3, light: 0.06 })
    hand(p, 22, 80, C.blush, 5.4)
    hand(p, 45, 78, C.blush, 5.4)
    p.path([[33, 72], [35, 75], [32, 78], [35, 82]], '#f6e0a0')
  }),

  // Started with the entrance. The entrance was a door
  14: () => card('lair', p => {
    p.add({ shape: blob([[CX, 8], [52, 16], [61, 42], [60, 72], [50, 99], [14, 99], [4, 72], [3, 42], [12, 16]]), colors: C.blood, round: 14, relief: (x, y) => noise(x / 3, y / 3, 7) * 2.6 })
    for (const s of [-1, 1]) p.add({ shape: stroke([[CX + s * 14, 14, 4], [CX + s * 24, 8, 3], [CX + s * 28, 0, 0.8]]), colors: C.bone, round: 3 })
    eye(p, 20, 27, 6, '#c8a020', { look: 1 })
    eye(p, 44, 27, 6, '#c8a020', { look: -1 })
    eye(p, 32, 20, 4, '#c8a020')
    p.paint(blob([[8, 46], [20, 41], [32, 43], [44, 41], [56, 46], [55, 66], [44, 80], [20, 80], [9, 66]]), '#1c060c')
    p.add({ shape: blob([[22, 72], [32, 64], [44, 70], [46, 84], [34, 92], [24, 84]]), colors: C.pink, round: 5, bumps: [[34, 78, 1.2, 10, -2]] })
    for (let i = 0; i < 6; i++) {
      const x = 12 + i * 8
      p.add({ shape: poly([[x - 3.4, 43 + Math.abs(i - 2.5) * 0.4], [x + 3.4, 43 + Math.abs(i - 2.5) * 0.4], [x, 54]]), colors: C.bone, round: 2, light: 0.08, shadow: 0 })
      if (i !== 2 && i !== 3) p.add({ shape: poly([[x - 3, 78 - Math.abs(i - 2.5) * 3], [x + 3, 78 - Math.abs(i - 2.5) * 3], [x, 68 - Math.abs(i - 2.5) * 3]]), colors: C.bone, round: 2, light: 0.04, shadow: 0 })
    }
    // Those who came in before
    for (const [x, y, s] of [[26, 58, 0.42], [39, 55, 0.5]]) bones(p, { cx: x, cy: y, s, lights: null })
    gore(p, [[20, 46, 14], [36, 46, 10], [46, 45, 16], [30, 76, 10]])
  }, [32, 60, '#d8402a', 0.35]),

  // Toxic, but calls it honesty
  15: () => card('grave', p => {
    body(p, C.moss, { w: 22 })
    p.add({ shape: blob([[CX, 26], [43, 30], [45, 44], [41, 56], [CX, 60], [23, 56], [19, 44], [21, 30]]), colors: C.bone, round: 8, light: -0.04 })
    p.add({ shape: both(blob([[CX, 2], [50, 8], [62, 24], [59, 33], [CX, 30], [5, 33], [2, 24], [14, 8]]), (x, y) => y < 34), colors: C.crimson, round: 10, drop: [1, 5], shadow: 0.8 })
    for (const [x, y, r] of [[18, 16, 4.4], [34, 10, 5], [48, 20, 4], [31, 24, 3], [8, 26, 2.4], [56, 28, 2]]) p.add({ shape: ell(x, y, r, r * 0.8), colors: C.bone, round: 3, light: 0.16, shadow: 0.2 })
    for (const s of [-1, 1]) {
      eye(p, CX + s * 6, 40, 4, '#7a3a8a', { look: -s })
      p.add({ shape: both(ell(CX + s * 6, 40, 5, 4.6), (x, y) => y < 39.5), colors: C.bone, round: 2, light: -0.14, shadow: 0 }).line(CX + s * 6 - 4, 40, CX + s * 6 + 4, 40, INK)
    }
    p.paint(blob([[23, 47], [32, 45.500], [41, 47], [38, 54], [32, 56], [26, 54]]), '#14060a')
    for (const x of [25.5, 29, 32.5, 36, 39]) p.paint(poly([[x - 1.3, 46.4], [x + 1.3, 46.4], [x, 50.6]]), '#cdbf9c').paint(poly([[x - 0.4, 54.6], [x + 1.8, 54.6], [x + 0.8, 51]]), '#a39476')
    pole(p, 53, 96, 51, 48, C.leather, 2)
    p.add({ shape: ell(51, 48, 8, 4), colors: C.plum, round: 3, light: 0.12 })
    hand(p, 52, 74, C.bone, 4)
    for (const [x, y] of [[10, 44], [7, 54], [15, 60], [56, 60], [12, 72], [20, 66]]) p.dot(x, y, '#b8ff6a').glow(x, y, 4, '#8aff4a', 0.5)
    // Roots through the flesh, and the rot running down
    for (const pts of [[[21, 32], [24, 38], [22, 46]], [[43, 32], [41, 37], [44, 45]], [[32, 31], [31, 35], [33, 38]]]) p.hair(pts, '#2a1c1a').hair(pts.map(([x, y]) => [x + 0.5, y]), '#4a3028')
    gore(p, [[18, 30, 9], [47, 30, 7], [30, 55, 9]])
  }, [32, 40, '#a0e04a', 0.25]),

  // Seven people, and none agrees about dinner
  16: () => card('night', p => {
    body(p, C.leather, { w: 27 })
    for (const s of [-1, 1]) p.add({ shape: stroke([[CX + s * 9, 46, 2.2], [CX + s * 15, 45, 3]]), colors: C.iron, round: 2, light: 0.14 })
    face(p, { skin: C.corpse, w: 14, top: 10, jaw: 13, chin: 52, cy: 31, eyes: null, brows: null, mouth: 'frown', nose: 1.6, ears: false })
    p.stain((x, y) => x > 34 + noise(1, y / 4, 3) * 4 && y < 36 && y > 8 && p.rampAt(x, y) === C.corpse, C.rot)
    p.stain((x, y) => x < 30 && y > 37 && p.rampAt(x, y) === C.corpse, C.ash)
    eye(p, 25.5, 30, 4.8, '#4a8ab0', { look: -1.8 })
    eye(p, 39, 31, 3.2, '#8a5a2a', { look: 1 })
    p.add({ shape: stroke([[20, 24, 1.8], [30, 24, 1.8]]), colors: C.black, round: 1.5 }).add({ shape: stroke([[35, 25, 1.2], [43, 22, 1]]), colors: C.black, round: 1.5 })
    hair(p, C.black, [[17, 24], [17, 10], [24, 5], [40, 5], [47, 10], [47, 22], [43, 14], [37, 18], [32, 13], [26, 18], [21, 14]])
    const stitch = (pts) => { p.path(pts, '#1a1014'); for (const [x, y] of pts) p.line(x - 1.6, y, x + 1.6, y, '#1a1014') }
    stitch([[35, 18], [36, 22], [35, 26], [36, 30], [35, 35]])
    for (const x of [20, 23, 26, 29]) p.line(x, 36, x, 39, '#1a1014')
    p.line(18, 37, 31, 38, '#1a1014')
    for (const [x, y, c] of [[14, 66, C.corpse], [48, 72, C.blush], [30, 78, C.rot]]) {
      p.add({ shape: poly([[x - 7, y - 5], [x + 6, y - 6], [x + 7, y + 6], [x - 6, y + 7]]), colors: c, round: 2, shadow: 0.2, light: 0.04 })
      for (const k of [-4, 0, 4]) p.line(x + k, y - 7, x + k, y - 4, '#e0d4b4').line(x + k, y + 5, x + k, y + 8, '#e0d4b4')
    }
    gore(p, [[35, 36, 8], [24, 39, 5], [48, 66, 7]])
  }),

  // Not allowed to torture without supervision
  17: () => card('hell', p => {
    body(p, C.night, { w: 20 })
    plate(p, C.iron, C.crimson, { w: 17, size: 9 })
    p.add({ shape: cross(CX, 92, 7, -24, 1.6), colors: C.crimson, round: 1.5, light: 0.16 })
    neck(p, C.crimson, 4)
    horns(p, C.soot, { out: 14, up: 13 })
    face(p, { skin: C.crimson, w: 12, jaw: 8, eyes: 'glow', color: '#e0a020', brows: 'sad', brow: C.black, mouth: 'grin', nose: 1.3, ears: false })
    for (const s of [-1, 1]) p.add({ shape: poly([[CX + s * 11, 30], [CX + s * 21, 25], [CX + s * 12, 38]]), colors: C.crimson, round: 2 })
    hair(p, C.black, [[22, 22], [26, 14], [32, 17], [38, 14], [42, 22], [36, 20], [32, 24], [28, 20]])
    pole(p, 12, 96, 12, 34, C.iron, 1.4)
    p.add({ shape: any(stroke([[12, 36, 1.2], [12, 18, 0.8]]), stroke([[6, 30, 1.2], [6, 20, 0.8]]), stroke([[18, 30, 1.2], [18, 20, 0.8]]), stroke([[6, 30, 1.2], [18, 30, 1.2]])), colors: C.iron, round: 1.5, light: 0.18 })
    hand(p, 12, 68, C.crimson, 4)
    gore(p, [[12, 24, 8], [18, 23, 5], [6, 24, 6]])
  }),

  // Dead for six centuries, thinks it is the flu
  18: () => card('night', p => {
    body(p, C.night, { w: 24 })
    plate(p, C.soot, C.steel, { w: 20, size: 11 })
    bones(p, { cy: 30, lights: '#7ad8ff' })
    crown(p, C.steel, { y: 15, w: 11.5, h: 11, gems: '#5ac8ff' })
    // Ribs of steel at the throat, and the cold that comes out of them
    for (const s of [-1, 1]) for (const y of [48, 52]) p.add({ shape: stroke([[CX + s * 2, y + 2, 1.8], [CX + s * 10, y, 1.8], [CX + s * 15, y - 5, 0.6]]), colors: C.steel, round: 2, light: 0.04 })
    p.glow(CX, 60, 18, '#5ac8ff', 0.6).paint(poly([[CX, 55], [34.5, 61], [CX, 68], [29.5, 61]]), '#9ae4ff')
    // A grimoire, held in a hand of bone
    p.add({ shape: poly([[38, 66], [56, 64], [57, 82], [39, 84]]), colors: C.blue, round: 2, light: 0.08, drop: [1, 3] }).line(47, 65, 48, 83, '#0d1626')
    p.paint(ell(47.5, 74, 2.2, 2.2), '#5ac8ff').glow(47.5, 74, 8, '#6ac8ff', 0.5)
    hand(p, 40, 77, C.bone, 3.6)
  }, [32, 30, '#6ac8ff', 0.4]),

  // Carries his own tombstone, to make the most of the trip
  19: () => card('grave', p => {
    p.add({ shape: any(ell(CX, 24, 27, 22), poly([[5, 24], [59, 24], [60, 90], [4, 90]])), colors: C.stone, round: 4, light: -0.12, relief: (x, y) => noise(x / 3, y / 3, 6) * 2 })
    for (const [x, w] of [[10, 5], [49, 5]]) p.line(x, 14, x + w, 14, '#2a2a30').line(x, 18, x + w - 1, 18, '#2a2a30')
    p.path([[54, 26], [51, 32], [55, 38], [52, 44]], '#1c1c22')
    body(p, C.soot, { w: 23 })
    plate(p, C.iron, C.brass, { w: 19, size: 11 })
    bones(p, { cy: 33, lights: '#ff6a3a' })
    helmet(p, C.iron, { top: 10, brim: 26, w: 14, nasal: false, trim: C.brass })
    p.add({ shape: poly([[CX - 2, 12], [CX + 2, 12], [CX, 0]]), colors: C.brass, round: 2, light: 0.1 })
    moustache(p, C.white, { w: 12, y: 40, curl: 0.8 })
    for (const s of [-1, 1]) p.add({ shape: stroke([[CX + s * 6, 54, 1.8], [CX + s * 14, 74, 1.8], [CX + s * 10, 98, 1.8]]), colors: C.leather, round: 2, relief: (x, y) => (Math.floor(y) % 3 ? 0 : -1) })
    for (const [x, c] of [[26, '#d0403a'], [32, '#f0c860'], [38, '#5a9ac0']]) p.line(x, 64, x, 68, c).line(x + 1, 64, x + 1, 68, c).paint(ell(x + 0.5, 71, 1.8, 1.8), '#f0cb66')
  }, [32, 32, '#ff7a3a', 0.35]),

  // One eye, and it knows everything you hold
  20: () => card('arcane', p => {
    const stalks = [[12, 20], [20, 8], [32, 3], [44, 8], [53, 20]]
    for (const [x, y] of stalks) p.add({ shape: stroke([[CX + (x - CX) * 0.5, 28, 3], [x, y + 8, 2], [x, y, 1.8]]), colors: C.plum, round: 2, light: 0.02 })
    p.add({ shape: ell(CX, 46, 26, 25), colors: C.plum, round: 16, relief: (x, y) => noise(x / 3, y / 3, 5) * 2.6 })
    for (const [x, y] of stalks) eye(p, x, y, 3, '#3a9a5a', { look: (CX - x) / 20 })
    p.paint(ell(CX, 40, 14.5, 12), INK)
    p.add({ shape: ell(CX, 40, 13.4, 10.8), colors: C.white, round: 10, light: 0.16, shadow: 0 })
    p.add({ shape: ell(CX, 40, 7.4, 7.6), colors: C.goblin, round: 5, light: 0.16, shadow: 0, relief: (x, y) => Math.sin(Math.atan2(y - 40, x - 32) * 14) }).paint(ell(CX, 40, 1.8, 6.6), INK).paint(ell(29, 37, 1.8, 1.6), '#ffffff')
    for (let i = 0; i < 14; i++) { const a = i * 0.45 + 0.2; p.hair([[CX + Math.cos(a) * 13, 40 + Math.sin(a) * 10.4], [CX + Math.cos(a + 0.12) * 10.5, 40 + Math.sin(a + 0.12) * 8.6], [CX + Math.cos(a) * 8, 40 + Math.sin(a) * 7.6]], '#9a2a3a') }
    p.add({ shape: both(ell(CX, 40, 15.4, 13), (x, y) => y < 34.5 - Math.abs(x - CX) * 0.14), colors: C.plum, round: 3, light: 0.06 })
    p.paint(blob([[12, 57], [32, 55.5], [52, 57], [44, 67], [32, 70], [20, 67]]), '#14050b')
    for (let i = 0; i < 9; i++) { const x = 16 + i * 4; p.add({ shape: poly([[x - 1.8, 56.6], [x + 1.8, 56.6], [x, 62.6]]), colors: C.bone, round: 1.2, light: 0.04, shadow: 0 }).add({ shape: poly([[x - 1.6, 69 - Math.abs(i - 4) * 1.2], [x + 1.8, 69 - Math.abs(i - 4) * 1.2], [x + 1, 63.4]]), colors: C.bone, round: 1.2, light: -0.04, shadow: 0 }) }
    for (const [x, y, d] of [[18, 70, -6], [27, 72, -2], [38, 72, 3], [47, 69, 7]]) p.add({ shape: stroke([[x, y - 4, 2.6], [x + d, y + 12, 1.8], [x + d * 0.4, y + 24, 0.7]]), colors: C.plum, round: 2, light: -0.02 })
    gore(p, [[24, 64, 10], [40, 65, 12]])
  }, [32, 40, '#b07aff', 0.3]),

  // By day decoration, by night the tithe
  21: () => card('night', p => {
    batWings(p, C.stone, { y: 46, span: 31, up: 36 })
    body(p, C.stone, { w: 18, folds: 1 })
    horns(p, C.stone, { out: 15, up: 13 })
    for (const s of [-1, 1]) p.add({ shape: poly([[CX + s * 10, 30], [CX + s * 22, 22], [CX + s * 13, 40]]), colors: C.stone, round: 3 })
    face(p, { skin: C.stone, w: 13, jaw: 11, chin: 50, eyes: 'up', color: '#c08a20', brows: 'sad', brow: C.stone, mouth: 'smile', nose: 1.8, ears: false })
    for (const s of [-1, 1]) tusk(p, CX + s * 5, 44, 5)
    p.path([[38, 18], [36, 22], [39, 25], [37, 28]], '#16161c')
    p.stain(any(ell(20, 60, 5, 3), ell(45, 70, 4, 5), ell(24, 20, 4, 2)), C.grass, -0.02)
    p.add({ shape: any(poly([[26, 82], [30, 62], [32, 60], [32, 84]]), poly([[38, 82], [34, 62], [32, 60], [32, 84]])), colors: C.stone, round: 3, light: 0.12 }).line(32, 61, 32, 82, '#16161c')
    for (const [x, y] of [[24, 66], [23, 70], [24, 74], [27, 78], [37, 78], [40, 74], [41, 70], [40, 66]]) p.paint(ell(x, y, 1.2, 1.2), '#c08a3a')
    p.paint(any(poly([[31, 80], [33, 80], [33, 90], [31, 90]]), poly([[28, 83], [36, 83], [36, 85], [28, 85]])), '#e8c060')
  }, [32, 18, '#c8d0e8', 0.3]),

  // No reflection: the hair is an act of faith
  22: () => card('night', p => {
    p.add({ shape: mirror(poly([[CX, 62], [22, 46], [8, 22], [5, 60], [10, 90], [CX, 90]]), CX), colors: C.crimson, round: 6, light: -0.04 })
    body(p, C.soot, { w: 19 })
    p.add({ shape: poly([[25, 52], [39, 52], [35, 74], [32, 78], [29, 74]]), colors: C.white, round: 3 })
    neck(p, C.ash, 5)
    face(p, { skin: C.pale, w: 12, jaw: 8.5, top: 12, eyes: 'sleepy', color: '#d02a2a', brows: 'evil', brow: C.black, mouth: 'fangs', nose: 1.5 })
    for (const s of [-1, 1]) p.add({ shape: poly([[CX + s * 11, 30], [CX + s * 18, 21], [CX + s * 13, 38]]), colors: C.pale, round: 2 })
    for (const s of [-1, 1]) hair(p, C.black, [[CX + s * 11, 22], [CX + s * 14, 24], [CX + s * 13, 34], [CX + s * 11, 34]])
    hair(p, C.black, [[20, 24], [20, 14], [26, 8], [32, 13], [38, 8], [44, 14], [44, 24], [39, 17], [32, 20], [25, 17]])
    // What he drinks
    p.add({ shape: any(both(ell(13, 64, 7, 9), (x, y) => y > 62), stroke([[13, 72, 1.2], [13, 83, 1.2]]), ell(13, 85, 5, 1.8)), colors: C.steel, round: 3, light: 0.06 }).paint(ell(13, 62.5, 6, 1.6), '#8c1a22').paint(ell(11, 62.2, 2, 0.6), '#d8503a')
    hand(p, 13, 77, C.pale, 3.6)
    gore(p, [[16, 64, 9], [34, 46, 5]])
  }, [32, 30, '#c8506a', 0.3]),

  // It is not fire: it is reflux
  23: () => card('hell', p => {
    batWings(p, C.plum, { y: 48, span: 31, up: 34 })
    p.add({ shape: blob([[22, 99], [19, 72], [25, 46], [39, 46], [45, 72], [42, 99]]), colors: C.soot, round: 8, relief: (x, y) => Math.sin(y * 1.2) * 0.9, light: 0.04 })
    p.add({ shape: blob([[CX, 50], [40, 66], [39, 99], [25, 99], [24, 66]]), colors: C.goblin, round: 4, relief: (x, y) => (Math.floor(y) % 5 === 0 ? -1.6 : 0) })
    horns(p, C.bone, { y: 19, out: 17, up: 17 })
    p.add({ shape: blob([[CX, 13], [44, 18], [47, 30], [43, 38], [46, 48], [38, 55], [26, 55], [18, 48], [21, 38], [17, 30], [20, 18]]), colors: C.soot, round: 8, bumps: [[CX, 42, 9, 4, 3]], light: 0.06, drop: [1, 4] })
    for (const s of [-1, 1]) {
      eye(p, CX + s * 7, 28, 4, '', { white: '#f0c040', slit: true })
      p.add({ shape: both(ell(CX + s * 7, 28, 5.2, 5), (x, y) => y < 27 + (x - CX - s * 7) * s * 0.3), colors: C.soot, round: 2, light: 0, shadow: 0 })
      p.paint(ell(CX + s * 3.6, 40, 1.4, 1), INK)
      p.glow(CX + s * 4, 38, 7, '#ff6a2a', 0.5)
    }
    p.paint(blob([[20, 46], [32, 44], [44, 46], [41, 53], [32, 56], [23, 53]]), '#2a0808').paint(blob([[25, 49], [32, 47], [39, 49], [36, 54], [28, 54]]), '#f0702a').paint(ell(32, 51, 3.6, 2), '#ffd45a')
    for (const x of [23, 28, 36, 41]) p.paint(poly([[x - 1.6, 45], [x + 1.6, 45], [x, 49]]), '#f0e6c8')
    p.glow(32, 51, 20, '#ff7a24', 0.6)
    flame(p, 25, 60, 0.9)
    flame(p, 38, 63, 1.1)
    // A claw that has just closed on somebody
    p.add({ shape: stroke([[52, 92, 5], [44, 80, 4], [36, 76, 3]]), colors: C.soot, round: 4, light: 0.1 })
    for (const k of [-3, 0, 3]) p.paint(poly([[34, 75 + k], [34, 77 + k], [29, 77 + k]]), '#f0e6c8')
    gore(p, [[33, 76, 10], [30, 79, 7], [41, 84, 6]])
  }, [32, 50, '#ff7a24', 0.4]),

  // When it falls, it will be on top
  24: () => card('grave', p => {
    p.add({ shape: blob([[3, 95], [4, 60], [15, 50], [49, 50], [60, 60], [61, 95]]), colors: C.stone, round: 8, relief: (x, y) => noise(x / 4, y / 4, 4) * 3.4 })
    for (const s of [-1, 1]) p.add({ shape: poly([[CX + s * 10, 54], [CX + s * 18, 42], [CX + s * 31, 50], [CX + s * 33, 66], [CX + s * 18, 70]]), colors: C.stone, round: 6, relief: (x, y) => noise(x / 3, y / 3, 8) * 2.6, light: 0.04, drop: [1, 4] })
    p.add({ shape: poly([[16, 50], [13, 24], [20, 10], [34, 7], [47, 12], [51, 28], [48, 50], [32, 54]]), colors: C.stone, round: 8, relief: (x, y) => noise(x / 4, y / 4, 2) * 3, light: 0.04, drop: [1, 5] })
    for (const s of [-1, 1]) {
      p.paint(poly([[CX + s * 3, 30], [CX + s * 12, 26], [CX + s * 12, 33], [CX + s * 4, 34]]), INK).paint(ell(CX + s * 7.5, 30.8, 2.2, 1.9), '#7aff9a').glow(CX + s * 7.5, 31, 9, '#4aff8a', 0.7)
      p.add({ shape: poly([[CX + s * 1, 28], [CX + s * 14, 20], [CX + s * 15, 25], [CX + s * 3, 31]]), colors: C.stone, round: 2, light: 0.12 })
    }
    p.paint(poly([[22, 41], [42, 40], [41, 46], [35, 44], [30, 47], [24, 45]]), INK)
    // Cracks, and the bits that have already left
    for (const pts of [[[36, 8], [33, 14], [37, 19], [34, 25]], [[46, 34], [42, 38], [45, 44]], [[28, 56], [32, 64], [27, 72], [33, 80], [30, 88]], [[12, 56], [16, 64], [12, 70]]]) p.path(pts, '#0e0e12').path(pts.map(([x, y]) => [x + 1, y]), '#4aff8a')
    p.glow(30, 72, 12, '#4aff8a', 0.5)
    for (const [x, y, r] of [[57, 36, 4], [6, 40, 3], [60, 20, 2.4], [4, 22, 2]]) p.add({ shape: poly([[x - r, y - r * 0.6], [x + r * 0.5, y - r], [x + r, y + r * 0.5], [x - r * 0.4, y + r]]), colors: C.stone, round: 2, light: 0.08 })
    for (const [x, y] of [[24, 9], [44, 13], [50, 46]]) p.add({ shape: ell(x, y, 5, 2.6), colors: C.grass, round: 2, light: 0.1, relief: strands(1.4, 1.4, 3, 4) })
    gore(p, [[12, 64, 12], [50, 62, 14], [25, 88, 6]])
  }),

  // Three heads, three opinions, one hunger
  25: () => card('lair', p => {
    const head = (cx, cy, s, colors, mood) => {
      p.add({ shape: blob([[cx, cy - 12 * s], [cx + 10 * s, cy - 7 * s], [cx + 10 * s, cy + 3 * s], [cx + 8 * s, cy + 13 * s], [cx, cy + 17 * s], [cx - 8 * s, cy + 13 * s], [cx - 10 * s, cy + 3 * s], [cx - 10 * s, cy - 7 * s]]), colors, round: 6 * s, bumps: [[cx, cy + 9 * s, 6 * s, 4 * s, 2]], relief: (x, y) => Math.sin(x * 1.6) * Math.sin(y * 1.6) * 0.6, drop: [1, 4], shadow: 0.8 })
      for (const k of [-1, 1]) {
        eye(p, cx + k * 5 * s, cy - 1, 3.6 * s, '#a02a2a', { look: mood === 'side' ? 1.6 : -k * 0.6, white: '#f4dc7a', slit: mood !== 'side' })
        if (mood === 'angry') p.add({ shape: stroke([[cx + k * 9 * s, cy - 7 * s, 1.5], [cx + k * 2 * s, cy - 3.5 * s, 1.5]]), colors, round: 1.5, light: -0.1 })
        if (mood === 'tired') p.add({ shape: both(ell(cx + k * 5 * s, cy - 1, 4.8 * s, 4.6 * s), (x, y) => y < cy - 0.4), colors, round: 2, shadow: 0 })
        p.dot(cx + k * 2, cy + 7 * s, INK)
        p.add({ shape: stroke([[cx + k * 6 * s, cy - 9 * s, 2 * s], [cx + k * 9 * s, cy - 17 * s, 0.5]]), colors: C.bone, round: 1.5 })
      }
      const y = cy + 11 * s
      if (mood === 'angry') { p.paint(ell(cx, y + 1, 5 * s, 2.6 * s), '#2a080c'); for (const x of [-3, 0, 3]) p.paint(poly([[cx + x - 1.2, y - 1], [cx + x + 1.2, y - 1], [cx + x, y + 2]]), '#f0e6c8') } else p.path(mood === 'side' ? [[cx - 5 * s, y], [cx, y + 1], [cx + 5 * s, y - 2]] : [[cx - 5 * s, y + 2], [cx, y], [cx + 5 * s, y + 2]], INK)
    }
    p.add({ shape: blob([[10, 99], [12, 78], [22, 66], [42, 66], [52, 78], [54, 99]]), colors: C.teal, round: 9 })
    for (const [x, y] of [[13, 38], [51, 38]]) p.add({ shape: stroke([[CX + (x - CX) * 0.4, 88, 7], [x, 70, 6], [x, y, 5.4]]), colors: C.teal, round: 5, relief: (a, b) => (Math.floor(b) % 4 === 0 ? -1.4 : 0) })
    head(13, 32, 0.92, C.teal, 'tired')
    head(51, 34, 0.92, C.teal, 'side')
    p.add({ shape: stroke([[CX, 92, 9], [CX, 60, 7.4], [CX, 36, 6]]), colors: C.teal, round: 6, light: 0.06, relief: (a, b) => (Math.floor(b) % 4 === 0 ? -1.4 : 0), drop: [1, 4] })
    head(CX, 27, 1.12, C.teal, 'angry')
  }),

  // Left heaven, and took the harp
  26: () => card('dusk', p => {
    wings(p, C.soot, { y: 46, span: 31, up: 38, light: 0 })
    body(p, C.night, { w: 18 })
    neck(p, C.blush, 4)
    face(p, { skin: C.pale, w: 11, eyes: 'angry', color: '#b03040', brows: 'one', brow: C.blond, mouth: 'smirk', nose: 1 })
    hair(p, C.blond, [[19, 36], [17, 24], [23, 13], [36, 11], [46, 20], [45, 36], [42, 26], [34, 28], [27, 20], [22, 28]])
    // The halo, broken and unlit
    p.add({ shape: but(ell(42, 8, 12, 3.8), ell(42, 8, 9.4, 2)), colors: C.iron, round: 1.5, light: 0.1 }).line(30, 10, 34, 14, '#6a6d78')
    for (const [x, y] of [[50, 12], [54, 5]]) p.dot(x, y, '#ffe07a')
    // The sword that was blessed once
    sword(p, 14, 74, 26, 24, { w: 3, colors: C.soot, hilt: C.iron })
    hand(p, 13, 78, C.pale, 4)
    gore(p, [[22, 40, 8], [24, 32, 6], [18, 58, 6]])
    p.hair([[40, 58], [37, 70], [41, 82]], '#8f2b29')
    plate(p, C.soot, C.iron, { w: 17, size: 9 })
    for (const s of [-1, 1]) p.add({ shape: stroke([[CX + s * 17, 54, 2.4], [CX + s * 24, 42, 0.5]]), colors: C.iron, round: 2, light: 0.1 })
  }),

  // A thousand years reigning, a thousand and two complaining
  27: () => card('night', p => {
    p.add({ shape: any(poly([[8, 0], [56, 0], [58, 96], [6, 96]])), colors: C.iron, round: 5, light: -0.2, relief: (x) => (Math.floor(x) % 12 === 0 ? -2 : 0) })
    body(p, C.night, { w: 25 })
    plate(p, C.soot, C.ice, { w: 21, size: 11 })
    for (const s of [-1, 1]) for (const k of [0, 1, 2]) p.add({ shape: stroke([[CX + s * (15 + k * 5), 54 + k, 2.2], [CX + s * (18 + k * 6), 43 + k * 4, 0.6]]), colors: C.ice, round: 2, light: 0.02 })
    for (const s of [-1, 1]) hair(p, C.white, [[CX + s * 9, 22], [CX + s * 15, 30], [CX + s * 17, 48], [CX + s * 14, 62], [CX + s * 10, 44]])
    bones(p, { cy: 32, colors: C.ash, lights: '#7ae8ff' })
    for (const s of [-1, 1]) p.add({ shape: stroke([[CX + s * 11, 24, 2], [CX + s * 2, 29.5, 1.8]]), colors: C.white, round: 2, light: 0.06 })
    beard(p, C.white, { top: 42, long: 66, w: 8, gap: false })
    crown(p, C.ice, { y: 18, w: 13, h: 12, gems: '#3a1c8a' })
    for (const x of [26, 32, 38]) p.glow(x, 12, 8, '#7ae8ff', 0.35)
    sword(p, 49, 86, 54, 36, { colors: C.ice, hilt: C.iron, w: 3.4 })
    p.glow(53, 54, 16, '#7ae8ff', 0.4)
    hand(p, 48, 90, C.soot, 4.6)
    p.add({ shape: stroke([[10, 96, 4], [14, 78, 3.6], [22, 66, 2.6], [24, 58, 2]]), colors: C.ash, round: 3, light: 0.06 })
  }, [32, 28, '#6ad8ff', 0.4]),

  // Never late. Sometimes early, to get a good seat
  28: () => card('grave', p => {
    pole(p, 10, 98, 12, 12, C.leather, 1.6)
    p.add({ shape: blob([[12, 12], [26, 2], [46, 2], [60, 14], [44, 9], [28, 11], [14, 17]]), colors: C.steel, round: 3, light: 0.08 })
    body(p, C.night, { w: 22 })
    hood(p, C.soot, { back: true, top: 12 })
    bones(p, { cy: 35, s: 0.92, lights: '#ff4a4a' })
    hood(p, C.soot, { hole: [12, 16], top: 10, w: 17 })
    // Pocket hourglass, checked twice
    p.add({ shape: any(poly([[38, 60], [56, 60], [56, 64], [38, 64]]), poly([[38, 84], [56, 84], [56, 88], [38, 88]])), colors: C.brass, round: 2, light: 0.1, drop: [1, 3] })
    p.add({ shape: any(poly([[40, 64], [54, 64], [48, 74], [46, 74]]), poly([[46, 74], [48, 74], [54, 84], [40, 84]])), colors: C.ice, round: 3, light: 0.06 })
    p.paint(any(poly([[43, 67], [51, 67], [47, 73]]), poly([[47, 79], [52, 84], [42, 84]])), '#ffc850').line(47, 73, 47, 80, '#ffc850').glow(47, 74, 14, '#ffb83a', 0.5)
    for (const [x, y] of [[37, 70], [37, 74], [37, 78], [57, 74]]) p.add({ shape: ell(x, y, 2.6, 1.5), colors: C.bone, round: 1.5, light: 0.1 })
    for (const [x, y] of [[11, 56], [11, 60], [11, 64]]) p.add({ shape: ell(x, y, 3.2, 1.5), colors: C.bone, round: 1.5, light: 0.1 })
  }, [34, 36, '#ff4a4a', 0.3]),

  // Sees your future, and is terribly sorry
  29: () => card('arcane', p => {
    body(p, C.plum, { w: 22 })
    longHair(p, C.black, { w: 15, long: 62 })
    neck(p, C.tan, 5)
    face(p, { skin: C.tan, w: 12, eyes: 'wide', color: '#4a9a5a', brows: 'sad', brow: C.black, mouth: null, nose: 1.7, ears: false, cheeks: 1 })
    p.path([[26, 46], [29, 43], [32, 45], [35, 43], [38, 46]], INK)
    p.add({ shape: blob([[CX, 10], [45, 15], [48, 27], [40, 23], [CX, 22], [24, 23], [16, 27], [19, 15]]), colors: C.crimson, round: 5, relief: (x, y) => Math.sin((x + y * 2) / 2.4) * 1.2, drop: [1, 3] })
    for (let i = 0; i < 6; i++) p.paint(ell(19 + i * 5.2, 25 - Math.sin((i / 5) * Math.PI) * 3, 1.5, 1.5), '#f0cb66')
    for (const s of [-1, 1]) p.paint(but(ell(CX + s * 14, 44, 3.4, 4), ell(CX + s * 14, 44, 2, 2.6)), '#f0cb66')
    const tarot = (x, y, a, paint) => {
      const c = Math.cos(a), s = Math.sin(a), at = (u, v) => [x + u * c - v * s, y + u * s + v * c]
      p.add({ shape: poly([at(-7, -10), at(7, -10), at(7, 10), at(-7, 10)]), colors: C.bone, round: 2, light: 0.12, drop: [1, 3] })
      paint(at)
    }
    tarot(14, 76, -0.3, at => { p.paint(ell(...at(0, -1), 3.6, 3.6), '#2a1c30'); for (const u of [-1.4, 1.4]) p.dot(...at(u, -1), '#f0e6c8') })
    tarot(50, 76, 0.3, at => p.path([at(-2, -6), at(2, -2), at(-2, 1), at(2, 6)], '#c0392b'))
    tarot(32, 74, 0, at => { p.paint(ell(...at(0, -2), 3.6, 3.4), '#241c2a').paint(poly([at(-2, 0), at(2, 0), at(2, 3), at(-2, 3)]), '#241c2a'); for (const u of [-1.6, 1.4]) p.dot(...at(u, -2), '#e8d8b0').dot(...at(u, -1), '#e8d8b0'); p.line(...at(-4, 6), ...at(4, 6), '#8c2a30') })
    for (const x of [22, 42]) hand(p, x, 84, C.tan, 3.8)
    p.paint(blob([[41, 38], [43, 42], [41, 44], [39, 42]]), '#9ad8e8')
  }),

  // Have you eaten? Then eat some more
  30: () => card('hell', p => {
    body(p, C.night, { w: 25 })
    p.add({ shape: poly([[25, 56], [39, 56], [46, 98], [18, 98]]), colors: C.blood, round: 4, relief: (x) => Math.sin(x / 1.8) })
    horns(p, C.soot, { y: 20, out: 21, up: 20 })
    face(p, { w: 14, jaw: 12, top: 15, chin: 51, skin: C.blush, eyes: 'glow', color: '#ff4a6a', brows: 'up', brow: C.white, mouth: 'grin', nose: 1.8, cheeks: 2, wrinkles: 0.4 })
    hair(p, C.grey, [[17, 32], [16, 20], [24, 12], [40, 12], [48, 20], [47, 32], [43, 24], [36, 20], [28, 20], [21, 24]])
    p.add({ shape: both(ell(CX, 78, 17, 12), (x, y) => y > 74), colors: C.bone, round: 5, light: 0.06, drop: [1, 4] })
    p.add({ shape: ell(CX, 74, 17, 3.8), colors: C.bone, round: 2, light: 0.18 })
    p.paint(ell(CX, 74, 14, 2.4), '#5a0f16').paint(ell(28, 73.6, 4, 0.9), '#b0302a')
    crown(p, C.iron, { y: 17, w: 13, h: 9, gems: '#c02a4a' })
    for (const [x, y, s] of [[15, 88, 0.4], [32, 91, 0.45], [49, 88, 0.4]]) bones(p, { cx: x, cy: y, s, lights: null })
    for (const s of [-1, 1]) hand(p, CX + s * 18, 78, C.blush, 4.6)
    p.glow(32, 72, 14, '#b04aff', 0.12)
    gore(p, [[20, 75, 9], [44, 76, 12]])
  }, [32, 30, '#b04aff', 0.4]),
  /* ── The cards added in December 2026 ─────────────────────── */

  // Steals first, asks never
  31: () => card('lair', p => {
    body(p, C.leather, { w: 15, top: 54 })
    for (const s of [-1, 1]) p.add({ shape: blob([[CX + s * 8, 30], [CX + s * 19, 24], [CX + s * 28, 22], [CX + s * 22, 34], [CX + s * 10, 40]]), colors: C.goblin, round: 4, light: -0.02 })
    neck(p, C.goblin, 4)
    face(p, { skin: C.goblin, w: 11, jaw: 8, chin: 47, eyes: 'angry', color: '#d0a020', brows: 'angry', brow: C.black, mouth: 'fangs', nose: 1.6, ears: false, warts: 2 })
    p.add({ shape: blob([[CX, 16], [42, 18], [44, 26], [20, 26], [22, 18]]), colors: C.blood, round: 3, drop: [1, 2] })
    p.add({ shape: stroke([[42, 22, 1.4], [50, 27, 0.6]]), colors: C.blood, round: 1 })
    p.add({ shape: blob([[6, 70], [16, 60], [26, 66], [28, 82], [18, 90], [6, 86]]), colors: C.leather, round: 6, relief: (x, y) => noise(x / 3, y / 3, 2) * 2, drop: [1, 3] })
    p.paint(ell(16, 62, 2, 1), '#cda347').dot(19, 61, '#fff0b0')
    sword(p, 48, 82, 56, 58, { colors: C.iron, hilt: C.leather, w: 1.8 })
    hand(p, 47, 84, C.goblin, 3.4)
  }, [32, 30, '#e8a24a', 0.3]),

  // Buries the dead with care; they insist on coming back
  32: () => card('grave', p => {
    pole(p, 50, 96, 48, 30, C.leather, 1.5)
    p.add({ shape: blob([[43, 14], [53, 14], [54, 26], [49, 32], [43, 26]]), colors: C.iron, round: 3, light: 0.14, drop: [1, 3] })
    body(p, C.fur, { w: 20 })
    neck(p, C.corpse, 4)
    face(p, { skin: C.corpse, w: 11.5, jaw: 8, eyes: 'sleepy', color: '#8a9a5a', brows: 'sad', brow: C.soot, mouth: 'flat', nose: 1.2, ears: false })
    hood(p, C.fur, { w: 16, hole: [12, 15], top: 10 })
    hand(p, 49, 64, C.corpse, 3.4)
    p.path([[16, 58], [16, 66]], '#5a5040')
    p.add({ shape: poly([[11, 66], [21, 66], [20, 80], [12, 80]]), colors: C.iron, round: 2, light: 0.1 })
    p.paint(poly([[13, 68], [19, 68], [18.5, 78], [13.5, 78]]), '#ffcf6a').glow(16, 73, 12, '#ffb04a', 0.8)
    hand(p, 16, 57, C.corpse, 3)
  }, [16, 70, '#ffb04a', 0.3]),

  // Drawn to light, especially the light in your eyes
  33: () => card('night', p => {
    batWings(p, C.plum, { y: 52, span: 31, up: 38 })
    for (const s of [-1, 1]) p.paint(ell(CX + s * 20, 32, 4, 4), '#1a0a14').paint(ell(CX + s * 20, 32, 2.4, 2.4), '#c08a20').dot(CX + s * 20, 32, '#1a0a14')
    p.add({ shape: blob([[CX, 40], [38, 46], [40, 70], [CX, 86], [24, 70], [26, 46]]), colors: C.fur, round: 6, relief: (x, y) => (Math.floor(y / 4) % 2 ? 1.2 : -0.6), drop: [1, 3] })
    p.add({ shape: ell(CX, 34, 8, 8), colors: C.fur, round: 6, relief: (x, y) => noise(x / 2, y / 2, 3) * 2 })
    for (const s of [-1, 1]) {
      p.paint(ell(CX + s * 3.5, 33, 2.6, 2.2), '#0a070c').paint(ell(CX + s * 3.5, 33, 1.4, 1.2), '#ff4a6a').glow(CX + s * 3.5, 33, 7, '#ff4a6a', 0.6)
      p.add({ shape: stroke([[CX + s * 2, 27, 0.8], [CX + s * 8, 16, 0.6], [CX + s * 14, 12, 0.4]]), colors: C.fur, round: 1, light: 0.2 })
    }
    for (let i = 0; i < 10; i++) p.dot(noise(i, 4, 2) * 60 + 2, noise(i, 9, 5) * 30 + 58, '#b8a0c8')
  }, [32, 34, '#b04aff', 0.3]),

  // Howls at the moon; the moon has asked for quiet
  34: () => card('night', p => {
    body(p, C.fur, { w: 24 })
    p.add({ shape: poly([[CX - 14, 58], [CX + 14, 58], [CX + 18, 96], [CX - 18, 96]]), colors: C.blood, round: 4, relief: (x, y) => noise(x / 3, y / 5, 3) * 2 })
    neck(p, C.fur, 8)
    for (const s of [-1, 1]) p.add({ shape: poly([[CX + s * 13, 24], [CX + s * 16, 3], [CX + s * 4, 16]]), colors: C.fur, round: 2, light: 0.04, drop: [1, 2] })
    p.add({ shape: blob([[CX, 13], [44, 18], [48, 32], [44, 46], [CX, 52], [20, 46], [16, 32], [20, 18]]), colors: C.fur, round: 8, relief: strands(2, 0.8, 8, 5), drop: [1, 3] })
    p.add({ shape: blob([[25, 36], [39, 36], [42, 47], [CX, 55], [22, 47]]), colors: C.grey, round: 5, light: 0.04, drop: [1, 3] })
    p.paint(poly([[CX - 2.6, 37.6], [CX + 2.6, 37.6], [CX, 41]]), '#120a0c')
    p.paint(blob([[23, 46], [32, 44], [41, 46], [39, 54], [32, 57], [25, 54]]), '#1a060a')
    for (const x of [25, 28.5, 32, 35.5, 39]) p.paint(poly([[x - 1.3, 45.4], [x + 1.3, 45.4], [x, 49.6]]), '#d8ccac').paint(poly([[x - 1, 55], [x + 1, 55], [x, 51.6]]), '#a39476')
    for (const s of [-1, 1]) {
      p.paint(poly([[CX + s * 5 - 1.6, 45], [CX + s * 5 + 1.6, 45], [CX + s * 5, 53]]), '#f0e6c8')
      p.paint(poly([[CX + s * 10, 29], [CX + s * 4, 31], [CX + s * 9, 33]]), '#ffd45a').glow(CX + s * 7, 31, 7, '#ffd45a', 0.6)
    }
    for (const s of [-1, 1]) {
      hand(p, CX + s * 18, 78, C.grey, 5)
      for (const k of [-2, 0, 2]) p.paint(poly([[CX + s * 18 + k - 0.8, 82], [CX + s * 18 + k + 0.8, 82], [CX + s * 18 + k, 86]]), '#e8e0c8')
    }
    gore(p, [[29, 54, 10], [36, 55, 7], [14, 82, 4], [50, 82, 5]])
  }, [50, 12, '#cfd8ff', 0.3]),

  // No one has seen her face; those who have do not discuss it
  35: () => card('arcane', p => {
    longHair(p, C.black, { w: 14, long: 64 })
    body(p, C.violet, { w: 21 })
    neck(p, C.pale, 4)
    face(p, { skin: C.pale, w: 11, jaw: 8, eyes: 'glow', color: '#c08aff', brows: 'flat', brow: C.black, mouth: null, nose: 0.8, ears: false })
    p.add({ shape: poly([[19, 37], [45, 37], [43, 56], [21, 56]]), colors: C.black, round: 3, light: -0.04, relief: (x) => Math.sin(x / 2) * 0.6 })
    p.add({ shape: any(poly([[18, 22], [46, 22], [46, 25], [18, 25]]), ell(CX, 22, 2.4, 3)), colors: C.gold, round: 1.5, light: 0.1 })
    p.paint(ell(CX, 22, 1.4, 1.8), '#9a4aff')
    orb(p, CX, 72, 6, C.plum, '#b04aff')
    for (const s of [-1, 1]) hand(p, CX + s * 9, 77, C.pale, 3.4)
  }, [32, 34, '#b04aff', 0.35]),

  // Beats the war drum with the bones of the last herald
  36: () => card('hell', p => {
    bow(p, 52, 40, 20, { colors: C.leather, s: 1, arrow: false })
    body(p, C.fur, { w: 24 })
    neck(p, C.orc, 7)
    face(p, { skin: C.orc, w: 13, jaw: 12, chin: 50, eyes: 'angry', color: '#ffb02a', brows: 'angry', brow: C.black, mouth: 'flat', nose: 1.4 })
    tusk(p, 26, 47, 5, -1)
    tusk(p, 38, 47, 5, 1)
    p.add({ shape: blob([[CX, 10], [37, 13], [36, 22], [28, 22], [27, 13]]), colors: C.black, round: 3, relief: strands(2, 2, 6, 3) })
    p.add({ shape: any(ell(CX, 70, 15, 5), poly([[17, 70], [47, 70], [45, 92], [19, 92]])), colors: C.leather, round: 5, light: 0.04, drop: [1, 3] })
    p.add({ shape: ell(CX, 70, 14, 4), colors: C.bone, round: 3, light: 0.14 })
    for (const x of [20, 28, 36, 44]) p.line(x, 75, x + 1, 90, '#2a1a12')
    for (const s of [-1, 1]) {
      p.add({ shape: stroke([[CX + s * 20, 72, 1.4], [CX + s * 12, 60, 1.4]]), colors: C.bone, round: 1.5, light: 0.1 })
      p.add({ shape: ell(CX + s * 12, 59, 2.2, 2.2), colors: C.bone, round: 2, light: 0.12 })
      hand(p, CX + s * 20, 74, C.orc, 4)
    }
  }, [32, 72, '#ff7a24', 0.3]),

  // Where he rides, the grass stops growing
  37: () => card('grave', p => {
    pole(p, 50, 90, 52, 52, C.leather, 1.6)
    p.path([[52, 52], [54, 46], [53, 40]], '#7c8083')
    p.add({ shape: ell(53, 36, 4.6, 4.6), colors: C.iron, round: 4, light: 0.1, drop: [1, 3] })
    for (const [a, b] of [[53, 30], [59, 36], [47, 36]]) p.add({ shape: ell(a, b, 1.3, 1.3), colors: C.iron, round: 1, light: 0.2 })
    body(p, C.rot, { w: 23 })
    plate(p, C.iron, C.rot, { w: 19, size: 11 })
    neck(p, C.rot, 5)
    face(p, { skin: C.rot, w: 11, jaw: 9, eyes: 'glow', color: '#9aff5a', brows: null, mouth: 'teeth', nose: 0.6, ears: false })
    helmet(p, C.iron, { top: 9, brim: 27, w: 14, trim: C.rot })
    for (const [x, y] of [[22, 16], [40, 20], [34, 12]]) p.paint(ell(x, y, 2, 1.4), '#5e3f22')
    hand(p, 50, 76, C.iron, 4)
    p.add({ shape: (x, y) => y > 80 - noise(x / 6, 2, 5) * 12, colors: C.rot, flat: 0.5, shadow: 0 })
    p.glow(32, 86, 30, '#7aff4a', 0.25)
  }, [32, 34, '#7aff4a', 0.3]),

  // He preaches eternal fire, and demonstrates
  38: () => card('hell', p => {
    body(p, C.blood, { w: 25 })
    p.add({ shape: but(blob([[CX, 50], [50, 56], [58, 95], [6, 95], [14, 56]]), poly([[26, 52], [38, 52], [44, 98], [20, 98]])), colors: C.black, round: 5 })
    neck(p, C.ash, 6)
    face(p, { skin: C.ash, w: 12, jaw: 9, eyes: 'glow', color: '#ff6a2a', brows: 'evil', brow: C.black, mouth: 'smirk', nose: 1.2, wrinkles: 0.8 })
    horns(p, C.bone, { y: 20, out: 15, up: 16 })
    mitre(p, C.blood, C.gold, { top: 2, w: 11 })
    for (const s of [-1, 1]) {
      hand(p, CX + s * 22, 66, C.ash, 4)
      flame(p, CX + s * 22, 62, 0.9)
    }
  }, [32, 60, '#ff5a1a', 0.5]),

  // Trained to carry a rider; it has eaten three so far
  39: () => card('dusk', p => {
    batWings(p, C.soot, { y: 56, span: 31, up: 34 })
    p.add({ shape: stroke([[CX, 96, 12], [CX, 64, 8], [32, 44, 6]]), colors: C.scale, round: 6, relief: (x, y) => ((Math.floor(x / 3) + Math.floor(y / 3)) % 2 ? 0.8 : -0.4), drop: [1, 3] })
    for (const [a, b, c, d] of [[40, 20, 52, 6], [46, 24, 60, 14]]) p.add({ shape: stroke([[a, b, 2.4], [c, d, 0.5]]), colors: C.bone, round: 2, light: 0.1 })
    p.add({ shape: blob([[6, 36], [12, 26], [28, 15], [46, 17], [53, 28], [47, 41], [30, 46], [10, 43]]), colors: C.scale, round: 7, drop: [1, 3] })
    p.add({ shape: poly([[26, 16], [46, 17], [51, 25], [32, 24]]), colors: C.iron, round: 2, light: 0.16 })
    p.paint(poly([[34, 27], [42, 26], [40, 30], [35, 30]]), '#ffd45a').dot(38, 28, '#120a0c').glow(38, 28, 8, '#ffb02a', 0.7)
    p.path([[8, 39], [22, 40], [36, 42]], '#120a0c')
    for (const x of [11, 16, 21, 26]) p.paint(poly([[x - 1.2, 39.5], [x + 1.2, 39.5], [x, 43]]), '#f0e6c8')
    p.dot(9, 32, '#120a0c').dot(12, 31, '#120a0c')
    p.add({ shape: poly([[22, 66], [42, 66], [44, 80], [20, 80]]), colors: C.iron, round: 3, light: 0.12, drop: [1, 3] })
    p.add({ shape: poly([[22, 66], [42, 66], [42, 69], [22, 69]]), colors: C.blood, round: 1 })
  }, [32, 26, '#ff9a3a', 0.35]),

  // She studied the void until it began studying her back
  40: () => card('arcane', p => {
    p.paint(ell(CX, 30, 22, 22), '#05030a')
    p.paint(but(ell(CX, 30, 23, 23), ell(CX, 30, 21, 21)), '#9a4aff').glow(CX, 30, 30, '#9a4aff', 0.4)
    longHair(p, C.white, { w: 14, long: 62 })
    body(p, C.black, { w: 21 })
    neck(p, C.ash, 4)
    face(p, { skin: C.ash, w: 11, jaw: 8, eyes: 'glow', color: '#c08aff', brows: 'flat', brow: C.white, mouth: 'flat', nose: 0.8, ears: false })
    p.path([[26, 36], [24, 41], [26, 45]], '#9a4aff').path([[39, 28], [42, 33]], '#9a4aff')
    hood(p, C.black, { w: 16, hole: [12, 15], top: 9 })
    for (const [x, y] of [[11, 62], [53, 58], [47, 78]]) {
      p.add({ shape: poly([[x - 4, y - 5], [x + 4, y - 5], [x + 4, y + 5], [x - 4, y + 5]]), colors: C.bone, round: 1, light: 0.12 })
      p.paint(ell(x, y, 1.6, 2), '#9a4aff')
    }
    hand(p, 22, 70, C.ash, 3.4)
  }, [32, 30, '#9a4aff', 0.45]),
  /* ── 18 December 2026: the spells of the dark (41–48), the units that filled the curve (49–55), the risen ghoul ── */

  // Two cards now; the bill comes in blood
  41: () => card('hell', p => {
    p.add({ shape: blob([[12, 18], [52, 14], [54, 70], [46, 76], [10, 74]]), colors: C.bone, round: 4, light: 0.1, relief: (x, y) => noise(x / 4, y / 4, 6) * 1.5, drop: [1, 4] })
    for (let y = 24; y < 58; y += 5) p.line(17, y, 47, y - 1, '#6a4a3a')
    p.path([[20, 66], [26, 62], [30, 67], [36, 61], [42, 66]], '#a01a22')
    for (const [x, y] of [[24, 70], [38, 72], [44, 78]]) p.add({ shape: ell(x, y, 1.6, 2.2), colors: C.crimson, round: 1, light: 0.2, shadow: 0 })
    p.add({ shape: stroke([[56, 84, 0.8], [48, 66, 1.4], [44, 58, 0.4]]), colors: C.crimson, round: 1, light: 0.2 })
    flame(p, 8, 30, 0.5)
    p.glow(CX, 60, 26, '#d8402a', 0.4)
  }, [CX, 44, '#d8402a', 0.35]),

  // A handshake from the crypt
  42: () => card('night', p => {
    const hand5 = (x, y) => {
      p.add({ shape: ell(x, y, 8, 7), colors: C.ice, round: 5, light: 0.1, drop: [1, 3] })
      for (let k = 0; k < 4; k++) p.add({ shape: stroke([[x - 6 + k * 4, y - 4, 1.6], [x - 7 + k * 4.4, y - 16 - (k % 3) * 2, 1.1]]), colors: C.ice, round: 1.5, light: 0.12 })
      p.add({ shape: stroke([[x + 7, y, 1.6], [x + 13, y - 7, 1.1]]), colors: C.ice, round: 1.5, light: 0.1 })
    }
    p.add({ shape: stroke([[CX - 6, 96, 6], [CX - 2, 60, 5]]), colors: C.ice, round: 4, light: -0.06 })
    hand5(CX, 52)
    for (let i = 0; i < 12; i++) {
      const x = noise(i, 3, 7) * 60 + 2, y = noise(i, 9, 2) * 80 + 4
      p.line(x - 2, y, x + 2, y, '#e8fbf4').line(x, y - 2, x, y + 2, '#e8fbf4')
    }
    p.glow(CX, 44, 26, '#a6dbdc', 0.6)
  }, [CX, 44, '#a6dbdc', 0.4]),

  // Every life comes from somewhere. This one comes from you
  43: () => card('grave', p => {
    bones(p, { cx: CX, cy: 28, colors: C.bone, lights: '#ff3a3a', jaw: 2 })
    for (let i = 0; i < 5; i++) {
      const x0 = 6 + i * 13
      p.path([[x0, 92], [x0 + (CX - x0) * 0.3, 72], [x0 + (CX - x0) * 0.7, 56], [CX, 46]], '#7c1c22')
      for (let k = 1; k < 4; k++) p.add({ shape: ell(x0 + (CX - x0) * k / 4, 92 - k * 11, 1.6, 2), colors: C.crimson, round: 1, light: 0.25, shadow: 0 })
    }
    p.glow(CX, 30, 20, '#ff3a3a', 0.5)
  }, [CX, 30, '#ff3a3a', 0.4]),

  // A word in the ear, and the hero remembers the fire he left burning
  44: () => card('arcane', p => {
    for (let i = 0; i < 160; i++) {
      const a = i * 0.21, r = 2 + i * 0.18
      p.dot(CX + Math.cos(a) * r, 42 + Math.sin(a) * r * 1.2, i % 4 ? '#6f51a6' : '#d9c4ff')
    }
    p.paint(ell(CX, 42, 5, 5), '#050308')
    for (const [x, y] of [[14, 20], [50, 26], [18, 70], [48, 66]]) eye(p, x, y, 2.6, '#c02a3a', { look: x < CX ? 1 : -1 })
    p.glow(CX, 42, 30, '#8a5ad0', 0.5)
  }, [CX, 42, '#8a5ad0', 0.4]),

  // What was spilled goes back to who spilled it
  45: () => card('hell', p => {
    for (const s of [-1, 1]) {
      p.add({ shape: stroke([[CX + s * 34, 92, 6], [CX + s * 16, 58, 4.4]]), colors: C.corpse, round: 4, light: -0.06 })
      hand(p, CX + s * 14, 54, C.corpse, 5)
    }
    for (let i = 0; i < 6; i++) {
      const x = CX - 10 + i * 4
      p.add({ shape: but(ell(x, 50 + (i % 2) * 2, 2.6, 2), ell(x, 50 + (i % 2) * 2, 1.2, 0.8)), colors: C.crimson, round: 1.5, light: 0.2 })
    }
    p.glow(CX, 50, 18, '#ff4a3a', 0.7)
    for (let i = 0; i < 8; i++) p.dot(14 + i * 5, 68 + (i % 3) * 4, '#c4483a')
  }, [CX, 50, '#ff4a3a', 0.45]),

  // The winter of the crypt does not pass. It waits
  46: () => card('grave', p => {
    p.add({ shape: (x, y) => y > 74 - noise(x / 8, 2, 5) * 6, colors: C.ice, round: 3, light: 0.06, relief: (x, y) => noise(x / 3, y / 3, 4) * 1.5 })
    for (let i = 0; i < 30; i++) {
      const x = noise(i, 2, 3) * 64, y = noise(i, 5, 7) * 72
      p.line(x, y, x - 5, y + 3, i % 3 ? '#a6dbdc' : '#ffffff')
    }
    for (const [x, h] of [[16, 56], [46, 60]]) p.add({ shape: any(poly([[x - 6, 76], [x + 6, 76], [x + 6, h + 4], [x - 6, h + 4]]), ell(x, h + 4, 6, 4)), colors: C.stone, round: 3, light: -0.04, drop: [1, 3] })
    p.glow(CX, 30, 34, '#cfe8ff', 0.45)
  }, [CX, 30, '#cfe8ff', 0.35]),

  // The graveyard was full. Not any more
  47: () => card('grave', p => {
    p.add({ shape: (x, y) => y > 66 - noise(x / 6, 3, 2) * 5, colors: C.leather, round: 3, light: -0.18, relief: (x, y) => noise(x / 2, y / 2, 8) * 2.5 })
    for (const [x, y, s] of [[14, 60, 1], [CX, 50, 0.9], [50, 58, 1.1]]) {
      p.add({ shape: stroke([[x, 72, 2.2 * s], [x + 1, y + 8, 2 * s]]), colors: C.bone, round: 2, relief: (a, b) => (Math.floor(b) % 4 === 0 ? -1.2 : 0) })
      for (let k = -2; k <= 2; k++) p.add({ shape: stroke([[x + k * 1.6, y + 6, 0.9], [x + k * 2.2, y - 6 + Math.abs(k), 0.7]]), colors: C.bone, round: 1, light: 0.1 })
    }
    p.glow(CX, 64, 30, '#7fe08a', 0.35)
  }, [CX, 60, '#7fe08a', 0.35]),

  // It does not hurt. Death always says that
  48: () => card('night', p => {
    hood(p, C.black, { top: 8, w: 17, hole: [12, 16], peak: 4 })
    bones(p, { cx: CX, cy: 30, colors: C.bone, lights: '#8affc0', jaw: 1 })
    body(p, C.black, { w: 24 })
    p.add({ shape: stroke([[56, 96, 1.4], [56, 6, 1.4]]), colors: C.leather, round: 2 })
    p.add({ shape: blob([[56, 6], [40, 4], [24, 10], [16, 20], [30, 14], [44, 12], [56, 12]]), colors: C.steel, round: 3, light: 0.25, drop: [1, 3] })
    p.add({ shape: stroke([[40, 72, 1.6], [28, 64, 1.4], [18, 66, 1]]), colors: C.bone, round: 1.5, light: 0.1 })
    p.glow(CX, 30, 16, '#8affc0', 0.5)
  }, [CX, 30, '#8affc0', 0.35]),

  // He writes with squid ink. The squid did not agree
  49: () => card('lair', p => {
    body(p, C.violet, { w: 19 })
    neck(p, C.corpse, 4)
    face(p, { skin: C.corpse, w: 11, eyes: 'glow', color: '#8affc0', brows: 'sad', brow: C.ash, mouth: 'flat', nose: 0.9, wrinkles: 1.5 })
    hair(p, C.ash, [[19, 28], [20, 16], [28, 12], [36, 12], [44, 16], [45, 28], [40, 20], [24, 20]])
    book(p, 24, 74, C.blood, 10)
    p.add({ shape: stroke([[46, 82, 0.8], [52, 60, 1.6], [58, 50, 0.4]]), colors: C.soot, round: 1, light: 0.2 })
    hand(p, 46, 80, C.corpse, 3.2)
    for (const [x, y] of [[18, 72], [22, 76], [28, 71]]) p.dot(x, y, '#2a1a3a')
  }, [CX, 30, '#8affc0', 0.3]),

  // You only see her when she wants. And she wants afterwards
  50: () => card('lair', p => {
    for (let i = 0; i < 4; i++) p.line(CX, 0, CX, 26, '#6a6070')
    for (const s of [-1, 1]) for (const [a, b, c, d] of [[14, 20, 26, 8], [18, 34, 30, 30], [16, 48, 28, 62], [12, 58, 20, 80]]) p.add({ shape: stroke([[CX + s * 6, 38, 2], [CX + s * a, b, 1.6], [CX + s * c, d, 0.6]]), colors: C.soot, round: 2, light: 0.1 })
    p.add({ shape: ell(CX, 52, 12, 13), colors: C.soot, round: 10, relief: strands(2, 2, 3, 3), drop: [1, 3] })
    p.add({ shape: ell(CX, 34, 9, 8), colors: C.soot, round: 7, relief: strands(2, 2, 3, 6) })
    for (const [x, y, r] of [[28, 33, 2.4], [36, 33, 2.4], [25, 29, 1.4], [39, 29, 1.4], [30, 28, 1.2], [34, 28, 1.2]]) {
      p.paint(ell(x, y, r, r), '#200a10').paint(ell(x, y, r * 0.6, r * 0.6), '#ff3050').glow(x, y, r * 3, '#ff3050', 0.5)
    }
    for (const s of [-1, 1]) p.add({ shape: stroke([[CX + s * 3, 40, 1.4], [CX + s * 2, 45, 0.4]]), colors: C.bone, round: 1, light: 0.1 })
  }, [CX, 34, '#ff3050', 0.25]),

  // He keeps the keys of every cell. He lost the one of his own
  51: () => card('grave', p => {
    p.add({ shape: stroke([[CX, 52, 2.6], [CX, 96, 2.6]]), colors: C.bone, round: 2, relief: (x, y) => (Math.floor(y) % 4 === 0 ? -1.5 : 0) })
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) p.add({ shape: stroke([[CX + s * 2, 58 + i * 7, 1.4], [CX + s * (13 - i), 56 + i * 7, 1.8], [CX + s * (15 - i), 62 + i * 7, 1.2]]), colors: C.bone, round: 2, shadow: 0.3 })
    bones(p, { cx: CX, cy: 28, colors: C.bone, lights: '#ffb04a', jaw: 1 })
    helmet(p, C.iron, { top: 10, brim: 22, w: 13, nasal: false, trim: C.iron })
    p.add({ shape: but(ell(14, 74, 9, 9), ell(14, 74, 6.4, 6.4)), colors: C.iron, round: 2, light: 0.2 })
    for (let k = 0; k < 4; k++) p.add({ shape: stroke([[10 + k * 3, 80, 0.9], [8 + k * 3.4, 92, 0.9]]), colors: C.brass, round: 1, light: 0.2 })
    p.add({ shape: stroke([[CX + 15, 62, 1.4], [CX + 18, 74, 1.2]]), colors: C.bone, round: 1.5 })
    p.add({ shape: poly([[44, 74], [62, 74], [62, 96], [44, 96]]), colors: C.leather, round: 2, light: -0.1, relief: (x) => (Math.floor(x) % 5 === 0 ? -1.5 : 0) })
  }, [CX, 28, '#ffb04a', 0.35]),

  // It hunts in silence and howls only to say it is over
  52: () => card('night', p => {
    p.add({ shape: blob([[CX, 30], [50, 40], [60, 70], [56, 96], [8, 96], [4, 70], [14, 40]]), colors: C.soot, round: 10, relief: strands(2.4, 0.8, 8, 4), drop: [1, 3] })
    for (const s of [-1, 1]) p.add({ shape: poly([[CX + s * 6, 22], [CX + s * 16, 2], [CX + s * 18, 24]]), colors: C.soot, round: 2, light: 0.06, drop: [1, 2] })
    p.add({ shape: blob([[CX, 14], [46, 22], [48, 38], [40, 46], [CX, 60], [24, 46], [16, 38], [18, 22]]), colors: C.soot, round: 8, relief: strands(2, 0.8, 8, 7) })
    p.add({ shape: blob([[26, 42], [38, 42], [40, 54], [CX, 64], [24, 54]]), colors: C.grey, round: 5, light: 0.04, drop: [1, 3] })
    p.paint(ell(CX, 46, 3, 2), '#0a070c').line(26, 56, 38, 56, '#0a070c')
    for (const s of [-1, 1]) {
      p.paint(poly([[CX + s * 3.6 - 0.9, 56], [CX + s * 3.6 + 0.9, 56], [CX + s * 3.6, 60]]), '#f0e6c8')
      p.paint(poly([[CX + s * 12, 32], [CX + s * 5, 34], [CX + s * 11, 36]]), '#9fd8ff').glow(CX + s * 8, 34, 7, '#9fd8ff', 0.7)
    }
  }, [50, 10, '#cfd8ff', 0.3]),

  // He weeps for every dead. That is why he never stops
  53: () => card('grave', p => {
    body(p, C.soot, { w: 22 })
    hood(p, C.soot, { top: 9, w: 16, hole: [11, 15] })
    neck(p, C.corpse, 5)
    face(p, { skin: C.corpse, w: 11, eyes: 'sleepy', color: '#6a8a9a', brows: 'sad', brow: C.ash, mouth: 'frown', nose: 1.1, wrinkles: 1 })
    for (const s of [-1, 1]) p.path([[CX + s * 5, 36], [CX + s * 5.5, 42], [CX + s * 5, 46]], '#7fb8d8')
    p.add({ shape: stroke([[50, 96, 1.4], [50, 30, 1.4]]), colors: C.leather, round: 2 })
    p.add({ shape: ell(50, 28, 4.6, 4.6), colors: C.ice, round: 4, light: 0.3 }).glow(50, 28, 12, '#a6dbdc', 0.6)
    hand(p, 50, 60, C.corpse, 3.4)
    p.add({ shape: cross(18, 62, 5, 16, 1.4), colors: C.bone, round: 1, light: 0.1 })
  }, [CX, 32, '#a6dbdc', 0.35]),

  // Her last arrow leaves after she is gone
  54: () => card('night', p => {
    longHair(p, C.ice, { w: 14, long: 66, seed: 8 })
    body(p, C.ice, { w: 18 })
    neck(p, C.pale, 4)
    face(p, { skin: C.pale, w: 10.5, eyes: 'glow', color: '#a6dbdc', brows: 'flat', brow: C.white, mouth: 'flat', nose: 0.8 })
    bow(p, 12, 50, 48, { colors: C.ice, s: 1, string: '#e8fbf4' })
    p.darken((x, y) => y > 60, (x, y) => 1 - (y - 60) / 40)
    for (let i = 0; i < 8; i++) p.dot(18 + noise(i, 2, 4) * 30, 64 + noise(i, 5, 1) * 24, '#e8fbf4')
    p.glow(CX, 34, 26, '#a6dbdc', 0.5)
  }, [CX, 34, '#a6dbdc', 0.4]),

  // He swore eternal loyalty. Eternity turned out long
  55: () => card('hell', p => {
    batWings(p, C.crimson, { y: 54, span: 31, up: 30 })
    body(p, C.black, { w: 24 })
    plate(p, C.soot, C.crimson, { w: 20, size: 11 })
    neck(p, C.pale, 5)
    face(p, { skin: C.pale, w: 11.5, jaw: 9, eyes: 'glow', color: '#ff2a3a', brows: 'angry', brow: C.black, mouth: 'fangs', nose: 1 })
    hair(p, C.black, [[18, 30], [19, 18], [26, 11], [CX, 16], [38, 11], [45, 18], [46, 30], [40, 22], [CX, 20], [24, 22]])
    sword(p, 53, 92, 53, 38, { colors: C.steel, hilt: C.crimson, w: 3 })
    hand(p, 53, 90, C.soot, 4.4)
    p.add({ shape: ell(14, 74, 3, 4), colors: C.crimson, round: 2, light: 0.2 })
  }, [CX, 30, '#ff2a3a', 0.35]),

  // It does not remember who it was. It remembers it was hungry
  t01: () => card('grave', p => {
    body(p, C.rot, { w: 18 })
    neck(p, C.corpse, 4)
    face(p, { skin: C.corpse, w: 11, jaw: 9, eyes: 'glow', color: '#c8d040', brows: 'angry', brow: C.ash, mouth: 'teeth', nose: 0.7, ears: false, warts: 2 })
    hair(p, C.ash, [[20, 24], [24, 14], [30, 16], [36, 12], [42, 18], [44, 26], [38, 20], [26, 20]])
    for (const s of [-1, 1]) {
      hand(p, CX + s * 18, 72, C.corpse, 4)
      for (const k of [-2, 0, 2]) p.paint(poly([[CX + s * 18 + k - 0.7, 76], [CX + s * 18 + k + 0.7, 76], [CX + s * 18 + k, 80]]), '#d8d0b0')
    }
  }, [CX, 30, '#c8d040', 0.3]),

  /* ── 19 December 2026: area spells ── */

  // It comes up from the drains and asks for nobody's side
  56: () => card('lair', p => {
    const ACID = ramp('#0c1a0c', '#1f3a14', '#3c661c', '#66962a', '#9cc840', '#d6f07a')
    // A shield and a helmet already half gone
    p.add({ shape: both(ell(16, 66, 11, 11), (x, y) => noise(x / 3, y / 3, 4) > 0.22 || y < 62), colors: C.iron, round: 4, light: 0.02, drop: [1, 3] })
    p.add({ shape: ell(16, 66, 3, 3), colors: C.brass, round: 2 })
    bones(p, { cx: 44, cy: 58, s: 0.72, colors: C.bone, lights: null, jaw: 1 })
    for (const [x, y, rx, ry, l] of [[10, 22, 15, 8, -0.2], [52, 18, 17, 9, -0.16], [30, 33, 20, 9, 0], [6, 46, 13, 7, 0.02], [58, 42, 14, 8, 0.06], [32, 82, 34, 9, 0.02], [12, 78, 14, 7, 0.1], [52, 76, 15, 7, 0.12]]) {
      p.add({ shape: (a, b) => ((a - x) / rx) ** 2 + ((b - y) / ry) ** 2 < 0.72 + noise(a / 3.2, b / 2.6, x) * 0.5, colors: ACID, round: 5, light: l, shadow: 0, relief: (a, b) => noise(a / 3, b / 3, 7) * 2.4 })
    }
    for (const [x, y, r] of [[24, 22, 2.6], [40, 46, 2], [26, 52, 1.5], [54, 30, 1.6], [12, 34, 1.8], [35, 70, 2.2]]) p.add({ shape: but(ell(x, y, r, r), ell(x + 0.3, y + 0.3, r - 1, r - 1)), colors: ACID, round: 1, light: 0.34, shadow: 0 }).dot(x - r * 0.4, y - r * 0.5, '#f4ffd0')
    for (const [x, y, h] of [[20, 74, 8], [38, 66, 7], [50, 66, 9]]) p.line(x, y, x, y + h, '#b4dc50').dot(x, y + h + 1, '#e8ff9a')
    p.glow(32, 34, 30, '#9cd840', 0.45).glow(32, 80, 26, '#9cd840', 0.4)
  }, [32, 44, '#a4e048', 0.4]),

  // They only want company
  57: () => card('grave', p => {
    const ground = (x) => 72 - noise(x / 7, 5, 3) * 5
    // reach: where the palm is; lean: where the fingers go; k: size
    const claw = (x, y, lean, k, colors) => {
      p.add({ shape: stroke([[x - lean * 5, 94, 4 * k], [x - lean, y + 12 * k, 2.8 * k], [x, y + 4 * k, 3 * k]]), colors, round: 3, light: -0.06, drop: [1, 3], relief: (a, b) => noise(a / 2, b / 5, 4) * 1.6 })
      p.add({ shape: ell(x, y, 4.8 * k, 4.6 * k), colors, round: 3.5, light: 0.04 })
      for (let f = -2; f <= 1; f++) {
        const a = -Math.PI / 2 + f * 0.36 + lean * 0.12 + 0.18, r = (f === -2 || f === 1 ? 10.5 : 13) * k
        const mx = x + Math.cos(a) * r * 0.62, my = y + Math.sin(a) * r * 0.75
        p.add({ shape: stroke([[x + Math.cos(a) * 3 * k, y + Math.sin(a) * 3 * k, 1.5 * k], [mx, my, 1.35 * k], [mx + lean * 4 * k + Math.cos(a) * 2 * k, my - 3 * k, 0.7 * k]]), colors, round: 1.5, light: 0.12, shadow: 0.3 })
        p.dot(mx + lean * 4 * k + Math.cos(a) * 2 * k, my - 4 * k, '#1a1410')
      }
      p.add({ shape: stroke([[x + lean * 3 * k, y + 1, 1.5 * k], [x + lean * 9 * k, y - 3 * k, 1.2 * k], [x + lean * 9.5 * k, y - 8 * k, 0.6 * k]]), colors, round: 1.5, light: 0.1, shadow: 0.3 })
    }
    claw(50, 40, -1, 0.75, C.corpse)
    claw(12, 46, 1, 0.8, C.corpse)
    claw(31, 32, 1, 1.15, C.corpse)
    p.add({ shape: (x, y) => y > ground(x), colors: C.leather, round: 4, light: -0.18, relief: (x, y) => noise(x / 2, y / 2, 8) * 2.8, shadow: 0 })
    claw(44, 64, -1, 0.95, C.bone)
    claw(17, 68, 1, 0.9, C.corpse)
    for (const [x, y] of [[26, 70], [34, 74], [54, 72], [8, 78], [40, 80]]) p.add({ shape: ell(x, y, 2.4, 1.8), colors: C.leather, round: 1.5, light: 0.08, shadow: 0.3 })
    p.glow(31, 66, 30, '#7fe08a', 0.4)
  }, [31, 42, '#8fe89a', 0.4]),

  /* ── 23 December 2026: ten more spells of the dark (58–67) ── */

  // A sidelong look. Literally
  58: () => card('arcane', p => {
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.2
      p.line(CX + Math.cos(a) * 20, 36 + Math.sin(a) * 18, CX + Math.cos(a) * 30, 36 + Math.sin(a) * 28, i % 2 ? '#9a4aff' : '#d9c4ff')
    }
    p.add({ shape: blob([[5, 36], [18, 22], [CX, 18], [46, 22], [59, 36], [46, 50], [CX, 54], [18, 50]]), colors: C.ash, round: 6, light: -0.08, drop: [1, 4] })
    p.paint(blob([[11, 36], [CX, 23], [53, 36], [CX, 49]]), INK)
    eye(p, CX, 36, 10, '#c02a3a', { white: '#cdbf9c', look: 2, slit: true })
    for (const [x, y] of [[13, 70], [51, 68], [38, 82]]) eye(p, x, y, 2.6, '#9cd840', { look: x < CX ? 1 : -1 })
    p.glow(CX, 36, 30, '#9a4aff', 0.45)
  }, [CX, 36, '#9a4aff', 0.4]),

  // The altar takes blood, not coins
  59: () => card('hell', p => {
    p.add({ shape: poly([[14, 66], [50, 66], [53, 94], [11, 94]]), colors: C.stone, round: 4, light: -0.08, relief: (x, y) => noise(x / 3, y / 3, 3) * 1.6 })
    p.add({ shape: poly([[7, 58], [57, 58], [55, 66], [9, 66]]), colors: C.stone, round: 3, light: 0.08, drop: [1, 4] })
    p.add({ shape: both(ell(CX, 49, 13, 10), (x, y) => y > 48), colors: C.brass, round: 4, light: 0.12, drop: [1, 3] })
    p.add({ shape: ell(CX, 49, 13, 2.8), colors: C.crimson, round: 1, light: 0.24, shadow: 0 })
    sword(p, CX + 3, 12, CX - 2, 37, { colors: C.steel, hilt: C.crimson, w: 2.6 })
    for (const y of [39, 44]) p.add({ shape: ell(CX - 2.4, y, 1.2, 1.9), colors: C.crimson, round: 1, light: 0.3, shadow: 0 })
    for (const x of [13, 51]) {
      p.add({ shape: poly([[x - 2.2, 42], [x + 2.2, 42], [x + 2.6, 58], [x - 2.6, 58]]), colors: C.bone, round: 2, light: 0.08 })
      flame(p, x, 40, 0.6)
    }
    p.add({ shape: stroke([[20, 62, 1], [21, 74, 0.6]]), colors: C.crimson, round: 1, light: 0.2, shadow: 0 })
    p.glow(CX, 48, 20, '#d8402a', 0.5)
  }, [CX, 48, '#d8402a', 0.4]),

  // The silence of the dead, on loan
  60: () => card('grave', p => {
    bones(p, { cx: CX, cy: 30, s: 1.2, colors: C.bone, lights: '#8affc0' })
    p.add({ shape: poly([[12, 38], [52, 38], [52, 46], [12, 46]]), colors: C.leather, round: 3, light: 0.04, drop: [1, 3] })
    for (const x of [18, 23, 41, 46]) p.add({ shape: ell(x, 42, 1.1, 1.1), colors: C.iron, round: 1, light: 0.24 })
    p.add({ shape: but(ell(CX, 42, 6, 4.8), ell(CX, 42, 3.6, 2.6)), colors: C.brass, round: 2, light: 0.2 })
    p.line(CX - 3, 42, CX + 3, 42, '#f0cb66')
    for (let i = 0; i < 7; i++) {
      for (const s of [-1, 1]) {
        const x = CX + s * (21 + i * 1.9), y = 43 + i * 6
        p.add({ shape: but(ell(x, y, 2.6, 3.2), ell(x, y, 1, 1.7)), colors: C.iron, round: 1, light: 0.14 })
      }
    }
    p.glow(CX, 28, 24, '#8affc0', 0.3)
  }, [CX, 30, '#8affc0', 0.3]),

  // Ten percent of everything, in blood
  61: () => card('lair', p => {
    p.add({ shape: poly([[10, 58], [54, 54], [57, 84], [13, 89]]), colors: C.blood, round: 3, drop: [1, 4] })
    p.add({ shape: poly([[13, 57], [53, 53], [55, 80], [15, 84]]), colors: C.bone, round: 2, light: 0.1 })
    for (let y = 64; y < 82; y += 4) p.line(19, y, 49, y - 3, '#8d7a5c')
    for (const [x, y] of [[20, 52], [29, 49], [37, 53], [24, 45], [43, 47], [47, 54], [33, 45]]) {
      p.add({ shape: ell(x, y, 5, 3), colors: C.brass, round: 2, light: 0.1, drop: [1, 2] })
      p.paint(ell(x, y, 2, 1), '#7c1c22')
    }
    // The collector's share
    p.add({ shape: stroke([[62, 0, 7], [42, 22, 4.4]]), colors: C.black, round: 4, light: 0.04, drop: [1, 3] })
    hand(p, 39, 26, C.corpse, 5)
    for (const k of [-3.4, 0, 3.4]) p.add({ shape: stroke([[39 + k, 29, 1.4], [35 + k * 1.3, 38, 0.6]]), colors: C.corpse, round: 1, light: 0.08 })
    for (const [x, y] of [[33, 42], [37, 62], [23, 70], [45, 72]]) p.add({ shape: ell(x, y, 1.4, 2), colors: C.crimson, round: 1, light: 0.3, shadow: 0 })
    p.glow(CX, 48, 24, '#d8402a', 0.35)
  }, [CX, 34, '#d8402a', 0.35]),

  // A femur short; nobody will notice
  62: () => card('grave', p => {
    p.paint(but(ell(CX, 62, 28, 14), ell(CX, 62, 26, 12)), '#7fe08a')
    p.paint(but(ell(CX, 62, 19, 9), ell(CX, 62, 17.4, 7.6)), '#3c7a4a')
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.4, x = CX + Math.cos(a) * 25, y = 62 + Math.sin(a) * 12
      p.add({ shape: any(stroke([[x - 4, y + 1, 1.2], [x + 4, y - 1, 1.2]]), ell(x - 4, y + 1, 1.8, 1.8), ell(x + 4, y - 1, 1.8, 1.8)), colors: C.bone, round: 1.5, light: 0.1, drop: [1, 2] })
    }
    bones(p, { cx: CX, cy: 28, colors: C.bone, lights: '#7fe08a', jaw: 2 })
    for (const x of [8, 56]) {
      p.add({ shape: poly([[x - 2, 34], [x + 2, 34], [x + 2.4, 52], [x - 2.4, 52]]), colors: C.soot, round: 2, light: 0.1 })
      flame(p, x, 32, 0.65)
    }
    for (const [x, y] of [[CX - 6, 56], [CX + 7, 58], [CX, 66]]) p.add({ shape: ell(x, y, 1.4, 1.4), colors: C.bone, round: 1, light: 0.2 }).glow(x, y, 7, '#7fe08a', 0.6)
    p.glow(CX, 60, 30, '#7fe08a', 0.45)
  }, [CX, 40, '#7fe08a', 0.35]),

  // First the cough, then the silence
  63: () => card('night', p => {
    body(p, C.black, { w: 22 })
    hood(p, C.black, { top: 9, w: 16, hole: [11, 15] })
    p.add({ shape: blob([[CX - 10, 24], [CX + 10, 24], [CX + 11, 36], [CX + 5, 45], [CX - 5, 45], [CX - 11, 36]]), colors: C.leather, round: 6, light: -0.04 })
    // The beak, full of herbs
    p.add({ shape: blob([[CX - 4, 33], [CX + 4, 33], [CX + 9, 46], [CX + 13, 58], [CX + 16, 68], [CX + 7, 60], [CX - 2, 46]]), colors: C.bone, round: 4, light: 0.02, drop: [1, 3] })
    p.line(CX + 1, 38, CX + 11, 58, '#6b5a44')
    for (const s of [-1, 1]) {
      p.paint(ell(CX + s * 5.4, 30, 4.2, 4.2), '#1a1410')
      p.add({ shape: but(ell(CX + s * 5.4, 30, 4.2, 4.2), ell(CX + s * 5.4, 30, 2.8, 2.8)), colors: C.brass, round: 1.5, light: 0.2 })
      p.paint(ell(CX + s * 5.4, 30, 1.3, 1.3), '#b4dc50').glow(CX + s * 5.4, 30, 7, '#9cd840', 0.6)
    }
    p.add({ shape: blob([[CX - 8, 19], [CX - 7, 7], [CX + 7, 7], [CX + 8, 19]]), colors: C.black, round: 3, light: 0.08 })
    p.add({ shape: ell(CX, 19, 17, 3), colors: C.black, round: 2, light: 0.14, drop: [0, 2] })
    pole(p, 11, 96, 13, 42, C.leather, 1.3)
    // The miasma, and what flies in it
    for (let i = 0; i < 34; i++) p.dot(noise(i, 3, 2) * 63, 8 + noise(i, 8, 5) * 80, i % 3 ? '#66962a' : '#b4dc50')
    p.glow(CX, 72, 32, '#66962a', 0.5)
  }, [CX, 30, '#9cd840', 0.35]),

  // The sun went out so it would not have to watch
  64: () => card('night', p => {
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2, r = i % 2 ? 33 : 25
      p.line(CX + Math.cos(a) * 17, 32 + Math.sin(a) * 17, CX + Math.cos(a) * r, 32 + Math.sin(a) * r, i % 2 ? '#c08aff' : '#f0e6c8')
    }
    p.add({ shape: ell(CX, 32, 18, 18), colors: ramp('#c07024', '#ffd45a', '#fff4c0'), round: 4, light: 0.3, shadow: 0 })
    p.paint(ell(CX + 2, 31, 16, 16), '#05030a')
    p.glow(CX, 32, 30, '#c08aff', 0.5)
    // Those below, turned to ice
    for (const [x, h] of [[11, 14], [25, 10], [39, 12], [53, 16]]) {
      p.add({ shape: any(ell(x, 86 - h, 3, 3.2), poly([[x - 4.4, 90 - h], [x + 4.4, 90 - h], [x + 5.4, 92], [x - 5.4, 92]])), colors: C.ice, round: 3, light: 0.04, drop: [1, 2] })
    }
    p.add({ shape: (x, y) => y > 86 - noise(x / 6, 1, 3) * 3, colors: C.ice, round: 2, light: -0.1 })
  }, [CX, 32, '#a58bd0', 0.35]),

  // Nobody changes sides of their own accord
  65: () => card('arcane', p => {
    p.add({ shape: blob([[18, -6], [46, -6], [43, 13], [34, 18], [23, 14]]), colors: C.corpse, round: 6, light: 0.02, drop: [1, 4] })
    for (const [x, y] of [[17, 22], [26, 27], [37, 27], [47, 21]]) p.add({ shape: stroke([[CX + (x - CX) * 0.4, 11, 3], [x, y, 1.6]]), colors: C.corpse, round: 2, light: 0.04 })
    for (const [x1, y1, x2, y2] of [[17, 22, 18, 62], [26, 27, 28, 46], [37, 27, 36, 46], [47, 21, 46, 62]]) p.line(x1, y1, x2, y2, '#d9c4ff')
    // The puppet: a knight of the other side
    for (const s of [-1, 1]) {
      p.add({ shape: stroke([[CX + s * 5, 52, 2.2], [CX + s * 14, 62, 1.8]]), colors: C.steel, round: 2 })
      p.add({ shape: stroke([[CX + s * 4, 68, 2.6], [CX + s * 6, 82, 2]]), colors: C.iron, round: 2 })
    }
    p.add({ shape: blob([[CX - 6, 50], [CX + 6, 50], [CX + 8, 69], [CX - 8, 69]]), colors: C.steel, round: 4, light: 0.04, drop: [1, 3] })
    p.add({ shape: ell(CX, 43, 6.4, 7), colors: C.steel, round: 5, light: 0.08, drop: [1, 3] })
    p.paint(poly([[CX - 4.4, 42], [CX + 4.4, 42], [CX + 4.4, 44.4], [CX - 4.4, 44.4]]), '#120a0c')
    for (const s of [-1, 1]) p.dot(CX + s * 2.4, 43, '#c08aff').glow(CX + s * 2.4, 43, 4, '#9a4aff', 0.8)
    p.paint(cross(CX, 54, 3.4, 11, 0.9), '#c03a3a')
    p.glow(CX, 46, 22, '#9a4aff', 0.45)
  }, [CX, 28, '#9a4aff', 0.4]),

  // They march without a sound
  66: () => card('grave', p => {
    const soldier = (x, y, k) => {
      p.add({ shape: blob([[x, y - 8 * k], [x + 6 * k, y - 4 * k], [x + 6 * k, y + 4 * k], [x + 10 * k, y + 32 * k], [x - 10 * k, y + 32 * k], [x - 6 * k, y + 4 * k], [x - 6 * k, y - 4 * k]]), colors: C.soot, round: 6, light: 0.04, drop: [1, 3] })
      pole(p, x + 8.4 * k, y + 30 * k, x + 8.4 * k, y - 15 * k, C.iron, 0.9 * k)
      p.add({ shape: poly([[x + 8.4 * k, y - 23 * k], [x + 11 * k, y - 15 * k], [x + 5.8 * k, y - 15 * k]]), colors: C.steel, round: 1, light: 0.2 })
      for (const s of [-1, 1]) p.dot(x + s * 2.2 * k, y - 1 * k, '#ff3050').glow(x + s * 2.2 * k, y - 1 * k, 5 * k, '#ff3050', 0.7)
    }
    for (const [x, y, k] of [[6, 30, 0.6], [20, 27, 0.6], [34, 26, 0.6], [48, 27, 0.6], [14, 42, 0.9], [46, 42, 0.9], [30, 54, 1.25]]) soldier(x, y, k)
    p.glow(CX, 80, 30, '#7fe08a', 0.3)
  }, [CX, 30, '#7fe08a', 0.3]),

  // The end came early, and there was nowhere to sit
  67: () => card('hell', p => {
    batWings(p, C.crimson, { y: 40, span: 31, up: 33 })
    for (const s of [-1, 1]) p.add({ shape: stroke([[CX + s * 8, 18, 3], [CX + s * 15, 9, 2.2], [CX + s * 18, 0, 0.6]]), colors: C.bone, round: 2, light: 0.06 })
    p.add({ shape: blob([[22, 19], [32, 13], [42, 19], [45, 30], [38, 38], [26, 38], [19, 30]]), colors: C.scale, round: 7, relief: (x, y) => (Math.floor(x + y) % 3 ? 0 : -0.8), drop: [1, 4] })
    for (const s of [-1, 1]) eye(p, CX + s * 6, 24, 3, '#ff7a24', { white: '#ffd45a', slit: true })
    p.add({ shape: blob([[23, 32], [41, 32], [39, 47], [25, 47]]), colors: C.scale, round: 5, light: -0.04, drop: [1, 3] })
    p.paint(poly([[26, 37], [38, 37], [36, 45], [28, 45]]), '#2a0a08')
    for (const x of [28, 31, 34, 36.4]) p.paint(poly([[x - 0.9, 37], [x + 0.9, 37], [x, 40.4]]), '#f0e6c8')
    // The breath, and the town under it
    p.add({ shape: blob([[29, 43], [35, 43], [44, 62], [50, 76], [40, 72], [32, 80], [24, 72], [14, 76], [20, 62]]), colors: C.fire, round: 4, light: 0.16, relief: (x, y) => noise(x / 3, y / 3, 6) * 2.4, shadow: 0 })
    for (const [x, h] of [[6, 17], [17, 10], [47, 12], [58, 19]]) {
      p.add({ shape: poly([[x - 5, 94], [x - 5, 92 - h], [x, 85 - h], [x + 5, 92 - h], [x + 5, 94]]), colors: C.soot, round: 2, light: -0.04 })
      p.paint(ell(x, 90 - h, 1.2, 1.8), '#ffb040')
      flame(p, x + 2, 88 - h, 0.5)
    }
    p.glow(CX, 66, 34, '#ff7a24', 0.65)
  }, [CX, 40, '#ff7a24', 0.45]),
}
