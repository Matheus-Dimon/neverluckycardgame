import { Picture, any, blob, both, but, ell, hex, mirror, noise, poly, ramp, stroke } from './engine.mjs'
import { C, skull, strands } from './faces.mjs'

/* Where each chapter of the Story takes place. What matters is in the middle: phones crop the sides. */

export const W = 256
export const H = 144
const CX = W / 2
const all = () => true
const box = (x1, y1, x2, y2) => (x, y) => x >= x1 && x < x2 && y >= y1 && y < y2

const R = {
  nightSky: ramp('#07060d', '#0d0c19', '#151527', '#1f2138', '#2d314d', '#434966'),
  bloodSky: ramp('#0a060b', '#180a12', '#2b101a', '#451a21', '#672a29', '#8f4433'),
  violetSky: ramp('#08060f', '#130d1f', '#211534', '#34224c', '#4d3567', '#6f5383'),
  greenSky: ramp('#050809', '#0a1212', '#12201c', '#1c3229', '#2c4a38', '#476a4c'),
  goldSky: ramp('#0b0708', '#1d100d', '#361d13', '#5a331b', '#8a5626', '#bf863a'),
  wall: ramp('#060509', '#100d13', '#1d181f', '#2e262d', '#443a3d', '#62554f'),
  coldWall: ramp('#05060a', '#0c0f16', '#161b25', '#232b37', '#36414d', '#53606a'),
  greenWall: ramp('#050707', '#0b1110', '#141e1a', '#202f27', '#324639', '#4f6652'),
  wood: ramp('#07050a', '#140d10', '#271917', '#3d281f', '#593c2a', '#7c5839'),
  dark: ramp('#040407', '#08080d', '#0e0e15', '#16161f', '#20212c'),
  far: ramp('#07060d', '#11111f', '#1b1c30', '#272a42'),
  moon: ramp('#5a5d6a', '#8d9095', '#bec0ba', '#e6e4d4', '#fbf6df'),
  fire: ramp('#641a21', '#b1401f', '#e8872e', '#f8cf62', '#fff4c4'),
}

const bricks = (bw = 14, bh = 7, depth = 1.6) => (x, y) => {
  const row = Math.floor(y / bh)
  const bx = (x + (row % 2) * (bw / 2)) % bw
  return (bx < 1 || y % bh < 1 ? -depth : 0) + noise(x / 3, y / 3, 3) * 0.9 + noise(Math.floor((x + (row % 2) * (bw / 2)) / bw) * 3.1, row * 2.7, 9) * 0.2
}
const planks = (w = 11) => (x, y) => (x % w < 1 ? -1.6 : 0) + noise(x / 1.5, y / 14, 6) * 1.2

/** Light on what is around (x, y), besides the coloured glow. */
function lamp(p, x, y, r, color = '#e8872e', power = 0.5) {
  p.lighten(ell(x, y, r, r), (px, py) => Math.max(0, 1 - Math.hypot(px - x, py - y) / r) ** 1.6 * power)
  return p.glow(x, y, r * 0.8, color, power * 0.75)
}
function flame(p, x, y, size = 1) {
  return p.paint(blob([[x, y - 6 * size], [x + 2 * size, y - 2 * size], [x + 1.5 * size, y + 1], [x - 1.5 * size, y + 1], [x - 2 * size, y - 2 * size]]), '#e8872e')
    .paint(ell(x, y - 1 * size, 1.1 * size, 2 * size), '#fff4c4')
}
function candle(p, x, y, h = 6, light = 26) {
  p.add({ shape: box(x - 1.5, y - h, x + 1.5, y), colors: C.bone, round: 2, flat: 0.55, shadow: 0 })
  lamp(p, x, y - h - 3, light, '#e8872e', 0.42)
  return flame(p, x, y - h - 1, 0.6)
}
function brazier(p, x, y, light = 46, color = '#e8872e') {
  p.add({ shape: any(poly([[x - 8, y - 14], [x + 8, y - 14], [x + 4, y - 7], [x - 4, y - 7]]), stroke([[x, y - 8, 1], [x - 5, y, 1]]), stroke([[x, y - 8, 1], [x + 5, y, 1]])), colors: C.iron, round: 3 })
  lamp(p, x, y - 19, light, color, 0.6)
  flame(p, x - 3, y - 16, 1), flame(p, x + 3, y - 16, 0.9)
  return flame(p, x, y - 17, 1.4)
}
const gothic = (cx, base, w, h) => any(box(cx - w, base - h + w * 1.5, cx + w, base),
  both(ell(cx - w, base - h + w * 1.6, w * 2, w * 2), both(ell(cx + w, base - h + w * 1.6, w * 2, w * 2), (x, y) => y <= base - h + w * 1.6)))

