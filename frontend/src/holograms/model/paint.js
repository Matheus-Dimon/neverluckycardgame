/*
 * The pixel art of a figure: a small atlas painted by code, one chart per piece, with the folds,
 * seams, stitches, rivets, grain and strands of the cards' drawings. The shader lights the figure in
 * hard bands of its colour ramp and each texel moves it up or down that ramp (or swaps the ramp, or
 * gives a colour of its own), so a painted fold stays the same paint under any light. Plain arrays,
 * no DOM: scripts/holo-check.mjs paints in Node.
 *
 * A texel: [ramp (255: the piece's own), 128 + tones * 32, 0, A]; A = 10: that. A = 128: the colour in
 * RGB, lit; A = 255: the colour in RGB, giving light (the faces, face.js).
 */
import { BONE } from './rig.js'
import { MAT, rampIndex } from './palette.js'

export const TEXELS = { fine: 120, coarse: 84 }
const ATLAS_WIDTH = 256
const MAX_SIDE = 128
export const NEUTRAL = [255, 128, 0, 10]

const hash = (a, b, c = 0) => {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1274126177)
  h = Math.imul(h ^ (h >>> 13), 1103515245)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

/* The brush of one chart. x goes round (or across), y up from 0; both wrap or clip for you. */
function brush(data, width, rect, seed, wraps) {
  const { x: ox, y: oy, w, h } = rect
  const at = (x, y) => {
    x = Math.round(x); y = Math.round(y)
    if (wraps) x = ((x % w) + w) % w
    if (x < 0 || x >= w || y < 0 || y >= h) return -1
    return ((oy + y) * width + ox + x) * 4
  }
  const tone = (x, y, d) => {
    const i = at(x, y)
    if (i >= 0 && data[i + 3] === 10) data[i + 1] = Math.max(0, Math.min(255, 128 + d * 32))
  }
  const add = (x, y, d) => {
    const i = at(x, y)
    if (i >= 0 && data[i + 3] === 10) data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + d * 32))
  }
  const dye = (x, y, ramp, d = 0) => {
    const i = at(x, y)
    if (i >= 0) { data[i] = rampIndex(ramp); data[i + 1] = 128 + d * 32; data[i + 3] = 10 }
  }
  const row = (y, d, x0 = 0, x1 = w - 1, step = 1) => { for (let x = x0; x <= x1; x += step) tone(x, y, d) }
  const col = (x, d, y0 = 0, y1 = h - 1, step = 1) => { for (let y = y0; y <= y1; y += step) tone(x, y, d) }
  const rand = (a, b = 0) => hash(a, b, seed)
  return { w, h, tone, add, dye, row, col, rand }
}

/* ── The materials ── fine: a big preview or a hero, where a single texel reads */

/* A dark line under a part and a light one above it: the inked seam between two pieces */
function hems(b, fine) {
  b.row(0, -2)
  if (b.h > 6) b.row(1, fine ? 0.6 : -0.6)
  if (b.h > 8) b.row(b.h - 1, -1.2)
}

/* Painted folds: a dark stroke with its lit ridge, from the hem up or the waist down, tapering */
function folds(b, { every = 9, from = 'bottom', reach = 0.8, deep = 1.4 } = {}) {
  const count = Math.max(2, Math.round(b.w / every))
  for (let k = 0; k < count; k++) {
    const x0 = ((k + 0.25 + 0.5 * b.rand(k, 1)) * b.w) / count
    const len = Math.round(b.h * reach * (0.45 + 0.55 * b.rand(k, 2)))
    const lean = (b.rand(k, 3) - 0.5) * 0.35
    const thick = b.rand(k, 4) > 0.45 ? 2 : 1
    for (let i = 0; i < len; i++) {
      const y = from === 'bottom' ? i : b.h - 1 - i
      const x = x0 + i * lean
      const end = i > len * 0.72
      b.tone(x, y, end ? -0.7 : -deep)
      if (thick > 1 && i < len * 0.5) b.tone(x + 1, y, -deep)
      b.tone(x - 1, y, end ? 0.4 : 1)
    }
  }
}

