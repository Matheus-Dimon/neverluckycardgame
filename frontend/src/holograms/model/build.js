/*
 * Builds a figure from its roster line: the parts (bodies.js) put together over the skeleton
 * (rig.js), the ink outline (the same surface turned inside out, pushed out by the shader), the
 * points it breaks into and the place of its face in the atlas. Plain arrays and no three.js:
 * material.js wraps them for the GPU and scripts/holo-check.mjs runs them in Node.
 */
import { BEASTS } from './beasts.js'
import { compose } from './bodies.js'
import { FACE, paintFace } from './face.js'
import { TEXELS, paintAtlas } from './paint.js'
import { mirrorX, normals, setDetail, smoothNormals } from './loft.js'
import { MAT, RAMP_NAMES, rampColor, rampIndex, rampPixels } from './palette.js'
import { plinth } from './parts.js'
import { artImage, sculptBody, sculptedFigure } from './sculpt.js'
import { BONE, armPose, mirrorBone, proportions } from './rig.js'
import { ORDER, ROSTER } from './roster.js'

const SHATTER = 420
/* How finely the figures on the board are cut, against the heroes and the previews */
const COARSE = 0.6
/* What stands a little smaller, or larger, than its proportions already say */
const SIZES = { kid: 0.92, goblin: 0.92, big: 1.03 }
/* What is swung in a blow: the arm that holds it is the one that strikes */
const WEAPONS = new Set(['sword', 'greatsword', 'dagger', 'spear', 'halberd', 'pitchfork', 'trident', 'lance', 'staff', 'mace', 'axe',
  'hammer', 'bigBone', 'crozier', 'harp', 'claws', 'stick', 'shovel', 'sling', 'scepter', 'flame', 'orb', 'bolts', 'duster'])

const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const ARMS = new Set([BONE.armL, BONE.foreL, BONE.armR, BONE.foreR])

class Model {
  constructor(d, fine) {
    this.d = d
    this.fine = fine
    // One chart of the figure's pixel art per piece (paint.js); the face's is shared
    this.charts = []
    this.faceChart = null
    // Upright limbs keep a clean silhouette with fewer sides; the board scales these down again
    this.seg = fine ? { torso: 18, head: 18, limb: 8, small: 6 } : { torso: 20, head: 18, limb: 10, small: 8 }
    this.size = 1
    this.faces = [] // the surfaces, then the outlines: written out at the end, in one go
    this.ink = []
    this.verts = 0
    this.corners = 0
    // For a figure built in a part of another (a rider, a woman on a spider): (piece, bone) => both
    this.frame = null
    this.worn = 0 // of the pieces being added: 1, seen only with the sword drawn; -1, only with it put away (material.js, uDrawn)
    // What a creature says of its own skeleton, over what the proportions say (beasts.js)
    this.rig = {}
  }

  /** Where a point of the front of the head falls on the face (face.js), 0 to 1 both ways. */
  faceUV(x, y) {
    const d = this.d
    const u = Math.max(0.02, Math.min(0.98, x / (2 * d.hw) + 0.5))
    const v = Math.max(0.02, Math.min(0.98, (y - (d.head - d.hh)) / (2 * d.hh)))
    return [u, v]
  }

  /**
   * A piece of the figure. ramp: its colours; mat: its grain (palette.js); shade: baked darkness (or
   * a function of the place); two: it is seen from both sides (inner: how much darker within, lining:
   * another ramp within); line: the weight of its outline (0: none); mirror: a copy on the other side.
   */
  add(g, o = {}) {
    const bone = o.bone ?? BONE.torso
    this.piece(g, o, bone)
    if (o.mirror) this.piece(mirrorX(g), o, mirrorBone(bone))
  }

