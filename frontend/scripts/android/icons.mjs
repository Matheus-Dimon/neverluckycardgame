/*
 * Draws the Android app's icon and splash from the game's own pixel art: the warrior's portrait
 * (first frame of src/images/pixel/retrato-guerreiro.png) over the dungeon's dark stone
 * (src/images/stone/pedra.png), with the iron-and-gold rim of the game's frames. Nothing new is
 * invented: same palette, same art. Run after `npx cap add android` or when the art changes:
 *
 *   node scripts/android/icons.mjs
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { png } from '../pixel-art/engine.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const res = join(root, 'android', 'app', 'src', 'main', 'res')

/* ── A small PNG reader: 8-bit gray, RGB or RGBA, not interlaced (what the game's art uses) ── */
function readPng(file) {
  const data = readFileSync(file)
  const w = data.readUInt32BE(16), h = data.readUInt32BE(20)
  const depth = data[24], color = data[25], interlace = data[28]
  const channels = { 0: 1, 2: 3, 6: 4 }[color]
  if (depth !== 8 || !channels || interlace) throw new Error(`${file}: unsupported PNG`)
  const parts = []
  for (let at = 8; at < data.length;) {
    const size = data.readUInt32BE(at)
    const type = data.toString('ascii', at + 4, at + 8)
    if (type === 'IDAT') parts.push(data.subarray(at + 8, at + 8 + size))
    at += 12 + size
  }
  const raw = inflateSync(Buffer.concat(parts))
  const stride = w * channels
  const out = Buffer.alloc(w * h * 4)
  const prev = Buffer.alloc(stride)
  const line = Buffer.alloc(stride)
  for (let y = 0; y < h; y++) {
    const filter = raw[y * (stride + 1)]
    const src = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1))
    for (let i = 0; i < stride; i++) {
      const a = i >= channels ? line[i - channels] : 0
      const b = prev[i]
      const c = i >= channels ? prev[i - channels] : 0
      let v = src[i]
      if (filter === 1) v += a
      else if (filter === 2) v += b
      else if (filter === 3) v += (a + b) >> 1
      else if (filter === 4) {
        const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c)
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c
      }
      line[i] = v & 255
    }
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4
      if (channels === 1) out.set([line[x], line[x], line[x], 255], o)
      else if (channels === 3) out.set([line[x * 3], line[x * 3 + 1], line[x * 3 + 2], 255], o)
      else out.set(line.subarray(x * 4, x * 4 + 4), o)
    }
    line.copy(prev)
  }
  return { w, h, px: out }
}

const sizeOf = (file) => {
  const data = readFileSync(file)
  return [data.readUInt32BE(16), data.readUInt32BE(20)]
}

/* ── Palette of stone.css ── */
const STONE_0 = [13, 11, 10]
const STONE_3 = [57, 52, 47]
const IRON = [125, 118, 109]
const GOLD = [183, 143, 61]
const GOLD_DARK = [93, 69, 25]

const portrait = readPng(join(root, 'src', 'images', 'pixel', 'retrato-guerreiro.png'))
const rock = readPng(join(root, 'src', 'images', 'stone', 'pedra.png'))
// First frame (192 real pixels wide), the square around the face and helmet
const FACE = { x: 0, y: 12, size: 192 }

const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t))

/** The dark stone at a pixel: the texture, darkened towards the corners. `scale` = texture pixels per output pixel. */
function stoneAt(x, y, w, h, scale) {
  const tx = Math.floor(x * scale) % rock.w, ty = Math.floor(y * scale) % rock.h
  const g = rock.px[(ty * rock.w + tx) * 4] / 255
  const dx = (x + 0.5) / w - 0.5, dy = (y + 0.5) / h - 0.5
  const vignette = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) * 1.5)
  return mix(STONE_0, STONE_3, g * (0.35 + 0.5 * vignette))
}

/** The portrait's pixel (RGBA) for a point inside a square of side `side` placed at (left, top). */
function faceAt(x, y, left, top, side) {
  const u = Math.floor(((x - left) / side) * FACE.size)
  const v = Math.floor(((y - top) / side) * FACE.size)
  if (u < 0 || v < 0 || u >= FACE.size || v >= FACE.size) return null
  const o = ((FACE.y + v) * portrait.w + FACE.x + u) * 4
  return portrait.px.subarray(o, o + 4)
}

function over(base, top) {
  if (!top) return base
  const a = top[3] / 255
  return base.map((v, i) => Math.round(v * (1 - a) + top[i] * a))
}

