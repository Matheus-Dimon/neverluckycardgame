import { any, blob, both, but, ell, noise, poly, ramp, stroke } from './engine.mjs'
import { C } from './card-kit.mjs'

/*
 * The small ones who watch the spells. Each is drawn from the ground point under it (x, y), at
 * scale s, turned to d (1: to the right). About 12 units tall at scale 1.
 */
const RAT = ramp('#0c0a10', '#221d27', '#3b3440', '#58505a', '#7c727a', '#a89c9e')
const PINK = ramp('#1a0a10', '#4a1f28', '#7a3a40', '#a85a58', '#cf8a7c')
const TOAD = ramp('#070d07', '#142412', '#28431c', '#456628', '#6c8c38', '#9ab452', '#ccd880')
const WHITE = ramp('#14141c', '#3a3c48', '#6a6c76', '#9c9c9e', '#cac8bc', '#ece8d8', '#fffbee')
const INK = '#08060a'

const frame = (x, y, s, d) => {
  const P = (dx, dy) => [x + dx * s * d, y + dy * s]
  return {
    P,
    E: (dx, dy, rx, ry) => ell(x + dx * s * d, y + dy * s, rx * s, ry * s),
    S: (points) => stroke(points.map(([a, b, r]) => [...P(a, b), r * s])),
    B: (points) => blob(points.map(([a, b]) => P(a, b))),
    G: (points) => poly(points.map(([a, b]) => P(a, b))),
  }
}
/** A shining eye: a black bead with a speck of light, or a wide white one with a pupil. */
export function bead(p, x, y, r = 1, { white = false, look = [0, 0] } = {}) {
  if (white) return p.paint(ell(x, y, r + 0.5, r + 0.5), INK).paint(ell(x, y, r, r), '#f4f0dc').paint(ell(x + look[0], y + look[1], r * 0.45, r * 0.5), INK)
  p.paint(ell(x, y, r, r), INK)
  return p.speck(x - r * 0.5, y - r * 0.5, '#f4f0dc')
}

/** A rat, on all fours or sitting up. */
export function rat(p, x, y, { s = 1, d = 1, up = false, colors = RAT } = {}) {
  const { P, E, S } = frame(x, y, s, d)
  p.add({ shape: S([[-4, -1.6, 0.9], [-9, -0.4, 0.75], [-11.4, -2.4, 0.55], [-10, -5, 0.4]]), colors: PINK, round: 1, light: 0.06, shadow: 0.3 })
  if (up) {
    p.add({ shape: E(-1.6, -4, 4, 4.4), colors, round: 4 * s, drop: [1, 2] })
    p.add({ shape: E(0.4, -7.6, 2.8, 4), colors, round: 3 * s, light: 0.03 })
    p.add({ shape: any(S([[0.6, -11.4, 2.6], [5.4, -9.8, 0.7]]), E(0.6, -11.6, 2.8, 2.7)), colors, round: 2.6 * s, light: 0.06 })
  } else {
    p.add({ shape: E(-1.4, -3.8, 5.2, 3.8), colors, round: 4 * s, drop: [1, 2] })
    p.add({ shape: any(E(3.4, -4.8, 2.9, 2.7), S([[3.4, -4.8, 2.5], [8, -3.6, 0.7]])), colors, round: 2.6 * s, light: 0.06 })
  }
  const [hx, hy] = up ? [0.6, -11.6] : [3.4, -4.8]
  p.add({ shape: E(hx - 1.2, hy - 2.8, 1.9, 2), colors, round: 2 * s, light: 0.1 })
  p.paint(E(hx - 1.1, hy - 2.7, 0.9, 1), '#a85a58')
  bead(p, ...P(hx + 1.6, hy - 0.8), 0.85 * s)
  p.paint(E(hx + (up ? 4.8 : 4.6), hy + (up ? 1.8 : 1.2), 0.8, 0.7), '#cf8a7c')
  p.hair([P(hx + 3, hy + 1), P(hx + 6.4, hy + 0.2)], '#a89c9e').hair([P(hx + 3, hy + 1.6), P(hx + 6, hy + 2.6)], '#a89c9e')
  for (const [a, b] of up ? [[2.6, -6.6], [2.2, -0.8]] : [[2.6, -0.7], [-3.4, -0.7]]) p.add({ shape: E(a, b, 1.3, 0.9), colors: PINK, round: 1, light: 0.12, shadow: 0.3 })
  return p
}

