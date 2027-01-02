/*
 * From the waist down. The cards and the portraits show whoever they show cut at the waist (or at the
 * chest); on the field their holograms stand on the board, so here each one gets the rest of the body,
 * from the pieces of limbs.mjs, in the light and in the colours the figure already has. holo.mjs writes
 * the result; the cards and the portraits themselves do not change.
 */
import { Picture } from './engine.mjs'
import { C, noise, strands, stroke } from './card-kit.mjs'
import { FLOOR, KIND, pen, scales, tagged } from './limbs.mjs'

const ROOM = 58 // how much is added under a card
const SIDE = 14 // and to each side, for the tails and the feet

/* ── Who stands on what ─────────────────────────────────────── */
/* [kind, the colours that are not what the figure already wears, the rest]. 'whole': nothing is missing. */
const CARDS = {
  p1: {
    1: ['leather', { leg: C.brown }],
    2: ['leather', { leg: C.brown }],
    3: ['leather', { leg: C.soot }],
    4: ['plate', { leg: C.steel, trim: C.blue, cloth: C.blue }],
    5: ['leather', { leg: C.black }],
    6: ['leather', { leg: C.soot, boot: C.iron }, { long: 26 }],
    7: ['robe', { cloth: C.night, trim: C.iron, sash: C.white }],
    8: ['leather', { leg: C.brown }],
    9: ['robe', { cloth: C.violet }],
    10: ['plate', { leg: C.ice, cloth: C.white }],
    11: ['leather', { cloth: C.white, leg: C.soot, boot: C.black }, { long: 30 }],
    12: ['robe', { cloth: C.moss, trim: C.leather }],
    13: ['plate', { leg: C.steel, cloth: C.blood }],
    14: ['leather', { cloth: C.plum, leg: C.soot }],
    15: ['robe', { cloth: C.crimson, sash: C.gold }, { barricade: true }],
    16: ['horse', { hide: C.soot, leg: C.steel }],
    17: ['robe', { cloth: C.blue }],
    18: ['robe', { cloth: C.moss, trim: C.leather }, { stack: true }],
    19: ['plate', { leg: C.steel, trim: C.brass, cloth: C.iron }, { chest: true }],
    20: ['robe', { cloth: C.blue, trim: C.ice, skin: C.pale }, { bare: true }],
    21: ['robe', { cloth: C.ice, sash: C.white }],
    22: ['plate', { leg: C.iron, cloth: C.crimson }],
    23: ['dragon', { hide: C.scale, belly: C.gold, trim: C.gold }],
    24: ['engine', { hide: C.brass }, { glow: '#ffb03a' }],
    25: ['bird', { hide: C.crimson, plume: C.scale }],
    26: ['plate', { leg: C.gold, trim: C.white, cloth: C.white }],
    27: ['robe', { cloth: C.crimson, trim: C.white, sash: C.gold, boot: C.steel }],
    28: ['plate', { leg: C.gold, trim: C.moss, cloth: C.moss }],
    29: ['robe', { cloth: C.teal, trim: C.ice }, { bare: true }],
    30: ['robe', { cloth: C.white, sash: C.gold }],
    31: ['leather', { cloth: C.moss, leg: C.black }],
    32: ['plate', { leg: C.iron, trim: C.leather, cloth: C.leather }],
    33: ['robe', { cloth: C.white, trim: C.crimson }],
    34: ['leather', { cloth: C.moss, leg: C.leather, boot: C.brown }],
    35: ['plate', { leg: C.steel, trim: C.blue, cloth: C.blue }],
    36: ['plate', { leg: C.steel, cloth: C.night }],
    37: ['plate', { leg: C.gold, trim: C.white, cloth: C.white }],
    38: ['leather', { cloth: C.crimson, leg: C.black }],
    39: ['robe', { cloth: C.crimson }],
    40: ['plate', { leg: C.steel, cloth: C.white }],
    49: ['robe', { cloth: C.leather, trim: C.brown }, { bare: true, stole: false }],
    50: ['leather', { cloth: C.moss, leg: C.brown }],
    51: ['plate', { leg: C.steel, trim: C.leather, cloth: C.leather }],
    52: ['plate', { leg: C.steel, trim: C.leather, cloth: C.crimson }],
    53: ['robe', { cloth: C.white, sash: C.gold }, { bare: true }],
    54: ['leather', { cloth: C.leather, leg: C.soot, boot: C.brown }],
    55: ['plate', { leg: C.steel, cloth: C.white }],
    68: ['robe', { cloth: C.crimson, sash: C.white }],
    69: ['leather', { cloth: C.moss, leg: C.crimson }],
    70: ['plate', { leg: C.steel, trim: C.moss, cloth: C.leather }],
    71: ['plate', { leg: C.iron, trim: C.leather, cloth: C.blood }],
    74: ['plate', { leg: C.soot, trim: C.steel, cloth: C.night }],
    75: ['robe', { cloth: C.crimson, sash: C.gold }],
    76: ['leather', { cloth: C.leather, leg: C.brown }, { long: 30 }],
    77: ['robe', { cloth: C.blue, trim: C.brass }],
    78: ['leather', { cloth: C.blue, leg: C.brown }],
    79: ['plate', { leg: C.gold, trim: C.white, cloth: C.crimson }],
    81: ['leather', { cloth: C.night, leg: C.black, boot: C.soot }, { coat: true }],
    t01: ['leather', { cloth: C.leather, leg: C.brown }],
  },
  p2: {
    1: ['bone', {}],
    2: ['wraps', { cloth: C.leather, skin: C.goblin }],
    3: ['robe', { cloth: C.white, trim: C.crimson, skin: C.goblin }, { bare: true }],
    4: ['ghost', { cloth: C.corpse }],
    5: ['whole'],
    6: ['wraps', { cloth: C.leather, skin: C.goblin, rag: C.fur }],
    7: ['bird', { hide: C.night, plume: C.black, shank: C.soot, cloth: C.night }, { skirt: true }],
    8: ['leather', { cloth: C.night, cape: C.crimson, leg: C.black, boot: C.soot }, { coat: true }],
    9: ['robe', { cloth: C.night, trim: C.violet, skin: C.goblin }, { bare: true }],
    10: ['plate', { leg: C.soot, trim: C.crimson, cloth: C.night }],
    11: ['robe', { cloth: C.plum, trim: C.leather, boot: C.black }],
    12: ['leather', { cloth: C.soot, leg: C.black }, { coat: true, long: 30 }],
    13: ['wraps', { cloth: C.leather, skin: C.tan, rag: C.fur }],
    14: ['beast', { hide: C.blood }, { wide: true, fur: false, tail: true, spikes: true }],
    15: ['roots', { cloth: C.moss }],
    16: ['leather', { cloth: C.leather, leg: C.soot, boot: C.iron }],
    17: ['beast', { hide: C.crimson, cloth: C.night, trim: C.crimson }, { hoof: true, fur: false, tail: true, barb: true }],
    18: ['plate', { leg: C.soot, trim: C.steel, cloth: C.night }],
    19: ['plate', { leg: C.iron, trim: C.brass, cloth: C.soot }, { slab: [28, C.stone] }],
    20: ['tentacles', { hide: C.plum }],
    21: ['beast', { hide: C.stone, trim: C.stone }, { fur: false, tail: true, barb: true, skirt: false }],
    22: ['leather', { cloth: C.soot, cape: C.crimson, leg: C.black, boot: C.soot }, { coat: true }],
    23: ['dragon', { hide: C.soot, belly: C.goblin, trim: C.plum }],
    24: ['stone', { hide: C.stone }, { glow: '#4aff8a' }],
    25: ['serpent', { hide: C.teal, belly: C.goblin, trim: C.teal }],
    26: ['plate', { leg: C.soot, trim: C.iron, cloth: C.night }],
    27: ['plate', { leg: C.soot, trim: C.ice, cloth: C.night }, { slab: [26, C.iron] }],
    28: ['ghost', { cloth: C.night }, { glow: '#ff6a3a' }],
    29: ['robe', { cloth: C.plum, sash: C.crimson, skin: C.tan }, { bare: true }],
    30: ['robe', { cloth: C.night, trim: C.crimson, boot: C.iron }],
    31: ['wraps', { cloth: C.leather, skin: C.goblin }],
    32: ['leather', { cloth: C.fur, leg: C.soot }, { long: 30 }],
    33: ['whole'],
    34: ['beast', { hide: C.fur, cloth: C.blood }, { tail: true }],
    35: ['robe', { cloth: C.violet }],
    36: ['wraps', { cloth: C.fur, skin: C.orc }, { drum: true }],
    37: ['plate', { leg: C.iron, trim: C.rot, cloth: C.rot }],
    38: ['robe', { cloth: C.blood, sash: C.night }],
    39: ['dragon', { hide: C.scale, belly: C.leather, trim: C.soot }],
    40: ['ghost', { cloth: C.black }, { glow: '#a05aff' }],
    48: ['ghost', { cloth: C.black }, { glow: '#4affc0' }],
    49: ['wraps', { cloth: C.violet, skin: C.corpse, rag: C.white }],
    50: ['whole'],
    51: ['bone', {}],
    52: ['beast', { hide: C.night }, { tail: true, skirt: false }],
    53: ['ghost', { cloth: C.soot }, { glow: '#8ad8ff' }],
    54: ['ghost', { cloth: C.ice }, { glow: '#8ae8ff' }],
    55: ['plate', { leg: C.soot, trim: C.crimson, cloth: C.black }],
    68: ['robe', { cloth: C.blood, trim: C.bone }, { bare: true }],
    69: ['leather', { cloth: C.leather, leg: C.moss }],
    71: ['leather', { cloth: C.white, leg: C.brown }, { long: 30 }],
    72: ['plate', { leg: C.iron, trim: C.crimson, cloth: C.soot }],
    74: ['leather', { cloth: C.plum, leg: C.brass, boot: C.black }],
    75: ['wraps', { cloth: C.leather, skin: C.goblin }],
    76: ['robe', { cloth: C.night, sash: C.plum }],
    78: ['beast', { hide: C.rot }, { wide: true, fur: false, skirt: false }],
    79: ['serpent', { hide: C.teal, belly: C.teal, trim: C.teal }],
    80: ['robe', { cloth: C.violet, sash: C.gold }],
    81: ['plate', { leg: C.soot, trim: C.crimson, cloth: C.night }],
    t01: ['wraps', { cloth: C.rot, skin: C.rot, rag: C.white }],
  },
}
/** The stance of a card ('p1', '1' or 't01'), or undefined for a spell. */
export const stanceOf = (side, n) => CARDS[side][n]

