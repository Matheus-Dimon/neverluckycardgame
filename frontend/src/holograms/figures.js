import * as THREE from 'three'
import { CARD_OPTIONS, TOKENS } from '../utils/cards.js'

/*
 * The bodies of the holograms: the card's own art, in relief. The pixel art engine draws each card's
 * figure apart from its place and keeps how far each pixel stands out (scripts/pixel-art/holo.mjs);
 * here that picture becomes a mesh — the front a sculpted surface, the back a thinner one, walls
 * along the silhouette — coloured by the picture itself (pixel for pixel, no smoothing). Each card's
 * picture is a few KB, fetched only when its unit is on the field, and shared by every copy of it.
 *
 * People stand on legs drawn in their own colours (a robe for clerics and casters); creatures float.
 */

/* ── The card behind a unit ─────────────────────────────────── */
const BY_ID = new Map()
for (const card of [...CARD_OPTIONS.P1, ...(CARD_OPTIONS.P2 || []), TOKENS.P1, TOKENS.P2]) BY_ID.set(card.id, card)
export const cardById = (id) => (id ? BY_ID.get(String(id).slice(0, 6)) || BY_ID.get(String(id)) || null : null)

/**
 * A unit the catalog does not know (an id made by a special mode): it still gets a figure, the
 * side's recruit, so that no unit on the field is left without one.
 */
export function standIn(id, side) {
  const prefix = String(id || '').slice(0, 3)
  const token = prefix === 'p2_' || (prefix !== 'p1_' && side === 'theirs') ? TOKENS.P2 : TOKENS.P1
  return { ...token, id: String(id || token.id), standIn: true }
}

// In public/holo (scripts/pixel-art/holo.mjs): files apart, fetched only for the units on the field
const HAS_ART = /^p[12]_(\d{3}|t01)$/
const artUrl = (id) => (HAS_ART.test(id) ? `${import.meta.env.BASE_URL || '/'}holo/${id}.png` : null)

const heroUrl = (portrait) => `${import.meta.env.BASE_URL || '/'}holo/hero-${portrait}.png`

/** The picture used when a card's own does not come: the first card of the same side and class. */
const FALLBACK = new Map()
for (const card of [...CARD_OPTIONS.P1, ...(CARD_OPTIONS.P2 || [])]) {
  const key = `${card.id.slice(0, 2)}|${card.type?.name}`
  if (card.kind !== 'spell' && artUrl(card.id) && !FALLBACK.has(key)) FALLBACK.set(key, artUrl(card.id))
}
const fallbackOf = (card) => FALLBACK.get(`${String(card?.id || 'p1').slice(0, 2)}|${card?.type?.name}`)
  || artUrl(String(card?.id || '').startsWith('p2') ? 'p2_t01' : 'p1_t01')

/* ── The heroes: the portrait of each one, on the altar of their side ── */
const HEROES = new Map()
/** The "card" of a hero: what the stage needs to raise their figure. portrait: see PixelArt.jsx. */
export function heroCard(portrait) {
  if (!HEROES.has(portrait)) HEROES.set(portrait, { id: `hero-${portrait}`, hero: true, portrait })
  return HEROES.get(portrait)
}
/** How each one casts: 'slam' strikes the ground, 'bow' lets go, 'cast' gathers and throws. */
const HERO_STYLE = { guerreiro: 'slam', vitor: 'slam', barao: 'slam', orc: 'slam', golem: 'slam', arqueiro: 'bow', esqueleto: 'bow' }

/* ── How a card fights ─────────────────────────────────────── */
const CREATURES = new Set(['beast', 'bug', 'dragon', 'bird', 'slime', 'rock', 'horse'])
const ROBED = new Set(['magic', 'choir', 'thunder', 'fire'])
const CASTERS = new Set(['magic', 'thunder', 'fire', 'choir'])

/*
 * shot: what a ranged unit throws, and the particle it is drawn with (see the atlas in stage.js).
 */
