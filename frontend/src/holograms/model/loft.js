/*
 * Geometry for the figures: rings swept into a solid (a loft), sheets over a formula, tubes along a
 * path, a few plain solids and the moves that place them. A piece is { p, t, uv, seams } in flat
 * arrays; uv are coordinates along the piece in the figure's own units, which the procedural
 * materials use. Plain numbers, no three.js and no DOM, so that scripts/holo-check.mjs builds the
 * very same bodies in Node.
 *
 * Angles around a ring: -PI/2 is the back, PI/2 the front (+z, towards the camera), 0 the right.
 * Winding is counter-clockwise seen from outside.
 */
export const piece = () => ({ p: [], t: [], uv: [], seams: [] })

/*
 * How finely round things are cut: 1 for the heroes and the previews, less for the figures on the
 * board (build.js sets it while it builds one). Sides stay even, so that the two halves of a body
 * stay mirrored.
 */
let detail = 1
export const setDetail = (k) => { detail = k }
export const getDetail = () => detail
const sides = (n) => Math.max(4, 2 * Math.round((n * detail) / 2))

export function vertex(g, x, y, z, u = 0, v = 0) {
  g.p.push(x, y, z)
  g.uv.push(u, v)
  return g.p.length / 3 - 1
}

const power = (c, e) => (c < 0 ? -1 : 1) * Math.abs(c) ** e

/**
 * A point of a ring { y, a: half width, b: depth forward, bk: depth back, x, z, n: the exponent of
 * the superellipse (2 an ellipse, more a squarer section) }.
 */
export function ringPoint(r, angle) {
  const e = 2 / (r.n || 2), c = Math.cos(angle), s = Math.sin(angle)
  return [(r.x || 0) + r.a * power(c, e), r.y, (r.z || 0) + (s >= 0 ? r.b : r.bk ?? r.b) * power(s, e)]
}

/** The ring of a stack of rings (sorted by y) at height y, in between. */
export function ringAt(rings, y) {
  const list = rings[0].y > rings[rings.length - 1].y ? [...rings].reverse() : rings
  let i = 0
  while (i < list.length - 2 && list[i + 1].y < y) i++
  const lo = list[i], hi = list[i + 1]
  const k = Math.max(0, Math.min(1, (y - lo.y) / (hi.y - lo.y || 1)))
  const mix = (p, d = 0) => (lo[p] ?? d) + ((hi[p] ?? d) - (lo[p] ?? d)) * k
  return { y, a: mix('a'), b: mix('b'), bk: (lo.bk ?? lo.b) + ((hi.bk ?? hi.b) - (lo.bk ?? lo.b)) * k, x: mix('x'), z: mix('z'), n: mix('n', 2) }
}

/** Where the front of a ring is at the side x (inside its width). */
export function ringFront(r, x) {
  const n = r.n || 2
  const k = Math.min(1, Math.abs((x - (r.x || 0)) / (r.a || 1)))
  return (r.z || 0) + r.b * (1 - k ** n) ** (1 / n)
}

export function ringBack(r, x) {
  const n = r.n || 2
  const k = Math.min(1, Math.abs((x - (r.x || 0)) / (r.a || 1)))
  return (r.z || 0) - (r.bk ?? r.b) * (1 - k ** n) ** (1 / n)
}

/**
 * Rings from bottom to top joined into a solid. seg must be even (mirrored sides). arc: [from, to]
 * sweeps only part of the way round (an open shell). bottom/top: close the ends. jag: how far the
 * bottom edge zigzags (torn hems). rings with hard: true keep a sharp edge there.
 */