/*
 * The heroes, the characters of the Story and the rivals: their portraits end at the chest, so they get
 * the trunk and the arms too. arms: see ARM; staff: what the staff they hold is made of. The skins of
 * the shop take the colours of their own kit (KITS in heroes.mjs).
 */
export const HERO_STANCE = {
  guerreiro: ['plate', { leg: C.steel, cloth: C.blood }, { arms: 'plate' }],
  'guerreiro-solar': ['plate', (k) => ({ leg: k.plate, cloth: C.white, trim: k.trim }), { arms: 'plate' }],
  mago: ['robe', { cloth: C.violet, sash: C.gold }, { arms: 'sleeve', skin: C.pale, staff: C.leather }],
  'mago-astral': ['robe', (k) => ({ cloth: k.robe, sash: C.gold, boot: C.blue }), { arms: 'sleeve', skin: C.pale, staff: C.gold }],
  'mago-sombra': ['robe', (k) => ({ cloth: k.robe, sash: C.night, boot: C.black }), { arms: 'sleeve', skin: C.pale, staff: C.iron }],
  arqueiro: ['leather', { cloth: C.moss, leg: C.brown }, { arms: 'bracer', skin: C.leather, coat: true }],
  'arqueiro-esmeralda': ['leather', (k) => ({ cloth: k.cloth, leg: C.brown }), { arms: 'bracer', skin: C.leather, coat: true }],
  ...Object.fromEntries(['sacerdotisa', 'sacerdotisa-rosas', 'sacerdotisa-mares', 'sacerdotisa-cinzas'].map(who => [who, ['robe', (k) => ({ cloth: k.robe, trim: k.trim, sash: k.stole, boot: C.leather }), { arms: 'sleeve', skin: C.pale }]])),
  ...Object.fromEntries(['encantadora', 'encantadora-baile', 'encantadora-aurora', 'encantadora-cinzas'].map(who => [who, ['robe', (k) => ({ cloth: k.dress, trim: k.trim, sash: k.streak, boot: C.black }), { arms: 'sleeve', skin: C.pale }]])),
  john: ['leather', { cloth: C.fur, cape: C.fur, leg: C.soot }, { arms: 'bracer', coat: true }],
  james: ['leather', { cloth: C.night, leg: C.black, boot: C.soot }, { arms: 'sleeve', coat: true, skin: C.pale }],
  bia: ['robe', { cloth: C.moss, trim: C.leather }, { arms: 'sleeve' }],
  teo: ['leather', { cloth: C.blood, cape: C.fur, leg: C.soot }, { arms: 'bracer', coat: true }],
  duda: ['leather', { cloth: C.moss, leg: C.brown }, { arms: 'bracer', coat: true }],
  rafa: ['robe', { cloth: C.brown, trim: C.leather }, { arms: 'sleeve', skin: C.tan, stole: false }],
  sonia: ['robe', { cloth: C.blood, sash: C.night }, { arms: 'sleeve' }],
  acaso: ['leather', { cloth: C.night, leg: C.black, boot: C.soot }, { arms: 'sleeve', coat: true, long: 30, skin: C.corpse }],
  fortuna: ['robe', { cloth: C.violet, sash: C.gold }, { arms: 'sleeve', skin: C.tan }],
  barao: ['leather', { cloth: C.fur, leg: C.black }, { arms: 'sleeve', coat: true, long: 28 }],
  trevo: ['ghost', { cloth: C.moss }, { arms: 'sleeve', glow: '#8aff6a', skin: C.corpse }],
  vitor: ['plate', { leg: C.gold, trim: C.white, cloth: C.leather }, { arms: 'plate' }],
  fortunato: ['robe', { cloth: C.gold, trim: C.brass, sash: C.crimson, boot: C.brass }, { arms: 'sleeve' }],
  esqueleto: ['bone', { rag: C.leather }, { arms: 'bone', staff: C.leather }],
  zumbis: ['wraps', { cloth: C.leather, skin: C.rot, rag: C.white }, { arms: 'bare', skin: C.rot }],
  aranha: ['spider', { hide: C.night, cloth: C.black }, { arms: 'sleeve', skin: C.corpse }],
  orc: ['wraps', { cloth: C.leather, skin: C.orc, rag: C.fur }, { arms: 'bare', skin: C.orc }],
  vampiro: ['leather', { cloth: C.soot, cape: C.blood, leg: C.black, boot: C.soot }, { arms: 'sleeve', coat: true, skin: C.corpse }],
  necromante: ['robe', { cloth: C.violet, trim: C.bone, sash: C.night, boot: C.black }, { arms: 'sleeve', skin: C.corpse, staff: C.bone }],
  golem: ['stone', { hide: C.stone }, { arms: 'stone', glow: '#ff8a3a' }],
  hidra: ['serpent', { hide: C.teal, belly: C.goblin, trim: C.teal }, {}],
  lich: ['ghost', { cloth: C.iron, cape: C.night }, { arms: 'plate', armour: C.iron, glow: '#4ad8ff' }],
  dragao: ['dragon', { hide: C.soot, belly: C.leather, trim: C.blood }, { arms: 'claw' }],
}

