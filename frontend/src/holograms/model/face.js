/*
 * The faces, painted by code on a grid of FACE x FACE texels: the front of the head from the top of
 * the skull (row 0) to the chin, mirrored left to right. Each texel says what it does to the skin:
 * nothing, shade it (a socket, a wrinkle, a mouth), paint a colour lit like the rest, or glow. The
 * brows, the nose, ears, beard and hair are geometry (head.js); here are eyes, mouth and marks.
 */
export const FACE = 24
export const PAINTED = { shade: 80, paint: 160, glow: 255 }

const rgb = (hex) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))

/** A bare skull: deep sockets with what burns in them, the hole of the nose, the teeth. */
function paintSkull(face, shade, glow, X, sides) {
  sides(s => {
    for (let x = 4; x <= 9; x++) for (let y = 10; y <= 15; y++) {
      if ((x === 4 || x === 9) && (y === 10 || y === 15)) continue
      shade(X(x, s), y, 0.12)
    }
    if (face.eyes) { glow(X(7, s), 12, '#fffbe0'); glow(X(7, s), 13, face.eyes); glow(X(6, s), 13, face.eyes) }
    shade(X(11, s), 15, 0.3); shade(X(11, s), 16, 0.18); shade(X(10, s), 17, 0.2); shade(X(11, s), 17, 0.2)
    for (let x = 6; x <= 11; x++) { shade(X(x, s), 19, 0.25); shade(X(x, s), 20, x % 2 ? 0.25 : 1); shade(X(x, s), 21, x % 2 ? 0.25 : 1) }
    shade(X(3, s), 16, 0.55); shade(X(3, s), 17, 0.55)
  })
  for (let x = 0; x < FACE; x++) shade(x, 23, 0.7)
}

/**
 * face: { eyes: colour, glow, mood: grim|angry|smug|calm|sad|shut|wide|shout|grin, blind, squint: -1|1,
 *         scar: -1|1, freckles, stubble, wrinkles, lips: colour, soot, paint: 'skull', tears: -1|1,
 *         patch: -1|1, fangs, tusks, beast (no nose shade), skull (bare bone) }
 */
