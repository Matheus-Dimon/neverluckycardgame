import { any, blob, both, but, ell, mirror, noise, poly, ramp, stroke } from './engine.mjs'

/* Pieces shared by the portraits (96 x 112, eyes around y = 50). */

export const C = {
  // skins
  pale: ramp('#0d0a12', '#2a1d2b', '#56363c', '#85594f', '#b3836a', '#d3ab87', '#ecd2ac'),
  tan: ramp('#0c0910', '#271922', '#4d2d2c', '#774a38', '#a06b4b', '#c28f66', '#dfb688'),
  dark: ramp('#0a080d', '#1d141c', '#382329', '#573632', '#7a4f3f', '#9c6c50', '#c19069'),
  corpse: ramp('#0a0b10', '#1c2230', '#374250', '#5a6a6f', '#83958f', '#adbcab', '#d6dfc6'),
  ash: ramp('#0b0a11', '#25222f', '#474353', '#6f6b76', '#989398', '#beb9b4', '#e3ded0'),
  rot: ramp('#080b0b', '#17221d', '#2d3f2d', '#4a5f3b', '#6d834c', '#95a565', '#c2c98a'),
  orc: ramp('#070b0a', '#13211c', '#25392a', '#3b5535', '#577542', '#7c9855', '#a9bb75'),
  bone: ramp('#0c0a0e', '#29222a', '#50443f', '#7f6f5b', '#ad9b78', '#d3c49b', '#f1e7c4'),
  stone: ramp('#0a0a0f', '#1d1f2a', '#353945', '#525761', '#747a7f', '#9aa09d', '#c3c7bb'),
  // hair
  black: ramp('#07060b', '#100e17', '#1d1a27', '#2f2a3a', '#494257', '#6a6178'),
  brown: ramp('#0a070a', '#1c1114', '#33201d', '#503326', '#744d33', '#9b6e47'),
  red: ramp('#0d060a', '#2b0f14', '#541b1a', '#832e1f', '#b14a27', '#d97a3d'),
  blond: ramp('#100a0c', '#33211a', '#644423', '#9a722f', '#cda347', '#f0d480'),
  grey: ramp('#0a0a10', '#20202a', '#3b3b47', '#5f5f69', '#8b8a8d', '#b9b6af', '#dedacb'),
  white: ramp('#101018', '#2f313f', '#5a5d6a', '#8d9095', '#bec0ba', '#e6e4d4'),
  // cloth, leather and metal
  night: ramp('#06060a', '#0d0d15', '#171825', '#252839', '#393e54', '#565d76'),
  blood: ramp('#0a0509', '#1f0a12', '#3d0f19', '#641a21', '#8f2b29', '#bb4a37'),
  moss: ramp('#07080a', '#111711', '#1e291c', '#304028', '#485b36', '#677a4a'),
  violet: ramp('#08060d', '#170f20', '#2b1a39', '#452a55', '#654173', '#8c6293'),
  leather: ramp('#08060a', '#191114', '#2e1f1d', '#4a3329', '#6b4c38', '#91704f'),
  blue: ramp('#06070d', '#0f1524', '#1a2640', '#2a3c5e', '#42597f', '#677fa1'),
  steel: ramp('#07080d', '#171a24', '#2d323f', '#4b525e', '#757d85', '#a7aeae', '#dde0d6'),
  gold: ramp('#0e0809', '#321a12', '#613619', '#996022', '#cd9434', '#efc85c', '#fff0b0'),
  iron: ramp('#060609', '#12121a', '#22242e', '#373a44', '#545860', '#7c8083'),
  fur: ramp('#08070b', '#17131a', '#2b2329', '#46393a', '#68564f', '#92806c'),
}

const MOODS = {
  //         eyes open   inner brow, outer brow (y)   corners of the mouth, opening
  calm:      { open: 2, inner: 0, outer: 0, corner: 0, gape: 0 },
  happy:     { open: 1, inner: -1, outer: -1, corner: -2, gape: 0, grin: true },
  sad:       { open: 1, inner: -2, outer: 2, corner: 1, gape: 0 },
  angry:     { open: 2, inner: 2, outer: -2, corner: 1, gape: 0, teeth: true },
  surprised: { open: 3, inner: -3, outer: -2, corner: 0, gape: 3 },
  smug:      { open: 1, inner: 1, outer: -1, corner: -2, gape: 0, lopsided: true },
}