/* ── Putting the two halves together ────────────────────────── */
/** The colours of the lowest rows, the most common first. */
function worn({ ramps, w, h }) {
  const count = new Map()
  for (let y = Math.floor(h * 0.86); y < h; y++) for (let x = 0; x < w; x++) {
    const r = ramps[y * w + x]
    if (r) count.set(r, (count.get(r) || 0) + 1)
  }
  return [...count].sort((a, b) => b[1] - a[1]).map(([r]) => r)
}
/** Half the width of the figure at its lowest rows, in units. */
function halfWidth({ ramps, w, h, s }) {
  let left = w, right = 0
  for (let y = h - 4; y < h; y++) for (let x = 0; x < w; x++) if (ramps[y * w + x]) { left = Math.min(left, x); right = Math.max(right, x + 1) }
  return Math.max(13, Math.min(27, (right - left) / s / 2))
}

function dress(stance, upper, kit) {
  const [main = C.leather, second = main] = worn(upper)
  const given = typeof stance[1] === 'function' ? stance[1](kit) : stance[1] || {}
  const cloth = given.cloth || main
  return {
    cloth, cape: cloth, leg: C.brown, boot: C.leather, trim: C.gold, belt: C.leather, sash: given.trim || second, skin: C.blush, rag: C.leather, bone: C.bone,
    hide: main, belly: second, plume: main, stalk: C.bone, hoof: C.black, ...given,
  }
}

