import { hex, noise } from './engine.mjs'

/*
 * The animations of the board. Each one is a film: its pictures side by side, all the same size.
 * No relief here: light and smoke are flat tones that break up into pixels as they go out.
 */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16 - 0.5)
const TAU = Math.PI * 2
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const ease = (t) => 1 - (1 - clamp(t)) ** 3
const ramp = (...colors) => colors.map(hex)

const FIRE = ramp('#4a1010', '#a52a14', '#e8641c', '#fbb03a', '#fff2b0')
const GOLD = ramp('#4a2c10', '#9c6a24', '#dca23a', '#f6d878', '#fffbe0')
const HOLY = ramp('#6a5420', '#bd9a48', '#ecd488', '#fff4c8', '#ffffff')
const BLOOD = ramp('#2a0608', '#6a1016', '#a82420', '#dc4a34', '#ff9a78')
const SMOKE = ramp('#141218', '#2a2730', '#4a4650', '#716c74', '#a09aa0')
const DUST = ramp('#2c231c', '#54442f', '#86704e', '#b8a27a', '#e2d2a8')
const STORM = ramp('#1a2450', '#3a5ab0', '#78a8ee', '#c4e4ff', '#ffffff')
const MANA = ramp('#4a1608', '#97380e', '#dc6a1c', '#fbb35a', '#fff0c8')
const STEEL = ramp('#1c2028', '#454c58', '#7c858e', '#b8bfbe', '#f2f4ea')
const BONE = ramp('#29222a', '#7f6f5b', '#c0ae86', '#e6d9b2', '#fffbe8')
const GHOST = ramp('#12302c', '#25655a', '#4ab08e', '#9ae8bc', '#f0fff0')

class Film {
  constructor(w, h) {
    this.w = w
    this.h = h
    this.data = Buffer.alloc(w * h * 4)
  }

  set(x, y, color) {
    const px = Math.floor(x), py = Math.floor(y)
    if (px >= 0 && py >= 0 && px < this.w && py < this.h) this.data.set([...(typeof color === 'string' ? hex(color) : color), 255], (py * this.w + px) * 4)
    return this
  }
  /** fn: (x, y) → 0, nothing, to 1, the lightest tone. */
  field(colors, fn, dither = 0.7) {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const v = fn(x + 0.5, y + 0.5)
      if (!(v > 0)) continue
      const tone = Math.floor(v * colors.length + BAYER[(y % 4) * 4 + (x % 4)] * dither)
      if (tone >= 0) this.set(x, y, colors[Math.min(colors.length - 1, tone)])
    }
    return this
  }
  line(x1, y1, x2, y2, color, width = 1) {
    const n = Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1))
    for (let i = 0; i <= n; i++) for (let a = 0; a < width; a++) for (let b = 0; b < width; b++) this.set(x1 + ((x2 - x1) * i) / n + a - (width - 1) / 2, y1 + ((y2 - y1) * i) / n + b - (width - 1) / 2, color)
    return this
  }
  path(points, color, width) {
    for (let i = 0; i + 1 < points.length; i++) this.line(...points[i], ...points[i + 1], color, width)
    return this
  }
  /** A picture in letters: each one is a colour of `key`. */
  stamp(x, y, rows, key, size = 1) {
    rows.forEach((row, j) => [...row].forEach((c, i) => {
      if (key[c]) for (let k = 0; k < size * size; k++) this.set(Math.floor(x) + i * size + (k % size), Math.floor(y) + j * size + Math.floor(k / size), key[c])
    }))
    return this
  }
  /** A four-pointed glint. */
  glint(x, y, r, colors) {
    for (let k = Math.round(r); k >= 0; k--) {
      const c = colors[Math.max(0, colors.length - 1 - Math.floor((k / (r + 1)) * 3))]
      this.set(x + k, y, c).set(x - k, y, c).set(x, y + k, c).set(x, y - k, c)
    }
    return this
  }
  /** Dark contour around everything that was drawn. */
  outline(color = '#0b070b') {
    const full = (x, y) => x >= 0 && y >= 0 && x < this.w && y < this.h && before[(y * this.w + x) * 4 + 3]
    const before = Buffer.from(this.data)
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!full(x, y) && (full(x + 1, y) || full(x - 1, y) || full(x, y + 1) || full(x, y - 1))) this.set(x, y, color)
    return this
  }
}