export function loft(rings, { seg: asked = 12, bottom = true, top = true, arc = null, jag = 0, exact = false } = {}) {
  const seg = exact ? asked : sides(asked)
  const list = rings[0].y > rings[rings.length - 1].y ? [...rings].reverse() : rings
  const g = piece()
  const [from, to] = arc || [-Math.PI / 2, (3 * Math.PI) / 2]
  let v = 0
  // One width for every ring: the piece's pixel art stays square to it (paint.js)
  const around = Math.max(...list.map(r => ((to - from) * (r.a + (r.b + (r.bk ?? r.b)) / 2)) / 2))
  const row = (r, vv, ragged) => {
    const start = g.p.length / 3
    for (let j = 0; j <= seg; j++) {
      const [x, y, z] = ringPoint(r, from + ((to - from) * j) / seg)
      vertex(g, x, y + (ragged && j % 2 ? ragged : 0), z, (j / seg) * around, vv)
    }
    // Where a ring closes to a point, all its corners are one: they share their normal
    if (!arc) g.seams.push(r.a < 1e-6 && r.b < 1e-6 ? Array.from({ length: seg + 1 }, (_, j) => start + j) : [start, start + seg])
    return start
  }
  const rows = []
  list.forEach((r, i) => {
    if (i) v += Math.hypot(r.y - list[i - 1].y, r.a - list[i - 1].a, r.b - list[i - 1].b)
    const first = row(r, v, i === 0 ? jag : 0)
    rows.push([first, r.hard && i > 0 && i < list.length - 1 ? row(r, v, 0) : first])
  })
  for (let i = 0; i + 1 < list.length; i++) {
    const a = rows[i][1], b = rows[i + 1][0]
    for (let j = 0; j < seg; j++) g.t.push(a + j, b + j, b + j + 1, a + j, b + j + 1, a + j + 1)
  }
  const cap = (r, up) => {
    if (r.a < 1e-6) return
    // A lid takes the paint just inside its end
    const inside = up ? v - Math.min(0.03, v / 2) : Math.min(0.03, v / 2)
    const c = vertex(g, r.x || 0, r.y, r.z || 0, around / 2, inside)
    const start = row(r, inside, up ? 0 : jag)
    for (let j = 0; j < seg; j++) {
      if (up) g.t.push(c, start + j + 1, start + j)
      else g.t.push(c, start + j, start + j + 1)
    }
  }
  if (bottom && !arc) cap(list[0], false)
  if (top && !arc) cap(list[list.length - 1], true)
  return g
}

/** The rings that round off an end: from `r`, `h` further up (dir 1) or down (-1), in `steps`. */
export function dome(r, h, asked = 2, dir = 1) {
  const out = []
  const steps = detail < 1 ? Math.max(1, Math.round(asked * detail)) : asked
  for (let k = 1; k <= steps; k++) {
    const t = (k / steps) * (Math.PI / 2), c = Math.cos(t)
    out.push({ ...r, y: r.y + dir * h * Math.sin(t), a: r.a * c, b: r.b * c, bk: (r.bk ?? r.b) * c })
  }
  return dir > 0 ? out : out.reverse()
}

/**
 * A surface over fn(u, v), u and v from 0 to 1; it faces along du x dv. closed: u = 0 meets u = 1.
 * exact: its counts are not coarsened for the board ('rows': only across is).
 */
export function sheet(fn, across, up, closed = false, exact = false) {
  const nu = exact === true || detail >= 1 || across <= 4 ? across : sides(across)
  const nv = exact || detail >= 1 || up <= 3 ? up : Math.round(up * 0.75)
  const g = piece()
  // Its real size, along the middle row and column
  const length = (at, n) => {
    let sum = 0, p = at(0)
    for (let i = 1; i <= n; i++) { const q = at(i / n); sum += Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); p = q }
    return sum
  }
  const wide = length(u => fn(u, 0.5), nu), tall = length(v => fn(0.5, v), nv)
  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i <= nu; i++) {
      const [x, y, z] = fn(i / nu, j / nv)
      vertex(g, x, y, z, (i / nu) * wide, (j / nv) * tall)
    }
  }
  const at = (i, j) => j * (nu + 1) + i
  if (closed) for (let j = 0; j <= nv; j++) g.seams.push([at(0, j), at(nu, j)])
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) g.t.push(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j), at(i + 1, j + 1), at(i, j + 1))
  }
  return g
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l] }

const resample = (points, n) => Array.from({ length: n }, (_, i) => {
  const at = (i * points.length) / n, a = Math.floor(at), k = at - a
  return points[a].map((c, j) => c + (points[(a + 1) % points.length][j] - c) * k)
})

/**
 * A round tube along the points; radius: a number, one per point, or fn(t). caps: rounded ends
 * (false: flat ones; 'end': only the last one rounds, the first being buried). A pointed end needs
 * no rounding, and a thin cord no more than four sides.
 * flat: how much thinner across the direction thin (when given), or across one side of it. closed: the
 * last point joins the first (rims, belts, haloes); such a loop is flat outwards, a band.
 */
