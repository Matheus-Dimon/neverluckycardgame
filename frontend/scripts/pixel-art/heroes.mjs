import { Picture, ramp } from './engine.mjs'
import { C, any, blob, both, but, ears, ell, face, hood, mirror, neck, noise, poly, shade, shoulders, skull, strands, stroke } from './faces.mjs'

/*
 * The heroes the player can be. Same light and same colours as the characters of the Story.
 * Each one takes a kit: the colours of what it wears. The base kit draws the hero everybody has;
 * the others are the shop's legendary skins (CosmeticCatalog), brighter armour and a glow of their own.
 */

// Brighter metals and cloths, only for the skins
const SUN = ramp('#1a0e06', '#4a2a0c', '#8a5414', '#c88a22', '#f0bc3a', '#ffe27a', '#fffbe0')
const SILVER = ramp('#0a0c14', '#232a3a', '#465166', '#76849a', '#a9b8c8', '#d8e4ee', '#ffffff')
const SAPPHIRE = ramp('#04060f', '#0a1430', '#142a5c', '#1f4590', '#3a6cc4', '#6aa2ea', '#b8dcff')
const FROST = ramp('#06101a', '#103048', '#1c5a7c', '#3292b4', '#62c6e0', '#a8ecf4', '#f0ffff')
const EMERALD = ramp('#030a06', '#0a2414', '#124a26', '#1c7a3a', '#2fae55', '#6ade86', '#c4ffd2')
const sparkle = (p, x, y, r, color) => p.paint(any(poly([[x, y - r], [x + r * 0.3, y], [x, y + r], [x - r * 0.3, y]]), poly([[x - r, y], [x, y - r * 0.3], [x + r, y], [x, y + r * 0.3]])), color).glow(x, y, r * 3, color, 0.6)

const CX = 48
const picture = () => new Picture(96, 112)
const DARK_MOUTH = '#12070b'
/** Splashes of blood that ran down. points: [x, y, how far]. */
const gore = (p, points) => {
  for (const [x, y, run] of points) p.stain(any(ell(x, y, 2.2, 1.7), stroke([[x, y, 1], [x + 0.5, y + run, 0.4]]), ell(x + 3.4, y - 1.4, 0.9, 0.8), ell(x - 3, y + 2, 0.8, 0.7)), C.blood, 0.04)
}

