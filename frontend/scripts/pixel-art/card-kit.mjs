import { Picture, any, blob, both, but, ell, hex, mirror, noise, poly, ramp, stroke, trace } from './engine.mjs'
import { C as BASE, strands } from './faces.mjs'

/*
 * The pieces of the cards' pictures. A card shows 64 x 90 fat pixels: the head is in the middle of
 * the upper half, because the gems, the name and the effects cover the corners and the bottom.
 * They were caricatures; since December 2026 they are grim (see TONE): small eyes sunk in their
 * sockets, hard jaws, scars, light that reaches half of the face.
 */
export const W = 64
export const H = 90
export const CX = 32
const all = () => true

export const C = {
  ...BASE,
  blush: ramp('#120a0e', '#3a1c22', '#6e3a34', '#a8614a', '#d08d68', '#ecb98e', '#fbdcb4'),
  goblin: ramp('#080b08', '#17240f', '#2f4718', '#4f6f22', '#7b9a34', '#acc455', '#dde58a'),
  teal: ramp('#060a0c', '#0e1f24', '#17383c', '#235654', '#37786c', '#5f9f87', '#a3cfae'),
  crimson: ramp('#0a0509', '#260a12', '#4d101a', '#7c1c22', '#ad3029', '#d9553a', '#f39a62'),
  fire: ramp('#3a0d0c', '#7c1f12', '#c5461a', '#ee8226', '#fbbf45', '#fff0a8'),
  ice: ramp('#081018', '#12283a', '#1f4a63', '#36788f', '#62abba', '#a6dbdc', '#e8fbf4'),
  plum: ramp('#0a0610', '#1e0f2a', '#3a1c4b', '#5c2f6e', '#834a91', '#ab72b2', '#d8aed4'),
  pink: ramp('#14080f', '#3d1426', '#70283f', '#a8465b', '#d5747c', '#f2aea2'),
  grass: ramp('#070b07', '#12200f', '#213a18', '#355823', '#527a30', '#7da247'),
  scale: ramp('#070608', '#1b1114', '#3a1d1c', '#642d24', '#954430', '#c46a41', '#eda261'),
  soot: ramp('#050507', '#0f0f17', '#1c1d2a', '#2e3042', '#484b60', '#6d7088', '#9ea1b2'),
  brass: ramp('#0f0a08', '#33200f', '#664018', '#9c6a24', '#cf9a3a', '#f0cb66', '#fff2b4'),
}