/** The light of the drawing above, carried on into what is below it. */
function matchLight(p, { w, h, level, ramps }, off) {
  let a = 0, b = 0
  for (let y = h - 14; y < h; y++) for (let x = Math.floor(w * 0.25); x < w * 0.75; x++) {
    const i = y * w + x, j = y * p.pw + x + off
    if (ramps[i] && p.ramps[j]) { a += Math.max(0, level[i]); b += Math.max(0, p.level[j]) }
  }
  const k = Math.max(0.62, Math.min(1.25, b ? a / b : 1))
  for (let i = 0; i < p.level.length; i++) {
    const t = Math.max(0, Math.min(1, ((Math.floor(i / p.pw) - h) / (p.ph - h)) * 2))
    p.level[i] *= k + (Math.max(0.86, k) - k) * t
  }
}

/**
 * What the drawing cuts in a straight line, ended: the mantle hangs a little more, torn at the hem, and
 * a hide or a stone closes in a curve. Cloth falls on from the last rows of the drawing, so that its folds go
 * on; the rest mirrors them. over(x, half): how many units more at x from the middle.
 */
function hem({ color, depth, w }, upper, off, over, cloth) {
  const s = upper.s, last = upper.h - 2, turn = 5 * s
  const there = (x) => x >= 0 && x < upper.w && upper.color[(last * upper.w + x) * 4 + 3]
  let left = upper.w, right = 0
  for (let x = 0; x < upper.w; x++) if (there(x)) { left = Math.min(left, x); right = Math.max(right, x) }
  const half = (right - left) / 2, middle = (left + right) / 2
  for (let x = 0; x < upper.w; x++) {
    if (!there(x)) continue
    const long = Math.round(Math.max(0, over((x - middle) / s, half / s)) * s)
    for (let k = 0; k < long + 3 * s; k++) {
      const i = (upper.h + k) * w + x + off
      if (k >= long) { // its shadow on what is under it
        for (let c = 0; c < 3; c++) color[i * 4 + c] *= 0.5 + (0.5 * (k - long)) / (3 * s)
        continue
      }
      const back = cloth ? Math.floor(noise(x / 2, k / 3, 6) * 3) : turn - Math.abs((k % (2 * turn)) - turn), j = (last - back) * upper.w + x
      const from = upper.color[j * 4 + 3] ? j : last * upper.w + x
      const dim = k >= long - 1 ? 0.2 : 1 - (0.4 * k) / long
      for (let c = 0; c < 3; c++) color[i * 4 + c] = upper.color[from * 4 + c] * dim
      color[i * 4 + 3] = 255
      depth[i] = upper.depth[from] * (1 - (0.3 * k) / long)
    }
  }
}
const torn = (x) => 5 + noise((x + 60) / 2.6, 3, 8) * 8
const round = (x, half) => 11 * Math.sqrt(Math.max(0, 1 - (x / half) ** 2))
const BARE = new Set(['beast', 'stone', 'engine', 'dragon']) // hide, stone or metal where the drawing ends
const MANTLE = {
  plate: (x) => (Math.abs(x) < 13 ? 0 : torn(x)), bone: () => 0, horse: () => 0, beast: (x, half) => round(x, half) * 0.6, bird: () => 0,
  stone: round, engine: round, dragon: (x, half) => round(x, half) * 0.6, serpent: () => 0, tentacles: () => 0,
}