export function tube(points, radius, { seg: asked = 6, caps = true, flat = 1, thin = null, closed = false, keep = false } = {}) {
  const r = typeof radius === 'function' ? radius : Array.isArray(radius) ? (t, i) => radius[i] : () => radius
  // On the board a long loop takes fewer points; sampled evenly from its first one, so that a ring
  // that was mirrored stays mirrored
  if (closed && !keep && detail < 1 && points.length > 10) points = resample(points, 2 * Math.round(points.length * 0.36))
  let pts = points.map((p, i) => ({ p, r: r(i / (points.length - 1 || 1), i) }))
  const seg = sides(Math.max(...pts.map(q => q.r)) <= 0.009 ? Math.min(asked, 4) : asked)
  // Rounded ends only close up: on the board a flat end reads the same
  if (caps && !closed && detail >= 1) {
    const end = (a, b, k) => {
      const dir = unit(sub(a.p, b.p))
      return { p: a.p.map((c, i) => c + dir[i] * a.r * 0.7 * k), r: a.r * (1 - k * k * 0.8) }
    }
    const first = caps !== 'end' && pts[0].r > 0.004 ? [end(pts[0], pts[1], 0.9), end(pts[0], pts[1], 0.5)] : []
    const last = pts.at(-1).r > 0.004 ? [end(pts.at(-1), pts.at(-2), 0.5), end(pts.at(-1), pts.at(-2), 0.9)] : []
    pts = [...first, ...pts, ...last]
  }
  const g = piece()
  let n = null, v = 0
  const rows = []
  const len = pts.length
  const around = 6.28 * Math.max(...pts.map(q => q.r)) * (flat < 1 ? (1 + flat) / 2 : 1)
  const near = (i) => pts[closed ? (i + len) % len : Math.max(0, Math.min(len - 1, i))].p
  // A loop is framed from its middle: the same on both sides of a mirrored ring
  const middle = closed ? [0, 1, 2].map(k => pts.reduce((sum, q) => sum + q.p[k], 0) / len) : null
  pts.forEach((q, i) => {
    const t = unit(sub(near(i + 1), near(i - 1)))
    if (middle) {
      const out = sub(q.p, middle)
      n = unit(sub(out, t.map(c => c * dot(out, t))))
    } else if (!n) n = unit(cross(t, Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]))
    else n = unit(sub(n, t.map(c => c * dot(n, t))))
    const b = cross(t, n)
    if (i) v += Math.hypot(...sub(q.p, pts[i - 1].p))
    const start = g.p.length / 3
    for (let j = 0; j <= seg; j++) {
      const a = (j / seg) * Math.PI * 2
      const c = Math.cos(a) * q.r * (middle ? flat : 1), s = Math.sin(a) * q.r * (middle || thin ? 1 : flat)
      const o = [n[0] * c + b[0] * s, n[1] * c + b[1] * s, n[2] * c + b[2] * s]
      if (thin && !middle) {
        const squash = dot(o, thin) * (1 - flat)
        for (let k = 0; k < 3; k++) o[k] -= thin[k] * squash
      }
      vertex(g, q.p[0] + o[0], q.p[1] + o[1], q.p[2] + o[2], (j / seg) * around, v)
    }
    g.seams.push([start, start + seg])
    rows.push(start)
  })
  for (let i = 0; i < rows.length - (closed ? 0 : 1); i++) {
    const a = rows[i], b = rows[(i + 1) % rows.length]
    for (let j = 0; j < seg; j++) g.t.push(a + j, a + j + 1, b + j + 1, a + j, b + j + 1, b + j)
  }
  if (closed) return g
  const close = (k, first) => {
    const c = vertex(g, ...pts[k].p, around / 2, g.uv[rows[k] * 2 + 1])
    const s = rows[k]
    for (let j = 0; j < seg; j++) {
      if (first) g.t.push(c, s + j + 1, s + j)
      else g.t.push(c, s + j, s + j + 1)
    }
  }
  close(0, true)
  close(pts.length - 1, false)
  return g
}

/** An ellipsoid at the origin. */
export function ball(rx, ry, rz, { seg = 8, rows: asked = 6 } = {}) {
  const rows = detail < 1 ? Math.max(3, Math.round(asked * (detail + 0.15))) : asked
  const rings = []
  for (let i = 0; i <= rows; i++) {
    const a = -Math.PI / 2 + (i / rows) * Math.PI, c = i === 0 || i === rows ? 0 : Math.cos(a)
    rings.push({ y: ry * Math.sin(a), a: rx * c, b: rz * c })
  }
  return loft(rings, { seg, bottom: false, top: false })
}

