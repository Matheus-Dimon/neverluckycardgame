/* Draws the stone of the whole interface: `npm run stone`.
   Every tile repeats without a seam. Stone and wall average mid grey, so that CSS can tint them
   with `background-blend-mode: overlay` over any colour (see src/styles/stone.css). The mist is
   only transparency: CSS uses it as a mask over the colour it wants (see src/styles/cards.css). */
import { deflateSync, crc32 } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const OUT = join(dirname(fileURLToPath(import.meta.url)), '../../src/images/stone')
const LEVELS = 28 // few shades: smaller files, and a coarser, older look

const hash = (x, y, seed) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1274126177)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
const smooth = (t) => t * t * (3 - 2 * t)
const mix = (a, b, t) => a + (b - a) * t

/** Value noise that repeats every `period` cells. */
function noise(x, y, period, seed) {
  const xi = Math.floor(x), yi = Math.floor(y)
  const at = (i, j) => hash(((xi + i) % period + period) % period, ((yi + j) % period + period) % period, seed)
  const tx = smooth(x - xi), ty = smooth(y - yi)
  return mix(mix(at(0, 0), at(1, 0), tx), mix(at(0, 1), at(1, 1), tx), ty)
}
function fbm(u, v, cells, octaves, seed) {
  let sum = 0, weight = 0.5, total = 0
  for (let i = 0; i < octaves; i++, cells *= 2, weight *= 0.55) {
    sum += weight * noise(u * cells, v * cells, cells, seed + i)
    total += weight
  }
  return sum / total
}

/** Height map → grey image lit from the upper left. tone: extra brightness of each point. */
function light(size, height, tone, strength) {
  const map = new Float32Array(size * size)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) map[y * size + x] = height(x, y)
  const at = (x, y) => map[((y + size) % size) * size + (x + size) % size]
  const pixels = Buffer.alloc(size * size)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const slope = (at(x + 1, y) - at(x - 1, y)) + (at(x, y + 1) - at(x, y - 1)) * 1.3
    const value = Math.min(1, Math.max(0, 0.5 + slope * strength + tone(x, y)))
    pixels[y * size + x] = Math.round(Math.round(value * (LEVELS - 1)) / (LEVELS - 1) * 255)
  }
  return pixels
}

/** alpha: `pixels` is how opaque each point of a white image is, instead of its shade. */
function png(size, pixels, alpha) {
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data])
    const out = Buffer.alloc(body.length + 8)
    out.writeUInt32BE(data.length, 0)
    body.copy(out, 4)
    out.writeUInt32BE(crc32(body), body.length + 4)
    return out
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(size, 0)
  header.writeUInt32BE(size, 4)
  header[8] = 8 // 8 bits, grey
  header[9] = alpha ? 4 : 0
  const data = alpha ? Buffer.from([...pixels].flatMap(a => [255, a])) : pixels
  const row = data.length / size
  const rows = Buffer.alloc(size * (row + 1))
  for (let y = 0; y < size; y++) data.copy(rows, y * (row + 1) + 1, y * row, (y + 1) * row)
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header), chunk('IDAT', deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
  ])
}

/* ── Rough slab: grain, pits and worn patches ────────────────── */
function slab(size) {
  const height = (x, y) => {
    const u = x / size, v = y / size
    const pit = Math.max(0, fbm(u, v, 24, 2, 40) - 0.7) * 2.4
    return fbm(u, v, 6, 6, 1) * 2.2 + fbm(u, v, 48, 2, 20) * 0.55 - pit
  }
  const tone = (x, y) => (fbm(x / size, y / size, 3, 4, 60) - 0.5) * 0.5
  return light(size, height, tone, 0.75)
}

/* ── Wall and floor: uneven blocks with deep joints ──────────── */
function wall(size) {
  const ROWS = [0, 58, 104, 170, 218, 276, 320].map(y => y / 320 * size)
  const joints = ROWS.slice(0, -1).map((_, row) => {
    const cuts = []
    for (let x = hash(row, 1, 7) * 60; x < size - 34; x += 62 + hash(row, cuts.length, 9) * 58) cuts.push(x)
    return cuts
  })
  const block = (x, y) => {
    // Crooked joints: the point is pushed around before looking up its block
    const u = x / size, v = y / size
    const px = (x + (fbm(u, v, 8, 3, 80) - 0.5) * 11 + size) % size
    const py = (y + (fbm(u, v, 8, 3, 90) - 0.5) * 9 + size) % size
    const row = ROWS.findIndex((_, i) => py < ROWS[i + 1])
    const cuts = joints[row]
    let i = cuts.length - 1
    while (i >= 0 && cuts[i] > px) i--
    const left = i < 0 ? cuts[cuts.length - 1] - size : cuts[i]
    const right = i + 1 < cuts.length ? cuts[i + 1] : cuts[0] + size
    const edge = Math.min(px - left, right - px, py - ROWS[row], ROWS[row + 1] - py)
    return { edge, shade: hash(row, (i + cuts.length) % cuts.length, 33) }
  }
  const height = (x, y) => {
    const { edge } = block(x, y)
    const u = x / size, v = y / size
    return Math.min(1, edge / 7) * 1.5 + fbm(u, v, 10, 5, 5) * 1.6
  }
  const tone = (x, y) => {
    const { edge, shade } = block(x, y)
    return (shade - 0.5) * 0.2 - Math.max(0, 1 - edge / 2.6) * 0.42
  }
  return light(size, height, tone, 0.42)
}

/* ── Mist: banks with holes between them ─────────────────────── */
function mist(size) {
  const pixels = Buffer.alloc(size * size)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size, v = y / size
    const bend = fbm(u, v, 3, 3, 110) * 0.35 // curls the banks
    const bank = smooth(Math.min(1, Math.max(0, (fbm(u + bend, v + bend, 3, 5, 120) - 0.3) / 0.42)))
    pixels[y * size + x] = Math.round(Math.round(bank * (LEVELS - 1)) / (LEVELS - 1) * 255)
  }
  return pixels
}

mkdirSync(OUT, { recursive: true })
for (const [name, size, draw, alpha] of [['pedra', 256, slab], ['muro', 320, wall], ['nevoa', 160, mist, true]]) {
  const file = png(size, draw(size), alpha)
  writeFileSync(join(OUT, `${name}.png`), file)
  console.log(`${name}.png ${(file.length / 1024).toFixed(0)} KB`)
}
