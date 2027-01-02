// The emblem of each hero power: one object on a medallion in the colour of its school (the schools of
// schoolOfPower, soundContext.js), 32 x 32. The object is inked on its own, so that it still reads at 22 px.
import { Picture, ramp } from './engine.mjs'
import { C, any, blob, both, but, ell, noise, poly, skull, stroke } from './faces.mjs'

const M = 16
const SCHOOL = {
  fire: ramp('#1c0604', '#3a0e06', '#6e1e0a', '#b03c10', '#f07018', '#ffc050'),
  ice: ramp('#061220', '#0c2440', '#15406a', '#2878a8', '#58b4e0', '#c8f0ff'),
  lightning: ramp('#0a1024', '#142050', '#22347a', '#3e5cb0', '#6c90e8', '#c0d8ff'),
  holy: ramp('#241604', '#44300a', '#6e4c10', '#a87a1c', '#e0b038', '#fff0b0'),
  nature: ramp('#061004', '#102608', '#1c4210', '#2e6a1e', '#52a434', '#b0e878'),
  shadow: ramp('#0e0418', '#1e0830', '#361054', '#581a88', '#8a34d0', '#e090ff'),
  arcane: ramp('#10081c', '#200e38', '#361a5a', '#54288a', '#8448c4', '#d8a8ff'),
}
const FIRE = ramp('#5a1408', '#a42c10', '#e05a14', '#ffa028', '#ffd860', '#fff8d0')
const ICE = ramp('#1c4a78', '#2e76ac', '#54aad8', '#8cd4f0', '#c8f0ff', '#ffffff')
const GOLD = ramp('#5a3408', '#8c5a10', '#c08a1c', '#eab838', '#ffdc70', '#fff6c0')
const WOOD = ramp('#1c0e08', '#3a1e10', '#5c3018', '#824622', '#a86230', '#cc8a48')
const SHAFT = ramp('#6e4418', '#9a6828', '#c89448', '#ecc47c', '#fff0c8')
const BLADE = ramp('#4a5470', '#7a86a0', '#aab6c8', '#dce4ec', '#ffffff')
const FEATHER = ramp('#7a1018', '#b41c24', '#e43c38', '#ff7c6c', '#ffc0b0')

const SONG = ramp('#3a0c34', '#6a1e60', '#a0389c', '#e070c8', '#ffb0e6', '#fff0fb')

const box = (x1, y1, x2, y2) => (x, y) => x >= x1 && x < x2 && y >= y1 && y < y2
const at = (cx, cy, r, a) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r]
const star = (cx, cy, r1, r2, n = 5, turn = 0) => poly(Array.from({ length: n * 2 }, (_, i) => at(cx, cy, i % 2 ? r2 : r1, turn - Math.PI / 2 + (i * Math.PI) / n)))
const spark = (p, x, y, r, color = '#fff8d0') => p.paint(star(x, y, r, r * 0.28, 4), color)

function arrow(p, [x1, y1], [x2, y2], { shaft = SHAFT, head = BLADE, feather = FEATHER, size = 4, thick = 1.5 } = {}) {
  const a = Math.atan2(y2 - y1, x2 - x1), back = (d, side) => [x2 - Math.cos(a) * d - Math.sin(a) * side, y2 - Math.sin(a) * d + Math.cos(a) * side]
  p.add({ shape: stroke([[x1, y1, thick], [...back(size * 0.7, 0), thick]]), colors: shaft, round: 1.6, light: 0.1, shadow: 0.3 })
  for (const s of [-1, 1]) {
    p.add({ shape: poly([[x1, y1], [x1 - Math.cos(a) * 2.6 - Math.sin(a) * s * 3, y1 - Math.sin(a) * 2.6 + Math.cos(a) * s * 3], [x1 + Math.cos(a) * 4, y1 + Math.sin(a) * 4]]), colors: feather, round: 1.4, light: 0.2, shadow: 0.3 })
  }
  p.add({ shape: poly([[x2, y2], back(size * 1.5, size * 0.85), back(size * 0.9, 0), back(size * 1.5, -size * 0.85)]), colors: head, round: 2, light: 0.22, drop: [1, 1] })
}
const playing = (p, cx, cy, turn, { back = C.night, mark = '#eab838' } = {}) => {
  const c = Math.cos(turn), s = Math.sin(turn), to = (x, y) => [cx + x * c - y * s, cy + x * s + y * c]
  p.add({ shape: poly([to(-5.6, -8), to(5.6, -8), to(5.6, 8), to(-5.6, 8)]), colors: GOLD, round: 2, light: 0.06, drop: [1, 2] })
  p.add({ shape: poly([to(-3.8, -6.2), to(3.8, -6.2), to(3.8, 6.2), to(-3.8, 6.2)]), colors: back, round: 1.4, light: -0.06, shadow: 0 })
  p.paint(poly([to(0, -3.6), to(2.2, 0), to(0, 3.6), to(-2.2, 0)]), mark)
}
/** A note, its head at (x, y). */
const quaver = (p, x, y, k, colors = SONG) => {
  p.add({ shape: poly([[x + 2.4 * k, y - 13 * k], [x + 9 * k, y - 8 * k], [x + 7 * k, y - 4 * k], [x + 7 * k, y - 6.4 * k], [x + 2.4 * k, y - 8.600 * k]]), colors, round: 1.4, light: 0.16 })
  p.add({ shape: any(ell(x, y, 3.5 * k, 2.700 * k), box(x + 1.8 * k, y - 13 * k, x + 3.500 * k, y)), colors, round: 2 * k, light: 0.2, drop: [1, 1] })
}
const helm = (p, cx, cy, k, plume) => {
  p.add({ shape: stroke([[cx + 1 * k, cy - 9 * k, 1.6 * k], [cx + 7 * k, cy - 11 * k, 2.2 * k], [cx + 9 * k, cy - 6 * k, 0.8 * k]]), colors: plume, round: 2.4, light: 0.16 })
  p.add({ shape: any(both(ell(cx, cy, 7 * k, 9 * k), (x, y) => y < cy), box(cx - 7 * k, cy - 0.4, cx + 7 * k, cy + 6.4 * k)), colors: C.steel, round: 5 * k, light: 0.04, drop: [1, 3] })
  p.paint(box(cx - 5 * k, cy - 0.6 * k, cx + 5 * k, cy + 1.2 * k), '#100c14').paint(box(cx - 0.8 * k, cy - 2 * k, cx + 0.8 * k, cy + 6 * k), '#c8a048')
  for (const s of [-1, 1]) for (const d of [2.6, 4.2]) p.speck(cx + s * d * k, cy + 4 * k, '#24202a')
}

