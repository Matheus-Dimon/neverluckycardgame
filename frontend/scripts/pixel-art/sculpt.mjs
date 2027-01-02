/*
 * The 3D figures of the units and heroes, sculpted from their own pixel art. Each drawing is made
 * again with trace on (engine.mjs), which keeps its shapes apart. Every part of the body becomes a
 * solid of rings around a line (a head, a torso, a leg, a hat that goes round the head), with the
 * drawing on its front and the sides and back painted from it; what is drawn on a part stays on it,
 * raised where the drawing raises it. What a card never shows, the arms, is added, and the roster
 * (model/roster.js) says what each hand holds.
 *
 * Writes public/holo/sculpt/<figure>.webp (the pictures of one figure) and
 * src/holograms/model/sculpted.js (the shapes); model/sculpt.js puts the two together.
 *
 *   npm run holo-art                                      (holo.mjs runs it too)
 *   node scripts/pixel-art/sculpt.mjs p1_001 hero-orc     only those (the rest stay as they are)
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { Picture, noise, toned, trace } from './engine.mjs'
import * as kit from './card-kit.mjs'
import { LIGHT } from './cards-light.mjs'
import { DARK } from './cards-dark.mjs'
import { HEROES, KITS } from './heroes.mjs'
import { CAST } from './cast.mjs'
import { MONSTERS } from './monsters.mjs'
import { GAIT } from './limbs.mjs'
import { HERO_STANCE, stanceOf, wholeCard, wholeHero } from './lower.mjs'
import { later, writeAll } from './webp.mjs'
import { load } from '../../tests/bundle.mjs'

const root = fileURLToPath(new URL('../../', import.meta.url))
const OUT = `${root}public/holo/sculpt/`
const DATA = `${root}src/holograms/model/sculpted.js`
const rig = await load(`export * from './holograms/model/rig.js'
export { RAMP_NAMES, rampColor } from './holograms/model/palette.js'
export { ORDER, ROSTER } from './holograms/model/roster.js'`)

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const lerp = (a, b, t) => a + (b - a) * t
const DEG = Math.PI / 180
/* Model units for one pixel of the drawing (two of them make a unit): cards, heroes */
const SCALE = { card: 0.0095 / 2, hero: 0.0066 / 2 }
/* The distance between two rings, in pixels, and how many corners each ring has */
const STEP = { card: 5, hero: 7 }
const portraits = { ...Object.fromEntries(Object.entries({ ...CAST, ...HEROES }).map(([who, [draw]]) => [who, () => draw('calm')])), ...MONSTERS }

/* ── What the roster's hands hold ───────────────────────────── */
/* The family of drawing each item is */
const FAMILY = {
  shield: 'shield', sword: 'sword', greatsword: 'sword', dagger: 'sword', mace: 'mace', axe: 'axe', hammer: 'mace', bigBone: 'mace',
  spear: 'staff', halberd: 'staff', scythe: 'staff', pitchfork: 'staff', trident: 'staff', lance: 'staff', staff: 'staff', banner: 'staff',
  cane: 'staff', shovel: 'staff', mop: 'staff', bow: 'bow', crossbow: 'bow', book: 'book', orb: 'orb', flame: 'flame',
}
/* The shape of each family */
const SHAPE_OF = { shield: 'shield', sword: 'sword', staff: 'staff', mace: 'staff', axe: 'staff', bow: 'bow', book: 'book', orb: 'orb', flame: 'flame' }
/* The pose of the arms (gear.js, HOLD): [forward, out, elbow] */
const HOLD = {
  idle: [0.04, 0.12, 0.2], fists: [0.1, 0.17, 0.45], sword: [0.2, 0.18, 1.0], greatsword: [0.15, 0.18, 1.1], dagger: [0.25, 0.12, 1.2],
  spear: [0.15, 0.22, 0.9], staff: [0.18, 0.22, 0.95], banner: [0.15, 0.24, 0.9], bow: [0.2, 0.12, 1.2], shield: [0.25, 0.14, 1.1],
  book: [0.35, 0.0, 1.35], pot: [0.3, -0.12, 1.25], chalice: [0.35, -0.14, 1.45], cup: [0.3, 0.1, 1.4], orb: [0.35, 0.14, 1.45],
  lantern: [0.2, 0.28, 1.0], candle: [0.3, 0.08, 1.5], shoulder: [0.35, 0.3, 2.25], mace: [0.2, 0.2, 1.0], axe: [0.2, 0.2, 1.1],
  flame: [0.35, 0.34, 1.4], bolt: [0.45, 0.32, 0.7], point: [0.55, 0.08, 2.0], raised: [0.45, 0.55, 1.9], pray: [0.45, -0.34, 1.75],
  hug: [0.35, -0.2, 1.4], cupped: [0.35, -0.34, 1.48], hip: [0.1, 0.23, 1.15], blow: [0.95, -0.2, 1.9], cane: [0.15, 0.2, 0.7],
}
const ALIAS = { crozier: 'staff', harp: 'staff', lute: 'hug', flute: 'chalice', hammer: 'shoulder', goblet: 'cup', bottle: 'cup', bigBone: 'mace', scythe: 'staff', halberd: 'spear', pitchfork: 'spear', trident: 'spear', lance: 'spear', shovel: 'spear' }
const holdOf = (thing) => HOLD[thing?.pose] || HOLD[ALIAS[thing?.item] || thing?.item] || HOLD.idle

/* ── The drawing, with its shapes apart ─────────────────────── */
function gather(key) {
  trace.on = true
  kit.forHologram.on = true
  try {
    if (key.startsWith('hero-')) {
      const who = key.slice(5), stance = HERO_STANCE[who]
      const p = portraits[who]()
      const upper = { color: p.render({ dither: 0.45 }), depth: p.depth, ramps: p.ramps, level: p.level, w: p.pw, h: p.ph, s: p.s }
      return compose(key, p, wholeHero(upper, stance, KITS[who]), stance)
    }
    const side = key.slice(0, 2), n = key.slice(3).replace(/^0+/, '')
    const stance = stanceOf(side, n)
    const p = (side === 'p1' ? LIGHT : DARK)[n]()
    const upper = { color: p.render({ dither: 0.45 }), depth: Float32Array.from(p.depth), w: p.pw, h: p.ph, s: p.s, ramps: p.ramps, level: Float32Array.from(p.level), poles: p.poles }
    return compose(key, p, stance[0] === 'whole' ? null : wholeCard(upper, stance), stance)
  } finally {
    trace.on = false
    kit.forHologram.on = false
  }
}

/* Every layer of the two halves on one canvas, each pixel in the colour it has in the drawing. The
   drawing's own outline is left out: the figure in the round draws its own. */
function compose(key, upper, full, stance) {
  const hero = key.startsWith('hero-')
  const s = upper.s, W = full ? full.w : upper.pw, H = full ? full.h : upper.ph, off = full ? full.off : 0
  const layers = []
  const tails = []
  const push = (tag, inst, pix, col, lift, spine, colors, group) => {
    if (pix.length) layers.push({ tag, inst, pix, col, lift, spine, ramp: colors, group, i: layers.length })
  }
  const traced = (picture, dx, group, keep) => {
    const glows = picture.glows
    for (const l of picture.layers()) {
      const pix = [], col = [], lift = []
      for (let k = 0; k < l.pixels.length; k++) {
        const i = l.pixels[k], x = i % picture.pw, y = (i / picture.pw) | 0
        if (!keep(x + dx, y)) continue
        const c = picture.tone(i, l.ramps[k], l.level[k], l.fixed[k])
        if (!c) continue
        const lit = l.fixed[k] && glows.some(([gx, gy, r]) => Math.hypot(x / s - gx, y / s - gy) < r * 0.3)
        pix.push(y * W + x + dx)
        col.push([clamp(Math.round(c[0]), 0, 255), clamp(Math.round(c[1]), 0, 255), clamp(Math.round(c[2]), 0, 255), lit ? 1 : 0])
        lift.push(l.lift?.[k] ?? 0)
      }
      const spine = l.spine?.map(([x, y, r]) => [x * s + dx, y * s, r * s])
      push(l.part, l.inst, pix, col, lift, spine, l.ramp || dominant(l.ramps), group)
    }
    for (const t of picture.tails || []) tails.push(t.map(([x, y, r]) => [x * s + dx, y * s, r * s]))
  }
  if (full) {
    const cut = upper.ph - full.bleed * s
    traced(full.picture, 0, 'lower', (x, y) => y >= cut)
    const pix = [], col = [], lift = []
    for (let i = 0; i < W * H; i++) if (full.mantle[i * 4 + 3]) { pix.push(i); col.push([full.mantle[i * 4], full.mantle[i * 4 + 1], full.mantle[i * 4 + 2], 0]); lift.push(3) }
    push('hem', 0, pix, col, lift, null, null, 'hem')
  }
  traced(upper, off, 'upper', () => true)

  let top = H, floor = 0, left = W, right = 0
  for (const l of layers) for (const i of l.pix) {
    const x = i % W, y = (i / W) | 0
    top = Math.min(top, y); floor = Math.max(floor, y + 1); left = Math.min(left, x); right = Math.max(right, x + 1)
  }
  const f = upper.faceAt
  const face = f && { cx: f.cx * s + off, cy: f.cy * s, w: f.w * s, top: f.top * s, chin: f.chin * s, skin: f.skin }
  const kind = hero ? 'hero' : 'card'
  const fit = Math.min(SCALE[kind], 1.5 / (floor - top), 0.92 / (right - left))
  const U = Math.max(fit, Math.min(1.02 / (floor - top), 0.92 / (right - left)))
  return { key, hero, kind, s, W, H, off, cx: W / 2, top, floor, U, face, layers, tails, stance: stance[0], y0: upper.ph }
}

function dominant(list) {
  const count = new Map()
  for (const r of list) if (r) count.set(r, (count.get(r) || 0) + 1)
  return [...count].sort((a, b) => b[1] - a[1])[0]?.[0] || null
}

