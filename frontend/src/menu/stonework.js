/*
 * The dungeon behind the main menu, painted by code: no picture is downloaded, and none repeats. Only
 * numbers in and pixels out, with no page (tests/menu.test.mjs); Masonry.jsx puts it on a canvas, once.
 *
 *   for (const y of painting(scene, pixels)) ...   // a row at a time, so that whoever paints can pause
 *
 * scene: { width, height, seed, torches: [{ x, y }], arch, floor } in texels (each one is TEXEL CSS px).
 *   arch: { x, top, half, spring }: the hall in the middle: its middle, where it begins, half its width, and
 *   the height at which its sides become a curve; floor: the height at which the flagstones begin.
 * Without an arch it is only the wall: that of the side bars and of the whole menu.
 *
 * What is in a wall: courses and blocks of many sizes, each of its own tone; the joint, deep, with the
 * shadow of the block above and a thread of light on the lower edge; a fine grain and large stains; cracks
 * that branch; damp running down from the joints; moss in the low corners; soot over the fires.
 */
export const TEXEL = 2

const { floor, abs, min, max, sqrt, atan2, exp, sin, PI, imul } = Math
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v)
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }

/** The same number, 0 to 1, for the same place, on any machine. */
export function grain(x, y, seed = 0) {
  let h = imul(x | 0, 374761393) ^ imul(y | 0, 668265263) ^ imul(seed | 0, 2147483647 ^ 0x5bd1e995)
  h = imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
function clouds(x, y, seed) {
  const i = floor(x), j = floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v)
  const p = grain(i, j, seed), q = grain(i + 1, j, seed), r = grain(i, j + 1, seed), s = grain(i + 1, j + 1, seed)
  return p + (q - p) * a + (r + (s - r) * a - p - (q - p) * a) * b
}

/** The courses of a wall: how high each is, and where its blocks begin; no two alike. */
export function courses(width, height, seed, size = 1) {
  const rows = []
  for (let y = -floor(grain(1, 2, seed) * 14), n = 0; y < height; n++) {
    const tall = floor((25 + grain(n, 3, seed) ** 1.3 * 27) * size), blocks = []
    for (let x = -floor(grain(n, 7, seed) * 46 * size), k = 0; x < width; k++) {
      const wide = floor((30 + grain(n, k + 11, seed) ** 1.3 * 78) * size)
      blocks.push({ x, wide, tone: grain(n, k, seed + 5), warm: grain(k, n, seed + 9) })
      x += wide
    }
    rows.push({ y, tall, blocks })
    y += tall
  }
  return rows
}

/* For each texel of a course, the block it is in */
function laid(rows, width, height) {
  const rowAt = new Int16Array(height), blockAt = rows.map(({ blocks }) => {
    const at = new Int16Array(width)
    blocks.forEach((block, i) => { for (let x = max(0, block.x); x < min(width, block.x + block.wide); x++) at[x] = i })
    return at
  })
  rows.forEach(({ y, tall }, i) => { for (let j = max(0, y); j < min(height, y + tall); j++) rowAt[j] = i })
  return { rowAt, blockAt }
}

/** Cracks that branch, and the damp under some joints, as what each takes from the light of every texel. */
function wear({ width, height, seed }, rows) {
  const cracks = new Uint8Array(width * height), damp = new Float32Array(width * height)
  const mark = (x, y, v) => { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < width && y < height) cracks[y * width + x] = max(cracks[y * width + x], v) }
  const run = (x, y, way, long, own, depth) => {
    for (let i = 0; i < long; i++) {
      way += (grain(i, own, seed + 21) - 0.5) * 0.95
      x += Math.cos(way); y += sin(way)
      mark(x, y, 2)
      if (depth < 1 && i < long * 0.3) mark(x + 1, y, 1)
      if (depth < 2 && grain(i, own, seed + 23) > 0.93) run(x, y, way + (grain(i, own, seed + 24) > 0.5 ? 0.9 : -0.9), long * 0.45, own * 7 + i, depth + 1)
    }
  }
  rows.forEach((row, n) => row.blocks.forEach((block, k) => {
    const own = n * 131 + k
    if (grain(own, 1, seed + 20) > 0.86) run(block.x + block.wide * grain(own, 2, seed), row.y, PI * (0.25 + 0.5 * grain(own, 3, seed)), 14 + 34 * grain(own, 4, seed), own, 0)
    if (grain(own, 5, seed + 20) < 0.86) return
    const at = floor(block.x + block.wide * grain(own, 6, seed)), wide = 2 + 6 * grain(own, 7, seed), long = 30 + 90 * grain(own, 8, seed)
    for (let j = 0; j < long; j++) for (let i = -9; i <= 9; i++) {
      const x = at + i, y = row.y + row.tall + j
      if (x < 0 || y < 0 || x >= width || y >= height) continue
      const body = clamp(1 - abs(i + 1.6 * sin(j * 0.09 + own)) / (wide * (1 - 0.4 * j / long)))
      damp[y * width + x] = max(damp[y * width + x], smooth(0, 0.6, body) * (1 - j / long) * 0.42)
    }
  }))
  return { cracks, damp }
}