function stitches(b, y, x0 = 0, x1 = b.w - 1) {
  for (let x = x0; x <= x1; x++) if (x % 4 < 2) b.tone(x, y, 1.6)
  for (let x = x0; x <= x1; x++) b.tone(x, y - 1, -1)
}

/* A band of another cloth along the hem, with a row of studs or stitches on it */
function trim(b, ramp, height = 3) {
  for (let y = 1; y <= height; y++) for (let x = 0; x < b.w; x++) b.dye(x, y, ramp, y === height ? 0.8 : y === 1 ? -1 : 0)
  for (let x = 1; x < b.w; x += 5) b.dye(x, 2, ramp, 2)
  b.row(height + 1, -1.6)
}

function cloth(b, fine) {
  for (let x = 0; x < b.w; x++) for (let y = 0; y < b.h; y++) if (fine && b.rand(x >> 1, y >> 2) > 0.91) b.tone(x, y, -0.55)
}

const PAINTS = {
  torso(b, fine, lace) {
    cloth(b, fine)
    const mid = b.w >> 1
    folds(b, { every: 13, from: 'bottom', reach: 0.45, deep: 1.1 })
    folds(b, { every: 19, from: 'top', reach: 0.3, deep: 0.9 })
    // The placket down the front (leather is laced, cloth buttoned or only sewn) and the side seams
    b.col(mid, -1.8); b.col(mid + 1, 0.9)
    if (lace) for (let y = b.h - 4; y > b.h * 0.4; y -= 4) for (let k = -2; k <= 2; k++) { b.tone(mid + k, y + Math.abs(k) - 1, 1.5); b.tone(mid + k, y - 2, -0.8) }
    else if (b.rand(1, 2) > 0.5) for (let y = b.h - 5; y > b.h * 0.2; y -= 6) { b.tone(mid + 3, y, 2); b.tone(mid + 4, y, 1); b.tone(mid + 3, y - 1, -2); b.tone(mid + 4, y - 1, -2) }
    else { b.row(Math.round(b.h * 0.62), -1.4); b.row(Math.round(b.h * 0.62) + 1, 0.9) }
    for (const x of [b.w >> 2, (3 * b.w) >> 2]) { b.col(x, -1.2); if (fine) b.col(x + 1, 1, 0, b.h - 1, 3) }
    b.row(b.h - 3, -1.2)
    hems(b, fine)
  },
  skirt(b, fine) {
    cloth(b, fine)
    folds(b, { every: 8, from: 'bottom', reach: 0.85, deep: 1.5 })
    folds(b, { every: 15, from: 'top', reach: 0.35, deep: 1 })
    hems(b, fine)
    if (b.h > 10) stitches(b, 4)
  },
  cape(b, fine) {
    cloth(b, fine)
    folds(b, { every: 10, from: 'bottom', reach: 0.95, deep: 1.6 })
    hems(b, fine)
    // A frayed edge
    for (let x = 0; x < b.w; x++) { const n = Math.floor(b.rand(x, 9) * 3); for (let y = 0; y < n; y++) b.tone(x, y, -2.4) }
  },
  sleeve(b, fine) {
    cloth(b, fine)
    // Creases gather at the two ends of an arm or a leg
    for (const [y0, dir] of [[2, 1], [b.h - 4, -1]]) {
      for (let k = 0; k < 3; k++) {
        const y = y0 + dir * k * 3, x = Math.floor(b.rand(k, dir) * b.w), len = 4 + Math.floor(b.rand(k, 7) * b.w * 0.4)
        for (let i = 0; i < len; i++) { b.tone(x + i, y + (i > len / 2 ? 1 : 0), -1.3); b.tone(x + i, y + 1 + (i > len / 2 ? 1 : 0), 0.8) }
      }
    }
    b.col(0, -1.3)
    hems(b, fine)
  },
  hat(b, fine) {
    cloth(b, fine)
    // Sewn panels, ridged as the cards draw their caps and hoods
    const step = Math.max(5, Math.round(b.w / 10))
    for (let x = step >> 1; x < b.w; x += step) { b.col(x, -1.5); b.col(x + 1, 1); b.col(x - 1, -0.5) }
    hems(b, fine)
    if (b.h > 7) { b.row(3, -1.4); if (fine) stitches(b, 4) }
  },
  leather(b, fine) {
    // Worn blotches, a crease or two, stitched along both edges
    for (let x = 0; x < b.w; x += 2) for (let y = 0; y < b.h; y += 2) {
      const r = b.rand(x, y)
      if (r > 0.92 || r < 0.06) { const d = r > 0.5 ? 0.7 : -0.9; b.tone(x, y, d); b.tone(x + 1, y, d); if (r > 0.96) b.tone(x, y + 1, d) }
    }
    for (let k = 0; k < Math.max(1, b.w >> 4); k++) {
      const x = Math.floor(b.rand(k, 11) * b.w), y = Math.floor(b.rand(k, 12) * b.h)
      for (let i = 0; i < 6; i++) { b.tone(x + i, y - (i >> 1), -1.6); b.tone(x + i, y - (i >> 1) + 1, 1.2) }
    }
    if (b.h > 9) { stitches(b, b.h - 3); stitches(b, 4) }
    hems(b, fine)
  },
  boot(b, fine) {
    PAINTS.leather(b, fine)
    b.row(0, -2.5); b.row(1, -2); b.row(2, 1.2)
    const mid = b.w >> 1
    for (let y = 6; y < b.h - 2; y += 4) for (let k = -2; k <= 2; k++) b.tone(mid + k, y + (k > 0 ? 1 : 0), Math.abs(k) === 2 ? -1.6 : 1.5)
    b.row(b.h - 2, 1.2); b.row(b.h - 3, -1.8)
  },
  belt(b) {
    b.row(0, -2); b.row(b.h - 1, -1.6)
    if (b.h > 4) { stitches(b, b.h - 2); b.row(1, 0.8) }
    for (let x = 3; x < b.w; x += 6) b.tone(x, b.h >> 1, -2.5)
  },
  metal(b, fine) {
    // Hard reflections: a bright band with its thin echo, a dark flank, the lip and its rivets
    const hi = Math.round(b.w * 0.4)
    for (let y = 0; y < b.h; y++) {
      const slant = Math.round(y * 0.18)
      b.tone(hi + slant, y, 2); b.tone(hi + slant + 1, y, 1.2); if (b.w > 14) b.tone(hi + slant + 4, y, 1.2)
      if (b.w > 10) { b.tone(Math.round(b.w * 0.7) + slant, y, -1.3); b.tone(Math.round(b.w * 0.7) + slant + 1, y, -1.3); b.tone(Math.round(b.w * 0.12) + slant, y, -0.9) }
    }
    for (let k = 0; k < (b.w * b.h) / 130; k++) {
      const x = Math.floor(b.rand(k, 21) * b.w), y = Math.floor(b.rand(k, 22) * b.h), len = 2 + Math.floor(b.rand(k, 23) * 4)
      for (let i = 0; i < len; i++) { b.tone(x + i, y + i, 1.4); if (fine) b.tone(x + i, y + i - 1, -1.2) }
    }
    b.row(0, -2.2)
    if (b.h > 6) { b.row(1, 1.8); b.row(2, -1); b.row(b.h - 1, -1.6); b.row(b.h - 2, 1.4) }
    if (b.h > 9 && b.w > 10) for (let x = 3; x < b.w; x += 7) for (const y of [4, b.h - 4]) { b.tone(x, y, 2.4); b.tone(x + 1, y, 1); b.tone(x, y - 1, -2); b.tone(x + 1, y - 1, -2) }
  },
  breast(b, fine) {
    PAINTS.metal(b, fine)
    const mid = b.w >> 1
    b.col(mid - 1, 1.8); b.col(mid, -1.8); b.col(mid + 1, 0.8)
    // The lames of the belly
    for (let y = 4; y < b.h * 0.36; y += 4) { b.row(y, -1.8); b.row(y + 1, 1.2) }
  },
  mail(b) {
    for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
      const k = (x + (((y / 2) | 0) % 2) * 2) % 4
      b.tone(x, y, y % 2 ? (k < 2 ? -1.8 : 0) : k === 0 ? 1.5 : k === 2 ? -1 : 0.2)
    }
    b.row(0, -2)
  },
  wood(b) {
    for (let x = 0; x < b.w; x++) {
      const r = b.rand(x, 31)
      for (let y = 0; y < b.h; y++) if (b.rand(x, y >> 3) > 0.35) b.tone(x, y, r > 0.72 ? -1.2 : r < 0.2 ? 0.9 : 0)
    }
    for (let k = 0; k < (b.w * b.h) / 220; k++) {
      const x = Math.floor(b.rand(k, 32) * b.w), y = Math.floor(b.rand(k, 33) * b.h)
      b.tone(x, y, -2.2); b.tone(x, y + 1, -2.2); b.tone(x - 1, y, 1); b.tone(x + 1, y + 1, 1)
    }
  },
  planks(b) {
    PAINTS.wood(b)
    const step = Math.max(5, Math.round(b.w / 5))
    for (let x = step >> 1; x < b.w; x += step) { b.col(x, -2.4); b.col(x + 1, 1.2) }
    for (let x = step; x < b.w; x += step) for (const y of [Math.round(b.h * 0.2), Math.round(b.h * 0.8)]) { b.tone(x, y, 2.2); b.tone(x, y - 1, -2) }
  },
  hair(b, fine) {
    // Locks: columns of strands, dark between them, broken, with a band of shine near the top
    const shine = Math.round(b.h * 0.66)
    for (let x = 0; x < b.w; x++) {
      const k = x % 4, r = b.rand(x >> 2, 41), off = Math.floor(b.rand(x >> 2, 42) * 5)
      for (let y = 0; y < b.h; y++) {
        const wave = Math.round(Math.sin((y + off * 3) * 0.35))
        const s = (k + wave + 4) % 4
        b.tone(x, y, s === 0 ? -1.7 : s === 2 ? 0.9 + (r > 0.6 ? 0.4 : 0) : r < 0.25 ? -0.7 : 0)
        if (s !== 0 && Math.abs(y - shine - off) <= (fine ? 1 : 0)) b.tone(x, y, 2)
        if (b.rand(x, y >> 3) > 0.93) b.tone(x, y, -1.2)
      }
      if (x % 3 === 0) { b.tone(x, 0, -2.2); b.tone(x, 1, -1.8) }
    }
  },
  fur(b) {
    // Long locks as the cards draw a pelt: a dark parting, a lit ridge, broken at the tips
    for (let x = 0; x < b.w; x++) for (let y = 0; y < b.h; y++) {
      const off = Math.floor(b.rand(x >> 1, 51) * 13), tuft = (y + off) % 13, k = x % 3
      b.tone(x, y, tuft < 2 ? -1.8 : k === 0 ? -1.3 : k === 1 && tuft > 4 && b.rand(x, ((y + off) / 13) | 0) > 0.4 ? 1.4 : 0)
    }
  },
  bone(b, fine) {
    for (let x = 0; x < b.w; x += 2) for (let y = 0; y < b.h; y += 2) if (b.rand(x, y) > 0.86) b.tone(x, y, -0.9)
    for (let k = 0; k < Math.max(1, (b.w * b.h) / 160); k++) {
      let x = Math.floor(b.rand(k, 61) * b.w), y = Math.floor(b.rand(k, 62) * b.h)
      for (let i = 0; i < 6; i++) { b.tone(x, y, -2.4); if (fine) b.tone(x + 1, y, 1); y -= 1; x += b.rand(k, i) > 0.5 ? 1 : b.rand(k, i + 9) > 0.6 ? -1 : 0 }
    }
    b.row(0, -1.6); b.row(1, 0.8); if (b.h > 6) b.row(b.h - 1, -1.2)
  },
  stone(b, fine) {
    for (let x = 0; x < b.w; x += 3) for (let y = 0; y < b.h; y += 3) {
      const r = b.rand(x, y), d = r > 0.78 ? 0.9 : r < 0.25 ? -1 : 0
      if (d) for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) b.tone(x + i, y + j, d)
    }
    PAINTS.bone(b, fine)
  },
  scale(b) {
    for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
      const line = (y / 4) | 0, k = (x + (line % 2) * 3) % 6, v = y % 4
      const edge = (v === 0 && k > 0 && k < 5) || (v === 1 && (k === 0 || k === 5))
      b.tone(x, y, edge ? -1.7 : v === 3 && (k === 2 || k === 3) ? 1.4 : v === 2 && k === 2 ? 0.7 : 0)
    }
  },
  skin(b, fine) {
    b.row(0, -1.2)
    if (fine && b.w > 8) for (let k = 0; k < b.w >> 3; k++) b.tone(Math.floor(b.rand(k, 71) * b.w), Math.floor(b.rand(k, 72) * b.h), -0.8)
  },
  plain(b, fine) { cloth(b, fine); hems(b, fine) },
}