/* ── What each shape is ─────────────────────────────────────── */
const ROLE = {
  face: 'head', 'face.ears': 'ears', 'face.nose': 'nose', 'face.brows': 'decal', 'face.warts': 'decal', moustache: 'stache', beard: 'beard',
  hair: 'headgear', longHair: 'backhair', hood: 'headgear', 'hood.back': 'hoodback', helmet: 'headgear', crown: 'headgear', mitre: 'headgear', halo: 'halo',
  neck: 'neck', body: 'torso', chest: 'torso', plate: 'plate', hips: 'hips', hem: 'skirt', drape: 'skirt', 'drape.back': 'cloak', cloak: 'cloak', slab: 'slab',
  tail: 'tail', legL: 'legL', legR: 'legR', armL: 'armL', armR: 'armR', hand: 'hand', shield: 'item', kite: 'item', sword: 'item', pole: 'item', staff: 'item',
  bow: 'item', book: 'item', orb: 'item', flame: 'item', wings: 'wing', batWings: 'wing', eye: 'decal', marks: 'marks',
}
/* The family each tagged piece of the drawing is */
const TAG_FAMILY = { shield: 'shield', kite: 'shield', sword: 'sword', pole: 'staff', staff: 'staff', bow: 'bow', book: 'book', orb: 'orb', flame: 'flame' }
const HUMANOID = new Set(['plate', 'leather', 'wraps', 'robe', 'bone', 'ghost', 'engine', 'stone', 'roots', 'whole'])
/* The solids that make a face. Nothing the drawing puts behind one may cover it */
const FACEY = new Set(['head', 'ears', 'nose', 'stache', 'beard', 'neck'])
/* What goes round or behind a head: it lets the face through wherever the drawing shows it */
const HOLLOW = new Set(['headgear', 'halo', 'backhair', 'hoodback', 'cloak', 'slab', 'object', 'pauldron', 'tube', 'wing', 'plate'])

function box(pix, W) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, sx = 0, sy = 0
  for (const i of pix) {
    const x = i % W, y = (i / W) | 0
    x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); sx += x; sy += y
  }
  return { x0, y0, x1, y1, mx: sx / pix.length, my: sy / pix.length, area: pix.length }
}
const pixelsOf = (v) => v.layers.flatMap(x => x.pix)
/* The pieces of a set of pixels that do not touch each other */
function pieces(pix, W) {
  const left = new Set(pix), out = []
  for (const first of pix) {
    if (!left.delete(first)) continue
    const piece = [first]
    for (let k = 0; k < piece.length; k++) {
      const i = piece[k]
      for (const d of [-W - 1, -W, -W + 1, -1, 1, W - 1, W, W + 1]) if (left.delete(i + d)) piece.push(i + d)
    }
    out.push(piece)
  }
  return out
}
const quantile = (list, q) => { const a = [...list].sort((x, y) => x - y); return a.length ? a[Math.floor((a.length - 1) * q)] : 0 }
const elongated = (l) => l.spine && l.spine.length > 1 && (() => {
  let len = 0, r = 0
  for (let i = 1; i < l.spine.length; i++) len += Math.hypot(l.spine[i][0] - l.spine[i - 1][0], l.spine[i][1] - l.spine[i - 1][1])
  for (const p of l.spine) r = Math.max(r, p[2])
  return len > r * 3
})()

/* ── The solids ─────────────────────────────────────────────── */
/* depth: how deep, per half width; max in model units; back: how its far side is painted */
const SOLID = {
  head: { depth: 0.95, max: 0.135, back: 'paint', sym: true, n: 18 },
  torso: { depth: 0.68, max: 0.122, back: 'mirror', sym: true, n: 18 },
  mass: { depth: 0.82, max: 0.17, back: 'paint', sym: true, n: 18 },
  neck: { depth: 1, max: 0.06, back: 'mirror', sym: true, n: 8 },
  skirt: { depth: 0.6, max: 0.125, back: 'mirror', sym: true, n: 18 },
  hips: { depth: 0.64, max: 0.11, back: 'mirror', sym: true, n: 14 },
  leg: { depth: 1, max: 0.075, back: 'mirror', n: 10 },
  arm: { depth: 1, max: 0.07, back: 'mirror', n: 8 },
  hand: { depth: 0.85, max: 0.05, back: 'mirror', n: 8 },
  ears: { depth: 0.4, max: 0.02, back: 'mirror', n: 6 },
  nose: { depth: 1.1, max: 0.03, back: 'mirror', n: 8 },
  stache: { depth: 1.1, max: 0.028, back: 'mirror', n: 10 },
  beard: { depth: 0.62, max: 0.07, back: 'mirror', n: 12 },
  headgear: { depth: 0.94, max: 0.17, back: 'ring', n: 18 },
  halo: { depth: 1, max: 0.14, back: 'crown', n: 16 },
  backhair: { depth: 0.45, max: 0.07, back: 'mirror', n: 12 },
  hoodback: { depth: 0.55, max: 0.11, back: 'mirror', n: 14 },
  cloak: { depth: 0.16, max: 0.028, back: 'mirror', n: 14 },
  slab: { depth: 0.14, max: 0.035, back: 'mirror', n: 12 },
  wing: { depth: 0.18, max: 0.034, back: 'mirror', n: 8 },
  tube: { depth: 1, max: 0.09, back: 'mirror', n: 8 },
  tail: { depth: 1, max: 0.08, back: 'mirror', n: 10 },
  object: { depth: 0.55, max: 0.075, back: 'mirror', n: 12 },
  plate: { depth: 0.7, max: 0.09, back: 'mirror', n: 12 },
  pauldron: { depth: 0.95, max: 0.085, back: 'mirror', n: 12 },
  shield: { depth: 0.22, max: 0.03, back: 'mirror', n: 14 },
  sword: { depth: 0.35, max: 0.012, back: 'mirror', n: 8 },
  staff: { depth: 1, max: 0.02, back: 'mirror', n: 6 },
  book: { depth: 0.4, max: 0.035, back: 'mirror', n: 10 },
  orb: { depth: 1, max: 0.08, back: 'mirror', n: 10 },
  flame: { depth: 0.8, max: 0.04, back: 'mirror', n: 8 },
  bow: { depth: 0.3, max: 0.018, back: 'mirror', n: 8 },
}

