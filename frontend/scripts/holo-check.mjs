/*
 * Builds every figure of the roster (cards and heroes, both levels of detail) and checks each one:
 * the body is mirrored (what is not is marked as a prop) unless it is sculpted from its drawing, which
 * is not symmetric; a sculpted one has its picture, of the size its shapes expect; the feet stand on
 * y = 0 and nothing goes through the floor (what floats stays clear of it), height and width, the
 * triangle ceiling, ramps and bones that exist, numbers that are numbers, and triangles wound the way
 * their normals face. Prints a table; exit code 1 if any figure fails.
 *
 *   node scripts/holo-check.mjs            every figure
 *   node scripts/holo-check.mjs p1_010     only the ones asked
 */
import { existsSync, readFileSync } from 'node:fs'
import { load } from '../tests/bundle.mjs'

const model = await load(`
export { buildBody } from './holograms/model/build.js'
export { ORDER } from './holograms/model/roster.js'
export { BONE, BONES, armPose } from './holograms/model/rig.js'
export { SCULPT } from './holograms/model/sculpted.js'
export { RAMP_NAMES } from './holograms/model/palette.js'
export { ROSTER } from './holograms/model/roster.js'
`)
const { buildBody, ORDER, ROSTER, BONE, BONES, RAMP_NAMES, armPose, SCULPT } = model

/* The size of a sculpted figure's picture, from the header of its lossless WebP */
function pictureOf(key) {
  const file = new URL(`../public/holo/sculpt/${key}.webp`, import.meta.url)
  if (!existsSync(file)) return null
  const webp = readFileSync(file)
  const bits = webp.readUInt32LE(21)
  return { w: (bits & 0x3fff) + 1, h: ((bits >>> 14) & 0x3fff) + 1, bytes: webp.length }
}

/* Triangles without the ink: cards on the board, heroes and previews. A figure of two bodies (a rider
   on a horse, twins) may have nearly half as many more */
const CEILING = { card: { 0: 7000, 1: 2500 }, hero: { 0: 7000, 1: 3200 } }
const TWO_BODIES = 1.45
const BODY_WIDTH = 0.81
const LEGS = new Set([BONE.thighL, BONE.shinL, BONE.thighR, BONE.shinR])
const ARMS = new Set([BONE.armL, BONE.foreL, BONE.armR, BONE.foreR])
const WINGS = new Set([BONE.wingL, BONE.wingR])

/* Every body vertex that is not a prop has its mirror image within 1e-3 */
function asymmetric(b) {
  const cell = (v) => Math.round(v / 2e-3)
  const seen = new Map()
  const list = []
  for (let v = 0; v < b.surface; v++) {
    if (b.prop[v]) continue
    const p = [b.position[v * 3], b.position[v * 3 + 1], b.position[v * 3 + 2]]
    list.push([v, p])
    const key = `${cell(p[0])},${cell(p[1])},${cell(p[2])}`
    if (!seen.has(key)) seen.set(key, [])
    seen.get(key).push(p)
  }
  let bad = 0, first = null
  for (const [v, [x, y, z]] of list) {
    let found = false
    for (let i = -1; i <= 1 && !found; i++) for (let j = -1; j <= 1 && !found; j++) for (let k = -1; k <= 1 && !found; k++) {
      for (const q of seen.get(`${cell(-x) + i},${cell(y) + j},${cell(z) + k}`) || []) if (Math.abs(q[0] + x) <= 1e-3 && Math.abs(q[1] - y) <= 1e-3 && Math.abs(q[2] - z) <= 1e-3) { found = true; break }
    }
    if (!found) { bad++; first ||= `bone ${b.data[v * 4]} at ${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)}` }
  }
  return bad ? `${bad} unmirrored vertices (${first})` : null
}