/* What a card's drawing has on the chest or the hat that no material says (roster: deco) */
const DECO = {
  stars(b, ramp = 'gold') {
    // Gold crosses, as large as the card's
    for (let k = 0; k < 6; k++) {
      const x = Math.floor(((k + 0.5) / 6) * b.w), y = 3 + Math.floor(((k % 3) / 3 + b.rand(k, 82) * 0.25) * Math.max(1, b.h - 6))
      for (let i = -3; i <= 3; i++) for (let j = 0; j < 2; j++) { b.dye(x + i, y + j, ramp, 1); b.dye(x + j, y + i, ramp, 1) }
    }
  },
  stripes(b) {
    for (let x = 0; x < b.w; x++) if (x % 5 < 2) b.col(x, x % 5 ? -1 : -2)
  },
  trim(b, ramp = 'gold') { trim(b, ramp) },
  edges(b, ramp = 'gold') {
    const mid = b.w >> 1
    for (let y = 0; y < b.h; y++) for (const x of [mid - 3, mid + 3]) { b.dye(x, y, ramp, y % 4 ? 0 : 2); b.tone(x + (x < mid ? -1 : 1), y, -2) }
  },
  sash(b, ramp = 'blood') {
    for (let x = 0; x < b.w; x++) for (let k = 0; k < 4; k++) b.dye(x, Math.round(b.h * 0.35) + Math.round(((x / b.w) - 0.5) * b.h * 0.5) + k, ramp, k === 3 ? 1 : k === 0 ? -1.5 : 0)
  },
  patch(b, ramp = 'leather') {
    const x0 = (b.w >> 1) + 4, y0 = Math.round(b.h * 0.3)
    for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) b.dye(x0 + i, y0 + j, ramp, i === 0 || j === 0 || i === 6 || j === 6 ? ((i + j) % 2 ? 1.5 : -1.5) : 0)
  },
  crack(b) {
    let x = b.w >> 1
    for (let y = b.h - 1; y > b.h * 0.3; y--) { b.tone(x, y, -2.6); b.tone(x + 1, y, 1.2); x += b.rand(y, 91) > 0.6 ? 1 : b.rand(y, 92) > 0.6 ? -1 : 0 }
  },
}