export const POWERS = {
  // The twelve every side may choose
  fireblast: ['fire', (p) => {
    p.add({ shape: blob([[3, 3], [12, 8], [13, 4], [18, 11], [26, 14], [29, 21], [26, 27], [20, 30], [13, 27], [11, 20], [5, 18], [11, 15], [6, 10], [10, 11]]), colors: FIRE, round: 6, flat: 0.5, shade: (x, y) => 1.6 - Math.hypot(x - 20, y - 21) / 14 })
    p.add({ shape: ell(20, 21, 6, 6), colors: FIRE, round: 6, light: 0.34, shadow: 0 })
    p.add({ shape: ell(19, 20, 2.6, 2.6), colors: FIRE, flat: 1, shadow: 0 })
  }],
  divine_healing: ['holy', (p) => {
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8; p.add({ shape: stroke([[...at(M, M, 9, a), 0.9], [...at(M, M, 14, a), 0.3]]), colors: GOLD, round: 1, flat: 0.9 }) }
    p.add({ shape: any(box(12.4, 4, 19.6, 28), box(4, 12.4, 28, 19.6)), colors: C.white, round: 4, light: 0.14, drop: [1, 2] })
    p.add({ shape: any(box(14.2, 6, 17.8, 26), box(6, 14.2, 26, 17.8)), colors: ramp('#8a1a1a', '#b82828', '#e04438', '#ff7a60'), round: 2, light: 0.06, shadow: 0 })
  }],
  armor: ['arcane', (p) => {
    p.add({ shape: blob([[7, 4], [12, 4], [16, 8], [20, 4], [25, 4], [29, 9], [25, 13], [24, 25], [16, 30], [8, 25], [7, 13], [3, 9]]), colors: C.steel, round: 7, light: 0.02 })
    p.hair([[16, 9], [16, 29]], '#3a3c4a').hair([[9, 22], [16, 25], [23, 22]], '#3a3c4a')
    p.add({ shape: ell(16, 15, 3.4, 3.8), colors: SCHOOL.arcane, round: 3, light: 0.5 }).speck(15, 14, '#ffffff')
    for (const [x, y] of [[8, 8], [24, 8], [10, 24], [22, 24]]) p.add({ shape: ell(x, y, 1.3, 1.3), colors: GOLD, round: 1.2, light: 0.2, shadow: 0.2 })
  }],
  draw: ['arcane', (p) => {
    p.add({ shape: poly([[2, 20], [14, 17], [16, 19], [18, 17], [30, 20], [30, 29], [18, 27], [16, 29], [14, 27], [2, 29]]), colors: C.leather, round: 2, light: 0.06 })
    for (const s of [-1, 1]) p.add({ shape: poly([[16, 19.6], [16 + s * 3, 17], [16 + s * 12.6, 19], [16 + s * 12.6, 26], [16 + s * 3, 24], [16, 26.6]]), colors: C.bone, round: 2, light: 0.14, shadow: 0.3 })
    for (const s of [-1, 1]) for (const y of [20.6, 22.8]) p.hair([[16 + s * 3.6, y], [16 + s * 11, y + 1.2]], '#8a7a5c')
    playing(p, 16, 10.4, 0.14)
    for (const [x, y] of [[6, 7], [27, 11], [25, 3]]) spark(p, x, y, 2.6, '#e8d0ff')
  }],
  charge: ['arcane', (p) => {
    p.add({ shape: blob([[13, 4], [22, 4], [22, 17], [29, 21], [30, 27], [13, 27], [12, 17]]), colors: C.leather, round: 4, light: 0.06 })
    p.add({ shape: box(12.4, 25.6, 30, 28.6), colors: C.night, round: 1, light: 0.2 })
    p.add({ shape: stroke([[13, 6, 1.2], [22.4, 6, 1.2]]), colors: GOLD, round: 1.2, light: 0.2 })
    for (const [y, x, w] of [[9, 2, 2.2], [13.4, 3.6, 2], [17.6, 6, 1.6]]) p.add({ shape: poly([[16, y + 3], [x, y - 2], [x + 5, y + w], [16, y + 6.4]]), colors: C.white, round: 1.6, light: 0.18, shadow: 0.4 })
    for (const [y, x2] of [[22, 10], [25.4, 9]]) p.path([[2, y], [x2, y]], '#d8c8ff')
  }],
  damage_all: ['lightning', (p) => {
    for (const [x, y, k] of [[8, 14, 0.9], [17, 13, 1.25], [25, 15, 0.8]]) p.add({ shape: poly([[x + 2 * k, y], [x - 4 * k, y + 9 * k], [x - 0.6 * k, y + 9 * k], [x - 2 * k, y + 16 * k], [x + 4.6 * k, y + 6 * k], [x + 1.4 * k, y + 6 * k], [x + 4.4 * k, y]]), colors: GOLD, round: 2, light: 0.24 })
    p.add({ shape: any(ell(9, 11, 6.4, 5), ell(16, 8, 7.4, 6.4), ell(23.4, 11, 6, 5), box(8, 11, 24, 16)), colors: ramp('#1c2038', '#323a5c', '#4c5880', '#6c7ca8', '#98acd0'), round: 5, light: 0.06, drop: [1, 3] })
  }],
  mana_boost: ['arcane', (p) => {
    const gem = ramp('#12205c', '#2038a0', '#3064d8', '#54a0ff', '#a8d8ff', '#f0fbff')
    for (const [x, top, w, lean] of [[9, 12, 4, -2], [23, 14, 3.6, 2], [15.4, 3, 5.4, 0]]) {
      p.add({ shape: poly([[x + lean, top], [x + w, top + 7], [x + w * 0.7, 29], [x - w * 0.7, 29], [x - w, top + 7]]), colors: gem, round: 3, light: 0.1, drop: [1, 3] })
      p.hair([[x + lean, top + 1], [x, top + 9], [x, 28]], '#c8e8ff')
    }
    p.add({ shape: any(box(23.6, 3, 26.4, 13), box(20, 6.6, 30, 9.4)), colors: C.white, round: 1.6, light: 0.2 })
  }],
  resurrect: ['holy', (p) => {
    for (let i = 0; i < 7; i++) { const a = Math.PI * (1.14 + i * 0.12); p.add({ shape: stroke([[...at(16, 20, 10, a), 0.8], [...at(16, 20, 17, a), 0.25]]), colors: GOLD, round: 1, flat: 0.95 }) }
    p.add({ shape: stroke([[16, 28, 3.6], [16, 18, 2.6]]), colors: C.corpse, round: 3, light: 0.08 })
    p.add({ shape: ell(16, 15.6, 4.4, 4), colors: C.corpse, round: 3.4, light: 0.12 })
    for (const [x1, x2, y2] of [[13, 10.6, 7.6], [15.2, 14.4, 5], [17.6, 18.6, 5.4], [19.4, 22.4, 8.4]]) p.add({ shape: stroke([[x1, 13.6, 1.3], [x2, y2, 0.9]]), colors: C.corpse, round: 1.4, light: 0.18, shadow: 0.5 })
    p.add({ shape: stroke([[12.4, 17, 1.4], [8, 13.6, 0.9]]), colors: C.corpse, round: 1.4, light: 0.06 })
    p.add({ shape: blob([[3, 30], [7, 25], [13, 26], [18, 24], [25, 26], [29, 30]]), colors: WOOD, round: 3, light: -0.04, relief: (x, y) => noise(x, y, 4) * 2 })
  }],
  storage: ['arcane', (p) => {
    p.add({ shape: blob([[4, 12], [6, 5], [16, 2.6], [26, 5], [28, 12]]), colors: WOOD, round: 4, light: 0.1 })
    const gem = ramp('#1c1070', '#3428b8', '#6048f0', '#a088ff', '#e0d0ff')
    for (const [x, y, r] of [[10, 13, 3.4], [21, 12.4, 3.8], [15.6, 10, 4.4]]) p.add({ shape: poly([[x, y - r * 1.4], [x + r, y], [x, y + r], [x - r, y]]), colors: gem, round: 2.4, light: 0.2, drop: [1, 2] })
    p.add({ shape: box(3, 15, 29, 28), colors: WOOD, round: 3, light: 0.02, relief: (x) => (x % 5 < 0.8 ? -1.2 : 0), drop: [1, 3] })
    for (const x of [6.4, 25.6]) p.add({ shape: box(x - 1.3, 15, x + 1.3, 28), colors: GOLD, round: 1, light: 0.06, shadow: 0.3 })
    p.add({ shape: box(3, 14, 29, 17.4), colors: GOLD, round: 1.4, light: 0.14 })
    p.add({ shape: ell(16, 19.6, 2.6, 2.8), colors: GOLD, round: 2, light: 0.2 }).paint(box(15.4, 19, 16.6, 22), '#1c0e08')
  }],
  call: ['arcane', (p) => {
    p.add({ shape: stroke([[8, 30, 1.2], [8, 3, 1.2]]), colors: WOOD, round: 1.4, light: 0.2 })
    p.add({ shape: poly([[9, 4], [25, 4], [21, 9.6], [25, 15], [9, 15]]), colors: C.blood, round: 3, light: 0.14, relief: (x) => Math.sin(x * 0.7) * 1.4 })
    p.add({ shape: star(15.4, 9.4, 4, 1.8), colors: GOLD, round: 1.4, light: 0.2, shadow: 0.2 })
    p.add({ shape: ell(8, 2.6, 2, 2), colors: GOLD, round: 1.6, light: 0.2 })
    p.add({ shape: poly([[29, 14], [30, 18], [17, 29], [14.6, 26.6]]), colors: C.steel, round: 2, light: 0.2, drop: [1, 1] })
    p.add({ shape: stroke([[11.6, 24, 1.4], [18.4, 31, 1.4]]), colors: GOLD, round: 1.4, light: 0.14 })
    p.add({ shape: stroke([[14.6, 28, 1.3], [11.4, 30.6, 1.3]]), colors: C.leather, round: 1.4, light: 0.1 })
  }],
  siphon: ['shadow', (p) => {
    for (let i = 0; i < 40; i++) { const a = i * 0.34 + 0.6, r = 15 - i * 0.26; p.add({ shape: ell(...at(16, 16.6, r, a), 0.5 + i * 0.024, 0.5 + i * 0.024), colors: ramp('#4e1480', '#8a34d0', '#c478ff', '#f4d0ff'), flat: 0.3 + i * 0.018, shadow: 0 }) }
    p.add({ shape: blob([[16, 4], [20.4, 13], [23.4, 19.6], [21, 25.4], [16, 27.4], [11, 25.4], [8.6, 19.6], [11.6, 13]]), colors: ramp('#3a0610', '#7a0c1c', '#b81c2c', '#ee4444', '#ff9878'), round: 7, light: 0.06 })
    p.paint(ell(13, 18.6, 1.6, 2.6), '#ffc8b8')
  }],
  empower: ['holy', (p) => {
    for (const y of [17, 23]) p.add({ shape: poly([[4, y + 6], [16, y - 2], [28, y + 6], [28, y + 10], [16, y + 2], [4, y + 10]]), colors: GOLD, round: 2, light: 0.14, drop: [1, 1] })
    p.add({ shape: poly([[16, 1], [19.4, 6], [19, 19], [13, 19], [12.6, 6]]), colors: C.steel, round: 2.6, light: 0.22, drop: [1, 3] })
    p.hair([[16, 3], [16, 18]], '#ffffff')
    p.add({ shape: stroke([[9, 19, 1.6], [23, 19, 1.6]]), colors: GOLD, round: 1.6, light: 0.24 })
    p.add({ shape: stroke([[16, 20, 1.4], [16, 25, 1.4]]), colors: C.leather, round: 1.4, light: 0.14 })
    p.add({ shape: ell(16, 27, 2.2, 2.2), colors: GOLD, round: 2, light: 0.2 })
  }],

  // Sir Godofredo
  hero_warrior: ['arcane', (p) => {
    // The handle of the pot, out to the side
    p.add({ shape: stroke([[22, 18.6, 2], [28.6, 15.4, 1.6]]), colors: C.iron, round: 2.2, light: 0.34 })
    p.add({ shape: but(ell(29, 15, 2.9, 2.9), ell(29, 15, 1.1, 1.1)), colors: C.iron, round: 1.4, light: 0.36 })
    // Upside down on the head: the flat bottom on top
    p.add({ shape: blob([[6.6, 23], [7, 12], [9, 8], [15, 7], [21, 8], [23.4, 12], [24, 23]]), colors: C.iron, round: 6, light: 0.24, drop: [1, 3] })
    p.add({ shape: ell(15.2, 8.8, 7, 2), colors: C.iron, round: 2, light: 0.42, shadow: 0.3 })
    p.add({ shape: stroke([[4.6, 23, 2], [26, 23, 2]]), colors: C.iron, round: 2.2, light: 0.4 })
    for (const x of [9.6, 20.8]) p.add({ shape: ell(x, 19.8, 1.2, 1.2), colors: C.steel, round: 1, light: 0.3, shadow: 0.3 })
    // The dent of a thousand diplomatic headbutts
    p.path([[10, 12.6], [13, 14.4], [12.6, 17]], '#20222c').path([[11, 12.4], [14.2, 14.2], [13.8, 17]], '#aab4c4')
    for (const [x1, x2] of [[7.6, 11], [22.8, 20]]) p.add({ shape: stroke([[x1, 24.6, 1], [x2, 29.6, 1]]), colors: C.leather, round: 1, light: 0.24 })
    spark(p, 6.4, 7.4, 6, '#ffe694')
    spark(p, 6.4, 7.4, 2.8, '#ffffff')
  }],
  hero_warrior_cry: ['arcane', (p) => {
    for (const s of [-1, 1]) for (const r of [11, 14.6]) p.path(Array.from({ length: 7 }, (_, i) => at(16, 16, r, (s > 0 ? 0 : Math.PI) + (i - 3) * 0.17)), r > 12 ? '#c8a8f0' : '#ffffff')
    const beard = ramp('#3a0c06', '#6e1c0a', '#a83410', '#d85a1c', '#f48a34')
    p.add({ shape: blob([[7, 12], [16, 8], [25, 12], [24, 22], [20, 27], [16, 31], [12, 27], [8, 22]]), colors: beard, round: 6, light: 0.04, relief: (x, y) => noise(x / 1.4, y / 4, 3) * 2 })
    p.add({ shape: ell(16, 17, 5.6, 6), colors: C.blood, round: 2, light: -0.3, shadow: 0 }).paint(ell(16, 17.4, 4.6, 5), '#220408')
    p.paint(box(12.6, 12.4, 19.4, 14.4), '#f0e6c8').paint(ell(16, 20.6, 3, 1.8), '#c03a48')
    for (const s of [-1, 1]) p.add({ shape: stroke([[16, 11, 2], [16 + s * 6, 11.4, 2.2], [16 + s * 10, 15, 0.7]]), colors: beard, round: 2.4, light: 0.2, drop: [1, 1] })
    p.add({ shape: ell(16, 8, 3, 2.8), colors: C.tan, round: 2.6, light: 0.06 })
  }],
  hero_warrior_avalanche: ['lightning', (p) => {
    for (const [x, y, k] of [[7, 17, 0.8], [25, 20, 0.86], [16, 25, 1.1]]) {
      p.add({ shape: poly([[x - 2.6 * k, y - 12 * k], [x + 2.6 * k, y - 12 * k], [x + 2.6 * k, y], [x, y + 5 * k], [x - 2.6 * k, y]]), colors: C.steel, round: 2.4, light: 0.2, drop: [1, 2] })
      p.hair([[x, y - 11 * k], [x, y + 1 * k]], '#ffffff')
      p.add({ shape: stroke([[x - 5 * k, y - 12.6 * k, 1.4], [x + 5 * k, y - 12.6 * k, 1.4]]), colors: GOLD, round: 1.4, light: 0.2 })
      p.add({ shape: stroke([[x, y - 13 * k, 1.2], [x, y - 17 * k, 1.2]]), colors: C.leather, round: 1.2, light: 0.2 })
      for (const d of [-3, 3]) p.path([[x + d, y - 20 * k], [x + d, y - 16 * k]], '#c0d8ff')
    }
  }],
  hero_warrior_headsman: ['arcane', (p) => {
    p.add({ shape: any(box(5, 22, 25, 30), ell(15, 22, 10, 3)), colors: WOOD, round: 4, light: -0.04, relief: (x) => (x % 4 < 0.8 ? -1.2 : 0) })
    p.add({ shape: ell(15, 22, 9, 2.4), colors: WOOD, round: 1.6, light: 0.18, shadow: 0 }).hair([[9, 22], [21, 22]], '#4a2614')
    p.add({ shape: stroke([[28, 2, 1.8], [15, 19, 1.8]]), colors: C.leather, round: 2, light: 0.16, drop: [1, 1] })
    p.add({ shape: blob([[20, 5], [15, 4], [7, 9], [4, 17], [8, 23], [14, 22], [13, 18], [17, 14], [22, 13]]), colors: C.steel, round: 3.6, light: 0.14, drop: [1, 3] })
    p.path([[6.4, 16], [8.4, 10.6], [14, 6]], '#ffffff')
    p.paint(ell(9, 21, 2.6, 1.4), '#a3222c').paint(ell(7.6, 24.6, 1, 1.6), '#a3222c')
  }],
  hero_warrior_shout: ['fire', (p) => {
    p.add({ shape: box(17, 3, 30, 29), colors: C.stone, round: 2, light: 0.14, relief: (x, y) => ((y % 6.4) < 1 || ((x + Math.floor(y / 6.4) * 4) % 8) < 1 ? -2 : 0) })
    p.path([[24, 3], [21, 10], [25, 15], [19, 19], [23, 24], [21, 29]], '#ffd860').path([[25, 3], [22, 10], [26, 15]], '#ff7a20')
    for (const [x, y] of [[14, 6], [13, 25], [16, 20]]) p.add({ shape: poly([[x, y - 2], [x + 2.4, y], [x, y + 2.4], [x - 2, y]]), colors: C.stone, round: 1.4, light: 0.2 })
    for (const [r, c] of [[5, '#fff8d0'], [9, '#ffd860'], [13, '#ff9a28']]) p.path(Array.from({ length: 7 }, (_, i) => at(2, 16, r, (i - 3) * 0.3)), c).path(Array.from({ length: 7 }, (_, i) => at(3, 16, r, (i - 3) * 0.3)), c)
  }],
  hero_warrior_guard: ['arcane', (p) => {
    helm(p, 21, 14, 1, C.blood)
    helm(p, 10.6, 21, 1, C.blood)
  }],
  hero_warrior_line: ['holy', (p) => {
    for (const x of [7, 16, 25]) p.add({ shape: stroke([[x + 3, 30, 0.8], [x + 3, 4, 0.8]]), colors: WOOD, round: 1, light: 0.3 }).add({ shape: poly([[x + 3, 1], [x + 5.2, 6], [x + 0.8, 6]]), colors: C.steel, round: 1.2, light: 0.3 })
    for (const [x, y] of [[6.6, 9], [25.4, 9], [16, 11]]) {
      p.add({ shape: blob([[x - 6, y], [x, y - 2], [x + 6, y], [x + 6, y + 14], [x, y + 20], [x - 6, y + 14]]), colors: C.steel, round: 3, light: 0.08, drop: [1, 3] })
      p.add({ shape: blob([[x - 4.2, y + 1.8], [x, y + 0.4], [x + 4.2, y + 1.8], [x + 4.2, y + 13], [x, y + 17], [x - 4.2, y + 13]]), colors: C.blue, round: 3, light: 0.04, shadow: 0 })
      p.add({ shape: any(box(x - 1, y + 3, x + 1, y + 14), box(x - 3.4, y + 6.4, x + 3.4, y + 8.4)), colors: GOLD, round: 1, light: 0.1, shadow: 0 })
    }
  }],
  hero_warrior_banner: ['arcane', (p) => {
    p.add({ shape: stroke([[5, 4, 1.4], [27, 4, 1.4]]), colors: WOOD, round: 1.4, light: 0.24 })
    for (const x of [4.6, 27.4]) p.add({ shape: ell(x, 4, 2, 2), colors: GOLD, round: 1.8, light: 0.2 })
    p.add({ shape: poly([[7, 5], [25, 5], [25, 30], [20.4, 26], [16, 30], [11.6, 26], [7, 30]]), colors: C.blood, round: 4, light: 0.14, relief: (x) => Math.sin(x * 0.66) * 1.6 })
    p.add({ shape: poly([[9.4, 20], [9, 10], [12.8, 14.6], [16, 8.6], [19.2, 14.6], [23, 10], [22.6, 20]]), colors: GOLD, round: 2, light: 0.2, drop: [1, 2] })
    for (const x of [12, 16, 20]) p.paint(ell(x, 17.6, 1.1, 1.1), x === 16 ? '#c03a3a' : '#2a5a9a')
  }],
  hero_warrior_march: ['arcane', (p) => {
    p.add({ shape: blob([[6, 8], [15, 8], [15, 19], [23, 22], [24, 29], [6, 29], [5, 19]]), colors: C.leather, round: 4, light: 0.12 })
    p.add({ shape: box(5.4, 27.6, 24, 30.4), colors: C.iron, round: 1, light: 0.14 })
    p.add({ shape: stroke([[5.4, 10, 1.4], [15.4, 10, 1.4]]), colors: C.iron, round: 1.2, light: 0.3 })
    for (const y of [15, 18.6]) p.add({ shape: stroke([[5.6, y, 0.8], [14.6, y, 0.8]]), colors: C.iron, round: 1, light: 0.24, shadow: 0.2 })
    p.add({ shape: poly([[24, 1], [15.4, 14], [21, 14], [18, 24], [30, 9], [23.6, 9], [28, 1]]), colors: GOLD, round: 2.4, light: 0.26, drop: [1, 3] })
  }],
  hero_warrior_spoils: ['arcane', (p) => {
    playing(p, 10.6, 12, -0.32, { back: C.blood })
    playing(p, 21, 11, 0.3)
    for (const [x, y] of [[9, 28.4], [16, 29], [23, 28], [12.4, 25], [19.6, 24.6], [16, 21.4]]) p.add({ shape: ell(x, y, 5, 2.8), colors: GOLD, round: 2, light: 0.1, drop: [1, 2] }).hair([[x - 2, y], [x + 2, y]], '#8c5a10')
  }],
  hero_warrior_reserves: ['holy', (p) => {
    p.add({ shape: blob([[5, 10], [16, 8.4], [27, 10], [28.4, 19], [27, 28], [16, 29.6], [5, 28], [3.6, 19]]), colors: WOOD, round: 9, light: 0.04, relief: (x) => (x % 4.4 < 0.8 ? -1.4 : 0) })
    for (const y of [12.6, 25]) p.add({ shape: stroke([[4.4, y, 1.2], [16, y + 1, 1.2], [27.6, y, 1.2]]), colors: C.iron, round: 1.4, light: 0.3, shadow: 0.3 })
    p.add({ shape: ell(16, 18.8, 5.6, 5.6), colors: C.white, round: 3, light: 0.06 })
    p.add({ shape: any(box(14.6, 14.6, 17.4, 23), box(11.8, 17.4, 20.2, 20.2)), colors: C.blood, round: 1.4, light: 0.24, shadow: 0 })
    p.add({ shape: any(ell(10, 8, 3.6, 3), ell(15, 6, 4.4, 3.8), ell(21, 7.4, 4, 3.2), stroke([[23, 8, 1.4], [23.6, 13, 0.9]])), colors: C.white, round: 3, light: 0.2, drop: [1, 1] })
  }],

  // Zebedelfo
  hero_mage: ['lightning', (p) => {
    const hat = ramp('#160c28', '#2e1a50', '#4c2c80', '#7048b0', '#9c70d8')
    // Zebedelfo, mid-sneeze
    p.add({ shape: ell(10.4, 17, 6.6, 7), colors: C.pale, round: 6, light: 0.04 })
    p.add({ shape: blob([[13, 13.4], [17.6, 15], [20.6, 18.6], [18.4, 20.6], [13.6, 20]]), colors: C.pale, round: 3, light: 0.14, drop: [1, 2] })
    p.path([[10.6, 14.4], [12.8, 16.2], [15, 14.2]], '#1a0c0a').path([[9.4, 12.8], [15.6, 12.4]], '#f4f4fa')
    p.paint(ell(18.6, 19.4, 1, 0.8), '#3a1408')
    p.add({ shape: blob([[5, 20], [10, 22], [15, 21], [17, 24], [13, 26], [12.6, 30.4], [9, 26.4], [4.6, 24]]), colors: C.white, round: 3, light: 0.08, relief: (x, y) => noise(x / 1.2, y / 3, 5) * 2, drop: [1, 2] })
    p.paint(ell(12.4, 29.4, 1.2, 1.2), '#ff8a20').glow(12.4, 29.4, 4, '#ff7a10', 0.7)
    p.add({ shape: blob([[4.6, 10], [8, 3.6], [13, 1], [18.6, 2.6], [14.4, 4], [14.8, 7], [16.8, 10]]), colors: hat, round: 4, light: 0.08 })
    p.add({ shape: stroke([[2.6, 10.6, 1.4], [18.6, 9.6, 1.4]]), colors: hat, round: 1.6, light: 0.2 })
    spark(p, 9.6, 6.2, 2, '#ffe488')
    // The sneeze
    p.add({ shape: poly([[21, 20.6], [30.4, 12.6], [27.8, 19], [31.4, 21], [28, 24], [29.6, 29], [22.6, 24]]), colors: SCHOOL.lightning, round: 2, light: 0.34, shadow: 0 })
    for (const [x, y, r] of [[25.6, 9.6, 2.6], [23, 29, 2.2], [29.6, 7, 1.6]]) spark(p, x, y, r, '#e8f4ff')
    for (const [x, y] of [[23.6, 17], [26, 27], [29.6, 16]]) p.paint(ell(x, y, 1, 1), '#ffffff')
  }],
  hero_mage_frost: ['ice', (p) => {
    p.add({ shape: stroke([[3, 30, 1.6], [19, 14, 2.4]]), colors: ICE, round: 2.4, light: 0.02 })
    p.add({ shape: poly([[30, 1], [27, 13], [19.6, 19], [13, 12.4], [19, 5]]), colors: ICE, round: 4, light: 0.16, drop: [1, 2] })
    p.hair([[28.6, 3], [18, 14]], '#ffffff')
    for (const [a, b, c] of [[[12, 17], [6, 14], [13, 21]], [[18, 22], [21, 28], [15, 21]], [[9, 22], [4, 20], [9, 25]]]) p.add({ shape: poly([a, b, c]), colors: ICE, round: 1.4, light: 0.24 })
    for (const [x, y, r] of [[7, 7, 2.6], [27, 24, 2], [13, 29, 1.6]]) spark(p, x, y, r, '#f0fbff')
  }],
  hero_mage_meteor: ['lightning', (p) => {
    for (const [pts, c] of [[[[2, 2], [22, 13], [13, 22]], '#3e5cb0'], [[[5, 7], [22, 14], [15, 21]], '#6c90e8'], [[[11, 6], [22, 13], [13, 22]], '#3e5cb0'], [[[10, 11], [21, 15], [16, 20]], '#c0d8ff']]) p.paint(poly(pts), c)
    const rock = [[14, 19], [18, 13], [25, 14], [30, 19], [28, 27], [21, 30], [15, 26]]
    p.add({ shape: poly(rock), colors: ramp('#120c14', '#2a2030', '#463848', '#6a5660', '#8c7478'), round: 6, light: 0.06, relief: (x, y) => noise(x / 2, y / 2, 7) * 3, drop: [1, 2] })
    p.path([[18, 19], [22, 22], [21, 27]], '#a8d0ff').path([[22, 22], [27, 21]], '#a8d0ff')
    for (const [x, y] of [[6, 16], [17, 5], [3, 11]]) spark(p, x, y, 2.4, '#ffffff')
  }],
  hero_mage_sunray: ['fire', (p) => {
    p.add({ shape: poly([[10, 6], [15, 4], [30, 24], [22, 30]]), colors: FIRE, flat: 0.78, shadow: 0 })
    p.add({ shape: poly([[11.4, 8], [13.6, 7], [27.6, 26], [24.4, 28.4]]), colors: FIRE, flat: 1, shadow: 0 })
    p.add({ shape: star(9.4, 9.4, 9.4, 5.4, 9), colors: GOLD, round: 3, light: 0.14, drop: [1, 1] })
    p.add({ shape: ell(9.4, 9.4, 5, 5), colors: FIRE, round: 5, light: 0.3, shadow: 0 })
    spark(p, 26, 27, 5, '#ffe694')
  }],
  hero_mage_firerain: ['lightning', (p) => {
    for (const [x, y, k] of [[8, 22, 1], [17, 27, 1.1], [26, 21, 0.95]]) {
      p.add({ shape: blob([[x + 3 * k, y - 9 * k], [x + 2.4 * k, y - 2 * k], [x + 3.6 * k, y + 1 * k], [x, y + 3.6 * k], [x - 3.6 * k, y + 1 * k], [x - 1.6 * k, y - 3 * k]]), colors: FIRE, round: 3 * k, light: 0.14 })
      p.paint(ell(x, y + 0.6, 1.6 * k, 1.6 * k), '#fff8d0')
    }
    p.add({ shape: any(ell(8, 9, 6, 5), ell(16, 6.4, 7.4, 6), ell(24, 9, 6, 5), box(7, 9, 25, 14)), colors: ramp('#241018', '#44202a', '#643440', '#8a4c50', '#b46e60'), round: 5, light: 0.04, drop: [1, 3] })
  }],
  hero_mage_servants: ['arcane', (p) => {
    p.add({ shape: but(ell(16, 25, 15, 6), ell(16, 25, 12.4, 4.4)), colors: SCHOOL.arcane, round: 1.6, light: 0.45 })
    p.paint(but(ell(16, 25, 9, 3), ell(16, 25, 8, 2.4)), '#d8a8ff')
    for (const [x, y] of [[9, 12], [22.6, 9]]) {
      p.add({ shape: blob([[x, y - 8], [x + 5.4, y - 2], [x + 4.6, y + 3], [x + 7, y + 14], [x, y + 11.6], [x - 7, y + 14], [x - 4.6, y + 3], [x - 5.4, y - 2]]), colors: ramp('#160c28', '#2e1a50', '#4c2c80', '#7048b0', '#9c70d8'), round: 5, light: 0.06, drop: [1, 3] })
      p.add({ shape: ell(x, y + 0.4, 3.2, 3.4), colors: C.black, flat: 0.1, shadow: 0 })
      for (const s of [-1.3, 1.3]) p.paint(ell(x + s, y + 0.4, 0.8, 0.9), '#f4e0ff')
    }
  }],
  hero_mage_blessing: ['arcane', (p) => {
    p.add({ shape: any(blob([[6, 11], [26, 11], [24, 19], [16, 23], [8, 19]]), box(14, 21, 18, 27), ell(16, 28.4, 8, 2.8)), colors: GOLD, round: 4, light: 0.04 })
    p.add({ shape: ell(16, 11.6, 10, 2.6), colors: GOLD, round: 2, light: 0.16, shadow: 0 }).paint(ell(16, 11.6, 8, 1.6), '#b880ff')
    p.paint(ell(16, 17, 2, 2.2), '#8448c4').speck(15, 16, '#ffffff')
    for (const [x, y, r] of [[16, 4, 3.8], [7, 6, 2.6], [25.4, 5, 2.8]]) spark(p, x, y, r, '#f4e0ff')
  }],
  hero_mage_aegis: ['holy', (p) => {
    p.add({ shape: ell(16, 16, 14, 14), colors: GOLD, round: 4, light: 0 })
    p.add({ shape: ell(16, 16, 10.6, 10.6), colors: SCHOOL.arcane, round: 7, light: 0.1, shadow: 0.5 })
    p.add({ shape: blob([[7.6, 16], [16, 10], [24.4, 16], [16, 22]]), colors: C.white, round: 3, light: 0.14 })
    p.add({ shape: ell(16, 16, 3.6, 3.6), colors: SCHOOL.arcane, round: 3, light: 0.4 }).paint(ell(16, 16, 1.4, 1.8), '#0a0410').speck(14.8, 14.8, '#ffffff')
    for (let i = 0; i < 6; i++) p.add({ shape: ell(...at(16, 16, 12.4, (i * Math.PI) / 3), 1.3, 1.3), colors: C.iron, round: 1.2, light: 0.36, shadow: 0 })
  }],
  hero_mage_prism: ['fire', (p) => {
    p.paint(poly([[0, 17], [13, 16], [13, 19], [0, 20]]), '#fff8d0')
    for (const [pts, c] of [[[[18, 14], [32, 4], [32, 10]], '#ff5a3a'], [[[19, 17], [32, 13], [32, 19]], '#ffc040'], [[[19, 20], [32, 22], [32, 28]], '#a060ff']]) p.paint(poly(pts), c)
    p.add({ shape: poly([[15, 3], [25, 27], [5, 27]]), colors: ICE, round: 3, light: 0.1, drop: [1, 2] })
    p.hair([[15, 5], [15, 20], [7, 26]], '#ffffff').hair([[15, 20], [23, 26]], '#1c4a78')
  }],
  hero_mage_winter: ['ice', (p) => {
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + Math.PI / 6
      p.add({ shape: stroke([[16, 16, 1.8], [...at(16, 16, 14, a), 1]]), colors: ICE, round: 1.8, light: 0.24, shadow: 0.2 })
      for (const s of [-1, 1]) p.add({ shape: stroke([[...at(16, 16, 8, a), 1], [...at(...at(16, 16, 8, a), 5, a + s * 0.8), 0.6]]), colors: ICE, round: 1.2, light: 0.3, shadow: 0 })
    }
    p.add({ shape: star(16, 16, 5.4, 4, 6, Math.PI / 6), colors: ICE, round: 3, light: 0.3 }).paint(ell(16, 16, 1.6, 1.6), '#ffffff')
  }],
  hero_mage_flux: ['arcane', (p) => {
    for (let i = 0; i < 30; i++) { const a = i * 0.24; p.add({ shape: ell(...at(16, 16, 13.4, a + 3.6), 0.4 + i * 0.034, 0.4 + i * 0.034), colors: SCHOOL.arcane, flat: 0.55 + i * 0.014, shadow: 0 }) }
    playing(p, 11.6, 17, -0.5)
    playing(p, 20.6, 14.6, 0.34, { back: C.violet, mark: '#f4e0ff' })
    spark(p, 27, 5, 3, '#f4e0ff')
  }],

  // Dom Robinaldo
  hero_archer: ['arcane', (p) => {
    arrow(p, [3.6, 21], [23, 2.6], { size: 6, thick: 1.8 })
    arrow(p, [11, 28.4], [29.4, 9.6], { size: 6, thick: 1.8 })
  }],
  hero_archer_pierce: ['arcane', (p) => {
    p.add({ shape: blob([[16, 3], [27, 7], [26, 19], [16, 29], [6, 19], [5, 7]]), colors: C.steel, round: 4, light: 0.04 })
    p.add({ shape: blob([[16, 6], [24, 9], [23.4, 18], [16, 25.6], [8.6, 18], [8, 9]]), colors: C.blue, round: 5, shadow: 0 })
    p.paint(ell(16, 15.6, 3.2, 3), '#0c0a14')
    for (const [x, y] of [[9, 8], [24, 22], [8, 20]]) p.path([[16, 15.6], [x, y]], '#0c0a14')
    arrow(p, [3, 29], [30, 3], { size: 6.6, thick: 1.8 })
  }],
  hero_archer_volley: ['arcane', (p) => {
    for (const [x, y, k] of [[6, 24, 0.9], [15, 28.6, 1.05], [24.6, 25, 0.95]]) arrow(p, [x + 6 * k, y - 21 * k], [x, y], { size: 5.4, thick: 1.6 })
  }],
  hero_archer_fate: ['shadow', (p) => {
    p.add({ shape: ell(16, 17, 13.4, 13.4), colors: C.white, round: 3, light: -0.04 })
    p.add({ shape: ell(16, 17, 10, 10), colors: C.blood, round: 3, light: 0.06, shadow: 0.3 })
    p.add({ shape: ell(16, 17, 6.6, 6.6), colors: C.white, round: 3, light: -0.04, shadow: 0.3 })
    skull(p, { cx: 16, cy: 17, scale: 0.3, jaw: false, lights: '#c060ff', cracks: false })
    arrow(p, [29, 3], [19, 14], { size: 5, feather: C.violet })
  }],
  hero_archer_bloodarrow: ['shadow', (p) => {
    arrow(p, [4, 4], [25, 24], { size: 8, thick: 1.8, head: ramp('#7a0c1c', '#b81c2c', '#ee4444', '#ff9878', '#ffe0d0'), feather: C.night })
    for (const [x, y, k] of [[27, 29, 0.36], [20, 28.6, 0.28], [29, 19, 0.24]]) p.add({ shape: blob([[x, y - 9 * k], [x + 5 * k, y + 1 * k], [x, y + 6 * k], [x - 5 * k, y + 1 * k]]), colors: ramp('#5a0814', '#a01824', '#e03838', '#ff8870'), round: 2, light: 0.2 })
  }],
  hero_archer_pack: ['arcane', (p) => {
    const wolf = (cx, cy, d, coat) => {
      for (const s of [-1, 1]) p.add({ shape: poly([[cx + s * 2, cy - 5], [cx + s * 7, cy - 11], [cx + s * 6.4, cy - 2]]), colors: coat, round: 1.8, light: 0.1 })
      p.add({ shape: blob([[cx - 6.6, cy - 5], [cx, cy - 7], [cx + 6.6, cy - 5], [cx + 7.6, cy + 1], [cx + 3, cy + 5], [cx, cy + 9], [cx - 3, cy + 5], [cx - 7.6, cy + 1]]), colors: coat, round: 5, light: 0.04, drop: [1, 3], relief: (x, y) => noise(x, y / 2, 9) })
      p.add({ shape: blob([[cx - 2.6, cy + 1], [cx + 2.6, cy + 1], [cx + 1.6, cy + 7], [cx, cy + 8.6], [cx - 1.6, cy + 7]]), colors: C.white, round: 2, light: -0.06, shadow: 0.2 })
      p.paint(ell(cx, cy + 7.4, 1.6, 1.2), '#100a0c')
      for (const s of [-1, 1]) p.paint(ell(cx + s * 3, cy - 1.4, 1.5, 0.9), '#ffc830').speck(cx + s * 3, cy - 1.4, '#100a0c').hair([[cx + s * 1, cy - 2], [cx + s * 5, cy - 3.6]], '#140e12')
    }
    wolf(21.6, 12, 1, ramp('#141018', '#2c2630', '#48404a', '#6a6068', '#90868a'))
    wolf(10.6, 20, -1, ramp('#1c1214', '#3a2a26', '#5c443a', '#846654', '#ac8c74'))
  }],
  hero_archer_aim: ['arcane', (p) => {
    p.add({ shape: blob([[2, 16], [9, 9.4], [16, 7.6], [23, 9.4], [30, 16], [23, 22.6], [16, 24.4], [9, 22.6]]), colors: C.bone, round: 6, light: 0.1 })
    p.add({ shape: ell(16, 16, 7, 7), colors: C.moss, round: 4, light: 0.3, shadow: 0.3 }).paint(ell(16, 16, 3, 4), '#08060a').paint(ell(13.6, 13.4, 1.4, 1.4), '#ffffff')
    for (const [a, b] of [[[16, 1], [16, 8]], [[16, 24], [16, 31]], [[1, 16], [8, 16]], [[24, 16], [31, 16]]]) p.add({ shape: stroke([[...a, 1.1], [...b, 1.1]]), colors: C.blood, round: 1.2, light: 0.3, shadow: 0.2 })
    p.path(Array.from({ length: 25 }, (_, i) => at(16, 16, 12, (i * Math.PI) / 12)), '#c03a3a')
  }],
  hero_archer_shelter: ['holy', (p) => {
    p.add({ shape: poly([[16, 10], [29, 29], [3, 29]]), colors: C.tan, round: 4, light: 0.1, drop: [1, 2] })
    p.add({ shape: poly([[16, 17], [21, 29], [11, 29]]), colors: C.black, flat: 0.1, shadow: 0 })
    p.paint(ell(16, 25.6, 1.6, 2), '#ffb030').glow(16, 25.6, 5, '#ff8a20', 0.5)
    p.hair([[16, 10.6], [6, 28]], '#2a140c').hair([[16, 10.6], [26, 28]], '#2a140c')
    for (const [x, y, r] of [[5, 8, 4.6], [11, 4.6, 5], [18, 4, 5.4], [25, 6.4, 5], [28, 11, 3.4], [3.4, 14, 3]]) p.add({ shape: ell(x, y, r, r * 0.86), colors: C.moss, round: 3, light: 0.1, drop: [1, 3], relief: (a, b) => noise(a / 1.3, b / 1.3, x) * 3 })
  }],
  hero_archer_trap: ['ice', (p) => {
    p.add({ shape: ell(16, 22, 13.4, 6.4), colors: C.iron, round: 3, light: 0.16 })
    p.add({ shape: ell(16, 22, 9.4, 3.8), colors: C.black, flat: 0.16, shadow: 0 })
    p.add({ shape: ell(16, 22, 3.6, 1.6), colors: ICE, round: 1.6, light: 0.1, shadow: 0 })
    for (const s of [-1, 1]) {
      const jaw = [[16 + s * 13, 22], [16 + s * 12.4, 13], [16 + s * 7, 7.4], [16 + s * 2, 6]]
      for (let i = 0; i + 1 < jaw.length; i++) p.add({ shape: stroke([[...jaw[i], 1.7], [...jaw[i + 1], 1.5]]), colors: C.iron, round: 1.8, light: 0.3, drop: [1, 1] })
      for (const [x, y] of [[11.4, 17], [9, 11.6], [5, 8.4]]) p.add({ shape: poly([[16 + s * (x + 1.4), y - 1.6], [16 + s * (x - 3.4), y + 1], [16 + s * (x + 0.4), y + 2.6]]), colors: C.steel, round: 1.4, light: 0.3, shadow: 0.2 })
    }
    for (const [x, h] of [[5, 7], [27, 6], [11, 4.6]]) p.add({ shape: poly([[x - 2, 30], [x, 30 - h], [x + 2, 30]]), colors: ICE, round: 1.4, light: 0.2 })
    for (const [x, y, r] of [[16, 12, 3], [25, 27, 2]]) spark(p, x, y, r, '#f0fbff')
  }],
  hero_archer_supplies: ['holy', (p) => {
    p.add({ shape: but(ell(16, 16, 11, 12), any(ell(16, 16, 8.6, 9.6), box(0, 17, 32, 32))), colors: WOOD, round: 1.6, light: 0.16 })
    p.add({ shape: blob([[4, 17], [9, 10], [16, 11], [17, 18]]), colors: ramp('#5a2e0c', '#8c4e14', '#bc7420', '#e4a038', '#f8cc68'), round: 4, light: 0.08, drop: [1, 2] })
    for (const [x, y] of [[8, 13.6], [11, 12.6]]) p.hair([[x, y + 2.4], [x + 2, y]], '#fff0c0')
    p.add({ shape: poly([[15, 17], [27, 9], [28.4, 17]]), colors: GOLD, round: 2, light: 0.2, drop: [1, 2] })
    for (const [x, y, r] of [[23, 14, 1.3], [25.6, 15, 0.9], [20, 15.6, 0.9]]) p.paint(ell(x, y, r, r), '#8c5a10')
    p.add({ shape: blob([[3, 17], [29, 17], [26, 28], [16, 30], [6, 28]]), colors: WOOD, round: 4, light: 0.04, relief: (x, y) => ((Math.floor(x / 3) + Math.floor(y / 3)) % 2 ? 1 : -1), drop: [1, 3] })
    p.add({ shape: stroke([[2.6, 17.6, 1.4], [29.4, 17.6, 1.4]]), colors: WOOD, round: 1.4, light: 0.24 })
  }],
  hero_archer_ambush: ['arcane', (p) => {
    arrow(p, [29, 4], [18, 16], { size: 4.4 })
    for (const [x, y, r] of [[8, 22, 7.4], [16, 17, 8.4], [24, 22, 7.4], [6, 27, 5], [26, 27, 5], [16, 26, 7]]) p.add({ shape: ell(x, y, r, r * 0.86), colors: C.moss, round: 4, light: 0.02, drop: [1, 3], relief: (a, b) => noise(a / 1.3, b / 1.3, x) * 3 })
    p.add({ shape: ell(15.6, 20, 7, 3.6), colors: C.black, flat: 0.06, shadow: 0.4 })
    for (const x of [12.4, 18.8]) p.paint(ell(x, 20, 2, 1.5), '#f8e870').speck(x + 0.6, 20, '#100a0c').speck(x + 0.6, 19.5, '#100a0c')
    p.add({ shape: stroke([[3, 8, 0.8], [13, 25, 0.8]]), colors: WOOD, round: 1, light: 0.3 })
    p.add({ shape: poly([[1.4, 4], [5.6, 8.6], [2.4, 10]]), colors: C.steel, round: 1.2, light: 0.3 })
  }],
  // Sister Serafina
  hero_priestess: ['holy', (p) => {
    p.add({ shape: blob([[7, 31], [8, 20], [6, 13], [8.6, 12], [11, 18], [11, 8], [13.8, 7], [15, 17], [16.6, 6.6], [19.4, 7], [19, 18], [22, 9.6], [24.4, 11], [22.6, 22], [20, 31]]), colors: C.pale, round: 4, light: 0.1, drop: [1, 2] })
    p.add({ shape: box(6, 26, 22, 32), colors: C.blood, round: 2, light: 0.1 }).add({ shape: box(6, 25.4, 22, 27), colors: GOLD, round: 1, light: 0.2 })
    for (const [x, y, r] of [[25, 6, 4.4], [5, 7, 3], [27, 18, 2.4]]) spark(p, x, y, r)
    p.glow(15, 16, 9, '#ffe08a', 0.5)
  }],
  hero_priestess_light: ['holy', (p) => {
    for (let i = 0; i < 9; i++) { const a = -Math.PI + (i * Math.PI) / 8; p.add({ shape: stroke([[...at(M, 22, 9, a), 1.3], [...at(M, 22, i % 2 ? 13 : 16, a), 0.4]]), colors: GOLD, round: 1, flat: 0.95 }) }
    p.add({ shape: both(ell(M, 22, 8, 8), (x, y) => y < 22), colors: GOLD, round: 5, light: 0.24 })
    p.add({ shape: poly([[1, 22], [31, 22], [29, 30], [3, 30]]), colors: C.moss, round: 3, light: 0.06, drop: [0, 2] })
    p.hair([[4, 25], [14, 24], [28, 26]], '#b0e878').hair([[8, 28], [20, 27]], '#b0e878')
  }],
  hero_priestess_judgment: ['holy', (p) => {
    for (const s of [-1, 1]) for (const [x, y, l] of [[9, 9, 7], [11, 14, 6], [10, 19, 5]]) p.add({ shape: poly([[M + s * 4, y], [M + s * (x + l * 0.6), y - 3], [M + s * (x + 2), y + 3]]), colors: C.white, round: 2, light: 0.16, drop: [1, 1] })
    p.add({ shape: poly([[14, 3], [18, 3], [18, 21], [16, 30], [14, 21]]), colors: BLADE, round: 1.8, light: 0.2, drop: [1, 2] })
    p.add({ shape: box(9.6, 7, 22.4, 10), colors: GOLD, round: 1.6, light: 0.2, drop: [0, 2] }).add({ shape: ell(16, 3, 2.4, 2.4), colors: GOLD, round: 2, light: 0.2 })
    p.glow(16, 20, 8, '#ffe08a', 0.7)
  }],
  hero_priestess_penance: ['holy', (p) => {
    p.add({ shape: stroke([[4, 30, 2.2], [12, 19, 2]]), colors: WOOD, round: 2, light: 0.16 })
    for (const pts of [[[12, 19], [18, 10], [27, 7], [29, 13]], [[12, 19], [20, 15], [26, 19], [30, 25]], [[12, 19], [15, 24], [22, 25], [24, 30]]]) { p.add({ shape: stroke(pts.map(([x, y], i) => [x, y, 1.5 - i * 0.2])), colors: C.leather, round: 1.4, light: 0.26, drop: [1, 1] }); const [x, y] = pts[3]; p.add({ shape: star(x, y, 3, 1.5, 6), colors: C.steel, round: 1.2, light: 0.3 }) }
    for (const [x, y] of [[20, 11.4], [23, 16.6]]) p.paint(ell(x, y, 1, 1), '#f0cb66')
  }],
  hero_priestess_tithe: ['holy', (p) => {
    p.add({ shape: blob([[9, 13], [23, 13], [28, 24], [22, 30], [10, 30], [4, 24]]), colors: C.blood, round: 6, light: 0.06, relief: (x) => Math.sin(x * 0.8) * 1.2, drop: [1, 2] })
    p.add({ shape: blob([[9, 8], [23, 8], [21, 13], [11, 13]]), colors: C.blood, round: 2, light: 0.2 }).add({ shape: stroke([[9, 13, 1.3], [23, 13, 1.3]]), colors: GOLD, round: 1.2, light: 0.2 })
    p.add({ shape: any(box(14.8, 17, 17.2, 27), box(12, 19.4, 20, 21.6)), colors: GOLD, round: 1, light: 0.2, shadow: 0.3 })
    for (const [x, y] of [[7, 5], [16, 3.4], [25, 6]]) p.add({ shape: ell(x, y, 3, 3), colors: GOLD, round: 1.6, light: 0.22, drop: [1, 1] }).paint(ell(x, y, 1, 1), '#8c5a10')
  }],
  hero_priestess_choir: ['holy', (p) => {
    for (const [x, y, k] of [[8, 14, 0.8], [24, 14, 0.8], [16, 12, 1]]) {
      for (const s of [-1, 1]) p.add({ shape: poly([[x + s * 2, y + 7], [x + s * 9 * k, y + 1], [x + s * 8 * k, y + 12]]), colors: C.white, round: 2, light: 0.08 })
      p.add({ shape: blob([[x - 5 * k, 31], [x - 4 * k, y + 5], [x + 4 * k, y + 5], [x + 5 * k, 31]]), colors: x === 16 ? C.white : C.ice, round: 3, light: 0.06, drop: [1, 2] })
      p.add({ shape: ell(x, y, 4 * k, 4.4 * k), colors: C.pale, round: 3, light: 0.12, drop: [1, 2] }).paint(ell(x, y + 1.6 * k, 1.1 * k, 1.5 * k), '#3a1418').paint(but(ell(x, y - 6 * k, 4.4 * k, 1.8 * k), ell(x, y - 6 * k, 3 * k, 0.8 * k)), '#ffe27a')
    }
  }],
  hero_priestess_sanctuary: ['holy', (p) => {
    p.add({ shape: blob([[16, 2], [25, 11], [27, 31], [5, 31], [7, 11]]), colors: C.stone, round: 3, light: 0.06, drop: [1, 2], relief: (x, y) => (Math.floor(y / 4) + Math.floor(x / 5 + (Math.floor(y / 4) % 2) * 0.5)) % 2 ? 0.8 : -0.6 })
    p.add({ shape: blob([[16, 7], [21.4, 13], [22.4, 31], [9.6, 31], [10.6, 13]]), colors: GOLD, flat: 0.9, shade: (x, y) => 1.1 - Math.hypot(x - 16, y - 18) / 20, shadow: 0 })
    p.add({ shape: any(box(15, 12, 17, 26), box(12, 15.6, 20, 17.6)), colors: C.white, round: 1, light: 0.3, drop: [1, 1] })
    p.glow(16, 19, 10, '#fff0b0', 0.6)
  }],
  hero_priestess_anoint: ['holy', (p) => {
    p.add({ shape: blob([[4, 10], [17, 9], [25, 5], [27, 7], [19, 14], [17, 20], [7, 20], [3, 15]]), colors: GOLD, round: 4, light: 0.1, drop: [1, 2] })
    p.add({ shape: but(ell(4, 13, 4, 5), ell(4, 13, 2.2, 3)), colors: GOLD, round: 1.4, light: 0.2 }).add({ shape: box(8, 7, 15, 9.6), colors: GOLD, round: 1.2, light: 0.24 }).add({ shape: poly([[7, 24], [17, 24], [14, 20], [10, 20]]), colors: GOLD, round: 1.4, light: 0 })
    for (const [x, y, r] of [[26, 13, 2.2], [25, 20, 2.7], [26.4, 28, 2]]) p.add({ shape: blob([[x, y - r * 2], [x + r, y], [x, y + r], [x - r, y]]), colors: FIRE, round: 1.6, light: 0.34, drop: [1, 1] })
    spark(p, 12, 13, 2.4)
  }],
  hero_priestess_vigil: ['holy', (p) => {
    for (const [x, top, k] of [[7, 17, 0.9], [25, 15, 0.9], [16, 11, 1.15]]) {
      p.add({ shape: box(x - 3 * k, top, x + 3 * k, 31), colors: C.bone, round: 2.4, light: 0.14, drop: [1, 2] })
      for (const [dx, l] of [[-2, 4], [1.6, 6]]) p.add({ shape: stroke([[x + dx * k, top, 1], [x + dx * k, top + l, 1.1]]), colors: C.bone, round: 1, light: 0.3, shadow: 0 })
      p.add({ shape: blob([[x, top - 8 * k], [x + 2.4 * k, top - 3 * k], [x, top - 0.4], [x - 2.4 * k, top - 3 * k]]), colors: FIRE, round: 2, light: 0.4 }).glow(x, top - 3, 6 * k, '#ffb040', 0.6)
    }
  }],
  hero_priestess_rising: ['holy', (p) => {
    p.add({ shape: blob([[7, 30], [7, 13], [12, 7], [20, 7], [25, 13], [25, 30]]), colors: C.stone, round: 4, light: 0.02, drop: [1, 2], relief: (x, y) => noise(x / 2, y / 2, 4) * 2 })
    p.add({ shape: poly([[12, 30], [20, 30], [26, 1], [6, 1]]), colors: GOLD, flat: 0.9, shade: (x, y) => 0.5 + y / 50, shadow: 0 })
    p.add({ shape: blob([[13, 31], [13.6, 22], [11.4, 15], [13.6, 14.6], [15, 19], [15.2, 12], [17, 12], [17.4, 19], [19.6, 14], [21, 15], [19, 24], [19, 31]]), colors: C.pale, round: 3, light: 0.06, drop: [1, 1] })
    p.add({ shape: blob([[1, 31], [7, 26], [16, 29], [25, 26], [31, 31]]), colors: C.leather, round: 3, light: 0.04 })
  }],
  hero_priestess_well: ['ice', (p) => {
    for (const s of [-1, 1]) p.add({ shape: box(M + s * 9 - 1.4, 8, M + s * 9 + 1.4, 21), colors: WOOD, round: 1.4, light: 0.1 })
    p.add({ shape: poly([[16, 1], [29, 10], [3, 10]]), colors: C.blood, round: 2, light: 0.14, drop: [1, 2] })
    p.add({ shape: blob([[4, 19], [28, 19], [26, 31], [6, 31]]), colors: C.stone, round: 4, light: 0.06, relief: (x, y) => (Math.floor(y / 4) + Math.floor(x / 5 + (Math.floor(y / 4) % 2) * 0.5)) % 2 ? 0.9 : -0.6, drop: [1, 2] })
    p.add({ shape: ell(16, 19.4, 11.6, 3.6), colors: C.stone, round: 1.6, light: 0.2 }).add({ shape: ell(16, 19.4, 9, 2.3), colors: ICE, flat: 0.8, shadow: 0 })
    p.hair([[16, 10], [16, 15]], '#dec890').glow(16, 18, 9, '#9ae8ff', 0.7)
    for (const [x, y, r] of [[12, 14, 1.6], [20, 12.6, 1.3]]) spark(p, x, y, r * 1.6, '#f0fbff')
  }],

  // Lira Semitom
  hero_enchantress: ['arcane', (p) => {
    for (const r of [13, 9.4, 5.800]) p.add({ shape: both(but(ell(16, 15, r, r * 0.86), ell(16, 15, r - 1.7, (r - 1.7) * 0.86)), (x, y) => Math.atan2(y - 15, x - 16) > -2.7 || r < 7), colors: SONG, round: 1.2, flat: 0.8 })
    p.add({ shape: ell(16, 15, 2.5, 2.5), colors: SONG, round: 2, light: 0.34 })
    quaver(p, 9, 26, 1.1); p.glow(16, 15, 8, '#ff8ad8', 0.6)
  }],
  hero_enchantress_lullaby: ['arcane', (p) => {
    p.add({ shape: but(ell(13, 15, 11, 12), ell(18.6, 12, 9.600, 10.4)), colors: GOLD, round: 4, light: 0.16, drop: [1, 2] })
    p.paint(ell(6.4, 16, 1.3, 0.6), '#5a3408').hair([[5, 20], [7, 21.4], [9, 21]], '#5a3408')
    for (const [x, y, k] of [[18, 20, 1.15], [24, 12.6, 0.9], [20.4, 6.6, 0.66]]) p.add({ shape: any(stroke([[x - 2.6 * k, y - 3 * k, 0.8], [x + 2.6 * k, y - 3 * k, 0.8]]), stroke([[x + 2.6 * k, y - 3 * k, 0.8], [x - 2.6 * k, y + 3 * k, 0.8]]), stroke([[x - 2.6 * k, y + 3 * k, 0.8], [x + 2.6 * k, y + 3 * k, 0.8]])), colors: SONG, round: 1, flat: 0.9 })
  }],
  hero_enchantress_crescendo: ['arcane', (p) => {
    for (const [x, h, c] of [[4.6, 6, 0], [10.4, 10, 1], [16.2, 15, 2], [22, 20, 3], [27.8, 26, 4]]) p.add({ shape: box(x - 2.1, 30 - h, x + 2.1, 30), colors: c > 2 ? FIRE : SONG, round: 1.8, light: 0.06 + c * 0.05, drop: [1, 1] })
    p.hair([[2, 20], [26, 3]], '#fff8d0').hair([[2, 22], [8, 21]], '#fff8d0')
  }],
  hero_enchantress_highnote: ['arcane', (p) => {
    quaver(p, 8, 24, 1.5)
    for (const pts of [[[19, 4], [22, 11], [19.6, 14], [24, 22]], [[24, 22], [21, 24], [24, 30]], [[22, 11], [28, 9]], [[24, 22], [30, 20]]]) p.add({ shape: stroke(pts.map(([x, y]) => [x, y, 0.9])), colors: BLADE, round: 1, flat: 0.95, shadow: 0.2 })
    for (const [x, y, r] of [[27, 14, 2.2], [20, 27, 2]]) spark(p, x, y, r, '#ffffff')
  }],
  hero_enchantress_ballad: ['arcane', (p) => {
    p.add({ shape: blob([[16, 9], [21, 3], [28, 5], [29, 13], [23, 21], [16, 28], [9, 21], [3, 13], [4, 5], [11, 3]]), colors: FEATHER, round: 7, light: 0.06, drop: [1, 2] })
    p.path([[16, 9], [13.6, 14], [18, 17], [15, 21], [16.4, 27]], '#3a0810')
    for (const [x, y, r] of [[24, 24, 2.4], [8, 26, 1.8]]) p.add({ shape: blob([[x, y - r * 2], [x + r, y], [x, y + r], [x - r, y]]), colors: ICE, round: 1.6, light: 0.2, drop: [1, 1] })
    p.paint(ell(9, 8, 1.8, 1.4), '#ffe8e0')
  }],
  hero_enchantress_march: ['arcane', (p) => {
    p.add({ shape: stroke([[3, 25, 1.4], [20, 14, 1.8]]), colors: GOLD, round: 1.8, light: 0.16, drop: [1, 1] })
    p.add({ shape: poly([[19, 11.6], [30, 1.6], [31, 15], [21, 16.4]]), colors: GOLD, round: 3, light: 0.16, drop: [1, 2] }).paint(ell(30, 8.4, 1.1, 5.4), '#5a3408')
    p.add({ shape: poly([[8, 22], [18, 15.6], [20, 27], [16, 25], [13, 30], [11, 26]]), colors: C.crimson, round: 2, light: 0.12, drop: [1, 2] }).paint(star(14.4, 22, 2.6, 1.1), '#ffdc70')
    for (const [x, y] of [[8, 9], [15, 6]]) quaver(p, x, y, 0.62)
  }],
  hero_enchantress_duet: ['arcane', (p) => {
    for (const [x, colors, s] of [[10, SONG, 1], [22, C.leather, -1]]) p.add({ shape: blob([[x, 2], [x + 5, 6], [x + 4 + s * 2, 11], [x + 6, 16], [x + 6, 31], [x - 6, 31], [x - 6, 16], [x - 4 + s * 2, 11], [x - 5, 6]]), colors, round: 4, light: 0.04, drop: [1, 2] })
    for (const [x, c] of [[10.6, '#3a0c34'], [21.4, '#1c0e08']]) p.paint(ell(x, 8, 0.9, 0.7), c).paint(ell(x + (x < 16 ? 2 : -2), 11, 1, 0.8), c)
    p.add({ shape: blob([[16, 16], [18.4, 13.4], [21, 15], [20, 18.6], [16, 22.6], [12, 18.6], [11, 15], [13.6, 13.4]]), colors: FEATHER, round: 3, light: 0.24, drop: [1, 2] }).paint(ell(13.6, 15.8, 1, 0.8), '#ffffff').glow(16, 18, 8, '#ff8ad8', 0.5)
  }],
  hero_enchantress_audience: ['arcane', (p) => {
    for (const s of [-1, 1]) p.add({ shape: blob([[M + s * 15, 1], [M + s * 4, 1], [M + s * 8, 8], [M + s * 11, 24], [M + s * 15, 27]]), colors: C.blood, round: 3, light: 0.1, relief: (x) => Math.sin(x * 1.5) * 1.8, drop: [1, 2] })
    p.add({ shape: poly([[13, 1], [19, 1], [24, 27], [8, 27]]), colors: GOLD, flat: 0.8, shade: (x, y) => 0.9 - y / 46, shadow: 0 })
    for (const [x, y, c] of [[6, 27, C.leather], [13, 25.6, C.brown], [20, 25.6, C.black], [27, 27, C.red]]) p.add({ shape: any(ell(x, y, 3.2, 3.4), ell(x, y + 6.6, 4.800, 4)), colors: c, round: 2.4, light: 0.02, drop: [0, 1] })
    quaver(p, 15, 15, 0.9)
  }],
  hero_enchantress_pause: ['arcane', (p) => {
    p.add({ shape: both(but(ell(16, 18, 13, 13.6), ell(16, 19, 9.800, 10.6)), (x, y) => y < 18), colors: SONG, round: 2, light: 0.2, drop: [1, 2] })
    p.add({ shape: ell(16, 16, 3.3, 3.3), colors: SONG, round: 2.4, light: 0.34, drop: [1, 1] })
    for (const s of [-1, 1]) p.add({ shape: box(M + s * 4 - 2, 21, M + s * 4 + 2, 31), colors: C.bone, round: 1.6, light: 0.16, drop: [1, 1] })
  }],
  hero_enchantress_farewell: ['arcane', (p) => {
    p.add({ shape: blob([[3, 13], [13, 4], [27, 3], [29, 12], [22, 19], [26, 28], [14, 24], [5, 28], [8, 20]]), colors: C.white, round: 3, light: 0.1, relief: (x, y) => Math.sin((x + y * 0.7) * 0.7) * 1.8, drop: [1, 2] })
    p.hair([[6, 14], [14, 7], [26, 5]], '#d874b8').hair([[9, 24], [14, 21], [23, 25]], '#d874b8')
    quaver(p, 13, 17, 0.9)
    for (const [x, y] of [[26, 23], [4, 6]]) p.add({ shape: blob([[x, y - 3.4], [x + 1.8, y], [x, y + 1.6], [x - 1.8, y]]), colors: ICE, round: 1.4, light: 0.24 })
  }],
  hero_enchantress_medley: ['arcane', (p) => {
    playing(p, 10, 17, -0.34, { mark: '#ff8ad8' }); playing(p, 22, 17, 0.34, { mark: '#8affc0' }); playing(p, 16, 15, 0, { back: C.bone, mark: '#a0389c' })
    quaver(p, 15, 17, 0.8)
    for (const [x, y, r] of [[5, 5, 2.6], [27, 5, 2.6], [16, 29, 2]]) spark(p, x, y, r)
  }],
}

/** The medallion behind the object: dark, in the colour of the school, with a lit rim. */
function medallion(school) {
  const p = new Picture(32, 32)
  p.add({ shape: ell(M, M, 15.4, 15.4), colors: school, flat: 1, shadow: 0, shade: (x, y) => Math.max(0.1, 0.52 - Math.hypot(x - M + 1.5, y - M + 2) / 34) })
  p.add({ shape: but(ell(M, M, 15.4, 15.4), ell(M, M, 14, 14)), colors: school, flat: 1, shadow: 0, shade: (x, y) => 0.72 - (x + y - 32) / 110 })
  return p
}

/** RGBA of one emblem: the medallion, and the object inked over it. */
export function emblem(name) {
  const [school, draw] = POWERS[name]
  const out = medallion(SCHOOL[school]).render({ dither: 0.5 })
  const p = new Picture(32, 32)
  draw(p)
  const top = p.render({ dither: 0.35 })
  for (let i = 0; i < out.length; i += 4) if (top[i + 3]) top.copy(out, i, i, i + 4)
  return out
}