/* ── Places ─────────────────────────────────────────────────── */
const brick = (bw, bh) => (x, y) => {
  const row = Math.floor(y / bh), bx = (x + (row % 2) * bw / 2) % bw
  return (bx < 1 || y % bh < 1 ? -1.7 : 0) + noise(x / 2.5, y / 2.5, 3) * 0.8
}
const PLACES = {
  // [dark to light], what is in it
  wall: [ramp('#0b0a10', '#16141c', '#242029', '#37303a', '#4f4548', '#6d5f58'), p => p.add({ shape: all, colors: p.place, flat: null, relief: brick(13, 7), round: 1, light: -0.1 })],
  sky: [ramp('#101826', '#1b2a3d', '#2b4357', '#446473', '#6b8d8f', '#a5b8a2'), p => {
    p.add({ shape: all, colors: p.place, flat: 0.5, shade: (x, y) => 0.5 + y / 70 + noise(x / 11, y / 4, 5) * 0.35 })
    p.add({ shape: (x, y) => y > 62 - noise(x / 9, 1, 2) * 12, colors: C.grass, flat: 0.28, shadow: 0 })
  }],
  dusk: [ramp('#1a0d14', '#341520', '#5c2226', '#8d3c2a', '#c06a35', '#e8a852'), p => {
    p.add({ shape: all, colors: p.place, flat: 0.5, shade: (x, y) => 0.25 + y / 62 + noise(x / 12, y / 3.4, 5) * 0.3 })
    p.add({ shape: (x, y) => y > 66 - noise(x / 7, 1, 4) * 16, colors: C.night, flat: 0.14, shadow: 0 })
  }],
  night: [ramp('#07070f', '#0e1020', '#181c35', '#272e4e', '#3e4a6c', '#63718a'), p => {
    p.add({ shape: all, colors: p.place, flat: 0.4, shade: (x, y) => 0.45 + y / 80 + noise(x / 10, y / 5, 8) * 0.4 })
    for (let i = 0; i < 16; i++) p.dot(noise(i, 1, 3) * 63, noise(i, 5, 9) * 40, i % 3 ? '#7f8ca8' : '#f1ecd2')
    p.add({ shape: ell(50, 13, 8, 8), colors: ramp('#8d8f9a', '#c9c8bd', '#f3eed6'), round: 8, shadow: 0 })
    p.add({ shape: (x, y) => y > 70 - noise(x / 5, 2, 6) * 13, colors: C.night, flat: 0.1, shadow: 0 })
  }],
  grave: [ramp('#070b0c', '#0f1919', '#1a2b28', '#2a4439', '#45654e', '#719067'), p => {
    p.add({ shape: all, colors: p.place, flat: 0.45, shade: (x, y) => 0.4 + y / 75 + noise(x / 9, y / 4, 7) * 0.45 })
    for (const [x, y] of [[8, 60], [56, 56]]) p.add({ shape: any((a, b) => Math.abs(a - x) < 6 && b > y, ell(x, y, 6, 6)), colors: C.stone, round: 3, light: -0.24, shadow: 0 })
  }],
  hell: [ramp('#12060a', '#2b0a10', '#561415', '#8f2a18', '#cf5a20', '#f6a53c'), p => {
    p.add({ shape: all, colors: p.place, flat: 0.5, shade: (x, y) => 0.22 + (y / 80) ** 1.5 + Math.max(0, noise(x / 5, y / 12, 4) - 0.4) * (y / 60) })
  }],
  arcane: [ramp('#0b0714', '#1a0f2c', '#2e1c4c', '#49307a', '#6f51a6', '#a58bd0'), p => {
    p.add({ shape: all, colors: p.place, flat: 0.5, shade: (x, y) => 1.15 - Math.hypot(x - 32, y - 36) / 48 + Math.sin(Math.hypot(x - 32, y - 36) / 2.6) * 0.1 })
    for (let i = 0; i < 12; i++) p.dot(noise(i, 2, 5) * 63, noise(i, 7, 2) * 70, '#d9c4ff')
  }],
  chapel: [ramp('#140d0c', '#291a14', '#48301e', '#73502b', '#a87c3d', '#dfb865'), p => {
    p.add({ shape: all, colors: p.place, flat: 0.5, shade: (x, y) => 0.95 - y / 130 - Math.abs(x - 32) / 60 + (Math.abs(((x - 32) / (y + 18)) * 22) % 4 < 1.4 ? 0.28 : 0) })
  }],
  lair: [ramp('#0b0808', '#1c1210', '#33201a', '#533527', '#7c5337', '#b08150'), p => {
    p.add({ shape: all, colors: p.place, round: 1, light: -0.14, relief: (x, y) => noise(x / 5, y / 7, 2) * 5 + noise(x / 2, y / 2, 8) })
    for (const [x, h] of [[6, 18], [16, 10], [48, 12], [58, 20]]) p.add({ shape: poly([[x - 4, 0], [x + 4, 0], [x, h]]), colors: p.place, round: 3, light: -0.1, shadow: 0.3 })
  }],
}

/*
 * The tone of the faces: what a drawing asks for, the way it is drawn now. There are no cartoon looks
 * here: an open mouth is a set jaw, a smile is a scar of a mouth, a wide eye is a cold stare.
 */
const TONE = {
  mouth: { o: 'flat', smile: 'flat', missing: 'smirk', grin: 'grim', pout: 'frown' },
  eyes: { cross: 'angry', wide: 'round', happy: 'angry', wink: 'angry', side: 'angry', up: 'round' },
  brows: { up: 'flat', sad: 'flat', one: 'angry' },
  nose: 0.66,
}

/** The figure of the last card drawn, apart from its place: colours (RGBA), depth, and what lower.mjs needs to continue it. */
export let lastFront = null
/** While drawing for the holograms: what hides the body (a wall, a heap of gold) stays out. */
export const forHologram = { on: false }

/* Which piece a helper draws, for the 3D figures (engine.mjs, trace): only recorded, never drawn */
let calls = 0
const as = (part, fn) => (p, ...args) => {
  const outer = p.part, inst = p.inst
  p.part = outer || part
  p.inst = inst || ++calls
  const out = fn(p, ...args)
  p.part = outer
  p.inst = inst
  return out
}

/** A card: its place, dimmed around the edges, and whoever `draw` draws in front of it. */
export function card(place, draw, light = [32, 30, '#e8a24a', 0.3]) {
  if (trace.on) { // the figure alone, its layers kept apart
    const front = new Picture(W, H)
    draw(front)
    return front
  }
  const [colors, paint] = PLACES[place]
  const back = new Picture(W, H)
  back.place = colors
  paint(back)
  back.darken(all, (x, y) => Math.max(0.3, 1.02 - Math.hypot((x - 32) * 1.1, (y - 34) * 0.75) / 54))
  if (light) back.glow(light[0], light[1], 34, light[2], light[3])

  const front = new Picture(W, H)
  draw(front)
  // What the 3D hologram of the card is made of: whoever is drawn, without the place (see holo.mjs)
  lastFront = {
    color: front.render({ dither: 0.45 }), depth: Float32Array.from(front.depth), w: front.pw, h: front.ph,
    s: front.s, ramps: front.ramps, level: Float32Array.from(front.level), poles: front.poles,
  }
  front.darken((x, y) => y > 54, (x, y) => 1 - (y - 54) / 52)
  front.rim('#ffd9a0', 1, 0.35)
  back.glows.push(...front.glows)
  const out = back.render({ outline: false }), top = front.render({ dither: 0.45 })
  for (let i = 0; i < out.length; i += 4) if (top[i + 3]) top.copy(out, i, i, i + 4)
  return out
}