/* Which paint a piece takes, from its material, its bone and where it sits */
function kindOf(part, d) {
  if (part.paint) return part.paint
  const { mat, bone, box } = part
  if (mat === MAT.glow || mat === MAT.pulse || mat === MAT.face) return null
  if (mat === MAT.metal || mat === MAT.gold) return bone === BONE.torso && !part.prop && box.tall > 0.14 && box.wide > 0.14 ? 'breast' : 'metal'
  if (mat === MAT.hair) return 'hair'
  if (mat === MAT.fur) return 'fur'
  if (mat === MAT.bone) return 'bone'
  if (mat === MAT.stone) return 'stone'
  if (mat === MAT.scale) return 'scale'
  if (mat === MAT.wood) return 'wood'
  if (mat === MAT.skin) return 'skin'
  const leg = bone >= BONE.thighL && bone <= BONE.shinR
  if (leg && box.top < d.ankle + 0.16) return 'boot'
  // Brown cloth is leather too: a whole garment of it is cut and folded like one; only the small
  // things (belts, straps, pouches, cuffs) are tooled
  if (mat === MAT.leather && (part.prop || box.tall < 0.11)) return !part.prop && bone === BONE.torso && box.tall < 0.07 ? 'belt' : 'leather'
  if (bone === BONE.cape) return 'cape'
  if (bone === BONE.skirt) return 'skirt'
  if (bone === BONE.head) return 'hat'
  if (leg || (bone >= BONE.armL && bone <= BONE.foreR)) return 'sleeve'
  if (bone === BONE.torso && !part.prop) return box.bottom < d.hip - 0.08 ? 'skirt' : box.tall > 0.12 ? 'torso' : 'plain'
  return mat === MAT.cloth ? 'skirt' : 'plain'
}

