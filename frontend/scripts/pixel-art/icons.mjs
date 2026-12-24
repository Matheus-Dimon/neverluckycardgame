import { Picture } from './engine.mjs'
import { POWERS, emblem } from './powers.mjs'
import { C, any, blob, both, but, ell, noise, poly, ramp, skull, strands, stroke } from './faces.mjs'

/* What the powers of the rivals look like: 32 x 32. The big ones of LuckOverlay are the same, enlarged. */

export const SIZE = 32
const M = 16
const FIRE = ramp('#3a0d14', '#8a2418', '#d9601f', '#f5a834', '#ffe694')
const VENOM = ramp('#0a140e', '#17402a', '#2b7a40', '#5cc05a', '#c4f28a')
const DROP = ramp('#1a0509', '#4a0d16', '#8a1a22', '#c9392f', '#f58a62')
const box = (x1, y1, x2, y2) => (x, y) => x >= x1 && x < x2 && y >= y1 && y < y2
const at = (cx, cy, r, a) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r]
const star = (cx, cy, r1, r2, n = 5) => poly(Array.from({ length: n * 2 }, (_, i) => at(cx, cy, i % 2 ? r2 : r1, -Math.PI / 2 + (i * Math.PI) / n)))
const small = (p, cx, cy, scale, lights) => skull(p, { cx, cy, scale, jaw: false, lights, cracks: false })

const coin = (colors) => (p) => {
  p.add({ shape: ell(M, M, 14, 14), colors, round: 3 })
  p.add({ shape: ell(M, M, 10.5, 10.5), colors, round: 3, depth: -0.7, light: -0.1, shadow: 0 })
  p.add({ shape: any(ell(M, 14, 6.5, 6), box(12, 17, 20, 22)), colors, round: 4, light: 0.1, drop: [1, 1] })
  for (const x of [13, 19]) p.paint(ell(x, 14.5, 1.8, 2), '#1a0c0a')
  for (const x of [13, 15, 17, 19]) p.line(x, 19, x, 21, '#321a12')
  p.dot(16, 17, '#1a0c0a').dot(15, 17, '#1a0c0a')
}
function cube(p, x, y, s, pips = 6) {
  p.add({ shape: poly([[x, y + s * 0.3], [x + s * 0.3, y], [x + s * 1.2, y], [x + s * 0.95, y + s * 0.3]]), colors: C.bone, flat: 0.95, shadow: 0 })
  p.add({ shape: poly([[x + s * 0.95, y + s * 0.3], [x + s * 1.2, y], [x + s * 1.2, y + s * 0.9], [x + s * 0.95, y + s * 1.25]]), colors: C.bone, flat: 0.36, shadow: 0 })
  p.add({ shape: box(x, y + s * 0.3, x + s * 0.95, y + s * 1.25), colors: C.bone, round: 2, light: 0.06, relief: (a, b) => noise(a / 2, b / 2, 4), shadow: 0 })
  const places = pips === 6 ? [[0.25, 0.5], [0.25, 0.78], [0.25, 1.06], [0.7, 0.5], [0.7, 0.78], [0.7, 1.06]] : [[0.47, 0.78]]
  for (const [a, b] of places) p.paint(ell(x + s * a, y + s * b, s * 0.085 + 0.3, s * 0.085 + 0.3), '#6b1219')
}
const card = (p, colors = C.leather) => {
  p.add({ shape: box(5, 1, 27, 31), colors: C.gold, round: 2 })
  return p.add({ shape: box(7, 3, 25, 29), colors, round: 2, light: -0.14, shadow: 0 })
}
const parchment = (p) => {
  p.add({ shape: poly([[6, 4], [26, 3], [25, 28], [7, 29]]), colors: C.bone, round: 3, light: 0.02, relief: (x, y) => noise(x / 3, y / 3, 3) * 2 })
  return p.add({ shape: any(stroke([[5, 5, 2.6], [27, 4, 2.6]]), stroke([[6, 28, 2.6], [26, 27, 2.6]])), colors: C.bone, round: 3 })
}
const flask = (colors) => (p) => {
  p.add({ shape: any(box(13, 5, 19, 13), ell(M, 20, 10, 9.5)), colors: C.iron, round: 5 })
  p.add({ shape: both(ell(M, 20, 8, 7.5), (x, y) => y > 17), colors, round: 5, light: 0.12, shadow: 0 })
  p.add({ shape: box(12, 2, 20, 6), colors: C.leather, round: 2 }).line(10, 16, 10, 21, '#c3c7bb')
  for (const [x, y] of [[14, 21], [18, 23], [17, 19]]) p.dot(x, y, '#eaffc0')
}
const drop = (p, cx, cy, k) => p.add({ shape: blob([[cx, cy - 12 * k], [cx + 4 * k, cy - 3 * k], [cx + 7 * k, cy + 4 * k], [cx, cy + 10 * k], [cx - 7 * k, cy + 4 * k], [cx - 4 * k, cy - 3 * k]]), colors: DROP, round: 6 * k }).dot(cx - 2 * k, cy + 2 * k, '#ffd9c0')
const shield = (p, colors) => p.add({ shape: blob([[M, 2], [27, 6], [26, 18], [M, 30], [6, 18], [5, 6]]), colors, round: 4 })
const spikedWheel = (p, colors) => {
  p.add({ shape: but(ell(M, M, 14, 14), ell(M, M, 10, 10)), colors, round: 2 })
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 4; p.add({ shape: stroke([[...at(M, M, 12, a), 1.3], [...at(M, M, 12, a + Math.PI), 1.3]]), colors, round: 2, light: -0.06, shadow: 0 }) }
  for (let i = 0; i < 8; i++) p.add({ shape: ell(...at(M, M, 12, (i * Math.PI) / 4), 1.6, 1.6), colors: C.iron, round: 1, light: 0.2, shadow: 0 })
}