function window(p, cx, base, w, h, colors, level = 0.7) {
  p.add({ shape: gothic(cx, base + 2, w + 3, h + 5), colors: C.stone, round: 3, light: -0.3, shadow: 0 })
  p.add({ shape: gothic(cx, base, w, h), colors, flat: level, shadow: 0, shade: (x, y) => 0.55 + 0.6 * noise(x / 5, y / 7, 2) })
  for (let x = cx - w + 5; x < cx + w - 1; x += 5) p.add({ shape: both(gothic(cx, base, w, h), box(x, 0, x + 1, H)), colors: R.dark, flat: 0.2, shadow: 0 })
  for (let y = base - 9; y > base - h; y -= 9) p.add({ shape: both(gothic(cx, base, w, h), box(0, y, W, y + 1)), colors: R.dark, flat: 0.2, shadow: 0 })
  return p
}
function column(p, x, w, colors, top = -10, base = 118) {
  p.add({ shape: box(x - w, top, x + w, base), colors, round: w, relief: (px, py) => noise(px / 3, py / 5, 8) * 0.8, shadow: 0.7, drop: [6, 1], light: -0.12 })
  for (const [y, k] of [[base - 5, 1.35], [top + 22, 1.35]]) p.add({ shape: box(x - w * k, y, x + w * k, y + 5), colors, round: 3, light: -0.08 })
  return p
}
function tree(p, x, y, size, lean, colors, light = -0.2, seed = 1) {
  const limbs = []
  const grow = (x1, y1, angle, length, r, n, k) => {
    const x2 = x1 + Math.cos(angle) * length, y2 = y1 + Math.sin(angle) * length
    limbs.push(stroke([[x1, y1, r], [x2, y2, r * 0.66]]))
    if (n) for (const s of [-1, 1]) grow(x2, y2, angle + s * (0.3 + noise(k * 7 + s, n * 3, seed) * 0.65), length * (0.62 + noise(k + s, n, seed + 4) * 0.22), r * 0.62, n - 1, k * 2 + s)
  }
  grow(x, y, -Math.PI / 2 + lean, size, size / 7, 4, 1)
  return p.add({ shape: any(...limbs, poly([[x - size / 4, y + 4], [x + size / 4, y + 4], [x + size / 10, y - size / 4], [x - size / 10, y - size / 4]])), colors, round: 4, light, relief: strands(2, 1.6, 7, seed), shadow: 0 })
}
function sky(p, colors, { x = CX, y = 46, r = 20, horizon = 110, light = 0.75 } = {}) {
  p.add({ shape: all, colors, flat: 0, shadow: 0 })
  p.lighten(all, (px, py) => 0.08 + 0.36 * (py / horizon) + light * Math.max(0, 1 - Math.hypot(px - x, (py - y) * 1.2) / 110) ** 2 + (noise(px / 26, py / 7, 5) - 0.5) * 0.34)
  for (let i = 0; i < 70; i++) {
    const sx = noise(i * 1.7, 3, 2) * W * 1.2 - 20, sy = noise(i * 2.3, 9, 8) * 80
    if (Math.hypot(sx - x, sy - y) > r + 8) p.dot(sx, sy, i % 4 ? '#4d5270' : '#a9abb5')
  }
  if (r) p.add({ shape: ell(x, y, r, r), colors: R.moon, round: r, light: 0.2, depth: 0.5, shadow: 0, bumps: [[x - 6, y - 4, 5, 4, -1.6], [x + 6, y + 5, 4, 3, -1.4], [x + 3, y - 9, 3, 2, -1]] }).glow(x, y, r * 2.6, '#8f93b5', 0.35)
  return p
}
const ridge = (y, high, wide, seed) => (px, py) => py > y - noise(px / wide, 2, seed) * high - noise(px / (wide / 4), 7, seed) * high * 0.25
function land(p, shape, colors, flat = 0.4) {
  return p.add({ shape, colors, flat, shadow: 0, outline: false })
}
function tower(x, base, w, h, roof) {
  return any(box(x - w, base - h, x + w, base), poly([[x - w - 2, base - h + 1], [x + w + 2, base - h + 1], [x, base - h - roof]]))
}
function mist(p, y, height, colors, strength = 0.5, seed = 4) {
  p.each(box(0, y, W, y + height), (x, py, i) => {
    const t = Math.sin(((py - y) / height) * Math.PI)
    const n = noise(x / 34, py / 5, seed) * 0.7 + noise(x / 9, py / 3, seed + 1) * 0.3
    if (n * t * 1.7 > 1 - strength * 0.95) { p.ramps[i] = colors; p.level[i] = 0.35 + n * 0.5; p.fixed[i] = null }
  })
  return p
}
function grave(p, x, y, w, h, kind, lean = 0) {
  const shape = kind === 'cross'
    ? any(poly([[x - 2 + lean, y - h], [x + 2 + lean, y - h], [x + 2, y], [x - 2, y]]), box(x - w + lean * 0.6, y - h * 0.72, x + w + lean * 0.6, y - h * 0.72 + 4))
    : any(box(x - w, y - h + w, x + w, y), ell(x, y - h + w, w, w))
  return p.add({ shape, colors: C.stone, round: 4, light: -0.16, relief: (a, b) => noise(a / 2, b / 2, 5) * 1.2, shadow: 0.5 })
}
/** Hooded people seen from behind. */
function crowd(p, y, step, size, colors = R.dark, seed = 1) {
  for (let x = -4; x < W + 8; x += step) {
    const k = noise(x * 1.3, 4, seed), h = size * (0.85 + k * 0.4), cx = x + (k - 0.5) * step * 0.7
    p.add({ shape: any(blob([[cx, y - h], [cx + h * 0.36, y - h * 0.7], [cx + h * 0.34, y - h * 0.35], [cx - h * 0.34, y - h * 0.35], [cx - h * 0.36, y - h * 0.7]]), blob([[cx, y - h * 0.5], [cx + h * 0.7, y - h * 0.2], [cx + h * 0.8, y + 30], [cx - h * 0.8, y + 30], [cx - h * 0.7, y - h * 0.2]])), colors, round: 5, light: 0.02, shadow: 0.4 })
  }
  return p
}
/** Dark edges and a floor that fades, so that people and text stand out. */
const frame = (p, dark = 0.35) => p.darken(all, (x, y) => {
  const d = Math.hypot((x - CX) / (W * 0.62), (y - 62) / (H * 0.8))
  return Math.max(dark, 1.12 - d * 0.85)
})
const floor = (p, y, colors, w = 22) => p.add({
  shape: (x, py) => py >= y, colors, round: 1, light: -0.12, shadow: 0,
  relief: (x, py) => { const z = (py - y + 6) / 26; return ((((x - CX) / z) % w) + w) % w < 1 / z ? -1.8 : noise(x / 4, py / 2, 2) },
})