/** Rubs out part of what was drawn. */
export const vanish = (p, shape) => p.each(shape, (x, y, i) => { p.ramps[i] = null; p.fixed[i] = null })

/* ── People ─────────────────────────────────────────────────── */
export const body = as('body', (p, colors, { top = 50, w = 22, seed = 5, folds = 2 } = {}) => p.add({
  shape: blob([[CX, top], [CX + w * 0.5, top + 2], [CX + w * 0.95, top + 8], [CX + w * 1.2, 74], [CX + w * 1.2, 100], [CX - w * 1.2, 100], [CX - w * 1.2, 74], [CX - w * 0.95, top + 8], [CX - w * 0.5, top + 2]]),
  colors, round: 8, relief: (x, y) => noise((x + (y - 60) * (x < CX ? 0.4 : -0.4)) / 3, y / 15, seed) * folds * 1.5,
}))

export const neck = as('neck', (p, skin, w = 5) => p.add({ shape: poly([[CX - w, 42], [CX + w, 42], [CX + w + 2, 56], [CX - w - 2, 56]]), colors: skin, round: 5, light: -0.18, shadow: 0 }))

/** Breastplate and pauldrons. */
export const plate = as('plate', function plate(p, colors, trim = C.gold, { w = 19, size = 10 } = {}) {
  p.add({ shape: blob([[CX, 52], [CX + 13, 54], [CX + 16, 70], [CX + 12, 100], [CX - 12, 100], [CX - 16, 70], [CX - 13, 54]]), colors, round: 9, bumps: [[CX, 70, 1.5, 26, 2]] })
  for (const s of [-1, 1]) {
    p.add({ shape: ell(CX + s * w, 59, size, size * 0.8), colors, round: 7, light: 0.02, drop: [1, 4], shadow: 0.7 })
    p.add({ shape: both(ell(CX + s * w, 59, size, size * 0.8), but(all, ell(CX + s * w, 57, size, size * 0.8))), colors: trim, round: 2, shadow: 0 })
  }
  return p
})
const skull = (cx, cy, w, top, chin, jaw) => blob([[cx, top], [cx + w * 0.75, top + 3], [cx + w, cy - 3], [cx + w * 0.96, cy + 4], [cx + jaw, chin - 4], [cx + jaw * 0.5, chin], [cx - jaw * 0.5, chin], [cx - jaw, chin - 4], [cx - w * 0.96, cy + 4], [cx - w, cy - 3], [cx - w * 0.75, top + 3]])

/**
 * eyes: round, sleepy, angry, shut or glow, or null; color: the iris. brows: angry, evil, flat or null.
 * mouth: grin, flat, frown, teeth, smirk, fangs or null. scar: true, false, or by default one face in two.
 */
