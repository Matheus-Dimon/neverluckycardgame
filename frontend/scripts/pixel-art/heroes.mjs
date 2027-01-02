import { Picture, ramp, trace } from './engine.mjs'
import { HEROINES, HEROINE_KITS } from './heroines.mjs'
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
const SHADE = ramp('#030206', '#0a0512', '#150a26', '#260f44', '#41196e', '#6d32a8', '#b070f0')
const VIOLET_SKY = ramp('#060416', '#140f38', '#2a1f6a', '#4a3aa0', '#7a68d0', '#b0a4f4', '#e4e0ff')
const NEBULA = ramp('#0a0416', '#220b3c', '#4a1668', '#8a2a94', '#cc56b0', '#ff9ad2', '#ffe2f4')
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
const MAGE = { staff: C.leather, orb: C.violet, orbGlow: '#b86bff', robe: C.violet, lining: C.night, band: C.gold, embers: ['#ffb04a', '#e0521f', '#ff6a20'], eye: '#c07aff', burnt: true, stud: '#5a1c10', char: C.brown, smoke: ['#6c6676', '#aaa4b4'], rim: '#8a6bc0' }
/** A piece of the figure drawn under that name, so that the sculptor (sculpt.mjs) knows what it is. */
const piece = (p, part, inst, draw) => {
  const before = [p.part, p.inst]
  p.part = part; p.inst = inst
  draw()
  ;[p.part, p.inst] = before
}
/** A crescent of radius r, open to where `turn` points. */
const crescent = (x, y, r, turn, open = 0.5) => but(ell(x, y, r, r), ell(x + Math.cos(turn) * r * open, y + Math.sin(turn) * r * open, r * 0.84, r * 0.84))
// Skin "das Sombras": the fire went out and what was behind it came forward. The hood ends in horns of
// shadow and closes in a beak over a face that is only eyes; the beard goes to smoke before its end
const MAGE_SHADE = {
  ...MAGE, staff: C.iron, orb: SHADE, orbGlow: '#a04aff', robe: SHADE, band: C.night, eye: '#d08aff', burnt: false, embers: ['#e2b4ff', '#8a3ae0', '#a04aff'],
  stud: '#a04aff', char: SHADE, smoke: ['#5b2c92', '#c08aff'], rim: '#b47aff', cowl: { top: 1, w: 31, opening: [18, 24], peak: 0 },
  // Tongues of shadow standing behind the hood, as a fire would
  behind: (p) => piece(p, 'halo', 'shade', () => {
    // Each one: where it is rooted, where it bends and where it ends, and how thick it starts
    const tongues = [[25, 70, 11, 62, 13, 47, 7], [24, 56, 8, 46, 12, 30, 7], [27, 42, 12, 32, 9, 14, 7], [30, 28, 24, 14, 33, 0, 6]].flatMap(([x0, y0, x1, y1, x2, y2, wide]) =>
      [-1, 1].map(s => { const X = (x) => CX + s * (48 - x); return stroke([[X(x0), y0, wide], [X((x0 + x1) / 2 - 2), (y0 + y1) / 2 + 1, wide * 0.72], [X(x1), y1, wide * 0.42], [X(x2), y2, 0.4]]) }))
    p.add({ shape: any(...tongues), colors: SHADE, round: 5, light: 0.12, contrast: 1.1, relief: strands(2, 2, 6, 21), shadow: 0 })
    for (const [x, y] of [[12, 47], [12, 30], [10, 14], [33, 2], [63, 2]]) p.glow(x, y, 13, '#8a3ae0', 0.55)
  }),
  crown: (p) => {
    if (trace.on) return
    piece(p, 'hood', 'horns', () => {
      // Horns of the same cloth, curling in at the ends
      for (const s of [-1, 1]) p.add({ shape: stroke([[CX + s * 21, 27, 6], [CX + s * 28, 18, 4.6], [CX + s * 29.5, 9, 3], [CX + s * 25, 2.5, 0.8]]), colors: SHADE, round: 4, light: 0.06, relief: (x, y) => Math.sin(y * 1.5 + x * 0.3) * 0.9, drop: [1, 3] })
      // The beak of the hood, down to between the eyes, torn along its lip
      p.add({ shape: poly([[26, 40], [30, 27], [40, 18], [48, 15], [56, 18], [66, 27], [70, 40], [65.5, 37], [63, 41], [58.5, 37], [55, 42], [51.5, 40], [48, 47], [44.5, 40], [41, 42], [37.5, 37], [33, 41], [30.5, 37]]), colors: SHADE, round: 5, light: 0, relief: (x, y) => noise((x - 48) / 3, y / 12, 9) * 2.4 - Math.abs(x - 48) * 0.06, drop: [0, 5], shadow: 0.85 })
    })
    p.hair([[27, 39], [30.5, 36], [33, 40], [37.5, 36], [41, 41], [44.5, 39], [48, 46], [51.5, 39], [55, 41], [58.5, 36], [63, 40], [65.5, 36], [69, 39]], '#c08aff')
    // An eye that opens in the cloth, and the signs that go up from it
    p.paint(poly([[41, 27], [48, 22.4], [55, 27], [48, 31.6]]), '#0a0412').paint(both(poly([[42, 27], [48, 23.2], [54, 27], [48, 30.8]]), ell(48, 27, 3.2, 3.6)), '#b45aff').paint(ell(48, 27, 0.8, 3), '#fff0ff').glow(48, 27, 15, '#b45aff', 1)
    for (const s of [-1, 1]) {
      p.hair([[CX + s * 8.5, 24], [CX + s * 12, 21], [CX + s * 13, 25], [CX + s * 17, 24]], '#b45aff').hair([[CX + s * 20, 28], [CX + s * 22, 33], [CX + s * 20.5, 37]], '#8a3ae0')
      p.glow(CX + s * 14, 24, 7, '#8a3ae0', 0.6).glow(CX + s * 25, 3, 9, '#c08aff', 0.9)
    }
  },
  extra: (p) => {
    // The beard goes to shadow from the moustache down, in shreds
    p.stain((x, y) => p.rampAt(x, y) === C.white && y > 66 && noise(x / 1.6, y / 7, 27) * 26 < (y - 66) * 1.25, SHADE, 0.1)
    // What is left of the face is the light of its eyes, running up and out
    for (const s of [-1, 1]) p.hair([[CX + s * 10, 49], [CX + s * 14, 46], [CX + s * 16, 41]], '#e2b4ff').hair([[CX + s * 9, 50], [CX + s * 13, 48]], '#ffffff').glow(CX + s * 8, 50, 13, '#a04aff', 0.85)
    // Runes down the mantle, and the cracks they come through
    for (const s of [-1, 1]) for (const [x, y] of [[31, 98], [36, 106], [29, 109]]) p.hair([[CX + s * x, y - 3], [CX + s * (x + 2), y], [CX + s * x, y + 1], [CX + s * (x + 1.5), y + 4]], '#b45aff').glow(CX + s * x, y, 6, '#8a3ae0', 0.7)
    for (const [x, y, r] of [[16, 62, 2.6], [80, 74, 2.2], [12, 84, 1.8]]) p.paint(crescent(x, y, r, x), '#c08aff').glow(x, y, r * 3.5, '#8a3ae0', 0.7)
  },
}
// Skin "Astral": a robe of night sky stitched with gold, an orb of frost and eyes that never go out. The
// hood is a piece of the sky itself: a nebula turns in the cloth, a moon stands on it and the orbits go round
const MAGE_ASTRAL = {
  ...MAGE, staff: SUN, orb: FROST, orbGlow: '#6ae0ff', robe: SAPPHIRE, band: SUN, eye: '#6ae0ff', burnt: false, embers: ['#bff4ff', '#6ac8ff', '#6ae0ff'], stud: '#1a3a6a', char: C.blue, smoke: ['#4f74a8', '#bfe4f8'], rim: '#6ac8ff',
  cowl: { top: 5, w: 30.5, opening: [18.5, 25], peak: 0 },
  // The orbits: two rings of gold behind the head, with the signs of the hours and what goes round on them
  behind: (p) => piece(p, 'halo', 'orbits', () => {
    const ring = (r, wide) => but(ell(CX, 44, r, r), ell(CX, 44, r - wide, r - wide))
    const spokes = Array.from({ length: 16 }, (_, i) => { const a = (i * Math.PI) / 8, far = i % 2 ? 42 : 45; return stroke([[CX + Math.cos(a) * 34, 44 + Math.sin(a) * 34, i % 2 ? 0.6 : 1], [CX + Math.cos(a) * far, 44 + Math.sin(a) * far, 0.4]]) })
    p.add({ shape: both(any(ring(41, 2.6), ring(35, 1.5), ...spokes), (x, y) => y < 80), colors: SUN, round: 1.6, light: 0.06, shadow: 0 })
    for (const [turn, r, colors, color] of [[-2.55, 4.4, NEBULA, '#ff7ac8'], [-0.95, 3, FROST, '#6ae0ff'], [2.75, 3.2, SUN, '#ffd25a']]) {
      const x = CX + Math.cos(turn) * 39.5, y = 44 + Math.sin(turn) * 39.5
      p.add({ shape: ell(x, y, r, r), colors, round: r, light: 0.16, shadow: 0.4 }).glow(x, y, r * 3, color, 0.7)
    }
  }),
  crown: (p) => {
    // The nebula in the cloth: rose where it is thickest, ice at its edge, turning round the brow
    const cloud = (x, y) => { const d = Math.hypot(x - 48, y - 30), a = Math.atan2(y - 30, x - 48) + d * 0.09; return noise(Math.cos(a) * 1.9 + 9, Math.sin(a) * 1.9 + d / 13, 17) * 0.7 + noise(x / 3, y / 3, 5) * 0.3 }
    const cloth = (x, y) => p.rampAt(x, y) === SAPPHIRE && y < 88
    p.stain((x, y) => cloth(x, y) && cloud(x, y) > 0.58, NEBULA, -0.1).stain((x, y) => cloth(x, y) && cloud(x, y) > 0.53 && cloud(x, y) <= 0.58, VIOLET_SKY, -0.04)
    if (trace.on) return
    // The moon over the brow, its horns up, and the star it holds
    p.add({ shape: crescent(48, 15, 12, -Math.PI / 2, 0.42), colors: SUN, round: 3, light: 0.2, drop: [1, 4], shadow: 0.8 })
    sparkle(p, 48, 9.5, 5.4, '#eafcff')
    p.glow(48, 11, 15, '#6ae0ff', 0.45)
    p.add({ shape: poly([[48, 24], [51.4, 30], [48, 37], [44.6, 30]]), colors: FROST, round: 2, light: 0.3, drop: [0, 3] }).glow(48, 30, 11, '#6ae0ff', 1)
    for (const s of [-1, 1]) for (const [x, y] of [[10, 29], [16, 36], [18.4, 45]]) p.add({ shape: ell(CX + s * x, y, 1.3, 1.3), colors: FROST, round: 1, light: 0.3, shadow: 0.3 }).glow(CX + s * x, y, 4, '#6ae0ff', 0.6)
  },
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
  if (!trace.on) k.behind?.(p) // (the figure in 3D wears these: src/holograms/model/regalia.js)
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
    for (const [x, y] of [[20.6, 94], [18.6, 103]]) p.paint(poly([[CX + s * x, y - 2.4], [CX + s * (x + 2), y], [CX + s * x, y + 2.4], [CX + s * (x - 2), y]]), k.stud)
  }
  for (const s of [-1, 1]) p.add({ shape: stroke([[CX + s * 2.4, mood === 'angry' ? 48 : 46, 1.5], [CX + s * 10, mood === 'angry' ? 43 : 43.5, 2.3], [CX + s * 17, 43, 1], [CX + s * 20, 47, 0.4]]), colors: C.white, round: 2.4, light: 0, relief: strands(1.6, 2, 2, 4), drop: [1, 2] })
  // The hood, deep and pointed, and a circlet with a skull
  hood(p, { colors: k.robe, top: 3, w: 29, opening: [18.5, 25], peak: -2, ...k.cowl })
  p.add({ shape: both(but(blob([[48, 22], [68, 36], [69, 52], [64, 80], [32, 80], [27, 52], [28, 36]]), blob([[48, 27], [65, 39], [66, 52], [60, 84], [36, 84], [30, 52], [31, 39]])), (x, y) => y < 78), colors: k.band, round: 2, light: -0.06, shadow: 0.5 })
  if (!k.crown) skull(p, { cx: 48, cy: 26, scale: 0.36, lights: k.eye, jaw: false, cracks: false, colors: C.bone })
  p.darken(both(ell(48, 52, 17.5, 24), (x, y) => y < 47), (x, y) => Math.min(1, 0.44 + (y - 28) * 0.03))
  k.crown?.(p)
  // The beard is too long for any hood
  p.add({ shape: both(beard, (x, y) => y > 70 + Math.abs(x - 48) * 0.35), colors: C.white, round: 7, relief: strands(5.6, 1.4, 14, 14), light: -0.08, contrast: 1.2, drop: [1, 4], shadow: 0.7 })
  // Charred where it burnt, glowing where it still burns
  const burn = (x) => 89.5 + noise(x / 2.4, 3, 7) * 6
  p.stain(both(beard, (x, y) => y > burn(x)), k.char, k.burnt ? -0.36 : -0.02)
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
  p.paint(stroke(wisp.map(([x, y], i) => [x, y, 0.55 + Math.sin((i / (wisp.length - 1)) * Math.PI) * 0.85])), k.smoke[0])
  p.hair(wisp.slice(1, -1).map(([x, y]) => [x - 0.5, y - 0.5]), k.smoke[1])
  k.extra?.(p)
  return p.candle(46, 50, 38).rim(k.rim)
}