  piece(g, { ramp, mat = MAT.plain, shade = 1, line = 1, two = false, inner = 0.6, lining, prop = false, paint }, bone) {
    if (this.frame) {
      const framed = this.frame(g, bone)
      g = framed.g
      bone = framed.bone
      prop ||= !!framed.prop
    }
    const n = normals(g)
    const row = rampIndex(ramp)
    const tris = solidTriangles(g)
    const side = { g, tris, n, bone, row, mat, shade, inner: 1, prop, worn: this.worn, back: false, chart: this.chart(g, mat, bone, prop, paint) }
    this.keep(this.faces, side)
    if (two) this.keep(this.faces, { ...side, row: lining ? rampIndex(lining) : row, inner, back: true })
    if (line > 0) this.keep(this.ink, { g, tris, n: smoothNormals(g, n), bone, row, line, prop, worn: this.worn, art: mat === MAT.art })
  }

  /* The place of a piece in the figure's atlas; the plinth's runes keep their own coordinates */
  chart(g, mat, bone, prop, paint) {
    if (mat === MAT.rune || mat === MAT.art) return null // their own coordinates
    if (mat === MAT.face) {
      if (!this.faceChart) this.charts.push((this.faceChart = { size: [FACE, FACE], umin: 0, vmin: 0, uw: 1, vh: 1 }))
      return this.faceChart
    }
    let umin = Infinity, umax = -Infinity, vmin = Infinity, vmax = -Infinity, ymin = Infinity, ymax = -Infinity, xmax = 0
    for (let i = 0; i < g.uv.length; i += 2) {
      umin = Math.min(umin, g.uv[i]); umax = Math.max(umax, g.uv[i]); vmin = Math.min(vmin, g.uv[i + 1]); vmax = Math.max(vmax, g.uv[i + 1])
    }
    for (let i = 0; i < g.p.length; i += 3) { ymin = Math.min(ymin, g.p[i + 1]); ymax = Math.max(ymax, g.p[i + 1]); xmax = Math.max(xmax, Math.abs(g.p[i])) }
    const chart = { umin, vmin, uw: umax - umin, vh: vmax - vmin, mat, bone, prop, paint, wraps: g.seams.length > 0, box: { bottom: ymin, top: ymax, tall: ymax - ymin, wide: xmax * 2 } }
    this.charts.push(chart)
    return chart
  }

  keep(list, part) {
    list.push(part)
    this.verts += part.g.p.length / 3
    this.corners += part.tris.length
  }

  /* Every part into the arrays the GPU takes: the surface, then the ink turned inside out */
  write(skin) {
    const count = this.verts
    const position = new Float32Array(count * 3), normal = new Float32Array(count * 3), uv = new Float32Array(count * 2)
    const data = new Float32Array(count * 4) // bone, ramp, material (-1: the ink), baked shade (the ink: its weight)
    const prop = new Uint8Array(count) // 1 for what is not part of the symmetric body
    const index = count > 65535 ? new Uint32Array(this.corners) : new Uint16Array(this.corners)
    let v = 0, c = 0
    const put = (part, sign, material, value) => {
      const { g, n, bone, row, chart } = part
      const base = v
      for (let i = 0; i < g.p.length / 3; i++, v++) {
        for (let k = 0; k < 3; k++) { position[v * 3 + k] = g.p[i * 3 + k]; normal[v * 3 + k] = sign * n[i * 3 + k] }
        if (chart && material >= 0) {
          // From the piece's own coordinates to its chart's texel centres
          const { rect } = chart
          uv[v * 2] = (rect.x + 0.5 + ((g.uv[i * 2] - chart.umin) / (chart.uw || 1)) * (rect.w - 1)) / skin.width
          uv[v * 2 + 1] = (rect.y + 0.5 + ((g.uv[i * 2 + 1] - chart.vmin) / (chart.vh || 1)) * (rect.h - 1)) / skin.height
        } else { uv[v * 2] = g.uv[i * 2]; uv[v * 2 + 1] = g.uv[i * 2 + 1] }
        data[v * 4] = bone + part.worn * 0.25; data[v * 4 + 1] = row; data[v * 4 + 2] = material; data[v * 4 + 3] = value(i)
        prop[v] = part.prop ? 1 : 0
      }
      return base
    }
    const corners = (tris, base, back) => {
      for (let i = 0; i < tris.length; i += 3, c += 3) {
        index[c] = base + tris[i]
        index[c + 1] = base + tris[i + (back ? 2 : 1)]
        index[c + 2] = base + tris[i + (back ? 1 : 2)]
      }
    }
    for (const part of this.faces) {
      const { g, bone, shade, inner } = part
      // Darker towards the feet, lighter at the chest and the face
      const value = (i) => {
        const x = g.p[i * 3], y = g.p[i * 3 + 1], z = g.p[i * 3 + 2]
        const bake = typeof shade === 'function' ? shade(x, y, z) : shade
        return bake * inner * (bone === BONE.base ? 1 : 0.76 + 0.24 * smooth(0.02, this.d.chest, y))
      }
      corners(part.tris, put(part, part.back ? -1 : 1, part.mat, value), part.back)
    }
    const surface = v, surfaceIndex = c
    // -2: the ink of a sculpted part, cut where its picture is (material.js)
    for (const part of this.ink) corners(part.tris, put(part, 1, part.art ? -2 : -1, () => part.line), true)
    return { position, normal, uv, data, prop, index, surface, surfaceIndex }
  }

