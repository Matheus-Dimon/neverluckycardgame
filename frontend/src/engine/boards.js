/*
 * The boards on sale, as the half of the hall of whoever wears one: how its floor is laid (stone.js), the
 * colour of its stone, what is painted on it, the colour of its flames and what floats in its air
 * (motes.js). The names, the colours and the pictures are those of styles/cosmetic-fx.css. What says how
 * the match goes stays the same on all of them: the rows, the rings, the metal of each side.
 */
import astral from '../assets/cosmetics/board-astral.svg'
import flake from '../assets/cosmetics/flake.svg'
import orrery from '../assets/cosmetics/orrery.svg'
import sun from '../assets/cosmetics/sun.svg'
import { SLOTS, rowCentre } from './layout.js'
import { FIRE } from './light.js'

const TAU = Math.PI * 2
// The same scatter in every match: a fixed pseudo-random number for each thing and each use
const rnd = (i, k) => { const x = Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x) }
const rgba = (hex, a) => `rgba(${[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(', ')}, ${a})`

/* ── The brush: everything in units of the world, on the floor of one half ── */
const pool = (g, x, y, r, color, a) => {
  const f = g.createRadialGradient(x, y, 0, x, y, r)
  f.addColorStop(0, rgba(color, a)); f.addColorStop(0.55, rgba(color, a * 0.45)); f.addColorStop(1, rgba(color, 0))
  g.fillStyle = f
  g.fillRect(x - r, y - r, r * 2, r * 2)
}
const stamp = (g, image, x, y, w, a = 1, h = w) => { if (!image) return; g.save(); g.globalAlpha = a; g.drawImage(image, x - w / 2, y - h / 2, w, h); g.restore() }
/** A drawing made in units of its own, `strokes`: [colour, width] from the widest to the thinnest. */
const trace = (g, path, x, y, scale, strokes) => {
  g.save()
  g.translate(x, y); g.scale(scale, scale)
  g.lineCap = g.lineJoin = 'round'
  for (const [color, width] of strokes) { g.strokeStyle = color; g.lineWidth = width; g.stroke(new Path2D(path)) }
  g.restore()
}

const CRACKS = 'M0 48l14-6 9 8 16-10 12 6 18-12 10 9 14-5 27 8M39 40l4-14 9-5M69 38l-3-12 8-9'
const RUNES = 'M47 0A47 47 0 1 1-47 0A47 47 0 1 1 47 0M36 0A36 36 0 1 1-36 0A36 36 0 1 1 36 0M0-36L31 18H-31zM0 36L-31-18H31z'
const RUNE = 'M-2-45v6l4-4M20-40l4 5-5 1M35-26l5 2-4 4M39-3l5 3-5 3'