function home() {
  const p = new Picture(W, H)
  p.add({ shape: all, colors: R.wall, round: 1, relief: bricks(), light: -0.22, shadow: 0 })
  for (const x of [34, 222]) p.add({ shape: box(x - 5, 0, x + 5, 112), colors: R.wood, round: 5, relief: planks(5), drop: [5, 1] })
  p.add({ shape: box(0, 6, W, 18), colors: R.wood, round: 5, relief: (x, y) => noise(x / 14, y / 1.5, 6) * 1.6, drop: [1, 7], shadow: 0.7 })
  window(p, 78, 72, 13, 40, R.nightSky, 0.9)
  p.add({ shape: ell(80, 46, 6, 6), colors: R.moon, round: 6, shadow: 0 }).glow(80, 46, 26, '#8f93b5', 0.4)
  // The hearth
  p.add({ shape: poly([[150, 18], [210, 18], [216, 112], [144, 112]]), colors: C.stone, round: 5, relief: bricks(12, 8, 1.8), light: -0.22 })
  p.add({ shape: gothic(180, 112, 20, 42), colors: R.dark, flat: 0.1 })
  p.add({ shape: box(142, 58, 218, 64), colors: R.wood, round: 3, drop: [1, 5] })
  floor(p, 112, R.wood)
  for (const [x, s] of [[170, 1.8], [190, 1.7], [180, 2.8]]) flame(p, x, 108, s)
  p.add({ shape: any(stroke([[164, 110, 2.4], [194, 106, 2]]), stroke([[196, 110, 2.4], [168, 106, 2]])), colors: R.wood, round: 2 })
  lamp(p, 180, 98, 84, '#e0702a', 0.62)
  skull(p, { cx: 160, cy: 52, scale: 0.3, jaw: false, cracks: false })
  candle(p, 200, 58, 5, 22)
  // Table set for a birthday; the cake is on the floor, as usual
  p.add({ shape: any(poly([[92, 94], [150, 94], [156, 100], [86, 100]]), box(92, 99, 96, 122), box(146, 99, 150, 122)), colors: R.wood, round: 3, drop: [1, 5] })
  candle(p, 120, 94, 8, 36)
  p.add({ shape: any(box(104, 122, 128, 130), ell(116, 122, 12, 3)), colors: C.bone, round: 3, light: -0.15 })
  p.add({ shape: ell(134, 130, 7, 2), colors: C.blood, round: 2 }).line(122, 121, 132, 116, '#d3c49b').dot(133, 115, '#f8cf62')
  return frame(p)
}

