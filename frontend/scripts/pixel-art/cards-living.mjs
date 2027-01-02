import { C, CX, any, beard, blob, body, bones, both, bow, but, card, crown, ell, face, flame, forHologram, gore, hair, hand, helmet, hood, kite, longHair, moustache, neck, noise, orb, plate, pole, poly, shield, strands, stroke, sword } from './card-kit.mjs'

const INK = '#0d080c'
const star = (x, y, r) => any(poly([[x, y - r], [x + r * 0.35, y], [x, y + r], [x - r * 0.35, y]]), poly([[x - r, y], [x, y - r * 0.35], [x + r, y], [x, y + r * 0.35]]))
/** A bell with its mouth down: (x, y) is where it hangs from. */
const bell = (p, x, y, s = 1, colors = C.brass) => {
  p.add({ shape: blob([[x, y], [x + 4 * s, y + 2 * s], [x + 5 * s, y + 9 * s], [x + 8 * s, y + 14 * s], [x - 8 * s, y + 14 * s], [x - 5 * s, y + 9 * s], [x - 4 * s, y + 2 * s]]), colors, round: 4 * s, light: 0.1, drop: [1, 3] })
  p.add({ shape: poly([[x - 8 * s, y + 12.4 * s], [x + 8 * s, y + 12.4 * s], [x + 8.6 * s, y + 15 * s], [x - 8.6 * s, y + 15 * s]]), colors, round: 1.4, light: 0.18, shadow: 0 })
  return p.add({ shape: ell(x, y + 16.6 * s, 2 * s, 2 * s), colors: C.iron, round: 1.6, light: 0.1 })
}
/** The sound of something: arcs that open from (x, y) to one side (s). */
const waves = (p, x, y, s, color, radii = [8, 12, 16]) => {
  for (const r of radii) p.path([-0.7, -0.35, 0, 0.35, 0.7].map(a => [x + s * Math.cos(a) * r, y + Math.sin(a) * r]), color)
  return p.glow(x + s * 10, y, 14, color, 0.35)
}
const note = (p, x, y, color) => p.paint(ell(x, y, 1.7, 1.3), color).path([[x + 1.4, y], [x + 1.4, y - 6], [x + 4, y - 4.6]], color).glow(x, y - 2, 6, color, 0.5)