/**
 * `upper` over the lower body that `paint` draws. side, room: added to each side and under it, in units;
 * bleed: how far up the lower body may show past the drawing; over: see hem.
 */
function join(upper, { side, room, bleed, over, rim, cloth }, paint) {
  const s = upper.s, p = new Picture(upper.w / s + side * 2, upper.h / s + room, s)
  paint(p, side + upper.w / s / 2)
  const off = side * s
  matchLight(p, upper, off)
  if (rim) p.rim(rim, 1, 0.6)
  const color = p.render({ dither: 0.45 }), depth = p.depth
  const mantle = { color: Buffer.alloc(color.length), depth: new Float32Array(depth.length), w: p.pw } // the hem alone (3D figures)
  hem(mantle, upper, off, over, cloth)
  for (let y = 0; y < upper.h; y++) for (let x = 0; x < p.pw; x++) {
    const ux = x - off, i = y * p.pw + x, j = y * upper.w + ux
    if (ux >= 0 && ux < upper.w && upper.color[j * 4 + 3]) {
      upper.color.copy(color, i * 4, j * 4, j * 4 + 4)
      depth[i] = upper.depth[j]
    } else if (y < upper.h - bleed * s) { color[i * 4 + 3] = 0; depth[i] = 0 }
  }
  hem({ color, depth, w: p.pw }, upper, off, over, cloth)
  // picture, off, mantle and bleed: the lower body's layers, where the drawing above sits on it,
  // the hem it grows and how far up the lower body shows (3D figures)
  return { color, depth, w: p.pw, h: p.ph, picture: p, off, mantle: mantle.color, bleed }
}