/** A box of w x h x d at the origin, with sharp edges. */
export function box(w, h, d) {
  const g = piece()
  const x = w / 2, y = h / 2, z = d / 2
  const faces = [
    [[-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]], [[x, -y, -z], [-x, -y, -z], [-x, y, -z], [x, y, -z]],
    [[x, -y, z], [x, -y, -z], [x, y, -z], [x, y, z]], [[-x, -y, -z], [-x, -y, z], [-x, y, z], [-x, y, -z]],
    [[-x, y, z], [x, y, z], [x, y, -z], [-x, y, -z]], [[-x, -y, -z], [x, -y, -z], [x, -y, z], [-x, -y, z]],
  ]
  for (const f of faces) {
    const s = g.p.length / 3
    f.forEach(([px, py, pz], i) => vertex(g, px, py, pz, i === 1 || i === 2 ? w : 0, i > 1 ? h : 0))
    g.t.push(s, s + 1, s + 2, s, s + 2, s + 3)
  }
  return g
}

/** Ear clipping of a simple polygon [[x, y]...]: triangles of indices, counter-clockwise. */
function earclip(pts) {
  const area = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
  const idx = pts.map((_, i) => i)
  let total = 0
  for (let i = 0; i < pts.length; i++) total += area([0, 0], pts[i], pts[(i + 1) % pts.length])
  if (total < 0) idx.reverse()
  const tris = []
  const inside = (p, a, b, c) => area(a, b, p) >= 0 && area(b, c, p) >= 0 && area(c, a, p) >= 0
  for (let guard = 0; idx.length > 3 && guard < 200; guard++) {
    for (let i = 0; i < idx.length; i++) {
      const a = idx[(i + idx.length - 1) % idx.length], b = idx[i], c = idx[(i + 1) % idx.length]
      if (area(pts[a], pts[b], pts[c]) <= 0) continue
      if (idx.some(p => p !== a && p !== b && p !== c && inside(pts[p], pts[a], pts[b], pts[c]))) continue
      tris.push([a, b, c])
      idx.splice(i, 1)
      break
    }
  }
  if (idx.length === 3) tris.push([...idx])
  return tris
}

/** A flat shape [[x, y]...] given thickness along z. ridge: how far its middle stands out (blades). */
export function prism(shape, depth, { ridge = 0 } = {}) {
  const g = piece()
  const z = depth / 2
  const tris = earclip(shape)
  const ccw = shape.reduce((s, [x, y], i) => { const [nx, ny] = shape[(i + 1) % shape.length]; return s + x * ny - nx * y }, 0) > 0
  const pts = ccw ? shape : [...shape].reverse()
  const face = (dir) => {
    const s = g.p.length / 3
    if (ridge) {
      const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length
      const c = vertex(g, cx, cy, dir * (z + ridge), cx, cy)
      for (const [x, y] of pts) vertex(g, x, y, dir * z, x, y)
      for (let i = 0; i < pts.length; i++) {
        const a = c + 1 + i, b = c + 1 + ((i + 1) % pts.length)
        if (dir > 0) g.t.push(c, a, b)
        else g.t.push(c, b, a)
      }
      return
    }
    for (const [x, y] of shape) vertex(g, x, y, dir * z, x, y)
    for (const [a, b, c] of tris) {
      if (dir > 0) g.t.push(s + a, s + b, s + c)
      else g.t.push(s + a, s + c, s + b)
    }
  }
  face(1)
  face(-1)
  for (let i = 0; i < pts.length; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length]
    const s = g.p.length / 3
    vertex(g, ax, ay, z); vertex(g, ax, ay, -z); vertex(g, bx, by, -z); vertex(g, bx, by, z)
    g.t.push(s, s + 1, s + 2, s, s + 2, s + 3)
  }
  return g
}

/* ── Moving pieces ── (each returns a new piece) */
function mapped(g, fn, flip = false) {
  const p = new Array(g.p.length)
  for (let i = 0; i < g.p.length; i += 3) {
    const q = fn(g.p[i], g.p[i + 1], g.p[i + 2])
    p[i] = q[0]; p[i + 1] = q[1]; p[i + 2] = q[2]
  }
  const t = flip ? g.t.map((v, i) => g.t[i % 3 === 1 ? i + 1 : i % 3 === 2 ? i - 1 : i]) : g.t
  return { p, t, uv: g.uv, seams: g.seams }
}