/** A sitting cat seen from the front. puffed: every hair on end; cross: eyes that meet. */
export function cat(p, x, y, { s = 1, d = 1, colors = C.black, puffed = false, cross = false, eye = '#e8c040' } = {}) {
  const { P, E, S, B, G } = frame(x, y, s, d)
  const spikes = (cx, cy, rx, ry, n, seed) => G(Array.from({ length: n * 2 }, (_, i) => {
    const a = (i / (n * 2)) * Math.PI * 2, k = i % 2 ? 1 : puffed ? 1.34 + noise(i, seed, 3) * 0.2 : 1.06
    return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]
  }))
  p.add({ shape: S([[3, -1.4, 1.2], [7.6, -2.4, puffed ? 2.4 : 1.3], [8.4, -7, puffed ? 2.6 : 1.1], [7, -10.4, puffed ? 1.6 : 0.8]]), colors, round: 2, light: 0.12 })
  p.add({ shape: any(B([[-5, 0], [-4.4, -6], [-2, -9.6], [2, -9.6], [4.4, -6], [5, 0]]), puffed ? spikes(0, -4.8, 4.8, 4.6, 9, 4) : E(0, -2.4, 5, 2.6)), colors, round: 4 * s, light: 0.04, drop: [1, 2] })
  p.add({ shape: any(E(0, -12, 4.6, 3.9), puffed ? spikes(0, -12, 4.4, 3.8, 10, 9) : E(0, -11, 5.2, 2.6)), colors, round: 4 * s, light: 0.14 })
  for (const k of [-1, 1]) {
    p.add({ shape: G([[k * 1.2, -15], [k * 5, -18.6], [k * 4.8, -13]]), colors, round: 1.5, light: 0.14 })
    p.paint(G([[k * 2.4, -15], [k * 4.2, -16.8], [k * 4.1, -14.2]]), '#4a1f28')
  }
  for (const k of [-1, 1]) {
    const [ex, ey] = P(k * 2, -12.6)
    p.paint(ell(ex, ey, 1.6 * s, 1.5 * s), eye).paint(ell(ex - (cross ? k * 0.8 : 0) * s, ey + 0.1, 0.55 * s, 1.1 * s), INK)
  }
  p.paint(E(0, -10.6, 0.9, 0.7), '#cf8a7c').hair([P(0, -10), P(-1.2, -9)], INK).hair([P(0, -10), P(1.2, -9)], INK)
  for (const k of [-1, 1]) p.hair([P(k * 2, -10.6), P(k * 6.6, -11.4)], '#8a8890').hair([P(k * 2, -10), P(k * 6.4, -9.4)], '#8a8890')
  for (const k of [-1, 1]) p.add({ shape: E(k * 2.2, -0.8, 1.6, 1.1), colors, round: 1, light: 0.2, shadow: 0.3 })
  return p
}

/** A crow or a raven, seen from the side. */
export function crow(p, x, y, { s = 1, d = 1, open = false, colors = C.black } = {}) {
  const { P, E, S, G } = frame(x, y, s, d)
  for (const k of [-1.2, 1.6]) p.hair([P(k, -3), P(k + 0.3, 0), P(k + 1.6, 0.4)], '#4a4048')
  p.add({ shape: G([[-4, -7], [-11, -3.4], [-10.4, -2], [-3, -3.6]]), colors, round: 1.5, light: 0.12 })
  p.add({ shape: E(-0.6, -5.8, 5, 3.6), colors, round: 4 * s, light: 0.12, drop: [1, 2] })
  p.add({ shape: any(E(3, -9.6, 3, 2.9), S([[1, -7, 2.4], [3, -9.4, 2.2]])), colors, round: 3 * s, light: 0.18 })
  p.add({ shape: S([[-3.6, -7.4, 1.6], [0.6, -5.4, 1.8], [3, -5.2, 0.6]]), colors, round: 1.6, light: 0.22 })
  p.add({ shape: G([[5.2, -11.2], [10, -9.2], [5.4, -8.6]]), colors: C.brass, round: 1, light: 0.06 })
  if (open) p.add({ shape: G([[5, -8.4], [9, -6.6], [4.8, -7.4]]), colors: C.brass, round: 1 })
  bead(p, ...P(3.8, -10.2), 0.9 * s, { white: true, look: [0.3 * d, 0] })
  return p
}

