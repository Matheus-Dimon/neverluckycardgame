import { C, CX, any, batWings, beard, blob, body, book, both, bow, but, card, crown, ell, face, flame, forHologram, gore, hair, halo, hand, helmet, hood, kite, longHair, mitre, moustache, neck, noise, orb, plate, pole, poly, ramp, shield, strands, stroke, sword, vanish, wings } from './card-kit.mjs'

const star = (x, y, r) => any(poly([[x, y - r], [x + r * 0.35, y], [x, y + r], [x - r * 0.35, y]]), poly([[x - r, y], [x, y - r * 0.35], [x + r, y], [x, y + r * 0.35]]))
const cross = (x, y, w, h, k = 1.5) => any(poly([[x - k, y], [x + k, y], [x + k, y + h], [x - k, y + h]]), poly([[x - w, y + h * 0.28], [x + w, y + h * 0.28], [x + w, y + h * 0.28 + k * 2], [x - w, y + h * 0.28 + k * 2]]))

/* The cards of the light, by number (see CARD_OPTIONS.P1 in constants.js): the kingdom and its eccentrics. */
export const LIGHT = {
  // A squire for forty years
  1: () => card('wall', p => {
    body(p, C.leather)
    neck(p, C.tan)
    face(p, { skin: C.tan, eyes: 'round', nose: 1.7, brows: 'sad', brow: C.grey, mouth: 'frown', wrinkles: 1 })
    moustache(p, C.grey, { w: 10 })
    p.add({ shape: blob([[CX, 10], [43, 14], [46, 27], [18, 27], [21, 14]]), colors: C.leather, round: 6, drop: [1, 4], relief: (x) => (Math.floor(x) % 7 === 0 ? -1.5 : 0) })
    for (const s of [-1, 1]) p.add({ shape: poly([[CX + s * 14, 25], [CX + s * 17, 25], [CX + s * 15, 45], [CX + s * 11, 45]]), colors: C.leather, round: 2 })
    shield(p, 25, 71, 17, C.leather, C.iron, C.steel)
    p.line(16, 60, 23, 68, '#1a0f0c').line(30, 80, 36, 76, '#1a0f0c')
  }),

  // Every window in the village
  2: () => card('sky', p => {
    body(p, C.moss, { w: 18 })
    neck(p, C.blush, 4)
    face(p, { w: 11, eyes: 'wink', brows: 'one', brow: C.red, mouth: 'missing', cheeks: 1, nose: 0.9, color: '#4f8a4a' })
    for (const [x, y] of [[24, 39], [26, 41], [38, 40], [40, 38], [29, 39]]) p.dot(x, y, '#a8573a')
    hair(p, C.red, [[18, 30], [18, 19], [24, 14], [32, 12], [40, 14], [46, 19], [46, 30], [41, 23], [34, 24], [26, 22]])
    p.add({ shape: any(stroke([[49, 86, 2], [49, 62, 2.2], [42, 50, 1.8]]), stroke([[49, 62, 2.2], [56, 50, 1.8]])), colors: C.leather, round: 2, light: 0.14 })
    p.path([[42, 50], [46, 56], [49, 57]], '#b8a98c').path([[56, 50], [52, 56], [49, 57]], '#b8a98c')
    p.add({ shape: ell(49, 57, 3, 2.6), colors: C.stone, round: 2, light: 0.12 })
    hand(p, 49, 74, C.blush)
  }),

  // Porridge cures everything
  3: () => card('chapel', p => {
    body(p, C.leather, { w: 25 })
    neck(p, C.blush, 7)
    face(p, { w: 14, jaw: 12, chin: 50, eyes: 'happy', brows: 'up', mouth: 'grin', cheeks: 2, nose: 1.5 })
    hair(p, C.brown, [[17, 34], [16, 24], [22, 16], [26, 20], [32, 18], [38, 20], [42, 16], [48, 24], [47, 34], [43, 26], [32, 23], [21, 26]])
    p.add({ shape: both(ell(CX, 74, 18, 13), (x, y) => y > 70), colors: C.iron, round: 6, light: 0.04, drop: [1, 4] })
    p.add({ shape: ell(CX, 70, 18, 4), colors: C.iron, round: 2, light: 0.14 })
    p.paint(ell(CX, 70, 15, 2.8), '#5a2418').paint(ell(28, 69.5, 5, 1.2), '#a8502a')
    pole(p, 38, 70, 50, 52, C.leather)
    hand(p, 49, 54, C.blush)
  }, [32, 34, '#ffcf7a', 0.4]),

  // He gets there before the order
  4: () => card('sky', p => {
    body(p, C.blue, { w: 19 })
    plate(p, C.steel, C.blue, { w: 16, size: 8 })
    neck(p, C.blush)
    face(p, { eyes: 'wide', brows: 'up', brow: C.blond, mouth: 'grin', nose: 1.2, cheeks: 1 })
    hair(p, C.blond, [[17, 32], [13, 28], [17, 24], [14, 18], [21, 17], [21, 11], [29, 13], [37, 10], [44, 15], [46, 27], [40, 22], [30, 22]])
    p.add({ shape: stroke([[-4, 78, 3], [66, 46, 1.4]]), colors: C.crimson, round: 3, light: 0.1, relief: (x, y) => ((x + y) % 9 < 4.5 ? 0.8 : -0.8), drop: [1, 4] })
    p.add({ shape: poly([[53, 50], [64, 45], [60, 55]]), colors: C.steel, round: 2, light: 0.15 })
    hand(p, 24, 66, C.steel, 4.4)
    for (const [y, l] of [[16, 9], [38, 7], [52, 10]]) p.line(0, y, l, y, '#e8ecd8')
  }),

  // A crossbow, and a woman who does not bend
  5: () => card('wall', p => {
    longHair(p, C.black, { w: 13, long: 58 })
    body(p, C.crimson, { w: 19 })
    neck(p, C.tan, 4)
    face(p, { skin: C.tan, w: 11, jaw: 10.5, eyes: 'angry', color: '#a3342a', brows: 'angry', brow: C.black, mouth: 'smirk', nose: 0.9 })
    hair(p, C.black, [[19, 33], [18, 21], [25, 14], [39, 14], [46, 21], [45, 33], [42, 24], [32, 22], [22, 24]])
    p.add({ shape: poly([[20, 22], [44, 22], [44, 25.5], [20, 25.5]]), colors: C.crimson, round: 1.5, light: 0.1 })
    p.add({ shape: poly([[26, 88], [34, 88], [37, 62], [29, 60]]), colors: C.leather, round: 3, light: 0.14, drop: [2, 4] })
    p.add({ shape: stroke([[8, 72, 1.2], [18, 62, 2.4], [34, 59, 2.6], [50, 64, 2.4], [58, 76, 1.2]]), colors: C.iron, round: 2, light: 0.16 })
    p.path([[8, 72], [32, 74], [58, 76]], '#d8ccac').line(32, 76, 34, 54, '#caa06a')
    p.paint(poly([[31, 55], [37, 55], [34.5, 49]]), '#d63f34').dot(34, 59, '#ff8a6a').dot(35, 62, '#b3261f')
    hand(p, 27, 79, C.tan)
  }),

  // She prays with both hands and blocks with everything else
  7: () => card('chapel', p => {
    body(p, C.night, { w: 24 })
    neck(p, C.blush, 6)
    face(p, { w: 12.5, jaw: 11, chin: 49, eyes: 'shut', brows: 'flat', mouth: 'flat', nose: 1.2, cheeks: 1, ears: false })
    p.add({ shape: but(blob([[CX, 14], [44, 18], [48, 32], [45, 50], [CX, 56], [19, 50], [16, 32], [20, 18]]), ell(CX, 35, 11, 13)), colors: C.white, round: 4, drop: [1, 3] })
    hood(p, C.night, { w: 17, hole: [13.5, 17], top: 9 })
    kite(p, CX, 76, 19, 19, C.stone, C.iron)
    p.add({ shape: cross(CX, 64, 8, 24, 2), colors: C.gold, round: 1.5, light: 0.1 })
    for (const s of [-1, 1]) hand(p, CX + s * 17, 70, C.blush)
  }),

  // She forged her shield, the gate and a son-in-law
  6: () => card('hell', p => {
    body(p, C.leather, { w: 25 })
    p.add({ shape: poly([[22, 56], [42, 56], [45, 95], [19, 95]]), colors: C.brown, round: 4 })
    neck(p, C.dark, 7)
    face(p, { skin: C.dark, w: 13, jaw: 12, eyes: 'angry', color: '#c97a2a', brows: 'angry', brow: C.black, mouth: 'smirk', nose: 1.3 })
    hair(p, C.black, [[18, 30], [17, 20], [24, 13], [28, 6], [36, 6], [40, 13], [47, 20], [46, 30], [41, 22], [23, 22]])
    p.add({ shape: poly([[18, 20], [46, 20], [46, 24], [18, 24]]), colors: C.crimson, round: 1.5, light: 0.1 })
    p.stain(any(ell(22, 41, 3, 2), ell(40, 44, 2, 2)), C.soot, -0.05)
    pole(p, 53, 92, 49, 52, C.leather, 2)
    p.add({ shape: poly([[36, 50], [60, 48], [61, 60], [38, 62]]), colors: C.iron, round: 4, light: 0.12, drop: [2, 4] })
    hand(p, 52, 77, C.dark, 4.4)
    if (!forHologram.on) {
      p.add({ shape: any(poly([[2, 72], [30, 72], [28, 78], [20, 80], [20, 90], [8, 90], [8, 80]]), poly([[0, 72], [8, 72], [8, 78]])), colors: C.steel, round: 4, drop: [1, 4] })
    }
    for (const [x, y] of [[12, 67], [17, 63], [23, 68], [20, 60], [9, 62]]) p.dot(x, y, '#ffc94a').glow(x, y, 4, '#ff8a2a', 0.6)
  }, [14, 66, '#ff8a2a', 0.5]),

  // He shoots up and lets gravity choose
  8: () => card('sky', p => {
    body(p, C.teal, { w: 18 })
    neck(p, C.tan, 4)
    face(p, { skin: C.tan, eyes: 'up', brows: 'up', brow: C.brown, mouth: 'o', nose: 1.3 })
    hood(p, C.teal, { w: 15, hole: [11.5, 14], top: 12 })
    p.add({ shape: stroke([[10, 74, 1], [16, 64, 2.2], [32, 59, 2.4], [48, 64, 2.2], [54, 74, 1]]), colors: C.leather, round: 2, light: 0.18 })
    p.path([[10, 74], [32, 84], [54, 74]], '#e0d4b4')
    for (const x of [24, 32, 40]) p.line(x, 82, x, 55, '#c69a5c').paint(poly([[x - 2, 56], [x + 2, 56], [x, 50]]), '#e6e8de')
    for (const [x, y] of [[6, 10], [12, 27], [52, 12], [59, 28], [5, 46], [57, 46]]) {
      p.line(x + 2, y - 8, x, y, '#b88c54').dot(x, y + 1, '#f2f4ea').dot(x + 2, y - 9, '#d85a48').dot(x + 3, y - 8, '#d85a48')
    }
  }),

  // She knows before it happens
  9: () => card('chapel', p => {
    body(p, C.violet, { w: 21 })
    neck(p, C.blush)
    face(p, { eyes: 'side', brows: 'one', brow: C.grey, mouth: 'pout', nose: 1.5, cheeks: 1, wrinkles: 0.8 })
    p.add({ shape: but(blob([[CX, 8], [45, 12], [51, 28], [52, 58], [12, 58], [13, 28], [19, 12]]), ell(CX, 34, 11.5, 15)), colors: C.white, round: 5, relief: strands(3, 2, 12, 4), drop: [1, 3] })
    p.add({ shape: blob([[42, 54], [47, 48], [53, 50], [56, 62], [58, 84], [46, 84]]), colors: C.violet, round: 4 })
    hand(p, 45, 49, C.blush, 4)
    p.line(43, 45, 41, 40, '#fbdcb4').line(44, 45, 42, 40, '#d08d68')
    book(p, 22, 74, C.crimson, 11)
  }),

  // So clean nobody can look at him
  10: () => card('sky', p => {
    body(p, C.ice)
    plate(p, C.ice, C.gold, { size: 11 })
    neck(p, C.blush)
    face(p, { eyes: 'happy', brows: 'up', brow: C.blond, mouth: 'grin', nose: 1, cheeks: 1 })
    hair(p, C.blond, [[18, 36], [15, 48], [19, 50], [21, 38], [21, 26], [30, 21], [42, 23], [44, 38], [46, 50], [50, 48], [47, 34], [46, 18], [36, 10], [24, 12], [17, 22]])
    for (const [x, y, r] of [[18, 58, 5], [46, 66, 4], [32, 76, 3]]) p.paint(star(x, y, r), '#ffffff').glow(x, y, 9, '#dffcff', 0.7)
    pole(p, 8, 90, 13, 62, C.leather, 1.6)
    p.add({ shape: any(...[[8, 58], [13, 56], [18, 59], [13, 61]].map(([x, y]) => ell(x, y, 3, 2.6))), colors: C.white, round: 2, light: 0.1 })
    hand(p, 11, 76, C.ice, 4)
  }, [32, 40, '#e8ffff', 0.35]),

  // Barber, surgeon and archer
  11: () => card('wall', p => {
    body(p, C.white, { w: 18 })
    p.stain(any(ell(26, 66, 3, 4), ell(39, 74, 4, 3), ell(36, 60, 1.5, 2)), C.crimson, -0.1)
    neck(p, C.ash, 4)
    face(p, { skin: C.pale, w: 10.5, jaw: 7, eyes: 'sleepy', color: '#8a2a2a', brows: 'one', brow: C.black, mouth: 'smirk', nose: 1.5 })
    moustache(p, C.black, { w: 11, curl: 1.4 })
    hair(p, C.black, [[20, 30], [19, 18], [26, 12], [32, 15], [38, 12], [45, 18], [44, 30], [41, 21], [32, 19], [23, 21]])
    bow(p, 48, 66, 22, { colors: C.crimson, s: 1, arrow: false })
    p.line(22, 66, 60, 66, '#b78a55').paint(poly([[58, 64], [63, 66.5], [58, 69]]), '#d63f34')
    hand(p, 52, 66, C.pale)
    hand(p, 24, 67, C.pale)
    p.add({ shape: poly([[4, 70], [16, 70], [17, 88], [3, 88]]), colors: C.ice, round: 3, light: 0.1 }).paint(poly([[5, 78], [15, 78], [16, 87], [4, 87]]), '#7a2029')
    p.add({ shape: poly([[3, 67], [17, 67], [17, 71], [3, 71]]), colors: C.leather, round: 1 })
    p.add({ shape: stroke([[7, 85, 1.4], [9, 80, 1.6], [12, 83, 1]]), colors: C.soot, round: 1, light: 0.14, shadow: 0 })
  }),

  // If it burns, it is healing
  12: () => card('wall', p => {
    body(p, C.moss, { w: 22 })
    neck(p, C.tan, 6)
    face(p, { skin: C.tan, w: 12.5, jaw: 11, eyes: 'wide', brows: 'angry', brow: C.grey, mouth: 'teeth', nose: 1.8, wrinkles: 0.6 })
    for (const s of [-1, 1]) hair(p, C.grey, [[CX + s * 11, 32], [CX + s * 17, 38], [CX + s * 18, 28], [CX + s * 14, 20], [CX + s * 11, 24]])
    p.add({ shape: both(ell(36, 76, 16, 13), (x, y) => y > 70), colors: C.stone, round: 6, light: 0.08 })
    p.add({ shape: ell(36, 70, 16, 3.6), colors: C.stone, round: 2, light: 0.16 })
    p.paint(ell(36, 70, 13, 2.4), '#6f9a2c').paint(ell(33, 69.5, 4, 1), '#b8da5a')
    pole(p, 40, 70, 52, 50, C.stone, 2.4)
    hand(p, 51, 54, C.tan, 4)
    for (const [x, y] of [[30, 64], [33, 61], [42, 63], [28, 58]]) p.dot(x, y, '#b8da5a').dot(x + 1, y, '#6f9a2c')
    for (const [x, y] of [[7, 70], [14, 80]]) p.add({ shape: blob([[x, y - 8], [x + 5, y], [x, y + 8], [x - 5, y]]), colors: C.grass, round: 2, light: 0.14, relief: (a) => (Math.round(a) === x ? -2 : 0) })
  }, [38, 66, '#a8e05a', 0.35]),

  // Even fear stands to attention
  13: () => card('dusk', p => {
    body(p, C.blood)
    plate(p, C.steel, C.gold)
    neck(p, C.dark)
    face(p, { skin: C.dark, w: 12, eyes: 'shut', brows: 'angry', brow: C.black, mouth: null, nose: 1.1, cheeks: 1 })
    p.add({ shape: blob([[CX, 12], [28, 4], [34, -2], [48, 2], [56, 14], [52, 24], [48, 14], [40, 8]]), colors: C.crimson, round: 4, relief: strands(3, 2, 5, 3, 0.4), light: 0.08 })
    helmet(p, C.steel, { nasal: false, brim: 26 })
    p.add({ shape: stroke([[32, 44, 2], [42, 50, 3], [52, 48, 4.6], [59, 39, 7]]), colors: C.bone, round: 4, light: 0.06, drop: [1, 4] })
    p.paint(ell(60, 36.5, 2.8, 5), '#1a0a10')
    for (const [x, y] of [[37, 47], [47, 49.5]]) p.add({ shape: ell(x, y, 1.8, 3.8), colors: C.gold, round: 1.5, light: 0.1 })
    hand(p, 42, 54, C.dark, 4)
    pole(p, 7, 92, 7, 18, C.leather)
    p.add({ shape: poly([[8, 22], [22, 25], [16, 32], [22, 40], [8, 41]]), colors: C.gold, round: 3, relief: (x) => Math.sin(x / 2.4) * 1.5 })
    hand(p, 7, 68, C.steel, 4)
  }),

  // His will is brief
  14: () => card('arcane', p => {
    body(p, C.plum, { w: 19 })
    neck(p, C.blush, 4)
    face(p, { w: 11, eyes: 'cross', color: '#c97a1a', brows: 'up', brow: C.soot, mouth: 'grin', nose: 1.5 })
    p.stain(any(ell(24, 41, 3, 2), ell(40, 38, 2.4, 2), ell(34, 24, 5, 2)), C.soot, -0.04)
    p.add({ shape: any(blob([[20, 28], [19, 20], [25, 16], [39, 16], [45, 20], [44, 28], [38, 23], [26, 23]]), ...[[20, 20, 11, 16], [23, 17, 17, 6], [29, 16, 27, 3], [36, 16, 40, 4], [41, 18, 50, 10], [44, 22, 54, 21]].map(([a, b, c, d]) => stroke([[a, b, 3], [c, d, 0.5]]))), colors: C.soot, round: 3, relief: strands(2, 1.5, 5, 3), drop: [1, 2] })
    flame(p, 40, 8, 0.7)
    flame(p, 17, 9, 0.5)
    p.add({ shape: ell(CX, 73, 12, 12), colors: C.soot, round: 10, light: 0.08, drop: [1, 4] })
    p.add({ shape: poly([[36, 60], [42, 64], [39, 68], [33, 64]]), colors: C.iron, round: 2, light: 0.1 })
    p.path([[39, 62], [43, 57], [48, 58], [51, 54]], '#d8b480')
    flame(p, 52, 54, 0.8)
    for (const s of [-1, 1]) hand(p, CX + s * 12, 76, C.blush, 4)
  }, [50, 52, '#ff9a3a', 0.45]),

  // Nobody passes before the whole sermon
  15: () => card('chapel', p => {
    body(p, C.crimson, { w: 25 })
    p.add({ shape: poly([[26, 52], [38, 52], [40, 95], [24, 95]]), colors: C.gold, round: 3 })
    neck(p, C.blush, 7)
    face(p, { w: 14.5, jaw: 13, chin: 51, eyes: 'sleepy', brows: 'flat', brow: C.white, mouth: 'frown', nose: 1.6, cheeks: 2, wrinkles: 0.4 })
    mitre(p, C.white, C.gold, { w: 13 })
    for (let i = 0; i < 4; i++) p.add({ shape: poly([[0, 62 + i * 8], [64, 60 + i * 8], [64, 67 + i * 8], [0, 69 + i * 8]]), colors: C.leather, round: 2, light: 0.06, relief: strands(1.6, 12, 1.4, i + 2), drop: [0, 3] })
    for (const x of [12, 52]) {
      p.add({ shape: poly([[x - 4, 54], [x, 49], [x + 4, 54], [x + 4, 95], [x - 4, 95]]), colors: C.leather, round: 3, light: 0.14, drop: [2, 2] })
      for (const y of [64, 72, 80]) p.dot(x, y, '#d0d2c8')
    }
    for (const s of [-1, 1]) hand(p, CX + s * 10, 62, C.blush, 4)
  }),

  // He bought the horse without asking where the brake was
  16: () => card('dusk', p => {
    body(p, C.blood, { w: 17, top: 42 })
    plate(p, C.steel, C.gold, { w: 15, size: 8 })
    face(p, { cy: 27, top: 13, chin: 42, w: 11, eyes: 'wide', brows: 'up', brow: C.red, mouth: 'o', nose: 1.2 })
    p.add({ shape: blob([[CX, 8], [22, 3], [10, 5], [3, 15], [14, 11], [26, 14]]), colors: C.crimson, round: 3, relief: strands(3, 5, 2, 3), light: 0.1 })
    p.add({ shape: blob([[CX, 7], [42, 10], [45, 21], [19, 21], [22, 10]]), colors: C.steel, round: 6, drop: [1, 3] })
    // A war horse
    p.add({ shape: blob([[14, 92], [18, 72], [24, 58], [30, 52], [40, 54], [46, 62], [50, 76], [48, 84], [40, 84], [36, 78], [36, 96]]), colors: C.soot, round: 8, light: 0.06, drop: [2, 3] })
    for (const [x, d] of [[26, -2], [34, 1]]) p.add({ shape: poly([[x - 3, 56], [x + 3, 55], [x + d, 46]]), colors: C.soot, round: 2, light: 0.1 })
    p.add({ shape: blob([[26, 54], [20, 58], [10, 60], [14, 66], [6, 72], [14, 76], [10, 88], [20, 84], [22, 66]]), colors: C.black, round: 3, relief: strands(3, 3, 3, 4), light: 0.06 })
    for (const x of [33, 43]) p.paint(ell(x, 63, 1.7, 1.4), '#140b10').dot(x - 0.5, 62.5, '#ff6a3a').glow(x, 63, 6, '#ff5a2a', 0.7)
    p.dot(43, 79, '#1a0a10').dot(47, 79, '#1a0a10')
    p.add({ shape: poly([[33, 56], [42, 57], [46, 73], [41, 76], [36, 70]]), colors: C.steel, round: 3, light: 0.02, drop: [1, 2] }).add({ shape: poly([[37, 60], [41, 60], [42, 47]]), colors: C.steel, round: 1.5, light: 0.16 })
    gore(p, [[42, 49, 6], [44, 70, 7]])
  }),

  // He was never there
  17: () => card('arcane', p => {
    body(p, C.blue, { w: 21 })
    face(p, { skin: C.pale, eyes: 'side', color: '#6a4ac0', brows: 'one', brow: C.white, mouth: 'smirk', nose: 1.5, wrinkles: 0.5 })
    beard(p, C.white, { top: 40, long: 72, w: 10 })
    moustache(p, C.white)
    p.add({ shape: blob([[16, 25], [23, 13], [33, 3], [44, 0], [51, 6], [43, 8], [42, 15], [48, 25], [CX, 29]]), colors: C.blue, round: 6, light: 0.06, relief: (x, y) => noise(x / 6, y / 4, 5) * 3, drop: [1, 4] })
    p.add({ shape: blob([[7, 28], [20, 22], [44, 22], [57, 28], [44, 31], [20, 31]]), colors: C.blue, round: 3, light: 0.12, drop: [1, 4] })
    for (const [x, y] of [[29, 14], [38, 18], [24, 21]]) p.paint(star(x, y, 2.4), '#f3d873')
    // Half of him is elsewhere
    vanish(p, (x, y) => (x + y) % 2 && noise(x / 4, y / 4, 4) * 30 < x - 36)
    for (let i = 0; i < 18; i++) p.dot(40 + noise(i, 2, 3) * 22, 14 + noise(i, 9, 5) * 60, i % 2 ? '#bfa5ff' : '#f2eaff')
    orb(p, 15, 67, 6, C.plum, '#b07aff')
    hand(p, 15, 75, C.pale, 4)
  }, [46, 40, '#a88aff', 0.5]),

  // He lent a book in 1132
  18: () => card('chapel', p => {
    body(p, C.moss, { w: 22 })
    neck(p, C.blush)
    face(p, { eyes: 'angry', color: '#3a6a5a', brows: 'angry', brow: C.white, mouth: 'frown', nose: 1.7, wrinkles: 1 })
    for (const s of [-1, 1]) {
      p.paint(but(ell(CX + s * 5.4, 33.5, 5, 4.8), ell(CX + s * 5.4, 33.5, 4, 3.8)), '#d9b04a')
      hair(p, C.white, [[CX + s * 11, 22], [CX + s * 17, 25], [CX + s * 18, 36], [CX + s * 12, 39]])
    }
    for (let i = 0; i < 6; i++) {
      const y = 86 - i * 6, d = [0, 2, -2, 1, -1, 2][i]
      p.add({ shape: poly([[40 + d, y - 5], [60 + d, y - 5], [60 + d, y], [40 + d, y]]), colors: [C.crimson, C.blue, C.gold, C.teal, C.plum, C.leather][i], round: 2, light: 0.14 }).line(42 + d, y - 1, 58 + d, y - 1, '#e6d8b0')
    }
    book(p, 20, 70, C.blue, 13)
    hand(p, 11, 79, C.blush)
    hand(p, 29, 79, C.blush)
  }),

  // Never retreated: the knee does not bend any more
  19: () => card('wall', p => {
    body(p, C.iron, { w: 26 })
    plate(p, C.steel, C.brass, { w: 21, size: 12 })
    for (const s of [-1, 1]) p.add({ shape: blob([[CX + s * 12, 18], [CX + s * 20, 9], [CX + s * 26, 12], [CX + s * 23, 18], [CX + s * 26, 23], [CX + s * 14, 25]]), colors: C.white, round: 3, relief: strands(2, 4, 2, 3) })
    face(p, { skin: C.blush, w: 12, jaw: 11, eyes: 'angry', color: '#5a7a8a', brows: 'angry', brow: C.white, mouth: 'flat', nose: 1.2, wrinkles: 0.8 })
    for (const s of [-1, 1]) hair(p, C.white, [[CX + s * 11, 28], [CX + s * 16, 36], [CX + s * 17, 50], [CX + s * 12, 54], [CX + s * 10, 42]])
    helmet(p, C.steel, { brim: 27, trim: C.brass, nasal: false })
    p.add({ shape: poly([[10, 62], [54, 62], [54, 96], [10, 96]]), colors: C.iron, round: 3, light: 0.1, drop: [0, 4] })
    p.add({ shape: poly([[4, 70], [60, 70], [60, 76], [4, 76]]), colors: C.brass, round: 2, light: 0.12, drop: [0, 3] })
    for (const x of [14, 50]) for (const y of [66, 81]) p.dot(x, y, '#e6e8de').dot(x + 1, y + 1, '#101018')
    for (const s of [-1, 1]) hand(p, CX + s * 14, 66, C.steel, 4.6)
    p.paint(any(ell(CX, 81, 2.2, 2.2), poly([[31, 81], [33, 81], [34, 87], [30, 87]])), '#0c0a10')
  }),

  // She makes the weather
  20: () => card('night', p => {
    longHair(p, C.blue, { w: 16, long: 64 })
    body(p, C.blue, { w: 19 })
    neck(p, C.ash, 4)
    face(p, { skin: C.pale, w: 11, eyes: 'glow', color: '#8ad8ff', brows: 'angry', brow: C.blue, mouth: 'smirk', nose: 1, ears: false })
    p.add({ shape: any(...[[20, 30, 6, 34], [19, 24, 7, 20], [23, 17, 15, 6], [31, 14, 30, 1], [40, 16, 47, 5], [45, 24, 58, 22], [44, 31, 57, 36]].map(([a, b, c, d]) => stroke([[a, b, 4], [(a + c) / 2, (b + d) / 2 + 2, 3], [c, d, 0.6]])), blob([[20, 30], [19, 18], [32, 12], [45, 18], [44, 30], [40, 22], [24, 22]])), colors: C.blue, round: 4, relief: strands(3, 2, 6, 5), light: 0.14, drop: [1, 2] })
    for (const pts of [[[14, 50], [20, 58], [14, 62], [22, 74]], [[52, 46], [46, 56], [53, 60], [44, 74]]]) {
      p.path(pts, '#fff7c8').path(pts.map(([x, y]) => [x + 1, y]), '#8ad0ff').glow(pts[1][0], pts[1][1], 14, '#7ac8ff', 0.8)
    }
    if (!forHologram.on) {
      p.add({ shape: blob([[8, 88], [10, 76], [20, 72], [30, 76], [42, 71], [54, 76], [58, 88], [56, 96], [8, 96]]), colors: C.soot, round: 6, light: 0.14 })
    }
    for (const s of [-1, 1]) hand(p, CX + s * 17, 75, C.pale, 3.8)
  }, [32, 30, '#7ac0ff', 0.5]),

  // Three thousand miracles, two thousand of them putting up with the choir
  21: () => card('chapel', p => {
    body(p, C.ice, { w: 21 })
    longHair(p, C.brown, { w: 14, long: 60 })
    neck(p, C.blush, 4)
    face(p, { w: 11, eyes: 'up', brows: 'sad', brow: C.brown, mouth: 'flat', nose: 0.9, cheeks: 1, ears: false })
    p.add({ shape: but(blob([[CX, 10], [43, 14], [49, 30], [52, 62], [CX, 68], [12, 62], [15, 30], [21, 14]]), any(ell(CX, 34, 11, 14), poly([[24, 44], [40, 44], [42, 72], [22, 72]]))), colors: C.ice, round: 5, relief: strands(2.6, 2, 13, 5), light: 0.06, drop: [1, 3] })
    halo(p, 7)
    p.add({ shape: any(poly([[27, 82], [30, 62], [32, 60], [32, 82]]), poly([[37, 82], [34, 62], [32, 60], [32, 82]])), colors: C.blush, round: 3, light: 0.1 }).line(32, 61, 32, 80, '#6e3a34')
    for (const [x, y] of [[8, 46], [56, 42], [10, 64], [54, 64]]) p.paint(star(x, y, 3), '#fff3c0').glow(x, y, 7, '#ffe08a', 0.6)
  }, [32, 14, '#ffe08a', 0.6]),

  // The same technique in battles and in queues
  22: () => card('dusk', p => {
    body(p, C.crimson, { w: 25 })
    plate(p, C.iron, C.gold, { w: 21, size: 12 })
    neck(p, C.tan, 7)
    face(p, { skin: C.tan, w: 13.5, jaw: 13, chin: 50, eyes: 'angry', color: '#8a5a20', brows: 'angry', brow: C.black, mouth: 'teeth', nose: 1.6 })
    hair(p, C.black, [[18, 30], [17, 18], [26, 12], [40, 12], [48, 20], [46, 30], [42, 22], [22, 22]])
    // The elbow
    p.add({ shape: stroke([[4, 96, 6], [12, 66, 6.5], [32, 74, 5]]), colors: C.iron, round: 5, light: 0.12, drop: [2, 4] })
    p.add({ shape: ell(11, 64, 9, 8), colors: C.steel, round: 5, light: 0.1 }).add({ shape: poly([[5, 60], [15, 58], [4, 44]]), colors: C.steel, round: 2, light: 0.2 })
    hand(p, 34, 75, C.iron, 4.6)
    p.paint(any(poly([[1, 44], [3, 37], [4, 44]]), poly([[8, 44], [13, 39], [10, 46]]), poly([[-2, 52], [-2, 48], [3, 51]])), '#ffe08a')
    p.add({ shape: blob([[46, 54], [58, 58], [64, 80], [62, 98], [50, 98], [48, 70]]), colors: C.crimson, round: 4, relief: strands(2, 2, 16, 5) })
  }),

  // It hoards gold, cards and grudges
  23: () => card('lair', p => {
    batWings(p, C.gold, { y: 48, span: 31, up: 32 })
    p.add({ shape: blob([[24, 95], [22, 66], [25, 46], [39, 46], [42, 66], [40, 95]]), colors: C.scale, round: 8, relief: (x, y) => Math.sin(y * 1.2) * 0.9 })
    p.add({ shape: poly([[28, 50], [36, 50], [38, 95], [26, 95]]), colors: C.gold, round: 3, relief: (x, y) => (Math.floor(y) % 5 === 0 ? -1.6 : 0) })
    for (const s of [-1, 1]) p.add({ shape: stroke([[CX + s * 8, 20, 3.4], [CX + s * 15, 12, 2.6], [CX + s * 15, 2, 0.7]]), colors: C.bone, round: 3, relief: (x, y) => (Math.floor(y) % 3 ? 0 : -1) })
    p.add({ shape: blob([[CX, 15], [43, 20], [46, 30], [42, 38], [44, 46], [38, 52], [26, 52], [20, 46], [22, 38], [18, 30], [21, 20]]), colors: C.scale, round: 8, bumps: [[CX, 43, 9, 6, 3], [CX, 26, 2, 8, 2]], drop: [1, 4] })
    for (const s of [-1, 1]) {
      const x = CX + s * 6.5
      p.paint(ell(x, 30, 4.2, 3.2), '#140b10').paint(ell(x, 30.4, 3.2, 2), '#ffc23a').paint(ell(x - s * 0.4, 30.4, 0.6, 1.9), '#140b10').glow(x, 30, 7, '#ff9a2a', 0.7).paint(ell(CX + s * 4, 42, 1.4, 1), '#1a0a0c')
      p.add({ shape: poly([[CX + s * 14, 23], [CX + s * 2, 29], [CX + s * 3, 25], [CX + s * 12, 19]]), colors: C.scale, round: 2, light: 0.08, shadow: 0 })
      p.paint(poly([[CX + s * 7, 48], [CX + s * 4, 49], [CX + s * 5.5, 52.5]]), '#f2e8c8')
    }
    p.path([[22, 46], [27, 49], [37, 49], [42, 46]], '#1a0a0c')
    if (!forHologram.on) {
      p.add({ shape: blob([[-4, 84], [12, 76], [32, 72], [52, 76], [68, 84], [68, 99], [-4, 99]]), colors: C.brass, round: 6, light: 0.02, relief: (x, y) => noise(x / 2, y / 1.6, 4) * 3 })
      for (let i = 0; i < 34; i++) {
        const x = noise(i, 1, 5) * 60 + 2
        p.add({ shape: ell(x, 90 - noise(i, 4, 3) * (20 - Math.abs(x - 32) * 0.3), 3, 2.2), colors: C.brass, round: 1.5, light: 0.14, shadow: 0.4 })
      }
      for (const x of [14, 48]) p.add({ shape: poly([[x - 5, 63], [x + 4, 62], [x + 6, 76], [x - 4, 77]]), colors: C.blood, round: 2, light: 0.16 }).paint(star(x, 70, 3), '#efc85c')
    }
    gore(p, [[27, 50, 8], [38, 51, 6]])
  }, [32, 80, '#ffc24a', 0.5]),

  // Gold on the outside; on the inside, two dwarves and a pedal
  24: () => card('wall', p => {
    for (const s of [-1, 1]) p.add({ shape: stroke([[CX + s * 15, 14, 2], [CX + s * 17, 1, 1.6]]), colors: C.iron, round: 2 })
    p.add({ shape: blob([[4, 95], [6, 62], [16, 52], [48, 52], [58, 62], [60, 95]]), colors: C.brass, round: 9, relief: (x, y) => (Math.floor(y) % 11 === 0 ? -2 : 0) })
    for (const s of [-1, 1]) p.add({ shape: ell(CX + s * 24, 60, 12, 11), colors: C.brass, round: 8, light: 0.06, drop: [1, 4] })
    p.add({ shape: blob([[CX, 8], [45, 12], [49, 30], [46, 48], [CX, 52], [18, 48], [15, 30], [19, 12]]), colors: C.brass, round: 8, bumps: [[CX, 20, 1.4, 14, 2]], drop: [1, 5] })
    p.paint(poly([[18, 27], [46, 27], [44, 35], [34, 35], [32, 32], [30, 35], [20, 35]]), '#120b0c')
    for (const s of [-1, 1]) p.paint(ell(CX + s * 7, 31, 2, 1.6), '#ffd45a').glow(CX + s * 7, 31, 9, '#ffb03a', 0.8)
    for (const x of [24, 28, 32, 36, 40]) p.line(x, 41, x, 47, '#33200f').line(x + 1, 41, x + 1, 47, '#fff2b4')
    for (const [x, y] of [[20, 16], [44, 16], [19, 44], [45, 44], [12, 58], [52, 58]]) p.dot(x, y, '#fff2b4').dot(x + 1, y + 1, '#33200f')
    p.add({ shape: poly([[21, 58], [43, 58], [43, 80], [21, 80]]), colors: C.iron, round: 2, light: 0.1, drop: [0, 3] }).paint(poly([[23, 60], [41, 60], [41, 78], [23, 78]]), '#140d0c')
    // The furnace it has for a heart
    p.paint(ell(CX, 70, 7.5, 7.5), '#7c1f12').paint(ell(CX, 71, 5.6, 5.6), '#ee8226').paint(ell(CX, 72, 3.2, 3.2), '#fff0a8').glow(CX, 70, 22, '#ff8a2a', 0.9)
    for (const x of [25, 29, 33, 37]) p.add({ shape: poly([[x, 60], [x + 1.6, 60], [x + 1.6, 79], [x, 79]]), colors: C.iron, round: 1, light: 0.02, shadow: 0 })
    for (const pts of [[[18, 10], [22, 17], [20, 24]], [[46, 38], [42, 42], [44, 50]], [[8, 60], [14, 66], [12, 76]]]) p.hair(pts, '#33200f').hair(pts.map(([x, y]) => [x + 0.5, y]), '#fff2b4')
  }, [32, 70, '#ffb85a', 0.45]),

  // Died yesterday. And the day before
  25: () => card('hell', p => {
    for (const s of [-1, 1]) for (let i = 5; i >= 0; i--) {
      const t = i / 5
      p.add({ shape: stroke([[CX + s * 7, 56 + t * 8, 5], [CX + s * (22 + 4 * t), 46 - 26 * (1 - t) + t * 16, 4.6], [CX + s * (26 + 5 * t), 22 - 18 * (1 - t) + t * 48, 0.8]]), colors: i % 2 ? C.fire : C.crimson, round: 3, light: 0.04, shadow: 0.35 })
    }
    p.add({ shape: blob([[CX, 46], [42, 56], [43, 76], [36, 95], [28, 95], [21, 76], [22, 56]]), colors: C.crimson, round: 7, relief: (x, y) => Math.abs(Math.sin((x + (Math.floor(y / 5) % 2) * 2.5) * 0.63)) * 1.8 - (y % 5) * 0.3 })
    for (const [x, d, h] of [[26, -8, 13], [32, 1, 18], [38, 9, 13]]) p.add({ shape: stroke([[x, 21, 3], [x + d * 0.6, 20 - h * 0.6, 2.4], [x + d, 20 - h, 0.6]]), colors: C.fire, round: 2, light: 0.1 })
    p.add({ shape: blob([[CX, 17], [42, 21], [45, 33], [40, 46], [36, 54], [28, 54], [24, 46], [19, 33], [22, 21]]), colors: C.crimson, round: 7, light: 0.06, relief: strands(2, 2, 4, 5) })
    for (const s of [-1, 1]) {
      const x = CX + s * 6
      p.paint(ell(x, 31, 4.4, 3.4), '#1c0808').paint(ell(x, 31.4, 3, 1.7), '#ffd45a').paint(ell(x - s * 0.4, 31.4, 0.8, 1.4), '#fffbe0').glow(x, 31, 8, '#ffb03a', 0.9)
      p.add({ shape: poly([[x - s * 4, 30], [x + s * 5, 25], [x + s * 5, 28.5], [x - s * 3, 32]]), colors: C.crimson, round: 1.5, light: -0.06 })
    }
    p.add({ shape: poly([[27, 36], [37, 36], [34, 47], [32, 49], [30, 47]]), colors: C.gold, round: 3, light: 0.1 }).line(28, 41, 36, 41, '#4a240c')
    for (const [x, y, s] of [[10, 88, 1.3], [54, 88, 1.3], [22, 93, 1], [43, 93, 1]]) flame(p, x, y, s)
  }, [32, 50, '#ff8a2a', 0.5]),

  // The halo has asked for a raise
  26: () => card('sky', p => {
    wings(p, C.white, { y: 46, span: 31, up: 40, light: -0.02 })
    body(p, C.white, { w: 19 })
    plate(p, C.gold, C.white, { w: 15, size: 8 })
    neck(p, C.dark, 4)
    face(p, { skin: C.dark, eyes: 'sleepy', color: '#c98a2a', brows: 'sad', brow: C.black, mouth: 'flat', nose: 1 })
    for (const s of [-1, 1]) p.darken(ell(CX + s * 5.4, 38, 4, 1.6), 0.55)
    hair(p, C.black, [[19, 32], [17, 22], [22, 14], [28, 12], [36, 11], [43, 15], [47, 23], [45, 32], [42, 23], [32, 21], [22, 23]], { seed: 8 })
    halo(p, 7)
    p.add({ shape: blob([[CX, 58], [44, 62], [44, 78], [CX, 92], [20, 78], [20, 62]]), colors: C.ice, round: 6, light: 0.06, drop: [1, 4] })
    p.add({ shape: cross(CX, 63, 7, 21), colors: C.gold, round: 1.5, light: 0.12 })
    hand(p, 46, 70, C.dark, 4)
  }, [32, 12, '#ffe9a0', 0.6]),

  // Crowned by mistake
  27: () => card('dusk', p => {
    body(p, C.crimson, { w: 26 })
    p.add({ shape: blob([[CX, 50], [46, 52], [56, 62], [48, 66], [CX, 60], [16, 66], [8, 62], [18, 52]]), colors: C.white, round: 5, relief: (x, y) => noise(x / 2, y / 2, 4) * 2, light: 0.04 })
    for (const [x, y] of [[16, 60], [24, 57], [40, 57], [49, 60]]) p.line(x, y, x, y + 2, '#1c1418')
    face(p, { w: 13, jaw: 11, chin: 50, eyes: 'round', color: '#3a6ea0', brows: 'sad', brow: C.brown, mouth: null, nose: 1.7, cheeks: 2 })
    beard(p, C.brown, { top: 40, long: 60, w: 13, gap: false })
    p.paint(poly([[26, 43.5], [38, 43.5], [36, 48.5], [28, 48.5]]), '#1a0a10').paint(poly([[27, 44], [37, 44], [36, 46], [28, 46]]), '#f0e6c8')
    moustache(p, C.brown, { w: 9, y: 41 })
    for (const s of [-1, 1]) hair(p, C.brown, [[CX + s * 12, 26], [CX + s * 17, 34], [CX + s * 17, 44], [CX + s * 12, 48], [CX + s * 11, 36]])
    crown(p, C.brass, { y: 20, w: 13, h: 9 })
    sword(p, 49, 80, 58, 38, { w: 3, hilt: C.brass })
    hand(p, 48, 84, C.blush, 4.4)
    pole(p, 13, 95, 13, 68, C.brass, 1.8)
    orb(p, 13, 64, 4.6, C.ice, '#9ae0ff')
    hand(p, 13, 79, C.blush, 4.2)
  }, [32, 18, '#ffd070', 0.5]),

  // The cousin who hits
  28: () => card('night', p => {
    for (let i = 0; i < 7; i++) {
      const a = -1.15 + i * 0.38, x = CX + Math.sin(a) * 32, y = 52 - Math.cos(a) * 46
      p.line(CX + Math.sin(a) * 12, 52 - Math.cos(a) * 12, x, y, '#e0a94a').paint(ell(x, y, 2.2, 2.2), '#fff2b4').glow(x, y, 10, '#ffd060', 0.7)
    }
    longHair(p, C.red, { w: 14, long: 66 })
    body(p, C.grass, { w: 18 })
    plate(p, C.brass, C.grass, { w: 14, size: 7 })
    neck(p, C.blush, 4)
    face(p, { w: 11, eyes: 'wink', color: '#3a8a4a', brows: 'one', brow: C.red, mouth: 'smirk', nose: 0.9, cheeks: 1, ears: false })
    hair(p, C.red, [[19, 38], [17, 24], [24, 15], [40, 15], [47, 24], [45, 38], [43, 27], [36, 22], [24, 27]])
    p.add({ shape: blob([[16, 30], [17, 17], [26, 8], [38, 8], [47, 17], [48, 30], [41, 21], [32, 19], [23, 21]]), colors: C.grass, round: 5, light: 0.04, relief: strands(2, 2, 9, 4), drop: [1, 4] })
    bow(p, 17, 68, 24, { colors: C.brass, s: -1 })
    hand(p, 12, 68, C.blush)
    hand(p, 27, 68, C.blush)
    p.glow(3, 68, 14, '#ffd060', 0.9)
  }, [32, 24, '#ffd878', 0.4]),

  // You asked. That was your mistake
  29: () => card('arcane', p => {
    body(p, C.teal, { w: 22 })
    hood(p, C.teal, { back: true })
    face(p, { skin: C.pale, w: 11.5, eyes: 'shut', brows: 'flat', brow: C.white, mouth: 'smirk', nose: 1.6, wrinkles: 0.4, ears: false })
    hood(p, C.teal, { hole: [12, 16], top: 7 })
    p.paint(ell(CX, 24.5, 4.6, 3.4), '#140b10').paint(ell(CX, 24.5, 3.8, 2.6), '#e9fbf0').paint(ell(CX, 24.5, 1.8, 2.2), '#2f9a86').dot(32, 24, '#06120f').glow(CX, 25, 12, '#5affd0', 0.6)
    for (const s of [-1, 1]) hair(p, C.white, [[CX + s * 10, 40], [CX + s * 14, 44], [CX + s * 13, 66], [CX + s * 9, 60]])
    orb(p, CX, 73, 11, C.ice, '#6affe0')
    p.paint(any(poly([[28, 70], [30, 70], [30, 72], [28, 72]]), poly([[35, 70], [37, 70], [37, 72], [35, 72]])), '#12383f').path([[28, 78], [30, 76], [35, 76], [37, 78]], '#12383f')
    for (const s of [-1, 1]) p.add({ shape: stroke([[CX + s * 22, 94, 4], [CX + s * 15, 80, 3.6], [CX + s * 11, 68, 2]]), colors: C.ash, round: 3, light: 0.06 })
  }, [32, 72, '#6affe0', 0.5]),

  // Brought a dead party back to life
  30: () => card('chapel', p => {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2, r = i % 2 ? 25 : 33
      p.add({ shape: poly([[CX + Math.cos(a - 0.17) * 15, 30 + Math.sin(a - 0.17) * 15], [CX + Math.cos(a + 0.17) * 15, 30 + Math.sin(a + 0.17) * 15], [CX + Math.cos(a) * r, 30 + Math.sin(a) * r]]), colors: C.brass, flat: 0.72, shadow: 0 })
    }
    body(p, C.white, { w: 25 })
    p.add({ shape: but(blob([[CX, 50], [50, 56], [58, 95], [6, 95], [14, 56]]), poly([[26, 52], [38, 52], [44, 98], [20, 98]])), colors: C.gold, round: 5, relief: strands(2, 2, 14, 4) })
    neck(p, C.dark, 6)
    face(p, { skin: C.dark, w: 13, jaw: 11, eyes: 'happy', brows: 'up', brow: C.black, mouth: 'grin', nose: 1.4, cheeks: 1 })
    for (const s of [-1, 1]) p.paint(ell(CX + s * 14, 41, 1.8, 2.6), '#ffd45a')
    mitre(p, C.white, C.brass, { w: 14, top: 0 })
    p.paint(ell(CX, 13, 2.4, 2.4), '#d0403a').dot(31, 12, '#ffd9c0')
    for (const s of [-1, 1]) {
      p.add({ shape: stroke([[CX + s * 20, 86, 6], [CX + s * 25, 66, 5], [CX + s * 24, 56, 4]]), colors: C.white, round: 4 })
      hand(p, CX + s * 24, 50, C.dark, 4.4)
      p.glow(CX + s * 24, 48, 13, '#ffe890', 0.8)
    }
    p.add({ shape: cross(CX, 61, 7, 21), colors: C.brass, round: 1.5, light: 0.14 })
  }, [32, 28, '#ffe08a', 0.5]),
  /* ── The cards added in December 2026 ─────────────────────── */

  // Nobody sees her coming, only the arrow
  31: () => card('night', p => {
    bow(p, 50, 66, 20, { colors: C.leather, s: 1 })
    body(p, C.moss, { w: 18 })
    neck(p, C.pale, 4)
    face(p, { skin: C.pale, w: 11, jaw: 9, eyes: 'side', color: '#6a8a5a', brows: 'flat', brow: C.brown, mouth: null, nose: 0.9 })
    hood(p, C.moss, { w: 16, hole: [12, 15], top: 10 })
    p.add({ shape: poly([[20, 40], [44, 40], [43, 48], [21, 48]]), colors: C.grey, round: 2, light: 0.02, relief: (x) => Math.sin(x / 2) * 0.5 })
    hand(p, 50, 66, C.pale, 3)
  }, [32, 34, '#a8c8c0', 0.3]),

  // Fights for whoever pays more
  32: () => card('wall', p => {
    body(p, C.leather, { w: 21 })
    plate(p, C.iron, C.leather, { w: 18, size: 9 })
    neck(p, C.tan)
    face(p, { skin: C.tan, w: 12, jaw: 10, eyes: 'angry', color: '#5a6a4a', brows: 'angry', brow: C.black, mouth: 'smirk', nose: 1.2 })
    hair(p, C.black, [[19, 32], [18, 20], [25, 13], [38, 13], [46, 20], [45, 32], [42, 23], [32, 21], [22, 23]])
    p.line(38, 27, 41, 37, '#8c4a3a')
    for (const [x, y] of [[25, 45], [28, 47], [36, 47], [39, 45], [32, 48]]) p.dot(x, y, '#3a2a22')
    sword(p, 18, 74, 58, 34, { colors: C.steel, hilt: C.brass, w: 2.4 })
    hand(p, 18, 77, C.tan, 4)
    p.add({ shape: ell(46, 82, 5, 5.5), colors: C.leather, round: 4, light: 0.08 }).paint(ell(46, 77, 3, 1), '#cda347')
  }),

  // Sings so loudly the troops march just to get away
  33: () => card('chapel', p => {
    body(p, C.white, { w: 20 })
    p.add({ shape: blob([[CX, 50], [44, 52], [48, 58], [CX, 62], [16, 58], [20, 52]]), colors: C.crimson, round: 4, light: 0.04 })
    neck(p, C.blush, 4)
    face(p, { w: 11, jaw: 9, eyes: 'shut', brows: 'up', brow: C.brown, mouth: null, nose: 0.9 })
    p.paint(ell(CX, 44, 1.8, 2.2), '#1a0a10')
    hair(p, C.brown, [[19, 30], [19, 19], [26, 13], [38, 13], [45, 19], [45, 30], [41, 22], [32, 20], [23, 22]])
    book(p, CX, 74, C.blood, 10)
    for (const s of [-1, 1]) hand(p, CX + s * 11, 77, C.blush, 3.4)
  }, [32, 30, '#ffe08a', 0.45]),

  // Back from every mission with a map and a rumour
  34: () => card('sky', p => {
    bow(p, 14, 56, 26, { colors: C.leather, s: -1, arrow: false })
    body(p, C.moss, { w: 19 })
    neck(p, C.blush, 4)
    face(p, { w: 11.5, eyes: 'side', color: '#4a6a8a', brows: 'flat', brow: C.brown, mouth: 'smirk', nose: 1 })
    beard(p, C.brown, { top: 40, long: 50, w: 9 })
    p.add({ shape: blob([[17, 24], [22, 12], [34, 9], [46, 14], [48, 24], [40, 21], [26, 21]]), colors: C.leather, round: 4, drop: [1, 3] })
    p.add({ shape: stroke([[44, 16, 1.6], [56, 6, 0.5]]), colors: C.crimson, round: 1.5, light: 0.1 })
    p.add({ shape: poly([[34, 66], [56, 62], [58, 80], [36, 84]]), colors: C.bone, round: 2, light: 0.1, drop: [1, 3] })
    p.path([[38, 72], [44, 70], [48, 75], [54, 72]], '#8c2a30').path([[40, 79], [46, 77]], '#6b5a44')
    hand(p, 35, 76, C.blush, 3.4)
    hand(p, 57, 70, C.blush, 3.4)
  }),

  // Even dead, he collects the toll
  35: () => card('wall', p => {
    pole(p, 52, 96, 52, 10, C.leather, 1.5)
    p.add({ shape: any(poly([[52, 8], [62, 14], [60, 24], [52, 22]]), poly([[50.5, 2], [53.5, 2], [52.5, 10], [51.5, 10]])), colors: C.steel, round: 2, light: 0.16 })
    body(p, C.blue, { w: 22 })
    plate(p, C.steel, C.blue, { w: 19, size: 10 })
    neck(p, C.steel, 5)
    face(p, { skin: C.tan, w: 11, jaw: 10, eyes: 'angry', color: '#4a5a6a', brows: null, mouth: 'flat', nose: 0.8, ears: false })
    helmet(p, C.steel, { top: 10, brim: 30, w: 14, trim: C.blue })
    for (const s of [-1, 1]) p.add({ shape: poly([[CX + s * 9, 30], [CX + s * 14.5, 30], [CX + s * 13, 46], [CX + s * 9, 44]]), colors: C.steel, round: 3, light: 0.04 })
    hand(p, 52, 64, C.steel, 4)
    kite(p, 20, 74, 13, 16, C.blue, C.steel)
  }),

  // Heals with one hand, holds the mace with the other
  36: () => card('chapel', p => {
    pole(p, 50, 92, 52, 62, C.leather, 1.6)
    p.add({ shape: ell(52, 58, 5, 5), colors: C.iron, round: 4, light: 0.12, drop: [1, 3] })
    for (const [a, b] of [[52, 51], [59, 58], [45, 58], [52, 65]]) p.add({ shape: ell(a, b, 1.6, 1.6), colors: C.iron, round: 1, light: 0.2 })
    body(p, C.night, { w: 22 })
    plate(p, C.steel, C.gold, { w: 18, size: 9 })
    neck(p, C.pale, 5)
    face(p, { skin: C.pale, w: 12, jaw: 10, eyes: 'round', color: '#5a6a7a', brows: 'flat', brow: C.brown, mouth: 'flat', nose: 1, ears: false })
    p.add({ shape: but(blob([[CX, 14], [44, 18], [48, 32], [45, 50], [CX, 56], [19, 50], [16, 32], [20, 18]]), ell(CX, 35, 11, 13)), colors: C.white, round: 4, drop: [1, 3] })
    hood(p, C.night, { w: 17, hole: [13.5, 17], top: 9 })
    p.add({ shape: cross(CX, 60, 6, 18, 1.5), colors: C.gold, round: 1.5, light: 0.1 })
    hand(p, 51, 78, C.pale, 3.6)
    hand(p, 15, 74, C.pale, 3.6)
    p.glow(15, 72, 12, '#ffe890', 0.6)
  }, [32, 30, '#ffe08a', 0.4]),

  // He rides in with the sun at his back
  37: () => card('dusk', p => {
    body(p, C.white, { w: 22 })
    plate(p, C.gold, C.white, { w: 19, size: 11 })
    neck(p, C.gold, 5)
    face(p, { w: 11, jaw: 9, eyes: 'round', color: '#4a7a9a', brows: 'flat', brow: C.blond, mouth: 'flat', nose: 0.9, ears: false })
    helmet(p, C.gold, { top: 9, brim: 26, w: 14, trim: C.white })
    p.add({ shape: blob([[CX, 10], [CX + 3, 1], [CX + 12, -1], [CX + 7, 7]]), colors: C.white, round: 3, relief: strands(2, 2, 5, 3) })
    p.add({ shape: stroke([[4, 96, 3.4], [18, 50, 2], [26, 4, 0.5]]), colors: C.steel, round: 2, light: 0.16 })
    p.add({ shape: poly([[19, 44], [11, 36], [10, 48]]), colors: C.crimson, round: 1, light: 0.1 })
    for (const [x, y, r] of [[48, 12, 3], [56, 30, 2.4], [50, 46, 2]]) p.paint(star(x, y, r), '#fff6d0').glow(x, y, 8, '#ffe8a0', 0.6)
  }, [32, 20, '#ffd27a', 0.6]),

  // She has hunted monsters for thirty years
  38: () => card('night', p => {
    longHair(p, C.red, { w: 13, long: 60 })
    body(p, C.crimson, { w: 19 })
    neck(p, C.pale, 4)
    face(p, { skin: C.pale, w: 11, jaw: 8.5, eyes: 'angry', color: '#6a8a6a', brows: 'angry', brow: C.red, mouth: 'flat', nose: 0.9, ears: false })
    hood(p, C.crimson, { w: 16, hole: [12, 15], top: 10, peak: 2 })
    p.line(25, 38, 28, 41, '#8c4a3a')
    p.add({ shape: poly([[24, 88], [32, 88], [36, 64], [28, 62]]), colors: C.leather, round: 3, light: 0.14, drop: [2, 4] })
    p.add({ shape: stroke([[10, 70, 1.2], [20, 62, 2.2], [34, 60, 2.4], [48, 64, 2.2], [56, 74, 1.2]]), colors: C.iron, round: 2, light: 0.16 })
    p.path([[10, 70], [32, 72], [56, 74]], '#d8ccac')
    for (const x of [44, 48]) p.add({ shape: poly([[x - 1.2, 76], [x + 1.2, 76], [x, 87]]), colors: C.steel, round: 1, light: 0.2 })
    hand(p, 27, 78, C.pale, 3.2)
  }, [32, 32, '#c03a3a', 0.25]),

  // He absolves every sin, sometimes along with the sinner
  39: () => card('chapel', p => {
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6, at = (r, d) => [CX + Math.cos(a + d) * r, 30 + Math.sin(a + d) * r]
      p.paint(poly([at(14, 0), at(23, 0.13), at(23, -0.13)]), '#f0c040')
    }
    p.glow(CX, 30, 26, '#ffd45a', 0.5)
    body(p, C.crimson, { w: 25 })
    p.add({ shape: but(blob([[CX, 50], [50, 56], [58, 95], [6, 95], [14, 56]]), poly([[26, 52], [38, 52], [44, 98], [20, 98]])), colors: C.gold, round: 5, relief: strands(2, 2, 14, 4) })
    neck(p, C.blush, 6)
    face(p, { w: 12.5, jaw: 10, eyes: 'angry', color: '#c9a040', brows: 'angry', brow: C.grey, mouth: 'frown', nose: 1.2 })
    p.add({ shape: blob([[CX, 13], [43, 16], [46, 24], [18, 24], [21, 16]]), colors: C.crimson, round: 4, drop: [1, 2] })
    p.path([[48, 50], [50, 60], [50, 66]], '#9a8a6a')
    p.add({ shape: ell(50, 71, 5, 4.5), colors: C.brass, round: 4, light: 0.14, drop: [1, 3] })
    flame(p, 50, 66, 0.6)
    hand(p, 48, 48, C.blush, 3.6)
    book(p, 17, 72, C.blood, 8)
    hand(p, 11, 77, C.blush, 3.4)
  }, [32, 30, '#ffd45a', 0.5]),

  // More scars than medals, and more medals than teeth
  40: () => card('dusk', p => {
    pole(p, 55, 96, 55, 4, C.leather, 1.4)
    p.add({ shape: poly([[56, 6], [64, 6], [64, 34], [60, 30], [56, 34]]), colors: C.crimson, round: 2, relief: (x, y) => Math.sin(y / 3) * 0.8 })
    body(p, C.steel, { w: 24 })
    plate(p, C.steel, C.gold, { w: 20, size: 12 })
    p.add({ shape: poly([[24, 58], [40, 58], [42, 96], [22, 96]]), colors: C.white, round: 3, light: 0.04 })
    p.add({ shape: cross(CX, 64, 7, 22, 1.8), colors: C.crimson, round: 1.5, light: 0.1 })
    neck(p, C.blush, 6)
    face(p, { w: 12.5, jaw: 10.5, eyes: 'angry', color: '#6a7a8a', brows: 'angry', brow: C.white, mouth: 'flat', nose: 1.3, wrinkles: 1.2 })
    beard(p, C.white, { top: 39, long: 58, w: 11 })
    moustache(p, C.white, { w: 10 })
    p.paint(ell(CX + 5.4, 33, 3.4, 3), '#120a0c').line(20, 27, 44, 31, '#120a0c')
    hair(p, C.white, [[19, 30], [18, 20], [24, 13], [34, 11], [44, 15], [46, 28], [41, 21], [32, 19], [23, 22]])
    sword(p, 11, 84, 11, 40, { colors: C.steel, hilt: C.gold, w: 3 })
    hand(p, 11, 88, C.steel, 4.6)
  }, [32, 30, '#ffb04a', 0.4]),
  /* ── 18 December 2026: the spells of the light (41–48), the units that filled the curve (49–55), the militia's recruit ── */

  // A page before the bell: a card drawn and a little armor
  41: () => card('chapel', p => {
    pole(p, 26, 96, 30, 60, C.leather, 2.4).add({ shape: stroke([[38, 96, 2.4], [34, 60, 2.4]]), colors: C.leather, round: 2 })
    p.add({ shape: poly([[12, 56], [52, 56], [56, 66], [8, 66]]), colors: C.leather, round: 3, light: 0.06, drop: [1, 3] })
    for (const s of [-1, 1]) p.add({ shape: blob([[CX, 54], [CX + s * 10, 50], [CX + s * 21, 52], [CX + s * 22, 60], [CX + s * 11, 58], [CX, 61]]), colors: C.white, round: 3, light: 0.12, relief: (x, y) => (Math.floor(y) % 3 === 0 ? -0.6 : 0) })
    for (const y of [53, 55, 57]) { p.line(15, y, 28, y - 0.5, '#6a5a44'); p.line(36, y - 0.5, 49, y, '#6a5a44') }
    p.paint(poly([[CX - 1, 61], [CX + 1, 61], [CX + 1.5, 72], [CX, 70], [CX - 1.5, 72]]), '#a8323a')
    p.add({ shape: stroke([[50, 49, 1.6], [50, 38, 1.6]]), colors: C.white, round: 2, light: 0.1 })
    flame(p, 50, 36, 0.55)
    for (let i = 0; i < 5; i++) p.line(8 + i * 3, 0, 22 + i * 4, 44, '#f6d488')
    p.glow(22, 20, 30, '#ffe0a0', 0.35)
  }, [CX, 50, '#ffe0a0', 0.45]),

  // An arrow that a prayer sends where it is needed
  42: () => card('sky', p => {
    for (let i = 0; i < 8; i++) p.line(8 + i * 2, 78 - i, 36 + i * 2, 42 - i, i % 2 ? '#fff1b0' : '#f0c860')
    p.add({ shape: stroke([[10, 80, 1.6], [50, 26, 1.4]]), colors: C.leather, round: 2, light: 0.2 })
    p.add({ shape: poly([[48, 22], [58, 14], [54, 28]]), colors: C.gold, round: 2, light: 0.3 })
    for (const s of [-1, 1]) p.add({ shape: poly([[12, 78], [12 + s * 4, 74 - (s > 0 ? 8 : 0)], [18, 72]]), colors: C.white, round: 1, light: 0.15 })
    p.glow(54, 21, 18, '#fff0a0', 0.8).glow(30, 52, 30, '#ffe08a', 0.3)
    for (const [x, y] of [[44, 40], [24, 56], [58, 32], [36, 30]]) p.dot(x, y, '#ffffff')
  }, [52, 22, '#fff0a0', 0.5]),

  // The anvil sings and the blade remembers
  43: () => card('wall', p => {
    p.add({ shape: any(poly([[14, 66], [50, 66], [46, 72], [18, 72]]), poly([[24, 72], [40, 72], [44, 90], [20, 90]]), poly([[50, 66], [60, 64], [50, 70]])), colors: C.iron, round: 4, light: 0.06, drop: [1, 4] })
    sword(p, 12, 62, 52, 62, { colors: C.steel, hilt: C.gold, w: 2.6 })
    pole(p, 44, 54, 56, 22, C.leather, 1.8)
    p.add({ shape: poly([[50, 16], [62, 22], [58, 30], [46, 24]]), colors: C.iron, round: 3, light: 0.14, drop: [1, 3] })
    for (let i = 0; i < 14; i++) {
      const a = -Math.PI / 2 + (noise(i, 3, 4) - 0.5) * 2.6, r = 8 + noise(i, 8, 1) * 16
      p.line(34, 60, 34 + Math.cos(a) * r, 60 + Math.sin(a) * r, i % 3 ? '#ffcf5a' : '#fff4c0')
    }
    p.glow(34, 60, 22, '#ffb040', 0.7)
  }, [34, 58, '#ff9a3a', 0.45]),

  // A hand on the shield, a word that holds the line
  44: () => card('chapel', p => {
    kite(p, CX, 26, 18, 52, C.blue, C.gold)
    p.add({ shape: cross(CX, 34, 9, 30, 2), colors: C.gold, round: 1.5, light: 0.2 })
    hand(p, 18, 58, C.blush, 4.2)
    p.add({ shape: stroke([[2, 74, 5], [16, 60, 4]]), colors: C.white, round: 4, light: 0.06 })
    halo(p, 18, '#ffe07a')
    p.glow(CX, 46, 30, '#fff0b0', 0.35)
  }, [CX, 40, '#ffe8a0', 0.45]),

  // The heavens open, and a blade comes down
  45: () => card('dusk', p => {
    for (let i = -3; i <= 3; i++) p.line(CX + i * 2, 0, CX + i * 7, 90, '#f8d888')
    sword(p, CX, 4, CX, 70, { colors: C.gold, hilt: C.white, w: 3.4 })
    p.add({ shape: ell(CX, 84, 22, 5), colors: C.stone, round: 3, light: -0.1 })
    for (let i = 0; i < 10; i++) p.line(CX, 74, CX + Math.cos(Math.PI + i * 0.35) * 18, 74 + Math.sin(Math.PI + i * 0.35) * 8, '#fff0b0')
    p.glow(CX, 72, 26, '#fff0b0', 0.9).glow(CX, 10, 22, '#fff8d0', 0.6)
  }, [CX, 40, '#fff0b0', 0.55]),

  // The ground itself refuses the darkness
  46: () => card('night', p => {
    p.add({ shape: (x, y) => y > 60, colors: C.stone, round: 2, light: -0.2, relief: (x, y) => noise(x / 3, y / 2, 5) * 2 })
    p.paint(but(ell(CX, 70, 26, 9), ell(CX, 70, 23, 7)), '#f0c040')
    p.paint(cross(CX, 63, 7, 14, 1.2), '#f6d870')
    for (let i = 0; i < 9; i++) flame(p, 8 + i * 6, 64 + Math.abs(i - 4) * 1.2, 0.5 + (i % 3) * 0.15)
    p.glow(CX, 66, 34, '#ffc850', 0.7)
  }, [CX, 64, '#ffc850', 0.5]),

  // Three more pitchforks than the enemy counted
  47: () => card('sky', p => {
    for (const [x, h, c] of [[14, 20, C.leather], [CX, 12, C.brown], [50, 22, C.leather]]) {
      pole(p, x, 96, x, h, c, 1.3)
      for (const k of [-3, 0, 3]) p.add({ shape: stroke([[x + k, h + 8, 0.9], [x + k, h - 2, 0.6]]), colors: C.iron, round: 1, light: 0.2 })
      p.add({ shape: stroke([[x - 3, h + 8, 0.9], [x + 3, h + 8, 0.9]]), colors: C.iron, round: 1 })
    }
    p.add({ shape: poly([[CX, 22], [CX + 16, 26], [CX + 14, 38], [CX, 36]]), colors: C.blue, round: 2, relief: (x, y) => Math.sin(x / 2) * 0.8 })
    p.paint(ell(CX + 8, 31, 2.4, 2.4), '#f0c040')
    for (let i = 0; i < 6; i++) p.add({ shape: ell(6 + i * 11, 80 + (i % 2) * 3, 6, 7), colors: C.leather, round: 5, light: -0.2, shadow: 0 })
    for (let i = 0; i < 6; i++) p.add({ shape: ell(6 + i * 11, 70 + (i % 2) * 3, 3.6, 3.8), colors: C.blush, round: 3, light: -0.18, shadow: 0 })
  }),

  // Some prayers are answered at once
  48: () => card('night', p => {
    p.add({ shape: (x, y) => y < 18 + noise(x / 6, 1, 3) * 8, colors: C.soot, round: 4, light: 0.1, relief: (x, y) => noise(x / 4, y / 3, 2) * 3 })
    const bolt = [[30, 14, 3], [36, 30, 2.6], [26, 38, 2.6], [36, 58, 2.2], [28, 64, 2], [34, 88, 1]]
    p.add({ shape: stroke(bolt), colors: ramp('#c8b040', '#f6e070', '#fffbe0'), round: 2, light: 0.4, shadow: 0 })
    p.add({ shape: stroke([[36, 30, 1.2], [48, 40, 0.6]]), colors: ramp('#f6e070', '#fffbe0'), round: 1, shadow: 0 })
    p.glow(32, 50, 30, '#fff4a0', 0.8).glow(34, 88, 16, '#ffffff', 0.9)
    p.add({ shape: (x, y) => y > 86, colors: C.stone, round: 1, light: -0.2 })
  }, [32, 50, '#fff4a0', 0.5]),

  // He copies the holy books, and corrects them a little
  49: () => card('chapel', p => {
    body(p, C.leather, { w: 18 })
    hood(p, C.leather, { top: 12, w: 15, back: true })
    neck(p, C.blush, 4)
    face(p, { w: 10.5, eyes: 'sleepy', brows: 'up', brow: C.brown, mouth: 'smirk', cheeks: 1, nose: 1 })
    p.add({ shape: ell(CX, 19, 7, 3), colors: C.blush, round: 3, light: 0.08 })
    book(p, 22, 74, C.blue, 9)
    p.add({ shape: stroke([[44, 82, 0.8], [52, 58, 1.6], [56, 48, 0.4]]), colors: C.white, round: 1, light: 0.2 })
    hand(p, 44, 80, C.blush, 3.2)
    p.dot(40, 72, '#1a1020').dot(41, 73, '#1a1020')
  }, [CX, 30, '#ffd98a', 0.35]),

  // The wall is hers; the arrows too
  50: () => card('sky', p => {
    longHair(p, C.red, { w: 13, long: 58, seed: 3 })
    body(p, C.moss, { w: 17 })
    neck(p, C.blush, 4)
    face(p, { w: 10.5, eyes: 'angry', color: '#4f8a4a', brows: 'flat', brow: C.red, mouth: 'flat', nose: 0.9 })
    bow(p, 52, 48, 46, { colors: C.leather, s: -1 })
    if (!forHologram.on) {
      for (let x = 0; x < 64; x += 16) p.add({ shape: poly([[x, 70], [x + 11, 70], [x + 11, 62], [x, 62]]), colors: C.stone, round: 2, light: 0.04, drop: [1, 3] })
      p.add({ shape: (x, y) => y >= 70, colors: C.stone, round: 2, light: -0.06, relief: (x, y) => ((Math.floor(x / 8) + Math.floor(y / 6)) % 2 ? 0.6 : -0.6) })
    }
  }),

  // Nobody goes through. Nobody goes through quickly
  51: () => card('wall', p => {
    body(p, C.steel, { w: 22 })
    neck(p, C.tan, 6)
    face(p, { skin: C.tan, w: 12, jaw: 11, eyes: 'sleepy', brows: 'flat', brow: C.black, mouth: 'flat', nose: 1.4 })
    helmet(p, C.iron, { top: 12, brim: 28, w: 13.5, trim: C.steel })
    p.add({ shape: poly([[6, 52], [30, 52], [30, 96], [6, 96]]), colors: C.leather, round: 3, relief: (x) => (Math.floor(x) % 6 === 0 ? -1.6 : 0), drop: [1, 4] })
    for (const y of [58, 76, 92]) p.add({ shape: poly([[6, y], [30, y], [30, y + 3], [6, y + 3]]), colors: C.iron, round: 1, light: 0.1 })
    pole(p, 50, 96, 50, 12, C.leather, 1.4)
    p.add({ shape: poly([[50, 2], [55, 14], [50, 20], [45, 14]]), colors: C.steel, round: 2, light: 0.2 })
  }, [CX, 30, '#e8a24a', 0.25]),

  // Thirty years with the same spear and the same complaint
  52: () => card('dusk', p => {
    body(p, C.crimson, { w: 20 })
    plate(p, C.steel, C.leather, { w: 17, size: 8 })
    neck(p, C.tan, 5)
    face(p, { skin: C.tan, w: 11.5, eyes: 'angry', color: '#6a5a4a', brows: 'angry', brow: C.grey, mouth: 'frown', nose: 1.5, wrinkles: 1.4 })
    moustache(p, C.grey, { w: 10, curl: 1 })
    helmet(p, C.steel, { top: 13, brim: 26, w: 13, nasal: false, trim: C.leather })
    p.add({ shape: stroke([[8, 96, 1.6], [56, 0, 1.2]]), colors: C.leather, round: 2, light: 0.1 })
    p.add({ shape: poly([[53, 2], [61, -4], [58, 8]]), colors: C.steel, round: 2, light: 0.2 })
    hand(p, 20, 72, C.tan, 3.6)
  }, [CX, 30, '#ffb04a', 0.3]),

  // She asks nothing back, and gets it
  53: () => card('chapel', p => {
    body(p, C.white, { w: 21 })
    hood(p, C.black, { top: 10, w: 16, hole: [11, 15] })
    neck(p, C.blush, 5)
    face(p, { w: 11, eyes: 'shut', brows: 'sad', brow: C.brown, mouth: 'smile', cheeks: 1, nose: 0.9 })
    p.add({ shape: poly([[CX - 13, 26], [CX + 13, 26], [CX + 12, 29], [CX - 12, 29]]), colors: C.white, round: 1, light: 0.2 })
    p.add({ shape: both(ell(CX, 70, 8, 6), (x, y) => y > 67), colors: C.gold, round: 4, light: 0.2 })
    p.add({ shape: any(stroke([[CX, 76, 1.4], [CX, 84, 1.4]]), ell(CX, 86, 5, 2)), colors: C.gold, round: 2, light: 0.1 })
    for (const s of [-1, 1]) hand(p, CX + s * 9, 72, C.blush, 3.2)
    p.glow(CX, 66, 16, '#fff0b0', 0.7)
  }, [CX, 40, '#fff0c0', 0.45]),

  // He measures the wind with a wet finger, and is never wrong
  54: () => card('wall', p => {
    body(p, C.leather, { w: 22 })
    neck(p, C.tan, 6)
    face(p, { skin: C.tan, w: 12, jaw: 10, eyes: 'side', color: '#5a6a3a', brows: 'one', brow: C.brown, mouth: 'flat', nose: 1.6, wrinkles: 1 })
    beard(p, C.brown, { top: 40, long: 56, w: 10 })
    hair(p, C.brown, [[19, 30], [18, 20], [24, 13], [34, 11], [44, 15], [46, 28], [41, 21], [32, 18], [23, 22]])
    p.add({ shape: poly([[8, 80], [56, 74], [57, 78], [9, 84]]), colors: C.leather, round: 2, light: 0.1 })
    p.add({ shape: stroke([[46, 64, 1.4], [53, 76, 1.6], [46, 88, 1.4]]), colors: C.iron, round: 2, light: 0.16 })
    p.path([[46, 64], [30, 77], [46, 88]], '#d8ccac')
    hand(p, 16, 84, C.tan, 3.6)
  }, [CX, 30, '#e8a24a', 0.3]),

  // He swore before the altar; the altar still blushes
  55: () => card('dusk', p => {
    halo(p, 9, '#ffe07a')
    body(p, C.white, { w: 24 })
    plate(p, C.steel, C.gold, { w: 20, size: 11 })
    p.add({ shape: cross(CX, 60, 6, 22, 1.8), colors: C.gold, round: 1.5, light: 0.15 })
    helmet(p, C.steel, { top: 12, brim: 30, w: 14, trim: C.gold })
    p.paint(poly([[CX - 10, 31], [CX + 10, 31], [CX + 10, 33], [CX - 10, 33]]), '#120a0c').paint(poly([[CX - 1, 26], [CX + 1, 26], [CX + 1, 40], [CX - 1, 40]]), '#120a0c')
    p.glow(CX - 5, 32, 4, '#fff0a0', 0.8).glow(CX + 5, 32, 4, '#fff0a0', 0.8)
    sword(p, 53, 90, 53, 34, { colors: C.steel, hilt: C.gold, w: 3 })
    hand(p, 53, 88, C.steel, 4.4)
    shield(p, 13, 76, 12, C.white, C.gold, C.gold)
  }, [CX, 26, '#ffe07a', 0.5]),

  // A pitchfork, a borrowed helmet and all the courage of the village
  t01: () => card('sky', p => {
    body(p, C.leather, { w: 17 })
    neck(p, C.blush, 4)
    face(p, { w: 10.5, eyes: 'wide', brows: 'up', brow: C.blond, mouth: 'flat', cheeks: 1.5, nose: 0.9 })
    p.add({ shape: both(ell(CX, 24, 14, 12), (x, y) => y < 25), colors: C.iron, round: 5, light: 0.1, drop: [1, 3] })
    pole(p, 50, 96, 50, 18, C.leather, 1.3)
    for (const k of [-3, 0, 3]) p.add({ shape: stroke([[50 + k, 24, 0.9], [50 + k, 12, 0.6]]), colors: C.iron, round: 1, light: 0.2 })
    p.add({ shape: stroke([[47, 24, 0.9], [53, 24, 0.9]]), colors: C.iron, round: 1 })
    hand(p, 50, 64, C.blush, 3.2)
  }),

  /* ── 19 December 2026: area spells ── */

  // Arrows from above, over the front line and into the back one
  56: () => card('dusk', p => {
    p.add({ shape: (x, y) => y > 74 - noise(x / 9, 4, 2) * 5, colors: C.moss, round: 3, light: -0.22, relief: (x, y) => noise(x / 3, y / 2, 5) * 2 })
    const arrow = (x, y, k) => { // x, y: the point; k: its size
      const dx = -0.42, dy = -0.91, long = 22 * k
      p.line(x + dx * 4, y + dy * 4 - 12, x + dx * long * 1.7, y + dy * long * 1.7 - 12, '#f3c987')
      p.add({ shape: stroke([[x + dx * 3, y + dy * 3, 0.9 * k], [x + dx * long, y + dy * long, 1.1 * k]]), colors: C.bone, round: 1, light: 0.2, shadow: 0.3 })
      p.add({ shape: poly([[x, y], [x - 3.2 * k, y - 4.4 * k], [x + 1.6 * k, y - 6 * k]]), colors: C.steel, round: 1.5, light: 0.3, shadow: 0 })
      const tx = x + dx * long, ty = y + dy * long
      for (const s of [-1, 1]) p.add({ shape: poly([[tx + 0.8, ty + 5 * k], [tx + s * 3.4 * k, ty - 1 * k], [tx - 0.8, ty - 2 * k]]), colors: s < 0 ? C.white : C.crimson, round: 1, light: 0.14, shadow: 0 })
    }
    for (const [x, y, k] of [[14, 26, 0.6], [55, 22, 0.6], [36, 20, 0.6], [24, 44, 0.85], [58, 48, 0.85], [44, 62, 1.15], [17, 72, 1.15]]) arrow(x, y, k)
    for (const [x, y] of [[44, 64], [17, 74]]) for (const s of [-1, 1]) p.line(x, y, x + s * 5, y - 3, '#d8b070').line(x, y, x + s * 3, y - 5, '#a8804a')
  }, [30, 18, '#ffc46a', 0.5]),

  // It rises behind whoever is being judged
  57: () => card('dusk', p => {
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2 + 0.08, r = i % 2 ? 62 : 44
      p.add({ shape: poly([[CX + Math.cos(a - 0.07) * 17, 36 + Math.sin(a - 0.07) * 17], [CX + Math.cos(a) * r, 36 + Math.sin(a) * r], [CX + Math.cos(a + 0.07) * 17, 36 + Math.sin(a + 0.07) * 17]]), colors: ramp('#a8521c', '#e08a2c', '#f8c850', '#fff0a8'), round: 2, light: i % 2 ? 0.06 : -0.12, shadow: 0 })
    }
    p.add({ shape: ell(CX, 36, 17, 17), colors: C.gold, round: 4, light: 0.1, drop: [1, 3] })
    p.add({ shape: ell(CX, 36, 13.5, 13.5), colors: ramp('#c8742a', '#efb040', '#fbe07a', '#fffbe0'), round: 12, light: 0.26, shadow: 0 })
    // The judge: an eye, open
    p.paint(blob([[CX - 9, 36], [CX, 31], [CX + 9, 36], [CX, 41]]), '#7a3414').paint(blob([[CX - 7, 36], [CX, 32.5], [CX + 7, 36], [CX, 39.5]]), '#fff6d0')
    p.paint(ell(CX, 36, 2.8, 3), '#b4521c').paint(ell(CX, 36, 1.2, 2), '#2a0e08').dot(CX - 1, 35, '#ffffff')
    p.add({ shape: (x, y) => y > 77 - noise(x / 7, 3, 6) * 6, colors: C.soot, round: 3, light: -0.2, shadow: 0 })
    for (const [x, h] of [[12, 13], [22, 10], [45, 11], [54, 14]]) p.add({ shape: any(ell(x, 82 - h, 2.2, 2.4), poly([[x - 2.6, 84 - h], [x + 2.6, 84 - h], [x + 3.4, 90], [x - 3.4, 90]])), colors: C.soot, round: 2, light: -0.14, shadow: 0 })
    p.glow(CX, 36, 34, '#ffdf80', 0.9)
  }, [CX, 36, '#ffd060', 0.6]),

  /* ── 23 December 2026: ten more spells of the light (58–67) ── */

  // Blessed three times, two of them just in case
  58: () => card('chapel', p => {
    p.add({ shape: poly([[CX - 5, 74], [CX + 5, 74], [CX + 9, 94], [CX - 9, 94]]), colors: C.stone, round: 3, light: -0.06 })
    p.add({ shape: both(ell(CX, 64, 22, 13), (x, y) => y > 63), colors: C.stone, round: 6, light: 0.04, drop: [1, 4] })
    p.add({ shape: ell(CX, 63, 22, 4.6), colors: C.stone, round: 2, light: 0.16 })
    p.add({ shape: ell(CX, 63, 18.5, 3), colors: C.ice, round: 2, light: 0.22, shadow: 0 })
    // The flask, poured by a steady hand
    p.add({ shape: blob([[38, 10], [46, 11], [52, 19], [49, 28], [40, 28], [33, 20]]), colors: C.ice, round: 6, light: 0.18, drop: [1, 3] })
    p.add({ shape: stroke([[36, 21, 2.6], [27, 27, 1.8]]), colors: C.ice, round: 2, light: 0.1 })
    p.add({ shape: ell(50, 12, 3, 3), colors: C.brass, round: 2, light: 0.14 })
    hand(p, 52, 26, C.blush, 4)
    p.path([[26, 29], [25, 38], [27, 47], [29, 55], [31, 62]], '#e8fbf4').path([[28, 29], [28, 40], [30, 50], [33, 62]], '#8fd0ec')
    for (const [x, y] of [[18, 42], [21, 52], [39, 46], [44, 55], [15, 58], [49, 46], [36, 56]]) p.add({ shape: ell(x, y, 1.2, 1.8), colors: C.ice, round: 1, light: 0.35, shadow: 0 })
    p.glow(CX, 62, 24, '#bfe8ff', 0.6)
  }, [CX, 56, '#bfe8ff', 0.4]),

  // The banner leads; the king follows the banner
  59: () => card('dusk', p => {
    for (const [x, h] of [[8, 26], [16, 34], [50, 32], [58, 24]]) {
      pole(p, x, 96, x, h, C.leather, 1)
      p.add({ shape: poly([[x, h - 9], [x + 2.4, h], [x - 2.4, h]]), colors: C.steel, round: 1.5, light: 0.24 })
    }
    pole(p, 28, 96, 28, 4, C.brass, 1.4)
    p.add({ shape: poly([[29, 7], [56, 11], [50, 21], [56, 32], [29, 30]]), colors: C.blue, round: 3, relief: (x) => Math.sin(x / 3.2) * 1.4, drop: [1, 3] })
    p.add({ shape: poly([[35, 22], [33, 13], [37, 17], [40, 11], [43, 17], [47, 13], [45, 22]]), colors: C.brass, round: 2, light: 0.2, shadow: 0.3 })
    p.add({ shape: ell(28, 3, 2.4, 2.4), colors: C.brass, round: 2, light: 0.3 })
    // Those who march behind it
    for (let i = 0; i < 5; i++) {
      const x = 6 + i * 13, y = 62 + (i % 2) * 3
      p.add({ shape: blob([[x, y + 6], [x + 7, y + 10], [x + 8, 96], [x - 8, 96], [x - 7, y + 10]]), colors: C.crimson, round: 4, light: -0.06 })
      p.add({ shape: both(ell(x, y, 5.6, 7), (a, b) => b < y + 3), colors: C.steel, round: 5, light: 0.08, drop: [1, 3] })
      p.add({ shape: poly([[x - 6, y + 2], [x + 6, y + 2], [x + 6, y + 4.4], [x - 6, y + 4.4]]), colors: C.gold, round: 1, shadow: 0.2 })
    }
  }, [28, 18, '#ffd27a', 0.5]),

  // No arrow gets through who prays behind a wall
  60: () => card('night', p => {
    p.paint(but(ell(CX, 52, 30, 34), ell(CX, 52, 27.5, 31.5)), '#f6d870')
    for (let row = 0; row < 6; row++) {
      for (let i = -1; i < 5; i++) {
        const x = i * 15 + (row % 2) * 7, y = 50 + row * 8
        p.add({ shape: poly([[x + 1, y], [x + 14, y], [x + 14, y + 7], [x + 1, y + 7]]), colors: C.stone, round: 2.5, light: 0.06 - row * 0.05, drop: [1, 2] })
      }
    }
    kite(p, CX, 34, 11, 26, C.white, C.gold)
    p.add({ shape: cross(CX, 24, 7, 20, 1.6), colors: C.gold, round: 1.5, light: 0.2 })
    // The arrows that broke on it
    for (const [x, y, s] of [[4, 14, 1], [60, 22, -1], [8, 38, 1]]) {
      p.add({ shape: stroke([[x, y, 0.8], [x + s * 9, y + 7, 0.8]]), colors: C.leather, round: 1, light: 0.2 })
      p.paint(star(x + s * 11, y + 9, 3), '#fff6d0')
    }
    p.glow(CX, 40, 30, '#ffe8a0', 0.55)
  }, [CX, 40, '#ffe8a0', 0.45]),

  // Bell, book and candle
  61: () => card('chapel', p => {
    p.add({ shape: stroke([[24, 6, 2], [24, -2, 2]]), colors: C.leather, round: 2 })
    p.add({ shape: blob([[20, 8], [28, 6], [32, 16], [37, 28], [11, 28], [16, 16]]), colors: C.brass, round: 6, light: 0.06, drop: [1, 4] })
    p.add({ shape: poly([[9, 28], [39, 28], [39, 32], [9, 32]]), colors: C.brass, round: 2, light: 0.16 })
    p.add({ shape: ell(24, 35, 3, 3), colors: C.iron, round: 2, light: 0.1 })
    // The candle, just put out
    p.add({ shape: poly([[46, 32], [52, 32], [53, 60], [45, 60]]), colors: C.bone, round: 3, light: 0.12, drop: [1, 3] })
    p.add({ shape: ell(49, 61, 9, 2.8), colors: C.brass, round: 2 })
    p.path([[49, 31], [49, 26], [46, 22], [50, 16], [47, 9], [50, 2]], '#b9b3c0').path([[49, 28], [52, 22], [49, 17]], '#8f8999')
    p.dot(49, 31, '#ff7a24').glow(49, 31, 6, '#ff7a24', 0.6)
    // The book, shut and chained
    p.add({ shape: poly([[9, 62], [47, 58], [51, 74], [13, 80]]), colors: C.blood, round: 3, light: 0.02, drop: [1, 4] })
    p.add({ shape: poly([[13, 77], [49, 71], [50, 76], [14, 82]]), colors: C.bone, round: 1, light: 0.1 })
    for (let x = 8; x < 52; x += 4) p.add({ shape: ell(x, 70 - (x - 30) * 0.08, 2.2, 1.6), colors: C.iron, round: 1, light: 0.2, shadow: 0.2 })
    p.add({ shape: ell(30, 70, 3.2, 3.2), colors: C.iron, round: 2, light: 0.24 })
    p.dot(30, 70, '#0d080c')
  }, [24, 24, '#ffd45a', 0.3]),

  // The same king, and not quite
  62: () => card('wall', p => {
    for (const [cx, copy] of [[17, false], [47, true]]) {
      p.add({ shape: blob([[cx, 50], [cx + 13, 56], [cx + 15, 96], [cx - 15, 96], [cx - 13, 56]]), colors: copy ? C.blue : C.crimson, round: 6, drop: [1, 4] })
      face(p, { cx, cy: 34, w: 9, top: 22, chin: 48, jaw: 7, eyes: 'angry', color: copy ? '#c9a040' : '#4a7a9a', brows: 'flat', brow: C.grey, mouth: copy ? 'smirk' : 'flat', nose: 1.1, ears: false, scar: false })
      const tips = [-1, 0, 1].map(k => poly([[cx + k * 7 - 3, 22], [cx + k * 7 + 3, 22], [cx + k * 8.4, 13 - (k ? 0 : 3)]]))
      p.add({ shape: any(...tips, poly([[cx - 10, 21], [cx + 10, 21], [cx + 9, 26], [cx - 9, 26]])), colors: copy ? C.iron : C.brass, round: 2.5, light: 0.1, drop: [1, 3] })
      p.paint(ell(cx, 23.5, 1.4, 1.3), copy ? '#3a6ac0' : '#c03a3a')
    }
    p.line(32, 4, 32, 92, '#d9c4ff').glow(32, 30, 14, '#d9c4ff', 0.4)
    for (const [x, y] of [[32, 8], [32, 44], [32, 66]]) p.paint(star(x, y, 3), '#ffffff')
  }, [32, 30, '#e8a24a', 0.3]),

  // The crown comes down, and whoever bears it grows
  63: () => card('chapel', p => {
    for (let i = -4; i <= 4; i++) p.line(CX, 34, CX + i * 11, -4, i % 2 ? '#f8d888' : '#fff0b0')
    crown(p, C.brass, { y: 34, w: 17, h: 15, gems: '#c03a3a' })
    p.add({ shape: blob([[10, 68], [32, 60], [54, 68], [56, 76], [32, 82], [8, 76]]), colors: C.crimson, round: 7, light: 0.06, drop: [1, 4] })
    for (const x of [9, 55]) p.add({ shape: ell(x, 79, 2.4, 3.6), colors: C.brass, round: 2, light: 0.1 })
    p.add({ shape: stroke([[14, 94, 1.6], [46, 52, 1.6]]), colors: C.brass, round: 2, light: 0.2 })
    orb(p, 47, 50, 4.4, C.ice, '#bfe8ff')
    p.glow(CX, 26, 30, '#ffe08a', 0.7)
  }, [CX, 30, '#ffe8a0', 0.5]),

  // A thousand lances set out
  64: () => card('sky', p => {
    for (const [x, h, k] of [[6, 22, 0.9], [22, 6, 1.1], [42, 14, 1]]) {
      pole(p, x, 96, x + 4, h, C.leather, 1.1)
      p.add({ shape: poly([[x + 4, h + 1], [x + 19 * k, h + 4], [x + 13 * k, h + 9], [x + 19 * k, h + 14], [x + 4, h + 13]]), colors: C.white, round: 2, relief: (a) => Math.sin(a / 2.4) })
      p.paint(cross(x + 10, h + 3, 2.8, 9, 0.8), '#c03a3a')
    }
    // Two chargers, side by side
    for (const [x, y, s] of [[17, 56, 1], [47, 62, -1]]) {
      p.add({ shape: blob([[x - 8 * s, y + 40], [x - 9 * s, y + 10], [x - 2 * s, y - 4], [x + 5 * s, y - 5], [x + 15 * s, y + 9], [x + 12 * s, y + 14], [x + 4 * s, y + 11], [x + 9 * s, y + 40]]), colors: C.brown, round: 7, relief: strands(2.4, 1, 6, 4), drop: [1, 4] })
      p.add({ shape: poly([[x - 2 * s, y - 3], [x, y - 13], [x + 3 * s, y - 4]]), colors: C.brown, round: 2 })
      p.add({ shape: poly([[x + 1 * s, y - 5], [x + 8 * s, y + 3], [x + 13 * s, y + 10], [x + 8 * s, y + 9], [x - 1 * s, y - 2]]), colors: C.steel, round: 2, light: 0.2 })
      p.paint(ell(x + 4 * s, y + 1, 1.3, 1.1), '#0d080b').dot(x + 4 * s, y + 0.6, '#fff0a0')
    }
  }, [32, 20, '#ffd27a', 0.45]),

  // Those who fell for the kingdom answer
  65: () => card('night', p => {
    for (const [x, y, k] of [[13, 46, 0.82], [51, 46, 0.82], [32, 36, 1.05]]) {
      p.add({ shape: blob([[x, y - 16 * k], [x + 8 * k, y - 10 * k], [x + 9 * k, y], [x + 13 * k, y + 40 * k], [x + 4 * k, y + 33 * k], [x, y + 44 * k], [x - 4 * k, y + 33 * k], [x - 13 * k, y + 40 * k], [x - 9 * k, y], [x - 8 * k, y - 10 * k]]), colors: C.ice, round: 6, light: 0.04, drop: [1, 3] })
      p.paint(ell(x, y - 6 * k, 5 * k, 6.4 * k), '#0d1420')
      for (const s of [-1, 1]) p.dot(x + s * 2.2 * k, y - 7 * k, '#fff4c0').glow(x + s * 2.2 * k, y - 7 * k, 5, '#ffe8a0', 0.6)
      p.paint(but(ell(x, y - 20 * k, 7.4 * k, 2.4 * k), ell(x, y - 20 * k, 5.4 * k, 1.1 * k)), '#ffe07a').glow(x, y - 20 * k, 10 * k, '#ffe07a', 0.5)
    }
    p.add({ shape: (a, b) => b > 80 - noise(a / 6, 2, 5) * 4, colors: C.stone, round: 2, light: -0.2 })
    p.glow(CX, 80, 30, '#fff0b0', 0.55)
  }, [CX, 40, '#cfe8ff', 0.35]),

  // Once a century, and today is the day
  66: () => card('sky', p => {
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + 0.1
      p.line(CX, 30, CX + Math.cos(a) * 52, 30 + Math.sin(a) * 52, i % 2 ? '#fff6d0' : '#f6d870')
    }
    p.add({ shape: ell(CX, 30, 13, 13), colors: ramp('#efb040', '#fbe07a', '#fffbe0'), round: 9, light: 0.3, shadow: 0 })
    // The dove
    p.add({ shape: poly([[CX - 2, 29], [CX - 19, 13], [CX - 13, 23], [CX - 18, 23], [CX - 8, 31]]), colors: C.white, round: 2, light: 0.18 })
    p.add({ shape: blob([[CX - 6, 29], [CX + 2, 25], [CX + 8, 28], [CX + 12, 26], [CX + 10, 31], [CX + 2, 36], [CX - 6, 33]]), colors: C.white, round: 4, light: 0.22, drop: [1, 2] })
    p.add({ shape: poly([[CX + 2, 27], [CX + 9, 9], [CX + 9, 20], [CX + 15, 17], [CX + 8, 30]]), colors: C.white, round: 2, light: 0.12 })
    p.dot(CX + 9, 28, '#1a1020')
    // The hands that waited for it
    for (const [x, s] of [[12, 1], [52, -1]]) {
      p.add({ shape: stroke([[x - s * 4, 96, 4.4], [x + s * 2, 70, 3]]), colors: C.blush, round: 3, light: -0.08 })
      hand(p, x + s * 3, 66, C.blush, 4.2)
    }
    p.glow(CX, 30, 36, '#fff0a0', 0.8)
  }, [CX, 30, '#fff0a0', 0.5]),

  // Everyone is called. Two come back
  67: () => card('dusk', p => {
    p.path([[8, 0], [15, 16], [9, 22], [17, 40]], '#fff4a0').path([[57, 0], [49, 14], [55, 20], [47, 34]], '#fff4a0')
    // The great balance
    pole(p, 32, 72, 32, 14, C.brass, 1.8)
    p.add({ shape: stroke([[9, 23, 1.4], [55, 13, 1.4]]), colors: C.brass, round: 2, light: 0.2 })
    p.add({ shape: ell(32, 13, 3.8, 3.8), colors: C.brass, round: 3, light: 0.24 })
    for (const [x, y] of [[11, 43], [53, 31]]) {
      p.path([[x, y - 20 + (x < CX ? 0 : 2)], [x - 8, y]], '#cf9a3a').path([[x, y - 20 + (x < CX ? 0 : 2)], [x + 8, y]], '#cf9a3a')
      p.add({ shape: both(ell(x, y, 9.4, 5), (a, b) => b > y - 0.5), colors: C.brass, round: 3, light: 0.14, drop: [1, 2] })
    }
    p.add({ shape: ell(11, 39, 3.2, 3.4), colors: C.bone, round: 2, light: 0.1 }).dot(10, 39, '#0d080c').dot(12, 39, '#0d080c')
    p.add({ shape: blob([[53, 18], [56, 22], [54, 30], [52, 30], [51, 23]]), colors: C.white, round: 1.5, light: 0.2 }).line(53, 20, 53, 31, '#9a8a6a')
    // The graves open below
    p.add({ shape: (x, y) => y > 72, colors: C.stone, round: 2, light: -0.2, relief: (x, y) => noise(x / 3, y / 2, 5) * 2 })
    for (const x of [13, 51]) {
      p.paint(poly([[x - 7, 78], [x + 7, 78], [x + 5, 92], [x - 5, 92]]), '#07050a')
      p.add({ shape: stroke([[x, 90, 1.6], [x, 80, 1.4]]), colors: C.bone, round: 1.5, light: 0.1 })
      hand(p, x, 78, C.bone, 2.8)
    }
    p.glow(32, 30, 34, '#ffdf80', 0.5)
  }, [32, 14, '#fff0a0', 0.5]),
}
