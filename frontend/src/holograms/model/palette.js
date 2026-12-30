/*
 * The colour ramps of the figures: the ones of the cards' pixel art (scripts/pixel-art: faces.mjs,
 * card-kit.mjs and the heroes' kits), from dark to light, so that a figure is painted with the same
 * paint as its card. Plain data: the shader reads them from a texture of TONES x ramps (rampPixels).
 */
export const TONES = 7

const RAMPS = {
  // Skins
  pale: ['#0d0a12', '#2a1d2b', '#56363c', '#85594f', '#b3836a', '#d3ab87', '#ecd2ac'],
  blush: ['#120a0e', '#3a1c22', '#6e3a34', '#a8614a', '#d08d68', '#ecb98e', '#fbdcb4'],
  tan: ['#0c0910', '#271922', '#4d2d2c', '#774a38', '#a06b4b', '#c28f66', '#dfb688'],
  dark: ['#0a080d', '#1d141c', '#382329', '#573632', '#7a4f3f', '#9c6c50', '#c19069'],
  corpse: ['#0a0b10', '#1c2230', '#374250', '#5a6a6f', '#83958f', '#adbcab', '#d6dfc6'],
  ash: ['#0b0a11', '#25222f', '#474353', '#6f6b76', '#989398', '#beb9b4', '#e3ded0'],
  rot: ['#080b0b', '#17221d', '#2d3f2d', '#4a5f3b', '#6d834c', '#95a565', '#c2c98a'],
  orc: ['#070b0a', '#13211c', '#25392a', '#3b5535', '#577542', '#7c9855', '#a9bb75'],
  goblin: ['#080b08', '#17240f', '#2f4718', '#4f6f22', '#7b9a34', '#acc455', '#dde58a'],
  bone: ['#0c0a0e', '#29222a', '#50443f', '#7f6f5b', '#ad9b78', '#d3c49b', '#f1e7c4'],
  // Hair
  black: ['#07060b', '#100e17', '#1d1a27', '#2f2a3a', '#494257', '#6a6178'],
  brown: ['#0a070a', '#1c1114', '#33201d', '#503326', '#744d33', '#9b6e47'],
  red: ['#0d060a', '#2b0f14', '#541b1a', '#832e1f', '#b14a27', '#d97a3d'],
  blond: ['#100a0c', '#33211a', '#644423', '#9a722f', '#cda347', '#f0d480'],
  grey: ['#0a0a10', '#20202a', '#3b3b47', '#5f5f69', '#8b8a8d', '#b9b6af', '#dedacb'],
  white: ['#101018', '#2f313f', '#5a5d6a', '#8d9095', '#bec0ba', '#e6e4d4'],
  // Cloth and leather
  night: ['#06060a', '#0d0d15', '#171825', '#252839', '#393e54', '#565d76'],
  soot: ['#050507', '#0f0f17', '#1c1d2a', '#2e3042', '#484b60', '#6d7088', '#9ea1b2'],
  blood: ['#0a0509', '#1f0a12', '#3d0f19', '#641a21', '#8f2b29', '#bb4a37'],
  crimson: ['#0a0509', '#260a12', '#4d101a', '#7c1c22', '#ad3029', '#d9553a', '#f39a62'],
  moss: ['#07080a', '#111711', '#1e291c', '#304028', '#485b36', '#677a4a'],
  violet: ['#08060d', '#170f20', '#2b1a39', '#452a55', '#654173', '#8c6293'],
  plum: ['#0a0610', '#1e0f2a', '#3a1c4b', '#5c2f6e', '#834a91', '#ab72b2', '#d8aed4'],
  teal: ['#060a0c', '#0e1f24', '#17383c', '#235654', '#37786c', '#5f9f87', '#a3cfae'],
  blue: ['#06070d', '#0f1524', '#1a2640', '#2a3c5e', '#42597f', '#677fa1'],
  ice: ['#081018', '#12283a', '#1f4a63', '#36788f', '#62abba', '#a6dbdc', '#e8fbf4'],
  leather: ['#08060a', '#191114', '#2e1f1d', '#4a3329', '#6b4c38', '#91704f'],
  fur: ['#08070b', '#17131a', '#2b2329', '#46393a', '#68564f', '#92806c'],
  // Metal and stone
  steel: ['#07080d', '#171a24', '#2d323f', '#4b525e', '#757d85', '#a7aeae', '#dde0d6'],
  iron: ['#060609', '#12121a', '#22242e', '#373a44', '#545860', '#7c8083'],
  silver: ['#0a0c14', '#232a3a', '#465166', '#76849a', '#a9b8c8', '#d8e4ee', '#ffffff'],
  gold: ['#0e0809', '#321a12', '#613619', '#996022', '#cd9434', '#efc85c', '#fff0b0'],
  brass: ['#0f0a08', '#33200f', '#664018', '#9c6a24', '#cf9a3a', '#f0cb66', '#fff2b4'],
  sun: ['#1a0e06', '#4a2a0c', '#8a5414', '#c88a22', '#f0bc3a', '#ffe27a', '#fffbe0'],
  stone: ['#0a0a0f', '#1d1f2a', '#353945', '#525761', '#747a7f', '#9aa09d', '#c3c7bb'],
  sapphire: ['#04060f', '#0a1430', '#142a5c', '#1f4590', '#3a6cc4', '#6aa2ea', '#b8dcff'],
  frost: ['#06101a', '#103048', '#1c5a7c', '#3292b4', '#62c6e0', '#a8ecf4', '#f0ffff'],
  emerald: ['#030a06', '#0a2414', '#124a26', '#1c7a3a', '#2fae55', '#6ade86', '#c4ffd2'],
  // What gives its own light
  fire: ['#3a0d0c', '#7c1f12', '#c5461a', '#ee8226', '#fbbf45', '#fff0a8'],
  glowViolet: ['#2a0f45', '#4a1a7a', '#7a2ab0', '#a84ae0', '#c98aff', '#e8c8ff', '#ffffff'],
  glowGreen: ['#08301c', '#125c34', '#1f8a4c', '#3fc070', '#6af0b0', '#b8ffdc', '#ffffff'],
  glowBlue: ['#062a3a', '#0d4c6c', '#1a78a8', '#2aa8e0', '#5ad0ff', '#b8ecff', '#ffffff'],
  glowRed: ['#3a0608', '#6a0a10', '#a3141c', '#e0283a', '#ff5a4a', '#ffb0a0', '#ffffff'],
  glowAmber: ['#3a2006', '#6a3a0a', '#a35a0c', '#e08a1a', '#ffb43c', '#ffe08a', '#fffbe0'],
  // The cloth of the two skins of Zebedelfo (last: the sculpted figures name their ramps by number)
  shade: ['#010103', '#040309', '#0a0715', '#130d26', '#20143e', '#382268', '#6a44b4'],
  wraith: ['#0c0714', '#251a3c', '#4a3874', '#7360a8', '#a08cd2', '#c9b8f2', '#f0e8ff'],
  nebula: ['#0a0416', '#220b3c', '#4a1668', '#8a2a94', '#cc56b0', '#ff9ad2', '#ffe2f4'],
}