/** An image of w×h where draw(x, y) returns [r, g, b, a]. */
function paint(w, h, draw) {
  const out = Buffer.alloc(w * h * 4)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out.set(draw(x, y), (y * w + x) * 4)
  return png(out, w, h)
}

/** The frame's rim at distance d (in pixels) from the outer edge, or null inside. */
function rim(d, unit) {
  if (d < unit) return IRON
  if (d < unit * 2) return GOLD
  if (d < unit * 3) return GOLD_DARK
  return null
}

/** Legacy icon (before Android 8): stone tile with rounded corners and the rim; round = a circle. */
function legacyIcon(size, round) {
  const unit = Math.max(1, Math.round(size / 48))
  const radius = round ? size / 2 : size * 0.18
  const inset = size * 0.16
  return paint(size, size, (x, y) => {
    const cx = x + 0.5, cy = y + 0.5
    let d // distance to the shape's edge, inwards
    if (round) {
      d = size / 2 - Math.hypot(cx - size / 2, cy - size / 2)
    } else {
      const qx = Math.max(radius - cx, 0, cx - (size - radius))
      const qy = Math.max(radius - cy, 0, cy - (size - radius))
      d = qx > 0 && qy > 0 ? radius - Math.hypot(qx, qy) : Math.min(cx, cy, size - cx, size - cy)
    }
    if (d < 0) return [0, 0, 0, 0]
    const edge = rim(d, unit)
    if (edge) return [...edge, 255]
    const base = stoneAt(x, y, size, size, 256 / size / 2)
    return [...over(base, faceAt(x, y, inset, inset, size - inset * 2)), 255]
  })
}

/** Adaptive icon (Android 8+): the launcher cuts the shape; the face stays inside the 66/108 safe zone. */
const adaptiveForeground = (size) => {
  const side = size * 0.6
  const left = (size - side) / 2
  return paint(size, size, (x, y) => {
    const p = faceAt(x, y, left, left, side)
    return p ? [...p] : [0, 0, 0, 0]
  })
}
const adaptiveBackground = (size) => paint(size, size, (x, y) => [...stoneAt(x, y, size, size, 256 / size / 2), 255])

/** Splash for older Androids: the stone wall with the warrior framed in the middle. */
function splash(w, h) {
  const side = Math.floor(Math.min(w, h) * 0.32 / FACE.size) * FACE.size || Math.min(w, h) * 0.32
  const left = Math.floor((w - side) / 2), top = Math.floor((h - side) / 2)
  const unit = Math.max(2, Math.round(side / 64))
  return paint(w, h, (x, y) => {
    const inX = x >= left - unit * 3 && x < left + side + unit * 3
    const inY = y >= top - unit * 3 && y < top + side + unit * 3
    if (inX && inY) {
      const d = Math.min(x - (left - unit * 3), y - (top - unit * 3), left + side + unit * 3 - 1 - x, top + side + unit * 3 - 1 - y)
      const edge = rim(d, unit)
      if (edge) return [...edge, 255]
    }
    const base = stoneAt(x, y, w, h, 0.5)
    return [...over(base, faceAt(x, y, left, top, side)), 255]
  })
}

const DENSITIES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 }
for (const [density, k] of Object.entries(DENSITIES)) {
  const dir = join(res, `mipmap-${density}`)
  writeFileSync(join(dir, 'ic_launcher.png'), legacyIcon(48 * k, false))
  writeFileSync(join(dir, 'ic_launcher_round.png'), legacyIcon(48 * k, true))
  writeFileSync(join(dir, 'ic_launcher_foreground.png'), adaptiveForeground(108 * k))
  writeFileSync(join(dir, 'ic_launcher_background.png'), adaptiveBackground(108 * k))
  for (const orientation of ['port', 'land']) {
    const file = join(res, `drawable-${orientation}-${density}`, 'splash.png')
    if (existsSync(file)) writeFileSync(file, splash(...sizeOf(file)))
  }
}
writeFileSync(join(res, 'drawable', 'splash.png'), splash(...sizeOf(join(res, 'drawable', 'splash.png'))))

// The adaptive icon's background is the stone, not a flat color
for (const name of ['ic_launcher.xml', 'ic_launcher_round.xml']) {
  writeFileSync(join(res, 'mipmap-anydpi-v26', name), `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@mipmap/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
`)
}
writeFileSync(join(res, 'values', 'ic_launcher_background.xml'), `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#0D0B0A</color>
</resources>
`)
// A play store icon (512×512), the size the listing asks for
writeFileSync(join(root, 'android', 'play-store-icon.png'), legacyIcon(512, false))
console.log('Android icons and splash written')