/* The cards of 1 January 2027 that stand on the field: the light side's, by number. */
export const LIVING_LIGHT = {
  // He rings at every hour, and at some that do not exist
  68: () => card('chapel', p => {
    body(p, C.crimson, { w: 17 })
    p.add({ shape: blob([[CX, 52], [43, 55], [48, 72], [44, 80], [20, 80], [16, 72], [21, 55]]), colors: C.white, round: 5, light: 0.04, relief: strands(2.4, 2, 9, 4) })
    neck(p, C.blush, 4)
    face(p, { w: 11, top: 20, jaw: 8, eyes: 'round', color: '#5a7a4a', brows: 'sad', brow: C.brown, mouth: 'smile', nose: 0.8, scar: false })
    for (const [x, y] of [[25, 38], [27, 40], [37, 39], [39, 37]]) p.dot(x, y, '#a8573a')
    hair(p, C.brown, [[20, 31], [18, 21], [24, 14], [32, 12], [40, 14], [46, 21], [44, 31], [42, 25], [22, 25]])
    bell(p, 15, 50, 1.15)
    p.add({ shape: stroke([[15, 51, 1.6], [15, 43, 1.6]]), colors: C.leather, round: 1.5, light: 0.1 })
    hand(p, 15, 46, C.blush, 3.6)
    hand(p, 46, 74, C.blush, 3.2)
    waves(p, 21, 62, 1, '#ffe08a', [8, 12])
    waves(p, 9, 62, -1, '#ffe08a', [7])
  }, [18, 58, '#ffe08a', 0.45]),

  // Nobody asked for that song. Everybody fights better to it
  69: () => card('dusk', p => {
    body(p, C.moss, { w: 19 })
    p.add({ shape: blob([[CX, 50], [44, 53], [47, 60], [CX, 64], [17, 60], [20, 53]]), colors: C.crimson, round: 4, light: 0.06 })
    neck(p, C.tan, 4)
    face(p, { skin: C.tan, w: 11, jaw: 8, eyes: 'wink', color: '#8a6a2a', brows: 'one', brow: C.brown, mouth: 'smirk', nose: 1, scar: false })
    moustache(p, C.brown, { w: 7, curl: 1 })
    hair(p, C.brown, [[19, 38], [17, 24], [25, 16], [39, 16], [47, 24], [45, 38], [43, 27], [21, 27]])
    p.add({ shape: blob([[15, 22], [21, 10], [36, 7], [49, 13], [50, 22], [40, 19], [24, 19]]), colors: C.crimson, round: 5, drop: [1, 3] })
    p.add({ shape: stroke([[45, 14, 1.6], [54, 6, 2.2], [61, 8, 0.5]]), colors: C.gold, round: 1.5, light: 0.1 })
    // The lute, across the chest
    p.add({ shape: blob([[20, 60], [32, 62], [36, 72], [30, 84], [17, 87], [8, 80], [9, 68]]), colors: C.leather, round: 8, light: 0.12, drop: [2, 4] })
    p.add({ shape: stroke([[32, 68, 2.4], [56, 50, 2]]), colors: C.brown, round: 2, light: 0.1 }).add({ shape: poly([[53, 47], [62, 46], [62, 51], [57, 54]]), colors: C.brown, round: 2, light: 0.16 })
    p.paint(ell(22, 73, 4, 3.8), INK).paint(but(ell(22, 73, 4.8, 4.6), ell(22, 73, 4, 3.8)), '#d9b04a')
    for (const d of [-1, 0, 1]) p.hair([[14 + d, 78 + d], [57 + d * 0.6, 49 + d * 0.6]], '#f2e8c8')
    hand(p, 25, 76, C.tan, 3.6)
    hand(p, 48, 57, C.tan, 3.4)
    note(p, 10, 44, '#ffe08a')
    note(p, 53, 34, '#ffc85a')
  }, [24, 66, '#ffc45a', 0.4]),

  // She embroidered the shield with what grew on the wall
  70: () => card('sky', p => {
    longHair(p, C.red, { w: 12.5, long: 56 })
    body(p, C.leather, { w: 20 })
    plate(p, C.steel, C.moss, { w: 17, size: 9 })
    neck(p, C.blush, 4)
    face(p, { w: 11, jaw: 9, eyes: 'angry', color: '#4a8a4a', brows: 'angry', brow: C.red, mouth: 'flat', nose: 0.9 })
    hair(p, C.red, [[19, 33], [18, 20], [25, 13], [39, 13], [46, 20], [45, 33], [41, 23], [30, 25], [22, 24]])
    p.add({ shape: poly([[19, 21], [45, 21], [45, 24], [19, 24]]), colors: C.moss, round: 1.5, light: 0.1 })
    shield(p, CX, 76, 20, C.moss, C.steel, C.brass)
    // Briars, with thorns longer than fingers
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 + 0.2
      p.add({ shape: poly([[CX + Math.cos(a - 0.14) * 19, 76 + Math.sin(a - 0.14) * 19], [CX + Math.cos(a) * 29, 76 + Math.sin(a) * 29], [CX + Math.cos(a + 0.14) * 19, 76 + Math.sin(a + 0.14) * 19]]), colors: C.bone, round: 1.5, light: 0.12 })
    }
    p.add({ shape: stroke([[15, 68, 1.2], [24, 64, 1.4], [30, 70, 1.3], [40, 66, 1.4], [49, 72, 1.2]]), colors: C.grass, round: 1.4, light: 0.16 })
    for (const [x, y] of [[20, 66], [35, 68], [45, 69]]) p.add({ shape: ell(x, y, 2.6, 2.4), colors: C.crimson, round: 2, light: 0.16 }).speck(x, y, '#ffb0a0')
    gore(p, [[6, 72, 5], [57, 68, 6]])
  }, [32, 34, '#ffd28a', 0.3]),

  // What is behind the target is also a target
  71: () => card('wall', p => {
    body(p, C.blood, { w: 23 })
    plate(p, C.iron, C.leather, { w: 20, size: 10 })
    neck(p, C.tan, 6)
    face(p, { skin: C.tan, w: 12.5, jaw: 11, eyes: 'angry', color: '#6a7a8a', brows: 'angry', brow: C.black, mouth: 'grin', nose: 1.5 })
    beard(p, C.black, { top: 41, long: 54, w: 10 })
    helmet(p, C.iron, { top: 12, brim: 27, w: 14, nasal: true, trim: C.steel })
    // The siege crossbow, and a bolt as long as an arm
    p.add({ shape: poly([[25, 92], [39, 92], [37, 58], [27, 58]]), colors: C.leather, round: 3, light: 0.14, drop: [2, 4] })
    p.add({ shape: stroke([[-1, 78, 1.6], [12, 64, 3.4], [32, 60, 3.8], [52, 64, 3.4], [65, 78, 1.6]]), colors: C.iron, round: 3, light: 0.14, drop: [1, 4] })
    p.path([[0, 78], [32, 84], [64, 78]], '#d8ccac').path([[0, 79], [32, 85], [64, 79]], '#8a7a5c')
    p.add({ shape: stroke([[CX, 84, 1.8], [CX, 52, 1.8]]), colors: C.leather, round: 1.6, light: 0.24 })
    p.add({ shape: poly([[CX - 5, 56], [CX + 5, 56], [CX, 42]]), colors: C.steel, round: 2, light: 0.24, drop: [1, 3] })
    for (const s of [-1, 1]) hand(p, CX + s * 9, 82, C.iron, 4.4)
  }, [32, 50, '#ffcf8a', 0.3]),

  // Her husband has six names on the sword. Hers are not finished
  74: () => card('dusk', p => {
    longHair(p, C.black, { w: 14, long: 64 })
    body(p, C.night, { w: 20 })
    plate(p, C.soot, C.steel, { w: 17, size: 9 })
    neck(p, C.pale, 4)
    face(p, { skin: C.pale, w: 11, jaw: 8, eyes: 'angry', color: '#8a3a3a', brows: 'angry', brow: C.black, mouth: 'frown', nose: 0.9, ears: false, scar: false })
    // The veil, and what ran under it
    p.add({ shape: but(blob([[CX, 9], [45, 14], [51, 32], [53, 60], [46, 64], [44, 40], [CX, 24], [20, 40], [18, 64], [11, 60], [13, 32], [19, 14]]), ell(CX, 38, 10.6, 13.6)), colors: C.black, round: 4, relief: strands(2, 2, 12, 6), light: 0.06, drop: [1, 3] })
    for (const s of [-1, 1]) p.hair([[CX + s * 5.4, 36.5], [CX + s * 6, 41], [CX + s * 5.4, 45]], '#1a1016')
    p.add({ shape: any(ell(21, 16, 3, 2.6), ell(25, 13, 2.4, 2.2)), colors: C.crimson, round: 2, light: 0.1 })
    sword(p, 46, 88, 46, 30, { colors: C.steel, hilt: C.iron, w: 3.4 })
    for (const y of [44, 50, 56, 62, 68]) p.hair([[44.4, y], [46, y + 1.6], [47.8, y]], '#3a2a2a')
    hand(p, 46, 90, C.soot, 4.4)
    // The ring she kept, on a chain
    p.path([[25, 54], [32, 64], [39, 54]], '#c9a040').paint(but(ell(32, 67, 3, 3), ell(32, 67, 1.8, 1.8)), '#f0cb66').glow(32, 67, 6, '#ffd45a', 0.5)
    gore(p, [[46, 38, 10], [44, 52, 8]])
  }, [32, 34, '#d86a4a', 0.3]),

  // For every soul he cures, a tenth of somebody else's
  75: () => card('chapel', p => {
    body(p, C.crimson, { w: 25 })
    p.add({ shape: blob([[CX, 48], [48, 52], [54, 64], [44, 70], [CX, 74], [20, 70], [10, 64], [16, 52]]), colors: C.crimson, round: 7, light: 0.1, drop: [1, 4] })
    neck(p, C.blush, 7)
    face(p, { w: 14, jaw: 13, chin: 51, eyes: 'sleepy', color: '#6a5a2a', brows: 'one', brow: C.grey, mouth: 'smirk', nose: 1.5, wrinkles: 0.6, scar: false })
    p.add({ shape: blob([[CX, 12], [44, 15], [47, 23], [17, 23], [20, 15]]), colors: C.crimson, round: 4, drop: [1, 2] })
    // The wide hat with its tassels
    p.add({ shape: ell(CX, 20, 27, 5), colors: C.crimson, round: 3, light: 0.16, drop: [1, 4] })
    p.add({ shape: both(ell(CX, 18, 13, 9), (x, y) => y < 19), colors: C.crimson, round: 5, light: 0.1 })
    for (const s of [-1, 1]) {
      p.path([[CX + s * 22, 22], [CX + s * 23, 38], [CX + s * 21, 46]], '#f0cb66')
      for (const [dx, y] of [[21, 47], [18.6, 51], [23.4, 51]]) p.add({ shape: poly([[CX + s * dx, y - 2], [CX + s * dx + 2, y + 3], [CX + s * dx - 2, y + 3]]), colors: C.gold, round: 1, light: 0.14 })
    }
    p.paint(ell(CX, 66, 3.4, 3.4), '#f0cb66').paint(ell(CX, 66, 2, 2), '#b02a2a').glow(CX, 66, 8, '#ff7a5a', 0.4)
    // The plate of the collection, already full
    p.add({ shape: ell(47, 81, 13, 4), colors: C.brass, round: 2, light: 0.14, drop: [1, 3] })
    for (let i = 0; i < 9; i++) p.add({ shape: ell(39 + (i % 5) * 4, 78 - Math.floor(i / 5) * 2.6, 2.8, 1.7), colors: C.gold, round: 1.4, light: 0.2, shadow: 0.4 })
    hand(p, 36, 84, C.blush, 4)
    hand(p, 14, 76, C.blush, 4)
    p.glow(14, 73, 12, '#ffe890', 0.7)
  }, [32, 28, '#ffd45a', 0.45]),

  // The wheat falls three at a time. So does everything else
  76: () => card('dusk', p => {
    longHair(p, C.blond, { w: 13.5, long: 62 })
    body(p, C.white, { w: 21 })
    p.add({ shape: poly([[22, 54], [42, 54], [45, 95], [19, 95]]), colors: C.leather, round: 4 })
    neck(p, C.tan, 5)
    face(p, { skin: C.tan, w: 12, jaw: 10, eyes: 'sleepy', color: '#5a7a3a', brows: 'flat', brow: C.blond, mouth: 'flat', nose: 1, scar: false })
    for (const [x, y] of [[24, 39], [27, 41], [37, 41], [40, 39]]) p.dot(x, y, '#a8573a')
    // A straw hat, with what stuck to it
    p.add({ shape: both(ell(CX, 20, 13, 12), (x, y) => y < 21), colors: C.gold, round: 5, light: 0.06, relief: (x, y) => Math.sin(y * 2 + x * 0.3) * 0.8 })
    p.add({ shape: ell(CX, 21, 25, 4.6), colors: C.gold, round: 2.4, light: 0.14, relief: (x) => Math.sin(x * 1.7) * 0.8, drop: [1, 4] })
    p.add({ shape: poly([[20, 16], [44, 16], [45, 20], [19, 20]]), colors: C.crimson, round: 1.4 })
    // The scythe of the field: a blade from side to side
    pole(p, 13, 96, 47, 6, C.leather, 1.9)
    p.add({ shape: blob([[46, 4], [50, 9], [34, 11], [14, 20], [1, 38], [4, 22], [18, 8], [34, 2]]), colors: C.steel, round: 3, light: 0.18, drop: [1, 4] })
    p.hair([[46, 9], [30, 11], [14, 20], [2, 36]], '#ffffff')
    hand(p, 21, 75, C.tan, 4)
    hand(p, 30, 54, C.tan, 3.6)
    for (const [x, h] of [[50, 30], [55, 36], [60, 28], [46, 22]]) {
      p.path([[x, 92], [x + 1, 92 - h]], '#cf9a3a')
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) p.add({ shape: ell(x + 1 + s * 1.5, 92 - h + i * 2.6, 1.3, 1.6), colors: C.gold, round: 1, light: 0.16, shadow: 0.2 })
    }
    gore(p, [[10, 26, 9], [20, 16, 7]])
  }, [32, 30, '#ffc45a', 0.45]),

  // The day one goes out, she lights two
  77: () => card('night', p => {
    for (const [x, y, h] of [[4, 62, 12], [11, 52, 9], [60, 60, 12], [53, 50, 10], [6, 78, 14], [58, 78, 14]]) {
      p.add({ shape: poly([[x - 2.4, y], [x + 2.4, y], [x + 2.4, y + h + 20], [x - 2.4, y + h + 20]]), colors: C.bone, round: 2, light: 0.02 })
      flame(p, x, y - 1, 0.6)
    }
    longHair(p, C.grey, { w: 13, long: 60 })
    body(p, C.blue, { w: 19 })
    neck(p, C.dark, 4)
    face(p, { skin: C.dark, w: 11, eyes: 'glow', color: '#ffc45a', brows: 'flat', brow: C.grey, mouth: 'flat', nose: 1, wrinkles: 0.8, scar: false, ears: false })
    hood(p, C.blue, { w: 16, hole: [12, 15], top: 12 })
    // A crown of candles, wax down to the brow
    p.add({ shape: poly([[18, 17], [46, 17], [45, 21], [19, 21]]), colors: C.brass, round: 2, light: 0.1, drop: [0, 2] })
    for (const [x, h] of [[20, 7], [26, 9], [32, 11], [38, 9], [44, 7]]) {
      p.add({ shape: any(poly([[x - 1.8, 18 - h], [x + 1.8, 18 - h], [x + 1.8, 18], [x - 1.8, 18]]), ell(x + 1, 19, 1, 3)), colors: C.bone, round: 1.6, light: 0.1 })
      flame(p, x, 17 - h, 0.55)
    }
    p.add({ shape: both(ell(CX, 76, 11, 8), (x, y) => y > 72), colors: C.brass, round: 4, light: 0.14, drop: [1, 3] })
    flame(p, CX, 73, 1.5)
    for (const s of [-1, 1]) hand(p, CX + s * 11, 78, C.dark, 3.8)
  }, [32, 50, '#ffb04a', 0.55]),

  // She lets go of the glove, and somebody far away falls
  78: () => card('sky', p => {
    body(p, C.blue, { w: 20 })
    p.add({ shape: blob([[CX, 50], [46, 54], [50, 64], [CX, 68], [14, 64], [18, 54]]), colors: C.fur, round: 5, light: 0.06, relief: strands(1.4, 2, 5, 3) })
    neck(p, C.tan, 4)
    face(p, { skin: C.tan, w: 11, jaw: 8.5, eyes: 'angry', color: '#b87a1a', brows: 'angry', brow: C.black, mouth: 'flat', nose: 1, scar: false })
    hair(p, C.black, [[19, 36], [18, 22], [25, 14], [39, 14], [46, 22], [45, 36], [42, 25], [32, 21], [22, 25]])
    p.add({ shape: blob([[17, 21], [22, 9], [36, 7], [47, 13], [48, 21], [32, 18]]), colors: C.blue, round: 4, drop: [1, 3] })
    p.paint(ell(25, 14, 2, 2), '#f0cb66')
    p.add({ shape: stroke([[25, 13, 1.4], [16, 4, 2], [8, 6, 0.5]]), colors: C.white, round: 1.5, light: 0.1 })
    // The falcon, on the glove, wings half open
    p.add({ shape: stroke([[34, 88, 5], [46, 74, 4.6], [50, 66, 4]]), colors: C.leather, round: 4, light: 0.1, drop: [1, 3] })
    for (const [pts, l] of [[[[49, 44], [40, 30], [37, 12], [45, 22], [47, 14], [52, 26], [54, 42]], -0.02], [[[54, 42], [58, 24], [64, 14], [66, 34], [62, 52]], 0.06]]) p.add({ shape: blob(pts), colors: C.brown, round: 3, light: l + 0.1, relief: strands(1.6, 2, 8, 5), drop: [1, 3] })
    p.add({ shape: blob([[50, 32], [56, 35], [58, 48], [53, 62], [47, 58], [45, 44]]), colors: C.bone, round: 5, light: 0.04, relief: (x, y) => (Math.floor(y) % 3 === 0 ? -1.4 : 0), drop: [1, 3] })
    p.add({ shape: ell(50, 32, 5.4, 5), colors: C.brown, round: 4, light: 0.1 })
    p.add({ shape: blob([[46, 31], [42, 34], [43, 37], [47, 35]]), colors: C.gold, round: 1.4, light: 0.16 })
    p.paint(ell(48.6, 31, 1.5, 1.4), '#ffc23a').dot(48.2, 31, INK)
    for (const x of [48, 53]) p.add({ shape: stroke([[x, 61, 1.3], [x - 1, 66, 1.2], [x - 3, 68, 0.6]]), colors: C.gold, round: 1, light: 0.1 })
    hand(p, 14, 78, C.tan, 3.6)
  }, [44, 30, '#ffe8b0', 0.35]),

  // While it stands, nobody runs
  79: () => card('dusk', p => {
    // The standard behind everything
    pole(p, 53, 96, 53, 0, C.gold, 1.7)
    p.add({ shape: poly([[52, 4], [8, 6], [13, 16], [5, 27], [13, 37], [52, 40]]), colors: C.gold, round: 4, light: 0.02, relief: (x) => Math.sin(x / 4) * 2, drop: [1, 4] })
    p.add({ shape: star(20, 21, 8), colors: C.crimson, round: 2, light: 0.1 })
    p.add({ shape: ell(53, 1, 3, 3), colors: C.brass, round: 2, light: 0.2 })
    body(p, C.crimson, { w: 25 })
    plate(p, C.gold, C.white, { w: 21, size: 12 })
    neck(p, C.gold, 6)
    face(p, { skin: C.dark, w: 12.5, jaw: 11, eyes: 'angry', color: '#c98a2a', brows: 'angry', brow: C.black, mouth: 'teeth', nose: 1.2, ears: false })
    helmet(p, C.gold, { top: 12, brim: 27, w: 14, nasal: false, trim: C.crimson })
    for (const s of [-1, 1]) p.add({ shape: poly([[CX + s * 9.5, 28], [CX + s * 14.5, 28], [CX + s * 13, 46], [CX + s * 9.5, 44]]), colors: C.gold, round: 3, light: 0.04 })
    p.add({ shape: blob([[CX, 12], [29, 4], [34, -2], [45, 0], [50, 10], [43, 7], [37, 11]]), colors: C.crimson, round: 3, relief: strands(2, 2, 4, 3), light: 0.1 })
    p.add({ shape: star(CX, 74, 8), colors: C.brass, round: 2, light: 0.24 }).glow(CX, 74, 14, '#ffd45a', 0.5)
    hand(p, 53, 66, C.gold, 4.6)
  }, [32, 24, '#ffd45a', 0.55]),

  // The sky follows her hand. It has no choice
  81: () => card('night', p => {
    longHair(p, C.white, { w: 15, long: 62 })
    body(p, C.night, { w: 18 })
    p.add({ shape: poly([[27, 52], [37, 52], [35, 74], [29, 74]]), colors: C.white, round: 3, light: 0.04 })
    for (const s of [-1, 1]) p.add({ shape: poly([[CX + s * 4, 54], [CX + s * 15, 52], [CX + s * 10, 74], [CX + s * 3, 80]]), colors: C.blue, round: 2, light: 0.06 })
    neck(p, C.pale, 4)
    face(p, { skin: C.pale, w: 11, jaw: 8, eyes: 'glow', color: '#8ad8ff', brows: 'angry', brow: C.white, mouth: 'flat', nose: 0.9, ears: false, scar: false })
    p.add({ shape: any(...[[20, 28, 8, 24], [21, 20, 10, 11], [28, 14, 24, 3], [36, 14, 42, 2], [43, 20, 55, 13], [44, 28, 57, 27]].map(([a, b, c, d]) => stroke([[a, b, 4], [(a + c) / 2, (b + d) / 2 + 1, 2.6], [c, d, 0.5]])), blob([[20, 30], [19, 19], [32, 12], [45, 19], [44, 30], [39, 21], [25, 21]])), colors: C.white, round: 4, relief: strands(2.6, 2, 6, 5), light: 0.04, drop: [1, 2] })
    // The baton, and the storm on its tip
    p.add({ shape: stroke([[48, 92, 6], [55, 70, 4.4], [52, 56, 3.4]]), colors: C.night, round: 4, light: 0.1, drop: [1, 3] })
    hand(p, 51, 54, C.pale, 3.6)
    p.add({ shape: stroke([[51, 54, 1.1], [58, 36, 0.6]]), colors: C.bone, round: 1, light: 0.24 })
    for (const pts of [[[58, 36], [53, 28], [59, 22], [55, 12], [61, 2]], [[58, 36], [62, 30], [60, 24]], [[6, 88], [12, 74], [7, 66], [15, 52]]]) p.path(pts, '#fff7c8').path(pts.map(([x, y]) => [x + 1, y]), '#8ad0ff').glow(pts[1][0], pts[1][1], 13, '#7ac8ff', 0.7)
    for (const [x, y] of [[8, 42], [14, 30]]) note(p, x, y, '#bfe8ff')
    hand(p, 15, 80, C.pale, 3.6)
    // Five lines of music, carried off by the wind
    for (let i = 0; i < 4; i++) p.hair([[0, 70 + i * 3], [16, 74 + i * 3], [30, 82 + i * 3], [44, 80 + i * 3]], '#5a86b8')
  }, [54, 30, '#8ac8ff', 0.5]),
}

