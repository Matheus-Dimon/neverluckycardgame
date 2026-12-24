/*
 * The faces, painted by code on a grid of FACE x FACE texels: the front of the head from the top of
 * the skull (row 0) to the chin, mirrored left to right, as the cards draw them: heavy brows, sunk
 * sockets, eyes with a catchlight, the bridge of the nose, mouth, lines and marks. Each texel says
 * what it does (paint.js): move the skin up or down its ramp, take a colour lit like the rest, or
 * glow. Nose, ears, beard and hair are also geometry (head.js).
 */
export const FACE = 48

const rgb = (hex) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
const mix = (a, b, k) => { const x = rgb(a), y = rgb(b); return '#' + x.map((c, i) => Math.round(c + (y[i] - c) * k).toString(16).padStart(2, '0')).join('') }

/** A bare skull: deep sockets with what burns in them, the hole of the nose, the teeth, the cracks. */
function paintSkull(face, { tone, glow, both, row }) {
  both((x, y, d) => tone(x, y, d), (s) => {
    for (let x = 7; x <= 19; x++) for (let y = 19; y <= 31; y++) {
      const dx = (x - 13) / 6.4, dy = (y - 25) / 6.4, r = dx * dx + dy * dy
      if (r < 1) tone(x, y, r < 0.6 ? -4.5 : -3, s)
      else if (r < 1.45) tone(x, y, y < 25 ? -1.4 : 1, s)
    }
    for (let x = 6; x <= 20; x++) tone(x, 17 + (x > 16 ? 1 : 0), 1.4, s) // the brow ridge
    if (face.eyes) {
      for (let x = 12; x <= 16; x++) for (let y = 24; y <= 27; y++) if ((x > 12 && x < 16) || (y > 24 && y < 27)) glow(x, y, face.eyes, s)
      glow(14, 25, '#fffbe0', s); glow(15, 25, '#fffbe0', s); glow(14, 26, '#fffbe0', s)
    }
    for (let y = 30; y <= 35; y++) for (let x = 23 - ((y - 30) >> 1); x <= 23; x++) tone(x, y, -4, s) // the nose
    for (let y = 26; y <= 40; y++) tone(5 + ((y - 26) >> 2), y, y % 3 ? -1.4 : -0.6, s) // the cheekbone
    for (let x = 12; x <= 23; x++) {
      tone(x, 38, -3, s); tone(x, 42, -4, s); tone(x, 46, -2, s)
      for (const y of [39, 40, 41, 43, 44, 45]) tone(x, y, x % 3 === 0 ? -3.5 : y === 39 || y === 43 ? 1.2 : 0, s)
    }
  })
  let x = 31
  for (let y = 1; y <= 16; y++) { tone(x, y, -3, -1); tone(x + 1, y, 1, -1); x += y % 3 === 0 ? -1 : y % 5 === 0 ? 1 : 0 }
  row(47, -2)
}

/**
 * face: { eyes: colour, glow, mood: grim|angry|smug|calm|sad|shut|wide|shout|grin, blind, squint: -1|1,
 *         scar: -1|1, freckles, stubble, wrinkles, lips: colour, soot, paint: 'skull', tears: -1|1,
 *         patch: -1|1, fangs, tusks, beast (no nose shade), skull (bare bone) }
 */