function road() {
  const p = new Picture(W, H)
  sky(p, R.nightSky, { x: 138, y: 44, r: 23 })
  land(p, any(ridge(96, 22, 40, 3), tower(60, 92, 6, 34, 16), tower(76, 92, 9, 22, 12), tower(50, 92, 4, 20, 10)), R.far, 0.55)
  for (const [x, y] of [[60, 64], [75, 76], [78, 82]]) p.dot(x, y, '#e8a23a')
  land(p, ridge(108, 14, 30, 8), R.far, 0.2)
  mist(p, 84, 26, R.nightSky, 0.62)
  p.add({ shape: (x, y) => y > 108 + Math.abs(x - CX) * 0.02, colors: R.coldWall, round: 1, relief: (x, y) => noise(x / 4, y / 2, 2) * 2.4, light: -0.18, shadow: 0 })
  p.add({ shape: poly([[120, 108], [136, 108], [206, 144], [50, 144]]), colors: R.wall, round: 3, relief: (x, y) => noise(x / 3, y / 1.6, 7) * 2.4, light: 0.02, shadow: 0 })
  tree(p, 24, 116, 30, 0.2, R.dark, 0, 3)
  tree(p, 232, 118, 34, -0.22, R.dark, 0, 6)
  // The stop: a gallows with a cage, and a list of complaints
  p.add({ shape: any(box(184, 34, 189, 116), box(150, 34, 189, 38), stroke([[186, 54, 1.6], [170, 36, 1.6]])), colors: R.wood, round: 3, light: -0.05 })
  p.line(157, 38, 157, 50, '#545860')
  p.add({ shape: but(blob([[157, 48], [165, 54], [166, 72], [160, 78], [154, 78], [148, 72], [149, 54]]), (x, y) => (Math.floor(x) % 4 !== 1 && y > 54 && y < 74)), colors: C.iron, round: 2, light: 0.1 })
  skull(p, { cx: 157, cy: 68, scale: 0.3, jaw: false, cracks: false })
  p.add({ shape: any(box(88, 82, 91, 114), poly([[72, 80], [102, 78], [108, 83], [102, 88], [72, 90]])), colors: R.wood, round: 3 }).line(77, 84, 96, 83, '#140d10').line(77, 87, 90, 86, '#140d10')
  p.add({ shape: box(189, 62, 197, 70), colors: C.iron, round: 2 }).paint(box(191, 64, 195, 69), '#f8cf62')
  lamp(p, 193, 66, 50, '#e8872e', 0.5)
  return frame(p)
}

function square() {
  const p = new Picture(W, H)
  sky(p, R.bloodSky, { x: 128, y: 34, r: 17 })
  land(p, any(tower(128, 112, 17, 48, 34), tower(106, 112, 7, 44, 20), tower(150, 112, 7, 44, 20), box(96, 78, 160, 112)), R.dark, 0.9)
  window(p, 128, 96, 6, 24, R.fire, 0.6)
  for (const x of [106, 150]) window(p, x, 92, 2, 10, R.fire, 0.6)
  p.line(128, 24, 128, 34, '#16161f').line(124, 27, 132, 27, '#16161f')
  for (const [x, w, h, r] of [[20, 20, 38, 22], [62, 17, 30, 18], [196, 18, 32, 20], [238, 20, 42, 22]]) {
    p.add({ shape: any(box(x - w, 112 - h, x + w, 114), poly([[x - w - 5, 113 - h], [x + w + 5, 113 - h], [x, 112 - h - r]])), colors: R.wall, round: 4, relief: (a, b) => (b > 112 - h && ((a - x) % 12 < 2 || (b % 14) < 2) ? 1.4 : 0), light: -0.16 })
    p.paint(box(x - 6, 92, x - 1, 100), '#c8651f').paint(box(x + 3, 92, x + 8, 100), '#6e2c18')
  }
  p.add({ shape: (x, y) => y > 112, colors: R.wall, round: 1, relief: bricks(10, 5, 1.4), light: -0.14, shadow: 0 })
  for (const x of [84, 172]) {
    p.add({ shape: box(x - 1.5, 78, x + 1.5, 116), colors: R.wood, round: 2 })
    lamp(p, x, 74, 48, '#e8672e', 0.55)
    flame(p, x, 76, 1.6)
  }
  // The scaffold, with the urn on top
  p.add({ shape: box(98, 106, 158, 120), colors: R.wood, round: 3, relief: planks(8) })
  p.add({ shape: blob([[128, 84], [137, 88], [138, 98], [132, 106], [124, 106], [118, 98], [119, 88]]), colors: C.iron, round: 6, light: 0.08 }).paint(ell(128, 87, 6, 1.5), '#040407')
  crowd(p, 142, 17, 20, R.dark, 3)
  mist(p, 106, 22, R.bloodSky, 0.35)
  return frame(p)
}