function sculpt(key) {
  const fig = gather(key)
  const spec = rig.ROSTER[key] || {}
  const { W, H, s, cx, face, layers } = fig
  const hero = fig.hero
  const humanoid = HUMANOID.has(fig.stance) && (!!face || layers.some(l => l.tag === 'body'))
  const y = (units) => units * s // the cards' units to pixels
  const boxes = layers.map(l => box(l.pix, W))

  // The joints, from where the drawing puts them
  const chin = face ? face.chin : fig.top + (fig.floor - fig.top) * 0.34
  const legsOf = layers.filter(l => l.tag === 'legL' || l.tag === 'legR')
  const legTop = legsOf.length ? Math.min(...legsOf.map(l => boxes[l.i].y0)) : null
  const stanceY0 = fig.y0 // the cut of the drawing above: the lower body starts there
  const hipY = hero ? stanceY0 + y(38) : legTop !== null ? clamp(legTop + y(2), stanceY0 - y(4), stanceY0 + y(8)) : Math.min(fig.floor - y(12), stanceY0 - y(2))
  const kneeY = hero ? stanceY0 + y(38 + 27 * 1.43) : stanceY0 + y(27)

  /* ── Which solid each layer goes into ── */
  const solids = new Map() // id → { id, kind, bone, layers: [] }
  const solid = (id, kind, bone, extra = {}) => {
    let v = solids.get(id)
    if (!v) solids.set(id, (v = { id, kind, bone, layers: [], first: Infinity, ...extra }))
    return v
  }
  const owner = new Array(W * H).fill(null) // the solid seen at each pixel, as the layers are laid
  const bodyStart = Math.min(...layers.filter(l => l.group === 'upper' && ['body', 'face'].includes(l.tag)).map(l => l.i), Infinity)
  const sideOf = (x) => (x < cx ? 'L' : 'R')
  const put = (v, l, pix = l.pix) => {
    v.layers.push({ l, pix })
    v.first = Math.min(v.first, l.i)
    for (const i of pix) owner[i] = v
  }
  const split = (l, test) => {
    const a = [], b = []
    for (const i of l.pix) (test(i % W, (i / W) | 0) ? a : b).push(i)
    return [a, b]
  }
  const cover = (l) => l.pix.reduce((n, i) => n + (owner[i] ? 1 : 0), 0) / l.pix.length
  const decal = (l, raise = true) => {
    for (const i of l.pix) if (owner[i]) (owner[i].marks ||= []).push([l, i, raise])
  }
  /* What a creature without a person's shape is made of: a body mass, a head, or a small thing */
  const beast = (l, b) => {
    if (b.area < y(13) * y(13)) return put(solid(`obj${l.i}`, 'object', rig.BONE.torso, { surface: true }), l)
    const high = b.my < fig.top + (fig.floor - fig.top) * 0.4 && b.y1 < fig.top + (fig.floor - fig.top) * 0.6
    put(solid(`mass${l.i}`, 'mass', high ? rig.BONE.head : rig.BONE.torso, { high }), l)
  }

  for (const l of layers) {
    const b = boxes[l.i]
    let role = l.tag === 'bones' ? (face && Math.abs(b.mx - face.cx) < face.w && b.my < face.chin + y(4) && b.area > face.w * face.w ? 'head' : null) : ROLE[l.tag]
    if (role === undefined) role = null
    // Tentacles are each their own round length, with what is on them painted on
    if (fig.stance === 'tentacles' && l.tag === 'hips') role = l.spine && elongated(l) ? 'tentacle' : 'decal'
    if (role === 'hips' && b.my > kneeY - y(4)) role = b.mx < cx ? 'legL' : 'legR' // the feet under a robe
    // A face not drawn as one (a mask, a skull): the big round thing at the top is the head
    if (role === null && !face && HUMANOID.has(fig.stance) && Math.abs(b.mx - cx) < y(7) && b.y0 < chin - y(14) && b.y1 < chin + y(8) && b.x1 - b.x0 > y(13) && b.area > y(10) * y(10)) role = 'head'
    if (role === null) {
      const near = face && Math.abs(b.mx - face.cx)
      if (bodyStart < Infinity && l.i < bodyStart) role = 'back'
      else if (face && b.y0 < face.cy && near > face.w * 0.35 && near < face.w * 1.5 && elongated(l)) role = 'horn'
      else if (face && b.y1 <= face.cy - y(1.5) && near < face.w * 1.5 && b.area > 24 * s) role = 'headgear'
      else if (face && near < face.w * 1.15 && b.my > face.top - y(3) && b.my < face.chin + y(1) && b.x1 - b.x0 < face.w * 2.4 && b.y1 - b.y0 < (face.chin - face.top) * 1.2) role = cover(l) > 0.45 ? 'decal' : 'headgear'
      else if (face && near < face.w * 1.9 && b.y0 < face.cy && b.y1 < face.chin + y(6) && b.x1 - b.x0 < face.w) role = cover(l) > 0.45 ? 'decal' : 'headgear' // a cap's flap, an earring
      else if (face && b.x0 < face.cx - face.w && b.x1 > face.cx + face.w && b.y0 < face.cy && b.y1 < face.chin + y(14) && b.area < (b.x1 - b.x0) * (b.y1 - b.y0) * 0.72) role = 'headgear'
      else role = 'thing'
    }
    switch (role) {
      case 'decal': decal(l); break
      case 'marks': break // placed at the end
      case 'tentacle': put(solid(`tube${l.i}`, 'tube', rig.BONE.hem, { spine: l.spine, surface: true }), l); break
      // More heads than one: the others stand beside and behind the one in the middle
      case 'head': put(face && Math.abs(b.mx - face.cx) > face.w * 0.9 ? solid(`head${l.i}`, 'head', rig.BONE.head, { aside: true }) : solid('head', 'head', rig.BONE.head), l); break
      case 'ears': {
        const [a, c] = split(l, (x) => x < (face?.cx ?? cx))
        if (a.length) put(solid('earL', 'ears', rig.BONE.head), l, a)
        if (c.length) put(solid('earR', 'ears', rig.BONE.head), l, c)
        break
      }
      case 'nose': put(solid('nose', 'nose', rig.BONE.head), l); break
      case 'stache': put(solid('stache', 'stache', rig.BONE.head), l); break
      case 'beard': put(solid('beard', 'beard', rig.BONE.head), l); break
      // The back of a hood that has no front of its own is a collar behind the head, not round it
      case 'headgear': case 'hoodback': put(l.tag === 'hood.back' && !layers.some(x => x.tag === 'hood') ? solid('hoodback', 'hoodback', rig.BONE.head) : solid('headgear', 'headgear', rig.BONE.head), l); break
      case 'horn': put(solid(`horn${l.i}`, 'tube', rig.BONE.head, { spine: l.spine, surface: true }), l); break
      case 'halo': put(solid('halo', 'halo', rig.BONE.head), l); break
      case 'neck': put(solid('neck', 'neck', rig.BONE.torso), l); break
      case 'torso': {
        if (!humanoid) { put(solid('mass', 'mass', rig.BONE.torso), l); break }
        const [a, c] = split(l, (x, yy) => yy <= hipY + y(2))
        if (a.length) put(solid('torso', 'torso', rig.BONE.torso), l, a)
        if (c.length && !hero) put(solid('skirt', 'skirt', rig.BONE.hem), l, c)
        break
      }
      case 'plate': {
        if (Math.abs(b.mx - cx) > y(9) && b.x1 - b.x0 < y(26)) {
          if (cover(l) > 0.85 && b.area < y(8) * y(8)) decal(l)
          else put(solid(`pauldron${sideOf(b.mx)}`, 'pauldron', rig.BONE.torso), l)
        } else if (cover(l) > 0.9 && b.area < y(10) * y(10)) decal(l)
        else put(solid('plate', 'plate', rig.BONE.torso), l)
        break
      }
      case 'hips': {
        if (cover(l) > 0.8 && b.area < y(7) * y(7)) decal(l)
        else put(solid('hips', 'hips', rig.BONE.torso), l)
        break
      }
      case 'skirt': put(solid('skirt', 'skirt', rig.BONE.hem), l); break
      case 'cloak': put(solid('cloak', 'cloak', rig.BONE.cape), l); break
      case 'slab': put(solid('slab', 'slab', rig.BONE.torso), l); break
      case 'backhair': put(solid('backhair', 'backhair', rig.BONE.head), l); break
      case 'back': {
        if (b.area < y(5) * y(5)) decal(l, false)
        else put(solid(`back${l.i}`, 'slab', rig.BONE.torso, { behind: true }), l)
        break
      }
      case 'tail': put(solid('tail', 'tail', rig.BONE.tail, { tail: true }), l); break // cut along its lines below
      case 'legL': case 'legR': put(solid(role, 'leg', role === 'legL' ? rig.BONE.thighL : rig.BONE.thighR), l); break
      case 'armL': case 'armR': put(solid(role, 'arm', role === 'armL' ? rig.BONE.armL : rig.BONE.armR), l); break
      case 'hand': put(solid(`hand${sideOf(b.mx)}`, 'hand', b.mx < cx ? rig.BONE.foreL : rig.BONE.foreR, { prop: true }), l); break
      case 'wing': {
        const [a, c] = split(l, (x) => x < cx)
        if (a.length) put(solid('wingL', 'wing', rig.BONE.wingL), l, a)
        if (c.length) put(solid('wingR', 'wing', rig.BONE.wingR), l, c)
        break
      }
      case 'item': {
        const family = TAG_FAMILY[l.tag]
        put(solid(`item:${l.tag}:${l.inst || l.i}`, SHAPE_OF[family] || 'object', rig.BONE.torso, { family, cand: humanoid, surface: true }), l)
        break
      }
      default: { // 'thing': an object, a horn, a mouth, a sash...
        const covered = cover(l)
        if (b.area < 36 * s * s && covered > 0.2) { decal(l); break }
        if (covered >= 0.65) {
          if (b.area > 110 * s * s && quantile(l.lift, 0.75) >= 4) put(solid(`obj${l.i}`, 'object', owner[Math.round(b.my) * W + Math.round(b.mx)]?.bone ?? rig.BONE.torso, { surface: true }), l)
          else decal(l)
          break
        }
        if (elongated(l)) { put(solid(`tube${l.i}`, 'tube', rig.BONE.torso, { spine: l.spine, cand: humanoid, surface: true }), l); break }
        if (!humanoid) { beast(l, b); break }
        // A pair of things at the shoulders (guards, spikes) stays on them
        const shoulder = Math.abs(b.mx - cx) > y(10) && b.my > chin - y(2) && b.my < chin + y(20) && b.y1 - b.y0 < y(20)
        put(solid(`thing${l.i}`, shoulder ? 'pauldron' : 'object', rig.BONE.torso, { cand: true, surface: true }), l)
      }
    }
  }
  // Strings, motion lines and other marks drawn over nothing go with whatever surrounds them
  for (const l of layers.filter(l => l.tag === 'marks')) {
    const vs = [...solids.values()].map(v => ({ v, b: box(pixelsOf(v), W) }))
    const loose = []
    for (let k = 0; k < l.pix.length; k++) {
      const x = l.pix[k] % W, yy = (l.pix[k] / W) | 0
      const home = vs.find(({ v, b }) => v.cand && x >= b.x0 - 3 && x <= b.x1 + 3 && yy >= b.y0 - 3 && yy <= b.y1 + 3)
      if (home) (home.v.extra ||= []).push([l, k])
      else loose.push(l.pix[k])
    }
    // A ring over the head drawn as marks (a halo): it stays up there
    const crown = solids.get('headgear') || solids.get('head')
    if (!crown) continue
    const over = box(pixelsOf(crown), W).y0
    for (const piece of pieces(loose, W)) {
      const b = box(piece, W)
      if (b.y1 <= over + 3 && b.x1 - b.x0 > 12 * s) put(solid('halo', 'halo', rig.BONE.head), l, piece)
    }
  }
  // Two halves of a thing on either side (a high collar, a pair of trophies): each is its own solid
  for (const v of [...solids.values()]) {
    if (v.kind !== 'object' && v.kind !== 'backhair' && v.kind !== 'pauldron') continue
    const parts = pieces(pixelsOf(v), W).filter(p => p.length > 24 * s).map(p => ({ p, b: box(p, W) }))
    const west = parts.filter(x => x.b.x1 <= cx + 2), east = parts.filter(x => x.b.x0 >= cx - 2)
    if (!west.length || !east.length || west.length + east.length !== parts.length) continue
    if (Math.min(...east.map(x => x.b.x0)) - Math.max(...west.map(x => x.b.x1)) < 6) continue
    const right = new Set(east.flatMap(x => x.p))
    const other = { ...v, id: `${v.id}>`, layers: [], first: v.first }
    solids.set(other.id, other)
    for (const layer of v.layers) {
      const moved = layer.pix.filter(i => right.has(i))
      if (!moved.length) continue
      layer.pix = layer.pix.filter(i => !right.has(i))
      other.layers.push({ l: layer.l, pix: moved })
      for (const i of moved) if (owner[i] === v) owner[i] = other
    }
    v.layers = v.layers.filter(x => x.pix.length)
  }
  // What the face is drawn over is behind the head: long hair down the back, a high collar
  if (face) for (const v of solids.values()) {
    if (v.kind !== 'object' && v.kind !== 'pauldron') continue
    const pix = pixelsOf(v)
    const under = pix.reduce((n, i) => n + (owner[i] !== v && FACEY.has(owner[i]?.kind) ? 1 : 0), 0) / pix.length
    if (under > 0.2 && box(pix, W).y0 < face.cy) Object.assign(v, { kind: 'backhair', bone: rig.BONE.head, cand: false, surface: false })
  }
  if (face) for (const v of solids.values()) if (v.surface && !v.cand && Math.abs(box(pixelsOf(v), W).my - face.cy) < face.chin - face.cy) v.bone = rig.BONE.head

  /* ── What each hand holds: the roster says it, the drawing shows where ── */
  const holds = [spec.left?.item || spec.both?.item || null, spec.right?.item || spec.both?.item || null]
  const held = [null, null]
  let swapped = false
  if (humanoid) {
    const cands = [...solids.values()].filter(v => v.cand)
    for (const v of cands) v.box = box(pixelsOf(v), W)
    const sideIndex = (v) => ((v.box.x0 + v.box.x1) / 2 < cx ? 0 : 1)
    const score = (v, want) => {
      const b = v.box, long = Math.max(b.x1 - b.x0, b.y1 - b.y0)
      if (v.family) return v.family === FAMILY[want] ? 1e7 + b.area : b.area * 0.05
      if (face && b.y1 < face.chin - y(4) && Math.abs(b.mx - face.cx) < face.w * 2) return 0 // on the head
      if (v.kind === 'pauldron') return 0
      return long > y(14) || b.area > y(7) * y(7) ? b.area + long * long : 0
    }
    const best = (side, want) => cands.filter(v => !v.taken && sideIndex(v) === side).map(v => [score(v, want), v]).filter(([n]) => n > 0).sort((a, b) => b[0] - a[0])[0]?.[1]
    for (const side of [0, 1]) if (holds[side]) {
      const v = best(side, holds[side])
      if (v) { v.taken = true; held[side] = v }
    }
    // Drawn in the other hand than the roster says: the roster's hands are swapped for this figure
    for (const side of [0, 1]) if (holds[side] && !held[side] && !holds[1 - side] && !held[1 - side]) {
      const v = best(1 - side, holds[side])
      if (v && v.family && v.family === FAMILY[holds[side]]) {
        v.taken = true
        held[1 - side] = v
        swapped = true
        ;[holds[0], holds[1]] = [holds[1], holds[0]]
      }
    }
    // Pieces of the same thing drawn apart (a staff's stone, a sword's guard) go with it
    const meets = (a, b) => a.x0 < b.x1 + 4 && b.x0 < a.x1 + 4 && a.y0 < b.y1 + 4 && b.y0 < a.y1 + 4
    for (const v of cands) if (!v.taken && v.kind !== 'pauldron') {
      const mate = held.find(h => h && meets(v.box, h.box) && (v.family || v.box.area < h.box.area * 0.45))
      if (mate) { v.taken = true; v.with = mate }
    }
    for (const side of [0, 1]) if (held[side]) {
      const family = FAMILY[holds[side]]
      if (!held[side].family && SHAPE_OF[family]) held[side].kind = SHAPE_OF[family]
      for (const v of cands) if (v === held[side] || v.with === held[side]) {
        v.bone = side ? rig.BONE.foreR : rig.BONE.foreL
        v.item = holds[side]
        v.surface = false
      }
    }
    for (const v of cands) if (!v.item && face && v.box.y1 < face.chin + y(2) && Math.abs(v.box.mx - face.cx) < face.w * 2) v.bone = rig.BONE.head
  }
  for (const v of solids.values()) if (v.kind === 'tube' && !v.item) {
    const [x0, y0] = v.spine[0], near = owner[clamp(Math.round(y0), 0, H - 1) * W + clamp(Math.round(x0), 0, W - 1)]
    if (near && near !== v) { v.root = near; v.bone = near.bone === rig.BONE.hem ? rig.BONE.torso : near.bone }
    if (face && y0 < face.chin) v.bone = rig.BONE.head
  }
  return { fig, spec, solids, owner, hipY, kneeY, chin, humanoid, holds, held, swapped }
}

