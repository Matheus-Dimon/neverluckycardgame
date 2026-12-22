/*
 * The 3D holograms' pictures: for each card, whoever it shows without the place behind it, and how
 * far each pixel stands out (and, as hero-<portrait>.webp, whoever can stand as a hero on the board). Run "npm run holo-art" after changing a card's drawing.
 * One lossless WebP per card (webp.mjs), twice as wide as its drawing: on the left the colours (transparent around the figure), on the right
 * the depth in grey (white is nearest). The game loads only the ones of the units on the field.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { later, writeAll } from './webp.mjs'
import * as kit from './card-kit.mjs'
import { LIGHT } from './cards-light.mjs'
import { DARK } from './cards-dark.mjs'
import { HEROES, KITS } from './heroes.mjs'
import { CAST } from './cast.mjs'
import { MONSTERS } from './monsters.mjs'
import { GAIT } from './limbs.mjs'
import { HERO_STANCE, stanceOf, wholeCard, wholeHero } from './lower.mjs'

export const DEPTH_SCALE = 18 // depth units that make white

const out = fileURLToPath(new URL('../../public/holo/', import.meta.url))
mkdirSync(out, { recursive: true })
const wanted = process.argv.slice(2) // "npm run holo-art -- heroes p1_023": only those
const asked = (name) => !wanted.length || wanted.includes(name) || wanted.includes(name.startsWith('hero-') ? 'heroes' : name.slice(0, 2))
const gaits = {}
let most = 0
kit.forHologram.on = true
for (const [side, deck] of [['p1', LIGHT], ['p2', DARK]]) for (const [n, draw] of Object.entries(deck)) {
  const name = `${side}_${n.padStart(3, '0')}`, stance = stanceOf(side, n)
  if (stance) gaits[name] = GAIT[stance[0]]
  if (!asked(name)) continue
  draw()
  write(name, stance ? wholeCard(kit.lastFront, stance) : kit.lastFront)
}
const portraits = { ...Object.fromEntries(Object.entries({ ...CAST, ...HEROES }).map(([who, [draw]]) => [who, () => draw('calm')])), ...MONSTERS }
for (const [who, draw] of Object.entries(portraits)) {
  const name = `hero-${who}`, stance = HERO_STANCE[who]
  gaits[name] = GAIT[stance[0]]
  if (!asked(name)) continue
  const p = draw()
  write(name, wholeHero({ color: p.render({ dither: 0.45 }), depth: p.depth, ramps: p.ramps, level: p.level, w: p.pw, h: p.ph, s: p.s }, stance, KITS[who]), 1.5)
}
// How each one moves from the waist down, for the game (figures.js)
writeFileSync(fileURLToPath(new URL('../../src/holograms/gaits.js', import.meta.url)), [
  '// Made by "npm run holo-art" (scripts/pixel-art/limbs.mjs): how each figure moves from the waist down.',
  'export const GAITS = {', ...Object.entries(gaits).map(([name, gait]) => `  '${name}': '${gait}',`), '}', '',
].join('\n'))

/** reach: how many times deeper than a card's figure the picture goes. */
function write(name, { color, depth, w: W, h: H }, reach = 1) {
  const img = Buffer.alloc(W * 2 * H * 4)
    // Pixels drawn without a shape (eyes, outlines) take the depth of their nearest neighbours
    const d = Float32Array.from(depth)
    for (let pass = 0; pass < 4; pass++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x
      if (!color[i * 4 + 3] || d[i] > 0) continue
      let best = 0
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
        const nx = x + dx, ny = y + dy
        if (nx >= 0 && ny >= 0 && nx < W && ny < H) best = Math.max(best, d[ny * W + nx])
      }
      d[i] = best
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, o = (y * W * 2 + x) * 4, od = (y * W * 2 + W + x) * 4
      if (!color[i * 4 + 3]) continue
      color.copy(img, o, i * 4, i * 4 + 4)
      most = Math.max(most, d[i])
      const v = Math.round(Math.min(1, d[i] / (DEPTH_SCALE * reach)) * 255)
      img[od] = img[od + 1] = img[od + 2] = v
      img[od + 3] = 255
    }
    later(`${out}${name}.webp`, img, W * 2, H)
}
await writeAll()
console.log('deepest pixel', most.toFixed(1), 'of', DEPTH_SCALE)