export const headShape = (cx, { top, chin, w, jaw, cy }) => blob([
  [cx, top], [cx + w * 0.72, top + 5], [cx + w, cy - 5], [cx + w * 0.94, cy + 8], [cx + jaw, chin - 8], [cx + jaw * 0.45, chin],
  [cx - jaw * 0.45, chin], [cx - jaw, chin - 8], [cx - w * 0.94, cy + 8], [cx - w, cy - 5], [cx - w * 0.72, top + 5],
])

/* Which piece a helper draws, for the 3D figures (engine.mjs, trace): only recorded, never drawn */
let calls = 0
const as = (part, fn) => (p, ...args) => {
  const outer = p.part, inst = p.inst
  p.part = outer || part
  p.inst = inst || `f${++calls}`
  const out = fn(p, ...args)
  p.part = outer
  p.inst = inst
  return out
}

/**
 * A human head, lit from the side.
 * eyes: { color, glow, blind, shut }; age adds wrinkles; gaunt hollows the cheeks; fair rounds them, and the
 * lips and the lashes are drawn.
 */
function faceOf(p, {
  cx = 48, cy = 50, top = 24, chin = 76, w = 17, jaw = 11, skin = C.pale, mood = 'calm',
  eyes = { color: '#7b9db5' }, brow = '#140f16', thick = 2, age = 0, gaunt = 0.6, nose = 1, lips = null, soft = false, tired = 0, fair = false,
}) {
  p.faceAt = { cx, cy, w, top, chin, jaw, skin, eyes }
  const m = MOODS[mood] || MOODS.calm
  const bumps = [
    [cx - 7.5, cy, 5.4, 3.6, -3.4], [cx + 7.5, cy, 5.4, 3.6, -3.4],
    [cx - 7, cy - 5.5, 6.5, 2, soft ? 0.9 : 1.9], [cx + 7, cy - 5.5, 6.5, 2, soft ? 0.9 : 1.9],
    [cx, cy + 3, 1.9, 7, 2.2 * nose], [cx, cy + 9.2, 3, 2.2, 2.9 * nose], [cx, cy + 12.4, 3, 1.2, -1.6],
    [cx - 11, cy + 7, 4.6, 3, fair ? 0.9 : 1.9], [cx + 11, cy + 7, 4.6, 3, fair ? 0.9 : 1.9],
    [cx - 10, cy + 15, 4, 5, -2.6 * gaunt], [cx + 10, cy + 15, 4, 5, -2.6 * gaunt],
    [cx, cy + 15.5, 4.6, 1.2, 1], [cx, cy + 19.6, 4, 1.5, fair ? 0.7 : 1.4], [cx, cy + 22, 4.5, 1, fair ? -0.4 : -0.9],
    [cx, chin - 3.4, 4.6, 3, 1.7],
  ]
  if (age) {
    for (const s of [-1, 1]) {
      bumps.push([cx + s * 7, cy + 12.5, 1.1, 4, -1.6 * age], [cx + s * 8, cy + 4.4, 4, 0.8, -1.2 * age])
    }
    bumps.push([cx, top + 11, 9, 0.8, -1 * age], [cx, top + 15, 10, 0.8, -0.9 * age])
  }
  p.add({
    shape: headShape(cx, { top, chin, w, jaw, cy }), colors: skin, round: 13, depth: 1, bumps, contrast: fair ? 0.86 : 1.12, light: fair ? 0.12 : -0.04,
    relief: age ? (x, y) => noise(x / 2.2, y / 1.6, 4) * 0.8 * age : undefined,
  })
  if (tired) for (const s of [-1, 1]) p.darken(ell(cx + s * 7.5, cy + 3, 5, 2), 1 - 0.35 * tired)

  // Eyes: almond-shaped, sunk in their sockets, the upper lid cutting the iris
  for (const s of [-1, 1]) {
    const ex = cx + s * 7.5
    if (eyes.hidden === s || eyes.hidden === 'both') continue
    const open = eyes.shut ? 0 : m.open
    const dark = skin[0]
    p.darken(ell(ex, cy - 0.5, 5.6, fair ? 3 : 3.8), (s < 0 ? 0.66 : 0.52) + (fair ? 0.14 : 0))
    if (!open) { p.path([[ex - 4, cy + 0.5], [ex - 1.5, cy + 1.4], [ex + 1.5, cy + 1.4], [ex + 4, cy + 0.5]], dark); continue }
    const tall = [0, 1.7, 2.1, 2.9][open], tilt = mood === 'angry' ? 0.3 : open === 3 ? 0 : 0.1
    const lid = (x) => cy - tall * 0.62 - (x - ex) * s * tilt
    const inside = (shape) => both(shape, (x, y) => y > lid(x))
    p.paint(ell(ex, cy + 0.2, 4.9, tall + 0.8), '#0d080c')
    p.paint(inside(ell(ex, cy + 0.2, 4.2, tall)), eyes.blind ? '#c4c8c4' : eyes.black ? '#0e0a10' : s < 0 ? '#bdae98' : '#857a74')
    if (!eyes.blind) {
      p.paint(inside(ell(ex, cy + 0.2, 1.9, 2.1)), eyes.color)
      if (eyes.glow) p.paint(inside(ell(ex, cy + 0.2, 0.9, 1)), '#fffbe0').glow(ex, cy, 8, eyes.color, 0.75)
      else p.paint(inside(ell(ex, cy + 0.2, 0.85, 1.1)), '#080509').paint(ell(ex - 0.9, cy - 0.5, 0.5, 0.45), s < 0 ? '#f0e8d6' : '#aaa8a8')
    }
    p.hair([[ex - 4.6, lid(ex - 4.6) + 0.7], [ex - 2, lid(ex - 2)], [ex + 2, lid(ex + 2)], [ex + 4.6, lid(ex + 4.6) + 0.7]], dark).hair([[ex - 4, lid(ex - 4) + 0.2], [ex + 4, lid(ex + 4) + 0.2]], dark)
    if (fair) p.hair([[ex + s * 4, lid(ex + s * 4) + 0.3], [ex + s * 6, lid(ex + s * 4) - 1.2]], dark)
    p.hair([[ex - 3.4, cy + tall + 1], [ex, cy + tall + 1.6], [ex + 3.4, cy + tall + 1]], skin[1])
  }

  // Eyebrows: hairs, not a bar
  if (brow) for (const s of [-1, 1]) {
    for (let k = 0; k <= 8; k += 0.5) {
      const t = k / 8
      const y = cy - 4.6 + m.inner * (1 - t) + m.outer * t - Math.sin(t * Math.PI) * 1.2 - (m.lopsided && s > 0 ? 1.5 : 0)
      const h = thick * (k > 6 ? 0.6 : 1) * (0.8 + noise(k * 1.7, s + 2, 5) * 0.5)
      p.hair([[cx + s * (3 + k), y + h], [cx + s * (3.8 + k), y]], brow)
    }
    if (mood === 'angry') p.hair([[cx + s * 1.2, cy - 6], [cx + s * 1.6, cy - 2.6]], skin[0]).hair([[cx + s * 2.2, cy - 6.4], [cx + s * 2.4, cy - 4]], skin[1])
  }

  // Mouth
  const my = cy + 17
  const ink = skin[0], lip = lips ? ramp(lips)[0] : skin[2]
  if (m.gape) {
    p.paint(ell(cx, my + 1.5, 3.6, m.gape + 0.6), '#12070b')
    for (const x of [-1, 0, 1]) p.dot(cx + x, my - 1, [150, 138, 120])
  } else {
    if (lips && fair) p.paint(any(ell(cx - 1.5, my - 0.5, 2.3, 1.1), ell(cx + 1.5, my - 0.5, 2.3, 1.1)), lips).paint(ell(cx, my + (m.grin ? 2.6 : 1.6), 3.1, 1.3), lips).paint(ell(cx - 0.8, my + (m.grin ? 2.5 : 1.5), 1.2, 0.4), '#e89a92')
    for (let x = fair ? -4 : -6; x <= (fair ? 4 : 6); x++) {
      const t = Math.abs(x) / 6
      const side = m.lopsided ? (x > 0 ? 1.4 : 0.2) : 1
      p.dot(cx + x, my + 0.4 + m.corner * t * t * side, ink)
    }
    if (m.grin) for (let x = -3; x <= 3; x++) p.dot(cx + x, my + 1, [186, 172, 148]).dot(cx + x, my + 2, ink)
    if (lips && !fair) for (let x = -3; x <= 3; x++) p.dot(cx + x, my - 1, lip).dot(cx + x, my + (m.grin ? 3 : 2), lip)
    if (!lips && !m.grin) for (let x = -2; x <= 2; x++) p.dot(cx + x, my + 3, skin[2])
  }
  for (const s of [-1, 1]) p.dot(cx + s * 2, cy + 11, ink)
  return p
}