/* ── Rings along a line ─────────────────────────────────────── */
/* A station: the centre (x, y) in pixels, how far it goes to the left and right of the line (rl, rr) */

/* Across a part that stands: one ring every few rows, as wide as the drawing there; bottom to top */
function rows(pix, W, step, { sym, clip, cx }) {
  const at = new Map()
  for (const i of pix) {
    const x = i % W, y = (i / W) | 0, r = at.get(y)
    if (!r) at.set(y, [x, x + 1])
    else { r[0] = Math.min(r[0], x); r[1] = Math.max(r[1], x + 1) }
  }
  const ys = [...at.keys()]
  const top = Math.min(...ys), bottom = Math.max(...ys) + 1
  const n = Math.max(2, Math.round((bottom - top) / step) + 1)
  const out = []
  for (let k = 0; k < n; k++) {
    const y = bottom - (k * (bottom - top)) / (n - 1)
    let x0 = Infinity, x1 = -Infinity
    for (let row = Math.floor(y - step / 2); row < Math.ceil(y + step / 2); row++) {
      const r = at.get(row)
      if (r) { x0 = Math.min(x0, r[0]); x1 = Math.max(x1, r[1]) }
    }
    if (x0 === Infinity) continue
    if (clip) { x0 = Math.max(x0, cx - clip); x1 = Math.min(x1, cx + clip) }
    if (x1 - x0 < 1) continue
    if (sym) { const half = Math.max(cx - x0, x1 - cx); x0 = cx - half; x1 = cx + half }
    out.push({ x: (x0 + x1) / 2, y, rl: (x1 - x0) / 2, rr: (x1 - x0) / 2 })
  }
  return out
}

/* Along a limb drawn as a line: horns, tentacles, staffs, tails */
function along(spine, step) {
  const lens = [0]
  for (let i = 1; i < spine.length; i++) lens.push(lens[i - 1] + Math.hypot(spine[i][0] - spine[i - 1][0], spine[i][1] - spine[i - 1][1]))
  const total = lens[lens.length - 1], n = Math.max(2, Math.round(total / step) + 1)
  return Array.from({ length: n }, (_, k) => {
    const at = (k * total) / (n - 1)
    let i = 1
    while (i < spine.length - 1 && lens[i] < at) i++
    const t = (at - lens[i - 1]) / (lens[i] - lens[i - 1] || 1), [a, b] = [spine[i - 1], spine[i]]
    const r = Math.max(1, lerp(a[2], b[2], t))
    return { x: lerp(a[0], b[0], t), y: lerp(a[1], b[1], t), rl: r, rr: r }
  })
}

/* Along what a thing is longest in (a sword held askew): rings across that axis */
function axis(pix, W, step) {
  let mx = 0, my = 0
  for (const i of pix) { mx += (i % W) + 0.5; my += ((i / W) | 0) + 0.5 }
  mx /= pix.length
  my /= pix.length
  let xx = 0, yy = 0, xy = 0
  for (const i of pix) {
    const a = (i % W) + 0.5 - mx, b = ((i / W) | 0) + 0.5 - my
    xx += a * a; yy += b * b; xy += a * b
  }
  const angle = 0.5 * Math.atan2(2 * xy, xx - yy)
  let ux = Math.cos(angle), uy = Math.sin(angle)
  if (uy > 0 || (uy === 0 && ux < 0)) { ux = -ux; uy = -uy } // it goes up
  const nx = -uy, ny = ux
  const points = pix.map(i => {
    const a = (i % W) + 0.5 - mx, b = ((i / W) | 0) + 0.5 - my
    return [a * ux + b * uy, a * nx + b * ny]
  })
  const lo = Math.min(...points.map(p => p[0])), hi = Math.max(...points.map(p => p[0]))
  const n = Math.max(2, Math.round((hi - lo) / step) + 1)
  const out = []
  for (let k = 0; k < n; k++) {
    const at = lo + (k * (hi - lo)) / (n - 1)
    let a = Infinity, b = -Infinity
    for (const [u, v] of points) if (Math.abs(u - at) <= step / 2 + 0.5) { a = Math.min(a, v); b = Math.max(b, v) }
    if (a === Infinity) continue
    out.push({ x: mx + ux * at, y: my + uy * at, rl: Math.max(0.8, -a + 0.5), rr: Math.max(0.8, b + 0.5) })
  }
  return out
}

/* The direction across the line at a station, in the picture's own axes */
function across(st, i) {
  const a = st[Math.max(0, i - 1)], b = st[Math.min(st.length - 1, i + 1)]
  const u = b.x - a.x, v = b.y - a.y, l = Math.hypot(u, v) || 1
  return [-v / l, u / l]
}

/* How far to the front each pixel is, once a solid stands there */
function raster(zbuf, W, H, v) {
  const st = v.stations
  for (let i = 0; i + 1 < st.length; i++) {
    const a = st[i], b = st[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y)))
    for (let k = 0; k <= n; k++) {
      const t = k / n
      const x = lerp(a.x, b.x, t), y = lerp(a.y, b.y, t), rl = lerp(a.rl, b.rl, t), rr = lerp(a.rr, b.rr, t), d = lerp(a.d, b.d, t)
      const [nx, ny] = v.spined ? across(st, i) : [1, 0]
      for (let off = -rl; off <= rr; off += 0.8) {
        const px = Math.floor(x + nx * off), py = Math.floor(y + ny * off - (k === n ? 0.01 : 0))
        if (px < 0 || py < 0 || px >= W || py >= H) continue
        const q = off / (off < 0 ? rl : rr || 1)
        const z = lerp(a.z, b.z, t) + d * Math.sqrt(Math.max(0, 1 - q * q))
        if (z > zbuf[py * W + px]) zbuf[py * W + px] = z
      }
    }
  }
}