const SHOTS = {
  arrow: { color: '#e8f4ff', sprite: 'spark' }, fire: { color: '#ff8a2a', sprite: 'flame' },
  thunder: { color: '#a8d8ff', sprite: 'star' }, magic: { color: '#c08aff', sprite: 'star' },
  heal: { color: '#7affa0', sprite: 'leaf' }, web: { color: '#f0f0f0', sprite: 'snow' },
  goo: { color: '#8aff6a', sprite: 'smoke' }, breath: { color: '#ff6a2a', sprite: 'flame' },
  feather: { color: '#ffe08a', sprite: 'leaf' }, bone: { color: '#f0ead8', sprite: 'shard' },
  curse: { color: '#9a6aff', sprite: 'void' },
}

/** The shape of a unit, how it fights and what it throws, from its card. */
export function plan(card) {
  if (card?.hero) {
    return {
      hero: true, voice: 'man', style: HERO_STYLE[card.portrait.split('-')[0]] || 'cast', shot: 'magic', shotColor: SHOTS.magic.color, shotSprite: SHOTS.magic.sprite,
      legs: 'none', creature: false, size: 1, width: HERO_WIDTH, art: heroUrl(card.portrait), fallbackArt: heroUrl('guerreiro'),
    }
  }
  const voice = card?.voice || 'man'
  const type = card?.type?.name
  const isWarrior = type === 'Guerreiro'
  const isCleric = type === 'Clérigo'
  const creature = CREATURES.has(voice)
  let style = isWarrior ? 'melee' : 'cast'
  let shot = isCleric ? 'heal' : 'magic'
  if (!isWarrior && !isCleric) {
    if (CASTERS.has(voice)) shot = voice === 'choir' ? 'magic' : voice
    else if (voice === 'dragon') shot = 'breath'
    else if (voice === 'bird') shot = 'feather'
    else if (voice === 'bug') shot = 'web'
    else if (voice === 'slime') shot = 'goo'
    else if (voice === 'bones') { style = 'bow'; shot = 'bone' }
    else if (voice === 'undead') shot = 'curse'
    else if (!creature) { style = 'bow'; shot = 'arrow' }
  }
  const legs = creature ? 'none' : (isCleric || ROBED.has(voice)) ? 'robe' : 'legs'
  const size = { kid: 0.84, goblin: 0.82, orc: 1.1, troll: 1.14, dragon: 1.12, rock: 1.1, slime: 0.86, bug: 0.95 }[voice] || 1
  const fallbackArt = fallbackOf(card)
  const art = artUrl(String(card?.id || '').slice(0, 6)) || fallbackArt
  return { voice, style, shot, shotColor: SHOTS[shot].color, shotSprite: SHOTS[shot].sprite, legs, creature, size, art, fallbackArt }
}

/* ── The picture: colours and depth, read once per card ─────── */
const arts = new Map() // url → Promise<{ w, h, color: ImageData, depth: Float32Array }>

/**
 * The picture of a card. A failure is not kept: it is tried once more a moment later and, if it
 * fails again, `fallback` (the picture of its class) stands in for it.
 */
export function loadArt(url, fallback = null) {
  if (!url) return fallback ? loadArt(fallback) : Promise.resolve(null)
  if (arts.has(url)) return arts.get(url)
  const job = fetchArt(url)
    .then(art => art || new Promise(resolve => setTimeout(resolve, 1500)).then(() => fetchArt(url)))
    .then(art => {
      if (art) return art
      arts.delete(url) // another unit of this card, later, tries again
      console.info(`[holograms] picture not loaded: ${url}${fallback && fallback !== url ? ' (class picture instead)' : ''}`)
      return fallback && fallback !== url ? loadArt(fallback) : null
    })
  arts.set(url, job)
  return job
}

function fetchArt(url) {
  return new Promise((resolve) => {
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => {
      try {
        const w = img.width / 2, h = img.height
        const canvas = document.createElement('canvas')
        canvas.width = img.width
        canvas.height = h
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        ctx.drawImage(img, 0, 0)
        const all = ctx.getImageData(0, 0, img.width, h).data
        const color = new ImageData(w, h)
        const depth = new Float32Array(w * h)
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const i = y * w + x, s = (y * img.width + x) * 4, d = (y * img.width + w + x) * 4
          for (let c = 0; c < 4; c++) color.data[i * 4 + c] = all[s + c]
          depth[i] = all[d] / 255
        }
        resolve({ w, h, color, depth })
      } catch {
        resolve(null)
      }
    }
    img.onerror = () => resolve(null)
    img.src = url
  })
}