const SKULL = [
  '..bbbbbbb..',
  '.bwwwwwwbb.',
  'bwwwwwwwwbb',
  'bwddwwwddbb',
  'bwddwwwddbb',
  'bwwwwdwwwbb',
  '.bwwddwwbb.',
  '..bwwwwbb..',
  '..bdbdbdb..',
  '...b.b.b...',
]
const bone = { b: '#7f6f5b', w: '#e6d9b2', d: '#140b10' }
const CROSS = ['.w.', 'www', '.w.']

/** Specks thrown out from a point: [angle, speed, size], always the same ones. */
const specks = (n, seed) => Array.from({ length: n }, (_, i) => [(i / n) * TAU + noise(i, 1, seed) * 0.9, 0.5 + noise(i, 5, seed) * 0.5, 1 + Math.round(noise(i, 9, seed))])
const burst = (f, colors, t, { x, y, n, reach, fall = 0, seed = 3 }) => {
  for (const [a, speed, size] of specks(n, seed)) {
    const d = ease(t) * reach * speed
    if (t > 0.45 + speed * 0.55) continue
    const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d + fall * t * t
    f.line(px, py, px - Math.cos(a) * (1 - t) * 4, py - Math.sin(a) * (1 - t) * 4, colors[clamp(Math.round((1 - t) * 4.4), 0, 4)], size)
  }
}
/** Going out: it comes apart in bits instead of getting dark as a whole. */
const left = (x, y, t, from = 0.5) => noise(x / 2.4, y / 2.4, 11) > (t - from) / (1 - from)
/** A ring that opens up and gets thinner. */
const ring = (f, colors, x, y, r, thick, power, squash = 1) => f.field(colors, (a, b) => {
  const d = Math.abs(Math.hypot(a - x, (b - y) / squash) - r)
  return d < thick ? power * (1 - (d / thick) * 0.5) : 0
})