/** A card's figure with the rest of its body. upper: lastFront of the kit; stance: see CARDS. */
export function wholeCard(upper, stance) {
  const [kind, , o = {}] = stance
  if (kind === 'whole') return upper
  const c = dress(stance, upper), w = halfWidth(upper)
  return join(upper, { side: SIDE, room: ROOM, bleed: 8, over: o.over ? () => o.over : MANTLE[kind] || torn, cloth: !BARE.has(kind) }, (p, cx) => {
    const y0 = upper.h / upper.s, d = pen(p, cx, y0, 1)
    p.part = 'slab'
    if (o.slab) d.flat([[-o.slab[0], -20], [o.slab[0], -20], [o.slab[0] + 2, FLOOR - 4], [-o.slab[0] - 2, FLOOR - 4]], o.slab[1], { round: 4, light: -0.2, relief: (x, y) => noise(x / 3, y / 3, 6) * 2 })
    p.part = 'hips'
    KIND[kind](d, w, c, o)
    p.part = 'slab'
    if (o.chest) {
      d.flat([[-22, -14], [22, -14], [21, 7], [-21, 7]], C.iron, { round: 3, light: 0.06, drop: [1, 4] })
      d.flat([[-23, 3], [23, 3], [22.4, 8], [-22.4, 8]], C.brass, { round: 2, light: 0.04 })
    }
    if (o.drum) {
      d.flat([[-13, -14], [13, -14], [11, 8], [-11, 8]], C.leather, { round: 5, light: 0.04, drop: [1, 4] })
      d.flat([[-12, 4], [12, 4], [11, 9], [-11, 9]], C.bone, { round: 2, light: -0.06 })
    }
    if (o.stack) for (let i = 9; i >= 0; i--) {
      const y = 1 + i * 6, x = 18 + [1, -2, 2, 0, -1][i % 5]
      d.flat([[x - 10, y - 5], [x + 10, y - 5], [x + 10, Math.min(FLOOR, y)], [x - 10, Math.min(FLOOR, y)]], [C.leather, C.teal, C.blood, C.blue, C.brown][i % 5], { round: 2, light: 0.1, shadow: 0 })
    }
    if (o.barricade) {
      for (const y of [4, 12]) d.flat([[-32, y - 2], [32, y - 4], [32, y + 3], [-32, y + 5]], C.leather, { round: 2, light: 0.06, relief: strands(1.6, 12, 1.4, y), drop: [0, 3] })
      for (const x of [-20, 20]) d.flat([[x - 4, -12], [x + 4, -12], [x + 4, 46], [x, FLOOR], [x - 4, 46]], C.leather, { round: 3, light: 0.12, drop: [2, 2] })
    }
    // The staffs and the lances that the card cuts go on to the ground; what is short ends soon after
    p.part = 'pole'
    for (const [x1, y1, x2, y2, colors, r] of upper.poles || []) {
      if (y1 < y0 - 2) continue
      const lean = (x1 - x2) / (y1 - y2), long = y2 < 62 && y1 - y2 > 40 ? FLOOR : 8
      const at = (y) => SIDE + x1 + lean * (y - y1)
      p.add({ shape: stroke([[at(y0 - 8), y0 - 8, r], [at(y0 + long), y0 + long, r]]), colors, round: 2, light: 0.1, shadow: 0.4 })
    }
  })
}

/* ── The heroes: from the portrait down ─────────────────────── */
const TORSO = 38 // from the cut of the portrait to the belt
export const HERO_ROOM = TORSO + 82
const HERO_SIDE = 20