/* A ring lying level, square in section: out and up, across the top, in and down. No caps (flag 32) */
function ring(v, W, s, U) {
  const b = box(v.pix, W), R = (b.x1 - b.x0) / 2
  if (b.x1 - b.x0 < (b.y1 - b.y0) * 2) return // it stands behind the head, as drawn
  const x = (b.x0 + b.x1) / 2, y = (b.y0 + b.y1) / 2, high = s, thick = Math.min(R * 0.3, 1.8 * s)
  const at = (r, yy) => ({ x, y: yy, rl: r, rr: r, d: r * U, z: 0 })
  v.stations = [at(R, y + high), at(R, y - high), at(R - thick, y - high), at(R - thick, y + high), at(R, y + high)]
  v.open = true
  const sum = [0, 0, 0]
  for (const c of v.tex.values()) for (let k = 0; k < 3; k++) sum[k] += c[k]
  const gold = sum.map(n => Math.min(255, Math.round((n / v.tex.size) * 1.1)))
  v.paint = (u, t) => gold.map(n => Math.round(n * (t > 0.2 && t < 0.8 ? 1 : 0.86))).concat(1)
}

/* ── The arms a card never drew ─────────────────────────────── */
/* The angles [forward, out, elbow] that take the fist to a point, found by trying (as pose.js does) */
function reach(d, side, grip, to, near) {
  const cost = (f, o, e) => {
    const h = rig.armPose(grip, side, true, d, [f, o, e])
    return (h[0] - to[0]) ** 2 + (h[1] - to[1]) ** 2 + (h[2] - to[2]) ** 2 + 0.0016 * ((o - near[1]) ** 2 + 0.3 * (f - near[0]) ** 2 + 0.3 * (e - near[2]) ** 2)
  }
  let best = near, low = Infinity, mid = [0.6, 0.2, 1.1], span = [1.6, 0.9, 1.2]
  for (let pass = 0; pass < 3; pass++) {
    for (let i = -6; i <= 6; i++) for (let j = -4; j <= 4; j++) for (let k = -5; k <= 5; k++) {
      const f = mid[0] + (span[0] * i) / 6, o = clamp(mid[1] + (span[1] * j) / 4, -0.5, 1.4), e = clamp(mid[2] + (span[2] * k) / 5, 0, 2.3)
      const c = cost(f, o, e)
      if (c < low) { low = c; best = [f, o, e] }
    }
    mid = best
    span = span.map(x => x / 5)
  }
  return best.map(x => Math.round(x * 1000) / 1000)
}

/* ── One figure ─────────────────────────────────────────────── */
/* Where each kind sits, front to back (model units), when it does not rest on something else */
const PLACED = { head: 0.012, ears: 0.006, neck: 0.002, torso: 0, mass: 0, hips: 0, skirt: 0, leg: 0, arm: 0, backhair: -0.05, hoodback: -0.045, cloak: -0.075, slab: -0.1, wing: -0.07, halo: 0.004, tail: 0 }
/* How much of what rests on something sticks out of it */
const PROUD = { nose: 0.65, stache: 0.6, beard: 0.55, plate: 0.42, object: 0.55, tube: 0.5, pauldron: 0.55 }

