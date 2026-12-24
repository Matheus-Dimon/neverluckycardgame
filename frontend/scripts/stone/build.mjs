/* Draws the stone of the whole interface: `npm run stone`.
   Every tile repeats without a seam. Stone and wall average mid grey, so that CSS can tint them
   with `background-blend-mode: overlay` over any colour (see src/styles/stone.css). The mist is
   only transparency: CSS uses it as a mask over the colour it wants (see src/styles/cards.css). */
import { mkdirSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { later, writeAll } from '../pixel-art/webp.mjs'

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

/** Grey shades as RGBA; with alpha, `pixels` is how opaque each point of a white image is instead. */
function rgba(pixels, alpha) {
  const out = Buffer.alloc(pixels.length * 4)
  pixels.forEach((v, i) => out.set(alpha ? [255, 255, 255, v] : [v, v, v, 255], i * 4))
  return out
}

/* ── Dressed slab: chisel facets, hairline cracks, pits and worn patches ── */
const wrap = (i, n) => ((i % n) + n) % n
/** Cells that repeat: distance to the nearest seed, to the border with the next one, and its number. */
function cells(u, v, n, seed) {
  const x = u * n, y = v * n, xi = Math.floor(x), yi = Math.floor(y)
  let near = 9, next = 9, id = 0, dx = 0, dy = 0
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = wrap(xi + i, n), cy = wrap(yi + j, n)
    const px = x - (xi + i + hash(cx, cy, seed)), py = y - (yi + j + hash(cx, cy, seed + 1))
    const d = Math.hypot(px, py)
    if (d < near) { next = near; near = d; id = cy * n + cx; dx = px; dy = py }
    else if (d < next) next = d
  }
  return { edge: next - near, id, dx, dy }
}
function slab(size) {
  // the point is pushed around so that no facet edge or crack runs straight
  const bent = (u, v) => [u + (fbm(u, v, 10, 3, 14) - 0.5) * 0.09, v + (fbm(u, v, 10, 3, 15) - 0.5) * 0.09]
  const crack = (u, v) => {
    const c = cells(...bent(u, v), 4, 71)
    return fbm(u, v, 5, 3, 72) > 0.66 ? Math.max(0, 1 - c.edge / 0.035) : 0
  }
  const height = (x, y) => {
    const u = x / size, v = y / size
    const { id, dx, dy } = cells(...bent(u, v), 7, 31)
    const facet = (hash(id, 2, 33) - 0.5) * dx + (hash(id, 3, 33) - 0.5) * dy // each blow of the chisel left a tilted face
    const pit = Math.max(0, fbm(u, v, 24, 2, 40) - 0.68) * 3
    return facet * 1.5 + fbm(u, v, 6, 6, 1) * 1.7 + fbm(u, v, 48, 2, 20) * 0.5 - pit - crack(u, v) * 0.7
  }
  const tone = (x, y) => (fbm(x / size, y / size, 3, 4, 60) - 0.5) * 0.45 - crack(x / size, y / size) * 0.12
  return light(size, height, tone, 0.55)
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

/* ── Colour pieces: the frame of the panels and the parchment ── */
const clamp = (v) => Math.min(255, Math.max(0, Math.round(v)))
/** The frame of every panel, for border-image (slice 24 of 96): a chiselled stone moulding held by an
    iron plate with a rivet at each corner. The 48 px between corners repeat without a seam. */
function frame(size) {
  const CORNER = 24
  const out = Buffer.alloc(size * size * 4)
  const rivets = [[9, 9], [size - 10, 9], [9, size - 10], [size - 10, size - 10]]
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const left = x, top = y, right = size - 1 - x, bottom = size - 1 - y
    const d = Math.min(left, top, right, bottom) // depth into the moulding
    const lit = d === top || d === left ? 1 : -1 // the torch is up and to the left
    const along = d === top || d === bottom ? x : y
    const u = wrap(along - CORNER, 48) / 48, v = d / 48
    const grain = (fbm(u, v, 8, 4, 140) - 0.5) * 34
    const chip = d < 5 && fbm(u, v, 12, 2, 150) > 0.66
    let grey = 62 + grain
    if (d < 2) grey = 8
    else if (d < 7) grey += lit * (lit > 0 ? 36 : 30) - (chip ? 26 : 0)
    else if (d < 9) grey -= lit * 6
    else if (d < 13) grey -= lit * 30
    else grey = 6
    if (d >= CORNER) grey = 0
    let r = grey * 1.05, g = grey, b = grey * 0.93
    const cx = Math.min(left, right), cy = Math.min(top, bottom)
    if (cx < 19 && cy < 19 && cx + cy < 30 && Math.min(cx, cy) < 13) { // the iron plate, L shaped
      const edge = cx < 2 || cy < 2 || cx + cy >= 28 || cx >= 18 || cy >= 18 || (cx >= 11 && cy >= 11)
      const rust = hash(x >> 1, y >> 1, 160)
      const iron = edge ? 14 : 46 + (rust - 0.5) * 16 + (cy < 4 && top < bottom ? 26 : 0) + (cx < 4 && left < right ? 14 : 0)
      r = iron * (rust > 0.86 && !edge ? 1.5 : 1.02); g = iron; b = iron * (rust > 0.86 && !edge ? 0.7 : 0.98)
    }
    for (const [rx, ry] of rivets) {
      const dist = Math.hypot(x - rx, y - ry)
      if (dist > 4.2) continue
      const shine = dist > 3 ? 8 : 74 - ((x - rx) + (y - ry)) * 15
      r = shine * 1.06; g = shine; b = shine * 0.9
    }
    out.set([clamp(r), clamp(g), clamp(b), d >= 13 && !(cx < 19 && cy < 19 && cx + cy < 30 && Math.min(cx, cy) < 13) ? 0 : 255], (y * size + x) * 4)
  }
  return out
}

/** Old parchment: fibres, stains and pores, for the descriptions. */
function parchment(size) {
  const out = Buffer.alloc(size * size * 4)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size, v = y / size
    const stain = Math.max(0, fbm(u, v, 3, 4, 170) - 0.52) * 150
    const fibre = (noise(u * 96, v * 12, 96, 171) - 0.5) * (noise(u * 12, v * 96, 12, 172)) * 24
    const k = (fbm(u, v, 8, 5, 173) - 0.5) * 46 + fibre - stain - (hash(x, y, 174) > 0.992 ? 34 : 0)
    const q = Math.round(k / 7) * 7 // few shades, as the stone
    out.set([clamp(203 + q), clamp(183 + q * 1.04), clamp(141 + q * 1.1), 255], (y * size + x) * 4)
  }
  return out
}

mkdirSync(OUT, { recursive: true })
const STONES = [['pedra', 256, slab], ['muro', 320, wall], ['nevoa', 160, mist, true]]
for (const [name, size, draw, alpha] of STONES) later(join(OUT, `${name}.webp`), rgba(draw(size), alpha), size, size)
const PIECES = [['moldura', 96, frame], ['pergaminho', 160, parchment]]
for (const [name, size, draw] of PIECES) later(join(OUT, `${name}.webp`), draw(size), size, size)
await writeAll() // lossless WebP (scripts/pixel-art/webp.mjs)
for (const [name] of [...STONES, ...PIECES]) console.log(`${name}.webp ${(statSync(join(OUT, `${name}.webp`)).size / 1024).toFixed(0)} KB`)