/** Paints a scene into the RGBA of its texels (width × height × 4), yielding after each row. */
export function* painting(scene, out) {
  const { width: W, height: H, seed = 1, torches = [], arch = null, floor: ground = H } = scene
  const walls = courses(W, H, seed), { rowAt, blockAt } = laid(walls, W, H), { cracks, damp } = wear(scene, walls)
  const back = arch && courses(W, H, seed + 50, 0.72), deep = back && laid(back, W, H)

  /* A course of blocks: how light the stone is there, and how warm */
  const stone = { light: 0, warm: 0.5 }
  const block = (rows, { rowAt, blockAt }, x, y, own) => {
    const n = rowAt[y], row = rows[n], b = row.blocks[blockAt[n][x]] || row.blocks[0]
    const worn = (clouds(x * 0.21, y * 0.21, own + 1) - 0.5) * 2.2
    const left = x - b.x + worn, right = b.x + b.wide - 1 - x + worn, up = y - row.y + worn, down = row.y + row.tall - 1 - y + worn
    const near = min(left, right, up, down)
    stone.warm = b.warm
    if (near < 1.1) { stone.light = 0.2 + 0.1 * grain(x, y, own); return }
    let light = 0.7 + 0.56 * b.tone
    light *= 1 - 0.38 * smooth(7, 1, up) - 0.12 * smooth(5, 1, left) - 0.2 * smooth(4, 1, right) // the shadow of the one above
    if (down < 2.3) light *= 1.42 // and the thread of light below
    light *= 0.88 + 0.24 * clouds(x * 0.13, y * 0.17, own + 2) // hewn, not flat
    if (clouds(x * 0.33 + y * 0.1, y * 0.4, own + 3) > 0.83) light *= 0.8 // chips
    stone.light = light
  }

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let light, warm, r0 = 88, g0 = 71, b0 = 61, glow = 0, inside = false
      let dx = 0, ring = -99, turn = 0
      if (arch) {
        // How far from the edge of the opening, out being more; and which stone of the arch it is
        dx = x - arch.x
        const rise = arch.spring - arch.top
        if (y < arch.spring) {
          const up = (arch.spring - y) / rise * arch.half
          ring = sqrt(dx * dx + up * up) - arch.half
          turn = atan2(up, dx)
        } else ring = abs(dx) - arch.half
        inside = ring < 0
      }
      const key = arch && y < arch.spring && abs(turn - PI / 2) < 0.1
      if (arch && y >= ground && (inside || ring < 11)) {
        // Flagstones going away: farther ones smaller, and a fire under some of the joints
        const near = (y - ground) / max(1, H - ground), depth = 1 / (0.16 + near), v = 46 - depth * 2.3, line = floor(v)
        const u = dx * depth * 0.02 + grain(line, 1, seed + 60) * 5, slab = floor(u + 0.34 * (grain(floor(u), line, seed + 61) - 0.5))
        const fu = u - floor(u), fv = v - line, step = depth * 0.02, joint = min(min(fu, 1 - fu) / step, min(fv, 1 - fv) / (depth * depth * 2.3 / (H - ground)))
        const tone = grain(slab, line, seed + 62)
        light = joint < 0.9 ? 0.16 : (0.56 + 0.4 * tone) * (0.72 + 0.5 * clouds(x * 0.11, y * 0.19, seed + 63)) * (joint < 2 ? 1.2 : 1)
        warm = tone
        const lit = clouds(u * 0.55, v * 0.8, seed + 64)
        if (joint < 1.9 && lit > 0.6 && near > 0.06) glow = smooth(0.6, 0.76, lit) * (joint < 0.9 ? 0.85 : 0.28)
        light *= 0.62 + 0.75 * exp(-((dx / (arch.half * 0.75)) ** 2)) * (0.5 + 0.5 * near)
        r0 = 86; g0 = 64; b0 = 53
      } else if (inside || (key && ring < 4)) {
        if (key && ring > -13) {
          // The keystone, larger than the others, with a lozenge cut in it
          const mark = abs(dx) + abs(ring + 4) * 0.8, side = abs(turn - PI / 2)
          light = side > 0.088 || ring < -12 ? 0.2 : mark < 6 && mark > 3.6 ? 0.34 : 1.42 * (ring < -9 ? 1.25 : 1)
          if (mark < 2.4) glow = 0.9
          warm = 0.8
        } else {
          block(back, deep, x, y, seed + 51)
          light = stone.light * 0.42 * (1 - 0.55 * smooth(-26, 0, ring)) // in the shadow of the arch
          warm = stone.warm
          const low = clamp((y - arch.top) / (ground - arch.top))
          light *= 0.75 + 1.05 * exp(-((dx / (arch.half * 0.62)) ** 2) - ((low - 0.72) / 0.42) ** 2)
        }
        // The portcullis, drawn halfway up: bars, their rivets, rust, and a point at the end of each
        if (y < ground) {
          const end = arch.top + (ground - arch.top) * 0.36, gap = 17, bar = ((dx + gap * 50 + gap / 2) % gap) - gap / 2, tip = abs(bar) < 2.2 * clamp((end + 8 - y) / 8)
          const cross = (y - arch.top + 6) % 21 - 10, across = y < end && abs(cross) < 1.8
          if ((tip || across) && !(key && ring > -13)) {
            const rust = clouds(x * 0.24, y * 0.11, seed + 70), bump = tip && across
            light = tip ? 0.62 - 0.2 * abs(bar + 0.8) : 0.5 - 0.16 * cross
            if (bump) light += abs(bar) + abs(cross) < 1.6 ? 0.5 : 0.08
            r0 = 74 + 44 * smooth(0.55, 0.8, rust); g0 = 66 + 4 * rust; b0 = 63 - 18 * smooth(0.55, 0.8, rust)
            light *= 0.85; warm = 0.5
          }
        }
      } else if (arch && ring < 15) {
        // The ring of the arch: stones in a wedge, and their like down the sides
        const wedge = y < arch.spring ? turn / 0.2 : (y - arch.spring) / 24 + 40, one = floor(wedge), part = wedge - one
        const joint = min(part, 1 - part) * (y < arch.spring ? 0.2 * (arch.half + ring) : 24), tone = grain(one, 2, seed + 80)
        light = joint < 1 || ring < 1 || ring > 13.6 ? 0.2 : (0.95 + 0.34 * tone) * (0.86 + 0.3 * clouds(x * 0.16, y * 0.16, seed + 81))
        if (ring >= 1 && ring < 2.6) light *= 1.35
        if (ring > 9 && ring < 10.2) light *= 0.62 // a groove runs round it
        warm = 0.65
      } else {
        block(walls, { rowAt, blockAt }, x, y, seed)
        light = stone.light
        warm = stone.warm
        const at = y * W + x, crack = cracks[at]
        if (crack) light *= crack === 2 ? 0.34 : 0.6
        else if (y && cracks[at - W] === 2) light *= 1.24
        light *= 1 - damp[at]
        if (damp[at] > 0.16) { r0 -= 14; g0 -= 6 }
        // Moss, only low and in the corners
        const corner = smooth(0.78, 1, y / H) * smooth(0.2, 0.02, min(x, W - x) / W)
        if (corner > 0 && clouds(x * 0.09, y * 0.09, seed + 30) * 0.7 + grain(x, y, seed) * 0.3 < corner * 0.72) { r0 = 50; g0 = 56; b0 = 36; light *= 0.85 }
      }
      // Two sizes of grain: the pores of the stone, and its stains
      light *= 0.91 + 0.18 * grain(x, y, seed + 90)
      light *= 0.74 + 0.52 * (clouds(x * 0.018, y * 0.022, seed + 91) * 0.7 + clouds(x * 0.05, y * 0.05, seed + 92) * 0.3)
      let fire = 0
      for (const torch of torches) {
        const tx = (x - torch.x) / 118, ty = (y - torch.y) / 118, sx = (x - torch.x) / (9 + max(0, torch.y - y) * 0.13), over = (torch.y - y) / 78
        fire += exp(-(tx * tx + ty * ty) * 1.5)
        if (over > 0) light *= 1 - 0.6 * exp(-sx * sx) * smooth(1, 0, over) * smooth(0, 0.16, over) // the soot over it
      }
      fire = min(1.1, fire)
      const i = (y * W + x) * 4, much = light * (0.8 + 0.72 * fire), tint = (warm - 0.5) * 16
      out[i] = r0 * much * (1 + 0.2 * fire) + tint + glow * 205
      out[i + 1] = g0 * much * (1 + 0.04 * fire) + tint * 0.4 + glow * 74
      out[i + 2] = b0 * much * (1 - 0.12 * fire) + glow * 18
      out[i + 3] = 255
    }
    yield y
  }
}