/** A frog or a toad, seen from the front. content: eyes shut with pleasure. */
export function frog(p, x, y, { s = 1, content = false, colors = TOAD } = {}) {
  const { P, E, B } = frame(x, y, s, 1)
  for (const k of [-1, 1]) p.add({ shape: E(k * 5, -1.6, 2.8, 2), colors, round: 2, light: -0.06 })
  p.add({ shape: B([[-6, -1], [-5.4, -5], [-3, -7], [3, -7], [5.4, -5], [6, -1], [0, 0.6]]), colors, round: 4 * s, light: 0.04, drop: [1, 2], relief: (a, b) => noise(a / 1.2, b / 1.2, 3) * 0.9 })
  p.add({ shape: E(0, -2.4, 3.4, 2), colors: C.bone, round: 2, light: -0.04, shadow: 0 })
  for (const k of [-1, 1]) {
    p.add({ shape: E(k * 3, -7.6, 2.2, 2.2), colors, round: 2 * s, light: 0.1 })
    if (content) p.hair([P(k * 3 - 1.4, -7.4), P(k * 3, -8.2), P(k * 3 + 1.4, -7.4)], INK)
    else { p.paint(E(k * 3, -7.8, 1.3, 1.3), '#e8c040'); p.paint(E(k * 3, -7.8, 0.9, 0.45), INK) }
  }
  p.hair([P(-4.2, -5), P(-1.6, -4), P(1.6, -4), P(4.2, -5)], INK)
  for (const k of [-1, 1]) for (const t of [-1, 0, 1]) p.speck(...P(k * 3 + t, 0), '#9ab452')
  return p
}

/** A goblin or an imp; hop: standing on one foot; horns and tail make it an imp. */
export function goblin(p, x, y, { s = 1, d = 1, imp = false, hop = false, colors = C.goblin, cloth = C.leather, mouth = 'o' } = {}) {
  const { P, E, S, G, B } = frame(x, y, s, d)
  if (imp) {
    p.add({ shape: S([[-2, -3, 0.9], [-6.6, -2, 0.7], [-8, -5.6, 0.5]]), colors, round: 1 })
    p.add({ shape: G([[-9.6, -6.4], [-7.4, -8.4], [-6.6, -5]]), colors, round: 1 })
  }
  p.add({ shape: S([[-1, -4, 1.3], [-2.2, -0.8, 1], [-3.6, -0.4, 0.8]]), colors, round: 1.4 })
  p.add({ shape: hop ? S([[1.4, -4, 1.3], [5.4, -4.6, 1.1], [5.6, -1.8, 0.9]]) : S([[1.4, -4, 1.3], [2.2, -0.8, 1], [4, -0.4, 0.8]]), colors, round: 1.4 })
  p.add({ shape: B([[-3, -8], [3, -8], [3.6, -3.4], [0, -2.4], [-3.6, -3.4]]), colors: cloth, round: 3 * s, drop: [1, 2] })
  p.add({ shape: S([[-2.6, -7, 1], [-5.6, -9, 0.8], [-5, -12, 0.6]]), colors, round: 1.2 })
  p.add({ shape: S([[2.6, -7, 1], [5.6, -6, 0.8], [6.8, -8.6, 0.6]]), colors, round: 1.2 })
  for (const k of [-1, 1]) p.add({ shape: G([[k * 3, -13.6], [k * 9, -15.4], [k * 3.4, -10.4]]), colors, round: 1.6, light: 0.04 })
  p.add({ shape: E(0, -12, 4.4, 4), colors, round: 4 * s, light: 0.04, drop: [1, 3] })
  if (imp) for (const k of [-1, 1]) p.add({ shape: S([[k * 2, -15, 1.1], [k * 3.8, -18, 0.6], [k * 3, -19.6, 0.3]]), colors: C.bone, round: 1, light: 0.1 })
  for (const k of [-1, 1]) bead(p, ...P(k * 1.8, -12.6), 1.1 * s, { white: true, look: [0.3 * d, 0.1] })
  p.hair([P(-3.2, -14.8), P(-0.8, -14)], INK).hair([P(3.2, -14.8), P(0.8, -14)], INK)
  p.add({ shape: G([[-0.8, -12], [0.9, -12], [1.6, -10], [-0.2, -10]]), colors, round: 1, light: 0.14, shadow: 0.4 })
  if (mouth === 'o') p.paint(E(0.2, -8.9, 1, 0.9), INK)
  else if (mouth === 'grin') p.hair([P(-2, -9.4), P(0, -8.6), P(2, -9.4)], INK).speck(...P(-1.2, -9), '#f0e6c8')
  else p.hair([P(-1.6, -8.8), P(1.6, -8.8)], INK)
  return p
}