/* name: [width, height, pictures, pictures per second, (film, time from 0 to 1, number)] */
const FILMS = {
  // Contact
  slash: [64, 64, 7, 26, (f, t, i) => {
    const head = -1.9 + ease((i + 1) / 5) * 3.9, tail = -1.9 + ease((i - 1.6) / 5) * 3.9
    f.field(GOLD, (x, y) => {
      const dx = x - 26, dy = y - 32, a = Math.atan2(dy, dx), r = Math.hypot(dx, dy)
      if (a < tail || a > head) return 0
      const k = (a - tail) / (head - tail || 1), thick = 8.5 * Math.sin(Math.min(1, k * 1.05) * Math.PI) ** 0.7 * (1 - t * 0.45)
      const d = 27 - r
      return d < 0 || d > thick ? 0 : (0.35 + k * 0.75) * (1 - (d / thick) * 0.45) * (1 - t * 0.3)
    })
    if (i > 1) burst(f, GOLD, (i - 2) / 5, { x: 46, y: 36, n: 8, reach: 22, seed: 6 })
  }],
  hit: [64, 64, 8, 24, (f, t, i) => {
    if (i < 4) f.field(GOLD, (x, y) => {
      const dx = x - 32, dy = y - 32, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx)
      const reach = [9, 19, 24, 22][i] * (0.42 + 0.58 * Math.abs(Math.cos(a * 4 + 0.5)) ** 3)
      const hole = [0, 0, 8, 17][i] * (0.5 + 0.5 * Math.abs(Math.cos(a * 4 + 0.5)))
      return r < reach && r > hole ? 1.15 - (r / reach) * 0.6 - i * 0.08 : 0
    })
    if (i > 1) ring(f, GOLD, 32, 32, 10 + ease(t) * 20, 2.6 * (1 - t), 0.75 - t * 0.5)
    burst(f, GOLD, t, { x: 32, y: 32, n: 12, reach: 31, fall: 6 })
  }],
  explosion: [80, 80, 12, 22, (f, t) => {
    const r = 10 + ease(t * 1.5) * 25, up = t * 9
    // The smoke, and the fire inside it, which goes out first
    f.field(SMOKE, (x, y) => {
      const d = Math.hypot(x - 40, y - 40 + up) / r + (noise(x / 6, y / 6 + t * 3, 4) - 0.5) * 0.9
      return d < 1 && t > 0.2 && left(x, y, t, 0.55) ? (1 - d) * 1.1 + 0.22 - Math.max(0, t - 0.45) * 1.5 - (noise(x / 3, y / 3, 8) * t) * 0.5 : 0
    })
    f.field(FIRE, (x, y) => {
      const d = Math.hypot(x - 40, y - 40 + up * 0.6) / (r * 0.96) + (noise(x / 5, y / 5 + t * 5, 7) - 0.5) * 1.1
      return d < 1 && left(x, y, t * 1.35, 0.5) ? (1.3 - d) * (1.1 - t * 1.1) : 0
    })
    burst(f, FIRE, t, { x: 40, y: 40, n: 14, reach: 39, fall: 10, seed: 8 })
  }],
  shock: [72, 72, 9, 24, (f, t) => {
    ring(f, GOLD, 36, 36, 6 + ease(t) * 27, 4 * (1 - t) + 0.6, 1.05 - t * 0.8)
    burst(f, GOLD, t, { x: 36, y: 36, n: 10, reach: 34, seed: 12 })
  }],

  // Good things
  heal: [56, 72, 14, 18, (f, t) => {
    f.field(HOLY, (x, y) => {
      const side = Math.abs(x - 28) / 20, up = (72 - y) / 72, top = ease(t * 1.8)
      if (side > 1 || up > top) return 0
      return (1 - side) * (1 - up / top) * (1 - t * 0.9) * (0.5 + noise(x / 3, y / 9 + t * 7, 3)) - 0.16
    }, 1.3)
    f.field(HOLY, (x, y) => {
      const d = Math.abs(Math.hypot((x - 28) / 2.6, y - 63) - 3 - ease(t * 1.4) * 5.4)
      return d < 1.2 ? 0.95 - t * 0.9 : 0
    })
    for (let k = 0; k < 8; k++) {
      const s = clamp((t - (k % 4) * 0.1) * 1.4)
      if (!s || s >= 1) continue
      const x = 8 + noise(k, 2, 6) * 38 + Math.sin(s * 6 + k) * 2, y = 60 - s * (34 + (k % 3) * 9), big = k % 3 === 0
      const c = { w: s < 0.6 ? '#fffbe0' : '#ecd488' }
      if (big) f.stamp(x - 1, y - 1, ['..w..', '..w..', 'wwwww', '..w..', '..w..'], c)
      else f.stamp(x, y, CROSS, c)
    }
  }],
  revive: [56, 80, 15, 18, (f, t, i) => {
    f.field(GHOST, (x, y) => {
      const side = Math.abs(x - 28 - Math.sin(y / 7 + t * 9) * 3) / (17 * Math.sin(Math.min(1, t * 1.3) * Math.PI) + 1)
      return side < 1 && y < 74 ? (1 - side) * 0.85 * (0.45 + noise(x / 3, y / 10 + t * 10, 3) * 0.9) * (y / 80 + 0.3) : 0
    }, 1.2)
    ring(f, GHOST, 28, 72, 5 + ease(t * 1.5) * 18, 2, 0.9 - t * 0.8, 0.3)
    // The soul comes back up
    const y = 62 - ease(t * 1.2) * 42
    if (t < 0.86) f.stamp(17, y - 5, SKULL, i % 2 || t < 0.6 ? { b: '#4ab08e', w: '#d8ffe8', d: '#12302c' } : { b: '#25655a', w: '#9ae8bc', d: '#12302c' }, 2)
  }],
  shield: [56, 64, 11, 20, (f, t, i) => {
    const s = [0.5, 0.86, 1.1, 1, 1, 1, 1, 1, 1, 1, 1][i], gone = clamp((t - 0.62) / 0.38)
    const inside = (x, y, k) => {
      const dx = Math.abs(x - 28) / (20 * s * k), dy = (y - 30) / (25 * s * k)
      return dy > -0.86 - (dx < 0.16 ? 0.08 : 0) && dx < (dy < 0.05 ? 0.96 : Math.sqrt(Math.max(0, 1 - ((dy - 0.05) / 0.95) ** 2)) * 0.96)
    }
    f.field(STEEL, (x, y) => {
      if (!inside(x, y, 1) || noise(x / 2, y / 2, 5) < gone * 1.15) return 0
      if (!inside(x, y, 0.87)) return x + y < 58 ? 0.95 : 0.55
      const gleam = Math.abs(x + y * 0.7 - 10 - (i - 2) * 12)
      const boss = Math.abs(x - 28) < 2.2 || Math.abs(y - 25) < 2.2
      return gleam < 4 ? 1 : boss ? 0.78 : 0.3 + (x < 28 ? 0.14 : 0) + (58 - y) / 200
    }, 0.5)
    if (i === 2) ring(f, STEEL, 28, 30, 27, 1.6, 0.8)
    if (gone) burst(f, STEEL, gone, { x: 28, y: 30, n: 10, reach: 30, fall: 8, seed: 4 })
  }],
  ward: [72, 72, 12, 20, (f, t, i) => {
    // A dome of six-sided panes
    const r = 31 * Math.min(1, 0.6 + t * 2.4), gone = clamp((t - 0.6) / 0.4)
    f.field(HOLY, (x, y) => {
      const d = Math.hypot(x - 36, y - 36)
      if (d > r || noise(x / 3, y / 3, 6) < gone * 1.1) return 0
      const row = Math.floor(y / 9), u = (x + (row % 2) * 6) % 12, v = y % 9
      const edge = u < 1 || v < 1
      const light = clamp(1 - Math.abs(x - y * 0.5 - (i - 2) * 11) / 9)
      return d > r - 2 ? 0.95 : edge ? 0.3 + light * 0.6 : light > 0.75 ? 0.4 : 0
    }, 0.3)
  }],
  buff: [56, 64, 12, 20, (f, t) => {
    for (let k = 0; k < 3; k++) {
      const s = clamp((t - k * 0.14) * 1.5)
      if (!s || s >= 1) continue
      const y = 54 - ease(s) * 42, wide = 15 - k * 2, c = GOLD[clamp(Math.round((1 - s) * 5), 1, 4)]
      for (let w = 0; w < 4; w++) f.line(28, y + w, 28 - wide, y + wide * 0.6 + w, w < 1 ? GOLD[4] : c).line(28, y + w, 28 + wide, y + wide * 0.6 + w, w < 1 ? GOLD[3] : c)
    }
    f.outline()
    for (let k = 0; k < 7; k++) {
      const s = (t * 1.2 + k / 7) % 1
      if (s < t + 0.2) f.set(6 + noise(k, 4, 2) * 44, 60 - s * 50, GOLD[s < 0.6 ? 4 : 2])
    }
  }],
  rush: [72, 72, 9, 24, (f, t) => {
    for (let k = 0; k < 9; k++) {
      const s = clamp(t * 1.5 - noise(k, 3, 5) * 0.4)
      if (!s || s >= 1) continue
      const x = 8 + k * 7, y = 70 - s * (44 + noise(k, 7, 2) * 26), tall = 22 * Math.sin(s * Math.PI)
      f.field(FIRE, (a, b) => (Math.abs(a - x) < 1.6 && b > y && b < y + tall ? 1.1 - (b - y) / tall : 0))
    }
    f.field(DUST, (x, y) => {
      const d = Math.hypot((x - 36) / (12 + ease(t) * 24), (y - 64 + t * 5) / 9) + (noise(x / 4, y / 4 + t * 3, 9) - 0.5)
      return d < 1 ? (1.1 - d) * (1 - t) : 0
    })
  }],
  draw: [56, 64, 12, 18, (f, t, i) => {
    // A card turns over in the air
    const y = 50 - ease(t * 1.3) * 26, w = Math.abs(Math.cos(Math.min(1, t * 1.35) * Math.PI)) * 11 + 1, back = t < 0.37
    if (t < 0.84) {
      f.field(back ? BLOOD : BONE, (a, b) => {
        const dx = Math.abs(a - 28), dy = Math.abs(b - y - 6)
        if (dx > w || dy > 15) return 0
        if (dx > w - 1.4 || dy > 13.6) return back ? 0.95 : 0.4
        return back ? ((Math.floor(a) + Math.floor(b)) % 4 === 0 ? 0.75 : 0.45) : 0.85 - (dy / 15) * 0.2
      }, 0.2)
      if (!back && w > 7) f.stamp(26, y + 3, ['..w..', '.www.', 'wwwww', '.www.', '..w..'], { w: '#a82420' })
      f.outline()
    }
    for (let k = 0; k < 6; k++) if ((i + k * 2) % 5 < 2 && t > 0.2) f.glint(8 + noise(k, 1, 4) * 42, 10 + noise(k, 6, 3) * 44, 1 + (i + k) % 3, GOLD)
  }],
  mana: [56, 64, 14, 18, (f, t, i) => {
    const s = Math.min(1, t * 2.2), h = 22 * (s < 1 ? ease(s) : 1 + Math.sin(t * 20) * 0.03), gone = clamp((t - 0.62) / 0.38)
    if (gone < 0.5) f.field(MANA, (x, y) => {
      const dx = (x - 28) / (h * 0.5), dy = (y - 32) / h
      if (Math.abs(dx) + Math.abs(dy) > 1) return 0
      const facet = dx < -0.25 ? 0.62 : dx < 0.2 ? 0.95 : dy < 0 ? 0.5 : 0.28
      return facet + (Math.abs(dy) < 0.06 ? 0.2 : 0)
    }, 0.4).outline()
    if (t > 0.1 && t < 0.6) ring(f, MANA, 28, 32, 10 + ease((t - 0.1) * 2) * 17, 1.6, 0.8 - t)
    if (gone) burst(f, MANA, gone, { x: 28, y: 32, n: 14, reach: 28, seed: 9 })
    if (i > 3 && i < 9) f.glint(22, 22, 1 + (i % 3) * 2, MANA)
  }],

  // Bad things
  drain: [56, 64, 13, 18, (f, t) => {
    // Drops go up into a heart
    for (let k = 0; k < 10; k++) {
      const s = clamp(t * 1.9 - noise(k, 2, 7) * 0.5)
      if (!s || s >= 1) continue
      const a = noise(k, 5, 3) * TAU, r = 27 * (1 - s * s)
      const x = 28 + Math.cos(a) * r, y = 34 + Math.sin(a) * r
      f.field(BLOOD, (p, q) => { const d = Math.hypot(p - x, q - y); return d < 2.4 ? 1.1 - d * 0.3 : 0 })
    }
    const beat = 1 + Math.max(0, Math.sin((t - 0.35) * 15)) * 0.22, grow = clamp((t - 0.2) * 2.4), gone = clamp((t - 0.75) / 0.25)
    if (grow) f.field(BLOOD, (x, y) => {
      const dx = (x - 28) / (12 * grow * beat), dy = (y - 32) / (12 * grow * beat)
      const in_ = (dx * dx + dy * dy - 0.62) ** 3 + dx * dx * dy * dy * dy < 0
      return in_ && noise(x / 2, y / 2, 4) > gone ? 0.62 - dx * 0.3 - dy * 0.22 : 0
    }).outline()
  }],
  death: [64, 72, 15, 18, (f, t, i) => {
    f.field(SMOKE, (x, y) => {
      const cy = 46 - t * 12, r = 10 + ease(t * 1.4) * 17
      const d = Math.hypot(x - 32, (y - cy) * 0.9) / r + (noise(x / 6, y / 6 + t * 4, 5) - 0.5) * 1.1
      return d < 1 && left(x, y, t, 0.45) ? (1.12 - d) * (1 - Math.max(0, t - 0.3) * 0.9) : 0
    })
    // What is left falls, what was inside goes up
    for (let k = 0; k < 5; k++) {
      const a = -2.6 + k * 0.5, d = ease(t) * (15 + k * 3), x = 32 + Math.cos(a) * d, y = 44 + Math.sin(a) * d + t * t * 46
      if (t < 0.8) f.line(x - Math.cos(i + k) * 3, y - Math.sin(i + k) * 3, x + Math.cos(i + k) * 3, y + Math.sin(i + k) * 3, '#c0ae86', 2)
    }
    if (t > 0.12 && t < 0.9) f.stamp(21, 36 - ease(t) * 30, SKULL, t > 0.7 ? { b: i % 2 ? '#4a4650' : null, w: '#a09aa0', d: '#141218' } : bone, 2)
  }],
  curse: [64, 72, 13, 20, (f, t, i) => {
    f.field(BLOOD, (x, y) => {
      const r = 9 + ease(t * 1.6) * 20, d = Math.hypot(x - 32, y - 38) / r + (noise(x / 5, y / 5 + t * 6, 3) - 0.5)
      return d < 1 && d > t * 0.9 && left(x, y, t, 0.4) ? (1.2 - d) * (1 - t * 0.6) : 0
    })
    if (t < 0.8) f.stamp(21, 30 - ease(t * 1.4) * 8, SKULL, i % 3 === 2 ? { b: '#6a1016', w: '#ff9a78', d: '#2a0608' } : { b: '#6a1016', w: '#f0d0b0', d: '#4d0c10' }, 2)
    burst(f, BLOOD, t, { x: 32, y: 38, n: 10, reach: 32, fall: 12, seed: 5 })
  }],
  storm: [64, 112, 10, 22, (f, t, i) => {
    if (i < 6 && i !== 2) {
      const points = Array.from({ length: 9 }, (_, k) => [32 + (k === 8 ? 0 : (noise(k, i < 3 ? 1 : 4, 5) - 0.5) * 26), k * 12])
      const tone = [4, 4, 0, 3, 2, 1][i]
      f.path(points, STORM[Math.max(0, tone - 2)], 5).path(points, STORM[Math.max(1, tone - 1)], 3).path(points, STORM[tone], 1)
      const [bx, by] = points[4]
      f.path([[bx, by], [bx + 12, by + 10], [bx + 9, by + 20], [bx + 19, by + 30]], STORM[Math.max(1, tone - 1)], 2)
    }
    f.field(STORM, (x, y) => {
      const d = Math.hypot((x - 32) / (6 + ease(t * 1.5) * 24), (y - 97) / (4 + ease(t * 1.5) * 9)) + (noise(x / 4, y / 4 + t * 6, 2) - 0.5) * 0.8
      return d < 1 && left(x, y, t, 0.35) ? (1.25 - d) * (1 - t * 0.7) : 0
    })
    burst(f, STORM, t, { x: 32, y: 96, n: 10, reach: 30, seed: 7 })
  }],

  // Dead hands out of the ground: up, a grip, and down again (Mãos da Cripta)
  hands: [64, 72, 13, 18, (f, t, i) => {
    const up = [0.25, 0.6, 0.9, 1, 1, 1, 1, 1, 0.9, 0.7, 0.45, 0.2, 0.05][i], grip = i < 4 ? 0 : i < 9 ? 1 : 0.5
    for (const [x, tall, lean, tones] of [[14, 34, 1, GHOST], [50, 38, -1, GHOST], [33, 52, i % 2 ? 1 : -1, BONE]]) {
      const top = 66 - tall * up
      f.line(x - lean * 3, 68, x, top, tones[1], 5).line(x - lean * 3, 68, x, top, tones[2], 3)
      for (let k = -2; k <= 2; k++) { // the fingers open on the way up and close on whoever is there
        const ox = x + k * 3 + lean * grip * 2, oy = top - 6 - grip * 2, ex = ox + k * 1.6 * (1 - grip) + lean * 4 * grip, ey = top - 12 + Math.abs(k) * 1.5 + grip * 10
        f.line(x + k * 1.4, top, ox, oy, tones[2], 2).line(ox, oy, ex, ey, tones[3], 2)
      }
      f.line(x - 3, top, x + 3, top, tones[3], 4)
    }
    f.outline()
    f.field(DUST, (x, y) => {
      const d = Math.hypot((x - 32) / 30, (y - 67) / (4 + ease(t) * 2)) + (noise(x / 3, y / 3 + t * 3, 6) - 0.5) * 0.7
      return d < 1 && left(x, y, t, 0.6) ? 1.1 - d : 0
    })
    burst(f, DUST, t, { x: 32, y: 64, n: 10, reach: 24, fall: 14, seed: 12 })
  }],

  // Arrivals
  summon: [80, 40, 10, 22, (f, t) => {
    f.field(DUST, (x, y) => {
      const far = Math.abs(x - 40), r = ease(t) * 34
      const d = Math.hypot((far - r) / (9 + t * 5), (y - 30 + t * 8) / (9 * (1 - t * 0.3))) + (noise(x / 4, y / 4 + t * 4, 6) - 0.5) * 0.9
      return d < 1 ? (1.15 - d) * (1 - t * 0.85) : 0
    })
    burst(f, DUST, t, { x: 40, y: 32, n: 11, reach: 36, fall: 10, seed: 10 })
  }],
  'cast-luz': [80, 80, 15, 20, (f, t, i) => rune(f, t, i, GOLD, 4)],
  'cast-trevas': [80, 80, 15, 20, (f, t, i) => rune(f, t, i, BLOOD, 5)],
  legendary: [128, 128, 18, 20, (f, t, i) => {
    f.field(GOLD, (x, y) => {
      const dx = x - 64, dy = y - 64, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx) + t * 0.7
      const ray = Math.abs(((a / TAU) * 12 + 24) % 1 - 0.5) * 2 // 0 on the ray, 1 between two
      const reach = 18 + ease(t * 1.6) * (Math.floor((a / TAU) * 12 + 24.5) % 2 ? 46 : 34)
      if (r < 12 || r > reach || ray < 0.6 + (r / reach) * 0.38 || !left(x, y, t)) return 0
      return (0.95 - (r / reach) * 0.5) * (1 - Math.max(0, t - 0.4) * 1.75)
    }, 1)
    ring(f, HOLY, 64, 64, 14 + ease(t) * 46, 4 * (1 - t), 1 - t * 0.7)
    if (i < 4) f.field(HOLY, (x, y) => { const d = Math.hypot(x - 64, y - 64) / [14, 26, 20, 10][i]; return d < 1 ? 1.3 - d : 0 })
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * TAU + 0.3, d = ease(t * 1.1) * (34 + noise(k, 3, 3) * 26)
      if (t < 0.5 + noise(k, 8, 4) * 0.5) f.glint(64 + Math.cos(a) * d, 64 + Math.sin(a) * d + t * t * 10, 1 + (i + k) % 4, k % 3 ? GOLD : HOLY)
    }
  }],

  // What flies. These loop; the stone and the fire turn by themselves, the arrow has 16 directions
  arrow: [40, 40, 16, 0, (f, t, i) => {
    const a = (i / 16) * TAU, c = Math.cos(a), s = Math.sin(a), at = (u, v) => [20 + u * c - v * s, 20 + u * s + v * c]
    f.line(...at(-14, 0), ...at(12, 0), '#b78a55', 2).line(...at(-13, -0.6), ...at(11, -0.6), '#e6c48c')
    for (const k of [0, 3]) for (const e of [-1, 1]) f.line(...at(-12 + k, 0), ...at(-16 + k, e * 4), e < 0 ? '#e2604a' : '#a82420', 2)
    for (let u = 10; u <= 18; u += 0.5) f.line(...at(u, -(18 - u) * 0.5), ...at(u, (18 - u) * 0.5), u > 14 ? '#f2f4ea' : '#b8bfbe')
    f.outline()
  }],
  stone: [24, 24, 8, 16, (f, t) => {
    f.field(STEEL.slice(0, 4).map((c, i) => c.map((v, k) => v * [1.15, 1, 0.82][k] + i * 4)), (x, y) => {
      const dx = x - 12, dy = y - 12, a = Math.atan2(dy, dx) - t * TAU, r = 7.5 + Math.cos(a * 3) * 0.9 + Math.cos(a * 5 + 1) * 0.9
      const d = Math.hypot(dx, dy)
      return d < r ? 0.62 - (dx + dy) / 26 + (noise(Math.cos(a) * d / 3 + 9, Math.sin(a) * d / 3 + 9, 4) - 0.5) * 0.6 : 0
    }).outline()
  }],
  fireball: [32, 32, 8, 18, (f, t) => {
    f.field(FIRE, (x, y) => {
      const d = Math.hypot(x - 16, y - 16) / 13 + (noise(x / 4 + Math.cos(t * TAU) * 1.4, y / 4 + Math.sin(t * TAU) * 1.4, 5) - 0.5) * 0.8
      return d < 1 ? 1.35 - d * 1.2 : 0
    })
  }],
  spark: [24, 24, 8, 18, (f, t, i) => {
    f.field(GOLD, (x, y) => { const d = Math.hypot(x - 12, y - 12) / 6; return d < 1 ? 1.3 - d : 0 })
    f.glint(12, 12, [5, 8, 11, 8][i % 4], GOLD)
    for (let k = 0; k < 3; k++) f.set(12 + Math.cos(t * TAU + k * 2.1) * 9, 12 + Math.sin(t * TAU + k * 2.1) * 9, GOLD[4])
  }],
  healglow: [28, 28, 8, 16, (f, t, i) => {
    f.field(HOLY, (x, y) => { const d = Math.hypot(x - 14, y - 14) / (10 + (i % 2)); return d < 1 ? 1 - d * 0.85 : 0 }, 1.2)
    f.stamp(10, 10, ['...w...', '...w...', '.wwwww.', '...w...', '...w...'].map(r => r.slice(0, 7)), { w: '#a8752c' })
  }],
  // Their trails
  ember: [12, 12, 6, 14, (f, t) => f.field(FIRE, (x, y) => { const d = Math.hypot(x - 6, y - 6) / (5.5 * (1 - t * 0.7)); return d < 1 ? (1.3 - d) * (1 - t * 0.8) : 0 })],
  puff: [16, 16, 6, 13, (f, t) => f.field(DUST, (x, y) => { const d = Math.hypot(x - 8, y - 8) / (4 + t * 3.6) + (noise(x / 3, y / 3 + t * 2, 3) - 0.5) * 0.7; return d < 1 ? (1 - d) * (1 - t) + 0.12 * (1 - t) : 0 })],
  glint: [11, 11, 6, 14, (f, t, i) => f.glint(5, 5, [2, 5, 3, 2, 1, 0][i], i > 3 ? GOLD.slice(0, 3) : HOLY)],
}