// Nobody he aimed at has ever described him
const ARCHER = { bow: C.leather, fletch: ['#8f2b29', '#b3a582'], quiver: C.leather, cloth: C.moss, mask: C.night, trim: C.leather, buckle: C.iron, eye: '#b8e05a', rim: '#7c9a72', blood: true }
// Skin "Lorde Esmeralda": the forest crowned him. Golden antlers grow out of the hood with the light in their
// points, the oldest tree stands behind him, its leaves are his armour and its sap runs through the silk
const GROVE = ramp('#030806', '#08201a', '#0d3a28', '#145c38', '#249050', '#58cc80', '#c8ffd8')
const BARK = ramp('#0b0806', '#241810', '#48301a', '#744e26', '#a5783a', '#d4ac62', '#fbe8b0')
/** A leaf from (x, y), `long` and turned to `way`. */
const leafAt = (x, y, long, way, wide = 0.34) => {
  const at = (k, off) => [x + Math.cos(way) * long * k - Math.sin(way) * long * off, y + Math.sin(way) * long * k + Math.cos(way) * long * off]
  return poly([at(0, 0), at(0.22, wide * 0.72), at(0.5, wide), at(0.78, wide * 0.56), at(1, 0), at(0.78, -wide * 0.56), at(0.5, -wide), at(0.22, -wide * 0.72)])
}
const ARCHER_EMERALD = {
  ...ARCHER, bow: BARK, string: '#8affb0', fletch: ['#6ade86', '#fff6c8'], veins: '#0e3a26', quiver: SUN, cloth: GROVE, mask: SILVER, fold: 0.45, trim: SUN, buckle: SUN, shaft: SUN, tip: EMERALD, eye: '#8affb0', rim: '#6ade86', blood: false,
  // The tree: its boughs open as a wheel behind the head, with the light of its leaves
  behind: (p) => piece(p, 'halo', 'boughs', () => {
    const boughs = [[30, 62, 15, 50, 6, 34, 4.4], [18, 52, 8, 52, 1, 47, 2.6], [30, 44, 19, 30, 17, 11, 4.2], [20, 32, 12, 26, 9, 17, 2.4], [38, 24, 32, 12, 34, 0, 3.6], [31, 14, 27, 9, 25, 3, 2]]
    const both_ = (draw) => [-1, 1].flatMap(d => boughs.map(b => draw(b, (x) => CX + d * (48 - x))))
    p.add({ shape: any(...both_(([x0, y0, x1, y1, x2, y2, w], X) => stroke([[X(x0), y0, w], [X(x1), y1, w * 0.62], [X(x2), y2, 0.6]]))), colors: BARK, round: 3, light: 0.02, relief: strands(1.6, 2, 7, 11), shadow: 0 })
    for (const d of [-1, 1]) for (const [i, [x, y, long, way]] of [[6, 35, 8, 3.7], [5, 41, 7, 2.9], [10, 41, 7, 4.6], [1, 47, 6, 3.3], [9, 52, 6, 2.2], [17, 12, 8, 4.5], [16, 19, 7, 3.6], [20, 22, 7, 5.3], [9, 18, 7, 3.9], [12, 26, 6, 2.9], [34, 2, 7, 4.3], [32, 9, 7, 3.7], [36, 8, 6, 5.2], [25, 4, 6, 3.8], [28, 11, 6, 2.9], [13, 47, 6, 4.4]].entries()) {
      p.add({ shape: leafAt(CX + d * (48 - x), y, long, d > 0 ? Math.PI - way : way), colors: i % 4 === 3 ? SUN : EMERALD, round: 2, light: i % 3 ? 0.02 : 0.16, shadow: 0.4 })
    }
    for (const d of [-1, 1]) for (const [x, y, r] of [[6, 34, 10], [17, 11, 11], [34, 1, 10], [1, 47, 8]]) p.glow(CX + d * (48 - x), y, r, '#4ade80', 0.45)
  }),
  crown: (p) => {
    // Gold thread in the silk: a vine that climbs the hood and the mantle, and the sap alight in it
    const cloth = (x, y) => p.rampAt(x, y) === GROVE
    const vine = (x, y) => { const u = Math.abs(x - 48), at = 21.5 + 2.6 * Math.sin(y * 0.32); return Math.abs(u - at) < 0.75 || (y > 88 && Math.abs(y - 101 - 2.4 * Math.sin(u * 0.42)) < 0.8) }
    const bud = (x, y) => { const u = Math.abs(x - 48), k = ((y + 4) % 9.8) - 4.9, at = 21.5 + 2.6 * Math.sin(y * 0.32); return Math.hypot((u - at - 2.2 * Math.sign(Math.sin(y * 0.64))) / 1.9, k / 1.15) < 1 && y < 86 }
    p.stain((x, y) => cloth(x, y) && (vine(x, y) || bud(x, y)), SUN, -0.04)
    p.stain((x, y) => cloth(x, y) && noise(x / 2.4, y / 9, 31) > 0.7, EMERALD, 0.04)
    if (trace.on) return
    // The antlers, out of the cloth over the temples
    for (const d of [-1, 1]) {
      const X = (x) => CX + d * x
      const horn = [[[11, 20, 3.8], [18, 15.5, 3.6], [27, 12, 3], [34, 8.5, 2.2], [37.5, 2, 0.6]], [[17, 16, 2.4], [17.4, 9, 1.9], [21, 2.4, 0.6]], [[25, 12.6, 2.2], [26.4, 7.4, 1.6], [30, 2, 0.5]], [[30, 10.8, 2], [38, 11.6, 1.5], [43.5, 7.5, 0.5]]]
      p.add({ shape: any(...horn.map(h => stroke(h.map(([x, y, w]) => [X(x), y, w])))), colors: SUN, round: 3, light: 0.1, relief: (x, y) => noise(x / 5, y / 1.6, 8) * 1.1, drop: [1, 3] })
      for (const [x, y] of [[21, 3], [30, 2.6], [37.5, 2.6], [43, 8]]) p.paint(ell(X(x), y, 1, 1.3), '#eafff0').glow(X(x), y, 7, '#6ade86', 0.9)
      // Leaves that grow where they come out
      for (const [x, y, long, way] of [[13, 21, 8, 0.25], [11, 18, 8, -0.75], [15, 24, 7, 1.05]]) p.add({ shape: leafAt(X(x), y, long, d > 0 ? way : Math.PI - way), colors: EMERALD, round: 2, light: 0.1, drop: [1, 2] })
    }
    // The circlet, and the heart of the forest on the brow
    p.add({ shape: stroke([[30, 31, 1.6], [38, 24.6, 2], [48, 22.4, 2.2], [58, 24.6, 2], [66, 31, 1.6]]), colors: SUN, round: 1.6, light: 0.14, drop: [0, 3] })
    for (const d of [-1, 1]) for (const [x, y, way] of [[6.5, 22, -1.1], [11.5, 24, -0.75], [15.5, 27.6, -0.4]]) p.add({ shape: leafAt(CX + d * x, y, 6.4, d > 0 ? way : Math.PI - way, 0.28), colors: SUN, round: 1.4, light: 0.16, drop: [0, 2] })
    p.add({ shape: poly([[48, 10.5], [52.6, 17.5], [51.6, 25], [48, 30], [44.4, 25], [43.4, 17.5]]), colors: SUN, round: 2, light: 0.1, drop: [0, 4] })
    p.add({ shape: poly([[48, 13], [51, 18.4], [50.3, 24], [48, 27.6], [45.7, 24], [45, 18.4]]), colors: EMERALD, round: 2, light: 0.34 }).paint(poly([[47, 16], [48.4, 17.6], [47.4, 21], [46.2, 19]]), '#f2fff4').glow(48, 20, 17, '#6ade86', 1)
  },
  extra: (p) => {
    // The mask of silver, cut as the veins of a leaf
    p.hair([[48, 59], [48, 88]], '#3c5a50')
    for (const d of [-1, 1]) {
      for (const [y, x] of [[64, 13], [70, 13], [76, 10], [82, 6]]) p.hair([[48, y + 4], [CX + d * x * 0.5, y + 1.6], [CX + d * x, y - 2.6]], '#4f8a6c')
      p.hair([[CX + d * 9, 49], [CX + d * 14, 47], [CX + d * 16.4, 42]], '#6ade86').glow(CX + d * 8, 48, 11, '#4ade80', 0.55)
    }
    // His armour: leaves of emerald edged with gold, one over the other on the shoulders
    for (const d of [-1, 1]) {
      const way = (a) => (d > 0 ? a : Math.PI - a)
      for (const [x, y, long, a] of [[21, 88, 23, 0.72], [14.5, 91, 22, 1.05], [25, 84, 19, 0.38], [27, 95, 17, 0.95]]) {
        p.add({ shape: leafAt(CX + d * x, y, long, way(a), 0.3), colors: SUN, round: 2.6, light: 0, drop: [1, 3], shadow: 0.7 })
        p.add({ shape: leafAt(CX + d * x + Math.cos(way(a)) * 1.6, y + Math.sin(a) * 1.6, long - 3.4, way(a), 0.23), colors: EMERALD, round: 2.4, light: 0.02, shadow: 0 })
        p.hair([[CX + d * x + Math.cos(way(a)) * 3, y + Math.sin(a) * 3], [CX + d * x + Math.cos(way(a)) * (long - 4), y + Math.sin(a) * (long - 4)]], '#c4ffd2')
      }
    }
    // The clasp, where the strap was
    p.add({ shape: ell(48, 97, 7.4, 7.4), colors: SUN, round: 3, light: 0.1, drop: [0, 3] }).add({ shape: ell(48, 97, 4.6, 4.6), colors: EMERALD, round: 3, light: 0.34 }).paint(ell(46.6, 95.4, 1.2, 1), '#ffffff').glow(48, 97, 13, '#6ade86', 0.9)
    // Sap that runs up the bow, the spirits of the wood, and what shines round him
    for (const y of [16, 34, 66, 84]) p.hair([[5, y], [8, y + 3], [4.6, y + 6]], '#8affb0').glow(6, y + 3, 7, '#4ade80', 0.7)
    for (const [x, y, r] of [[17, 74, 1.5], [82, 68, 1.3], [14, 100, 1.2], [87, 36, 1.4], [74, 78, 1]]) p.paint(ell(x, y, r, r), '#f4ffd0').glow(x, y, r * 6, '#b8ff7a', 0.9)
    for (const [x, y, r] of [[11, 26, 2.6], [88, 58, 2.4], [60, 104, 2]]) sparkle(p, x, y, r, '#d8ffe4')
  },
}
function arqueiro(mood, k = ARCHER) {
  const p = picture()
  if (!trace.on) k.behind?.(p)
  // A war bow taller than him, and the quiver
  p.add({ shape: stroke([[15, -2, 1], [6, 12, 2.6], [4, 30, 3.2], [10, 50, 3.4], [4, 70, 3.2], [6, 92, 2.6], [15, 110, 1]]), colors: k.bow, round: 3, light: 0.04, shadow: 0, relief: (x, y) => (Math.floor(y) % 9 === 0 ? -1.2 : 0) }).hair([[15, -2], [15, 110]], k.string || '#cfc0a0')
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
  p.add({ shape: blob([[30, 56], [40, 59], [48, 56.5], [56, 59], [66, 56], [66, 72], [58, 86], [48, 92], [38, 86], [30, 72]]), colors: k.mask, round: 7, relief: (x, y) => Math.sin(y * 0.9 + Math.abs(x - 48) * 0.35) * 1.1 * (k.fold || 1) + noise(x / 2, y / 6, 5), light: -0.04, contrast: k.fold ? 0.9 : 1.15, bumps: [[48, 61, 3, 5, 3]], drop: [0, 3], shadow: 0.7 })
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
  p.add({ shape: stroke([[13, 31.6, 1.5], [28, 27.8, 1.5]]), colors: k.shaft || C.leather, round: 1.6, light: 0.26, drop: [1, 3] })
  p.add({ shape: stroke([[67.6, 17.6, 1.5], [78, 15, 1.5]]), colors: k.shaft || C.leather, round: 1.6, light: 0.26, drop: [1, 3] })
  for (const [s, c] of [[-1, k.fletch[0]], [1, k.fletch[0]]]) {
    const feather = poly([[13, 31.6], [10, 31.6 + s * 6.4], [17, 30.6 + s * 5.4], [23, 29 + s * 0.6]])
    p.paint(feather, c).paint(both(feather, (x, y) => (Math.floor(x + y * s) % 3) === 0), k.veins || '#3a1414')
  }
  p.add({ shape: poly([[76.4, 11.4], [86, 12.8], [79.4, 19.8], [77.6, 15.6]]), colors: k.tip || C.steel, round: 3, light: 0.14, drop: [1, 3] })
  p.hair([[78, 14], [84.6, 13]], '#ffffff')
  if (k.blood) gore(p, [[40, 72, 8], [24, 90, 7], [72, 88, 10]])
  k.crown?.(p)
  shade(p, 28, 8, 0.1)
  k.extra?.(p)
  return p.candle(46, 50, 38).rim(k.rim)
}

const MOODS = ['calm', 'smug', 'happy', 'angry', 'surprised']
/** The colours of the skins, for the rest of their bodies (lower.mjs). */
export const KITS = { 'guerreiro-solar': WARRIOR_SOLAR, 'mago-astral': MAGE_ASTRAL, 'mago-sombra': MAGE_SHADE, 'arqueiro-esmeralda': ARCHER_EMERALD, ...HEROINE_KITS }
export const HEROES = {
  guerreiro: [guerreiro, MOODS], mago: [mago, MOODS], arqueiro: [arqueiro, MOODS],
  // The skins with a drawing of their own: see SKIN_PORTRAIT in src/utils/cosmeticLook.js
  'guerreiro-solar': [(mood) => guerreiro(mood, WARRIOR_SOLAR), MOODS],
  'mago-astral': [(mood) => mago(mood, MAGE_ASTRAL), MOODS],
  'mago-sombra': [(mood) => mago(mood, MAGE_SHADE), MOODS],
  'arqueiro-esmeralda': [(mood) => arqueiro(mood, ARCHER_EMERALD), MOODS],
  ...HEROINES,
}