/**
 * The atlas of a figure. charts: [{ uw, vh (the piece's size in units), size? ([w, h] fixed), pixels?
 * (ready made: a face), mat, bone, box, prop, paint, wraps }]. Sets each chart's rect and returns
 * { data, width, height }.
 */
export function paintAtlas(charts, { d, density, fine, seed, deco }) {
  for (const c of charts) {
    const [w, h] = c.size ?? [c.uw, c.vh].map(s => Math.max(2, Math.min(MAX_SIDE, Math.round(s * density) + 1)))
    c.rect = { x: 0, y: 0, w, h }
  }
  // Shelves, the tallest first
  let x = 0, y = 0, shelf = 0
  for (const c of [...charts].sort((a, b) => b.rect.h - a.rect.h)) {
    if (x + c.rect.w > ATLAS_WIDTH) { x = 0; y += shelf; shelf = 0 }
    c.rect.x = x; c.rect.y = y
    x += c.rect.w
    shelf = Math.max(shelf, c.rect.h)
  }
  const width = ATLAS_WIDTH, height = Math.max(4, (y + shelf + 3) & ~3)
  const data = new Uint8Array(width * height * 4)
  for (let i = 0; i < data.length; i += 4) { data[i] = 255; data[i + 1] = 128; data[i + 3] = 10 }
  const decorated = new Set()
  charts.forEach((c, k) => {
    const { rect } = c
    if (c.pixels) {
      for (let j = 0; j < rect.h; j++) data.set(c.pixels.subarray(j * rect.w * 4, (j + 1) * rect.w * 4), ((rect.y + j) * width + rect.x) * 4)
      return
    }
    const kind = kindOf(c, d)
    if (!kind) return
    const b = brush(data, width, rect, seed + k * 7919, c.wraps)
    PAINTS[kind](b, fine, c.mat === MAT.leather)
    for (const [name, where, ramp] of deco) {
      // chest: the trunk's piece; hat: what is worn on the head; hem: what hangs below the belt
      const hit = where === 'chest' ? (kind === 'torso' || kind === 'breast') && !decorated.has(name + where)
        : where === 'hat' ? c.bone === BONE.head && (kind === 'hat' || kind === 'metal') && rect.w > 20 && rect.h > 12 // the crown, not the brim
          : kind === 'skirt' || kind === 'cape'
      if (hit) { DECO[name](b, ramp); decorated.add(name + where) }
    }
  })
  return { data, width, height }
}