  finish(pose, spec) {
    const d = this.d, k = this.size, rig = this.rig
    if (this.faceChart) this.faceChart.pixels = paintFace(spec.face)
    const skin = paintAtlas(this.charts, { d, density: TEXELS[this.fine ? 'fine' : 'coarse'], fine: this.fine, seed: this.seed, deco: spec.deco ?? [] })
    const { position, normal, uv, data, prop, index, surface, surfaceIndex } = this.write(skin)
    const main = spec.right?.item && WEAPONS.has(spec.right.item) ? 'right'
      : spec.left?.item && WEAPONS.has(spec.left.item) ? 'left' : 'right'
    // How free each arm is to move; the arm with the weapon is the stronger one (body.js strikes with it)
    const joints = { left: pose ? pose.l.free : 0, right: pose ? pose.r.free : 0 }
    joints[main] = Math.max(joints.left, joints.right)
    if (main === 'left') joints.right = joints.left - 0.01
    const rest = { l: pose ? pose.l.angles : [0, 0, 0], r: pose ? pose.r.angles : [0, 0, 0] }
    const shatter = pose ? this.shatter(position, data, index.subarray(0, surfaceIndex), rest, k) : []
    // The height the stage frames it by: the head and its hat, not what it holds up
    let top = d.top
    for (let v = 0; v < surface; v++) if (data[v * 4] === BONE.head) top = Math.max(top, position[v * 3 + 1])
    top = rig.top ?? Math.min(top, d.top + 0.16)
    const scaled = (list) => list.map(v => v * k)
    if (k !== 1) for (let v = 0; v < position.length / 3; v++) if (data[v * 4] !== BONE.base) for (let j = 0; j < 3; j++) position[v * 3 + j] *= k
    return {
      position, normal, uv, data, index, prop, surface, skin, triangles: surfaceIndex / 3,
      height: top * k, hip: (rig.hip ?? d.hip) * k, size: k, joints, rest, shatter,
      shoulder: scaled(rig.shoulder ?? [d.sx, d.shoulder, d.ex, d.ey]),
      thigh: scaled(rig.thigh ?? [d.lx, d.knee, d.hip - d.knee, d.ankle]),
      neck: (rig.neck ?? d.chin) * k,
      // Where the arms (x) and the legs (y) turn, front to back: a creature on all fours has them apart
      pivot: scaled(rig.pivot ?? [0, 0]),
      // What stands on no legs bobs over its pedestal; a creature may stand turned to show its flank
      float: (rig.float ?? 0) * k,
      yaw: rig.yaw ?? 0,
    }
  }