/* The figure as it stands: the arms at rest, about its own shoulders */
function posed(b) {
  const [sx, shoulder, ex, ey] = b.shoulder.map(x => x / b.size)
  const d = { sx, shoulder, ex, ey }
  const out = []
  for (let v = 0; v < b.surface; v++) {
    const bone = b.data[v * 4]
    if (bone === BONE.base) continue
    let p = [b.position[v * 3] / b.size, b.position[v * 3 + 1] / b.size, b.position[v * 3 + 2] / b.size]
    if (ARMS.has(bone)) {
      const side = bone === BONE.armR || bone === BONE.foreR ? 1 : -1
      p = armPose(p, side, bone === BONE.foreL || bone === BONE.foreR, d, side > 0 ? b.rest.r : b.rest.l)
    }
    out.push([p[0] * b.size, p[1] * b.size, p[2] * b.size, bone, b.prop[v]])
  }
  return out
}

function check(key, lod) {
  const errors = []
  const t0 = performance.now()
  let b
  try { b = buildBody(key, lod) } catch (e) { return { errors: [e.stack?.split('\n').slice(0, 3).join(' | ') || String(e)] } }
  const ms = performance.now() - t0
  const hero = key.startsWith('hero-')
  for (const [name, list] of [['position', b.position], ['normal', b.normal], ['uv', b.uv], ['data', b.data]]) {
    if (!list.every(Number.isFinite)) errors.push(`${name} has NaN`)
  }
  for (let v = 0; v < b.data.length / 4; v++) {
    const bone = b.data[v * 4], ramp = b.data[v * 4 + 1]
    if (bone < 0 || bone >= BONES || !Number.isInteger(bone)) { errors.push(`bone ${bone}`); break }
    if (ramp < 0 || ramp >= RAMP_NAMES.length) { errors.push(`ramp ${ramp}`); break }
  }
  if (b.art) {
    const picture = pictureOf(b.art), [w, h] = SCULPT[b.art].a
    if (!picture) errors.push('no picture (npm run holo-art)')
    else if (picture.w !== w || picture.h !== h) errors.push(`picture ${picture.w}x${picture.h}, shapes expect ${w}x${h}`)
  } else {
    const asym = asymmetric(b)
    if (asym) errors.push(asym)
  }
  const all = posed(b)
  let lowest = Infinity, floor = Infinity, x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, half = 0
  for (const [x, y, z, bone, prop] of all) {
    // (a serpent stands on its coils)
    if (LEGS.has(bone) || ARMS.has(bone) || bone === BONE.torso || bone === BONE.hem || bone === BONE.tail) lowest = Math.min(lowest, y)
    floor = Math.min(floor, y)
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z)
    if (!prop && !WINGS.has(bone)) half = Math.max(half, Math.abs(x))
  }
  // Something of the body reaches the ground, unless it floats (and then nothing of it does)
  if (b.float) { if (lowest + b.float * 0.8 < 0.02) errors.push(`floats too low: ${(lowest + b.float * 0.8).toFixed(3)}`) }
  else if (Math.abs(lowest) > 0.008) errors.push(`stands at ${lowest.toFixed(3)}`)
  if (floor < -0.02) errors.push(`goes into the floor: ${floor.toFixed(3)}`)
  const width = x1 - x0
  // The stage frames by these: the body itself within 0.8, what it holds a little beyond
  if (half * 2 > BODY_WIDTH) errors.push(`body too wide: ${(half * 2).toFixed(2)}`)
  if (width > 0.95) errors.push(`too wide: ${width.toFixed(2)}`)
  // A creature drawn low (a spider, a moth) may be: the stage frames each by its own height
  if (b.height < (hero ? 1.15 : ROSTER[key].beast ? 0.8 : 0.95) || b.height > 1.62) errors.push(`height ${b.height.toFixed(2)}`)
  const ceiling = CEILING[hero ? 'hero' : 'card'][lod] * (ROSTER[key].rider || ROSTER[key].twin ? TWO_BODIES : 1)
  if (b.triangles > ceiling) errors.push(`${b.triangles} triangles > ${ceiling}`)
  // Each triangle of the surface faces where its normals do
  let turned = 0, faces = 0
  const p = b.position, n = b.normal
  for (let i = 0; i < b.triangles * 3; i += 3) {
    const [a, c, d] = [b.index[i], b.index[i + 1], b.index[i + 2]]
    const u = [0, 1, 2].map(j => p[c * 3 + j] - p[a * 3 + j]), v = [0, 1, 2].map(j => p[d * 3 + j] - p[a * 3 + j])
    const f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    const m = [0, 1, 2].map(j => n[a * 3 + j] + n[c * 3 + j] + n[d * 3 + j])
    const dot = f[0] * m[0] + f[1] * m[1] + f[2] * m[2]
    faces++
    if (dot < 0) turned++
  }
  if (b.skin.data.length !== b.skin.width * b.skin.height * 4 || b.skin.height > 1024) errors.push(`pixel art ${b.skin.width}x${b.skin.height}`)
  if (turned / faces > 0.01) errors.push(`${turned} of ${faces} triangles face away from their normals`)
  return { errors, tris: b.triangles, height: b.height, width, body: half * 2, depth: z1 - z0, verts: b.position.length / 3, skin: b.skin.data.length / 1024, ms }
}