export function paintFace(face = {}) {
  const data = new Uint8Array(FACE * FACE * 4)
  const put = (x, y, color, a) => {
    if (x < 0 || x >= FACE || y < 0 || y >= FACE) return
    data.set([...color, a], ((FACE - 1 - y) * FACE + x) * 4)
  }
  const shade = (x, y, k) => put(x, y, [Math.round(k * 255), 0, 0], PAINTED.shade)
  const paint = (x, y, hex) => put(x, y, rgb(hex), PAINTED.paint)
  const glow = (x, y, hex) => put(x, y, rgb(hex), PAINTED.glow)
  // x counts from the outer edge of its half; s -1 the left half, 1 the right (mirrored)
  const X = (x, s) => (s < 0 ? x : FACE - 1 - x)
  const sides = (fn) => { fn(-1); fn(1) }
  if (face.skull) { paintSkull(face, shade, glow, X, sides); return data }

  const mood = face.mood || 'grim'
  const iris = face.eyes || '#7b9db5'

  // The bridge and the sides of the nose, and the shadow under it
  if (!face.beast) sides(s => {
    for (let y = 13; y <= 16; y++) shade(X(10, s), y, 0.86)
    shade(X(10, s), 17, 0.6); shade(X(11, s), 17, 0.72)
  })

  sides(s => {
    // Sockets, sunk
    for (let x = 4; x <= 9; x++) for (let y = 11; y <= 14; y++) shade(X(x, s), y, y === 11 ? 0.66 : 0.82)
    const closed = mood === 'shut' || face.squint === s
    if (closed) {
      for (let x = 5; x <= 9; x++) shade(X(x, s), 13, 0.28)
      shade(X(5, s), 12, 0.7)
      return
    }
    for (let x = 5; x <= 9; x++) shade(X(x, s), 11, 0.3) // the upper lid
    const rows = mood === 'wide' || mood === 'shout' ? [12, 13, 14] : [12, 13]
    for (const y of rows) {
      const top = y === rows[0]
      for (let x = 5; x <= 9; x++) {
        const at = X(x, s)
        const inIris = x === 7 || x === 8
        if (face.glow) {
          if (x >= 6 && x <= 8) glow(at, y, x === 7 && top ? '#fffbe0' : iris)
          else shade(at, y, 0.35)
        } else if (face.blind) paint(at, y, top ? '#c4c8c4' : '#9a9e9c')
        else if (x === 5) shade(at, y, 0.45)
        else if (inIris) paint(at, y, top ? iris : '#120c10')
        else paint(at, y, top ? '#c9bca6' : '#8f8378')
      }
    }
    if (!face.glow && !face.blind) paint(X(s < 0 ? 7 : 8, s), 12, '#f4ecdc') // the catchlight
    for (let x = 6; x <= 9; x++) shade(X(x, s), rows[rows.length - 1] + 1, 0.72)
    if (mood === 'angry' || mood === 'grim') shade(X(9, s), 12, 0.45) // the inner corner, hard
  })

  // The mouth
  const lip = face.lips
  const line = (x, y, s) => { if (lip) paint(X(x, s), y, lip); else shade(X(x, s), y, 0.3) }
  if (mood === 'shout') {
    sides(s => { for (let x = 9; x <= 11; x++) { shade(X(x, s), 19, 0.12); shade(X(x, s), 20, 0.12); shade(X(x, s), 18, 0.55) } shade(X(9, s), 21, 0.3) })
    sides(s => { paint(X(10, s), 19, '#c9bca6'); paint(X(11, s), 19, '#c9bca6') })
  } else if (mood === 'grin') {
    sides(s => {
      line(8, 18, s); for (let x = 9; x <= 11; x++) { line(x, 18, s); paint(X(x, s), 19, '#c9bca6'); shade(X(x, s), 20, 0.3) }
    })
  } else {
    sides(s => {
      for (let x = 9; x <= 11; x++) line(x, 19, s)
      const up = mood === 'smug' && s > 0, down = mood === 'grim' || mood === 'angry' || mood === 'sad'
      line(8, up ? 18 : down ? 20 : 19, s)
      for (let x = 10; x <= 11; x++) shade(X(x, s), 21, 0.78)
    })
  }
  if (face.fangs) sides(s => { paint(X(9, s), 20, '#efe6cc'); paint(X(9, s), 21, '#cfc4a6') })
  if (face.tusks) sides(s => { paint(X(8, s), 18, '#e9dfc0'); paint(X(8, s), 17, '#cfc4a6') })

  // Under the chin and along the jaw
  for (let x = 0; x < FACE; x++) shade(x, 23, 0.7)
  sides(s => { for (let y = 16; y <= 19; y++) shade(X(3, s), y, 0.82) })

  if (face.wrinkles) sides(s => {
    for (let x = 6; x <= 11; x++) shade(X(x, s), 7, 0.8)
    for (let x = 7; x <= 10; x++) shade(X(x, s), 5, 0.86)
    shade(X(5, s), 15, 0.66); shade(X(6, s), 16, 0.66)
    shade(X(8, s), 17, 0.7); shade(X(7, s), 18, 0.7)
    shade(X(3, s), 12, 0.7); shade(X(3, s), 14, 0.7)
  })
  if (face.freckles) sides(s => { for (const [x, y] of [[4, 15], [6, 16], [8, 15], [5, 14]]) shade(X(x, s), y, 0.62) })
  if (face.stubble) sides(s => {
    for (let x = 3; x <= 11; x++) for (let y = 16; y <= 23; y++) {
      if ((x + y) % 2 || (x >= 9 && y >= 18 && y <= 20)) continue
      shade(X(x, s), y, 0.7)
    }
  })
  if (face.scar) {
    const s = face.scar
    for (const [x, y] of [[7, 8], [7, 9], [6, 10], [6, 15], [5, 16], [5, 17]]) paint(X(x, s), y, '#8a4a44')
    paint(X(8, s), 9, '#c08a74'); paint(X(6, s), 16, '#c08a74')
  }
  if (face.soot) {
    for (const [x, y] of [[11, 14], [12, 14], [11, 15], [12, 15], [13, 15], [12, 16], [15, 16], [16, 17], [6, 8], [7, 8]]) shade(x, y, 0.35)
  }
  if (face.paint === 'skull') sides(s => {
    for (let x = 4; x <= 11; x++) for (let y = 17; y <= 22; y++) paint(X(x, s), y, y === 17 && x % 2 ? '#2a1c26' : '#bfb6a4')
    for (let x = 5; x <= 11; x += 2) for (let y = 18; y <= 21; y++) paint(X(x, s), y, '#2a1c26')
  })
  if (face.tears) {
    const s = face.tears
    paint(X(7, s), 15, '#7fc4e8'); paint(X(7, s), 16, '#5a9ac8'); paint(X(6, s), 17, '#3f7aa8')
  }
  if (face.patch) {
    const s = face.patch
    for (let x = 4; x <= 10; x++) for (let y = 11; y <= 15; y++) paint(X(x, s), y, y === 11 ? '#20161a' : '#140d10')
  }
  if (face.burnt) {
    // An old burn down one side, temple to cheek: one puckered patch (scattered dots read as pox)
    const s = face.burnt
    const patch = { 7: [3, 6], 8: [2, 6], 9: [2, 7], 10: [2, 5], 11: [2, 3], 12: [1, 3], 13: [1, 3], 14: [1, 4], 15: [1, 6], 16: [2, 7], 17: [2, 6], 18: [3, 5], 19: [3, 4] }
    for (const [y, [from, to]] of Object.entries(patch)) {
      for (let x = from; x <= to; x++) paint(X(x, s), Number(y), x === from || x === to ? '#8c6460' : '#7a4c4a')
    }
    for (const [x, y] of [[4, 8], [5, 9], [3, 15], [4, 16], [5, 17]]) paint(X(x, s), y, '#b08a80')
  }
  if (face.patchwork) {
    for (let x = 1; x <= 11; x++) for (let y = 5; y <= 10; y++) paint(X(x, -1), y, '#7d93a0')
    for (let x = 2; x <= 10; x++) for (let y = 16; y <= 21; y++) paint(X(x, 1), y, '#a8906e')
    for (let x = 1; x <= 23; x += 2) { shade(x, 10, 0.3); shade(x, 11, 0.75) }
    for (let y = 15; y <= 22; y += 2) { shade(13, y, 0.3); shade(14, y, 0.75) }
  }
  if (face.goldTears) sides(s => { for (const y of [15, 16, 17, 18]) paint(X(7, s), y, y < 17 ? '#fff0b0' : '#cd9434') })
  if (face.cracks) for (const [x, y] of [[16, 4], [16, 5], [15, 6], [16, 7], [17, 8], [17, 9], [16, 10], [18, 11], [19, 12], [18, 15], [17, 16], [17, 17], [18, 18], [19, 19], [9, 3], [8, 4], [8, 5]]) glow(x, y, '#ffd25a')
  return data
}