function build(key) {
  const { fig, spec, solids, owner, hipY, kneeY, chin, humanoid, holds, held, swapped } = sculpt(key)
  const { W, H, U, s, cx, hero } = fig
  const y = (units) => units * s
  const step = STEP[fig.kind]
  const broad = ['big', 'fat'].includes(spec.build)
  const clipHalf = hero ? y(29) : y(broad ? 22 : 19)
  const zbuf = new Float32Array(W * H).fill(-1e9)
  const surface = (pix, q) => {
    const list = pix.map(i => zbuf[i]).filter(z => z > -1e8)
    return list.length ? quantile(list, q) : null
  }
  const at = (l, i) => (l.at ||= new Map(l.pix.map((p, k) => [p, k]))).get(i)

  // Its pixels, with what was painted on it since, in the order they were laid
  for (const v of solids.values()) {
    const events = v.layers.flatMap(({ l, pix }) => pix.map(i => [l.i, i, l, true]))
    for (const [l, i, up] of v.marks || []) events.push([l.i, i, l, false, up])
    for (const [l, k] of v.extra || []) events.push([l.i, l.pix[k], l, true])
    events.sort((a, b) => a[0] - b[0])
    v.tex = new Map()
    v.raise = new Map()
    const pix = new Set()
    for (const [, i, l, own, up] of events) {
      const k = at(l, i)
      v.tex.set(i, l.col[k])
      if (own) pix.add(i)
      else if (up && l.lift[k] > 0) v.raise.set(i, Math.max(v.raise.get(i) || 0, l.lift[k]))
    }
    v.pix = [...pix]
  }
  // The body, the hips and the skirt overlap and cross: each shows what the drawing shows there
  const body = (v) => !!v && (v.kind === 'torso' || v.kind === 'hips' || v.kind === 'skirt')
  for (const v of solids.values()) if (body(v)) for (const i of v.tex.keys()) {
    const top = owner[i]
    if (top !== v && body(top) && top.tex.has(i)) v.tex.set(i, top.tex.get(i))
  }
  let list = [...solids.values()].filter(v => v.pix.length > 3).sort((a, b) => a.first - b.first)

  // A tail for each of its lines, painted with the pixels nearest it
  for (const v of list.filter(v => v.tail)) {
    list.splice(list.indexOf(v), 1)
    const near = fig.tails.map(() => [])
    const gap = (i, line) => {
      const x = i % W, yy = (i / W) | 0
      return Math.min(...line.map(([px, py, r]) => Math.hypot(x - px, yy - py) - r))
    }
    for (const i of v.pix) {
      let best = 0, low = Infinity
      fig.tails.forEach((line, k) => { const g = gap(i, line); if (g < low) { low = g; best = k } })
      near[best]?.push(i)
    }
    near.forEach((pix, k) => { if (pix.length > 3) list.push({ ...v, id: `tail${k}`, pix, line: fig.tails[k] }) })
  }

  // The legs bend at the knee and the hero's arms at the elbow: each is two solids over the same paint
  const elbowY = fig.y0 + y(25)
  for (const v of [...list]) {
    if (v.kind !== 'leg' && v.kind !== 'arm') continue
    const joint = v.kind === 'leg' ? kneeY : elbowY
    const upperPix = v.pix.filter(i => ((i / W) | 0) <= joint + y(1.5)), lowerPix = v.pix.filter(i => ((i / W) | 0) >= joint - y(1.5))
    const left = v.bone === rig.BONE.thighL || v.bone === rig.BONE.armL
    const lowBone = v.kind === 'leg' ? (left ? rig.BONE.shinL : rig.BONE.shinR) : (left ? rig.BONE.foreL : rig.BONE.foreR)
    list.splice(list.indexOf(v), 1)
    if (upperPix.length > 3) list.push({ ...v, id: `${v.id}+`, pix: upperPix })
    if (lowerPix.length > 3) list.push({ ...v, id: `${v.id}-`, pix: lowerPix, bone: lowBone, low: true })
  }

  /* Shapes first: the rings of each solid, then how far forward it sits */
  for (const v of list) {
    const cfg = SOLID[v.kind]
    if (v.kind === 'tube') { v.stations = along(v.spine, step); v.spined = true }
    else if (v.kind === 'tail') { v.stations = along(v.line, step); v.spined = true }
    else if (v.kind === 'sword' || v.kind === 'staff') {
      const line = v.kind === 'staff' && v.layers.find(x => x.l.spine && elongated(x.l))?.l.spine
      v.stations = line ? along(line, step) : axis(v.pix, W, step)
      v.spined = true
    } else {
      const own = box(v.pix, W), middle = (own.x0 + own.x1) / 2
      // A head or a body off the middle (twins, a beast seen aside) is mirrored about its own
      const aside = cfg.sym && Math.abs(middle - cx) > y(5)
      const clip = v.kind === 'torso' || v.kind === 'hips' ? clipHalf : v.kind === 'skirt' ? (hero ? y(38) : clipHalf + y(3)) : null
      v.stations = rows(v.pix, W, v.kind === 'nose' || v.kind === 'hand' || v.kind === 'ears' ? Math.min(step, 4) : step, { sym: cfg.sym, clip: aside ? null : clip, cx: aside ? middle : cx })
    }
    for (const st of v.stations) st.d = clamp(cfg.depth * Math.max(st.rl, st.rr) * U, 0.004, cfg.max)
  }
  list = list.filter(v => v.stations.length > 1)
  const order = [...list].sort((a, b) => (PLACED[b.kind] !== undefined) - (PLACED[a.kind] !== undefined) || a.first - b.first)
  const headSolid = list.find(v => v.id === 'head') || list.find(v => v.kind === 'head')
  // A halo seen as a flat ellipse is a ring that lies level over the head
  for (const v of list) if (v.kind === 'halo') ring(v, W, s, U)
  for (const v of order) {
    const cfg = SOLID[v.kind]
    let z
    if (v.kind === 'headgear') {
      z = headSolid?.z ?? PLACED.head
      // It goes round the head: never shallower than the head it covers. Beside the face it hugs
      // the head and sits back a little, so that the face still shows from a three-quarter view
      if (headSolid) for (const st of v.stations) {
        const under = headSolid.stations.filter(h => Math.abs(h.y - st.y) <= step)
        const deep = under.length ? Math.max(...under.map(h => h.d)) : null
        if (deep !== null) st.d = Math.min(cfg.max, Math.max(st.d, deep + 0.007))
        if (fig.face && st.y > (fig.face.top + fig.face.cy) / 2) {
          st.d = Math.min(st.d, (deep ?? Math.max(...headSolid.stations.map(h => h.d)) * 0.8) + 0.007)
          st.back = 0.022
        }
      }
    } else if (v.behind) z = -0.095
    else if (v.aside) z = -0.025
    else if (v.item || v.kind === 'hand') {
      const under = surface(v.pix, 0.8), deep = Math.max(...v.stations.map(st => st.d))
      z = Math.min(0.17, under === null ? 0.055 : under + deep * 0.9 + 0.003)
    } else if (v.kind === 'tube') z = v.root?.z ?? surface(v.pix, 0.5) ?? 0
    else if (v.high && v.kind === 'mass') z = 0.035
    else if (PLACED[v.kind] !== undefined && !v.surface) z = PLACED[v.kind]
    else {
      const under = surface(v.pix, 0.6), deep = quantile(v.stations.map(st => st.d), 0.6)
      z = under === null ? PLACED[v.kind] ?? 0 : under - deep * (1 - (PROUD[v.kind] ?? 0.5))
    }
    v.z = z
    const count = v.stations.length
    v.stations.forEach((st, i) => {
      st.z = z - (st.back || 0)
      // A tail starts behind the hips and curls round to the front towards its tip
      if (v.kind === 'tail') st.z = lerp(-0.05, 0.07, (i / Math.max(1, count - 1)) ** 2)
      // Feet reach forward
      if (v.kind === 'leg' && st.y > fig.floor - y(10)) {
        const t = clamp((st.y - (fig.floor - y(10))) / y(5), 0, 1)
        st.z += 0.016 * t
        st.d = Math.min(cfg.max * 1.4, st.d * (1 + 0.45 * t))
      }
    })
    // Wings sweep back from their roots; a cloak curls forward at its sides
    if (v.kind === 'wing') v.bend = [v.bone === rig.BONE.wingL ? Math.max(...v.stations.map(st => st.x + st.rr)) : Math.min(...v.stations.map(st => st.x - st.rl)), 0.75]
    if (v.kind === 'cloak') v.curl = [cx, Math.max(...v.stations.map(st => Math.max(st.rl, st.rr) + Math.abs(st.x - cx))), 0.055]
    raster(zbuf, W, H, v)
  }

  /* ── Joints, arms and what they hold ── */
  const toModel = (x, yy, z) => [(x - cx) * U, (fig.floor - yy) * U, z]
  const legs = list.filter(v => v.kind === 'leg')
  const lx = legs.length ? clamp(quantile(legs.map(v => Math.abs(box(v.pix, W).mx + 0.5 - cx)), 0.5) * U, 0.045, 0.14) : 0.072
  const torso = list.find(v => v.kind === 'torso')
  const headTop = headSolid ? box(headSolid.pix, W).y0 : fig.top
  let joints, rest = [...holdOf(swapped ? spec.right : spec.left), ...holdOf(swapped ? spec.left : spec.right)]
  const hands = [held[0] ? holds[0] : null, held[1] ? holds[1] : null]
  const overrides = [null, null]
  const heroArms = list.filter(v => v.kind === 'arm')
  const centreOf = (v) => { const b = box(v.pix, W); return [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, b] }
  const shoulderY = chin + y(9)

  /* Where a held thing is gripped, and where its far end is */
  const gripOf = (v) => {
    const [ix, iy, b] = centreOf(v)
    if (v.kind === 'shield' || v.kind === 'bow' || v.kind === 'book') return { at: [ix, iy] }
    if (v.kind === 'sword' || v.kind === 'staff') {
      const st = v.stations, third = Math.max(1, Math.round(st.length / 3))
      const wide = (part) => part.reduce((n, q) => n + q.rl + q.rr, 0) / part.length
      const planted = ['sword', 'greatsword', 'mace', 'axe'].includes(v.item)
      // The end a sword is held by has its guard; a mace or an axe is heavy at the other
      const hiltLast = ['sword', 'greatsword', 'dagger'].includes(v.item) && wide(st.slice(-third)) > wide(st.slice(0, third)) * 1.3
      const [hilt, tip] = hiltLast ? [st[st.length - 1], st[0]] : [st[0], st[st.length - 1]]
      const len = Math.hypot(tip.x - hilt.x, tip.y - hilt.y) || 1
      const gy = planted ? hilt.y + ((tip.y - hilt.y) / len) * y(4) : clamp(shoulderY + y(22), b.y0 + 1, b.y1 - 1)
      const gx = planted ? hilt.x + ((tip.x - hilt.x) / len) * y(4) : st.reduce((best, q) => (Math.abs(q.y - gy) < Math.abs(best.y - gy) ? q : best)).x
      return { at: [gx, gy], tip: [tip.x, tip.y] }
    }
    return { at: [ix, b.y1 - y(2)] }
  }
  /* For the poses that plant a weapon: where it points from the grip and how long it is */
  const plan = (side, v, grip) => {
    if (!grip.tip || !['sword', 'greatsword', 'mace', 'axe'].includes(v.item)) return
    const d = [(grip.tip[0] - grip.at[0]) * U * (side ? 1 : -1), (grip.at[1] - grip.tip[1]) * U, 0.12 * Math.abs(grip.at[1] - grip.tip[1]) * U]
    const len = Math.hypot(...d) || 1
    overrides[side] = [...d.map(x => Math.round((x / len) * 1000) / 1000), Math.round(Math.hypot(d[0], d[1]) * 1000) / 1000]
  }
  const main = (side) => list.filter(v => v.item && v.bone === (side ? rig.BONE.foreR : rig.BONE.foreL)).sort((a, b) => b.pix.length - a.pix.length)[0]
  let arms = []
  if (heroArms.length) {
    const tops = heroArms.filter(v => !v.low), lows = heroArms.filter(v => v.low)
    const sx = clamp(quantile(tops.map(v => Math.abs(centreOf(v)[0] - cx)), 0.5) * U, 0.14, 0.3)
    const sh = (fig.floor - Math.min(...tops.map(v => box(v.pix, W).y0)) - y(6)) * U
    const ex = lows.length ? clamp(quantile(lows.map(v => Math.abs(centreOf(v)[0] - cx)), 0.5) * U, 0.14, 0.32) : sx
    joints = { sx, shoulder: sh, ex, ey: (fig.floor - elbowY) * U }
    rest = [0, 0, 0, 0, 0, 0]
    for (const side of [0, 1]) { const v = main(side); if (v) plan(side, v, gripOf(v)) }
  } else if (humanoid && torso && !hero) {
    const near = torso.stations.filter(st => Math.abs(st.y - (shoulderY + y(6))) <= step * 1.5)
    const half = near.length ? Math.max(...near.map(st => st.rl)) : clipHalf
    const sxp = clamp(Math.min(half, clipHalf) - y(1.5), y(10), y(22))
    const d = { sx: sxp * U, shoulder: (fig.floor - shoulderY) * U, ex: (sxp + y(2.6)) * U, ey: (fig.floor - (shoulderY + y(17))) * U }
    joints = d
    const gx = d.ex + 0.013, gy = d.ey - (d.shoulder - d.ey) * 0.93 - 0.045
    const taken = new Set(list.filter(v => v.kind === 'hand').map(v => (v.bone === rig.BONE.foreL ? 0 : 1)))
    for (const side of [0, 1]) {
      const sign = side ? 1 : -1
      const hand = list.find(v => v.kind === 'hand' && v.bone === (side ? rig.BONE.foreR : rig.BONE.foreL))
      const v = main(side)
      let to = null
      if (v) {
        const grip = gripOf(v)
        plan(side, v, grip)
        to = toModel(grip.at[0], grip.at[1], v.z - 0.012)
      }
      if (hand) {
        const [hx, hy] = centreOf(hand)
        to = toModel(hx, hy, hand.z)
      }
      if (to) rest.splice(side * 3, 3, ...reach(d, sign, [sign * gx, gy, 0.004], to, rest.slice(side * 3, side * 3 + 3)))
    }
    arms = synthArms(fig, d, { gx, gy }, taken, list)
  } else {
    joints = { sx: 0.18, shoulder: (fig.floor - chin - y(9)) * U, ex: 0.2, ey: (fig.floor - chin - y(26)) * U }
    rest = [0, 0, 0, 0, 0, 0]
  }
  const hip = (fig.floor - hipY) * U, knee = (fig.floor - kneeY) * U
  // What the game keeps off the ground: ghosts and tentacles, and the creatures that fly or drift
  // (high enough for the settling at rest to be seen)
  const floats = fig.stance === 'ghost' || fig.stance === 'tentacles' ? 0.1 : ['phoenix', 'moth', 'watcher', 'twins'].includes(spec.beast) ? 0.13 : 0
  const figure = {
    U, cx, floor: fig.floor,
    j: [joints.sx, joints.shoulder, joints.ex, joints.ey, lx, clamp(knee, 0.12, 0.4), clamp(hip, 0.26, 0.6), 0.075, (fig.floor - chin) * U, (fig.floor - Math.min(fig.top, headTop)) * U, floats].map(n => Math.round(n * 1e4) / 1e4),
    r: rest, k: hands, g: fig.stance === 'spider' ? 'crawl' : GAIT[fig.stance] || 'whole',
  }
  if (swapped) figure.sw = 1
  if (overrides.some(Boolean)) figure.o = overrides

  /* ── The pictures ── */
  const parts = [...list, ...arms].map(v => ({ v, ...paintSolid(fig, spec, v, headSolid, list, owner) }))
  const atlas = pack(parts)
  figure.a = [atlas.w, atlas.height]
  figure.p = pack64(parts.map(({ v, rect, color, bare }) => encode(fig, v, rect, color, bare)))
  return { figure, atlas }
}

