/*
 * The picture of a sculpted figure in the paint of a skin (dress.js): each pixel keeps its light and takes the
 * colour its class has now — the metals, the cloths, the golds —, and the dark of what burns opens in embers,
 * which give their own light (material.js reads that in how see-through they are). Always the same picture for
 * the same skin. Plain numbers over { data, width, height }.
 */
const rgb = (hex) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
const hash = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n) }
const smooth = (t) => t * t * (3 - 2 * t)
const noise = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), f = smooth(x - i), g = smooth(y - j)
  return (hash(i, j) * (1 - f) + hash(i + 1, j) * f) * (1 - g) + (hash(i, j + 1) * (1 - f) + hash(i + 1, j + 1) * f) * g
}
const GLOWS = 205 // of 255: under 0.9 it gives its own light
const HOT = ['#8a1c06', '#e2580f', '#ffb238', '#fff0b0'].map(rgb)

/** Which of the paints a pixel is of: metal (what has no colour), gold (yellows, oranges and leathers) or cloth. */
export function classOf(r, g, b) {
  const most = Math.max(r, g, b), least = Math.min(r, g, b), span = most - least
  if (span < 14 || span / most < 0.2) return 'metal'
  const hue = 60 * (most === r ? ((g - b) / span + 6) % 6 : most === g ? (b - r) / span + 2 : (r - g) / span + 4)
  return hue >= 17 && hue < 66 ? 'gold' : hue >= 190 && hue < 236 && span / most < 0.45 ? 'metal' : 'cloth'
}

/** rects: { rect: [x, y, w, h] } of each part, in their order (sculpt.js, partsOf). */
export function dyed({ data, width }, rects, { keep = [], burn = 0, also = { parts: [] }, ...paints }) {
  const read = ({ metal, cloth, gold }) => Object.fromEntries(Object.entries({ metal, cloth, gold }).filter(([, tones]) => tones).map(([name, tones]) => [name, tones.map(rgb)]))
  const most = read(paints), others = { ...most, ...read(also) }
  rects.forEach(({ rect: [x0, y0, w, h] }, part) => {
    if (keep.includes(part)) return
    const ramps = also.parts.includes(part) ? others : most
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
      const at = (y * width + x) * 4
      if (data[at + 3] < 128) continue
      const [r, g, b] = [data[at], data[at + 1], data[at + 2]], light = (0.3 * r + 0.59 * g + 0.11 * b) / 255, tones = ramps[classOf(r, g, b)]
      if (!tones) continue
      if (burn && light < 0.42) {
        const near = Math.abs(noise((x + part * 31) / 8.5, (y + part * 17) / 6.5) - 0.5) / (0.055 * burn)
        if (near < 1) {
          const c = HOT[Math.min(3, Math.floor((1 - near) * 4))]
          for (let k = 0; k < 3; k++) data[at + k] = c[k]
          data[at + 3] = GLOWS
          continue
        }
      }
      const t = Math.min(0.999, light ** 0.72 * 1.12) * (tones.length - 1), i = Math.floor(t), f = Math.round((t - i) * 3) / 3 // (few tones, as the drawing has)
      for (let k = 0; k < 3; k++) data[at + k] = Math.round(tones[i][k] + (tones[i + 1][k] - tones[i][k]) * f)
    }
  })
}