/* half: { x, z: its middle, between its two rows; x0, x1, z0, z1: how far it goes; wide: its rows; out: the way to its own end (1 mine, -1 theirs) } */
const PAINT = {
  board_cripta(g, h, art) {
    stamp(g, art.flake, h.x, h.z, 3, 0.62)
    for (const side of [-1, 1]) { stamp(g, art.flake, h.x + side * h.wide * 0.42, h.z, 1.5, 0.4); pool(g, h.x + side * h.wide * 0.62, h.z, 2.4, '#5a96ff', 0.34) }
  },
  board_forja(g, h) {
    pool(g, h.x, h.z, h.wide * 0.5, '#d9601e', 0.32)
    for (let i = -2; i <= 2; i++) for (const [z, turn] of [[h.z - 0.55, 1], [h.z + h.out * 1.9, -1]]) {
      g.save()
      g.translate(h.x + i * 3.1, z); g.scale(turn, 1)
      trace(g, CRACKS, -1.6, -1.05, 0.026, [['rgba(150, 40, 8, 0.8)', 5.5], ['#ff6a1a', 2.6], ['#ffe0a0', 0.9]])
      g.restore()
    }
  },
  board_lanterna(g, h) {
    // The light of four lanterns, with the bars of each one in it
    for (let i = 0; i < 4; i++) {
      const x = h.x + (i - 1.5) * h.wide * 0.27
      pool(g, x, h.z, 1.35, '#ffb85a', 0.62)
      g.strokeStyle = 'rgba(40, 22, 8, 0.5)'
      g.lineWidth = 0.05
      for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + 0.26; g.beginPath(); g.moveTo(x + Math.cos(a) * 0.25, h.z + Math.sin(a) * 0.25); g.lineTo(x + Math.cos(a) * 1.1, h.z + Math.sin(a) * 1.1); g.stroke() }
      g.beginPath(); g.arc(x, h.z, 0.25, 0, TAU); g.stroke()
    }
  },
  board_salao_cinzas(g, h) {
    // The burning windows, thrown on the floor
    for (const i of [-1, 0, 1]) {
      const x = h.x + i * h.wide * 0.33, w = 0.62, z = h.z - 0.95
      const fire = g.createLinearGradient(0, z - w, 0, z + 1.9)
      fire.addColorStop(0, 'rgba(255, 176, 80, 0.62)'); fire.addColorStop(0.5, 'rgba(216, 82, 26, 0.55)'); fire.addColorStop(1, 'rgba(106, 26, 6, 0.1)')
      g.fillStyle = fire
      g.beginPath(); g.arc(x, z, w, Math.PI, 0); g.lineTo(x + w + 0.16, z + 1.9); g.lineTo(x - w - 0.16, z + 1.9); g.closePath(); g.fill()
      g.strokeStyle = 'rgba(23, 20, 18, 0.85)'; g.lineWidth = 0.09
      g.beginPath(); g.moveTo(x, z - w); g.lineTo(x, z + 1.9); g.moveTo(x - w, z + 0.15); g.lineTo(x + w, z + 0.15); g.moveTo(x - w - 0.06, z + 1); g.lineTo(x + w + 0.06, z + 1); g.stroke()
    }
  },
  board_sombras(g, h) {
    pool(g, h.x, h.z, 2.7, '#7832dc', 0.4)
    trace(g, RUNES, h.x, h.z, 0.041, [['rgba(178, 122, 255, 0.85)', 1.4]])
    for (let i = 0; i < 4; i++) { g.save(); g.translate(h.x, h.z); g.rotate((i / 4) * TAU); trace(g, RUNE, 0, 0, 0.041, [['#f0d0ff', 1.3]]); g.restore() }
  },
  board_tesouro(g, h) {
    // Coins and stones left along the edges of the rows, thicker by the ends
    for (let i = 0; i < 90; i++) {
      const side = i % 2 ? 1 : -1, far = rnd(i, 1) ** 2, x = h.x + side * h.wide * (0.62 - far * 0.55), z = h.z + (rnd(i, 2) - 0.5) * (i % 3 ? 0.9 : 4.4), r = 0.055 + rnd(i, 3) * 0.035
      g.beginPath(); g.arc(x, z, r, 0, TAU)
      g.fillStyle = i % 11 === 0 ? '#e2513d' : i % 13 === 0 ? '#6ab8ff' : i % 4 ? '#d89a34' : '#ffd978'
      g.fill()
      g.strokeStyle = 'rgba(70, 38, 6, 0.95)'; g.lineWidth = 0.025; g.stroke()
    }
    for (const side of [-1, 1]) pool(g, h.x + side * h.wide * 0.55, h.z, 2.2, '#ffb446', 0.3)
  },
  board_solar(g, h, art) {
    stamp(g, art.sun, h.x, h.z, 3.6, 0.8)
    for (const side of [-1, 1]) pool(g, h.x + side * h.wide * 0.4, h.z, 1.9, '#fffadc', 0.24)
  },
  board_astral(g, h, art) {
    pool(g, h.x - h.wide * 0.34, h.z - 0.3, 3, '#3c82ff', 0.42)
    pool(g, h.x + h.wide * 0.34, h.z + 0.4, 3, '#be46e6', 0.36)
    for (const side of [-1, 1]) stamp(g, art.astral, h.x + side * h.wide * 0.36, h.z, h.wide * 0.72, 0.8, h.wide * 0.29)
    stamp(g, art.orrery, h.x, h.z, 4.4, 0.85)
  },
  board_esmeralda(g, h) {
    for (const [x, r] of [[-0.3, 1.5], [0.18, 1.2], [0.46, 1.4]]) pool(g, h.x + x * h.wide, h.z, r, '#ecffaa', 0.34) // through the canopy
    for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
      // Roots that come in from the ends
      const x = h.x + side * h.wide * 0.68, z = h.z - 1.7 + i * 1.15, d = -side
      trace(g, `M0 0C${d * 0.9} ${0.3 - rnd(i, 4) * 0.6} ${d * 1.3} ${rnd(i, 5) * 0.8 - 0.4} ${d * (1.7 + rnd(i, 6) * 1.6)} ${rnd(i, 7) - 0.5}`, x, z, 1, [['rgba(10, 26, 14, 0.9)', 0.17], ['#1f5634', 0.11], ['#3a8a52', 0.035]])
    }
    for (let i = 0; i < 70; i++) {
      const x = h.x + (rnd(i, 1) - 0.5) * h.wide * 1.25, z = h.z + (rnd(i, 2) - 0.5) * 4.6, turn = rnd(i, 3) * TAU
      g.fillStyle = i % 9 === 0 ? '#f0ffb0' : i % 5 === 0 ? '#c9a13a' : i % 2 ? '#2f7a48' : '#4fa868'
      g.beginPath()
      if (i % 9 === 0) g.arc(x, z, 0.06, 0, TAU) // a mushroom that gives light
      else g.ellipse(x, z, 0.11, 0.045, turn, 0, TAU)
      g.fill()
      if (i % 9 === 0) pool(g, x, z, 0.34, '#d8ff8a', 0.4)
    }
  },
  board_rosas(g, h) {
    // Fallen petals, and the brambles that come in from the ends
    for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
      const x = h.x + side * h.wide * 0.68, z = h.z - 1.7 + i * 1.15, d = -side
      trace(g, `M0 0C${d * 0.7} ${0.5 - rnd(i, 4)} ${d * 1.1} ${rnd(i, 5) - 0.5} ${d * (1.4 + rnd(i, 6) * 1.5)} ${rnd(i, 7) - 0.5}`, x, z, 1, [['rgba(8, 20, 10, 0.9)', 0.14], ['#2c5230', 0.08], ['#5a8a44', 0.025]])
    }
    for (let i = 0; i < 90; i++) {
      const x = h.x + (rnd(i, 1) - 0.5) * h.wide * 1.3, z = h.z + (rnd(i, 2) - 0.5) * 4.6
      g.fillStyle = i % 7 === 0 ? '#ffd0d4' : i % 3 ? '#b42c48' : '#e4566a'
      g.beginPath(); g.ellipse(x, z, 0.085, 0.05, rnd(i, 3) * TAU, 0, TAU); g.fill()
    }
  },
  board_baile(g, h) {
    for (const side of [-1, 1]) pool(g, h.x + side * h.wide * 0.4, h.z, 2.4, '#ffc46a', 0.3)
    // What the last ball left: ribbons and confetti
    for (let i = 0; i < 120; i++) {
      const x = h.x + (rnd(i, 1) - 0.5) * h.wide * 1.3, z = h.z + (rnd(i, 2) - 0.5) * 4.6
      g.save(); g.translate(x, z); g.rotate(rnd(i, 3) * TAU)
      g.fillStyle = ['#ffd66a', '#3ae0c0', '#e4466a', '#fff2e0', '#a066e0'][i % 5]
      g.fillRect(-0.05, -0.022, 0.1, 0.044); g.restore()
    }
  },
  board_mares(g, h) {
    for (const side of [-1, 1]) pool(g, h.x + side * h.wide * 0.45, h.z, 2.8, '#2ac0c0', 0.34)
    for (let i = 0; i < 46; i++) {
      // Shells and starfish, where the tide left them
      const side = i % 2 ? 1 : -1, x = h.x + side * h.wide * (0.66 - rnd(i, 1) ** 2 * 0.5), z = h.z + (rnd(i, 2) - 0.5) * 4.4, r = 0.07 + rnd(i, 3) * 0.05
      g.fillStyle = i % 5 === 0 ? '#f07f58' : i % 3 ? '#e8f2f0' : '#d8b89a'
      g.beginPath()
      if (i % 5 === 0) for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU + i, q = k % 2 ? r * 0.45 : r * 1.3; g.lineTo(x + Math.cos(a) * q, z + Math.sin(a) * q) }
      else g.arc(x, z, r, Math.PI, 0)
      g.closePath(); g.fill()
      g.strokeStyle = 'rgba(4, 20, 26, 0.9)'; g.lineWidth = 0.02; g.stroke()
    }
  },
  board_aurora(g, h, art) {
    for (const [x, color] of [[-0.5, '#3cd48c'], [0, '#5a7ae0'], [0.5, '#9a5ae0']]) pool(g, h.x + x * h.wide, h.z, 2.8, color, 0.3)
    for (const side of [-1, 1]) stamp(g, art.flake, h.x + side * h.wide * 0.62, h.z, 1.3, 0.34)
  },
}