function tavern() {
  const p = new Picture(W, H)
  p.add({ shape: all, colors: R.wall, round: 1, relief: bricks(16, 8), light: -0.26, shadow: 0 })
  for (const x of [44, 128, 212]) {
    p.add({ shape: gothic(x, 118, 34, 106), colors: R.dark, round: 8, flat: 0.5, shadow: 0 })
    p.add({ shape: both(gothic(x, 118, 30, 100), all), colors: R.wall, round: 2, relief: bricks(10, 5, 1.2), light: -0.34, shadow: 0 })
  }
  for (const x of [2, 86, 170, 254]) column(p, x, 7, C.stone)
  // Machine of the three skulls, the pride of the house
  p.add({ shape: any(box(96, 40, 160, 112), ell(128, 42, 32, 12)), colors: R.wood, round: 6, relief: planks(9), drop: [4, 4] })
  p.add({ shape: any(box(96, 50, 160, 54), box(96, 88, 160, 92), box(96, 104, 160, 108)), colors: C.gold, round: 2, light: -0.15 })
  p.add({ shape: box(101, 57, 155, 85), colors: R.dark, round: 3, flat: 0.15 })
  for (const x of [111, 128, 145]) skull(p, { cx: x, cy: 73, scale: 0.42, jaw: false, lights: '#ff5a2c', cracks: false })
  p.add({ shape: any(stroke([[162, 88, 1.6], [172, 62, 1.6]]), ell(173, 59, 4, 4)), colors: C.iron, round: 3 }).stain(ell(173, 59, 4, 4), C.blood, 0.2)
  floor(p, 114, R.wood)
  for (const [x, y, s] of [[28, 122, 1], [56, 124, 0.9], [214, 122, 1], [238, 126, 1.1]]) {
    p.add({ shape: blob([[x - 10 * s, y - 24 * s], [x + 10 * s, y - 24 * s], [x + 13 * s, y - 12 * s], [x + 10 * s, y], [x - 10 * s, y], [x - 13 * s, y - 12 * s]]), colors: R.wood, round: 8, relief: planks(5) })
    for (const k of [20, 5]) p.add({ shape: box(x - 12 * s, y - k * s - 2, x + 12 * s, y - k * s), colors: C.iron, round: 1, flat: 0.6, shadow: 0 })
  }
  candle(p, 28, 98, 5, 40)
  candle(p, 214, 98, 6, 40)
  candle(p, 108, 32, 4, 24)
  candle(p, 149, 32, 5, 24)
  p.lighten(ell(128, 74, 70, 60), 0.1)
  return frame(p)
}