export const face = as('face', faceOf)

export const ears = as('face.ears', (p, { cx = 48, cy = 52, w = 17, skin = C.pale }) => {
  for (const s of [-1, 1]) p.add({ shape: ell(cx + s * (w + 0.5), cy + 1, 3, 5.5), colors: skin, round: 3, shadow: 0, bumps: [[cx + s * (w + 1), cy, 1.5, 3, -2]] })
})

export const neck = as('neck', (p, { cx = 48, skin = C.pale, w = 7.5, top = 66 }) =>
  p.add({ shape: poly([[cx - w, top], [cx + w, top], [cx + w + 4, 96], [cx - w - 4, 96]]), colors: skin, round: 8, light: -0.16, shadow: 0, bumps: [[cx - 2, 84, 1.5, 9, 1], [cx + 3, 84, 1.5, 9, 1]] }))

/** Strands: a relief with the noise stretched along (dx, dy). */
export const strands = (amp = 2, sx = 1.5, sy = 9, seed = 3, lean = 0) => (x, y) => noise((x + y * lean) / sx, y / sy, seed) * amp

export const shoulders = as('body', (p, { cx = 48, colors, top = 84, w = 40, drop = 12, folds = 2.2, seed = 5, round = 12 }) =>
  p.add({
    shape: blob([[cx, top], [cx + w * 0.45, top + 2], [cx + w * 0.9, top + drop * 0.8], [cx + w * 1.12, 113], [cx + w * 1.12, 130], [cx - w * 1.12, 130], [cx - w * 1.12, 113], [cx - w * 0.9, top + drop * 0.8], [cx - w * 0.45, top + 2]]),
    colors, round, relief: (x, y) => noise((x + (y - 90) * (x < cx ? 0.5 : -0.5)) / 4, y / 22, seed) * folds * 1.6,
  }))