/*
 * tile: how the floor is laid (stone.js, TILES); tint: the colour of its stone; flame: from the heart of
 * the fire to its edge; light: what that fire gives, its strongest part being 1; air: what floats in it, in layers:
 * [the kind of mote (motes.js), how many, its two colours].
 */
const PLAIN = { tile: 'slabs', tint: [1, 1, 1], flame: ['#fff2b8', '#ffc24d', '#f27821', '#a83017'], light: FIRE, air: null }
export const BOARDS = {
  board_cripta: { tile: 'flags', tint: [0.76, 0.91, 1.17], flame: ['#ffffff', '#9fd4ff', '#2a6cff', '#143a8c'], light: [0.36, 0.64, 1], air: [['flake', 26, '#9fc8f0', '#e8f6ff'], ['drift', 10, '#7fb8ff', '#d8ecff'], ['glint', 12, '#a8dcff', '#ffffff'], ['wisp', 5, '#1c4a78', '#1a6a66']] },
  board_forja: { tile: 'iron', tint: [1.02, 0.78, 0.68], flame: ['#fff6d0', '#ffb040', '#f2591a', '#8c1c08'], light: [1, 0.46, 0.14], air: [['rise', 30, '#ff8a2a', '#ffd27a'], ['ember', 16, '#ff6a1a', '#ffb850'], ['wisp', 5, '#6a2408', '#7a3410']] },
  board_lanterna: { tile: 'long', tint: [1.16, 0.92, 0.64], flame: ['#fff6d8', '#ffd070', '#f0982e', '#8c4a10'], light: [1, 0.68, 0.32], air: [['drift', 22, '#ffb85a', '#ffe6a8'], ['rise', 10, '#ff9a3a', '#ffd88a'], ['petal', 10, '#d8502a', '#f0a04a'], ['wisp', 6, '#5a3a12', '#6a3a10']] },
  board_salao_cinzas: { tile: 'ash', tint: [0.98, 0.93, 0.9], flame: ['#ffe6c0', '#ff9a40', '#d8521a', '#5a1608'], light: [1, 0.48, 0.18], air: [['fall', 26, '#d8d0c4', '#a89a8c'], ['ember', 16, '#ff8a30', '#ffc060'], ['rise', 10, '#ff6a20', '#ffb050'], ['wisp', 5, '#5a2410', '#4a3a32']] },
  board_sombras: { tile: 'black', tint: [0.86, 0.72, 1.1], flame: ['#fbeeff', '#c99aff', '#7a3ad8', '#3a1480'], light: [0.72, 0.42, 1], air: [['drift', 20, '#a35cff', '#f0d0ff'], ['rise', 16, '#7a3ad8', '#c99aff'], ['wisp', 9, '#3a1470', '#561c88'], ['glint', 8, '#d8a8ff', '#ffffff']] },
  board_tesouro: { tile: 'vault', tint: [1.22, 0.95, 0.6], flame: ['#fffbe0', '#ffdc78', '#e8a432', '#8a5210'], light: [1, 0.74, 0.32], air: [['glint', 30, '#ffc04a', '#fff0c0'], ['petal', 12, '#e8a432', '#ffdc78'], ['drift', 10, '#ffcf6a', '#fff0c0'], ['wisp', 4, '#5a3a0c', '#6a4410']] },
  board_solar: { tile: 'marble', tint: [1.2, 1.05, 0.78], flame: ['#fffef0', '#ffe88a', '#ffb52e', '#b06a10'], light: [1, 0.8, 0.44], air: [['rise', 22, '#ffd25a', '#fffbe6'], ['drift', 14, '#ffe08a', '#fffbe6'], ['glint', 12, '#ffe8a0', '#ffffff'], ['wisp', 6, '#6a4a14', '#70501c']] },
  board_astral: { tile: 'sky', tint: [0.62, 0.68, 1.3], flame: ['#ffffff', '#bfe6ff', '#7a8cff', '#3a2a9c'], light: [0.52, 0.66, 1], air: [['glint', 26, '#8fdcff', '#e0c4ff'], ['drift', 16, '#7aa8ff', '#e0c4ff'], ['rise', 10, '#9a7aff', '#bfe6ff'], ['wisp', 8, '#1c3a8c', '#5a1c78']] },
  board_rosas: { tile: 'flags', tint: [1.12, 0.88, 0.86], flame: ['#fff4ec', '#ffb0a8', '#e8405a', '#6a1028'], light: [1, 0.56, 0.5], air: [['petal', 28, '#e4566a', '#ffc0c8'], ['drift', 12, '#ff9aa8', '#ffe8d8'], ['glint', 6, '#ffd0d4', '#ffffff'], ['wisp', 5, '#5a1428', '#1c4a24']] },
  board_baile: { tile: 'long', tint: [1.2, 0.84, 0.72], flame: ['#fff8e0', '#ffdc80', '#f0a03a', '#8a4410'], light: [1, 0.74, 0.4], air: [['petal', 20, '#3ae0c0', '#ffd66a'], ['glint', 20, '#ffe08a', '#ffffff'], ['drift', 12, '#ffcf6a', '#ff8ab0'], ['wisp', 4, '#5a1430', '#5a3a10']] },
  board_mares: { tile: 'marble', tint: [0.66, 0.98, 1.06], flame: ['#f0fffc', '#9af0e4', '#2ab0b8', '#0c4a66'], light: [0.44, 0.96, 1], air: [['rise', 26, '#8af0e8', '#f0fffc'], ['drift', 14, '#5ad0d0', '#c0fff4'], ['glint', 10, '#b0fff4', '#ffffff'], ['wisp', 6, '#0c4a5a', '#14605a']] },
  board_aurora: { tile: 'black', tint: [0.72, 1.0, 1.14], flame: ['#f4fffa', '#a8ffd8', '#4ad0a0', '#3a2a8c'], light: [0.5, 1, 0.84], air: [['flake', 24, '#c8f4ff', '#f4ffff'], ['drift', 14, '#6affc0', '#c0a0ff'], ['glint', 12, '#a8ffe0', '#ffffff'], ['wisp', 7, '#0c5a3c', '#3a1c78']] },
  board_esmeralda: { tile: 'moss', tint: [0.84, 1.02, 0.78], flame: ['#fbffe0', '#c8ff8a', '#58c04a', '#1a5a2a'], light: [0.62, 1, 0.5], air: [['drift', 24, '#8dff9a', '#f0ffb0'], ['petal', 18, '#4fa868', '#a8c84a'], ['glint', 6, '#d8ffb0', '#ffffff'], ['wisp', 6, '#1c5a2c', '#3a6a1c']] },
}
export const boardOf = (id) => BOARDS[id] || PLAIN