/** A hen, a rooster or (goose: true) a goose, from the side. */
export function fowl(p, x, y, { s = 1, d = 1, goose = false, rooster = false, open = false, colors = WHITE, tail = null } = {}) {
  const { P, E, S, G, B } = frame(x, y, s, d)
  for (const k of [-1.4, 1.4]) p.hair([P(k, -3), P(k, 0), P(k + 2, 0.3)], '#d8902a')
  if (rooster) for (const [a, b, c] of [[-10, -13, -5], [-11.6, -9, -3], [-10.8, -5.4, -2]]) p.add({ shape: S([[-4, -6, 1.8], [-8, b, 1.3], [a, c, 0.5]]), colors: tail || C.night, round: 1.5, light: 0.18 })
  else p.add({ shape: G([[-4, -8], [-9, -9.6], [-7.6, -5]]), colors, round: 1.5 })
  p.add({ shape: B([[-6, -7], [-2, -9], [3, -9], [6, -6], [3, -2.4], [-3, -2.4]]), colors, round: 4 * s, drop: [1, 2] })
  p.add({ shape: S([[-3.4, -7, 1.6], [0, -5.4, 2], [2.4, -5.4, 0.6]]), colors, round: 1.8, light: -0.08 })
  const [hx, hy] = goose ? [6.4, -17] : [4.6, -11.4]
  p.add({ shape: any(S([[3, -7, 2.4], [goose ? 6.6 : 4.4, goose ? -11 : -9.6, 1.6], [hx, hy, 1.6]]), E(hx, hy, 2.5, 2.3)), colors, round: 2.4 * s, light: 0.05 })
  p.add({ shape: G([[hx + 1.8, hy - 1], [hx + (goose ? 6.6 : 4.8), hy + 0.4], [hx + 1.8, hy + 0.8]]), colors: C.brass, round: 1, light: 0.14 })
  if (open) p.add({ shape: G([[hx + 1.6, hy + 1.2], [hx + 5.6, hy + 3.4], [hx + 1.2, hy + 2.4]]), colors: C.brass, round: 1 })
  if (!goose) {
    for (const [a, b] of [[-1.2, -2.6], [0.4, -3], [1.8, -2.4]]) p.paint(E(hx + a, hy + b, 1, 1.3), '#c83a30')
    p.paint(E(hx + 2.2, hy + 2.4, 0.8, 1.2), '#c83a30')
  }
  bead(p, ...P(hx + 0.6, hy - 0.5), 0.75 * s)
  return p
}

/** A duck afloat: (x, y) is the water line. */
export function duck(p, x, y, { s = 1, d = 1 } = {}) {
  const { P, E, S, G, B } = frame(x, y, s, d)
  p.add({ shape: B([[-7, -4.6], [-4, -5.4], [1, -5.4], [6, -3.6], [4, 0.4], [-3, 0.6], [-6, -1.6]]), colors: WHITE, round: 4 * s, drop: [1, 1] })
  p.add({ shape: S([[-3, -3.6, 1.4], [0.4, -2.4, 1.6], [2.4, -2.8, 0.5]]), colors: WHITE, round: 1.6, light: -0.1 })
  p.add({ shape: any(S([[3.2, -3.6, 2.4], [3.6, -7.6, 1.8]]), E(3.8, -8.4, 2.7, 2.5)), colors: WHITE, round: 2.6 * s, light: 0.06 })
  p.add({ shape: G([[5.8, -8.8], [10, -7.8], [9.6, -6.8], [5.6, -6.8]]), colors: C.brass, round: 1, light: 0.18 })
  p.hair([P(3.8, -9.6), P(5, -9.2), P(5.6, -9.8)], INK)
  return p
}

/** A goat's head and neck, chewing, from the side. */
export function goat(p, x, y, { s = 1, d = 1, colors = C.night } = {}) {
  const { P, E, S, G, B } = frame(x, y, s, d)
  p.add({ shape: B([[-9, 4], [-7, -5], [-2, -9], [3, -6], [2, 0], [1, 4]]), colors, round: 4 * s, light: 0.1 })
  for (const k of [0, 2.6]) p.add({ shape: S([[-2 + k, -12, 1.4], [-5 + k, -17, 1.1], [-9 + k, -17.4, 0.7], [-11 + k, -15, 0.4]]), colors: C.bone, round: 1.5, light: k ? 0.06 : -0.14 })
  p.add({ shape: B([[-5, -12], [-1, -13.4], [4, -11], [8, -6.4], [7, -3.6], [3, -4], [-3, -6.4]]), colors, round: 4 * s, light: 0.16, drop: [1, 2] })
  p.add({ shape: G([[-4, -10.4], [-10.4, -8.4], [-9.4, -6.6], [-3.6, -7.6]]), colors, round: 1.6, light: 0.1 })
  p.add({ shape: G([[1.4, -4], [4.8, -3.6], [2, 2.6]]), colors: C.grey, round: 1.4 })
  bead(p, ...P(0.6, -9.6), 1.3 * s, { white: true, look: [0.3 * d, 0] })
  p.hair([P(-1, -11.4), P(2.2, -11)], INK).hair([P(4.4, -4.8), P(7.6, -5.4)], INK)
  return p
}

