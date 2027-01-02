/*
 * The figures sculpted from their own pixel art (scripts/pixel-art/sculpt.mjs writes their shapes in
 * sculpted.js and their pictures in public/holo/sculpt/): every part is a solid of rings around a
 * line, the drawing on its front and its sides and back painted from it. Here they are put into a
 * Model (build.js) in the same skeleton as ever: one bone per vertex, arms hung straight and posed.
 * Plain arrays, so that scripts/holo-check.mjs runs it in Node.
 */
import { ARSENAL } from './arsenal.js'
import { BACK, HOLD, ITEMS } from './gear.js'
import { MAT, RAMP_NAMES } from './palette.js'
import { REGALIA } from './regalia.js'
import { BONE, armUnpose } from './rig.js'
import { ROSTER } from './roster.js'
import { SCULPT } from './sculpted.js'

export const sculptedFigure = (key) => SCULPT[key] || null

/*
 * What the drawings show over what the roster says (the kneeling in pose.js reads it): which hand
 * holds what, where it is drawn the other way round, and where a planted weapon points.
 */
for (const [key, { sw, o }] of Object.entries(SCULPT)) {
  const spec = ROSTER[key]
  if (!spec || (!sw && !o)) continue
  let { left, right } = spec
  if (sw) [left, right] = [right, left]
  const aimed = (thing, aim) => (aim ? { ...thing, dir: aim.slice(0, 3), len: aim[3] } : thing)
  ROSTER[key] = { ...spec, left: aimed(left, o?.[0]), right: aimed(right, o?.[1]) }
}

/* ── Their pictures, loaded when the first figure that wears one is built ─────────── */
const images = new Map()
export function artImage(key) {
  if (typeof Image === 'undefined') return null
  let image = images.get(key)
  if (!image) {
    images.set(key, (image = new Image()))
    image.src = `${import.meta.env.BASE_URL || '/'}holo/sculpt/${key}.webp`
  }
  return image
}

/* ── The shapes ───────────────────────────────────────────────────────────────────── */
const SPINED = 1, ITEM = 2, RAISED = 4, SWEPT = 8, CURLED = 16
const OPEN = 32, BARE = 64 // a level ring has no caps; points sticking up have no lid
const TAU = Math.PI * 2
const ARMS = new Set([BONE.armL, BONE.foreL, BONE.armR, BONE.foreR])
const LIMBS = new Set([...ARMS, BONE.thighL, BONE.shinL, BONE.thighR, BONE.shinR])
/* How free each arm is to move, by what it holds (gear.js HOLD): a pole stays on its side */
const POLES = new Set(['staff', 'neck', 'crozier', 'harp', 'spear', 'halberd', 'banner', 'scythe', 'pitchfork', 'trident', 'lance', 'cane', 'shovel', 'mop'])
const freedom = (item) => (POLES.has(item) ? 0.45 : item === 'bow' ? 0.5 : item === 'shield' || item === 'sword' ? 0.7 : 0.6)

/* What somebody holds: an ordinary thing, or a giant weapon of the shop */
const made = (thing) => ITEMS[thing.item] || ARSENAL[thing.item]

/* The numbers of sculpt.mjs's string: base 64 digits of five bits (the sixth: another follows), sign last */
function reader(text) {
  let at = 0
  return () => {
    let v = 0, scale = 1, digit
    do {
      const c = text.charCodeAt(at++)
      digit = c > 96 ? c - 71 : c > 64 ? c - 65 : c > 47 ? c + 4 : c === 43 ? 62 : 63
      v += (digit % 32) * scale
      scale *= 32
    } while (digit > 31)
    return v % 2 ? -(v - 1) / 2 : v / 2
  }
}

/* The parts as sculpt.mjs wrote them: bone, flags, ramp, picture, corners, then each ring as its
   difference from the one below (x, y, left, right, depth, z in quarter pixels, and nine heights) */