/** A circle of runes drawn on the ground, that lights up and goes out. */
function rune(f, t, i, colors, points) {
  const drawn = ease(t * 2.2), power = t < 0.3 ? 1 : Math.max(0, 1 - (t - 0.3) / 0.7)
  const gone = clamp((t - 0.5) / 0.5), spin = t * 0.8 - Math.PI / 2
  const alive = (x, y) => noise(x / 2, y / 2, 5) > gone * 1.1
  f.field(colors, (x, y) => {
    const dx = x - 40, dy = y - 40, r = Math.hypot(dx, dy), a = (Math.atan2(dy, dx) + Math.PI / 2 + TAU) % TAU
    if (a > drawn * TAU + 0.01 || !alive(x, y)) return 0
    if (Math.abs(r - 35) < 1.1) return 0.5 + power * 0.5
    if (Math.abs(r - 26) < 0.8) return 0.3 + power * 0.5
    // Marks between the two circles
    const k = (a / TAU) * 14, n = Math.floor(k)
    const u = (k - n) * 6, v = 34 - r
    if (r > 27.5 && r < 33.5 && u > 1 && u < 5) return noise(Math.floor(u) + n * 7, Math.floor(v / 1.6), 8) > 0.52 ? 0.35 + power * 0.55 : 0
    return 0
  }, 0.3)
  const star = Array.from({ length: points }, (_, k) => [40 + Math.cos(spin + (k / points) * TAU) * 25, 40 + Math.sin(spin + (k / points) * TAU) * 25])
  const c = colors[clamp(Math.round(power * 3.6), 0, 4)]
  if (t < 0.75) star.forEach((p, k) => { if (k / points < drawn) { const q = star[(k + (points === 5 ? 2 : 1)) % points]; f.line(...p, ...q, c); if (points === 4) f.line(40, 40, ...p, colors[clamp(Math.round(power * 2.4), 0, 4)]) } })
  f.field(colors, (x, y) => { const d = Math.hypot(x - 40, y - 40) / (5 + ease(t * 2) * 9); return d < 1 && alive(x, y) ? (1.1 - d) * power : 0 }, 1.1)
  for (let k = 0; k < 9; k++) {
    const s = clamp(t * 1.5 - noise(k, 1, 6) * 0.5), a = (k / 9) * TAU
    if (s && s < 1) f.line(40 + Math.cos(a) * 30, 40 + Math.sin(a) * 30 - s * 20, 40 + Math.cos(a) * 30, 43 + Math.sin(a) * 30 - s * 20, colors[clamp(Math.round((1 - s) * 5), 1, 4)])
  }
}