export function face(p, {
  cx = CX, cy = 33, w = 11.5, top = 18, chin = 48, jaw = 8, skin = C.blush, eyes = 'round', color = '#4a7a9a', gap = 5.4, nose = 1, noseColors,
  brows = 'flat', brow = C.brown, mouth = 'smile', ears = true, wrinkles = 0, warts = 0, gaunt = 1, scar = null,
} = {}) {
  p.faceAt = { cx, cy, w, top, chin, jaw: jaw * 1.1, skin, gap, eyes }
  const outer = p.part
  eyes = TONE.eyes[eyes] || eyes
  mouth = TONE.mouth[mouth] || mouth
  brows = TONE.brows[brows] || brows
  nose *= TONE.nose
  jaw *= 1.1
  const seed = w * 7.3 + top * 3.1 + chin * 5.7 + jaw * 11 + parseInt(color.slice(1), 16) % 97
  if (scar === null) scar = noise(seed, 1, 12) > 0.5
  p.part = 'face.ears'
  if (ears) for (const s of [-1, 1]) p.add({ shape: ell(cx + s * (w + 0.3), cy + 1.5, 2, 3.8), colors: skin, round: 3, light: -0.1, shadow: 0.3 })
  p.part = 'face'
  p.add({
    shape: skull(cx, cy, w, top, chin, jaw), colors: skin, round: 9, contrast: 1.22, light: -0.07,
    bumps: [
      [cx - 8, cy + 5.5, 3.2, 1.8, 2], [cx + 8, cy + 5.5, 3.2, 1.8, 2], [cx - 8, cy + 10.5, 2.6, 3.6, -2.2 * gaunt], [cx + 8, cy + 10.5, 2.6, 3.6, -2.2 * gaunt],
      [cx, chin - 2.5, 3.4, 1.8, 1.8], [cx - gap, cy - 3.6, 4, 1.1, 1.9], [cx + gap, cy - 3.6, 4, 1.1, 1.9],
      [cx - gap, cy, 3.6, 2.2, -2.6], [cx + gap, cy, 3.6, 2.2, -2.6], [cx, cy - 4, 0.8, 2.4, -0.9], [cx, cy + 12.6, 4, 0.8, -0.8],
    ],
    relief: (x, y) => noise(x / 1.6, y / 1.2, 4) * 0.5 + (wrinkles ? (y < cy - 5 ? Math.sin(y * 1.9) : Math.sin((x + y) * 1.3) * 0.5) * wrinkles * 0.7 : 0),
  })
  // The eyes are sunk: what is around them is in the dark, more on the side away from the light
  for (const s of [-1, 1]) if (eyes) p.darken(ell(cx + s * gap, cy - 0.4, 4, 3), s < 0 ? 0.55 : 0.4)
  p.darken((x, y) => x > cx + 4 && y > cy - 14 && y < chin + 2, (x) => Math.max(0.6, 1 - (x - cx - 4) * 0.045))
  p.part = 'face.warts'
  for (let i = 0; i < warts; i++) p.add({ shape: ell(cx - 7 + noise(i, 3, 4) * 14, cy + 4 + noise(i, 8, 2) * 9, 1, 1), colors: skin, round: 1, light: 0.08, shadow: 0.3 })
  if (scar) {
    const s = noise(seed, 5, 3) > 0.5 ? 1 : -1, x = cx + s * (gap + 0.5)
    const cutLine = noise(seed, 9, 7) > 0.5
      ? [[x - s * 2, cy - 8], [x - s * 0.4, cy - 4], [x + s * 0.6, cy + 3], [x - s * 0.4, cy + 9]]
      : [[cx + s * 9.5, cy + 2.6], [cx + s * 6, cy + 5.4], [cx + s * 2.6, cy + 6.6]]
    p.hair(cutLine, skin[1]).hair(cutLine.map(([a, b]) => [a + 0.5, b]), skin[Math.min(5, skin.length - 1)])
    for (const [a, b] of cutLine.slice(1, -1)) p.hair([[a - 1, b - 0.5], [a + 1.5, b + 0.5]], skin[1])
  }
  eyesOf(p, { cx, cy, gap, style: eyes, color, skin })
  p.part = 'face.brows'
  if (brows) browsOf(p, { cx, cy, gap, style: brows, colors: brow })
  mouthOf(p, { cx, y: cy + 10.5, style: mouth, skin })
  p.part = 'face.nose'
  if (nose) {
    p.add({ shape: any(poly([[cx - 0.9, cy - 2.4], [cx + 0.9, cy - 2.4], [cx + 1.5 + nose, cy + 5.4], [cx, cy + 6.4], [cx - 1.5 - nose, cy + 5.4]])), colors: noseColors || skin, round: 2.2, light: 0.04, drop: [1.5, 1.5], shadow: 0.5 })
    p.speck(cx - 1.4, cy + 5.6, '#120a0e').speck(cx + 1.2, cy + 5.6, '#120a0e')
  }
  p.part = outer
  return p
}