const DRAW = {
  moeda: coin(C.gold),
  moedaOsso: coin(C.bone),
  dado: (p) => cube(p, 4, 2, 21),
  dados: (p) => { cube(p, 13, 1, 13); cube(p, 2, 11, 14) },
  lanterna(p) {
    p.add({ shape: any(but(ell(M, 7, 5, 5), ell(M, 7, 3.4, 3.4)), poly([[9, 13], [23, 13], [19, 8], [13, 8]]), box(8, 26, 24, 30)), colors: C.iron, round: 2, light: 0.1 })
    p.add({ shape: box(10, 13, 22, 26), colors: FIRE, flat: 0.8, shadow: 0, shade: (x, y) => 1.25 - Math.hypot(x - M, y - 20) / 10 })
    for (const x of [10, 16, 21]) p.line(x, 13, x, 26, '#12121a')
    p.glow(M, 20, 14, '#e8872e', 0.4)
  },
  sorteio(p) {
    p.add({ shape: poly([[6, 14], [26, 14], [23, 31], [9, 31]]), colors: C.iron, round: 5 })
    for (const [x, a] of [[10, -3], [M, 0], [22, 3]]) p.add({ shape: poly([[x - 2.6, 15], [x + 2.6, 15], [x + 2.6 + a, 3], [x - 2.6 + a, 3]]), colors: C.bone, round: 2, drop: [1, 0] })
    p.line(14, 5, 18, 10, '#8f1c2a').line(18, 5, 14, 10, '#8f1c2a')
    p.add({ shape: ell(M, 15, 11, 2.6), colors: C.iron, round: 2, light: 0.1, shadow: 0 })
    small(p, M, 23, 0.26)
  },
  sacola(p) {
    p.add({ shape: blob([[M, 12], [24, 15], [28, 24], [23, 31], [9, 31], [4, 24], [8, 15]]), colors: C.leather, round: 8, relief: strands(2, 3, 9, 4) })
    p.add({ shape: poly([[8, 4], [12, 7], [16, 3], [20, 7], [24, 4], [20, 12], [12, 12]]), colors: C.leather, round: 3, light: 0.06 }).add({ shape: box(11, 11, 21, 14), colors: C.blood, round: 2 })
    for (const [x, y] of [[8, 28], [13, 30], [24, 29]]) p.add({ shape: ell(x, y, 3.4, 2.2), colors: C.gold, round: 2 })
  },
  caveiras(p) { small(p, M, 10, 0.4, '#ff5a2c'); small(p, 8.5, 23, 0.4, '#ff5a2c'); small(p, 23.5, 23, 0.4, '#ff5a2c') },
  moedas(p) {
    for (const [x, y] of [[9, 28], [17, 29], [24, 27], [13, 24], [21, 23], [16, 19]]) p.add({ shape: ell(x, y, 6, 3.2), colors: C.gold, round: 2, drop: [1, 2] }).line(x - 2, y, x + 2, y, '#996022')
    for (const [x, y] of [[6, 10], [15, 5], [25, 11]]) p.add({ shape: ell(x, y, 3.2, 3.2), colors: C.gold, round: 2 })
  },
  calice(p) {
    p.add({ shape: any(blob([[6, 5], [26, 5], [24, 14], [M, 20], [8, 14]]), box(14, 18, 18, 27), ell(M, 28, 8, 3)), colors: C.gold, round: 4 })
    p.add({ shape: ell(M, 6, 10, 2.8), colors: C.gold, round: 2, light: 0.06, shadow: 0 }).paint(ell(M, 6, 8, 1.8), '#54d47a').glow(M, 4, 12, '#54d47a', 0.55)
    p.paint(ell(M, 12, 2, 2.4), '#a3222c')
  },
  pergaminho(p) {
    parchment(p)
    for (let y = 10; y < 20; y += 3) p.line(10, y, y === 19 ? 17 : 22, y, '#50443f')
    p.add({ shape: ell(20, 22, 3.6, 3.6), colors: DROP, round: 2 })
  },
  morte(p) { card(p, C.night); skull(p, { cx: M, cy: 15, scale: 0.48, lights: '#ff5a2c', cracks: false }) },
  estrela(p) { card(p, C.blue).add({ shape: star(M, M, 10, 4), colors: C.gold, round: 3, light: 0.14 }).glow(M, M, 12, '#efc85c', 0.4) },
  roda(p) { spikedWheel(p, C.leather); small(p, M, M, 0.3) },
  aposta(p) {
    for (const [x, n] of [[8, 4], [17, 7], [25, 3]]) for (let i = 0; i < n; i++) p.add({ shape: ell(x, 29 - i * 3.6, 5.4, 2.6), colors: i % 2 ? C.gold : C.blood, round: 2, drop: [1, 2] })
  },
  trevo(p) {
    p.add({ shape: stroke([[M, 16, 1.6], [19, 30, 1.2]]), colors: C.moss, round: 2 })
    for (const [x, y] of [[10, 9], [22, 9], [10, 20], [22, 20]]) p.add({ shape: any(ell(x - 2.4, y, 4.4, 5), ell(x + 2.4, y, 4.4, 5)), colors: C.moss, round: 4, light: 0.02, drop: [1, 1] }).line(x, y, M, 14.5, '#111711')
    p.paint(ell(M, 14.5, 2, 2), '#9be86a').glow(M, 14.5, 10, '#7be36a', 0.5)
  },
  espada(p) {
    p.add({ shape: poly([[27, 1], [30, 4], [13, 22], [10, 19]]), colors: C.steel, round: 2, light: 0.12 })
    p.add({ shape: stroke([[5, 15, 2], [17, 27, 2]]), colors: C.gold, round: 2 }).add({ shape: stroke([[10, 22, 1.8], [4, 28, 1.8]]), colors: C.leather, round: 2 }).add({ shape: ell(4, 28, 2.8, 2.8), colors: C.gold, round: 2 })
  },
  carta(p) {
    p.add({ shape: poly([[2, 8], [16, 3], [24, 26], [10, 31]]), colors: C.leather, round: 2 })
    p.add({ shape: poly([[10, 3], [27, 1], [30, 27], [13, 29]]), colors: C.gold, round: 2 }).add({ shape: poly([[12, 5], [25, 3], [28, 25], [15, 27]]), colors: C.night, round: 1, shadow: 0 })
    p.add({ shape: star(20, 15, 7, 3, 4), colors: C.gold, round: 2, light: 0.15 }).glow(20, 15, 10, '#efc85c', 0.45)
  },
  eclipse(p) {
    p.add({ shape: star(M, M, 15.5, 10, 12), colors: C.gold, round: 3 }).add({ shape: ell(M, M, 8.6, 8.6), colors: C.night, round: 7, light: -0.1, shadow: 0 })
    p.glow(M, M, 16, '#efb24c', 0.35).dot(13, 12, '#ffe9b0')
  },
  vinte(p) {
    const six = Array.from({ length: 6 }, (_, i) => at(M, M, 14.5, Math.PI / 6 + (i * Math.PI) / 3))
    const tri = [[M, 6], [24, 21], [8, 21]]
    p.add({ shape: poly(six), colors: C.violet, round: 4, light: 0.02 })
    p.add({ shape: poly(tri), colors: C.violet, flat: 0.85, shadow: 0 })
    for (const [i, [x, y]] of six.entries()) p.line(x, y, ...[tri[1], tri[1], tri[2], tri[2], tri[0], tri[0]][i], '#1a1026')
    for (let i = 0; i < 3; i++) p.line(...tri[i], ...tri[(i + 1) % 3], '#1a1026')
    const gold = '#ffe08a'
    p.path([[12, 14], [14, 14], [14, 16], [12, 18], [14, 18]], gold).path([[17, 14], [19, 14], [19, 18], [17, 18], [17, 14]], gold)
  },
  mao(p) {
    for (const [x1, y1, x2, y2] of [[10, 20, 5, 9], [13, 18, 11, 4], [17, 18, 17, 3], [21, 19, 23, 6], [22, 24, 29, 16]]) p.add({ shape: stroke([[x1, y1, 2.4], [x2, y2, 1.6]]), colors: C.bone, round: 2, drop: [1, 1] })
    p.add({ shape: blob([[9, 18], [M, 16], [23, 19], [23, 26], [20, 31], [12, 31], [9, 26]]), colors: C.bone, round: 5 })
    p.add({ shape: blob([[M, 19], [19, 24], [M, 28], [13, 24]]), colors: FIRE, flat: 0.8, shadow: 0 }).glow(M, 23, 12, '#e8672e', 0.5)
  },
  olho(p) {
    p.add({ shape: blob([[1, M], [M, 5], [31, M], [M, 27]]), colors: C.gold, round: 4 }).add({ shape: blob([[5, M], [M, 9], [27, M], [M, 23]]), colors: C.bone, round: 6, light: 0.08 })
    p.add({ shape: ell(M, M, 6, 6), colors: C.blue, round: 4, light: 0.15 }).paint(ell(M, M, 2, 4.4), '#06060a').dot(14, 13, '#ffffff').glow(M, M, 12, '#4fa0e0', 0.35)
  },
  // Powers of the Challenge
  presa(p) { for (const [x, h] of [[9, 24], [22, 20]]) p.add({ shape: blob([[x - 5, 4], [x + 5, 4], [x + 3, h * 0.6], [x - 1, h + 4], [x - 4, h * 0.6]]), colors: C.bone, round: 4 }); drop(p, 22, 28, 0.3) },
  ossos(p) { for (const s of [-1, 1]) p.add({ shape: any(stroke([[M - s * 10, 6, 2], [M + s * 10, 26, 2]]), ...[[-12, 5], [-9, 3], [12, 27], [9, 29]].map(([x, y]) => ell(M + s * x, y, 3, 3))), colors: C.bone, round: 3 }) },
  raio(p) { p.add({ shape: poly([[19, 1], [6, 18], [14, 18], [10, 31], [26, 12], [17, 12]]), colors: C.gold, round: 3, light: 0.16 }).glow(M, M, 15, '#efc85c', 0.35) },
  teia(p) {
    for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 4; p.line(...at(M, M, 15, a), ...at(M, M, 15, a + Math.PI), '#7c8083') }
    for (const r of [6, 10, 14]) for (let i = 0; i < 8; i++) p.line(...at(M, M, r, (i * Math.PI) / 4), ...at(M, M, r, ((i + 1) * Math.PI) / 4), '#9aa09d')
    p.add({ shape: any(ell(M, 18, 4, 5), ell(M, 12, 2.6, 2.6)), colors: C.black, round: 3, light: 0.14 }).paint(poly([[14, 16], [18, 16], [M, 20]]), '#e0384a')
    for (const s of [-1, 1]) for (const y of [-5, -1, 3, 7]) p.path([[M + s * 3, 15], [M + s * 8, 14 + y], [M + s * 10, 18 + y]], '#16131f')
  },
  ovo(p) { for (const [x, y] of [[9, 20], [23, 19], [M, 23]]) p.add({ shape: blob([[x, y - 11], [x + 6, y], [x + 4, y + 7], [x - 4, y + 7], [x - 6, y]]), colors: VENOM, round: 6, light: -0.06, relief: (a, b) => noise(a / 2, b / 2, x) * 2 }); p.path([[M, 14], [18, 18], [15, 20], [17, 24]], '#0a140e') },
  trompa(p) {
    p.add({ shape: stroke([[28, 6, 1.4], [24, 18, 3], [14, 23, 4.6], [5, 16, 6.6]]), colors: C.bone, round: 5, relief: (x, y) => ((x + y) % 7 < 1.4 ? -1.6 : 0) })
    p.add({ shape: ell(5, 12, 5, 4.2), colors: C.gold, round: 2, light: 0.08 }).paint(ell(5, 12, 3, 2.4), '#100c12')
  },
  sangue: (p) => drop(p, M, 17, 1.3),
  morcego(p) {
    const wing = (s) => poly([[M, 12], [M + s * 6, 7], [M + s * 15, 6], [M + s * 14, 20], [M + s * 10, 16], [M + s * 7, 21], [M + s * 4, 17], [M, 21]])
    p.add({ shape: any(wing(1), wing(-1)), colors: C.violet, round: 3 }).add({ shape: any(ell(M, 15, 3.4, 6), poly([[13, 10], [13, 4], [16, 9]]), poly([[19, 10], [19, 4], [16, 9]])), colors: C.black, round: 3, light: 0.12 })
    for (const x of [14, 17]) p.dot(x, 13, '#ff5a2c')
  },
  caixao(p) {
    p.add({ shape: poly([[12, 1], [20, 1], [25, 10], [21, 31], [11, 31], [7, 10]]), colors: C.leather, round: 3 }).add({ shape: poly([[13, 4], [19, 4], [22, 10], [19, 28], [13, 28], [10, 10]]), colors: C.leather, round: 2, light: -0.12 })
    p.add({ shape: any(box(15, 7, 17, 20), box(12, 11, 20, 13)), colors: C.gold, round: 1, light: 0.1 })
  },
  tumba(p) {
    p.add({ shape: any(box(7, 11, 25, 31), ell(M, 11, 9, 9)), colors: C.stone, round: 4, relief: (x, y) => noise(x / 2, y / 2, 5) * 1.4 })
    for (let i = 0; i < 26; i++) p.dot(...at(M, 14, 1 + i * 0.24, i * 0.5), '#6af0b0')
    p.glow(M, 14, 14, '#3ad08a', 0.5)
  },
  vulcao(p) {
    p.add({ shape: poly([[12, 12], [20, 12], [31, 31], [1, 31]]), colors: C.stone, round: 5, relief: (x, y) => noise(x / 3, y / 3, 5) * 2.4, light: -0.08 })
    p.path([[15, 12], [14, 19], [17, 24], [13, 31]], '#ff8a2c').path([[18, 12], [20, 20], [19, 26]], '#e8571c')
    for (const [x, y] of [[16, 8], [12, 5], [20, 4], [9, 10], [24, 9], [16, 2]]) p.paint(ell(x, y, 1.5, 1.5), '#ff9a3c')
    p.glow(M, 11, 13, '#ff6a1c', 0.6)
  },
  escudoPedra(p) { shield(p, C.stone); p.path([[18, 5], [14, 11], [18, 16], [15, 24]], '#1d1f2a') },
  serpente(p) {
    p.add({ shape: any(stroke([[26, 27, 1], [10, 28, 3], [8, 20, 3.4], [20, 17, 3.4], [22, 9, 3.6], [14, 7, 4]]), ell(11, 8, 5.4, 4)), colors: VENOM, round: 4, light: -0.08, relief: (x, y) => ((x + y) % 4 < 1 ? -1 : 0) })
    p.paint(ell(10, 6.5, 1, 1), '#fff4c4').path([[6, 10], [2, 11], [1, 9]], '#e0384a')
  },
  frasco: flask(VENOM),
  chama(p) {
    p.add({ shape: blob([[17, 1], [21, 10], [27, 17], [25, 27], [M, 31], [7, 27], [5, 18], [10, 14], [11, 7]]), colors: FIRE, round: 8, flat: 0.45, shade: (x, y) => 0.5 + (y / 31) * 0.9 })
    p.add({ shape: blob([[17, 14], [21, 21], [19, 28], [13, 28], [11, 22]]), colors: FIRE, flat: 1, shadow: 0 }).glow(M, 20, 16, '#ff6a1c', 0.35)
  },
  escudo(p) { shield(p, C.steel); p.add({ shape: any(box(14, 6, 18, 25), box(8, 11, 24, 15)), colors: C.gold, round: 2 }) },
  almas(p) { skull(p, { cx: M, cy: 16, scale: 0.6, lights: '#5ad0ff', cracks: false }) },
  // The HUD of the Story
  taca(p) {
    p.add({ shape: any(but(ell(6, 10, 5, 5), ell(6, 10, 3, 3)), but(ell(26, 10, 5, 5), ell(26, 10, 3, 3))), colors: C.gold, round: 2 })
    p.add({ shape: any(blob([[6, 3], [26, 3], [24, 14], [M, 21], [8, 14]]), box(14, 19, 18, 26), poly([[8, 31], [24, 31], [21, 25], [11, 25]])), colors: C.gold, round: 4, light: 0.04 })
    p.path([[19, 4], [17, 9], [20, 13], [17, 18]], '#613619')
  },
}

// The hero powers have their emblems in powers.mjs, under 'em_' + the power, so that the game can tell them apart
export const ICONS = [...Object.keys(DRAW), ...Object.keys(POWERS).map(name => `em_${name}`)]
export const icon = (name) => {
  if (name.startsWith('em_')) return emblem(name.slice(3))
  const p = new Picture(SIZE, SIZE)
  DRAW[name](p)
  return p.render({ dither: 0.35 })
}