export const FX = Object.fromEntries(Object.entries(FILMS).map(([name, [w, h, count, fps, draw]]) => [name, {
  w, h, fps,
  frames: () => Array.from({ length: count }, (_, i) => { const f = new Film(w, h); draw(f, i / count, i); return f.data }),
}]))

/* ── Numbers ───────────────────────────────────────────────── */
const DIGITS = [
  ['.####.', '##..##', '##..##', '##..##', '##..##', '##..##', '##..##', '.####.'],
  ['..##..', '.###..', '####..', '..##..', '..##..', '..##..', '..##..', '######'],
  ['.####.', '##..##', '....##', '...##.', '..##..', '.##...', '##....', '######'],
  ['.####.', '##..##', '....##', '..###.', '....##', '....##', '##..##', '.####.'],
  ['...##.', '..###.', '.####.', '##.##.', '##.##.', '######', '...##.', '...##.'],
  ['######', '##....', '##....', '#####.', '....##', '....##', '##..##', '.####.'],
  ['..###.', '.##...', '##....', '#####.', '##..##', '##..##', '##..##', '.####.'],
  ['######', '##..##', '....##', '...##.', '...##.', '..##..', '..##..', '..##..'],
  ['.####.', '##..##', '##..##', '.####.', '##..##', '##..##', '##..##', '.####.'],
  ['.####.', '##..##', '##..##', '##..##', '.#####', '....##', '...##.', '.###..'],
  ['......', '..##..', '..##..', '######', '######', '..##..', '..##..', '......'], // plus
  ['......', '......', '......', '######', '######', '......', '......', '......'], // minus
]
export const NUMBERS = { w: 10, h: 12, glyphs: '0123456789+-' }
export const NUMBER_TONES = {
  dano: ['#fff0c0', '#ffb45a', '#f06a38', '#c43426'],
  cura: ['#ffffff', '#f4f0b0', '#b8d468', '#6a9a3a'],
  armadura: ['#ffffff', '#dde0d6', '#a7aeae', '#6c747e'],
}
export const number = (n, tones) => {
  const f = new Film(NUMBERS.w, NUMBERS.h)
  DIGITS[n].forEach((row, y) => [...row].forEach((c, x) => { if (c === '#') f.set(x + 2, y + 2, tones[Math.floor(y / 2)]) }))
  return f.outline('#12060a').data
}
