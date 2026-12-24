import { deflateSync } from 'node:zlib'

/*
 * Pixel art sculpted by code. Each layer is a flat shape that is inflated into a relief, lit from
 * the upper left and only at the end reduced to the few colours of its ramp, with dithering. The
 * shadows are almost black and a cold light outlines the side that is in the dark.
 *
 * Drawings are written in their own units (a card is 64 x 90) and come out DENSITY times finer: the
 * shapes, the reliefs and the light are worked out at each real pixel, so more pixels is more detail.
 */

export const DENSITY = 2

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
/** The box around some points [x, y, radius]: most pixels are told apart by it alone. */
const bounds = (points) => {
  const box = [Infinity, Infinity, -Infinity, -Infinity]
  for (const [x, y, r = 0] of points) {
    box[0] = Math.min(box[0], x - r); box[1] = Math.min(box[1], y - r)
    box[2] = Math.max(box[2], x + r); box[3] = Math.max(box[3], y + r)
  }
  return box
}
export const poly = (points, [x1, y1, x2, y2] = bounds(points)) => (x, y) => {
  if (x < x1 || x > x2 || y < y1 || y > y2) return false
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
export const stroke = (points, [x1, y1, x2, y2] = bounds(points)) => {
  const inside = (x, y) => {
    if (x < x1 || x > x2 || y < y1 || y > y2) return false
    for (let i = 0; i + 1 < points.length; i++) {
      const [x1, y1, r1] = points[i], [x2, y2, r2] = points[i + 1]
      const dx = x2 - x1, dy = y2 - y1
      const t = clamp(((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy || 1))
      if (Math.hypot(x - x1 - dx * t, y - y1 - dy * t) <= r1 + (r2 - r1) * t) return true
    }
    return false
  }
  inside.spine = points // for the 3D figures: a limb is a tube along it
  return inside
}
export const any = (...shapes) => (x, y) => shapes.some(s => s(x, y))
export const both = (a, b) => (x, y) => a(x, y) && b(x, y)
export const but = (a, b) => (x, y) => a(x, y) && !b(x, y)
export const mirror = (shape, cx) => any(shape, (x, y) => shape(2 * cx - x, y))

/** Worn surfaces: pores, grime and a few scratches, a little above or below the light of the place. */
const grit = (x, y) => {
  const scratch = noise((x + y * 0.5) / 0.7, (y - x * 0.35) / 11, 31)
  return (noise(x * 1.3, y * 1.3, 21) - 0.5) * 0.13 + (noise(x / 5, y / 5, 23) - 0.5) * 0.12 + (scratch > 0.9 ? -0.13 : 0)
}
/** The look of everything: less colour, deeper darks, a colder shadow. */
const grade = ([r, g, b]) => {
  const lum = r * 0.3 + g * 0.59 + b * 0.11
  const t = lum / 255, k = 0.8 + 0.28 * Math.min(1, t * 1.6)
  return [r, g, b].map((v, c) => (lum + (v - lum) * 0.88) * k + (1 - t) * [-1, 0, 3][c])
}

/** One dithered colour of a ramp at a pixel, graded as render() does: for textures made apart. */
export const toned = (x, y, colors, level, dither = 0.45) =>
  grade(colors[clamp(Math.round(clamp(level) * (colors.length - 1) + BAYER[(y % 4) * 4 + (x % 4)] * dither), 0, colors.length - 1)])

/*
 * With trace.on, a Picture also keeps every shape apart, as it was drawn, with what was later painted
 * on it: the 3D figures are sculpted from these layers (src/holograms/model/sculpt.js). Off for the art.
 */
export const trace = { on: false }

export class Picture {
  /** w, h: in the units of the drawing; the pixels are pw x ph. */
  constructor(w, h, density = DENSITY) {
    this.w = w
    this.h = h
    this.s = density
    this.pw = w * density
    this.ph = h * density
    const size = this.pw * this.ph
    this.level = new Float32Array(size) // brightness, 0 to 1
    this.ramps = new Array(size).fill(null) // null: transparent
    this.fixed = new Array(size).fill(null) // pixels with a colour of their own
    this.glows = []
    // How far each pixel stands out (for the 3D holograms): each shape sits on what is under it and
    // bulges with its own relief, the same that shades it. Does not change the colours.
    this.depth = new Float32Array(size)
    // Which piece is being drawn (card-kit names them), and the layers, when traced
    this.part = null
    this.inst = 0 // and which call of that piece: a shield's three discs are one thing
    this.trace = trace.on ? { layers: [], owner: new Int32Array(size).fill(-1) } : null
  }

  /* What the composite shows at a pixel goes to the layer that is on top there */
  keep(i) {
    const k = this.trace.owner[i]
    if (k < 0) return
    const layer = this.trace.layers[k], at = layer.at.get(i)
    layer.ramps[at] = this.ramps[i]
    layer.fixed[at] = this.fixed[i]
    layer.level[at] = this.level[i]
  }

  /** The layers of a traced drawing, in the order they were laid; marks painted on nothing come last. */
  layers() {
    const { layers, owner } = this.trace
    const loose = { part: 'marks', pixels: [], ramps: [], fixed: [], level: [] }
    for (let i = 0; i < owner.length; i++) {
      if (owner[i] >= 0) this.keep(i)
      else if (this.fixed[i] || this.ramps[i]) { loose.pixels.push(i); loose.ramps.push(this.ramps[i]); loose.fixed.push(this.fixed[i]); loose.level.push(this.level[i]) }
    }
    return loose.pixels.length ? [...layers, loose] : layers
  }

  /** The colour a traced pixel shows, with the dithering and the grade of render(). */
  tone(i, colors, level, fixed, dither = 0.45) {
    const x = i % this.pw, y = (i / this.pw) | 0
    const at = BAYER[(y % 4) * 4 + (x % 4)]
    let color = fixed
    if (!color) {
      if (!colors) return null
      color = colors[clamp(Math.round(clamp(level) * (colors.length - 1) + at * dither), 0, colors.length - 1)]
    }
    for (const [gx, gy, r, tint, power] of this.glows) {
      const d = Math.hypot(x / this.s - gx, y / this.s - gy) / r
      if (d >= 1) continue
      const k = Math.round(((1 - d) ** 2 * power + at * 0.1) * 8) / 8
      if (k > 0) color = color.map((v, c) => v + (tint[c] - v * 0.25) * k)
    }
    return grade(color)
  }

  /** fn: (x, y, index of the pixel), for each pixel inside; x and y in the units of the drawing. */
  each(shape, fn) {
    const { s, pw, ph } = this
    for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) {
      const ux = (x + 0.5) / s, uy = (y + 0.5) / s
      if (shape(ux, uy)) fn(ux - 0.5 / s, uy - 0.5 / s, y * pw + x)
    }
  }
  /** The ramp painted at a point, or null. */
  rampAt(x, y) {
    const px = Math.floor(x * this.s), py = Math.floor(y * this.s)
    return px >= 0 && py >= 0 && px < this.pw && py < this.ph ? this.ramps[py * this.pw + px] : null
  }

  /**
   * shape: what it covers; colors: its ramp; round: how many pixels the edge takes to become flat;
   * depth: how high the relief is; bumps: [x, y, rx, ry, height]; relief: (x, y) → extra height;
   * light: added to the brightness; flat: ignores the relief; shadow: how much it darkens what is
   * below; shade: (x, y) → multiplies the brightness.
   */
  add({ shape, colors, round = 8, depth = 1, bumps = [], relief, light = 0, contrast = 1, flat = null, shadow = 0.6, shade, drop = [3, 4] }) {
    const { s, pw: w, ph: h } = this
    const mask = new Uint8Array(w * h)
    this.each(shape, (x, y, i) => { mask[i] = 1 })

    // What is under it, towards the lower right, stays in the dark
    if (shadow) {
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x
        if (mask[i] || !this.ramps[i]) continue
        let near = 0
        for (let k = 1; k <= 4 * s; k++) {
          const sx = Math.round(x - (drop[0] * k) / 3), sy = Math.round(y - (drop[1] * k) / 3)
          if (sx >= 0 && sy >= 0 && sx < w && mask[sy * w + sx]) { near = 1 - (k - 1) / (4 * s); break }
        }
        if (near) this.level[i] *= 1 - Math.min(0.95, shadow * 1.12) * near
      }
    }

    // Distance to the edge → a rounded border
    const dist = new Float32Array(w * h)
    const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? (y >= h ? round * s : 0) : dist[y * w + x])
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (mask[y * w + x]) {
      dist[y * w + x] = Math.min(at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.4, at(x + 1, y - 1) + 1.4)
    }
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) if (mask[y * w + x]) {
      dist[y * w + x] = Math.min(dist[y * w + x], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.4, at(x - 1, y + 1) + 1.4)
    }
    // In the units of the drawing, at a pixel
    const heights = new Float32Array(w * h).fill(NaN)
    const height = (x, y) => {
      const cx = clamp(x, 0, w - 1), cy = clamp(y, 0, h - 1)
      const inside = cx === x && cy === y, i = cy * w + cx
      if (inside && !Number.isNaN(heights[i])) return heights[i]
      const t = clamp(dist[i] / s / round), ux = x / s, uy = y / s
      let z = Math.sqrt(1 - (1 - t) ** 2) * round * depth
      for (const [bx, by, rx, ry, high] of bumps) {
        const d = ((ux + 0.5 / s - bx) / rx) ** 2 + ((uy + 0.5 / s - by) / ry) ** 2
        if (d < 6) z += high * Math.exp(-d)
      }
      if (relief) z += relief(ux, uy)
      if (inside) heights[i] = z
      return z
    }

    let layer = null
    if (this.trace) {
      layer = { part: this.part, inst: this.inst, spine: shape.spine || null, ramp: colors, at: new Map(), pixels: [], ramps: [], fixed: [], level: [], lift: [] }
      this.trace.layers.push(layer)
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x
      if (!mask[i]) continue
      if (layer) {
        this.keep(i)
        this.trace.owner[i] = this.trace.layers.length - 1
        layer.at.set(i, layer.pixels.length)
        layer.pixels.push(i)
        layer.lift.push(Math.max(0, Math.min(10, height(x, y))))
      }
      let value = flat
      if (value === null) {
        const nx = (-(height(x + 1, y) - height(x - 1, y)) * s) / 2, ny = (-(height(x, y + 1) - height(x, y - 1)) * s) / 2
        const size = Math.hypot(nx, ny, 1)
        // Light from the upper left, a little in front
        value = 0.1 + 0.95 * Math.max(0, (nx * -0.62 + ny * -0.5 + 0.6) / size)
      }
      value = (value - 0.5) * contrast + 0.5 + light
      if (shade) value *= shade(x / s, y / s)
      if (flat === null) value += grit(x / s, y / s) * Math.min(1, value * 2)
      // A dark line where one thing lies on another
      if (shadow && this.ramps[i] && dist[i] <= 1) value *= 0.55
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
    const { s, pw, ph } = this
    const px = Math.round(x * s), py = Math.round(y * s), c = typeof color === 'string' ? hex(color) : color
    for (let b = py; b < py + s; b++) for (let a = px; a < px + s; a++) if (a >= 0 && b >= 0 && a < pw && b < ph) this.fixed[b * pw + a] = c
    return this
  }
  /** One real pixel: the finest detail there is. */
  speck(x, y, color) {
    const px = Math.floor(x * this.s), py = Math.floor(y * this.s)
    if (px >= 0 && py >= 0 && px < this.pw && py < this.ph) this.fixed[py * this.pw + px] = typeof color === 'string' ? hex(color) : color
    return this
  }
  /** A line as thin as a real pixel: scars, cracks, strings. */
  hair(points, color) {
    for (let k = 0; k + 1 < points.length; k++) {
      const [x1, y1] = points[k], [x2, y2] = points[k + 1]
      const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1) * this.s
      for (let i = 0; i <= n; i++) this.speck(x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n, color)
    }
    return this
  }
  line(x1, y1, x2, y2, color) {
    const n = Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1) * this.s)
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
    const { s, pw, ph } = this
    const empty = (x, y) => x >= pw || (x >= 0 && y >= 0 && y < ph && !this.ramps[y * pw + x])
    for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) {
      const i = y * pw + x
      if (!this.ramps[i] || empty(x + 1, y)) continue
      for (let k = 2; k <= width * s + 1; k++) {
        if (x + k < pw && empty(x + k, y) && hash(x, y, 7) < (power + 0.25) * (k > 2 ? 0.6 : 1)) { this.fixed[i] = c; break }
      }
    }
    return this
  }

  /** RGBA bytes. outline: a dark contour where the drawing ends. */
  render({ dither = 0.6, outline = true } = {}) {
    const { s, pw: w, ph: h } = this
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
        const d = Math.hypot(x / s - gx, y / s - gy) / r
        if (d >= 1) continue
        // In steps, like everything else
        const k = Math.round(((1 - d) ** 2 * power + BAYER[(y % 4) * 4 + (x % 4)] * 0.1) * 8) / 8
        if (k > 0) color = color.map((v, c) => v + (tint[c] - v * 0.25) * k)
      }
      grade(color).forEach((v, c) => { out[i * 4 + c] = clamp(Math.round(v), 0, 255) })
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