/* The arms of a card's figure, in the drawn cloth: straight down (the pose raises them), with fists */
function synthArms(fig, d, grip, taken, list) {
  const { U, s, cx, floor, face } = fig
  const y = (units) => units * s
  const px = (mx) => cx + mx / U, py = (my) => floor - my / U
  const torso = list.find(v => v.kind === 'torso')
  const cloth = dominant(torso.layers.flatMap(({ l }) => (l.tag === 'body' || l.tag === 'plate' || l.tag === 'chest' ? l.pix.map(() => l.ramp) : []))) || dominant(torso.layers.map(({ l }) => l.ramp)) || kit.C.leather
  const skin = face?.skin || kit.C.blush
  const cuff = cloth === kit.C.leather ? kit.C.brown : kit.C.leather
  const sleeve = swatch(y(16), y(19), cloth)
  const fore = swatch(y(14), y(18), cloth, undefined, { band: [y(13), y(18)], bandColors: cuff, seed: 9 })
  const flesh = swatch(y(14), y(10), skin, (x, yy) => (yy > 3 && yy < 8 && Math.floor(x / 2.6) % 2 ? 1.2 : 0), { seed: 2 })
  const out = []
  for (const side of [0, 1]) {
    const sign = side ? 1 : -1
    const limb = (bone, from, to, r0, r1, paint, id) => {
      const n = 4
      const fist = id.startsWith('hand')
      const stations = Array.from({ length: n }, (_, i) => {
        const t = i / (n - 1) // bottom (the far end) to top
        const x = lerp(to[0], from[0], t), yy = lerp(to[1], from[1], t)
        const r = lerp(r1, r0, t) * (fist ? [0.62, 1, 1, 0.8][i] : i === n - 1 ? 0.85 : 1)
        return { x, y: yy, rl: r, rr: r, d: r * U, z: 0 }
      })
      out.push({ id, kind: id.startsWith('hand') ? 'hand' : 'arm', bone, stations, paint, z: 0, pix: [] })
    }
    const shoulder = [px(sign * d.sx), py(d.shoulder) - y(2)], elbow = [px(sign * d.ex), py(d.ey)], fist = [px(sign * grip.gx), py(grip.gy)]
    limb(side ? rig.BONE.armR : rig.BONE.armL, shoulder, [elbow[0], elbow[1] + y(1.5)], y(6), y(5), sleeve, `arm${side}`)
    limb(side ? rig.BONE.foreR : rig.BONE.foreL, [elbow[0], elbow[1] - y(1)], [fist[0], fist[1] - y(2.4)], y(5.2), y(3.8), fore, `fore${side}`)
    if (!taken.has(side)) limb(side ? rig.BONE.foreR : rig.BONE.foreL, [fist[0], fist[1] - y(3.8)], [fist[0], fist[1] + y(3.8)], y(3.9), y(4.1), flesh, `hand${side}`)
  }
  return out
}

/* ── Painting ───────────────────────────────────────────────── */
const FRONT = 75 * DEG, SIDE = 122 * DEG
/* The colours of a ramp of the figures, to paint the far side of a head with its hair */
const rampTones = (name) => Array.from({ length: 7 }, (_, t) => rig.rampColor(name, t))

function paintSolid(fig, spec, v, headSolid, list, owner) {
  const { W, U } = fig
  const cfg = SOLID[v.kind]
  // The front is left open where the drawing has a face over it (a hood's also over the chest)
  const hollow = HOLLOW.has(v.kind) && !v.item
  const veiled = (x, yy) => {
    const u = hollow && x >= 0 && x < W ? owner[yy * W + x] : null
    return !!u && (FACEY.has(u.kind) || (v.kind === 'headgear' && u.kind === 'torso'))
  }
  const st = v.stations, n = cfg.n
  let long = 0
  for (let i = 1; i < st.length; i++) long += Math.hypot(st[i].x - st[i - 1].x, st[i].y - st[i - 1].y)
  const round = Math.max(...st.map(p => Math.max(p.rl, p.rr, p.d / U)))
  const w = clamp(Math.round(2 * Math.PI * round * 0.8), 8, 140), h = clamp(Math.round(long) + 1, 2, 200)
  const out = new Array(w * h).fill(null)

  const colors = new Map()
  const tally = (c) => { const k = c[0] * 65536 + c[1] * 256 + c[2]; colors.set(k, (colors.get(k) || 0) + 1) }
  if (v.paint) {
    for (let row = 0; row < h; row++) for (let col = 0; col < w; col++) {
      const c = v.paint(col / Math.max(1, w - 1), 1 - row / Math.max(1, h - 1))
      out[row * w + col] = c
      tally(c)
    }
    return { w, h, tex: out, color: average(colors) }
  }

  const rows_ = new Map() // the columns drawn in each row: where paint can be borrowed from
  for (const i of v.tex.keys()) {
    const x = i % W, yy = (i / W) | 0
    if (!rows_.has(yy)) rows_.set(yy, [])
    rows_.get(yy).push(x)
  }
  const top = Math.min(...rows_.keys()), bottom = Math.max(...rows_.keys())
  const get = (x, yy) => (x >= 0 && x < W ? v.tex.get(yy * W + x) : undefined)
  // The drawn pixel nearest along the row (and a row or two away)
  const near = (x, yy, far) => {
    for (const dy of [0, -1, 1, -2, 2]) {
      const list_ = rows_.get(yy + dy)
      if (!list_) continue
      let best = null, gap = far + 1
      for (const q of list_) { const g = Math.abs(q - x); if (g < gap) { gap = g; best = q } }
      if (best !== null) return get(best, yy + dy)
    }
    return undefined
  }
  // The colours of the far side: a head and its hat show the hair; the rest its own cloth
  const own = dominant(v.layers.flatMap(({ l, pix }) => (l.ramp ? pix.map(() => l.ramp) : [])))
  const hair = spec.hair?.ramp && rig.RAMP_NAMES.includes(spec.hair.ramp) ? rampTones(spec.hair.ramp) : null
  const hairLayer = list.filter(x => x.kind === 'headgear' || x.kind === 'backhair').flatMap(x => x.layers).find(({ l }) => l.tag === 'hair' || l.tag === 'longHair')
  const rampOf = (v.kind === 'head' ? hairLayer?.l.ramp || hair || own : own) || kit.C.leather
  // Strands on a head, seams on a body: enough grain to read as such, regular enough to stay small on disk
  const grain = v.kind === 'mass' ? (col, row) => (row % 9 === 0 ? -0.07 : 0) + ((col + (Math.floor(row / 9) % 2) * 4) % 9 === 0 ? -0.06 : 0)
    : (col, row) => ((col * 3 + Math.floor(row / 6)) % 7 === 0 ? -0.08 : 0)
  const shaded = (col, row, level) => toned(col, row, rampOf, level + grain(col, row)).map(q => clamp(Math.round(q), 0, 255)).concat(0)
  const headWidth = (yy) => Math.max(0, ...(headSolid?.stations || []).filter(s2 => Math.abs(s2.y - yy) <= 6).map(s2 => s2.rl))
  // The middle of a hood's row (or of long hair's) is open for the face in front of it: from behind it is closed,
  // as long as it is drawn on both sides of the face and there is a top over it (horns and earrings have none)
  const lid = Math.min(...[...rows_].filter(([yy]) => { const q = st.reduce((m, o) => (Math.abs(o.y - yy) < Math.abs(m.y - yy) ? o : m)); return near(Math.round(q.x), yy, 1) !== undefined }).map(([yy]) => yy), Infinity)
  const framed = (x, yy) => {
    const mid = Math.round(x), row = Math.round(yy), list_ = rows_.get(row)
    return v.kind === 'headgear' && !!list_ && row > lid && veiled(mid, row) && list_.some(q => q < mid) && list_.some(q => q > mid)
  }
  // Whether a hat's row goes round: drawn in the middle, or wide and mostly drawn
  const around = (x, yy, rl, rr) => near(Math.round(x), Math.round(yy), 2) !== undefined
    || (rl + rr > headWidth(yy) * 1.5 && (rows_.get(Math.floor(yy))?.length || 0) > (rl + rr) * 0.45)
    || framed(x, yy)
  // A hat's ragged edge (a bent tip) is mended from the pixels right next to it; a crown's gaps stay
  const whole = v.kind === 'headgear' && !v.layers.some(x => x.l.tag === 'crown')
  const mend = (x, yy) => (whole ? near(x, yy, 3) : undefined)
  // Above the head (the points of a crown, the top of a hat) the far side is the near one seen through
  const headTop = v.layers.some(x => x.l.tag === 'crown') ? Infinity : headSolid ? Math.min(...headSolid.stations.map(s2 => s2.y)) : -Infinity

  for (let row = 0; row < h; row++) {
    const pos = (row / Math.max(1, h - 1)) * (st.length - 1)
    const i = Math.min(st.length - 2, Math.floor(pos)), t = pos - i
    const a = st[i], b = st[i + 1]
    const x = lerp(a.x, b.x, t), yy = lerp(a.y, b.y, t), rl = lerp(a.rl, b.rl, t), rr = lerp(a.rr, b.rr, t)
    const [nx, ny] = v.spined ? across(st, t < 0.5 ? i : i + 1) : [1, 0]
    // A row or two in from the ends, and a pixel or two in from the sides: the edge of a drawn shape
    // is its contour, which would streak the sides and the crown of the solid
    const py = v.spined ? yy : clamp(yy, top + Math.min(1.6, (bottom - top) / 4) + 0.5, bottom - Math.min(1.2, (bottom - top) / 4) + 0.5)
    for (let col = 0; col < w; col++) {
      const angle = (col / (w - 1)) * 2 * Math.PI - Math.PI
      // The sine as the mesh has it, straight between its corners: the front comes out as drawn
      const k = Math.min(n - 1, Math.floor(((angle + Math.PI) / (2 * Math.PI)) * n)), g = ((angle + Math.PI) / (2 * Math.PI)) * n - k
      const sine = lerp(Math.sin((k / n) * 2 * Math.PI - Math.PI), Math.sin(((k + 1) / n) * 2 * Math.PI - Math.PI), g)
      const sign = sine < 0 ? -1 : 1, away = Math.abs(angle)
      const pick = (q) => {
        const r = sine < 0 ? rl : rr
        const inset = 1 - Math.min(0.16, 1.7 / (r || 1))
        const at = clamp(q, -inset, inset)
        return [Math.floor(x + nx * at * r - (sign * at > 0 ? 0.01 : -0.01)), Math.floor(py + ny * at * r)]
      }
      let c
      if (away <= FRONT) {
        const [qx, qy] = pick(sine)
        c = veiled(qx, qy) ? undefined : get(qx, qy) ?? get(qx - sign, qy) ?? (v.kind === 'headgear' ? mend(qx, qy) : v.kind === 'halo' ? undefined : get(qx, qy + 1) ?? get(qx, qy - 1))
      } else if (cfg.back === 'crown') {
        const [qx, qy] = pick(sine)
        c = veiled(qx, qy) ? undefined : get(qx, qy) ?? get(qx - sign, qy)
      } else if (away <= SIDE) {
        // The side takes the paint folded back from near the edge, a shade darker
        const turn = (away - FRONT) / (SIDE - FRONT)
        const [qx, qy] = pick(sign * (Math.sin(FRONT) - turn * 0.5))
        c = get(qx, qy) ?? (cfg.back === 'ring' ? undefined : near(qx, qy, 6))
        if (cfg.back === 'ring') c = get(...pick(sine)) ?? c ?? mend(...pick(sine)) ?? (py >= headTop && around(x, py, rl, rr) ? shaded(col, row, 0.42) : undefined)
        if (cfg.back === 'paint') c = turn > 0.45 || !c ? shaded(col, row, v.kind === 'mass' ? 0.55 : 0.44) : c
        if (c) c = dim(c, 1 - 0.14 * turn)
      } else if (cfg.back === 'ring') {
        if (py >= headTop) c = around(x, py, rl, rr) ? shaded(col, row, 0.36) : undefined
        else { c = get(...pick(sine)) ?? mend(...pick(sine)); if (c) c = dim(c, 0.8) }
      }
      else if (cfg.back === 'paint') c = rows_.has(Math.round(py - 0.5)) || near(Math.round(x), Math.round(py), 3) ? shaded(col, row, v.kind === 'mass' ? 0.5 : 0.36) : undefined
      else {
        const [qx, qy] = pick(sign * (0.12 + 0.62 * Math.sin(Math.PI - away)))
        c = get(qx, qy) ?? (qy >= bottom - 7 ? undefined : near(qx, qy, 12))
        if (c) c = dim(c, 0.74)
      }
      if (c) {
        out[row * w + col] = c
        tally(c)
      }
    }
  }
  // Points and locks sticking up are no lid: the top of such a ring stays open
  const frontal = out.slice((h - 1) * w).filter((_, col) => Math.abs((col / (w - 1)) * 2 * Math.PI - Math.PI) <= FRONT)
  const bare = v.kind === 'headgear' && frontal.filter(Boolean).length < frontal.length * 0.65
  // The first and last rows also colour the caps: a pinhole there would show the inside. Filled from
  // just beyond, unless the gap is deep
  for (const [edge, inward] of bare ? [[0, 1]] : [[0, 1], [h - 1, -1]]) for (let col = 0; col < w; col++) {
    for (let k = 1; !out[edge * w + col] && k <= Math.min(5, h - 1); k++) out[edge * w + col] = out[(edge + k * inward) * w + col]
  }
  return { w, h, tex: out, color: average(colors), bare }
}
const dim = (c, k) => [Math.round(c[0] * k), Math.round(c[1] * k), Math.round(c[2] * k), c[3]]
function average(colors) {
  let r = 0, g = 0, b = 0, n = 0
  for (const [k, c] of colors) { r += (k >> 16) * c; g += ((k >> 8) & 255) * c; b += (k & 255) * c; n += c }
  return n ? [r / n, g / n, b / n] : [60, 50, 40]
}