const knuckles = (x) => (Math.floor(x / 2.6) % 2 ? 0.7 : -0.7)
const ARM = {
  plate(d, s, c, o) {
    const metal = o.armour || c.leg
    d.limb([[s * 40, 0, 10], [s * 45, 24, 7.4]], c.cloth, { round: 6, light: -0.14 })
    d.mass([[s * 32, -6], [s * 52, -6], [s * 54, 10], [s * 50, 22], [s * 37, 22], [s * 33, 10]], metal, { round: 7 })
    d.limb([[s * 45, 28, 8], [s * 43, 46, 6.6]], metal, { round: 6, light: 0.02, relief: (x, y) => (Math.floor(y) % 8 === 0 ? -1.6 : 0) })
    d.ball(s * 45.5, 24.5, 8, 6.6, metal, { round: 5, light: 0.08, drop: [1, 4] })
    d.flat([[s * 34, 44], [s * 52, 44], [s * 51, 48], [s * 35, 48]], c.trim, { round: 2 })
    d.mass([[s * 35, 48], [s * 50, 48], [s * 52, 56], [s * 48, 64], [s * 37, 64], [s * 34, 56]], metal, { round: 5, relief: knuckles, light: 0.04 })
  },
  sleeve(d, s, c, o) {
    d.mass([[s * 36, 52], [s * 49, 52], [s * 48, 64], [s * 44, 69], [s * 38, 66]], o.skin || c.skin, { round: 4, relief: knuckles })
    d.mass([[s * 30, -8], [s * 50, -8], [s * 55, 16], [s * 58, 44], [s * 55, 57], [s * 34, 57], [s * 32, 38], [s * 30, 16]], c.cloth, { round: 8, relief: (x, y) => noise((x + y * s * 0.3) / 3.4, y / 18, 5) * 4.4 })
    d.flat([[s * 33, 53], [s * 57, 53], [s * 56, 58], [s * 34, 58]], c.trim, { round: 2 })
  },
  bracer(d, s, c, o) {
    d.limb([[s * 40, -4, 10], [s * 45, 24, 7.4]], c.cloth, { round: 7, relief: (x, y) => noise(x / 3, y / 6, 5) * 3.4 })
    d.limb([[s * 45, 24, 7.2], [s * 43, 48, 5.6]], c.belt, { round: 5, relief: (x, y) => (Math.floor(y / 2) % 3 ? 0.4 : -1) })
    d.mass([[s * 37, 48], [s * 49, 48], [s * 50, 58], [s * 45, 65], [s * 38, 62]], o.skin || c.skin, { round: 4, relief: knuckles, light: 0.04 })
  },
  bare(d, s, c, o) {
    d.mass([[s * 30, -8], [s * 48, -6], [s * 54, 8], [s * 51, 24], [s * 39, 24], [s * 33, 10]], o.skin, { round: 8 })
    d.mass([[s * 38, 20], [s * 52, 20], [s * 54, 32], [s * 49, 49], [s * 39, 49], [s * 37, 34]], o.skin, { round: 7, light: 0.02 })
    d.shape((x, y) => y > 30 && y < 48 && x * s > 38 && x * s < 52 && (y + x * 0.3 + 70) % 7 < 5, c.rag, { round: 2 })
    d.mass([[s * 37, 48], [s * 51, 48], [s * 53, 58], [s * 47, 67], [s * 38, 64]], o.skin, { round: 5, relief: knuckles, light: 0.04 })
  },
  bone(d, s, c) {
    d.limb([[s * 38, -8, 3.6], [s * 42, 10, 2.8], [s * 43, 24, 3.8]], c.bone, { round: 3 })
    for (const x of [40, 46]) d.limb([[s * x, 26, 2.4], [s * (x - 1), 48, 2]], c.bone, { round: 2 })
    for (let i = 0; i < 4; i++) d.limb([[s * (39 + i * 2.4), 51, 1.6], [s * (37 + i * 3.6), 64, 1.2]], c.bone, { round: 1.4 })
  },
  stone(d, s, c, o) {
    const rough = (x, y) => noise(x / 4, y / 4, 4) * 4
    d.flat([[s * 30, -10], [s * 54, -8], [s * 58, 10], [s * 54, 24], [s * 34, 24]], c.hide, { round: 7, relief: rough })
    d.flat([[s * 35, 22], [s * 57, 20], [s * 62, 38], [s * 60, 52], [s * 37, 52]], c.hide, { round: 7, relief: rough, light: 0.04 })
    d.flat([[s * 33, 50], [s * 60, 48], [s * 63, 64], [s * 56, 76], [s * 37, 75]], c.hide, { round: 7, relief: rough, light: 0.06 })
    const pts = [[s * 44, 22], [s * 49, 33], [s * 44, 41], [s * 48, 50]]
    d.hair(pts, o.glow)
    d.hair(pts.map(([x, y]) => [x + 0.5, y]), '#ffe0a0')
    d.glow(s * 47, 36, 13, o.glow, 0.6)
  },
  claw(d, s, c) {
    d.limb([[s * 30, 4, 10], [s * 44, 22, 8], [s * 34, 40, 6]], c.hide, { round: 6, relief: scales(1.3) })
    for (const a of [-6, 0, 6]) d.limb([[s * 33, 41, 3], [s * (30 + a), 50, 2.2], [s * (28 + a), 56, 0.6]], C.bone, { round: 2, light: 0.04 })
  },
}

const HERO_MANTLE = {
  plate: (x) => (Math.abs(x) < 24 ? torn(x) * 0.4 : 3), stone: (x, half) => round(x, half) * 0.6, dragon: () => 2, serpent: () => 0, ghost: (x) => torn(x) * 0.6,
  wraps: (x) => torn(x) * 0.8,
}