function eyesOf(p, { cx, cy, gap, style, color, skin }) {
  if (!style) return
  for (const s of [-1, 1]) {
    const x = cx + s * gap
    if (style === 'shut') {
      p.hair([[x - 3, cy], [x - 1, cy + 1], [x + 1, cy + 1], [x + 3, cy]], '#0c0709').hair([[x - 2.4, cy + 1.2], [x, cy + 1.8], [x + 2.4, cy + 1.2]], '#2a171a')
      continue
    }
    if (style === 'glow') {
      p.paint(ell(x, cy, 3.4, 2.4), '#070508')
      p.paint(both(ell(x, cy, 2.4, 1.5), (a, b) => b > cy - 0.8 - (a - x) * s * 0.35), color).paint(ell(x, cy + 0.2, 0.9, 0.6), '#fffbe0').glow(x, cy, 8, color, 0.75)
      continue
    }
    // Almond-shaped, cut by a heavy lid that falls towards the nose
    const tilt = style === 'angry' ? 0.42 : style === 'sleepy' ? -0.05 : 0.18
    const lid = (a) => cy - (style === 'sleepy' ? 0.1 : 1) - (a - x) * s * tilt
    const open = both(ell(x, cy, 3.1, 1.7), (a, b) => b > lid(a))
    p.paint(ell(x, cy, 3.7, 2.2), '#0d080b').paint(open, s < 0 ? '#c9bda2' : '#8f8673')
    p.paint(both(ell(x - s * 0.3, cy + 0.1, 1.35, 1.5), (a, b) => b > lid(a)), color).paint(ell(x - s * 0.3, cy + 0.1, 0.55, 0.8), '#060407').speck(x - s * 0.3 - 0.5, cy - 0.5, s < 0 ? '#fff6e0' : '#b8b0a0')
    p.hair([[x - 3.2, lid(x - 3.2)], [x + 3.2, lid(x + 3.2)]], '#050305')
    p.hair([[x - 2.4, cy + 2.6], [x, cy + 3.1], [x + 2.4, cy + 2.6]], skin[1])
  }
}
function browsOf(p, { cx, cy, gap, style, colors }) {
  const at = { angry: [2.2, -1.2], flat: [1, 0], evil: [2.4, -2.6] }[style]
  for (const s of [-1, 1]) {
    p.add({ shape: stroke([[cx + s * (gap - 3.8), cy - 4.4 + at[0], 1], [cx + s * gap, cy - 4.8 + (at[0] + at[1]) / 2, 1.3], [cx + s * (gap + 4), cy - 4 + at[1], 0.5]]), colors, round: 1.4, light: 0.02, relief: strands(0.9, 0.6, 2, 3), drop: [0, 1], shadow: 0.55 })
  }
}
function mouthOf(p, { cx, y, style, skin }) {
  const ink = '#12070b', teeth = '#cdbf9c'
  const under = () => p.hair([[cx - 2, y + 2.4], [cx + 2, y + 2.4]], skin[1])
  if (style === 'flat') { p.path([[cx - 3.6, y + 0.5], [cx, y], [cx + 3.6, y + 0.5]], ink); under() }
  if (style === 'frown') { p.path([[cx - 4.4, y + 1.8], [cx - 2.4, y + 0.2], [cx + 2.4, y + 0.2], [cx + 4.4, y + 1.8]], ink); under() }
  if (style === 'smirk') { p.path([[cx - 4, y + 1], [cx + 2, y + 0.6], [cx + 4.6, y - 0.8]], ink); under() }
  if (style === 'grim') { // teeth set, the lips drawn back from them
    p.paint(poly([[cx - 4.6, y - 0.8], [cx + 4.6, y - 0.8], [cx + 3.6, y + 2], [cx - 3.6, y + 2]]), ink).paint(poly([[cx - 3.6, y - 0.3], [cx + 3.6, y - 0.3], [cx + 3, y + 1.4], [cx - 3, y + 1.4]]), teeth)
    for (let x = -3; x <= 3; x += 1.5) p.hair([[cx + x, y - 0.4], [cx + x, y + 1.4]], '#4a3c30')
    p.hair([[cx - 3.4, y + 0.6], [cx + 3.4, y + 0.6]], '#2a1c1a')
  }
  if (style === 'teeth') {
    p.paint(poly([[cx - 6, y - 2], [cx + 6, y - 2], [cx + 5.6, y + 2.8], [cx - 5.6, y + 2.8]]), ink)
    for (let x = -5; x <= 4; x += 1.5) {
      p.paint(poly([[cx + x, y - 1.6], [cx + x + 1.4, y - 1.6], [cx + x + 0.7, y + 0.9]]), teeth).paint(poly([[cx + x + 0.7, y + 2.4], [cx + x + 2, y + 2.4], [cx + x + 1.4, y]]), '#a39476')
    }
  }
  if (style === 'fangs') {
    p.path([[cx - 5, y - 0.6], [cx - 3, y], [cx + 3, y], [cx + 5, y - 0.6]], ink)
    for (const s of [-1, 1]) p.paint(poly([[cx + s * 2.8 - 0.9, y], [cx + s * 2.8 + 0.9, y], [cx + s * 2.8, y + 4]]), '#e6dcc0').speck(cx + s * 2.8, y + 4, '#8f2b29').speck(cx + s * 2.8, y + 4.6, '#8f2b29')
  }
}
/** Blood that splashed and ran. points: [x, y, how far it ran]. */
export const gore = as('gore', (p, points) => {
  for (const [x, y, run = 4] of points) {
    p.stain(any(ell(x, y, 1.6, 1.2), stroke([[x, y, 0.8], [x + 0.4, y + run, 0.3]]), ell(x + 2.4, y - 1, 0.7, 0.6), ell(x - 2, y + 1.4, 0.6, 0.5)), C.crimson, -0.04)
  }
  return p
})

/* ── Hair ───────────────────────────────────────────────────── */
export const beard = as('beard', (p, colors, { top = 38, long = 60, w = 11, seed = 4, gap = true } = {}) => {
  const shape = blob([[CX - w, top], [CX - w * 0.6, top + 5], [CX, top + 3], [CX + w * 0.6, top + 5], [CX + w, top], [CX + w * 1.05, top + 9], [CX + w * 0.62, long - 4], [CX, long], [CX - w * 0.62, long - 4], [CX - w * 1.05, top + 9]])
  p.add({ shape: gap ? but(shape, ell(CX, 44.5, 3.4, 1.5)) : shape, colors, round: 5, relief: strands(3.4, 1.6, 8, seed), contrast: 1.15, drop: [1, 2] })
  return gap ? p.paint(ell(CX, 44.5, 3.2, 1.2), '#1a0a10') : p
})

