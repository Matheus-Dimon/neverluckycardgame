/*
 * The 3D holograms' pictures: for each card, whoever it shows without the place behind it, and how
 * far each pixel stands out. Run "npm run holo-art" after changing a card's drawing.
 * One PNG per card, 128 x 90: on the left the colours (transparent around the figure), on the right
 * the depth in grey (white is nearest). The game loads only the ones of the units on the field.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { png } from './engine.mjs'
import { H, W } from './card-kit.mjs'
import * as kit from './card-kit.mjs'
import { LIGHT } from './cards-light.mjs'
import { DARK } from './cards-dark.mjs'

export const DEPTH_SCALE = 18 // depth units that make white

const out = fileURLToPath(new URL('../../public/holo/', import.meta.url))
mkdirSync(out, { recursive: true })
let most = 0
for (const [side, deck] of [['p1', LIGHT], ['p2', DARK]]) {
  for (const [n, draw] of Object.entries(deck)) {
    draw()
    const { color, depth } = kit.lastFront
    const img = Buffer.alloc(W * 2 * H * 4)
    // Pixels drawn without a shape (eyes, outlines) take the depth of their nearest neighbours
    const d = Float32Array.from(depth)
    for (let pass = 0; pass < 2; pass++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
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
      const v = Math.round(Math.min(1, d[i] / DEPTH_SCALE) * 255)
      img[od] = img[od + 1] = img[od + 2] = v
      img[od + 3] = 255
    }
    writeFileSync(`${out}${side}_${n.padStart(3, '0')}.png`, png(img, W * 2, H))
  }
}
console.log('deepest pixel', most.toFixed(1), 'of', DEPTH_SCALE)