/** A loaded donkey, from the side, unimpressed. */
export function donkey(p, x, y, { s = 1, d = 1, colors = null } = {}) {
  const { P, E, S, G, B } = frame(x, y, s, d)
  const fur = colors || ramp('#0b090d', '#201a20', '#3a3036', '#56484a', '#766660', '#9a8a7c')
  for (const [a, b] of [[-6, -6.6], [-3, -5], [3, -5], [6, -6.6]]) p.add({ shape: S([[a, -8, 1.5], [b === -5 ? a + 0.6 : a, 0, 1]]), colors: fur, round: 1.4, light: b === -5 ? -0.14 : 0 })
  p.add({ shape: B([[-9, -13], [-3, -15], [4, -14], [8, -12], [6, -6], [-6, -6]]), colors: fur, round: 5 * s, drop: [1, 3] })
  p.add({ shape: S([[-8.4, -12, 0.8], [-11, -8, 0.6], [-11, -4.4, 1.4]]), colors: fur, round: 1 })
  p.add({ shape: any(S([[5, -12, 3], [9, -17, 2.4]]), B([[7, -20], [11, -20], [15, -14], [13, -12], [9, -14]])), colors: fur, round: 3 * s, light: 0.05, drop: [1, 2] })
  p.add({ shape: E(13.4, -13.6, 2, 1.8), colors: C.bone, round: 1.6, light: -0.08 })
  for (const k of [0, 2.4]) p.add({ shape: S([[8 + k, -19.6, 1.2], [6.4 + k * 1.6, -24, 1], [6 + k * 2, -26.4, 0.4]]), colors: fur, round: 1.2, light: k ? 0.04 : -0.12 })
  bead(p, ...P(10.6, -17.4), 0.9 * s)
  p.hair([P(9, -18.6), P(12, -18)], INK)
  // The load: packs, a pot, a rolled blanket
  p.add({ shape: E(-3, -17, 5.4, 3.6), colors: C.leather, round: 3, drop: [1, 3] })
  p.add({ shape: E(0.6, -19.6, 3.4, 3), colors: C.iron, round: 3, light: 0.14 })
  p.add({ shape: S([[-7, -20, 2], [-1, -21.4, 2]]), colors: C.crimson, round: 2 })
  p.hair([P(-2, -14), P(-2, -6.4)], '#1a0f0c')
  return p
}

/** A very old tortoise, with a flower grown on its shell. */
export function tortoise(p, x, y, { s = 1, d = 1, flower = true } = {}) {
  const { P, E, S, B } = frame(x, y, s, d)
  const skin = TOAD
  for (const a of [-5, 3.4]) p.add({ shape: E(a, -1.2, 2.2, 1.6), colors: skin, round: 1.6, light: -0.08 })
  p.add({ shape: any(S([[4, -4, 2], [8, -6.4, 1.7]]), E(9, -7, 2.7, 2.4)), colors: skin, round: 2.4 * s, light: 0.02 })
  p.add({ shape: B([[-9, -2.4], [-7, -8], [-2, -11], [3, -9.6], [6, -5], [5.4, -2.2]]), colors: C.leather, round: 5 * s, light: 0.06, drop: [1, 2] })
  p.hair([P(-7, -6), P(-2, -7.4), P(4, -6)], '#1c1114').hair([P(-5, -9), P(-4, -3)], '#1c1114').hair([P(1, -10), P(1.4, -3)], '#1c1114')
  p.add({ shape: S([[-9.4, -2.2, 0.9], [5.8, -2, 0.9]]), colors: C.bone, round: 1, light: -0.08 })
  p.hair([P(8.2, -8.2), P(9.4, -7.6), P(10.6, -8.2)], INK).hair([P(8.6, -5.6), P(10.6, -6)], INK)
  if (flower) {
    p.hair([P(-2.6, -11), P(-3.4, -15)], '#5c8c38')
    for (let i = 0; i < 5; i++) p.paint(E(-3.4 + Math.cos(i * 1.257) * 1.7, -15.8 + Math.sin(i * 1.257) * 1.7, 1.2, 1.2), '#f4d8e0')
    p.paint(E(-3.4, -15.8, 0.9, 0.9), '#f0c040')
  }
  return p
}