/* The pictures of one figure side by side, in rows, each with its border repeated around it */
function pack(parts) {
  const PAD = 1
  let width = 256
  for (;;) {
    let x = 0, y = 0, tall = 0
    for (const part of [...parts].sort((a, b) => b.h - a.h || b.w - a.w)) {
      const bw = part.w + PAD * 2, bh = part.h + PAD * 2
      if (x + bw > width) { x = 0; y += tall; tall = 0 }
      part.rect = [x + PAD, y + PAD, part.w, part.h]
      x += bw
      tall = Math.max(tall, bh)
    }
    const height = (y + tall + 3) & ~3
    if (height <= width * 2 || width >= 1024) {
      const px = Buffer.alloc(width * height * 4)
      for (const { rect: [rx, ry, w, h], tex } of parts) {
        for (let j = -PAD; j < h + PAD; j++) for (let i = -PAD; i < w + PAD; i++) {
          const c = tex[clamp(j, 0, h - 1) * w + clamp(i, 0, w - 1)]
          if (!c) continue
          const o = ((ry + j) * width + rx + i) * 4
          px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]
          px[o + 3] = c[3] === 1 ? 204 : 255 // 204: it gives light of its own
        }
      }
      return { px, w: width, height }
    }
    width *= 2
  }
}

/* Which ramp of the figures is nearest a colour: how it looks before its picture arrives, and breaking */
function nearestRamp([r, g, b]) {
  let best = 0, low = Infinity
  rig.RAMP_NAMES.forEach((name, i) => {
    const [x, y, z] = rig.rampColor(name, 3)
    const d = (x - r) ** 2 * 0.3 + (y - g) ** 2 * 0.59 + (z - b) ** 2 * 0.11
    if (d < low) { low = d; best = i }
  })
  return best
}

/*
 * One solid as plain numbers: bone, flags, ramp, its picture and its rings (in quarter pixels).
 * Flags: 1 rings across a line, 2 held, 4 raised, 8 swept back (wings), 16 curled (cloaks),
 * 32 a level ring (no caps), 64 open on top.
 */
function encode(fig, v, rect, color, bare) {
  const { U } = fig
  const cfg = SOLID[v.kind]
  const raised = !v.paint && ['torso', 'mass', 'skirt', 'hips', 'head', 'leg'].includes(v.kind) && v.raise.size > 8
  const flags = (v.spined ? 1 : 0) | (v.item || v.prop ? 2 : 0) | (raised ? 4 : 0) | (v.bend ? 8 : 0) | (v.curl ? 16 : 0) | (v.open ? 32 : 0) | (bare ? 64 : 0)
  const out = [v.bone, flags, nearestRamp(color), ...rect, cfg.n, v.stations.length]
  const q = (n) => Math.round(n * 4)
  v.stations.forEach((st, i) => {
    out.push(q(st.x), q(st.y), q(st.rl), q(st.rr), q(st.d / U), q(st.z / U))
    if (raised) {
      const [nx, ny] = v.spined ? across(v.stations, i) : [1, 0]
      // How far the drawing raises it at nine places across its front, in quarter pixels
      for (let k = -4; k <= 4; k++) {
        const sine = Math.sin(k * 20 * DEG), off = sine * (sine < 0 ? st.rl : st.rr)
        let high = 0
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
          const px = Math.floor(st.x + nx * off) + dx, py = Math.floor(st.y + ny * off) + dy
          if (px >= 0 && px < fig.W) high = Math.max(high, v.raise.get(py * fig.W + px) || 0)
        }
        out.push(q(high * 0.9))
      }
    }
  })
  if (v.bend) out.push(q(v.bend[0]), Math.round(v.bend[1] * 100))
  if (v.curl) out.push(q(v.curl[0]), q(v.curl[1]), Math.round(v.curl[2] * 1000))
  return out
}

/* The parts as one string: each ring as its difference from the one below, in base 64 digits of five
   bits (the sixth says another follows), the sign in the lowest bit. model/sculpt.js reads it back. */
const DIGITS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
function pack64(parts) {
  let out = ''
  const put = (n) => {
    let v = n < 0 ? -n * 2 + 1 : n * 2
    do { out += DIGITS[(v % 32) + (v >= 32 ? 32 : 0)]; v = Math.floor(v / 32) } while (v)
  }
  put(parts.length)
  for (const list of parts) {
    list.slice(0, 9).forEach(put)
    const count = list[8], stride = list[1] & 4 ? 15 : 6
    for (let i = 0; i < count; i++) {
      for (let k = 0; k < stride; k++) put(list[9 + i * stride + k] - (i ? list[9 + (i - 1) * stride + k] : 0))
    }
    list.slice(9 + count * stride).forEach(put)
  }
  return out
}

/* A surface painted the way the engine paints: a flat piece of cloth or skin with its relief */
function swatch(w, h, colors, relief, { band = null, bandColors = null, seed = 4 } = {}) {
  const p = new Picture(Math.ceil(w / 2), Math.ceil(h / 2))
  p.add({ shape: () => true, colors, round: 1, light: -0.02, relief: relief || ((x, y) => noise(x / 1.6 + seed, y / 5, seed) * 1.8), shadow: 0 })
  if (band) p.add({ shape: (x, y) => y > band[0] / 2 && y < band[1] / 2, colors: bandColors, round: 1.5, light: 0.06, shadow: 0.6 })
  const data = p.render({ dither: 0.45, outline: false })
  return (u, v) => {
    const x = clamp(Math.round(u * (p.pw - 1)), 0, p.pw - 1), y = clamp(Math.round(v * (p.ph - 1)), 0, p.ph - 1)
    const i = (y * p.pw + x) * 4
    return [data[i], data[i + 1], data[i + 2], 0]
  }
}

export { sculpt } // to look at how a figure's shapes were sorted

/* ── All of them ────────────────────────────────────────────── */
export async function sculptAll(asked = []) {
  mkdirSync(OUT, { recursive: true })
  const keys = asked.length ? rig.ORDER.filter(k => asked.includes(k)) : rig.ORDER
  const figures = asked.length && existsSync(DATA) ? { ...(await load(`export * from './holograms/model/sculpted.js'`)).SCULPT } : {}
  const failed = []
  for (const key of keys) {
    try {
      const { figure, atlas } = build(key)
      figures[key] = figure
      later(`${OUT}${key}.webp`, atlas.px, atlas.w, atlas.height)
    } catch (error) {
      failed.push(`${key}: ${error.stack?.split('\n').slice(0, 3).join(' | ')}`)
    }
  }
  await writeAll()
  const lines = rig.ORDER.filter(k => figures[k]).map(k => `  '${k}': ${JSON.stringify(figures[k])},`)
  writeFileSync(DATA, [
    '// Made by "npm run holo-art" (scripts/pixel-art/sculpt.mjs): the shapes of the figures sculpted from',
    '// their pixel art; their pictures are public/holo/sculpt/<figure>.webp. model/sculpt.js reads both.',
    'export const SCULPT = {', ...lines, '}', '',
  ].join('\n'))
  console.log(`sculpted ${keys.length - failed.length} figures`)
  for (const f of failed) console.log(f)
  return failed.length
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = (await sculptAll(process.argv.slice(2))) ? 1 : 0