// He has never knocked on a door. The horns are from the last thing that stood behind one
const WARRIOR = { sword: C.steel, hilt: C.gold, shirt: C.blood, spikes: C.iron, plate: C.steel, trim: C.gold, beard: C.red, helm: C.steel, horns: C.bone, blood: true, rim: '#7f97a8' }
// Skin "Paladino Solar": gilded plate, a white surcoat, the sun on the helm and a sword that shines
const WARRIOR_SOLAR = {
  ...WARRIOR, sword: SUN, hilt: SILVER, shirt: C.white, spikes: SUN, plate: SUN, trim: SILVER, helm: SUN, horns: SILVER, blood: false, rim: '#ffd27a',
  extra: (p) => {
    p.glow(85, 30, 26, '#ffd25a', 0.9)
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6, far = i % 2 ? 7.5 : 10.5
      p.paint(poly([[48 + Math.cos(a) * far, 20 + Math.sin(a) * far], [48 + Math.cos(a + 0.24) * 4, 20 + Math.sin(a + 0.24) * 4], [48 + Math.cos(a - 0.24) * 4, 20 + Math.sin(a - 0.24) * 4]]), '#fff0a0')
    }
    p.paint(ell(48, 20, 4.4, 4.4), '#fff6c8').glow(48, 20, 16, '#ffe27a', 0.9)
    for (const [x, y, r] of [[12, 60, 3], [20, 70, 2], [74, 88, 2.4], [8, 92, 2]]) sparkle(p, x, y, r, '#fff6c8')
  },
}
function guerreiro(mood, k = WARRIOR) {
  const p = picture()
  // The greatsword on his back, notched by everything it went through
  p.add({ shape: but(poly([[79, -4], [91, -4], [82, 74], [74, 72]]), any(ell(91, 22, 2, 1.4), ell(88, 41, 1.6, 1.2), ell(78.5, 12, 1.4, 1.6))), colors: k.sword, round: 4, light: -0.02, bumps: [[83, 34, 1.4, 60, 2]], shadow: 0 })
  p.add({ shape: stroke([[64, 69, 3], [92, 76, 3]]), colors: k.hilt, round: 3, shadow: 0.5 })
  shoulders(p, { colors: k.shirt, top: 82, w: 45, seed: 5 })
  neck(p, { skin: C.tan, w: 13 })
  // Pauldrons of three plates, with spikes
  for (const s of [-1, 1]) {
    for (const [dx, h] of [[24, 15], [34, 20], [43, 13]]) p.add({ shape: poly([[CX + s * (dx - 4), 89], [CX + s * (dx + 4), 90], [CX + s * (dx + 4), 89 - h]]), colors: k.spikes, round: 3, light: 0.05 })
    for (const [y, r] of [[108, 21], [102, 20], [96, 18]]) {
      p.add({ shape: ell(CX + s * 35, y + 3, r, 13), colors: k.plate, round: 8, light: -0.06, drop: [1, 4], shadow: 0.7 })
      p.add({ shape: both(ell(CX + s * 35, y + 3, r, 13), but(() => true, ell(CX + s * 35, y + 4.6, r - 0.6, 12.6))), colors: k.trim, round: 2, shadow: 0 })
    }
    for (const dx of [27, 35, 43]) p.paint(ell(CX + s * dx, 92, 1, 1), '#171a24').speck(CX + s * dx - 0.5, 91.5, '#dde0d6')
  }
  face(p, { mood, skin: C.tan, top: 22, w: 19, jaw: 17, chin: 84, eyes: { color: '#8fc0d8', glow: mood === 'angry' }, brow: '#4a1810', thick: 3, gaunt: 0.5, nose: 1.1, age: 0.5, tired: 0.5 })
  // Scars: one across the eye, the others older
  for (const pts of [[[61, 38], [58, 44], [59, 54], [56, 61]], [[33, 56], [38, 60], [41, 59]], [[36, 62], [39, 64]]]) p.hair(pts, '#2c1410').hair(pts.map(([x, y]) => [x + 0.5, y]), '#c98a6a').hair(pts.map(([x, y]) => [x + 1, y]), '#5a2a20')
  // The beard, in two braids closed by rings
  const beard = blob([[29, 58], [33, 68], [40, 64], [48, 63], [56, 64], [63, 68], [67, 58], [69, 75], [64, 89], [48, 94], [32, 89], [27, 75]])
  p.add({ shape: but(beard, ell(CX, 69, 7, mood === 'happy' || mood === 'surprised' || mood === 'angry' ? 3.4 : 1.6)), colors: k.beard, round: 7, relief: strands(4.8, 1.2, 10, 7), contrast: 1.3, light: -0.06, drop: [1, 3] })
  if (mood === 'surprised' || mood === 'happy' || mood === 'angry') {
    p.paint(ell(CX, 69, 6.4, 3), DARK_MOUTH)
    for (let x = -5; x <= 4; x += 1.6) p.paint(poly([[CX + x, 67], [CX + x + 1.4, 67], [CX + x + 1.2, 69], [CX + x + 0.2, 69]]), '#c9bb98').paint(poly([[CX + x + 0.2, 71], [CX + x + 1.4, 71], [CX + x + 1.4, 69.500], [CX + x + 0.2, 69.5]]), '#8f8268')
  } else p.path([[42, 69], [48, 68.5], [54, mood === 'smug' ? 67 : 69]], DARK_MOUTH)
  for (const s of [-1, 1]) {
    p.add({ shape: stroke([[CX + s * 9, 86, 6], [CX + s * 11, 97, 5], [CX + s * 10, 110, 3]]), colors: k.beard, round: 5, relief: (x, y) => Math.sin(y * 1.1 + x * s * 0.8) * 2.2, contrast: 1.25, light: -0.04 })
    p.add({ shape: ell(CX + s * 10.5, 102, 4.8, 2.4), colors: k.trim, round: 2 })
  }
  p.add({ shape: mirror(blob([[48, 62.5], [40, 62], [32, 66], [24, 66], [28, 73], [38, 70.5], [47, 67]]), CX), colors: k.beard, round: 4, relief: strands(2.8, 4, 1.8, 3), light: 0, contrast: 1.2, drop: [0, 2] })
  // The horns
  for (const s of [-1, 1]) {
    p.add({ shape: stroke([[CX + s * 22, 27, 6], [CX + s * 34, 25, 5.2], [CX + s * 42, 15, 4], [CX + s * 43, 4, 2.2], [CX + s * 40, -4, 0.6]]), colors: k.horns, round: 5, relief: (x, y) => (Math.floor(y * 0.8 + x * s * 0.5) % 4 === 0 ? -1.4 : 0), light: 0, shadow: 0.6 })
    p.add({ shape: ell(CX + s * 23, 27, 4, 7.5), colors: k.trim, round: 3 })
  }
  // The helm: a dome, a crest, a ring over the eyes, the nasal and the two plates of the cheeks
  p.add({ shape: blob([[25, 40], [25, 22], [32, 11], [48, 6], [64, 11], [71, 22], [71, 40], [48, 43]]), colors: k.helm, round: 11, light: -0.08, contrast: 1.2, bumps: [[37, 21, 4, 3, -4], [61, 29, 3, 4, -3]], relief: (x, y) => noise(x / 5, y / 5, 8) * 1.4, drop: [2, 5], shadow: 0.8 })
  p.add({ shape: blob([[48, 2], [51, 10], [51, 36], [45, 36], [45, 10]]), colors: k.trim, round: 3, light: -0.02, drop: [2, 2] })
  for (const s of [-1, 1]) p.add({ shape: blob([[CX + s * 24, 38], [CX + s * 17.5, 42], [CX + s * 17, 54], [CX + s * 13, 65], [CX + s * 18, 72], [CX + s * 24, 62], [CX + s * 25.5, 48]]), colors: k.helm, round: 5, light: -0.08, relief: (x, y) => noise(x / 4, y / 4, 6), drop: [-s, 3], shadow: 0.7 })
  p.add({ shape: any(poly([[23, 34], [73, 34], [72, 41], [57, 41.5], [51, 38], [45, 38], [39, 41.5], [24, 41]]), poly([[45.4, 36], [50.6, 36], [50, 57], [48, 60], [46, 57]])), colors: k.helm, round: 2.6, light: 0.05, drop: [1, 4], shadow: 0.75 })
  p.add({ shape: poly([[23, 33], [73, 33], [73, 35.5], [23, 35.5]]), colors: k.trim, round: 1.5, shadow: 0.3 })
  for (const x of [28, 35, 61, 68]) p.paint(ell(x, 38, 1, 1), '#171a24').speck(x - 0.5, 37.5, '#dde0d6')
  for (const pts of [[[34, 14], [39, 19], [38, 25], [42, 29]], [[60, 13], [63, 19]], [[66, 24], [62, 28], [64, 32]]]) p.hair(pts, '#0d0e14').hair(pts.map(([x, y]) => [x + 0.5, y + 0.5]), '#c8ccc4')
  if (k.blood) gore(p, [[62, 17, 12], [57, 12, 8], [66, 25, 7], [83, 36, 14], [80, 20, 10], [20, 94, 9], [72, 52, 8]])
  k.extra?.(p)
  return p.candle(48, 48, 38).rim(k.rim)
}