export const moustache = as('moustache', (p, colors, { w = 9, y = 41.5, curl = 0 } = {}) => p.add({
  shape: mirror(blob([[CX, y - 1], [CX - w * 0.5, y - 1.4], [CX - w, y + 1 - curl * 4], [CX - w * 0.6, y + 2.4], [CX, y + 2]]), CX), colors, round: 2, relief: strands(1.4, 3, 1.8, 3), light: 0.06, drop: [0, 2],
}))

export const hair = as('hair', (p, colors, points, { seed = 3, light = 0, drop = [1, 2] } = {}) => p.add({ shape: blob(points), colors, round: 5, relief: strands(3.4, 1.6, 8, seed, 0.2), light, contrast: 1.15, drop }))

export const longHair = as('longHair', (p, colors, { w = 14, long = 62, seed = 6 } = {}) => p.add({ shape: blob([[CX, 15], [CX + w * 0.8, 18], [CX + w, 32], [CX + w * 1.1, long - 6], [CX + w * 0.5, long], [CX - w * 0.5, long], [CX - w * 1.1, long - 6], [CX - w, 32], [CX - w * 0.8, 18]]), colors, round: 6, relief: strands(3.6, 1.8, 10, seed), light: -0.14, shadow: 0 }))

/* ── Headgear ───────────────────────────────────────────────── */
export const hood = as('hood', function hood(p, colors, { top = 11, w = 16, hole = [11, 14], peak = 0, back = false } = {}) {
  const outer = blob([[CX + peak, top], [CX + w * 0.66, top + 6], [CX + w, 30], [CX + w * 1.06, 44], [CX + w * 0.95, 60], [CX - w * 0.95, 60], [CX - w * 1.06, 44], [CX - w, 30], [CX - w * 0.66, top + 6]])
  if (back) return p.add({ shape: outer, colors, round: 7, light: -0.36, shadow: 0 })
  return p.add({ shape: but(outer, ell(CX, 35, hole[0], hole[1])), colors, round: 4, depth: 1.1, relief: (x, y) => noise((x - CX) / 2.4, y / 10, 9) * 2, shadow: 0.7, drop: [2, 4] })
})
export const helmet = as('helmet', (p, colors, { top = 11, brim = 28, w = 13.5, nasal = true, trim = C.gold } = {}) => {
  p.add({ shape: blob([[CX, top], [CX + w * 0.72, top + 3], [CX + w, brim - 6], [CX + w, brim], [CX - w, brim], [CX - w, brim - 6], [CX - w * 0.72, top + 3]]), colors, round: 7, bumps: [[CX, top + 8, 1.2, 12, 1.8]], drop: [1, 4], shadow: 0.7 })
  p.add({ shape: poly([[CX - w - 0.5, brim - 3], [CX + w + 0.5, brim - 3], [CX + w + 0.5, brim + 0.6], [CX - w - 0.5, brim + 0.6]]), colors: trim, round: 2, drop: [0, 2] })
  if (nasal) p.add({ shape: poly([[CX - 1.6, brim - 1], [CX + 1.6, brim - 1], [CX + 1.4, brim + 9], [CX - 1.4, brim + 9]]), colors, round: 2, light: 0.08 })
  return p
})
export const crown = as('crown', (p, colors = C.brass, { y = 20, w = 12, h = 8, gems = '#c03a3a' } = {}) => {
  const tips = [-1, -0.5, 0, 0.5, 1].map((k, i) => poly([[CX + k * w - 2.6, y], [CX + k * w + 2.6, y], [CX + k * w * 1.1, y - h - (i % 2 ? 0 : 3)]]))
  p.add({ shape: any(...tips, poly([[CX - w - 1.5, y - 2], [CX + w + 1.5, y - 2], [CX + w, y + 4], [CX - w, y + 4]])), colors, round: 2.5, light: 0.06, drop: [1, 3] })
  for (const k of [-0.6, 0, 0.6]) p.paint(ell(CX + k * w, y + 1, 1.5, 1.4), gems).dot(CX + k * w - 0.5, y + 0.4, '#ffd9c0')
  return p
})
export const mitre = as('mitre', (p, colors, trim = C.gold, { top = 1, w = 11 } = {}) => {
  p.add({ shape: blob([[CX, top], [CX + w * 0.8, top + 12], [CX + w, 24], [CX + w * 0.8, 27], [CX - w * 0.8, 27], [CX - w, 24], [CX - w * 0.8, top + 12]]), colors, round: 5, drop: [1, 3] })
  p.add({ shape: any(poly([[CX - 1.3, top + 4], [CX + 1.3, top + 4], [CX + 1.3, 25], [CX - 1.3, 25]]), poly([[CX - 5, top + 11], [CX + 5, top + 11], [CX + 5, top + 14], [CX - 5, top + 14]]), poly([[CX - w, 23], [CX + w, 23], [CX + w - 1, 27], [CX - w + 1, 27]])), colors: trim, round: 1.5, light: 0.06, shadow: 0.2 })
  return p
})
export const halo = as('halo', (p, y = 10, color = '#ffe07a') => {
  p.paint(but(ell(CX, y, 13, 3.6), ell(CX, y, 10.5, 1.8)), color).glow(CX, y, 20, color, 0.55)
  return p
})