function decode(text) {
  const next = reader(text)
  return Array.from({ length: next() }, () => {
    const [bone, flags, ramp, rx, ry, rw, rh, n, count] = Array.from({ length: 9 }, next)
    const sum = new Array(flags & RAISED ? 15 : 6).fill(0)
    const stations = Array.from({ length: count }, () => {
      for (let k = 0; k < sum.length; k++) sum[k] += next()
      const [x, y, rl, rr, d, z] = sum
      return { x: x / 4, y: y / 4, rl: rl / 4, rr: rr / 4, d: d / 4, z: z / 4, up: flags & RAISED ? sum.slice(6) : null }
    })
    const bend = flags & SWEPT ? [next() / 4, next() / 100] : null
    const curl = flags & CURLED ? [next() / 4, next() / 4, next() / 1000] : null
    return { bone, flags, ramp, rect: [rx, ry, rw, rh], n, stations, bend, curl }
  })
}

/** The parts of a figure, each with the place of its picture: { bone, rect } (dye.js). */
export const partsOf = (key) => decode(SCULPT[key].p)

/* The rings that matter: one is left out while those kept on either side draw its shape within
   `slack` pixels (the picture is stretched straight between them, as the rings are) */
function kept(st, slack) {
  const out = [0]
  const fits = (from, to) => {
    for (let i = from + 1; i < to; i++) {
      const k = (i - from) / (to - from)
      for (const key of ['x', 'y', 'rl', 'rr', 'd', 'z']) if (Math.abs(st[from][key] + (st[to][key] - st[from][key]) * k - st[i][key]) > slack) return false
      if (st[i].up && st[i].up.some((v, j) => Math.abs((st[from].up[j] + (st[to].up[j] - st[from].up[j]) * k - v) / 4) > slack)) return false
    }
    return true
  }
  while (out[out.length - 1] < st.length - 1) {
    const from = out[out.length - 1]
    let to = from + 1
    while (to + 1 < st.length && fits(from, to + 1)) to++
    out.push(to)
  }
  return out
}