// Two hundred years studying fire. The tower is gone and nobody asks about the others who lived in it
const MAGE = { staff: C.leather, orb: C.violet, orbGlow: '#b86bff', robe: C.violet, lining: C.night, band: C.gold, embers: ['#ffb04a', '#e0521f', '#ff6a20'], eye: '#c07aff', burnt: true, rim: '#8a6bc0' }
// Skin "Astral": a robe of night sky stitched with gold, an orb of frost and eyes that never go out
const MAGE_ASTRAL = {
  ...MAGE, staff: SUN, orb: FROST, orbGlow: '#6ae0ff', robe: SAPPHIRE, band: SUN, eye: '#6ae0ff', burnt: false, embers: ['#bff4ff', '#6ac8ff', '#6ae0ff'], rim: '#6ac8ff',
  extra: (p) => {
    for (const [x, y] of [[18, 98], [28, 104], [66, 96], [74, 106], [60, 104], [30, 26], [66, 24], [52, 12], [24, 46], [73, 56]]) p.paint(ell(x, y, 0.8, 0.8), '#fff6c8').glow(x, y, 4, '#bfe8ff', 0.5)
    for (const pts of [[[18, 98], [28, 104], [36, 100]], [[66, 96], [74, 106], [60, 104]], [[24, 46], [30, 26], [52, 12], [66, 24], [73, 56]]]) p.hair(pts, '#5a86c8')
    for (const [x, y, r] of [[10, 14, 3], [94, 58, 2.4], [8, 70, 2]]) sparkle(p, x, y, r, '#cff4ff')
  },
}
function mago(mood, k = MAGE) {
  const p = picture()
  // The staff: roots closed around the stone like a hand
  p.add({ shape: stroke([[86, 40, 2.6], [83, 112, 3.2]]), colors: k.staff, round: 3, relief: strands(1.6, 2, 8, 3), shadow: 0 })
  for (const [x, y] of [[75, 33], [96, 33], [81, 27], [91, 27]]) p.add({ shape: stroke([[86, 45, 2.6], [x, y, 1.8], [x + (86 - x) * 0.3, y - 14, 0.5]]), colors: k.staff, round: 2, shadow: 0 })
  p.add({ shape: ell(86, 31, 6, 6.5), colors: k.orb, round: 5, light: 0.22, shadow: 0 }).hair([[82, 28], [86, 31], [84, 35]], '#fff0ff').hair([[86, 31], [90, 29]], '#fff0ff').glow(86, 31, 21, k.orbGlow, 1)
  hood(p, { colors: k.robe, top: 6, w: 28, back: true })
  shoulders(p, { colors: k.robe, top: 86, w: 41, seed: 12 })
  // White hair that falls out of the hood
  p.add({ shape: blob([[48, 24], [64, 32], [69, 52], [68, 82], [60, 94], [36, 94], [28, 82], [27, 52], [32, 32]]), colors: C.white, round: 7, relief: strands(5.4, 1.4, 12, 5), light: -0.28, contrast: 1.25 })
  face(p, { mood, w: 15.5, jaw: 9.5, chin: 78, skin: C.ash, eyes: { color: k.eye, glow: true }, brow: null, age: 1.3, gaunt: 1.3, nose: 1.4, tired: 1 })
  // What the fire left on that side of the face
  if (k.burnt) p.stain((x, y) => x > 53 + noise(1, y / 3, 3) * 6 && y > 34 && y < 64 && p.rampAt(x, y) === C.ash, C.blood, 0.1)
  // The beard, still burning at the end
  const beard = blob([[31, 59], [36, 68], [48, 65], [60, 68], [65, 59], [67, 78], [62, 98], [52, 115], [44, 115], [34, 98], [29, 78]])
  p.add({ shape: but(beard, ell(CX, 69.5, 5.5, mood === 'surprised' || mood === 'happy' ? 3 : 1.5)), colors: C.white, round: 9, relief: strands(5.6, 1.4, 14, 14), light: -0.1, contrast: 1.2, drop: [1, 2] })
  if (mood === 'surprised' || mood === 'happy') p.paint(ell(CX, 69.8, 4.4, 2.8), DARK_MOUTH).glow(CX, 70, 8, k.eye, 0.5)
  p.add({ shape: mirror(blob([[48, 64], [40, 63], [33, 69], [27, 82], [35, 78], [42, 71], [48, 67.5]]), CX), colors: C.white, round: 4, relief: strands(2.6, 3, 4, 9), light: 0, drop: [1, 3] })
  p.darken(ell(48, 113, 16, 12), 0.35)
  for (const [x, y] of [[40, 104], [45, 109], [52, 103], [56, 109], [47, 99], [50, 94]]) p.paint(ell(x, y, 0.9, 1.1), k.embers[0]).speck(x + 1, y + 0.5, k.embers[1]).glow(x, y, 6, k.embers[2], 0.7)
  for (const s of [-1, 1]) p.add({ shape: stroke([[CX + s * 2.4, mood === 'angry' ? 48 : 46, 1.5], [CX + s * 10, mood === 'angry' ? 43 : 43.5, 2.3], [CX + s * 17, 43, 1], [CX + s * 20, 47, 0.4]]), colors: C.white, round: 2.4, light: 0, relief: strands(1.6, 2, 2, 4), drop: [1, 2] })
  // The hood, deep and pointed, and a circlet with a skull
  hood(p, { colors: k.robe, top: 3, w: 29, opening: [18.5, 25], peak: -2 })
  p.add({ shape: both(but(blob([[48, 22], [68, 36], [69, 52], [64, 80], [32, 80], [27, 52], [28, 36]]), blob([[48, 27], [65, 39], [66, 52], [60, 84], [36, 84], [30, 52], [31, 39]])), (x, y) => y < 78), colors: k.band, round: 2, light: -0.06, shadow: 0.5 })
  skull(p, { cx: 48, cy: 26, scale: 0.36, lights: k.eye, jaw: false, cracks: false, colors: k.burnt ? C.bone : k.band })
  p.darken(both(ell(48, 52, 17.5, 24), (x, y) => y < 47), (x, y) => Math.min(1, 0.44 + (y - 28) * 0.03))
  k.extra?.(p)
  return p.candle(46, 50, 38).rim(k.rim)
}