/** An owl seen from the front, in a nightcap, yawning. */
export function owl(p, x, y, { s = 1, cap = true } = {}) {
  const { P, E, S, G, B } = frame(x, y, s, 1)
  const feathers = ramp('#0c080a', '#241814', '#402c20', '#63482e', '#8a6c44', '#b89a68')
  p.add({ shape: B([[-5.4, -10], [0, -12], [5.4, -10], [5, -2], [0, 0.6], [-5, -2]]), colors: feathers, round: 4 * s, drop: [1, 2], relief: (a, b) => (Math.floor(b * 1.6) % 2 ? 0.7 : 0) })
  p.add({ shape: E(0, -3.6, 3, 3), colors: C.bone, round: 3, light: -0.1, shadow: 0 })
  p.add({ shape: E(0, -12.4, 5.6, 4.4), colors: feathers, round: 4 * s, light: 0.06 })
  for (const k of [-1, 1]) {
    p.add({ shape: E(k * 2.5, -12.2, 2.7, 2.7), colors: C.bone, round: 2, light: 0.04, shadow: 0.3 })
    p.paint(E(k * 2.5, -12, 1.6, 1.6), '#e8a020')
    p.paint(E(k * 2.5, -11.8, 0.8, 0.8), INK)
  }
  p.paint(both(E(-2.5, -12.2, 2.8, 2.8), (a, b) => b < y - 12.4 * s), '#63482e')
  p.add({ shape: G([[-1.2, -11], [1.2, -11], [0, -8]]), colors: C.brass, round: 1, light: 0.1 })
  if (cap) {
    p.add({ shape: B([[-4.4, -15.6], [0, -19.6], [5, -20.4], [8.4, -17], [9, -13], [6.6, -17], [4.4, -15.6]]), colors: C.blue, round: 2.4, light: 0.1, relief: (a) => (Math.floor(a) % 3 === 0 ? -1 : 0) })
    p.add({ shape: E(9.2, -12.4, 1.6, 1.6), colors: WHITE, round: 1.4 })
  }
  for (const k of [-1, 1]) for (const t of [-0.8, 0.8]) p.speck(...P(k * 2 + t, 0.6), '#d8902a')
  return p
}

/** A lizard on its back, playing dead, tongue out. */
export function lizard(p, x, y, { s = 1, d = 1 } = {}) {
  const { P, E, S, G, B } = frame(x, y, s, d)
  const skin = TOAD
  p.add({ shape: S([[-4, -2, 2], [-9, -1.4, 1.2], [-12, -3.6, 0.6], [-10.6, -5.4, 0.4]]), colors: skin, round: 1.6 })
  for (const [a, b] of [[-4.4, -1], [2.4, 1]]) p.add({ shape: S([[a, -3, 1], [a + b * 0.4, -6.6, 0.8], [a + b * 2, -8, 0.6]]), colors: skin, round: 1.2 })
  p.add({ shape: E(-1, -2.6, 5.4, 2.8), colors: skin, round: 3 * s, drop: [1, 2] })
  p.add({ shape: E(-0.6, -3, 4, 1.8), colors: C.bone, round: 2, shadow: 0, light: -0.04 })
  p.add({ shape: B([[3, -5], [7, -5], [10.6, -2.4], [7, -0.6], [3, -1]]), colors: skin, round: 2.4 * s, light: 0.06 })
  for (const t of [-0.9, 0.9]) p.hair([P(6 + t, -4.6 + Math.abs(t)), P(6 - t, -3 + Math.abs(t))], INK)
  p.paint(S([[9.4, -2, 0.7], [11.4, 0.4, 1], [11.6, 1.4, 0.8]]), '#cf5a58')
  return p
}

/** A worm looking out of its hole, very surprised. */
export function worm(p, x, y, { s = 1, d = 1 } = {}) {
  const { P, E, S } = frame(x, y, s, d)
  p.add({ shape: E(0, 0, 4.4, 1.6), colors: C.leather, round: 1.6, light: -0.06 })
  p.add({ shape: S([[-0.4, 0, 2], [-2, -4, 1.9], [0.6, -7, 1.9], [1.6, -10, 2.4]]), colors: PINK, round: 2 * s, light: 0.08, drop: [1, 2], relief: (a, b) => (Math.floor(b * 1.3) % 3 === 0 ? -0.9 : 0) })
  for (const k of [-1, 1]) bead(p, ...P(1.6 + k * 1.3, -11.2), 1.2 * s, { white: true, look: [0.2 * d, -0.1] })
  p.paint(E(1.8, -8.6, 0.8, 1), INK)
  return p
}