/* ── The pictures some of them paint with, asked for only when somebody wears the board ── */
const PICTURES = { board_cripta: { flake }, board_aurora: { flake }, board_solar: { sun }, board_astral: { astral, orrery } }
const loaded = new Map() // url → image
const pictureAt = async (url) => {
  if (!loaded.has(url)) {
    const image = new Image()
    image.src = url
    loaded.set(url, image.decode().then(() => image, () => { loaded.delete(url); return null })) // without it, the board does with its stone
  }
  return loaded.get(url)
}
/** { mine, theirs }: resolves with the pictures of both boards, by name. */
export async function picturesOf(boards) {
  const wanted = Object.assign({}, ...Object.values(boards).map(id => PICTURES[id]))
  return Object.fromEntries(await Promise.all(Object.entries(wanted).map(async ([name, url]) => [name, await pictureAt(url)])))
}

/** The part of the floor of each side, for whoever paints or fills it. region: the whole floor, { x, y, width, height }. */
export function halvesOf(a, region) {
  const half = (side) => {
    const melee = a.z[`${side}.melee`], ranged = a.z[`${side}.ranged`], mine = side === 'mine'
    return {
      side, x: (rowCentre(a, `${side}.melee`) + rowCentre(a, `${side}.ranged`)) / 2, z: (melee + ranged) / 2, wide: SLOTS * a.spacing, out: mine ? 1 : -1,
      x0: region.x, x1: region.x + region.width, z0: mine ? a.middle : region.y, z1: mine ? region.y + region.height : a.middle,
    }
  }
  return { mine: half('mine'), theirs: half('theirs') }
}

/** What both boards paint on the floor, on a canvas laid over it; null when neither does. spots: where their things stand (relics.js), for the dark under them. */
export function drawBoards(a, region, texels, boards, pictures, spots = []) {
  const painted = Object.entries(boards || {}).filter(([, id]) => PAINT[id])
  if (!painted.length) return null
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(region.width * texels)
  canvas.height = Math.round(region.height * texels)
  const g = canvas.getContext('2d'), halves = halvesOf(a, region)
  g.scale(canvas.width / region.width, canvas.height / region.height)
  g.translate(-region.x, -region.y)
  for (const [side, id] of painted) {
    const h = halves[side]
    g.save()
    g.beginPath(); g.rect(h.x0, h.z0, h.x1 - h.x0, h.z1 - h.z0); g.clip()
    PAINT[id](g, h, pictures)
    for (const s of spots) if (s.side === side) for (const r of [0.85, 0.6]) pool(g, s.x + 0.08, s.z + 0.05, r * s.size, '#000000', 0.7)
    g.restore()
  }
  return canvas
}
