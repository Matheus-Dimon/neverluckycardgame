import { DENSITY as S, hex } from './engine.mjs'

/*
 * The mist that tells what a unit can do. It goes all around the card and never over it: the card's
 * place is an empty hole. The last picture leads back into the first one.
 */
const CARD = { x: 8, y: 14, w: 64, h: 87 } // cards.css places the picture with these same numbers
export const MIST = { w: 80, h: 109, frames: 10 }
export const MISTS = {
  pronta: ['#1f3d14', '#3f7324', '#79ad3c', '#c4e673'],
  chegou: ['#4a3510', '#8f6c1c', '#d3a82f', '#f9e58a'],
  atacou: ['#3a0d10', '#7c1c1a', '#bd3a27', '#f08a55'],
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16 - 0.5)
const hash = (x, y, seed) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1274126177)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
/** Noise that repeats every `turn` units of y. */
const loop = (x, y, turn, seed) => {
  const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi
  const su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v)
  const at = (a, b) => hash(a, ((b % turn) + turn) % turn, seed)
  return (at(xi, yi) * (1 - su) + at(xi + 1, yi) * su) * (1 - sv) + (at(xi, yi + 1) * (1 - su) + at(xi + 1, yi + 1) * su) * sv
}

export function mist(colors, frame) {
  const { w, h, frames } = MIST
  const out = Buffer.alloc(w * S * h * S * 4), time = frame / frames, tones = colors.map(hex)
  for (let py = 0; py < h * S; py++) for (let px = 0; px < w * S; px++) {
    const x = (px + 0.5) / S - 0.5, y = (py + 0.5) / S - 0.5
    const dx = Math.max(CARD.x - x - 0.5, x + 0.5 - CARD.x - CARD.w, 0), dy = Math.max(CARD.y - y - 0.5, y + 0.5 - CARD.y - CARD.h, 0)
    // One pixel goes under the frame, so that no gap shows between them
    if (!dx && !dy && x > CARD.x && x < CARD.x + CARD.w - 1 && y > CARD.y && y < CARD.y + CARD.h - 1) continue
    const up = y < CARD.y
    const far = Math.hypot(dx / 8, dy / (up ? 14 : 8))
    // It climbs: the same noise, a little lower in each picture
    const n = loop(x / 6, y / 7 + time * 4, 4, 5) * 0.62 + loop(x / 2.6, y / 3.4 + time * 7, 7, 9) * 0.38
    const v = (1 - far) * 0.95 + (n - 0.5) * 1.5 + 0.02
    if (v < 0.2 || far > 1) continue
    const tone = Math.max(0, Math.min(3, Math.round(v * 3.1 - 0.2 + BAYER[(py % 4) * 4 + (px % 4)] * 0.8)))
    out.set([...tones[tone], [120, 175, 220, 245][tone]], (py * w * S + px) * 4)
  }
  return out
}