/** A hood around the head, open in front. */
export const hood = (p, o) => as(o.back ? 'hood.back' : 'hood', hoodOf)(p, o)
function hoodOf(p, { cx = 48, colors, top = 10, w = 27, opening = [17.5, 27], cy = 52, peak = 0, back = false }) {
  const outer = blob([[cx + peak, top], [cx + w * 0.62, top + 9], [cx + w, cy - 6], [cx + w * 1.02, cy + 20], [cx + w * 0.9, 96], [cx - w * 0.9, 96], [cx - w * 1.02, cy + 20], [cx - w, cy - 6], [cx - w * 0.62, top + 9]])
  if (back) return p.add({ shape: outer, colors, round: 12, light: -0.36, shadow: 0 })
  const hole = blob([[cx, cy - opening[1]], [cx + opening[0], cy - opening[1] * 0.5], [cx + opening[0] + 1, cy + 8], [cx + opening[0] * 0.6, cy + 32], [cx - opening[0] * 0.6, cy + 32], [cx - opening[0] - 1, cy + 8], [cx - opening[0], cy - opening[1] * 0.5]])
  return p.add({
    shape: but(outer, hole), colors, round: 6, depth: 1.1, shadow: 0.7, drop: [3, 5],
    relief: (x, y) => noise((x - cx) / 3.2 + (y < cy ? 0 : (x < cx ? -1 : 1) * y * 0.02), y / 16, 9) * 2.6,
  })
}