/* ── Things in hand ─────────────────────────────────────────── */
export const shield = as('shield', (p, x, y, r, colors, rim = C.iron, boss = C.gold) => {
  p.add({ shape: ell(x, y, r, r), colors: rim, round: 2, light: 0.08, drop: [1, 4], shadow: 0.7 })
  p.add({ shape: ell(x, y, r - 2, r - 2), colors, round: r, relief: (a) => (Math.floor(a) % 5 === 0 ? -0.8 : 0), shadow: 0 })
  return p.add({ shape: ell(x, y, r * 0.28, r * 0.28), colors: boss, round: 3, light: 0.12 })
})

export const kite = as('kite', (p, x, y, w, h, colors, rim = C.gold) => {
  const shape = (k) => blob([[x, y - h * k], [x + w * k, y - h * 0.8 * k], [x + w * k, y], [x, y + h * k], [x - w * k, y], [x - w * k, y - h * 0.8 * k]])
  return p.add({ shape: shape(1), colors: rim, round: 2, light: 0.06, drop: [1, 4], shadow: 0.7 }).add({ shape: shape(0.8), colors, round: 6, shadow: 0 })
})

export const sword = as('sword', (p, x1, y1, x2, y2, { w = 2.6, colors = C.steel, hilt = C.gold } = {}) => {
  const d = Math.hypot(x2 - x1, y2 - y1), dx = (x2 - x1) / d, dy = (y2 - y1) / d
  p.add({ shape: stroke([[x1, y1, w], [x2 - dx * 5, y2 - dy * 5, w * 0.9], [x2, y2, 0.4]]), colors, round: 2, light: 0.1 })
  p.add({ shape: stroke([[x1 - dy * 6, y1 + dx * 6, 1.6], [x1 + dy * 6, y1 - dx * 6, 1.6]]), colors: hilt, round: 2, light: 0.1 })
  return p.add({ shape: any(stroke([[x1, y1, 1.5], [x1 - dx * 7, y1 - dy * 7, 1.5]]), ell(x1 - dx * 8, y1 - dy * 8, 2, 2)), colors: hilt, round: 2 })
})

export const pole = as('pole', (p, x1, y1, x2, y2, colors = C.leather, r = 1.5) => {
  (p.poles ||= []).push([x1, y1, x2, y2, colors, r]) // the ones the card cuts go on to the ground in the hologram
  return p.add({ shape: stroke([[x1, y1, r], [x2, y2, r]]), colors, round: 2, light: 0.1, shadow: 0.4 })
})

export const bow = as('bow', (p, x, y, h, { colors = C.leather, s = -1, arrow = true, string = '#d8ccac' } = {}) => {
  p.add({ shape: stroke([[x - s * 3, y - h, 0.8], [x + s * 3, y - h * 0.55, 1.8], [x + s * 5, y, 2], [x + s * 3, y + h * 0.55, 1.8], [x - s * 3, y + h, 0.8]]), colors, round: 2, light: 0.14 })
  p.path([[x - s * 3, y - h], [x - s * (arrow ? 9 : 3), y], [x - s * 3, y + h]], string)
  if (arrow) p.line(x - s * 9, y, x + s * 10, y, '#b78a55').paint(poly([[x + s * 9, y - 2], [x + s * 14, y + 0.5], [x + s * 9, y + 3]]), '#dfe2d8')
  return p
})

export const hand = as('hand', (p, x, y, skin, r = 3.4) => p.add({ shape: ell(x, y, r, r * 0.95), colors: skin, round: 3, relief: (a) => (Math.floor(a) % 2 ? 0 : -0.5), light: 0.04 }))

export const book = as('book', (p, x, y, colors = C.blood, w = 9) => {
  p.add({ shape: poly([[x - w, y - 5], [x, y - 3], [x + w, y - 5], [x + w, y + 6], [x, y + 8], [x - w, y + 6]]), colors, round: 2, drop: [1, 3] })
  p.add({ shape: poly([[x - w + 1.4, y - 6], [x, y - 4], [x + w - 1.4, y - 6], [x + w - 1.4, y + 4], [x, y + 6], [x - w + 1.4, y + 4]]), colors: C.bone, round: 2, light: 0.12, shadow: 0 }).line(x, y - 4, x, y + 5, '#6b5a44')
  for (let k = -3; k < 3; k += 2) p.line(x - w + 3, y + k, x - 2, y + k + 1, '#8d7a5c').line(x + 2, y + k + 1, x + w - 3, y + k, '#8d7a5c')
  return p
})