function school() {
  const p = new Picture(W, H)
  p.add({ shape: all, colors: R.greenWall, round: 1, relief: bricks(18, 9), light: -0.26, shadow: 0 })
  for (const [x, h] of [[88, 66], [128, 82], [168, 66]]) window(p, x, 92, 13, h, R.greenSky, 1.1)
  for (const x of [88, 128, 168]) p.lighten(poly([[x - 12, 40], [x + 12, 40], [x + 34, 144], [x - 6, 144]]), 0.12)
  for (const x of [108, 148]) column(p, x, 5, C.stone)
  // Books nobody opens: guessing is faster
  for (const [x1, x2] of [[0, 64], [192, 256]]) {
    p.add({ shape: box(x1, 14, x2, 120), colors: R.wood, round: 4, light: -0.14 })
    for (let y = 22; y < 110; y += 22) {
      p.add({ shape: box(x1 + 4, y, x2 - 4, y + 18), colors: R.dark, flat: 0.1, shadow: 0 })
      for (let x = x1 + 5; x < x2 - 7;) {
        const k = noise(x * 1.9, y, 3), w = 3 + Math.floor(k * 4), h = 11 + noise(x, y * 2, 5) * 6
        p.add({ shape: box(x, y + 18 - h, x + w, y + 18), colors: [C.blood, C.moss, C.leather, C.blue, C.violet][Math.floor(noise(x * 3, y, 7) * 4.99)], round: 2, light: -0.14, shadow: 0.3 })
        x += w + (k > 0.7 ? 2 : 0)
      }
    }
  }
  floor(p, 114, R.greenWall)
  // Five chalices; four of them disagree with you
  p.add({ shape: any(poly([[74, 104], [182, 104], [192, 112], [64, 112]]), box(70, 111, 186, 124)), colors: R.wood, round: 3, drop: [1, 5] })
  for (const x of [84, 106, 128, 150, 172]) {
    const right = x === 128
    p.add({ shape: any(blob([[x - 5, 92], [x + 5, 92], [x + 4, 98], [x, 101], [x - 4, 98]]), box(x - 1, 100, x + 1, 106), ell(x, 106, 4, 1.4)), colors: right ? C.gold : C.iron, round: 3, light: 0.1 })
    p.paint(ell(x, 92.5, 4, 1.2), right ? '#fff0b0' : '#54d47a').glow(x, 91, right ? 18 : 9, right ? '#efc85c' : '#54d47a', 0.5)
  }
  candle(p, 64, 14, 4, 34)
  candle(p, 196, 14, 4, 34)
  return frame(p)
}

function cemetery() {
  const p = new Picture(W, H)
  sky(p, R.violetSky, { x: 92, y: 36, r: 16 })
  land(p, ridge(98, 18, 36, 5), R.far, 0.4)
  tree(p, 46, 112, 32, 0.15, R.dark, 0, 9)
  tree(p, 220, 112, 26, -0.2, R.dark, 0, 2)
  mist(p, 78, 28, R.violetSky, 0.6)
  p.add({ shape: ridge(116, 7, 22, 4), colors: R.coldWall, round: 2, relief: (x, y) => noise(x / 3, y / 2, 2) * 2.6, light: -0.2, shadow: 0 })
  for (const g of [[22, 118, 6, 18], [74, 114, 5, 20, 'cross', -3], [196, 116, 7, 18], [236, 122, 6, 26, 'cross', 4], [100, 112, 4, 11]]) grave(p, ...g)
  // Her tent, the only warm place around
  p.add({ shape: blob([[140, 44], [154, 66], [178, 92], [184, 120], [96, 120], [102, 92], [126, 66]]), colors: C.violet, round: 10, light: -0.08, relief: (x, y) => Math.sin(Math.atan2(x - 140, y - 30) * 22) * 2.4, shadow: 0.5 })
  p.add({ shape: poly([[140, 72], [152, 120], [128, 120]]), colors: R.fire, round: 4, flat: 0.45, shadow: 0, shade: (x, y) => 1.2 - (y - 72) / 60 })
  lamp(p, 140, 106, 52, '#d8702a', 0.5)
  p.add({ shape: ell(140, 42, 4, 4), colors: C.gold, round: 3 }).add({ shape: but(ell(140, 33, 6, 6), ell(140, 30, 5.4, 5.4)), colors: C.gold, round: 2, shadow: 0 })
  for (const g of [[60, 136, 9, 26], [206, 138, 9, 30, 'cross', -4], [168, 134, 6, 14]]) grave(p, ...g)
  mist(p, 106, 26, R.violetSky, 0.45, 9)
  return frame(p)
}