/** A portrait with the body under it. upper: as lastFront; kit: the colours of a skin. */
export function wholeHero(upper, stance, kit) {
  const [kind, , options = {}] = stance
  const o = { ...options, hero: true }
  const c = dress(stance, upper, kit)
  return join(upper, { side: HERO_SIDE, room: HERO_ROOM, bleed: 9, over: HERO_MANTLE[kind] || ((x) => torn(x) * 1.3), rim: '#5c6470', cloth: !BARE.has(kind) }, (p, cx) => {
    const y0 = upper.h / upper.s, body = pen(p, cx, y0, 1)
    const legs = pen(p, cx, y0 + TORSO, (HERO_ROOM - TORSO - 2) / FLOOR)
    const beast = kind === 'stone' || kind === 'serpent' || kind === 'dragon'
    // The cloak behind everything, from the shoulders
    p.part = 'cloak'
    if (kind === 'plate' || o.coat) body.mass([[-40, -10], [40, -10], [43, 40], [40, 92], [-40, 92], [-43, 40]], c.cape, { round: 8, light: -0.34, relief: (x, y) => noise(x / 4, y / 40, 8) * 6 })
    p.part = 'hips'
    KIND[kind](legs, beast ? 24 : 21, c, o)
    p.part = 'chest'
    // The chest, down to the belt
    const chest = [[-39, -14], [39, -14], [36, 8], [29, 26], [27, TORSO + 2], [-27, TORSO + 2], [-29, 26], [-36, 8]]
    if (kind === 'bone') {
      body.limb([[0, -10, 4], [0, TORSO, 4]], c.bone, { round: 3, relief: (x, y) => (Math.floor(y) % 6 ? 0 : -2) })
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) body.limb([[s * 2, -4 + i * 8, 2.2], [s * (25 - i * 2.4), -5 + i * 8, 2.4], [s * (23 - i * 3), 4 + i * 7.4, 1.6], [s * (7 + i), 7 + i * 7, 1.4]], c.bone, { round: 2 })
    } else if (kind === 'plate' || o.armour) {
      const metal = o.armour || c.leg
      body.mass(chest, metal, { round: 12, bumps: [[cx, y0 + 8, 2, 34, 3], [cx - 15, y0 - 2, 14, 11, 3], [cx + 15, y0 - 2, 14, 11, 3]] })
      for (const y of [18, 26, 33]) {
        body.hair([[-27, y - 2], [0, y + 3], [27, y - 2]], '#0c0e16')
        body.hair([[-27, y - 1.4], [0, y + 3.6], [27, y - 1.4]], metal[metal.length - 2])
      }
      body.shape((x, y) => y > -12 && y < TORSO && Math.abs(x) < 9 - y * 0.06, c.cloth, { round: 4, relief: (x) => Math.sin((x - cx) * 0.9) * 1.6 })
      for (const s of [-1, 1]) body.limb([[s * 9, -12, 1.2], [s * 6.8, TORSO, 1.2]], c.trim, { round: 1 })
    } else if (beast) {
      body.mass(chest, c.hide, { round: 12, relief: kind === 'stone' ? (x, y) => noise(x / 4, y / 4, 4) * 4 : scales(1.3) })
      if (kind !== 'stone') body.mass([[-14, -14], [14, -14], [13, TORSO + 4], [-13, TORSO + 4]], c.belly, { round: 6, relief: (x, y) => (Math.floor(y) % 7 === 0 ? -2 : 0) })
      else {
        const pts = [[-8, -8], [-2, 4], [-9, 14], [-3, 27]]
        body.hair(pts, o.glow)
        body.hair(pts.map(([x, y]) => [x + 0.5, y]), '#ffe0a0')
        body.glow(-5, 10, 18, o.glow, 0.6)
      }
    } else {
      body.mass(chest, c.cloth, { round: 10, relief: (x, y) => noise((x + (y - y0) * (x < cx ? 0.3 : -0.3)) / 4, y / 26, 5) * 5 })
      for (const s of [-1, 1]) {
        if (o.arms === 'bracer') body.limb([[s * 30, -10, 2.2], [-s * 22, TORSO - 2, 2.2]], c.belt, { round: 2, light: 0.04 })
        else body.limb([[s * 12, -12, 2.6], [s * 8, TORSO, 2.6]], c.sash, { round: 2 })
      }
    }
    if (!beast && kind !== 'bone') {
      body.flat([[-28, TORSO - 4], [28, TORSO - 4], [28, TORSO + 4], [-28, TORSO + 4]], c.belt, { round: 3, light: 0.04, drop: [1, 4] })
      body.ball(0, TORSO, 6, 5.4, c.trim, { round: 3, light: 0.1 })
    }
    p.part = 'staff'
    if (o.staff) body.limb([[39, -16, 2.6], [43, 58, 2.6], [45, HERO_ROOM - 3, 2.4]], o.staff, { round: 2.4, light: 0.08, relief: (x, y) => noise(x, y / 4, 4) * 1.6 })
    if (o.arms) for (const s of [1, -1]) tagged(p, s > 0 ? 'armR' : 'armL', () => ARM[o.arms](pen(p, cx - s * 4, y0, 1), s, c, o))
  })
}
