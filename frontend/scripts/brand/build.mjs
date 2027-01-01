/*
 * Cuts the arms and the lettering of NeverLucky out of the owner's own art (neverlucky.webp, beside this file):
 * `node scripts/brand/build.mjs`. Nothing is drawn again: each pixel is that of the art, and only the wall
 * behind it goes away. The shield stays whole, its dark too; of the rest (the laurels, the letters) what
 * is lighter than the wall is kept, over a little of its own shadow.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { readWebp } from '../pixel-art/webp.mjs'

const require = createRequire(import.meta.url), here = (path) => fileURLToPath(new URL(path, import.meta.url))
const art = await readWebp(here('neverlucky.webp'))
const step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

/** A box blur of a plane of numbers, twice: near enough to a round one. */
function soft(plane, w, h, r) {
  const pass = (from, along, across, stride, other) => {
    const to = new Float32Array(from.length)
    for (let j = 0; j < across; j++) {
      let sum = 0
      const at = (i) => from[j * other + Math.max(0, Math.min(along - 1, i)) * stride]
      for (let i = -r; i <= r; i++) sum += at(i)
      for (let i = 0; i < along; i++) { to[j * other + i * stride] = sum / (2 * r + 1); sum += at(i + r + 1) - at(i - r) }
    }
    return to
  }
  let out = plane
  for (let i = 0; i < 2; i++) out = pass(pass(out, w, h, 1, w), h, w, w, 1)
  return out
}
const inside = (points, x, y) => points.reduce((odd, [x1, y1], i) => { const [x2, y2] = points[(i + 1) % points.length]; return (y1 > y) !== (y2 > y) && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1 ? !odd : odd }, false)

/** box: [x, y, width, height] of the art; whole: what is kept as it is, a polygon in the art's own px; light: from how light on the rest is kept; off: how near its edges it fades; grain, dark: how much light has to be round a pixel for it, and for the dark beside it, to be kept; not: boxes of the art with nothing of it. */
function cut([x0, y0, w, h], { whole = null, light: [low, high], shadow, off = 14, grain = [0.1, 0.3], dark = [0.12, 0.5], not = [] }) {
  const mask = new Float32Array(w * h), body = new Float32Array(w * h), rgba = new Uint8ClampedArray(w * h * 4)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = ((y + y0) * art.w + x + x0) * 4, o = y * w + x
    rgba.set(art.px.subarray(i, i + 3), o * 4)
    if (!not.some(([l, t, r, b]) => x + x0 >= l && x + x0 <= r && y + y0 >= t && y + y0 <= b)) mask[o] = step(low, high, Math.max(art.px[i], art.px[i + 1] * 1.05, art.px[i + 2] * 1.1))
    if (whole && inside(whole, x + x0, y + y0)) body[o] = 1
  }
  const near = soft(mask, w, h, shadow), edge = soft(body, w, h, 2)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const o = y * w + x, rim = step(0, off, Math.min(x, y, w - 1 - x, h - 1 - y)) // (a grain of the wall alone is not kept: there is nothing round it)
    const a = Math.max(edge[o], mask[o] * step(...grain, near[o]), 0.86 * step(...dark, near[o]))
    rgba[o * 4 + 3] = 255 * a * rim
  }
  return { w, h, rgba }
}

/** Smaller, each new pixel the mean of those it takes the place of (weighed by how much each is seen). */
function shrink({ w, h, rgba }, W) {
  const k = w / W, H = Math.round(h / k), out = new Uint8ClampedArray(W * H * 4)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let r = 0, g = 0, b = 0, a = 0, n = 0
    for (let v = y * k; v < (y + 1) * k - 1e-6;) {
      const dv = Math.min(Math.floor(v) + 1, (y + 1) * k) - v
      for (let u = x * k; u < (x + 1) * k - 1e-6;) {
        const du = Math.min(Math.floor(u) + 1, (x + 1) * k) - u, i = (Math.min(h - 1, Math.floor(v)) * w + Math.min(w - 1, Math.floor(u))) * 4, part = du * dv, seen = (rgba[i + 3] / 255) * part
        r += rgba[i] * seen; g += rgba[i + 1] * seen; b += rgba[i + 2] * seen; a += seen; n += part
        u += du
      }
      v += dv
    }
    out.set(a ? [r / a, g / a, b / a, (255 * a) / n] : [0, 0, 0, 0], (y * W + x) * 4)
  }
  return { w: W, h: H, rgba: out }
}

const codec = await import('@jsquash/webp/encode.js')
await codec.init(await WebAssembly.compile(readFileSync(require.resolve('@jsquash/webp/codec/enc/webp_enc_simd.wasm'))))
async function save(name, picture) {
  const file = Buffer.from(await codec.default({ data: picture.rgba, width: picture.w, height: picture.h }, { quality: 88, alpha_quality: 90, method: 6 }))
  mkdirSync(here('../../src/images/brand/'), { recursive: true })
  writeFileSync(here(`../../src/images/brand/${name}.webp`), file)
  console.log(`  ${name}.webp ${picture.w}x${picture.h} ${(file.length / 1024).toFixed(0)} KB`)
}

/* The outline of the shield, the right half of it: the left one is its mirror */
const HALF = [[546, 356], [566, 392], [606, 398], [640, 436], [700, 462], [760, 470], [806, 520], [898, 549], [862, 598], [854, 700], [868, 800], [876, 900], [862, 985], [812, 1050], [745, 1104], [655, 1146], [600, 1190], [546, 1262]]
const SHIELD = [...HALF, ...HALF.slice(1, -1).reverse().map(([x, y]) => [1092 - x, y])]
await save('escudo', shrink(cut([136, 346, 820, 920], { whole: SHIELD, light: [30, 66], shadow: 7, off: 30, grain: [0.03, 0.1], dark: [0.07, 0.24], not: [[0, 1196, 500, 1920], [592, 1196, 1088, 1920]] }), 560))
await save('letreiro', shrink(cut([106, 1236, 890, 236], { light: [40, 84], shadow: 4, off: 6, grain: [0.2, 0.4], dark: [0.2, 0.6], not: [[490, 1200, 600, 1272], [196, 1432, 880, 1500], [700, 1200, 830, 1270], [880, 1200, 990, 1262]] }), 760))