/** A mole out of its mound, in dark spectacles: the light is too much. */
export function mole(p, x, y, { s = 1 } = {}) {
  const { P, E, S, B } = frame(x, y, s, 1)
  const coat = ramp('#120c12', '#2e222a', '#4c3a3e', '#6e5650', '#94766a', '#b89c88')
  // A hunched velvet body with a long head that tapers to the snout, turned to the light
  p.add({ shape: B([[-7.6, -5.6], [-4, -8.6], [0, -11.4], [4.6, -10], [6.4, -4], [6, 0], [-3, 0], [-4.6, -3.4]]), colors: coat, round: 4 * s, light: 0.18 })
  p.add({ shape: E(-8.2, -5.4, 1.7, 1.5), colors: PINK, round: 1.6, light: 0.3 })
  p.paint(E(-9, -5.8, 0.45, 0.45), '#4a1f28')
  for (const [a, b] of [[-11.6, -7], [-12, -4.4], [-10.6, -2.8]]) p.hair([P(-7.4, -4.8), P(a, b)], '#d8c8bc')
  // Round dark glasses on a brass wire
  for (const k of [-4.2, -0.4]) {
    p.paint(E(k, -7.6, 1.9, 1.9), '#c8a04c')
    p.paint(E(k, -7.6, 1.35, 1.35), '#0c0a10')
    p.speck(...P(k - 0.6, -8.2), '#f4f0e4')
  }
  p.hair([P(-2.5, -7.8), P(-2.1, -7.8)], '#c8a04c').hair([P(1.4, -8), P(3.8, -8.8)], '#c8a04c')
  // The digging hands: broad, pink, with pale claws, resting on the mound
  for (const k of [-3.6, 3.2]) {
    p.add({ shape: E(k, -1.2, 2.3, 1.6), colors: PINK, round: 1.4, light: 0.2, shadow: 0.7 })
    for (const t of [-1.4, 0, 1.4]) p.add({ shape: S([[k + t, -0.6, 0.55], [k + t * 1.25 - 0.4, 1.4, 0.25]]), colors: C.bone, round: 0.6, light: 0.3, shadow: 0.2 })
  }
  p.add({ shape: B([[-10, 4], [-7, 0.6], [-2, 1.4], [2, 0.2], [6, 1.2], [10, 4]]), colors: C.leather, round: 2.4, relief: (a, b) => noise(a, b, 5) * 2, light: -0.04 })
  return p
}

/** A parrot with a rag tied round its beak. */
export function parrot(p, x, y, { s = 1, d = 1, gag = true } = {}) {
  const { P, E, S, G, B } = frame(x, y, s, d)
  const green = ramp('#06120c', '#0e2c1a', '#185028', '#28783a', '#48a04c', '#84c468')
  for (const [a, c] of [[-4.6, C.crimson], [-3, C.blue], [-1.6, C.crimson]]) p.add({ shape: S([[-1.6, -4, 1.4], [a, 3, 1], [a - 1, 7, 0.4]]), colors: c, round: 1.2, light: 0.12 })
  p.add({ shape: B([[-3.6, -9], [1, -10], [3.6, -6], [2.4, -1.6], [-1.6, -1.4], [-4, -4]]), colors: green, round: 3.4 * s, drop: [1, 2] })
  p.add({ shape: S([[-3, -7.4, 1.8], [-0.6, -5, 2], [-1.6, -1.6, 0.5]]), colors: green, round: 1.6, light: -0.12 })
  p.add({ shape: E(1.2, -12, 3.6, 3.4), colors: C.crimson, round: 3 * s, light: 0.14 })
  p.add({ shape: B([[3.6, -13.6], [7, -12.4], [7, -9.4], [5.4, -9], [3.6, -10.4]]), colors: C.brass, round: 2, light: 0.08 })
  bead(p, ...P(2.2, -12.8), 1 * s, { white: true, look: [0.3 * d, 0] })
  p.hair([P(0.6, -14.8), P(3.6, -14.2)], INK)
  if (gag) {
    p.add({ shape: G([[3.6, -12], [7.6, -11], [7.4, -9.4], [3.4, -10.2]]), colors: C.grey, round: 1, light: 0.16, shadow: 0.3 })
    p.add({ shape: S([[-2, -11, 0.8], [-4.6, -9, 0.6]]), colors: C.grey, round: 1, light: 0.1 })
    p.add({ shape: S([[-2, -11, 0.8], [-5, -12.4, 0.6]]), colors: C.grey, round: 1, light: 0.1 })
  }
  for (const k of [-1, 1]) p.hair([P(k, -1.6), P(k + 0.4, 0.4)], '#8a8890')
  return p
}

/** A small bat in flight, wings spread, sipping through a straw when straw is where it goes. */
export function bat(p, x, y, { s = 1, straw = null } = {}) {
  const { P, E, S, G } = frame(x, y, s, 1)
  const skin = ramp('#0a0610', '#1c1026', '#321c40', '#4c2c5c', '#6c4078')
  for (const k of [-1, 1]) {
    p.add({ shape: G([[k * 1.4, -2], [k * 6, -7], [k * 11.4, -6], [k * 10, -1], [k * 8.6, -2.4], [k * 6.6, 1.4], [k * 4.4, -0.6], [k * 2, 2.4]]), colors: skin, round: 1.6, light: 0.04, drop: [1, 1] })
    p.hair([P(k * 1.6, -2), P(k * 6, -6.6), P(k * 11, -5.8)], '#8a5c96')
  }
  if (straw) p.path([P(0.4, 1.4), straw], '#f0e6c8')
  p.add({ shape: E(0, 0, 2.8, 3.4), colors: skin, round: 3 * s, light: 0.12 })
  for (const k of [-1, 1]) p.add({ shape: G([[k * 0.6, -2.6], [k * 3, -6.4], [k * 2.6, -1.6]]), colors: skin, round: 1, light: 0.12 })
  for (const k of [-1, 1]) bead(p, ...P(k * 1.2, -0.8), 0.9 * s, { white: true, look: [0, 0.2] })
  p.paint(E(0.2, 1.4, 0.7, 0.6), '#14060a')
  return p
}

