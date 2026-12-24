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
const box = (x1, y1, x2, y2) => (x, y) => x >= x1 && x < x2 && y >= y1 && y < y2
/** Splashes of blood that ran down. points: [x, y, how far]. */
const gore = (p, points) => {
  for (const [x, y, run] of points) p.stain(any(ell(x, y, 2.2, 1.7), stroke([[x, y, 1], [x + 0.5, y + run, 0.4]]), ell(x + 3.4, y - 1.4, 0.9, 0.8), ell(x - 3, y + 2, 0.8, 0.7)), C.blood, 0.04)
}

// He has never knocked on a door. His helmet was the kitchen's biggest pot, and the dents are from diplomacy
const WARRIOR = { sword: C.steel, hilt: C.gold, shirt: C.blood, spikes: C.iron, plate: C.steel, trim: C.gold, beard: C.red, helm: C.iron, handle: C.iron, blood: true, rim: '#7f97a8' }
// Skin "Paladino Solar": gilded plate, a white surcoat, a golden pot with a silver handle and a sword that shines
const WARRIOR_SOLAR = {
  ...WARRIOR, sword: SUN, hilt: SILVER, shirt: C.white, spikes: SUN, plate: SUN, trim: SILVER, helm: SUN, handle: SILVER, blood: false, rim: '#ffd27a',
  extra: (p) => {
    p.glow(12, 30, 26, '#ffd25a', 0.9)
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6, far = i % 2 ? 7.5 : 10.5
      p.paint(poly([[48 + Math.cos(a) * far, 23 + Math.sin(a) * far], [48 + Math.cos(a + 0.24) * 4, 23 + Math.sin(a + 0.24) * 4], [48 + Math.cos(a - 0.24) * 4, 23 + Math.sin(a - 0.24) * 4]]), '#fff0a0')
    }
    p.paint(ell(48, 23, 4.4, 4.4), '#fff6c8').paint(ell(48, 23, 2.6, 2.6), '#c88a22').glow(48, 23, 12, '#ffe27a', 0.45)
    for (const [x, y, r] of [[84, 60, 3], [76, 70, 2], [22, 88, 2.4], [88, 92, 2]]) sparkle(p, x, y, r, '#fff6c8')
  },
}
function guerreiro(mood, k = WARRIOR) {
  const p = picture()
  // The greatsword on his back, notched by everything it went through
  p.add({ shape: but(poly([[17, -4], [5, -4], [14, 74], [22, 72]]), any(ell(5, 22, 2, 1.4), ell(8, 41, 1.6, 1.2), ell(17.5, 12, 1.4, 1.6))), colors: k.sword, round: 4, light: -0.02, bumps: [[13, 34, 1.4, 60, 2]], shadow: 0 })
  p.add({ shape: stroke([[32, 69, 3], [4, 76, 3]]), colors: k.hilt, round: 3, shadow: 0.5 })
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
  p.add({ shape: stroke([[18, 88, 3.4], [42, 100, 3.4], [66, 114, 3.4]]), colors: C.leather, round: 3, light: 0.02, drop: [1, 4], shadow: 0.7 })
  for (const [x, y] of [[24, 91], [33, 95.6], [58, 109]]) p.add({ shape: ell(x, y, 1.4, 1.4), colors: k.trim, round: 1.2, light: 0.3, shadow: 0.3 })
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
  // Chin strap, buckled a hole too tight
  for (const s of [-1, 1]) p.add({ shape: stroke([[CX + s * 21, 39, 1.7], [CX + s * 19, 52, 1.4], [CX + s * 16, 63, 1.3], [CX + s * 12, 70, 1.2]]), colors: C.leather, round: 1.6, light: 0.02, drop: [1, 2], shadow: 0.6 })
  p.add({ shape: but(box(CX + 16.6, 51.6, CX + 21.4, 57), box(CX + 18, 53, CX + 20, 55.6)), colors: k.trim, round: 1.6, light: 0.2 })
  // The pot, upside down: what was its bottom is on top
  const pot = blob([[26.5, 38], [26, 23], [28.6, 15], [35, 11.6], [48, 10.4], [61, 11.6], [67.4, 15], [70, 23], [69.5, 38], [48, 41]])
  p.add({ shape: pot, colors: k.helm, round: 13, light: -0.02, contrast: 1.25, bumps: [[37, 24, 5, 4, -6], [60, 30, 4, 4.6, -5], [55, 17, 3, 2, -2]], relief: (x, y) => noise(x / 2.2, y / 2.2, 8) * 0.9 + noise(x / 7, y / 7, 3) * 1.6, drop: [2, 5], shadow: 0.85 })
  p.add({ shape: ell(48, 14.6, 17.4, 3.4), colors: k.helm, round: 3, light: 0.1, shadow: 0.5 })
  p.hair([[34, 14], [42, 12.6], [54, 12.6], [62, 14]], '#c0c4cc').hair([[33, 17], [42, 18.4], [54, 18.4], [63, 17]], '#1a1c22')
  // Two old blows, lit from above
  for (const [x, y] of [[37, 24], [60, 30]]) p.hair([[x - 3.6, y - 1.6], [x - 1, y + 0.6], [x + 2.4, y - 0.4]], '#181a20').hair([[x - 3, y + 1.4], [x - 0.4, y + 3], [x + 2.6, y + 2]], '#aab0bc')
  // Soot of thirty years on the stove, licking up the sides
  p.darken(both(pot, (x, y) => y > 30 - noise(x / 2.6, 2, 5) * 8 && Math.abs(x - 48) > 9 + noise(y / 3, x / 5, 4) * 6), 0.55)
  // The lip of the pot, now a brim over the eyes
  p.add({ shape: stroke([[23.6, 37.4, 2.8], [34, 40, 2.9], [48, 41, 3], [62, 40, 2.9], [72.4, 37.4, 2.8]]), colors: k.helm, round: 3, light: 0.14, drop: [1, 5], shadow: 0.8 })
  p.hair([[24, 36], [34, 38.4], [48, 39.4], [62, 38.4], [72, 36]], '#d8dce4')
  // The handle, out to the side, with the ring that hung it on the kitchen wall
  p.add({ shape: stroke([[68, 27.6, 4], [75, 23.4, 3], [79.4, 22.6, 2.8]]), colors: k.handle, round: 3.4, light: 0.08, drop: [1, 4] })
  p.add({ shape: but(ell(82, 22.2, 4.8, 4.8), ell(82, 22.2, 2, 2)), colors: k.handle, round: 2.4, light: 0.12, drop: [1, 3] })
  p.add({ shape: poly([[64, 23], [72, 24], [72, 33], [64, 33]]), colors: k.handle, round: 2.4, light: 0.02, drop: [1, 2] })
  for (const [x, y] of [[66.4, 25.6], [69.6, 26.2], [66.4, 30.4], [69.6, 30.8]]) p.paint(ell(x, y, 0.9, 0.9), '#14141a').speck(x - 0.5, y - 0.5, '#e8ece4')
  if (k.blood) gore(p, [[57, 19, 14], [52, 15, 8], [64, 30, 6], [13, 36, 14], [16, 20, 10], [20, 94, 9], [72, 52, 8]])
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
  // The beard, still smouldering at the end
  const beard = blob([[31, 59], [36, 68], [48, 65], [60, 68], [65, 59], [67, 76], [63, 89], [57, 99], [52, 104], [44, 100], [35, 92], [29, 77]])
  p.add({ shape: but(beard, ell(CX, 69.5, 5.5, mood === 'surprised' || mood === 'happy' ? 3 : 1.5)), colors: C.white, round: 9, relief: strands(5.6, 1.4, 14, 14), light: -0.1, contrast: 1.2, drop: [1, 2] })
  if (mood === 'surprised' || mood === 'happy') p.paint(ell(CX, 69.8, 4.4, 2.8), DARK_MOUTH).glow(CX, 70, 8, k.eye, 0.5)
  p.add({ shape: mirror(blob([[48, 64], [40, 63], [33, 69], [27, 82], [35, 78], [42, 71], [48, 67.5]]), CX), colors: C.white, round: 4, relief: strands(2.6, 3, 4, 9), light: 0, drop: [1, 3] })
  if (k.burnt) {
    p.darken(ell(49.6, 56.6, 3.4, 2.4), 0.55)
    for (const [x, y] of [[47.6, 56], [51, 57.6], [50, 54.6], [53, 56], [48.6, 58.6]]) p.speck(x, y, '#1c1210')
  }
  // The stole and its clasp
  for (const s of [-1, 1]) {
    p.add({ shape: poly([[CX + s * 19, 86], [CX + s * 27, 88], [CX + s * 22, 114], [CX + s * 13, 114]]), colors: k.band, round: 4, light: -0.1, drop: [1, 3] })
    for (const [x, y] of [[20.6, 94], [18.6, 103]]) p.paint(poly([[CX + s * x, y - 2.4], [CX + s * (x + 2), y], [CX + s * x, y + 2.4], [CX + s * (x - 2), y]]), k.burnt ? '#5a1c10' : '#1a3a6a')
  }
  for (const s of [-1, 1]) p.add({ shape: stroke([[CX + s * 2.4, mood === 'angry' ? 48 : 46, 1.5], [CX + s * 10, mood === 'angry' ? 43 : 43.5, 2.3], [CX + s * 17, 43, 1], [CX + s * 20, 47, 0.4]]), colors: C.white, round: 2.4, light: 0, relief: strands(1.6, 2, 2, 4), drop: [1, 2] })
  // The hood, deep and pointed, and a circlet with a skull
  hood(p, { colors: k.robe, top: 3, w: 29, opening: [18.5, 25], peak: -2 })
  p.add({ shape: both(but(blob([[48, 22], [68, 36], [69, 52], [64, 80], [32, 80], [27, 52], [28, 36]]), blob([[48, 27], [65, 39], [66, 52], [60, 84], [36, 84], [30, 52], [31, 39]])), (x, y) => y < 78), colors: k.band, round: 2, light: -0.06, shadow: 0.5 })
  skull(p, { cx: 48, cy: 26, scale: 0.36, lights: k.eye, jaw: false, cracks: false, colors: k.burnt ? C.bone : k.band })
  p.darken(both(ell(48, 52, 17.5, 24), (x, y) => y < 47), (x, y) => Math.min(1, 0.44 + (y - 28) * 0.03))
  // The beard is too long for any hood
  p.add({ shape: both(beard, (x, y) => y > 70 + Math.abs(x - 48) * 0.35), colors: C.white, round: 7, relief: strands(5.6, 1.4, 14, 14), light: -0.08, contrast: 1.2, drop: [1, 4], shadow: 0.7 })
  // Charred where it burnt, glowing where it still burns
  const burn = (x) => 89.5 + noise(x / 2.4, 3, 7) * 6
  p.stain(both(beard, (x, y) => y > burn(x)), k.burnt ? C.brown : C.blue, k.burnt ? -0.36 : -0.02)
  if (k.burnt) p.stain(both(beard, (x, y) => y > burn(x) + 6), C.iron, -0.08)
  // the edge of the burn is still alight
  p.paint(both(beard, (x, y) => Math.abs(y - burn(x)) < 0.8), k.embers[1])
  for (let x = 37; x <= 63; x += 2.4) {
    const y = burn(x)
    if (noise(x * 1.7, 2, 5) > 0.3) p.speck(x, y - 0.3, k.embers[0]).speck(x + 0.5, y - 0.3, '#fff6d0').glow(x, y, 3.6, k.embers[2], 0.7)
  }
  for (const [x, y] of [[43, 97], [50, 100], [56, 96]]) p.hair([[x, y], [x + 0.8, y + 2.6], [x - 0.2, y + 5]], k.embers[1]).speck(x + 0.6, y + 2.6, k.embers[0]).glow(x, y + 3, 5, k.embers[2], 0.75)
  for (const [x, y, r] of [[58, 107, 0.9], [45, 108, 0.8], [39, 91, 0.6], [61, 90, 0.7], [36, 84, 0.5], [64, 80, 0.6]]) p.paint(ell(x, y, r, r * 1.2), k.embers[0]).speck(x + 0.4, y - 0.8, '#fff6d0').glow(x, y, 3.6, k.embers[2], 0.6)
  // The thread of smoke nobody mentions any more: one curl, up past the ear
  const wisp = [[57, 94], [62.5, 89.5], [66.5, 83], [63.5, 76], [65.5, 69.5], [69.5, 65], [68.5, 59.5], [65.5, 57.5]]
  p.paint(stroke(wisp.map(([x, y], i) => [x, y, 0.55 + Math.sin((i / (wisp.length - 1)) * Math.PI) * 0.85])), k.burnt ? '#6c6676' : '#4f74a8')
  p.hair(wisp.slice(1, -1).map(([x, y]) => [x - 0.5, y - 0.5]), k.burnt ? '#aaa4b4' : '#bfe4f8')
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
  // One eye squints: thirty years of aiming, and one bad afternoon
  if (aiming) {
    p.add({ shape: poly([[50.4, 46], [61.4, 45], [61, 50.4], [55.6, 49.4], [50.6, 50.8]]), colors: C.pale, round: 3, light: -0.22, shadow: 0 })
    p.path([[50.4, 50.8], [53.6, 49.6], [57.4, 49.6], [61.4, 50.2]], '#1c1114').hair([[51, 52.6], [55.6, 52], [60.6, 52.6]], '#4a2620')
    p.paint(box(52.8, 50.6, 58.4, 51.6), k.eye).speck(56, 50.8, '#ffffff')
    p.path([[50.4, 43.6], [55, 45], [61.6, 44]], '#1c120e')
    for (const dx of [0, 3]) p.hair([[60 + dx, 38], [58 + dx, 43.6]], '#c08a70')
  }
  for (const s of [-1, 1]) p.add({ shape: blob([[CX + s * 13, 30], [CX + s * 18, 42], [CX + s * 16.5, 58], [CX + s * 18, 72], [CX + s * 14, 68], [CX + s * 13, 50], [CX + s * 10, 36]]), colors: C.black, round: 3, relief: strands(3, 1.2, 8, 6, 0.2), contrast: 1.2, drop: [1, 3] })
  // The mask, up to the nose
  p.add({ shape: blob([[30, 56], [40, 59], [48, 56.5], [56, 59], [66, 56], [66, 72], [58, 86], [48, 92], [38, 86], [30, 72]]), colors: k.mask, round: 7, relief: (x, y) => Math.sin(y * 0.9 + Math.abs(x - 48) * 0.35) * 1.1 + noise(x / 2, y / 6, 5), light: -0.04, contrast: 1.15, bumps: [[48, 61, 3, 5, 3]], drop: [0, 3], shadow: 0.7 })
  if (mood === 'angry' || mood === 'surprised') p.darken(ell(48, 73, 6, 3), 0.6)
  // The hood and the clasp
  hood(p, { colors: k.cloth, top: 6, w: 28, opening: [17.5, 25] })
  p.add({ shape: but(blob([[48, 25], [66, 37], [67, 54], [61, 84], [35, 84], [29, 54], [30, 37]]), blob([[48, 28.5], [64, 39], [65, 54], [59, 88], [37, 88], [31, 54], [32, 39]])), colors: k.trim, round: 1.6, light: 0, shadow: 0.5 })
  p.add({ shape: stroke([[22, 112, 3.2], [46, 101, 3.2], [72, 87, 3.2]]), colors: k.quiver, round: 3, light: -0.02, drop: [1, 3] })
  for (let i = 0; i < 9; i++) p.speck(26 + i * 5.2, 109 - i * 2.6, '#c8b48a')
  p.add({ shape: stroke([[20, 92, 2.6], [48, 98, 2.6], [78, 90, 2.6]]), colors: k.trim, round: 2.4, light: 0.04 }).add({ shape: but(ell(48, 97.5, 6, 6), ell(48, 97.5, 3, 3)), colors: k.buckle, round: 2.4, light: 0.1 })
  p.darken(both(ell(48, 53, 16.5, 24), (x, y) => y < 48), (x, y) => Math.min(1, 0.36 + (y - 28) * 0.032))
  // His own arrow, through the hood: in by one side, out by the other
  for (const [x, y] of [[28.6, 27.6], [66.6, 17.8]]) p.paint(ell(x, y, 2.4, 3.2), '#0c0806').hair([[x - 2.6, y - 3.4], [x, y - 1.6]], '#0c0806').hair([[x + 2.6, y + 3.6], [x + 0.4, y + 2]], '#0c0806')
  p.add({ shape: stroke([[13, 31.6, 1.5], [28, 27.8, 1.5]]), colors: C.leather, round: 1.6, light: 0.26, drop: [1, 3] })
  p.add({ shape: stroke([[67.6, 17.6, 1.5], [78, 15, 1.5]]), colors: C.leather, round: 1.6, light: 0.26, drop: [1, 3] })
  for (const [s, c] of [[-1, k.fletch[0]], [1, k.fletch[0]]]) {
    const feather = poly([[13, 31.6], [10, 31.6 + s * 6.4], [17, 30.6 + s * 5.4], [23, 29 + s * 0.6]])
    p.paint(feather, c).paint(both(feather, (x, y) => (Math.floor(x + y * s) % 3) === 0), '#3a1414')
  }
  p.add({ shape: poly([[76.4, 11.4], [86, 12.8], [79.4, 19.8], [77.6, 15.6]]), colors: C.steel, round: 3, light: 0.14, drop: [1, 3] })
  p.hair([[78, 14], [84.6, 13]], '#ffffff')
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