/* The surface of one part: rings bottom to top, a low cone over each end that can be seen */
function surface(fig, part, lod) {
  const { U, cx, floor, a: [w, h] } = fig
  const [rx, ry, rw, rh] = part.rect
  const st = part.stations, count = st.length
  // As many corners as its size asks for, in pairs so that both sides are cut alike
  const widest = Math.max(...st.map(s => Math.max(s.rl, s.rr, s.d)))
  // (thin wings keep the fine cut: coarser, their faces fold over)
  const wing = part.bone === BONE.wingL || part.bone === BONE.wingR
  const n = wing ? part.n : Math.min(part.n, Math.max(6, 2 * Math.round((Math.PI * widest) / (lod ? 8.6 : 4.5))))
  const rows = part.flags & OPEN ? st.map((_, i) => i) : kept(st, lod && !wing ? 3 : 0.9)
  const centre = st.map(s => [(s.x - cx) * U, (floor - s.y) * U, s.z * U])
  const p = [], uv = [], t = [], seams = []
  const u = (a) => (rx + 0.5 + a * (rw - 1)) / w
  const v = (i) => (ry + 0.5 + (i / Math.max(1, count - 1)) * (rh - 1)) / h
  // The direction across the line at a station, in the XY plane
  const across = (i) => {
    if (!(part.flags & SPINED)) return [1, 0]
    const a = centre[Math.max(0, i - 1)], b = centre[Math.min(count - 1, i + 1)]
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1
    return [dy / l, -dx / l]
  }
  for (const i of rows) {
    const s = st[i], [ax, ay] = across(i), [x, y, z] = centre[i], base = p.length / 3
    seams.push([base, base + n])
    for (let j = 0; j <= n; j++) {
      const angle = -Math.PI + (TAU * j) / n
      const sin = Math.sin(angle), cos = Math.cos(angle), r = (sin < 0 ? s.rl : s.rr) * U
      let px = x + ax * sin * r, py = y + ay * sin * r, pz = z + s.d * U * cos
      // What the drawing raises off the surface: nine heights across the front, in quarter pixels
      if (s.up) {
        const at = angle / (Math.PI / 9) + 4
        if (at >= 0 && at <= 8) {
          const k = Math.min(7, Math.floor(at)), f = at - k
          const lift = ((s.up[k] * (1 - f) + s.up[k + 1] * f) / 4) * U
          px += ax * sin * lift; py += ay * sin * lift; pz += cos * lift
        }
      }
      p.push(px, py, pz)
      uv.push(u(j / n), v(i))
    }
  }
  for (let k = 0; k + 1 < rows.length; k++) {
    for (let j = 0; j < n; j++) {
      const a = k * (n + 1) + j, b = a + n + 1
      t.push(a, a + 1, b + 1, a, b + 1, b)
    }
  }
  const cap = (end, ring, from) => {
    const s = st[end]
    const high = Math.min(Math.max(s.rl, s.rr), s.d) * U * 0.42
    let out = [0, end ? 1 : -1, 0]
    if (part.flags & SPINED) {
      const d = [0, 1, 2].map(k => centre[end][k] - centre[from][k]), l = Math.hypot(...d) || 1
      out = d.map(x => x / l)
    }
    for (let j = 0; j < n; j++) {
      const q = p.length / 3
      p.push(...centre[end].map((x, k) => x + out[k] * high))
      uv.push(u((j + 0.5) / n), v(end))
      if (end) t.push(ring + j, ring + j + 1, q)
      else t.push(q, ring + j + 1, ring + j)
    }
  }
  if (!(part.flags & OPEN)) {
    if (!(part.flags & BARE)) cap(count - 1, (rows.length - 1) * (n + 1), count - 2)
    // Underneath too where it can be seen: what swings or kneels, and bodies that are not skirts
    if (part.flags & ITEM || LIMBS.has(part.bone) || part.bone === BONE.torso || part.bone === BONE.tail) cap(0, 0, 1)
  }
  // Nothing goes under the floor (the soles are drawn on it)
  for (let i = 1; i < p.length; i += 3) p[i] = Math.max(-0.006, p[i])
  // Wings sweep back from their roots; a cloak curls forward at its sides
  if (part.bend || part.curl) for (let i = 0; i < p.length; i += 3) {
    if (part.bend) p[i + 2] -= part.bend[1] * Math.abs(p[i] - (part.bend[0] - cx) * U)
    else {
      const out = (p[i] - (part.curl[0] - cx) * U) / (part.curl[1] * U || 1)
      p[i + 2] += part.curl[2] * Math.min(1, out * out)
    }
  }
  // Open on top (a crown, locks): the far side is seen from within, a hair inside the outer one
  let inner = null
  if (part.flags & BARE) {
    const ring = n + 1, count2 = rows.length * ring
    inner = { p: p.slice(0, count2 * 3), t: [], uv: uv.slice(0, count2 * 2), seams }
    rows.forEach((i, k) => {
      for (let j = 0; j < ring; j++) {
        const q = (k * ring + j) * 3, [x, , z] = centre[i]
        const dx = inner.p[q] - x, dz = inner.p[q + 2] - z, l = Math.hypot(dx, dz) || 1
        inner.p[q] -= (dx / l) * 0.002
        inner.p[q + 2] -= (dz / l) * 0.002
      }
    })
    for (let k = 0; k + 1 < rows.length; k++) for (let j = 0; j < n; j++) {
      const a = k * ring + j, b = a + ring
      inner.t.push(a, b + 1, a + 1, a, b, b + 1)
    }
  }
  return { p, t, uv, seams, inner }
}

/*
 * Puts the parts of a figure into the Model. Returns the pose of its arms, as bodies.js does; the
 * joints it was drawn with go into m.rig and into m.d. arms: what is put in its hands (weapons.js)
 * in the place of what is drawn on its back or by its side (carried: which parts); with sheathes, those
 * are still seen while the sword is put away; off: parts that are not seen at all; adds: what a skin puts on
 * them instead (regalia.js).
 */