export const orb = as('orb', (p, x, y, r, colors, glow) => p.add({ shape: ell(x, y, r, r), colors, round: r, light: 0.18, shadow: 0.3 }).dot(x - r * 0.4, y - r * 0.5, '#ffffff').glow(x, y, r * 3.6, glow, 0.8))

export const flame = as('flame', (p, x, y, s = 1) => {
  p.paint(blob([[x, y - 8 * s], [x + 3 * s, y - 3 * s], [x + 2.4 * s, y + 1], [x - 2.4 * s, y + 1], [x - 3 * s, y - 3 * s]]), '#e8622a').paint(blob([[x, y - 5 * s], [x + 1.8 * s, y - 2 * s], [x, y + 0.8], [x - 1.8 * s, y - 2 * s]]), '#ffd45a')
  return p.glow(x, y - 2 * s, 13 * s, '#ff7a24', 0.7)
})

export const bones = as('bones', (p, { cx = CX, cy = 32, s = 1, colors = C.bone, lights = '#ffb04a', jaw = 0 } = {}) => {
  const X = v => cx + v * s, Y = v => cy + v * s
  p.add({ shape: blob([[X(-7), Y(7)], [X(7), Y(7)], [X(7), Y(13 + jaw)], [X(4), Y(17 + jaw)], [X(-4), Y(17 + jaw)], [X(-7), Y(13 + jaw)]]), colors, round: 4, light: -0.1, shadow: 0.4 })
  if (jaw) p.paint(poly([[X(-5), Y(10)], [X(5), Y(10)], [X(5), Y(11.5 + jaw)], [X(-5), Y(11.500 + jaw)]]), '#12080c')
  p.add({ shape: blob([[X(0), Y(-17)], [X(9), Y(-14)], [X(12.5), Y(-5)], [X(11), Y(4)], [X(6), Y(7)], [X(6), Y(10.5)], [X(-6), Y(10.5)], [X(-6), Y(7)], [X(-11), Y(4)], [X(-12.5), Y(-5)], [X(-9), Y(-14)]]), colors, round: 9 * s, drop: [1, 3] })
  for (const k of [-1, 1]) {
    p.paint(ell(X(k * 5), Y(0), 3.9 * s, 3.7 * s), '#0d080c')
    if (lights) p.paint(ell(X(k * 5), Y(0.3), 1.5 * s, 1.5 * s), lights).dot(X(k * 5) - 0.5, Y(-0.2), '#fffbe0').glow(X(k * 5), Y(0), 8 * s, lights, 0.7)
  }
  p.paint(poly([[X(0), Y(3)], [X(2), Y(6.6)], [X(-2), Y(6.6)]]), '#0d080c')
  for (let x = -4; x <= 4; x += 2) p.line(X(x), Y(8), X(x), Y(10), '#2a1c1a').line(X(x), Y(12 + jaw), X(x), Y(13.5 + jaw), '#2a1c1a')
  if (!jaw) p.line(X(-6), Y(11), X(6), Y(11), '#150c10')
  return p
})
export const wings = as('wings', (p, colors, { y = 46, span = 30, up = 34, feathers = 6, light = -0.12 } = {}) => {
  for (const s of [-1, 1]) for (let i = feathers - 1; i >= 0; i--) {
    const t = i / (feathers - 1)
    p.add({ shape: stroke([[CX + s * 8, y + t * 10, 4], [CX + s * (span * (0.62 + 0.3 * t)), y - up * (1 - t) + 6, 4.4], [CX + s * (span * (0.95 - 0.12 * t)), y - up * (1 - t) * 0.5 + 16 + t * 14, 1]]), colors, round: 3, light: light + (1 - t) * 0.08, shadow: 0.4 })
  }
  return p
})

export const batWings = as('batWings', (p, colors, { y = 50, span = 31, up = 34 } = {}) => {
  for (const s of [-1, 1]) {
    const X = v => CX + s * v
    p.add({ shape: poly([[X(8), y + 10], [X(12), y - up * 0.7], [X(span * 0.62), y - up], [X(span), y - up * 0.8], [X(span * 0.92), y - up * 0.2], [X(span), y + 4], [X(span * 0.7), y], [X(span * 0.62), y + 14], [X(16), y + 6]]), colors, round: 4, light: -0.2, shadow: 0 })
    for (const [a, b] of [[span * 0.95, y - up * 0.78], [span * 0.95, y + 2], [span * 0.62, y + 12]]) p.add({ shape: stroke([[X(span * 0.5), y - up * 0.86, 1.4], [X(a), b, 0.5]]), colors, round: 1, light: 0.06, shadow: 0 })
  }
  return p
})

export { all, any, blob, both, but, ell, hex, mirror, noise, poly, ramp, strands, stroke }