/** The darkness that a hood or a hat leaves over the face. */
export const shade = (p, y, size, strength = 0.75) =>
  p.darken(() => true, (px, py) => (py < y ? 1 - strength : py < y + size ? 1 - strength * (1 - (py - y) / size) : 1))

/** A skull; lights: colour of what burns in the sockets. */
export const skull = (p, o) => as('bones', skullOf)(p, o)
function skullOf(p, { cx = 48, cy = 50, scale = 1, colors = C.bone, lights = null, jaw = true, cracks = true }) {
  if (scale > 0.6) p.faceAt = { cx, cy, w: 17 * scale, top: cy - 27 * scale, chin: cy + 27 * scale, jaw: 11 * scale, skin: colors }
  const k = (v) => v * scale
  const X = (v) => cx + k(v), Y = (v) => cy + k(v)
  if (jaw) {
    p.add({
      shape: blob([[X(-11), Y(10)], [X(11), Y(10)], [X(11), Y(19)], [X(6), Y(27)], [X(-6), Y(27)], [X(-11), Y(19)]]), colors, round: 6 * scale, light: -0.12,
      bumps: [[X(0), Y(25), k(4), k(2), 1.2]],
    })
  }
  p.add({
    shape: blob([[X(0), Y(-27)], [X(13), Y(-22)], [X(18), Y(-9)], [X(17), Y(2)], [X(14), Y(9)], [X(8), Y(12)], [X(8), Y(17)], [X(-8), Y(17)], [X(-8), Y(12)], [X(-14), Y(9)], [X(-17), Y(2)], [X(-18), Y(-9)], [X(-13), Y(-22)]]),
    colors, round: 13 * scale, shadow: 0.7,
    bumps: [
      [X(-7.5), Y(0), k(6), k(5), -5], [X(7.5), Y(0), k(6), k(5), -5], [X(-7), Y(-6), k(7), k(2), 2], [X(7), Y(-6), k(7), k(2), 2],
      [X(-12), Y(6), k(4), k(2.5), 2], [X(12), Y(6), k(4), k(2.5), 2], [X(0), Y(7), k(2.5), k(4), -3], [X(-11), Y(13), k(3), k(4), -2], [X(11), Y(13), k(3), k(4), -2],
    ],
    relief: (x, y) => noise(x / 3, y / 3, 11) * 0.9,
  })
  for (const s of [-1, 1]) {
    p.paint(ell(X(s * 7.3), Y(0.5), k(4.9), k(4.2)), '#08060b')
    if (lights) {
      p.paint(ell(X(s * 7.3), Y(0.8), Math.max(1, k(1.5)), Math.max(1, k(1.5))), lights).dot(X(s * 7.3) - 0.5, Y(0.8) - 0.5, '#fffbe0')
      p.glow(X(s * 7.3), Y(0.8), 11 * scale, lights, 0.8)
    }
  }
  p.paint(poly([[X(0), Y(3.5)], [X(2.8), Y(9.5)], [X(0.4), Y(8.6)], [X(-0.4), Y(8.6)], [X(-2.8), Y(9.5)]]), '#08060b')
  for (let t = -6; t <= 6; t += 2) {
    const x = X(t * 1.05)
    p.line(x, Y(13), x, Y(17), [18, 13, 17])
    if (jaw) p.line(x, Y(18), x, Y(20.5), [18, 13, 17])
  }
  if (jaw) p.line(X(-8), Y(17.4), X(8), Y(17.4), [10, 7, 11])
  if (cracks) p.path([[X(6), Y(-24)], [X(4), Y(-19)], [X(7), Y(-16)], [X(5), Y(-12)]], [24, 18, 24])
  return p
}

export { any, blob, both, but, ell, mirror, noise, poly, ramp, stroke }