  /* Points over the surface, by area, with the colour there: what the figure breaks into when it dies */
  shatter(pos, data, index, rest, k) {
    const tris = [], areas = []
    let total = 0
    for (let i = 0; i < index.length; i += 3) {
      const a = index[i] * 3, b = index[i + 1] * 3, c = index[i + 2] * 3
      if (data[index[i] * 4] === BONE.base) continue
      const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2]
      const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2]
      total += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2
      tris.push(i)
      areas.push(total)
    }
    const out = []
    let t = 0
    for (let s = 0; s < SHATTER; s++) {
      const at = ((s + 0.5) / SHATTER) * total
      while (t < areas.length - 1 && areas[t] < at) t++
      const a = index[tris[t]], b = index[tris[t] + 1], c = index[tris[t] + 2]
      let p = (s * 0.754877669) % 1, q = (s * 0.569840296) % 1
      if (p + q > 1) { p = 1 - p; q = 1 - q }
      let point = [0, 1, 2].map(j => pos[a * 3 + j] * (1 - p - q) + pos[b * 3 + j] * p + pos[c * 3 + j] * q)
      const bone = Math.round(data[a * 4])
      if (ARMS.has(bone)) {
        const side = bone === BONE.armR || bone === BONE.foreR ? 1 : -1
        point = armPose(point, side, bone === BONE.foreR || bone === BONE.foreL, this.d, side > 0 ? rest.r : rest.l)
      }
      const color = rampColor(RAMP_NAMES[data[a * 4 + 1]], data[a * 4 + 2] === MAT.glow || data[a * 4 + 2] === MAT.pulse ? 5 : 4)
      out.push([point[0] * k, point[1] * k, point[2] * k, color[0] / 255, color[1] / 255, color[2] / 255])
    }
    return out
  }
}

/* The triangles of a piece, without those that close to nothing at a point */
function solidTriangles(g) {
  const p = g.p, out = []
  for (let i = 0; i < g.t.length; i += 3) {
    const a = g.t[i] * 3, b = g.t[i + 1] * 3, c = g.t[i + 2] * 3
    const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2]
    const vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2]
    if (Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) >= 1e-9) out.push(g.t[i], g.t[i + 1], g.t[i + 2])
  }
  return out
}

/** The roster's key for a card (or a hero's "card"). One it does not know gets the side's recruit. */
export function specOf(card) {
  if (!card) return null
  if (card.hero) return ROSTER[`hero-${card.portrait}`] ? `hero-${card.portrait}` : 'hero-guerreiro'
  const key = card.standIn ? (card.voice === 'bones' ? 'p2_t01' : 'p1_t01') : String(card.id).slice(0, 6)
  if (ROSTER[key]) return key
  return key.startsWith('p2') ? 'p2_t01' : 'p1_t01'
}

/**
 * The figure of a roster line. lod 0: heroes and big previews; 1: the board. arms: what a sculpted
 * one has in its hands over what its picture shows (engine/stances.js).
 */
export function buildBody(key, lod = 0, arms = null) {
  const spec = ROSTER[key]
  if (!spec) return null
  const hero = key.startsWith('hero-')
  setDetail(lod ? COARSE : 1)
  try {
    const m = new Model(proportions(spec.build, hero), !lod)
    m.seed = ORDER.indexOf(key) * 1009 + 17
    m.size = spec.size ?? SIZES[spec.build] ?? 1
    let pose
    const art = sculptedFigure(key)
    if (art) {
      m.size = 1 // drawn at its size
      artImage(key) // its picture starts loading now
      pose = sculptBody(m, art, lod, hero, arms)
      plinth(m)
    } else if (spec.beast) {
      pose = BEASTS[spec.beast](m, spec, hero)
      plinth(m)
    } else pose = compose(m, spec, hero)
    const gait = m.rig.gait ?? (spec.arch === 'robed' ? 'robe' : spec.tail ? 'tailed' : 'legs')
    return { ...m.finish(pose, spec), hero, gait, art: art ? key : null, dye: (art && arms?.dye) || null }
  } finally {
    setDetail(1)
  }
}

/** The texture all the figures share (material.js); each also carries its own pixel art (skin). */
export const texturePixels = () => ({ ramps: rampPixels() })