export function sculptBody(m, fig, lod, hero, arms = null) {
  const [sx, shoulder, ex, ey, lx, knee, hip, ankle, neck, , float] = fig.j
  const rest = { [-1]: fig.r.slice(0, 3), 1: fig.r.slice(3, 6) }
  m.d = { ...m.d, sx, shoulder, ex, ey, wx: ex + 0.01, wy: ey - (shoulder - ey) * 0.93 }
  let top = 0, tallest = 0
  const parts = decode(fig.p).map(part => ({ part, g: surface(fig, part, lod) }))
  // Coils and tentacles drawn a hair off the ground come down to it
  let lowest = Infinity
  for (const { part, g } of parts) if (!(part.flags & ITEM) && (LIMBS.has(part.bone) || part.bone === BONE.torso || part.bone === BONE.hem || part.bone === BONE.tail)) for (let i = 1; i < g.p.length; i += 3) lowest = Math.min(lowest, g.p[i])
  if (!float && lowest > 0.005 && lowest < 0.04) for (const { g } of parts) for (const q of g.inner ? [g.p, g.inner.p] : [g.p]) for (let i = 1; i < q.length; i += 3) q[i] -= lowest
  for (const [i, { part, g }] of parts.entries()) {
    const carried = !!arms?.carried?.includes(i)
    if (arms?.off?.includes(i)) { for (let k = 1; k < g.p.length; k += 3) top = Math.max(top, part.bone === BONE.head ? g.p[k] : 0); continue } // (as tall as ever, for who frames them)
    if (carried && !arms.sheathes) continue
    m.worn = carried ? -1 : 0
    const item = !!(part.flags & ITEM)
    // What an arm holds was drawn where the posed hand is: taken back to where the arm hangs straight
    if (item && ARMS.has(part.bone)) {
      const side = part.bone === BONE.armR || part.bone === BONE.foreR ? 1 : -1
      const fore = part.bone === BONE.foreL || part.bone === BONE.foreR
      for (let i = 0; i < g.p.length; i += 3) g.p.splice(i, 3, ...armUnpose([g.p[i], g.p[i + 1], g.p[i + 2]], side, fore, m.d, rest[side]))
    }
    for (let i = 1; i < g.p.length; i += 3) {
      if (part.bone === BONE.head) top = Math.max(top, g.p[i])
      else if (!item) tallest = Math.max(tallest, g.p[i])
    }
    m.add(g, { bone: part.bone, ramp: RAMP_NAMES[part.ramp], mat: MAT.art, line: item ? 0.55 : 0.7, prop: item })
    if (g.inner) m.add(g.inner, { bone: part.bone, ramp: RAMP_NAMES[part.ramp], mat: MAT.art, line: 0 })
  }
  m.worn = arms?.sheathes ? 1 : 0
  for (const [thing, side] of [[arms?.right, 1], [arms?.left, -1]]) {
    if (thing) made(thing).make(m, side, HOLD[made(thing).hold].angles, thing)
    m.worn = 0
  }
  if (arms?.back) {
    m.worn = -1
    BACK[arms.back.item](m, arms.back)
    m.worn = 0
  }
  for (const name of arms?.adds || []) REGALIA[name](m)
  Object.assign(m.rig, {
    shoulder: [sx, shoulder, ex, ey], thigh: [lx, knee, hip - knee, ankle], hip, neck, float, gait: fig.g,
    top: top || tallest,
  })
  const arm = (side) => {
    // (a weapon from the shop is held as it was made, not as the portrait's own hand was drawn)
    const thing = arms?.wears && (side > 0 ? arms.right : arms.left)
    if (thing) return { angles: HOLD[made(thing).hold].angles, free: freedom(made(thing).hold) }
    const held = fig.k[side > 0 ? 1 : 0]
    return { angles: rest[side], free: held ? freedom(held) : hero ? 1 : 0.85 }
  }
  return { l: arm(-1), r: arm(1) }
}