function wheelHall() {
  const p = new Picture(W, H)
  p.add({ shape: all, colors: R.wall, round: 1, relief: bricks(20, 10), light: -0.24, shadow: 0 })
  for (const x of [56, 200]) {
    p.add({ shape: poly([[x - 13, 0], [x + 13, 0], [x + 13, 78], [x, 92], [x - 13, 78]]), colors: C.blood, round: 4, relief: strands(2.4, 4, 24, 3), light: -0.1 })
    p.add({ shape: but(ell(x, 42, 8, 8), ell(x, 42, 5, 5)), colors: C.gold, round: 2, light: -0.1 }).add({ shape: ell(x, 42, 2, 2), colors: C.gold, round: 2 })
  }
  // The wheel
  const y = 58
  p.add({ shape: ell(CX, y, 52, 52), colors: R.wood, round: 4, light: -0.1, drop: [4, 5], shadow: 0.8 })
  p.add({ shape: ell(CX, y, 46, 46), colors: R.dark, flat: 0.3, shadow: 0 })
  for (let i = 0; i < 18; i++) {
    const a1 = (i / 18) * Math.PI * 2 - Math.PI / 2 - Math.PI / 18, a2 = a1 + Math.PI / 9
    const wedge = poly([[CX, y], [CX + Math.cos(a1) * 60, y + Math.sin(a1) * 60], [CX + Math.cos(a2) * 60, y + Math.sin(a2) * 60]])
    p.add({ shape: both(wedge, but(ell(CX, y, 45, 45), ell(CX, y, 16, 16))), colors: i === 0 ? C.gold : i % 2 ? C.blood : C.night, round: 2, light: i === 0 ? 0 : -0.12, shadow: 0 })
  }
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2
    p.add({ shape: ell(CX + Math.cos(a) * 49, y + Math.sin(a) * 49, 2.6, 2.6), colors: C.iron, round: 2 })
  }
  p.add({ shape: ell(CX, y, 16, 16), colors: C.iron, round: 6 })
  skull(p, { cx: CX, cy: y + 2, scale: 0.46, jaw: false, lights: '#ff5a2c', cracks: false })
  p.add({ shape: poly([[CX - 5, 0], [CX + 5, 0], [CX, 14]]), colors: C.gold, round: 3 })
  for (const x of [20, 236]) column(p, x, 10, C.stone)
  floor(p, 116, R.wall)
  brazier(p, 84, 124, 56)
  brazier(p, 172, 124, 56)
  return frame(p)
}

function forest() {
  const p = new Picture(W, H)
  sky(p, R.greenSky, { x: 120, y: 48, r: 13, light: 0.85 })
  for (const [x, w] of [[10, 3], [34, 4], [58, 3], [98, 2.5], [150, 3], [182, 3.4], [206, 3], [244, 4]]) land(p, box(x - w, 0, x + w, 120), R.greenSky, 0.3)
  mist(p, 60, 50, R.greenSky, 0.6)
  p.add({ shape: (x, y) => y > 112 + noise(x / 20, 1, 3) * 6, colors: C.moss, round: 2, relief: (x, y) => noise(x / 2, y / 2, 2) * 2.6, light: -0.26, shadow: 0 })
  // What is left of a chapel
  p.add({ shape: but(any(gothic(128, 118, 30, 82), box(94, 84, 100, 118)), gothic(128, 119, 22, 72)), colors: C.stone, round: 3, relief: bricks(9, 6, 1.6), light: -0.12 })
  tree(p, 26, 120, 46, 0.12, C.moss, -0.28, 4)
  tree(p, 230, 122, 50, -0.14, C.moss, -0.28, 7)
  tree(p, 196, 116, 26, 0.2, R.dark, 0.1, 12)
  for (const [x, y] of [[62, 84], [186, 92], [74, 104], [214, 72]]) p.dot(x, y, '#b6f27a').dot(x + 4, y, '#b6f27a').glow(x + 2, y, 8, '#7be36a', 0.45)
  // Black clovers everywhere: here they are weeds
  for (let i = 0; i < 46; i++) {
    const x = noise(i * 3.1, 2, 6) * W * 1.3 - 36, y = 120 + noise(i * 1.7, 5, 3) * 22
    const c = i % 6 === 0 ? '#9be86a' : '#2c4a30'
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) p.dot(x + dx, y + dy, c)
    p.dot(x, y, '#0b1110')
  }
  mist(p, 98, 24, R.greenSky, 0.42, 12)
  p.lighten(ell(120, 60, 60, 60), (x, y) => 0.16 * (1 - Math.hypot(x - 120, y - 60) / 60))
  return frame(p)
}