export const warp = (g, fn) => mapped(g, fn)
export const move = (g, x, y, z) => mapped(g, (a, b, c) => [a + x, b + y, c + z])
export const stretch = (g, sx, sy, sz) => mapped(g, (a, b, c) => [a * sx, b * sy, c * sz], sx * sy * sz < 0)
export const mirrorX = (g) => mapped(g, (a, b, c) => [-a, b, c], true)

/** Turned by `angle` around the axis x, y or z through `pivot`. */
export function turn(g, axis, angle, [px, py, pz] = [0, 0, 0]) {
  const c = Math.cos(angle), s = Math.sin(angle)
  return mapped(g, (x, y, z) => {
    const a = x - px, b = y - py, d = z - pz
    if (axis === 'x') return [px + a, py + b * c - d * s, pz + b * s + d * c]
    if (axis === 'y') return [px + a * c + d * s, py + b, pz - a * s + d * c]
    return [px + a * c - b * s, py + a * s + b * c, pz + d]
  })
}

/** A piece built along +y from the origin, pointed along `dir` and set at `to`. */
export function aim(g, dir, to = [0, 0, 0]) {
  const d = unit(dir), axis = cross([0, 1, 0], d), s = Math.hypot(...axis), c = d[1]
  const k = s < 1e-9 ? [1, 0, 0] : axis.map(v => v / s)
  return mapped(g, (x, y, z) => {
    const v = [x, y, z], kv = cross(k, v), kdv = dot(k, v) * (1 - c)
    return [0, 1, 2].map(i => v[i] * c + kv[i] * (s < 1e-9 ? 0 : s) + k[i] * kdv + to[i])
  })
}

export function merge(...pieces) {
  const g = piece()
  for (const q of pieces) {
    const base = g.p.length / 3
    g.p.push(...q.p)
    g.uv.push(...q.uv)
    g.t.push(...q.t.map(i => i + base))
    g.seams.push(...q.seams.map(group => group.map(i => i + base)))
  }
  return g
}

/** Vertex normals, weighted by the area of the faces, smooth across the seams of the lofts. */
export function normals(g) {
  const n = new Float64Array(g.p.length)
  const p = g.p, t = g.t
  // Plain numbers, no arrays per face: this is most of the time a figure takes to build
  for (let i = 0; i < t.length; i += 3) {
    const a = t[i] * 3, b = t[i + 1] * 3, c = t[i + 2] * 3
    const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2]
    const vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2]
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx
    n[a] += x; n[a + 1] += y; n[a + 2] += z
    n[b] += x; n[b + 1] += y; n[b + 2] += z
    n[c] += x; n[c + 1] += y; n[c + 2] += z
  }
  for (const group of g.seams) {
    for (let k = 0; k < 3; k++) {
      let sum = 0
      for (const v of group) sum += n[v * 3 + k]
      for (const v of group) n[v * 3 + k] = sum
    }
  }
  for (let i = 0; i < n.length; i += 3) {
    const l = Math.hypot(n[i], n[i + 1], n[i + 2])
    if (l > 1e-12) { n[i] /= l; n[i + 1] /= l; n[i + 2] /= l } else { n[i] = 0; n[i + 1] = 1; n[i + 2] = 0 }
  }
  return n
}

/** Normals smoothed over every vertex that shares a place: the ink outline does not split at edges. */
export function smoothNormals(g, n) {
  // Places are keyed by number: a grid of a fifth of a millimetre, well within 2^53
  const groups = new Map()
  const count = g.p.length / 3
  const of = new Int32Array(count)
  const sums = new Float64Array(count * 3)
  for (let v = 0; v < count; v++) {
    const i = v * 3
    const key = ((Math.round(g.p[i] * 5e3) + 16384) * 32768 + Math.round(g.p[i + 1] * 5e3) + 16384) * 32768 + Math.round(g.p[i + 2] * 5e3) + 16384
    let group = groups.get(key)
    if (group === undefined) groups.set(key, (group = groups.size))
    of[v] = group
    sums[group * 3] += n[i]; sums[group * 3 + 1] += n[i + 1]; sums[group * 3 + 2] += n[i + 2]
  }
  const out = new Float64Array(n.length)
  for (let v = 0; v < count; v++) {
    const a = of[v] * 3, l = Math.hypot(sums[a], sums[a + 1], sums[a + 2]) || 1
    out[v * 3] = sums[a] / l; out[v * 3 + 1] = sums[a + 1] / l; out[v * 3 + 2] = sums[a + 2] / l
  }
  return out
}