const asked = process.argv.slice(2)
const keys = asked.length ? asked : ORDER
// The first builds run on a cold engine: timed apart, so the table shows the running cost
const t0 = performance.now()
buildBody(keys[0], 0)
const cold = performance.now() - t0
for (const lod of [0, 1]) for (const key of keys.slice(0, 24)) buildBody(key, lod)
const rows = []
let failed = 0
for (const key of keys) {
  const full = check(key, 0), board = check(key, 1)
  const errors = [...full.errors.map(e => `lod0: ${e}`), ...board.errors.map(e => `lod1: ${e}`)]
  if (errors.length) failed++
  rows.push({ key, full, board, errors })
}

const pad = (s, n) => String(s).padEnd(n)
const num = (v, n, d = 0) => String(v === undefined ? '-' : v.toFixed(d)).padStart(n)
console.log(`${pad('figure', 26)}${'lod0'.padStart(6)}${'lod1'.padStart(6)}${'verts1'.padStart(8)}${'height'.padStart(8)}${'width'.padStart(7)}${'body'.padStart(6)}${'depth'.padStart(7)}${'ms0'.padStart(6)}${'ms1'.padStart(6)}  result`)
for (const { key, full, board, errors } of rows) {
  console.log(`${pad(key, 26)}${num(full.tris, 6)}${num(board.tris, 6)}${num(board.verts, 8)}${num(full.height, 8, 2)}${num(full.width, 7, 2)}${num(full.body, 6, 2)}${num(full.depth, 7, 2)}${num(full.ms, 6, 1)}${num(board.ms, 6, 1)}  ${errors.length ? 'FAIL' : 'ok'}`)
  for (const e of errors) console.log(`    ${e}`)
}
const max = (list) => Math.max(0, ...list.filter(Number.isFinite))
const pictures = keys.filter(k => SCULPT[k]).map(k => pictureOf(k)?.bytes ?? 0)
console.log(`${pictures.length} sculpted from their drawings: pictures ${(pictures.reduce((a, b) => a + b, 0) / 1024).toFixed(0)} KB in all, the largest ${(max(pictures) / 1024).toFixed(0)} KB`)
console.log(`\n${keys.length} figures, ${failed} failing. Largest: lod0 ${max(rows.map(r => r.full.tris))}, lod1 ${max(rows.map(r => r.board.tris))} triangles. `
  + `Slowest build: ${max(rows.map(r => r.full.ms)).toFixed(1)} ms (lod0), ${max(rows.map(r => r.board.ms)).toFixed(1)} ms (lod1); the first one, cold, ${cold.toFixed(1)} ms. Largest pixel art: ${max(rows.map(r => r.full.skin))} (lod0), ${max(rows.map(r => r.board.skin))} (lod1) KB.`)
process.exit(failed ? 1 : 0)