export function paintFace(face = {}) {
  const data = new Uint8Array(FACE * FACE * 4)
  for (let i = 0; i < data.length; i += 4) { data[i] = 255; data[i + 1] = 128; data[i + 3] = 10 }
  // x counts from the outer edge of its half; s -1 the left half, 1 the right (mirrored)
  const at = (x, y, s) => (x < 0 || x >= FACE || y < 0 || y >= FACE ? -1 : ((FACE - 1 - y) * FACE + (s > 0 ? FACE - 1 - x : x)) * 4)
  const tone = (x, y, d, s = -1) => { const i = at(x, y, s); if (i >= 0) data.set([255, Math.max(0, Math.min(255, 128 + d * 32)), 0, 10], i) }
  const put = (x, y, hex, a, s) => { const i = at(x, y, s); if (i >= 0) data.set([...rgb(hex), a], i) }
  const paint = (x, y, hex, s = -1) => put(x, y, hex, 128, s)
  const glow = (x, y, hex, s = -1) => put(x, y, hex, 255, s)
  const sides = (fn) => { fn(-1); fn(1) }
  const both = (_, fn) => sides(fn)
  const row = (y, d) => sides(s => { for (let x = 0; x < 24; x++) tone(x, y, d, s) })
  if (face.skull) { paintSkull(face, { tone, glow, both, row }); return data }

  const mood = face.mood || 'grim'
  const iris = face.eyes || '#7b9db5'
  const hard = mood === 'angry' || mood === 'grim' || mood === 'shout'

  // The bridge of the nose lit, its sides and the shadow under it
  if (!face.beast) sides(s => {
    for (let y = 22; y <= 33; y++) { tone(23, y, 1, s); tone(20, y, -1, s) }
    tone(21, 33, -1.6, s); tone(20, 34, -1.6, s); tone(22, 34, 0.8, s)
    for (let x = 20; x <= 23; x++) { tone(x, 35, -2.2, s); tone(x, 36, -1, s) }
    tone(21, 35, -3.2, s)
  })

  sides(s => {
    // Sockets, sunk, under a heavy brow
    for (let x = 8; x <= 19; x++) for (let y = 20; y <= 29; y++) tone(x, y, y < 23 ? -1.3 : -0.8, s)
    const tilt = hard ? 1 : mood === 'sad' ? -1 : 0
    for (let x = 7; x <= 20; x++) {
      const y = 19 + Math.round((tilt * (x - 13)) / 3.5) + (mood === 'smug' && s > 0 && x > 12 ? -1 : 0)
      tone(x, y, -3, s); tone(x, y + 1, x % 3 ? -2.4 : -1.4, s)
      tone(x, y - 1, x % 2 ? -1.4 : 0, s); tone(x, y - 2, 0.9, s)
    }
    const closed = mood === 'shut' || face.squint === s
    if (closed) {
      for (let x = 10; x <= 18; x++) { tone(x, 26 + (x < 12 || x > 16 ? -1 : 0), -3, s); tone(x, 24, 0.8, s) }
      for (let x = 11; x <= 17; x += 2) tone(x, 27, -1.8, s)
      return
    }
    const wide = mood === 'wide' || mood === 'shout'
    const top = wide ? 22 : 23, bottom = 27
    for (let y = top; y <= bottom; y++) {
      for (let x = 10; x <= 18; x++) {
        if ((y === top || y === bottom) && (x === 10 || x === 18)) continue
        const inIris = x >= 13 && x <= 16
        const lid = y === top
        if (face.glow) {
          if (x >= 12 && x <= 17) glow(x, y, inIris && y < 26 ? mix(iris, '#ffffff', 0.65) : iris, s)
          else tone(x, y, -2.5, s)
        } else if (face.blind) paint(x, y, lid ? '#8f938f' : '#c4c8c4', s)
        else if (inIris) paint(x, y, lid ? mix(iris, '#08060a', 0.7) : x >= 14 && x <= 15 && y >= 24 && y <= 26 ? '#0c080c' : y === bottom ? mix(iris, '#ffffff', 0.25) : iris, s)
        else paint(x, y, lid ? '#8f7f72' : x === 10 || x === 18 || y === bottom ? '#b5a48e' : '#e6dcc4', s)
      }
    }
    for (let x = 9; x <= 19; x++) tone(x, top - 1, -3, s) // the upper lid
    tone(9, top, -2.4, s); tone(19, top, -2.4, s)
    for (let x = 11; x <= 17; x++) tone(x, bottom + 1, -1.8, s)
    for (let x = 12; x <= 17; x++) tone(x, bottom + 3, x % 2 ? -1 : -0.4, s) // the bag under it
    if (!face.glow && !face.blind) { const cx = s < 0 ? 13 : 16; paint(cx, 24, '#ffffff', s); paint(cx, 23, '#f4ecdc', s) }
  })
  // The frown between the brows
  if (hard) sides(s => { for (const y of [17, 18, 19, 20, 21]) { tone(22, y, -1.8, s); tone(21, y, 0.8, s) } })

  // The planes of the cheeks and the jaw
  sides(s => {
    for (let y = 28; y <= 37; y++) { const x = 6 + ((y - 28) >> 1); tone(x, y, -0.8, s); tone(x - 1, y, y % 2 ? -1.4 : -0.8, s); tone(x + 2, y - 2, 1, s) }
    for (let y = 34; y <= 43; y++) if (y % 2) { tone(4, y, -1.4, s); tone(6, y + 1, -0.8, s) }
  })

  // The mouth
  const lip = face.lips
  const teeth = '#d9cdb4'
  if (mood === 'shout') {
    sides(s => {
      for (let y = 38; y <= 43; y++) for (let x = (y === 38 || y === 43 ? 19 : 17); x <= 23; x++) paint(x, y, '#1c0a0c', s)
      for (let x = 19; x <= 23; x++) { paint(x, 39, teeth, s); paint(x, 43, '#7a2c2a', s); tone(x, 45, 1, s) }
    })
  } else if (mood === 'grin') {
    sides(s => {
      for (let x = 15; x <= 23; x++) {
        const lift = x < 18 ? -1 : 0
        tone(x, 39 + lift, -3, s)
        if (x > 16) { paint(x, 40 + lift, x % 3 ? teeth : '#9a8a72', s); tone(x, 41 + lift, -2.6, s) }
        if (x > 18) tone(x, 43, 0.9, s)
      }
    })
  } else {
    sides(s => {
      const up = mood === 'smug' && s > 0, down = mood === 'grim' || mood === 'angry' || mood === 'sad'
      for (let x = 16; x <= 23; x++) {
        const y = 40 + (x < 18 ? (up ? -1 : down ? 1 : 0) : 0)
        if (lip) { paint(x, y - 1, mix(lip, '#000000', 0.25), s); paint(x, y, '#2a1014', s); paint(x, y + 1, lip, s); if (x > 18) paint(x, y + 2, mix(lip, '#ffffff', 0.2), s) }
        else { tone(x, y, -3, s); if (x > 17) { tone(x, y + 1, 1, s); tone(x, y + 3, -1.4, s) } }
      }
      tone(15, up ? 38 : down ? 42 : 40, -2, s)
      tone(22, 37, -1.2, s); tone(23, 38, -0.8, s)
    })
  }
  if (face.fangs) sides(s => { for (const y of [41, 42, 43]) paint(18, y, '#efe6cc', s); paint(19, 41, '#efe6cc', s); paint(19, 42, '#cfc4a6', s) })
  if (face.tusks) sides(s => { for (const y of [35, 36, 37, 38, 39]) paint(16, y, '#e9dfc0', s); paint(17, 38, '#cfc4a6', s); paint(17, 39, '#cfc4a6', s) })

  // Under the chin
  row(46, -1); row(47, -2)
  sides(s => { for (let x = 19; x <= 23; x++) tone(x, 44, 0.9, s) })

  if (face.wrinkles) sides(s => {
    for (let x = 12; x <= 22; x++) { tone(x, 9 + (x < 15 ? 1 : 0), -1.6, s); tone(x, 10 + (x < 15 ? 1 : 0), 0.9, s); tone(x, 13 + (x < 14 ? 1 : 0), -1.3, s) }
    for (let k = 0; k < 4; k++) { tone(7 - k, 25 + k, -1.8, s); tone(8 - k, 28 + k, -1.2, s) } // crow's feet
    for (let k = 0; k <= 7; k++) { const x = 19 - Math.round(k * 0.6); tone(x, 34 + k, -2, s); tone(x - 1, 34 + k, 0.9, s) } // nose to mouth
    for (let x = 10; x <= 16; x++) tone(x, 31 + ((16 - x) >> 2), -1.2, s)
  })
  if (face.freckles) sides(s => { for (const [x, y] of [[8, 30], [11, 32], [14, 31], [9, 33], [16, 33], [12, 29], [18, 31]]) tone(x, y, -1.6, s) })
  if (face.stubble) sides(s => {
    for (let x = 5; x <= 23; x++) for (let y = 34; y <= 46; y++) {
      if ((x + y) % 2 || (x >= 15 && y >= 37 && y <= 43) || (y < 37 && x > 16)) continue
      tone(x, y, -1.5, s)
    }
  })
  if (face.scar) {
    const s = face.scar
    for (let k = 0; k <= 30; k++) {
      const x = 15 - Math.round(k * 0.16), y = 14 + k
      if (y >= 22 && y <= 28) continue
      paint(x, y, '#8a4a44', s); paint(x + 1, y, '#c99a82', s)
      if (k % 4 === 1) { paint(x - 1, y, '#5a2c2c', s); paint(x + 2, y, '#5a2c2c', s) }
    }
  }
  if (face.soot) {
    for (const [x0, y0, s] of [[11, 31, -1], [14, 14, 1], [20, 33, 1]]) {
      for (let x = 0; x < 7; x++) for (let y = 0; y < 4; y++) if ((x + y) % 2 === 0 || (x > 1 && x < 5)) tone(x0 + x, y0 + y + (x >> 2), -2.2, s)
    }
  }
  if (face.paint === 'skull') sides(s => {
    for (let x = 9; x <= 23; x++) for (let y = 34; y <= 45; y++) paint(x, y, y === 39 ? '#2a1c26' : x % 3 === 0 && y > 36 && y < 44 ? '#4a3a42' : '#cfc6b2', s)
  })
  if (face.tears) {
    const s = face.tears
    for (let y = 29; y <= 39; y++) { paint(14, y, y < 33 ? '#a8dcf4' : '#5a9ac8', s); if (y > 34) paint(13, y, '#3f7aa8', s) }
  }
  if (face.patch) {
    const s = face.patch
    for (let x = 8; x <= 20; x++) for (let y = 20; y <= 30; y++) paint(x, y, y === 20 || x === 8 || x === 20 || y === 30 ? '#3a2a2e' : '#140d10', s)
    for (let k = 0; k < 10; k++) { paint(7 - k, 19 - (k >> 1), '#20161a', s); paint(21 + (k >> 1), 19 - k, '#20161a', s) }
  }
  if (face.burnt) {
    // An old burn down one side, temple to cheek: one puckered patch (scattered dots read as pox)
    const s = face.burnt
    for (let y = 13; y <= 40; y++) {
      const from = 3 + Math.round(2 * Math.sin(y * 0.7)), to = y < 22 ? 14 : y < 30 ? 8 : 13 + Math.round(2 * Math.sin(y * 0.45))
      for (let x = from; x <= to; x++) paint(x, y, x === from || x === to ? '#a8766a' : (x * 3 + y * 5) % 11 < 2 ? '#5e3436' : '#83504c', s)
    }
  }
  if (face.patchwork) {
    for (let x = 2; x <= 22; x++) for (let y = 9; y <= 20; y++) paint(x, y, '#7d93a0', -1)
    for (let x = 4; x <= 20; x++) for (let y = 31; y <= 42; y++) paint(x, y, '#a8906e', 1)
    sides(s => { for (let x = 3; x <= 23; x += 3) for (let y = 20; y <= 22; y++) tone(x, y, -3, s) })
    for (let y = 30; y <= 44; y += 3) for (let x = 25; x <= 29; x++) tone(x, y, -3, -1)
  }
  if (face.goldTears) sides(s => { for (let y = 30; y <= 37; y++) { paint(13, y, y < 34 ? '#fff0b0' : '#cd9434', s); paint(14, y, '#efc85c', s) } })
  if (face.cracks) {
    let x = 33
    for (let y = 5; y <= 40; y++) { glow(x, y, '#ffd25a'); if (y % 7 === 0) glow(x + 1, y, '#ffd25a'); x += y % 4 === 0 ? 1 : y % 11 === 0 ? -2 : 0 }
  }
  return data
}