/* …and the dark side's. */
export const LIVING_DARK = {
  // She signed before reading. She signed twice
  68: () => card('hell', p => {
    bow(p, 52, 64, 20, { colors: C.bone, s: 1, arrow: false })
    body(p, C.blood, { w: 18 })
    neck(p, C.pale, 4)
    face(p, { skin: C.pale, w: 11, jaw: 8, eyes: 'wide', color: '#c03a2a', brows: 'up', brow: C.black, mouth: 'grin', nose: 0.9, scar: false })
    hood(p, C.blood, { w: 16.5, hole: [12, 15], top: 8, peak: 1 })
    // The sign on the brow, drawn in a hurry
    p.path([[32, 20], [28, 27], [36, 27], [32, 20]], '#ff5a3a').glow(32, 24, 8, '#ff4a2a', 0.6)
    // Her own heart's place, marked for whoever needs it
    p.add({ shape: but(ell(CX, 69, 8, 8), ell(CX, 69, 6.4, 6.4)), colors: C.bone, round: 1, light: 0.1 })
    p.path([[26, 64], [38, 74]], '#e6dcc0').path([[38, 64], [26, 74]], '#e6dcc0')
    for (const [x, y] of [[9, 62], [14, 60]]) flame(p, x, y + 4, 0.6)
    p.add({ shape: poly([[8, 66], [15, 66], [15, 92], [8, 92]]), colors: C.bone, round: 2 })
    hand(p, 12, 78, C.pale, 3.4)
    hand(p, 55, 64, C.pale, 3.4)
    gore(p, [[32, 76, 9], [27, 66, 6]])
  }, [30, 60, '#ff5a2a', 0.4]),

  // The whole village drinks from there
  69: () => card('grave', p => {
    longHair(p, C.grass, { w: 13, long: 60 })
    body(p, C.leather, { w: 17 })
    p.add({ shape: blob([[CX, 50], [44, 54], [46, 62], [CX, 66], [18, 62], [20, 54]]), colors: C.grass, round: 4 })
    neck(p, C.corpse, 4)
    face(p, { skin: C.corpse, w: 11, jaw: 7.5, eyes: 'glow', color: '#9aff4a', brows: 'evil', brow: C.black, mouth: null, nose: 0.9, ears: false, scar: false })
    hood(p, C.moss, { w: 16, hole: [12, 15], top: 10 })
    p.add({ shape: poly([[21, 39], [43, 39], [41, 50], [32, 54], [23, 50]]), colors: C.black, round: 3, light: 0.04, relief: (x, y) => Math.sin(y * 1.3) * 0.6 })
    // The bucket, and what she tips into it
    p.add({ shape: poly([[30, 72], [54, 72], [51, 94], [33, 94]]), colors: C.leather, round: 4, light: 0.08, relief: (x) => (Math.floor(x) % 5 === 0 ? -1.6 : 0), drop: [1, 4] })
    for (const y of [76, 88]) p.add({ shape: poly([[30.6, y], [53.4, y], [53, y + 2.4], [31, y + 2.4]]), colors: C.iron, round: 1, light: 0.1 })
    p.add({ shape: ell(42, 72, 12, 3), colors: C.leather, round: 1.6, light: 0.16 }).paint(ell(42, 72, 9.6, 2), '#7ad83a').glow(42, 71, 15, '#8aff4a', 0.6)
    p.add({ shape: blob([[50, 47], [56, 50], [60, 57], [55, 62], [49, 58], [47, 52]]), colors: C.goblin, round: 3, light: 0.2 }).add({ shape: stroke([[49, 50, 1.6], [45, 53, 1.3]]), colors: C.ice, round: 1.4, light: 0.2 })
    p.path([[44, 54], [42, 60], [42, 71]], '#b8ff6a').glow(42, 62, 7, '#8aff4a', 0.6)
    hand(p, 56, 57, C.corpse, 3.4)
    for (const [x, y] of [[36, 64], [47, 66], [33, 60]]) p.paint(but(ell(x, y, 2, 2), ell(x, y, 1, 1)), '#b8ff6a')
    for (const [x, y] of [[9, 80], [17, 87]]) p.add({ shape: any(ell(x, y, 3.4, 2), poly([[x + 2, y], [x + 7, y - 2], [x + 7, y + 2]])), colors: C.corpse, round: 1.4, light: 0.06 }).dot(x - 1.6, y - 0.4, INK)
  }, [42, 66, '#8aff4a', 0.4]),

  // The leeches are fasting since Sunday
  71: () => card('lair', p => {
    body(p, C.white, { w: 19 })
    p.stain(any(ell(25, 70, 4, 6), ell(40, 64, 3, 4), ell(36, 82, 6, 3)), C.crimson, -0.1)
    neck(p, C.pale, 4)
    face(p, { skin: C.pale, w: 11.5, jaw: 8, eyes: 'round', color: '#8a2a3a', brows: 'one', brow: C.red, mouth: 'smirk', nose: 1.3, wrinkles: 0.4, scar: false })
    hair(p, C.red, [[18, 36], [16, 24], [22, 14], [27, 6], [37, 6], [42, 14], [48, 24], [46, 36], [42, 25], [32, 21], [22, 25]])
    p.add({ shape: ell(CX, 8, 7, 5), colors: C.red, round: 4, relief: strands(1.4, 2, 3, 6), light: 0.1 })
    // A monocle of her trade
    p.paint(but(ell(CX + 5.4, 33, 5, 4.8), ell(CX + 5.4, 33, 3.9, 3.7)), '#d9b04a').path([[42, 35], [45, 44], [43, 54]], '#a8842c')
    // The jar
    p.add({ shape: blob([[36, 62], [56, 62], [58, 70], [57, 92], [35, 92], [34, 70]]), colors: C.ice, round: 5, light: 0.1, drop: [1, 4] })
    p.add({ shape: poly([[35, 58], [57, 58], [57, 63], [35, 63]]), colors: C.leather, round: 2, light: 0.1 })
    p.paint(blob([[37, 72], [55, 71], [55.5, 90], [36.500, 90]]), '#7a2029')
    for (const pts of [[[39, 84], [42, 78], [46, 80], [48, 75]], [[45, 88], [50, 85], [52, 80]], [[38, 76], [40, 74], [43, 75]]]) p.add({ shape: stroke(pts.map(([x, y], i) => [x, y, i === 1 ? 1.9 : 1.1])), colors: C.soot, round: 1.4, light: 0.2, shadow: 0 })
    p.hair([[37, 66], [37.6, 88]], '#f0ffff')
    // One of them has already been served
    hand(p, 15, 66, C.pale, 4)
    p.add({ shape: stroke([[14, 91, 4.6], [17, 78, 4], [15, 68, 3.4]]), colors: C.pale, round: 4, light: 0.02 })
    for (const pts of [[[12, 82], [16, 79], [20, 81]], [[13, 73], [17, 72], [20, 69]]]) p.add({ shape: stroke(pts.map(([x, y], i) => [x, y, i === 1 ? 2.2 : 1.2])), colors: C.soot, round: 1.6, light: 0.16 })
    gore(p, [[20, 82, 7], [19, 70, 6]])
    hand(p, 35, 80, C.pale, 3.6)
  }, [46, 72, '#ff6a6a', 0.3]),

  // Whoever hugs him does not do it twice
  72: () => card('wall', p => {
    for (const s of [-1, 1]) for (const [x, y, dx, dy] of [[12, 54, 10, -12], [19, 54, 14, -7], [25, 60, 9, -2], [25, 68, 8, 3]]) p.add({ shape: poly([[CX + s * (x - 2.6), y + 2], [CX + s * (x + 2.6), y - 1], [CX + s * (x + dx), y + dy]]), colors: C.steel, round: 2, light: 0.12 })
    body(p, C.soot, { w: 27 })
    plate(p, C.iron, C.crimson, { w: 22, size: 12 })
    for (const s of [-1, 1]) for (const [x, y] of [[16, 55], [22, 52], [28, 57]]) p.add({ shape: poly([[CX + s * x - 2.4, y + 3], [CX + s * x + 2.4, y + 3], [CX + s * (x + 2), y - 10]]), colors: C.steel, round: 1.8, light: 0.16 })
    for (const [x, y] of [[24, 66], [32, 62], [40, 66], [27, 76], [37, 76], [32, 86]]) p.add({ shape: poly([[x - 2.4, y + 2], [x + 2.4, y + 2], [x, y - 6]]), colors: C.steel, round: 1.8, light: 0.2, drop: [1, 3] })
    neck(p, C.iron, 7)
    // The executioner's mask, with what is behind it
    p.add({ shape: blob([[CX, 9], [44, 14], [48, 30], [45, 48], [CX, 56], [19, 48], [16, 30], [20, 14]]), colors: C.black, round: 8, light: 0.08, relief: (x, y) => Math.sin(y * 0.8 + Math.abs(x - 32) * 0.3) * 0.9, drop: [1, 4] })
    for (const s of [-1, 1]) p.paint(ell(CX + s * 6, 32, 4, 2.6), INK).paint(ell(CX + s * 6, 32.3, 2, 1.5), '#e0452a').glow(CX + s * 6, 32, 7, '#ff3a1a', 0.7)
    p.path([[32, 12], [32, 27]], '#4a4a5a').path([[26, 44], [32, 42], [38, 44]], '#3a3a48')
    for (const x of [27, 30, 33, 36]) p.hair([[x, 42], [x, 46]], '#4a4a5a')
    p.add({ shape: poly([[17, 20], [47, 20], [47, 24], [17, 24]]), colors: C.iron, round: 1.6, light: 0.1 })
    for (const x of [20, 28, 36, 44]) p.add({ shape: poly([[x - 1.6, 21], [x + 1.6, 21], [x, 13]]), colors: C.steel, round: 1.4, light: 0.2 })
    gore(p, [[24, 62, 9], [8, 46, 8], [38, 72, 8], [56, 50, 9]])
  }, [32, 32, '#ff5a3a', 0.3]),

  // They do not follow the music. They follow orders
  74: () => card('night', p => {
    body(p, C.plum, { w: 18 })
    p.add({ shape: poly([[CX, 52], [47, 54], [51, 95], [CX, 95]]), colors: C.brass, round: 6, light: -0.06 })
    neck(p, C.ash, 4)
    face(p, { skin: C.ash, w: 10.5, jaw: 6.5, eyes: 'sleepy', color: '#c8a020', brows: 'evil', brow: C.black, mouth: 'flat', nose: 1.6, scar: false })
    for (const s of [-1, 1]) hair(p, C.black, [[CX + s * 9, 24], [CX + s * 15, 30], [CX + s * 16, 46], [CX + s * 11, 50], [CX + s * 10, 36]])
    p.add({ shape: blob([[14, 24], [22, 14], [34, 11], [48, 12], [62, 20], [48, 21], [32, 24]]), colors: C.plum, round: 4, light: 0.08, drop: [1, 4] })
    p.add({ shape: stroke([[24, 16, 1.8], [12, 6, 2.6], [4, 10, 0.5]]), colors: C.crimson, round: 1.6, light: 0.12 })
    // The flute, side on
    p.add({ shape: stroke([[22, 45.500, 1.7], [60, 50, 2]]), colors: C.bone, round: 1.8, light: 0.2, drop: [1, 3] })
    for (const x of [38, 43, 48, 53]) p.dot(x, 47.8 + (x - 38) * 0.11, INK)
    hand(p, 41, 51, C.ash, 3.2)
    hand(p, 52, 52, C.ash, 3.2)
    note(p, 57, 38, '#c8ff6a')
    note(p, 47, 36, '#9ad84a')
    // The audience
    const rat = (x, y, s, eye) => {
      p.add({ shape: stroke([[x - s * 7, y + 5, 1.2], [x - s * 13, y + 2, 0.9], [x - s * 15, y - 4, 0.4]]), colors: C.pink, round: 1, light: 0.04 })
      p.add({ shape: blob([[x - s * 8, y + 4], [x - s * 4, y - 3], [x + s * 3, y - 4], [x + s * 11, y + 2], [x + s * 5, y + 7], [x - s * 6, y + 8]]), colors: C.soot, round: 4, light: 0.16, relief: strands(1.2, 1.6, 3, 4), drop: [1, 3] })
      p.add({ shape: ell(x + s * 2, y - 4, 2.4, 2.4), colors: C.pink, round: 1.6, light: 0.06 })
      p.paint(ell(x + s * 5.6, y, 1.1, 1), eye).glow(x + s * 5.6, y, 4, eye, 0.7).dot(x + s * 11, y + 2, '#d5747c')
    }
    rat(12, 66, 1, '#ff5a3a')
    rat(50, 72, -1, '#ff5a3a')
    rat(20, 82, 1, '#ffb03a')
    rat(44, 86, -1, '#ffb03a')
  }, [44, 42, '#b8e05a', 0.35]),

  // Ate the prisoner, the chain and the cell
  75: () => card('lair', p => {
    body(p, C.goblin, { w: 28, top: 46 })
    // All belly
    p.add({ shape: ell(CX, 80, 27, 24), colors: C.goblin, round: 16, light: 0.06, bumps: [[CX, 84, 2, 2, -4]], drop: [1, 4] })
    for (const s of [-1, 1]) p.add({ shape: ell(CX + s * 24, 60, 10, 10), colors: C.goblin, round: 7 })
    face(p, { skin: C.goblin, w: 15.5, top: 13, jaw: 15, chin: 54, cy: 29, gap: 6.4, eyes: 'sleepy', color: '#c8a020', brows: 'angry', brow: C.black, mouth: null, nose: 1.7, warts: 4, ears: false, scar: false })
    for (const s of [-1, 1]) p.add({ shape: poly([[CX + s * 14, 26], [CX + s * 25, 18], [CX + s * 16, 36]]), colors: C.goblin, round: 2 })
    p.paint(blob([[18, 40], [32, 38.5], [46, 40], [43, 51], [32, 54], [21, 51]]), '#1c060c')
    for (let i = 0; i < 6; i++) p.add({ shape: poly([[19.5 + i * 4.6, 40], [23.5 + i * 4.6, 40], [21.5 + i * 4.6, 45]]), colors: C.bone, round: 1, light: 0.1, shadow: 0 })
    // A leg that is not his, on its way in
    p.add({ shape: stroke([[36, 48, 2.2], [44, 54, 1.9], [50, 48, 1.9], [54, 50, 1.6]]), colors: C.bone, round: 2, light: 0.1, drop: [1, 3] })
    for (let i = 0; i < 4; i++) p.add({ shape: but(ell(27 - i * 1.4, 54 + i * 4, 2, 2.6), ell(27 - i * 1.4, 54 + i * 4, 0.8, 1.4)), colors: C.iron, round: 1, light: 0.14 })
    p.add({ shape: poly([[6, 86], [58, 86], [58, 95], [6, 95]]), colors: C.leather, round: 2, light: 0.04 })
    p.add({ shape: poly([[27, 84], [37, 84], [37, 95], [27, 95]]), colors: C.iron, round: 2, light: 0.14 })
    hand(p, 8, 76, C.goblin, 5)
    hand(p, 55, 74, C.goblin, 5)
    gore(p, [[24, 50, 12], [40, 50, 10], [32, 66, 9]])
  }, [32, 46, '#ffb05a', 0.3]),

  // He reads the sky with his fingers
  76: () => card('arcane', p => {
    // The spheres he keeps in the air
    for (const [rx, ry, t] of [[30, 11, 0], [25, 20, 0]]) p.paint(but(ell(CX, 30, rx, ry), ell(CX, 30, rx - 1, ry - 0.8)), '#8a6a2c')
    body(p, C.night, { w: 20 })
    for (const [x, y] of [[20, 66], [26, 78], [44, 70], [38, 84], [16, 82], [49, 84]]) p.paint(star(x, y, 1.9), '#c9b8ff')
    for (const pts of [[[20, 66], [26, 78], [16, 82]], [[44, 70], [38, 84], [49, 84]]]) p.hair(pts, '#6a58a8')
    neck(p, C.pale, 4)
    face(p, { skin: C.pale, w: 11, jaw: 7.5, eyes: null, brows: 'flat', brow: C.white, mouth: 'flat', nose: 1.3, wrinkles: 1, scar: false })
    beard(p, C.white, { top: 40, long: 66, w: 9 })
    // The blindfold, with an eye somebody else drew
    p.add({ shape: poly([[19, 29], [45, 29], [45.5, 36.5], [18.5, 36.5]]), colors: C.plum, round: 2, light: 0.06, drop: [0, 3] })
    p.paint(but(ell(CX, 32.700, 5, 2.8), ell(CX, 32.700, 4, 1.9)), '#e8d08a').paint(ell(CX, 32.7, 1.4, 1.7), '#ffe8a0').glow(CX, 33, 10, '#ffd45a', 0.6)
    p.add({ shape: blob([[19, 24], [22, 12], [32, 8], [42, 12], [45, 24], [32, 20]]), colors: C.night, round: 4, light: 0.08, drop: [1, 3] })
    for (const [x, y, r, c, g] of [[5, 26, 4.4, C.fire, '#ff8a2a'], [58, 36, 3.6, C.ice, '#7ad8ff'], [50, 13, 2.8, C.goblin, '#b8ff6a']]) orb(p, x, y, r, c, g)
    hand(p, 12, 62, C.pale, 3.8)
    hand(p, 52, 60, C.pale, 3.8)
    for (const [x, y] of [[12, 52], [52, 50], [32, 72]]) p.paint(star(x, y, 2.8), '#fff3c0').glow(x, y, 8, '#ffe08a', 0.7)
  }, [32, 32, '#a88aff', 0.45]),

  // Every one of them had a name. It answers to all of them
  78: () => card('grave', p => {
    p.add({ shape: blob([[CX, 6], [46, 10], [60, 34], [64, 62], [60, 99], [4, 99], [0, 62], [4, 34], [18, 10]]), colors: C.rot, round: 14, relief: (x, y) => noise(x / 4, y / 4, 7) * 4 })
    // Limbs that were put wherever there was room
    for (const pts of [[[8, 40, 4], [3, 54, 3.4], [10, 66, 3]], [[56, 44, 4], [62, 58, 3.4], [54, 70, 3]], [[20, 66, 3.6], [30, 74, 3], [26, 86, 2.6]], [[46, 64, 3.4], [38, 76, 3], [44, 88, 2.4]]]) p.add({ shape: stroke(pts), colors: C.corpse, round: 3, light: 0.06, drop: [1, 3] })
    for (const [x, y] of [[10, 68], [54, 72], [26, 88], [44, 90]]) for (const k of [-1, 0, 1]) p.add({ shape: stroke([[x, y, 1.3], [x + k * 2.6, y + 4, 0.8]]), colors: C.corpse, round: 1, light: 0.1 })
    const headOf = (x, y, s, colors, eyeColor, open) => {
      p.add({ shape: blob([[x, y - 9 * s], [x + 7 * s, y - 5 * s], [x + 7 * s, y + 3 * s], [x + 4 * s, y + 9 * s], [x - 4 * s, y + 9 * s], [x - 7 * s, y + 3 * s], [x - 7 * s, y - 5 * s]]), colors, round: 5 * s, light: 0.06, drop: [1, 4] })
      for (const k of [-1, 1]) p.paint(ell(x + k * 3 * s, y - 0.6 * s, 2.1 * s, 1.8 * s), INK).paint(ell(x + k * 3 * s, y - 0.4 * s, 1 * s, 0.9 * s), eyeColor).glow(x + k * 3 * s, y, 5 * s, eyeColor, 0.6)
      if (open) p.paint(ell(x, y + 5.4 * s, 2.6 * s, 2.4 * s), INK)
      else p.hair([[x - 2.6 * s, y + 5 * s], [x + 2.6 * s, y + 5 * s]], INK)
    }
    headOf(14, 30, 0.8, C.ash, '#8aff6a', true)
    headOf(50, 32, 0.85, C.corpse, '#8aff6a', false)
    headOf(33, 52, 0.7, C.bone, '#ffb04a', true)
    headOf(CX, 24, 1.5, C.rot, '#b8ff4a', true)
    for (const pts of [[[22, 40], [28, 42], [34, 40], [42, 43]], [[12, 78], [18, 74], [24, 78]]]) { p.path(pts, INK); for (const [x, y] of pts) p.line(x, y - 1.6, x, y + 1.6, INK) }
    gore(p, [[24, 36, 10], [44, 42, 12], [33, 60, 9], [12, 50, 8]])
  }, [32, 30, '#a0e04a', 0.3]),

  // She sings very well. Ask anybody who is down there
  79: () => card('night', p => {
    longHair(p, C.teal, { w: 16, long: 70 })
    body(p, C.teal, { w: 17 })
    // Scales up to the collarbone
    p.add({ shape: blob([[CX, 54], [46, 56], [50, 74], [48, 95], [16, 95], [14, 74], [18, 56]]), colors: C.teal, round: 7, light: 0.06, relief: (x, y) => Math.abs(Math.sin((x + (Math.floor(y / 4) % 2) * 2) * 0.78)) * 1.8 - (y % 4) * 0.3 })
    p.add({ shape: blob([[CX, 46], [42, 50], [44, 56], [CX, 60], [20, 56], [22, 50]]), colors: C.pale, round: 4, light: -0.06 })
    neck(p, C.pale, 4)
    face(p, { skin: C.pale, w: 11, jaw: 7, eyes: 'glow', color: '#6affd8', brows: 'sad', brow: C.teal, mouth: null, nose: 0.8, ears: false, scar: false })
    p.paint(ell(CX, 44, 2.4, 2.8), '#2a0a14').paint(ell(CX, 45.4, 1.5, 1), '#a8465b')
    for (const s of [-1, 1]) { // fins where ears would be
      p.add({ shape: poly([[CX + s * 11, 29], [CX + s * 23, 20], [CX + s * 20, 29], [CX + s * 24, 34], [CX + s * 18, 37], [CX + s * 11, 39]]), colors: C.ice, round: 2, light: 0.1 })
      for (const [x, y] of [[21, 22], [22, 33]]) p.hair([[CX + s * 11, 33], [CX + s * x, y]], '#235654')
    }
    hair(p, C.teal, [[19, 40], [16, 24], [24, 13], [40, 13], [48, 24], [45, 40], [43, 27], [34, 20], [22, 27]], { light: 0.08 })
    // A crown of coral
    for (const [x, h, d] of [[22, 9, -3], [28, 12, -1], [35, 13, 1], [42, 9, 4]]) p.add({ shape: any(stroke([[x, 17, 1.8], [x + d, 17 - h, 0.8]]), stroke([[x + d * 0.5, 12, 1.2], [x + d * 0.5 + 3, 8, 0.6]])), colors: C.crimson, round: 1.6, light: 0.14 })
    for (const s of [-1, 1]) waves(p, CX + s * 5, 44, s, '#7affe0', [13, 18, 23])
    hand(p, 12, 76, C.pale, 3.6)
    hand(p, 52, 78, C.pale, 3.6)
    // The moat
    if (!forHologram.on) p.add({ shape: (x, y) => y > 82 - Math.sin(x / 4) * 1.4, colors: C.teal, flat: 0.3, shadow: 0 })
    for (const [x, y, r] of [[8, 60, 2], [56, 56, 1.6], [10, 48, 1.2]]) p.paint(but(ell(x, y, r, r), ell(x, y, r - 0.8, r - 0.8)), '#a8f0e0')
  }, [32, 42, '#5affd0', 0.4]),

  // Look at the watch. Now look at nothing
  80: () => card('arcane', p => {
    p.add({ shape: any(...[0, 1, 2].map(i => but(ell(CX, 32, 30 - i * 7, 30 - i * 7), ell(CX, 32, 28.6 - i * 7, 28.6 - i * 7)))), colors: C.plum, round: 1, light: 0.1, shadow: 0 })
    body(p, C.violet, { w: 21 })
    for (const s of [-1, 1]) p.add({ shape: blob([[CX + s * 8, 56], [CX + s * 13, 40], [CX + s * 23, 32], [CX + s * 20, 50], [CX + s * 14, 62]]), colors: C.night, round: 4, light: 0.08, drop: [1, 3] })
    neck(p, C.ash, 4)
    face(p, { skin: C.ash, w: 11, jaw: 7.5, eyes: null, brows: 'evil', brow: C.black, mouth: 'smirk', nose: 1.2, scar: false })
    // Eyes that go round
    for (const s of [-1, 1]) {
      const x = CX + s * 5.4
      p.paint(ell(x, 33, 4.2, 3.6), INK)
      for (const [r, c] of [[3.6, '#e0b0ff'], [2.6, '#5a1a8a'], [1.7, '#f4e0ff'], [0.8, '#2a0a44']]) p.paint(ell(x, 33, r, r * 0.86), c)
      p.glow(x, 33, 9, '#c070ff', 0.8)
    }
    hair(p, C.black, [[20, 32], [18, 20], [25, 12], [32, 17], [39, 12], [46, 20], [44, 32], [40, 23], [32, 26], [24, 23]])
    p.add({ shape: poly([[CX - 6, 22], [CX + 6, 22], [CX, 15]]), colors: C.gold, round: 1.6, light: 0.1 }).paint(ell(CX, 20, 1.4, 1.4), '#c070ff')
    // The watch, and where it has just been
    for (const [x, y, k] of [[14, 76, '#4a3070'], [22, 82, '#6a4a98']]) p.paint(but(ell(x, y, 6, 6), ell(x, y, 5, 5)), k)
    p.path([[46, 62], [40, 70], [33, 76]], '#f0cb66')
    p.add({ shape: ell(CX, 82, 8, 8), colors: C.brass, round: 4, light: 0.14, drop: [1, 4] }).paint(ell(CX, 82, 5.8, 5.8), '#f2e8c8')
    for (const r of [4.6, 2.6]) p.paint(but(ell(CX, 82, r, r), ell(CX, 82, r - 0.9, r - 0.9)), '#6a2a9a')
    p.glow(CX, 82, 14, '#c070ff', 0.6)
    hand(p, 47, 60, C.ash, 3.8)
  }, [32, 34, '#b070ff', 0.5]),

  // There was a bottom to the abyss. He was sitting on it
  81: () => card('hell', p => {
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) p.add({ shape: stroke([[CX + s * 20, 64 + i * 6, 3.4], [CX + s * (28 + i), 46 + i * 9, 2.6], [CX + s * (31 - i * 2), 30 + i * 13, 0.7]]), colors: C.plum, round: 2.6, light: 0.02 })
    body(p, C.night, { w: 28 })
    plate(p, C.soot, C.crimson, { w: 23, size: 14 })
    for (const s of [-1, 1]) for (const [x, y, h] of [[15, 54, 12], [23, 50, 16], [30, 56, 12]]) p.add({ shape: poly([[CX + s * x - 3, y + 3], [CX + s * x + 3, y + 3], [CX + s * (x + 4), y - h]]), colors: C.soot, round: 2, light: 0.14 })
    face(p, { skin: C.plum, w: 13, top: 14, jaw: 11, chin: 52, eyes: 'glow', color: '#ff5a2a', brows: 'evil', brow: C.black, mouth: 'teeth', nose: 1, ears: false, scar: false })
    // A beard of tentacles
    for (const [x, d, l] of [[22, -4, 64], [27, -2, 70], [32, 1, 73], [37, 3, 70], [42, 5, 64]]) p.add({ shape: stroke([[x, 45, 2.8], [x + d, 55, 2.3], [x - d * 0.4, l, 0.6]]), colors: C.plum, round: 2.4, light: 0.08, relief: (a, y) => (Math.floor(y) % 3 === 0 ? -1 : 0), drop: [1, 2] })
    crown(p, C.soot, { y: 18, w: 13, h: 13, gems: '#ff5a2a' })
    for (const k of [-0.6, 0, 0.6]) p.glow(CX + k * 13, 19, 6, '#ff5a2a', 0.8)
    // The heart of the abyss, where his was
    p.paint(ell(CX, 80, 6, 6), INK).paint(but(ell(CX, 80, 5.6, 5.6), ell(CX, 80, 3.6, 3.6)), '#c8401a').paint(ell(CX, 80, 1.6, 1.6), '#ffd45a').glow(CX, 80, 18, '#ff5a1a', 0.9)
    sword(p, 9, 86, 9, 34, { colors: C.soot, hilt: C.crimson, w: 3.6 })
    for (const y of [42, 52, 62]) p.dot(9, y, '#ff7a3a').glow(9, y, 5, '#ff5a1a', 0.7)
    hand(p, 9, 88, C.soot, 5)
  }, [32, 36, '#ff5a1a', 0.5]),
}
