import { deflateSync } from 'node:zlib'

/*
 * Pixel art sculpted by code. Each layer is a flat shape that is inflated into a relief, lit from
 * the upper left and only at the end reduced to the few colours of its ramp, with dithering. The
 * shadows are almost black and a cold light outlines the side that is in the dark.
 */

export const INK = [9, 7, 13]
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16 - 0.5)

export const hex = (s) => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16))
/** Colours from the darkest to the lightest. */
export const ramp = (...colors) => colors.map(hex)
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))

/** Deterministic noise, so that the same drawing always comes out. */
function hash(x, y, seed) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1274126177)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
export function noise(x, y, seed = 1) {
  const xi = Math.floor(x), yi = Math.floor(y)
  const fx = x - xi, fy = y - yi
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy)
  const top = hash(xi, yi, seed) * (1 - sx) + hash(xi + 1, yi, seed) * sx
  const bottom = hash(xi, yi + 1, seed) * (1 - sx) + hash(xi + 1, yi + 1, seed) * sx
  return top * (1 - sy) + bottom * sy
}

/* ── Shapes: functions (x, y) → inside? ─────────────────────── */
export const ell = (cx, cy, rx, ry) => (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1
export const poly = (points) => (x, y) => {
  let inside = false
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i], [xj, yj] = points[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}
/** A closed curve that goes through the points. */
export const blob = (points, steps = 8) => {
  const out = [], n = points.length
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [-1, 0, 1, 2].map(k => points[(i + k + n) % n])
    for (let s = 0; s < steps; s++) {
      const t = s / steps
      out.push([0, 1].map(a => 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t
        + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t ** 3)))
    }
  }
  return poly(out)
}
/** A line that gets thinner from one end to the other. points: [x, y, radius]. */
export const stroke = (points) => (x, y) => {
  for (let i = 0; i + 1 < points.length; i++) {
    const [x1, y1, r1] = points[i], [x2, y2, r2] = points[i + 1]
    const dx = x2 - x1, dy = y2 - y1
    const t = clamp(((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy || 1))
    if (Math.hypot(x - x1 - dx * t, y - y1 - dy * t) <= r1 + (r2 - r1) * t) return true
  }
  return false
}
export const any = (...shapes) => (x, y) => shapes.some(s => s(x, y))
export const both = (a, b) => (x, y) => a(x, y) && b(x, y)
export const but = (a, b) => (x, y) => a(x, y) && !b(x, y)
export const mirror = (shape, cx) => any(shape, (x, y) => shape(2 * cx - x, y))

export class Picture {
  constructor(w, h) {
    this.w = w
    this.h = h
    this.level = new Float32Array(w * h) // brightness, 0 to 1
    this.ramps = new Array(w * h).fill(null) // null: transparent
    this.fixed = new Array(w * h).fill(null) // pixels with a colour of their own
    this.glows = []
    // How far each pixel stands out (for the 3D holograms): each shape sits on what is under it and
    // bulges with its own relief, the same that shades it. Does not change the colours.
    this.depth = new Float32Array(w * h)
  }

  each(shape, fn) {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (shape(x + 0.5, y + 0.5)) fn(x, y, y * this.w + x)
  }

  /**
   * shape: what it covers; colors: its ramp; round: how many pixels the edge takes to become flat;
   * depth: how high the relief is; bumps: [x, y, rx, ry, height]; relief: (x, y) → extra height;
   * light: added to the brightness; flat: ignores the relief; shadow: how much it darkens what is
   * below; shade: (x, y) → multiplies the brightness.
   */
  add({ shape, colors, round = 8, depth = 1, bumps = [], relief, light = 0, contrast = 1, flat = null, shadow = 0.6, shade, drop = [3, 4] }) {
    const { w, h } = this
    const mask = new Uint8Array(w * h)
    this.each(shape, (x, y, i) => { mask[i] = 1 })

    // What is under it, towards the lower right, stays in the dark
    if (shadow) {
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x
        if (mask[i] || !this.ramps[i]) continue
        let near = 0
        for (let k = 1; k <= 4; k++) {
          const sx = Math.round(x - (drop[0] * k) / 3), sy = Math.round(y - (drop[1] * k) / 3)
          if (sx >= 0 && sy >= 0 && sx < w && mask[sy * w + sx]) near = Math.max(near, 1 - (k - 1) / 4)
        }
        if (near) this.level[i] *= 1 - shadow * near
      }
    }

    // Distance to the edge → a rounded border
    const dist = new Float32Array(w * h)
    const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? (y >= h ? round : 0) : dist[y * w + x])
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (mask[y * w + x]) {
      dist[y * w + x] = Math.min(at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.4, at(x + 1, y - 1) + 1.4)
    }
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) if (mask[y * w + x]) {
      dist[y * w + x] = Math.min(dist[y * w + x], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.4, at(x - 1, y + 1) + 1.4)
    }
    const height = (x, y) => {
      const cx = clamp(x, 0, w - 1), cy = clamp(y, 0, h - 1)
      const t = clamp(dist[cy * w + cx] / round)
      let z = Math.sqrt(1 - (1 - t) ** 2) * round * depth
      for (const [bx, by, rx, ry, high] of bumps) {
        const d = ((x + 0.5 - bx) / rx) ** 2 + ((y + 0.5 - by) / ry) ** 2
        if (d < 6) z += high * Math.exp(-d)
      }
      return relief ? z + relief(x, y) : z
    }

    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x
      if (!mask[i]) continue
      let value = flat
      if (value === null) {
        const nx = -(height(x + 1, y) - height(x - 1, y)) / 2, ny = -(height(x, y + 1) - height(x, y - 1)) / 2
        const size = Math.hypot(nx, ny, 1)
        // Light from the upper left, a little in front
        value = 0.1 + 0.95 * Math.max(0, (nx * -0.62 + ny * -0.5 + 0.6) / size)
      }
      value = (value - 0.5) * contrast + 0.5 + light
      if (shade) value *= shade(x, y)
      this.depth[i] = (this.ramps[i] ? this.depth[i] : 0) + 0.4 + Math.max(0, Math.min(10, height(x, y))) * 0.45
      this.level[i] = value
      this.ramps[i] = colors
      this.fixed[i] = null
    }
    return this
  }

  /** Multiplies the brightness of what is already there. */
  darken(shape, factor) {
    this.each(shape, (x, y, i) => { this.level[i] *= typeof factor === 'function' ? factor(x, y) : factor })
    return this
  }
  lighten(shape, amount) {
    this.each(shape, (x, y, i) => { this.level[i] += typeof amount === 'function' ? amount(x, y) : amount })
    return this
  }
  /** Changes the ramp and keeps the light: paint, beard, blood. */
  stain(shape, colors, light = 0) {
    this.each(shape, (x, y, i) => { if (this.ramps[i]) { this.ramps[i] = colors; this.level[i] += light } })
    return this
  }

  dot(x, y, color) {
    const px = Math.round(x), py = Math.round(y)
    if (px >= 0 && py >= 0 && px < this.w && py < this.h) this.fixed[py * this.w + px] = typeof color === 'string' ? hex(color) : color
    return this
  }
  line(x1, y1, x2, y2, color) {
    const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1)
    for (let i = 0; i <= n; i++) this.dot(x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n, color)
    return this
  }
  path(points, color) {
    for (let i = 0; i + 1 < points.length; i++) this.line(...points[i], ...points[i + 1], color)
    return this
  }
  paint(shape, color) {
    const c = hex(color)
    this.each(shape, (x, y, i) => { this.fixed[i] = c })
    return this
  }
  /** Coloured light around a point, over everything. */
  glow(x, y, r, color, power = 0.6) {
    this.glows.push([x, y, r, hex(color), power])
    return this
  }

  /** The candle only reaches the face: the rest sinks into the dark, below and to the right. */
  candle(cx = 48, cy = 46, reach = 34, dark = 0.5) {
    return this.darken(() => true, (x, y) => {
      const d = Math.max(0, Math.hypot((x - cx + 6) * (x > cx ? 1 : 0.7), (y - cy) * 0.9) - reach) / reach
      return Math.max(dark, 1 - d * 0.75)
    })
  }

  /** Cold light on the outline that faces right. */
  rim(color = '#4f6f8f', width = 1, power = 0.75) {
    const c = hex(color)
    const empty = (x, y) => x >= this.w || (x >= 0 && y >= 0 && y < this.h && !this.ramps[y * this.w + x])
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const i = y * this.w + x
      if (!this.ramps[i] || empty(x + 1, y)) continue
      for (let k = 2; k <= width + 1; k++) {
        if (x + k < this.w && empty(x + k, y) && hash(x, y, 7) < power + 0.25) { this.fixed[i] = c; break }
      }
    }
    return this
  }

  /** RGBA bytes. outline: a dark contour where the drawing ends. */
  render({ dither = 0.6, outline = true } = {}) {
    const { w, h } = this
    const out = Buffer.alloc(w * h * 4)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x
      const colors = this.ramps[i]
      if (!colors && !this.fixed[i]) continue
      const edge = outline && !this.fixed[i] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
        const nx = x + dx, ny = y + dy
        return nx >= 0 && ny >= 0 && nx < w && ny < h && !this.ramps[ny * w + nx] && !this.fixed[ny * w + nx]
      })
      const tone = clamp(this.level[i]) * ((colors?.length || 1) - 1)
      const step = clamp(Math.round(tone + BAYER[(y % 4) * 4 + (x % 4)] * dither), 0, (colors?.length || 1) - 1)
      let color = this.fixed[i] || (edge ? INK : colors[step])
      for (const [gx, gy, r, tint, power] of this.glows) {
        const d = Math.hypot(x - gx, y - gy) / r
        if (d >= 1) continue
        // In steps, like everything else
        const k = Math.round(((1 - d) ** 2 * power + BAYER[(y % 4) * 4 + (x % 4)] * 0.1) * 8) / 8
        if (k > 0) color = color.map((v, c) => v + (tint[c] - v * 0.25) * k)
      }
      color.forEach((v, c) => { out[i * 4 + c] = clamp(Math.round(v), 0, 255) })
      out[i * 4 + 3] = 255
    }
    return out
  }
}

/* ── PNG ─────────────────────────────────────────────────────── */
const CRC = Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1
  return n >>> 0
})
const crc = (buf) => {
  let c = 0xffffffff
  for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type), data])
  const size = Buffer.alloc(4), sum = Buffer.alloc(4)
  size.writeUInt32BE(data.length)
  sum.writeUInt32BE(crc(body))
  return Buffer.concat([size, body, sum])
}
export function png(rgba, w, h) {
  const head = Buffer.alloc(13)
  head.writeUInt32BE(w, 0)
  head.writeUInt32BE(h, 4)
  head.set([8, 6, 0, 0, 0], 8)
  const rows = Buffer.alloc((w * 4 + 1) * h)
  for (let y = 0; y < h; y++) rgba.copy(rows, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4)
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head), chunk('IDAT', deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
  ])
}
/** Pictures of the same size side by side. */
export function sheet(images, w, h) {
  const out = Buffer.alloc(w * images.length * h * 4)
  images.forEach((img, n) => {
    for (let y = 0; y < h; y++) img.copy(out, (y * w * images.length + n * w) * 4, y * w * 4, (y + 1) * w * 4)
  })
  return out
}