/* How wide each picture is, in the units of a figure (a figure is about 1 tall) */
const CARD_WIDTH = 0.56
const HERO_WIDTH = 0.82
/* The pictures have two pixels for each unit they are drawn in (DENSITY, scripts/pixel-art/engine.mjs) */
const DENSITY = 2

/**
 * The relief of a picture. step: 1 (a corner for each unit of the drawing) or 2 (half: lighter). The
 * colours are always the whole picture's, pixel for pixel, and so is the silhouette, since the fragments
 * outside it are thrown away. Built in the art's pixels, then scaled to `width`, with the origin at the
 * middle of its lower edge. Also returns where its pixels are, for the shatter.
 */
export function buildRelief(art, grain = 1, width = CARD_WIDTH) {
  const { w, h, color, depth } = art
  const PX = width / w, step = grain * DENSITY
  const cw = Math.ceil(w / step), ch = Math.ceil(h / step)
  const solid = new Uint8Array(cw * ch)
  const cellDepth = new Float32Array(cw * ch)
  const cellPixel = new Int32Array(cw * ch).fill(-1) // one opaque pixel of each cell, for the walls' colour
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x
    if (color.data[i * 4 + 3] < 128) continue
    const c = Math.floor(y / step) * cw + Math.floor(x / step)
    solid[c] = 1
    if (depth[i] >= cellDepth[c]) { cellDepth[c] = depth[i]; cellPixel[c] = i }
  }
  const FRONT = 1.2 * DENSITY, RELIEF = 11 * DENSITY, BACK = 0.55 // in pixels: the least thickness, the relief, the back's share
  const zFront = (d) => FRONT + d * RELIEF
  const zBack = (d) => -(FRONT + d * RELIEF * BACK)
  // The depth of each corner: the mean of the solid cells around it
  const cornerDepth = (cx, cy) => {
    let sum = 0, n = 0
    for (const [dx, dy] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) {
      const x = cx + dx, y = cy + dy
      if (x >= 0 && y >= 0 && x < cw && y < ch && solid[y * cw + x]) { sum += cellDepth[y * cw + x]; n++ }
    }
    return n ? sum / n : 0
  }
  const positions = [], uvs = [], indices = []
  const vx = (cx) => (cx * step - w / 2) * PX
  const vy = (cy) => (h - cy * step) * PX
  // Front and back: a grid of shared corners each
  const grid = (side) => {
    const base = positions.length / 3
    for (let cy = 0; cy <= ch; cy++) for (let cx = 0; cx <= cw; cx++) {
      const d = cornerDepth(cx, cy)
      positions.push(vx(cx), vy(cy), (side > 0 ? zFront(d) : zBack(d)) * PX)
      uvs.push(Math.min(1, (cx * step) / w), 1 - Math.min(1, (cy * step) / h))
    }
    return base
  }
  const front = grid(1), back = grid(-1)
  const at = (base, cx, cy) => base + cy * (cw + 1) + cx
  for (let cy = 0; cy < ch; cy++) for (let cx = 0; cx < cw; cx++) {
    if (!solid[cy * cw + cx]) continue
    const a = at(front, cx, cy), b = at(front, cx + 1, cy), c = at(front, cx + 1, cy + 1), d = at(front, cx, cy + 1)
    indices.push(a, d, b, b, d, c)
    const A = at(back, cx, cy), B = at(back, cx + 1, cy), C = at(back, cx + 1, cy + 1), D = at(back, cx, cy + 1)
    indices.push(A, B, D, B, C, D)
  }
  // Walls where a solid cell meets an empty one, in the colour of its edge pixel
  const empty = (x, y) => x < 0 || y < 0 || x >= cw || y >= ch || !solid[y * cw + x]
  for (let cy = 0; cy < ch; cy++) for (let cx = 0; cx < cw; cx++) {
    const c = cy * cw + cx
    if (!solid[c]) continue
    const p = cellPixel[c]
    const u = ((p % w) + 0.5) / w, v = 1 - (Math.floor(p / w) + 0.5) / h
    for (const [dx, dy, x1, y1, x2, y2] of [[-1, 0, 0, 1, 0, 0], [1, 0, 1, 0, 1, 1], [0, -1, 0, 0, 1, 0], [0, 1, 1, 1, 0, 1]]) {
      if (!empty(cx + dx, cy + dy)) continue
      const base = positions.length / 3
      for (const [ex, ey] of [[cx + x1, cy + y1], [cx + x2, cy + y2]]) {
        const d = cornerDepth(ex, ey)
        positions.push(vx(ex), vy(ey), zFront(d) * PX, vx(ex), vy(ey), zBack(d) * PX)
        uvs.push(u, v, u, v)
      }
      indices.push(base, base + 1, base + 2, base + 2, base + 1, base + 3)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()

  // Where the pixels are (a sample), for the hologram breaking into them when the unit dies
  const shatter = []
  const every = Math.max(1, Math.round(Math.sqrt((w * h) / 900)))
  for (let y = 0; y < h; y += every) for (let x = 0; x < w; x += every) {
    const i = y * w + x
    if (color.data[i * 4 + 3] < 128) continue
    shatter.push([(x - w / 2) * PX, (h - y) * PX, zFront(depth[i]) * PX, color.data[i * 4] / 255, color.data[i * 4 + 1] / 255, color.data[i * 4 + 2] / 255])
  }
  // The colours of the lowest rows: the legs (or the robe) are dressed in them
  const bottom = (from, to) => {
    const sum = [0, 0, 0]
    let n = 0
    for (let y = Math.floor(h * from); y < Math.floor(h * to); y++) for (let x = Math.floor(w * 0.3); x < Math.floor(w * 0.7); x++) {
      const i = y * w + x
      if (color.data[i * 4 + 3] < 128) continue
      for (let c = 0; c < 3; c++) sum[c] += color.data[i * 4 + c]
      n++
    }
    return n ? new THREE.Color(sum[0] / n / 255, sum[1] / n / 255, sum[2] / n / 255) : new THREE.Color('#556070')
  }
  // How wide the figure is at its lower edge: the legs stand under it
  let left = w, right = 0
  for (let x = 0; x < w; x++) if (color.data[((h - 2) * w + x) * 4 + 3] >= 128) { left = Math.min(left, x); right = Math.max(right, x) }
  return {
    geometry, shatter, height: h * PX, width: w * PX,
    hipWidth: right > left ? (right - left) * PX : w * PX * 0.5,
    clothes: bottom(0.82, 0.98), boots: bottom(0.6, 0.75),
  }
}

/* ── Legs, or a robe, under the relief ──────────────────────── */
let legShapes = null
const shapes = () => (legShapes ||= {
  box: new THREE.BoxGeometry(1, 1, 1),
  cone: new THREE.CylinderGeometry(0.5, 1, 1, 8, 1, true),
})
export function disposeShapes() {
  if (!legShapes) return
  Object.values(legShapes).forEach(g => g.dispose())
  legShapes = null
}

/**
 * What the relief stands on. mats: { clothes, boots }. Returns the leg pivots (at the hip) and
 * how tall it is: the relief goes on top.
 */
export function buildLegs(root, mats, relief, kind) {
  const s = shapes()
  const hip = 0.3
  const width = Math.min(relief.hipWidth, relief.width * 0.62)
  if (kind === 'robe') {
    const robe = new THREE.Mesh(s.cone, mats.clothes)
    robe.scale.set(width * 0.55, hip, width * 0.3)
    robe.position.y = hip / 2
    root.add(robe)
    return { legs: [], hip, robe }
  }
  const legs = []
  for (const side of [-1, 1]) {
    const leg = new THREE.Group()
    leg.position.set(side * width * 0.22, hip, 0)
    const thigh = new THREE.Mesh(s.box, mats.clothes)
    thigh.scale.set(width * 0.26, hip * 0.78, 0.085)
    thigh.position.y = -hip * 0.39
    const boot = new THREE.Mesh(s.box, mats.boots)
    boot.scale.set(width * 0.3, hip * 0.24, 0.13)
    boot.position.set(0, -hip * 0.88, 0.02)
    leg.add(thigh, boot)
    root.add(leg)
    legs.push(leg)
  }
  return { legs, hip }
}