// Nobody he aimed at has ever described him
const ARCHER = { bow: C.leather, fletch: ['#8f2b29', '#b3a582'], quiver: C.leather, cloth: C.moss, mask: C.night, trim: C.leather, buckle: C.iron, eye: '#b8e05a', rim: '#7c9a72', blood: true }
// Skin "Lorde Esmeralda": a golden bow, emerald silk and silver, and a stone that glows
const ARCHER_EMERALD = {
  ...ARCHER, bow: SUN, fletch: ['#6ade86', '#fff6c8'], quiver: SUN, cloth: EMERALD, mask: SILVER, trim: SUN, buckle: SUN, eye: '#8affb0', rim: '#6ade86', blood: false,
  extra: (p) => {
    p.add({ shape: blob([[48, 13], [52, 20], [48, 28], [44, 20]]), colors: EMERALD, round: 2, light: 0.3 }).glow(48, 20, 14, '#6ade86', 1)
    for (const [x, y, r] of [[22, 6, 2.6], [90, 40, 2.4], [6, 84, 2], [34, 104, 2]]) sparkle(p, x, y, r, '#d8ffe4')
  },
}
function arqueiro(mood, k = ARCHER) {
  const p = picture()
  // A war bow taller than him, and the quiver
  p.add({ shape: stroke([[15, -2, 1], [6, 12, 2.6], [4, 30, 3.2], [10, 50, 3.4], [4, 70, 3.2], [6, 92, 2.6], [15, 110, 1]]), colors: k.bow, round: 3, light: 0.04, shadow: 0, relief: (x, y) => (Math.floor(y) % 9 === 0 ? -1.2 : 0) }).hair([[15, -2], [15, 110]], '#cfc0a0')
  p.add({ shape: poly([[5, 43], [15, 43], [14, 57], [5, 57]]), colors: k.trim, round: 3, relief: (x, y) => Math.sin(y * 2.4) })
  for (const [x, y, c] of [[72, 52, k.fletch[0]], [80, 47, k.fletch[1]], [88, 54, k.fletch[0]]]) {
    p.add({ shape: stroke([[x, y + 4, 1], [x - 3, 94, 1]]), colors: C.leather, round: 1, light: 0.2, shadow: 0 })
    p.paint(poly([[x - 3, y], [x, y - 5], [x + 3, y], [x + 2, y + 13], [x - 2, y + 13]]), c).hair([[x, y - 4], [x - 1, y + 13]], '#2e1f1d')
    for (let i = 0; i < 5; i++) p.hair([[x - 2.6, y + 1 + i * 2.4], [x, y + 3 + i * 2.4], [x + 2.6, y + 1 + i * 2.4]], '#2e1f1d')
  }
  p.add({ shape: poly([[66, 80], [91, 76], [95, 112], [68, 112]]), colors: k.quiver, round: 5, relief: strands(1.4, 3, 9, 2), shadow: 0.4 })
  hood(p, { colors: k.cloth, top: 8, w: 27, back: true })
  shoulders(p, { colors: k.cloth, top: 85, w: 40, seed: 7 })
  neck(p, { skin: C.pale, w: 8 })
  const aiming = mood !== 'surprised'
  face(p, { mood: mood === 'happy' ? 'smug' : mood, w: 15.5, jaw: 10, chin: 80, eyes: { color: k.eye, glow: mood === 'angry' || !k.blood, shut: false }, brow: '#1c120e', thick: 2, gaunt: 1, nose: 1.1, tired: 0.7 })
  // The eye he lost, and what took it
  if (aiming && k.blood) {
    p.add({ shape: ell(CX + 7.5, 50, 4.6, 2.6), colors: C.pale, round: 3, light: -0.2, shadow: 0 }).path([[52, 50.5], [55.5, 51.5], [59.5, 50]], '#1c1114')
    for (const dx of [0, 3]) p.hair([[58 + dx, 40], [55.5 + dx, 47], [56.5 + dx, 54], [54.5 + dx, 60]], '#2a1012').hair([[58.5 + dx, 40], [56 + dx, 47], [57 + dx, 54], [55 + dx, 60]], '#c08a70')
  }
  for (const s of [-1, 1]) p.add({ shape: blob([[CX + s * 13, 30], [CX + s * 18, 42], [CX + s * 16.5, 58], [CX + s * 18, 72], [CX + s * 14, 68], [CX + s * 13, 50], [CX + s * 10, 36]]), colors: C.black, round: 3, relief: strands(3, 1.2, 8, 6, 0.2), contrast: 1.2, drop: [1, 3] })
  // The mask, up to the nose
  p.add({ shape: blob([[30, 56], [40, 59], [48, 56.5], [56, 59], [66, 56], [66, 72], [58, 86], [48, 92], [38, 86], [30, 72]]), colors: k.mask, round: 7, relief: (x, y) => Math.sin(y * 0.9 + Math.abs(x - 48) * 0.35) * 1.1 + noise(x / 2, y / 6, 5), light: -0.04, contrast: 1.15, bumps: [[48, 61, 3, 5, 3]], drop: [0, 3], shadow: 0.7 })
  if (mood === 'angry' || mood === 'surprised') p.darken(ell(48, 73, 6, 3), 0.6)
  // The hood and the clasp
  hood(p, { colors: k.cloth, top: 6, w: 28, opening: [17.5, 25] })
  p.add({ shape: but(blob([[48, 25], [66, 37], [67, 54], [61, 84], [35, 84], [29, 54], [30, 37]]), blob([[48, 28.5], [64, 39], [65, 54], [59, 88], [37, 88], [31, 54], [32, 39]])), colors: k.trim, round: 1.6, light: 0, shadow: 0.5 })
  p.add({ shape: stroke([[20, 92, 2.6], [48, 98, 2.6], [78, 90, 2.6]]), colors: k.trim, round: 2.4, light: 0.04 }).add({ shape: but(ell(48, 97.5, 6, 6), ell(48, 97.5, 3, 3)), colors: k.buckle, round: 2.4, light: 0.1 })
  p.darken(both(ell(48, 53, 16.5, 24), (x, y) => y < 48), (x, y) => Math.min(1, 0.36 + (y - 28) * 0.032))
  if (k.blood) gore(p, [[40, 72, 8], [24, 90, 7], [72, 88, 10]])
  shade(p, 28, 8, 0.1)
  k.extra?.(p)
  return p.candle(46, 50, 38).rim(k.rim)
}

const MOODS = ['calm', 'smug', 'happy', 'angry', 'surprised']
/** The colours of the skins, for the rest of their bodies (lower.mjs). */
export const KITS = { 'guerreiro-solar': WARRIOR_SOLAR, 'mago-astral': MAGE_ASTRAL, 'arqueiro-esmeralda': ARCHER_EMERALD }
export const HEROES = {
  guerreiro: [guerreiro, MOODS], mago: [mago, MOODS], arqueiro: [arqueiro, MOODS],
  // The legendary skins: see SKIN_PORTRAIT in src/utils/cosmetics.js
  'guerreiro-solar': [(mood) => guerreiro(mood, WARRIOR_SOLAR), MOODS],
  'mago-astral': [(mood) => mago(mood, MAGE_ASTRAL), MOODS],
  'arqueiro-esmeralda': [(mood) => arqueiro(mood, ARCHER_EMERALD), MOODS],
}