function armory() {
  const p = new Picture(W, H)
  p.add({ shape: all, colors: R.coldWall, round: 1, relief: bricks(16, 8), light: -0.24, shadow: 0 })
  window(p, 128, 88, 20, 78, R.goldSky, 1.15)
  p.lighten(poly([[110, 20], [146, 20], [190, 144], [66, 144]]), 0.14).glow(128, 48, 62, '#d69a45', 0.4)
  for (const x of [70, 186]) {
    p.add({ shape: poly([[x - 12, 0], [x + 12, 0], [x + 12, 66], [x + 6, 60], [x, 70], [x - 6, 60], [x - 12, 66]]), colors: C.gold, round: 4, relief: strands(2.6, 4, 22, 5), light: -0.24 })
    p.add({ shape: any(box(x - 1.5, 18, x + 1.5, 46), box(x - 6, 24, x + 6, 27)), colors: C.night, round: 1, flat: 0.5, shadow: 0 })
  }
  for (const x of [98, 158]) column(p, x, 7, C.stone)
  for (const x of [8, 248]) column(p, x, 12, C.stone)
  floor(p, 114, R.coldWall)
  // Those who almost won, on display
  for (const [x, s] of [[44, 1], [212, -1]]) {
    p.add({ shape: any(blob([[x, 62], [x + 8, 66], [x + 8, 78], [x, 84], [x - 8, 78], [x - 8, 66]]), blob([[x, 82], [x + 8, 84], [x + 9, 96], [x + 7, 104], [x - 7, 104], [x - 9, 96], [x - 8, 84]])), colors: C.steel, round: 5, light: -0.12, drop: [4, 3] })
    for (const k of [-1, 1]) p.add({ shape: any(ell(x + k * 11, 87, 5.5, 5), stroke([[x + k * 12, 88, 3], [x + k * 14, 103, 2.4]]), stroke([[x + k * 4, 103, 3.6], [x + k * 5, 121, 3]])), colors: C.steel, round: 4, light: -0.14 })
    p.paint(box(x - 5, 71, x + 5, 73), '#040407').paint(box(x - 0.5, 73, x + 0.5, 80), '#171a24')
    p.add({ shape: any(box(x + s * 18 - 1, 34, x + s * 18 + 1, 122), poly([[x + s * 18 - 4, 36], [x + s * 18 + 4, 36], [x + s * 18, 22]])), colors: C.iron, round: 2, light: 0.1 })
  }
  candle(p, 98, 112, 6, 34)
  candle(p, 158, 112, 6, 34)
  return frame(p)
}

function throne() {
  const p = new Picture(W, H)
  p.add({ shape: all, colors: R.goldSky, flat: 0.16, shadow: 0 })
  p.lighten(all, (x, y) => {
    const a = Math.atan2(y - 50, x - CX), d = Math.hypot(x - CX, y - 50)
    return Math.max(0, 0.85 - d / 130) * (0.55 + 0.45 * Math.max(0, Math.sin(a * 14))) + (noise(x / 20, y / 8, 4) - 0.5) * 0.12
  })
  // The eclipse that chose him
  p.add({ shape: ell(CX, 50, 35, 35), colors: C.gold, round: 4, light: 0.35, shadow: 0 }).add({ shape: ell(CX, 50, 30, 30), colors: R.dark, round: 20, light: -0.1, shadow: 0 }).glow(CX, 50, 74, '#efb24c', 0.45)
  for (const x of [8, 46, 210, 248]) column(p, x, x === 8 || x === 248 ? 13 : 8, C.stone, -10, 112)
  // Stands full of people who bet on him
  for (const [y, size] of [[92, 10], [102, 12]]) {
    p.add({ shape: any(box(0, y, 88, H), box(168, y, W, H)), colors: R.wall, round: 2, light: -0.2 })
    for (let x = 4; x < W; x += size - 1) if (x < 84 || x > 172) {
      const k = noise(x * 2.1, y, 4)
      p.add({ shape: ell(x + k * 3, y - 2 - k * 2, size * 0.34, size * 0.42), colors: k > 0.6 ? R.wood : R.dark, round: 3, light: 0.05, shadow: 0.3 })
    }
  }
  // The stairs and the table of the final
  for (let i = 0; i < 6; i++) p.add({ shape: box(102 - i * 7, 92 + i * 6, 154 + i * 7, H), colors: C.stone, round: 2, light: -0.12 - i * 0.03, relief: (x, y) => noise(x / 4, y / 2, i) * 1.2, shadow: 0.6, drop: [0, 4] })
  p.add({ shape: any(box(116, 60, 140, 92), poly([[112, 62], [116, 34], [121, 60]]), poly([[144, 62], [140, 34], [135, 60]]), poly([[121, 60], [128, 28], [135, 60]])), colors: C.gold, round: 4, light: -0.16 })
  p.add({ shape: box(120, 66, 136, 86), colors: C.blood, round: 3 }).add({ shape: any(box(110, 78, 117, 92), box(139, 78, 146, 92)), colors: C.gold, round: 3, light: -0.1 })
  brazier(p, 92, 112, 44, '#efb24c')
  brazier(p, 164, 112, 44, '#efb24c')
  return frame(p, 0.45)
}

export const SCENES = { casa: home, estrada: road, praca: square, taverna: tavern, escola: school, cemiterio: cemetery, roda: wheelHall, floresta: forest, armas: armory, trono: throne }