export const RAMP_NAMES = Object.keys(RAMPS)
const INDEX = Object.fromEntries(RAMP_NAMES.map((name, i) => [name, i]))

export function rampIndex(name) {
  const i = INDEX[name]
  if (i === undefined) throw new Error(`Unknown ramp: ${name}`)
  return i
}

const rgb = (hex) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))

/* The TONES colours of a ramp as [r, g, b]; shorter ramps are stretched over the same range */
const made = {}
const stretched = (name) => made[name] || (made[name] = (() => {
  const tones = RAMPS[name].map(rgb)
  return Array.from({ length: TONES }, (_, k) => {
    const x = (k / (TONES - 1)) * (tones.length - 1)
    const a = Math.floor(x), b = Math.min(tones.length - 1, a + 1), f = x - a
    return tones[a].map((c, i) => Math.round(c + (tones[b][i] - c) * f))
  })
})())

export const rampColor = (name, tone) => stretched(name)[tone]

/** RGBA pixels, TONES wide and one row per ramp, for the shader's texture. */
export function rampPixels() {
  const data = new Uint8Array(TONES * RAMP_NAMES.length * 4)
  RAMP_NAMES.forEach((name, row) => stretched(name).forEach((c, k) => data.set([...c, 255], (row * TONES + k) * 4)))
  return data
}

/* What each surface is made of: the shader paints its grain (material.js). */
export const MAT = {
  plain: 0, skin: 1, cloth: 2, leather: 3, metal: 4, gold: 5, bone: 6, stone: 7,
  scale: 8, glow: 9, face: 10, hair: 11, wood: 12, rune: 13, fur: 14,
  art: 15, // a sculpted figure: its own pictures (sculpt.js)
  pulse: 16, // light that is alive: it beats, and runs along what gives it (arsenal.js)
}