/** A dog running off with what it found in its mouth (a thigh bone). */
export function dog(p, x, y, { s = 1, d = 1, bone = true } = {}) {
  const { P, E, S, G, B } = frame(x, y, s, d)
  const coat = ramp('#0e0808', '#2a1a12', '#4a2e1c', '#70482a', '#9a6a3c', '#c49458')
  for (const [a, b] of [[-5, -9.6], [-3.4, -4.4], [3.4, 5.4], [5, 9.6]]) p.add({ shape: S([[a, -6, 1.5], [(a + b) / 2, -2.6, 1.1], [b, 0, 0.9]]), colors: coat, round: 1.4, light: Math.abs(b) < 6 ? -0.14 : 0.02 })
  p.add({ shape: S([[-6, -8.4, 1.3], [-10, -12, 1], [-9.6, -14.6, 0.5]]), colors: coat, round: 1.2 })
  p.add({ shape: B([[-7, -9], [-2, -10.4], [4, -10], [7, -7], [3, -4.6], [-5, -4.8]]), colors: coat, round: 4 * s, drop: [1, 3] })
  p.add({ shape: any(S([[4, -8, 2.6], [7, -12, 2.2]]), E(7.6, -12.8, 3.2, 3), S([[8, -12.4, 2], [12, -11.4, 1.2]])), colors: coat, round: 3 * s, light: 0.05, drop: [1, 2] })
  p.add({ shape: S([[6, -15, 1.6], [3.4, -13, 1.6], [3.4, -9.6, 0.8]]), colors: C.leather, round: 1.6, light: -0.04 })
  bead(p, ...P(8.6, -13.8), 1 * s, { white: true, look: [0.3 * d, 0] })
  p.paint(E(12.4, -11.6, 1.1, 1), INK)
  if (bone) {
    p.add({ shape: S([[7, -9, 1], [16.4, -10.4, 1]]), colors: C.bone, round: 1.2, light: 0.2, drop: [1, 2] })
    for (const [a, b] of [[6.6, -8], [6.6, -10.2], [16.8, -9.4], [16.8, -11.6]]) p.add({ shape: E(a, b, 1.3, 1.3), colors: C.bone, round: 1.2, light: 0.2, shadow: 0.2 })
  }
  return p
}

/** A snail that swore on a shield: its shell is one, with the cross on it. */
export function snail(p, x, y, { s = 1, d = 1 } = {}) {
  const { P, E, S, G, B } = frame(x, y, s, d)
  const skin = ramp('#14100c', '#3a2c1c', '#5e4a2c', '#8a7040', '#b89a5c', '#dcc084')
  p.add({ shape: any(S([[-8, -0.6, 0.6], [-2, -1.4, 1.8], [6, -1.6, 1.8], [8.4, -5, 1.8]]), E(8.8, -6.4, 2.6, 2.5)), colors: skin, round: 2.4 * s, light: 0.06 })
  for (const k of [-0.6, 2.2]) {
    p.add({ shape: S([[8.6 + k, -7.6, 0.7], [8 + k * 2, -12, 0.6]]), colors: skin, round: 1 })
    bead(p, ...P(8 + k * 2, -12.6), 1.1 * s, { white: true, look: [0.2 * d, 0] })
  }
  p.add({ shape: B([[-7.6, -13.6], [-2, -15], [3.4, -13.6], [3, -7], [-2, -1.8], [-7, -7]]), colors: C.brass, round: 2, light: 0.08, drop: [1, 3] })
  p.add({ shape: B([[-6.2, -12.4], [-2, -13.4], [2, -12.4], [1.6, -7.6], [-2, -4], [-5.6, -7.6]]), colors: C.blue, round: 4, shadow: 0 })
  p.add({ shape: any(G([[-2.9, -12.4], [-1.1, -12.4], [-1.1, -5], [-2.9, -5]]), G([[-5.6, -10.6], [1.6, -10.6], [1.6, -8.8], [-5.6, -8.8]])), colors: C.brass, round: 1, light: 0.2, shadow: 0.2 })
  p.hair([P(8, -4.6), P(10.4, -4.8)], INK)
  return p
}

export { RAT, PINK, TOAD, WHITE, INK }
