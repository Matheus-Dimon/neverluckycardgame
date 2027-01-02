/*
 * What stands on the boards on sale besides the armies: the crystals of the crypt, the furnace of the forge, the
 * armillary sphere of the astral one... Two things each: a `great` one, as tall as a hero, and a `small` one. They
 * stand only where nobody does (spotsOf): never on a slot, on a hero's ground or on the way of who runs, nor
 * before anybody's figure. All those of a hall are one mesh, drawn at once, in the stone and the light of its
 * props (props.js); what floats or turns in them is moved by the graphics card, from the hour alone.
 */
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { widthOf } from './layout.js'
import { LIGHT } from './light.js'
import { SOLID } from './props.js'

const TAU = Math.PI * 2
/** The most room each takes, in units of the world: how far from its middle, and how tall. */
export const ROOM = { great: { radius: 0.54, height: 1.84 }, small: { radius: 0.47, height: 0.74 } }

/** Where they stand in an arrangement (layout.js): [{ side, which, x, z, turn, size }]. far: the z of the wall. */
export function spotsOf(a, far) {
  const left = -widthOf(a) / 2, right = -left, theirs = a.z['theirs.melee'], mine = a.z['mine.ranged']
  const spots = [
    { side: 'theirs', which: 'great', x: right + 1.3, z: theirs - 0.4, turn: -0.5, size: 1 },
    { side: 'theirs', which: 'small', x: left - 1.25, z: far + 0.75, turn: 0.5, size: 1 },
    { side: 'theirs', which: 'small', x: right + 1.75, z: far + 0.75, turn: -0.6, size: 1 },
    { side: 'mine', which: 'great', x: right + 1.2, z: mine + 0.3, turn: -0.4, size: 0.95 },
    { side: 'mine', which: 'great', x: left - 1, z: a.z['mine.melee'] + 0.55, turn: 0.5, size: 0.95 },
  ]
  // In the columns the rows leave free, when they are wide enough; on a phone there are the tab of the next draws and the life of my hero
  if (!a.phone && a.heroColumn >= 1.5) spots.push(
    { side: 'theirs', which: 'great', x: left + 0.48, z: theirs - 0.55, turn: 0.45, size: 0.92 },
    { side: 'mine', which: 'small', x: left + 0.1, z: mine + 0.45, turn: 0.4, size: 0.85 },
  )
  return spots
}

/* ── The pieces ── */
const round = (profile, sides) => new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0001), y)), sides)
const block = (w, h, d) => new THREE.BoxGeometry(w, h, d)
const gem = (r, tall = 1) => new THREE.OctahedronGeometry(r).scale(1, tall, 1)
const hoop = (r, thick, sides = 28) => new THREE.TorusGeometry(r, thick, 5, sides)
const rock = (r) => new THREE.DodecahedronGeometry(r)
/** What gets thinner along a way of its own: at(k) → [x, y, z, radius], k from 0 to 1. */
const limb = (at, steps = 9, sides = 6) => {
  const g = new THREE.CylinderGeometry(1, 1, 1, sides, steps, true), p = g.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const [x, y, z, r] = at(p.getY(i) + 0.5)
    p.setXYZ(i, x + p.getX(i) * r, y, z + p.getZ(i) * r)
  }
  return g
}
const ring = (n, make) => Array.from({ length: n }, (_, i) => make((i / n) * TAU, i)).flat()

/* Each piece: [shape, colour, { at, turn, shine, glow: how much light of its own, spin: turns in TAU seconds, bob: how far it floats, round: the axis it turns on (x, z) }] */
const ICE = [0.42, 0.72, 0.98], FROST = [0.8, 0.93, 1], GRAVE = [0.34, 0.4, 0.48], IRON = [0.2, 0.19, 0.21], BRICK = [0.36, 0.19, 0.14], LAVA = [1, 0.46, 0.1], WOOD = [0.3, 0.17, 0.09], PAPER = [1, 0.72, 0.34], ASHEN = [0.5, 0.46, 0.43]
const NIGHT = [0.13, 0.09, 0.2], RUNE = [0.72, 0.42, 1], GOLD = [0.86, 0.6, 0.2], MARBLE = [0.82, 0.77, 0.66], RUBY = [0.95, 0.16, 0.2], SKY = [0.4, 0.68, 1], DUSK = [0.3, 0.26, 0.5], MOSS = [0.24, 0.42, 0.2], SAP = [0.5, 1, 0.5], BARK = [0.3, 0.21, 0.13], STEM = [0.72, 0.74, 0.55]
const BLOOM = [0.86, 0.16, 0.28], BLUSH = [1, 0.62, 0.66], THORN = [0.22, 0.36, 0.17], STATUE = [0.7, 0.66, 0.6], VELVET = [0.52, 0.07, 0.14], PLUME = [0.12, 0.62, 0.56], REEF = [0.98, 0.42, 0.3], SHELL = [0.94, 0.9, 0.86], SUNKEN = [0.42, 0.56, 0.56], NORTH = [0.36, 1, 0.66], DUSKY = [0.66, 0.42, 1]

const crystal = (x, z, r, tall, lean = 0, way = 0) => [[round([[r * 0.75, 0], [r, tall * 0.16], [r * 0.82, tall * 0.74], [0, tall]], 6), ICE, { at: [x, 0, z], turn: [Math.sin(way) * lean, 0, -Math.cos(way) * lean], shine: 0.9, glow: 0.3 }]]
const lantern = (x, y, z, s, more = {}) => [
  [block(s, s * 1.25, s), PAPER, { at: [x, y, z], glow: 0.85, ...more }],
  ...[-1, 1].flatMap(i => [-1, 1].map(j => [block(s * 0.14, s * 1.34, s * 0.14), WOOD, { at: [x + i * s * 0.5, y, z + j * s * 0.5], ...more }])),
  [round([[s * 0.86, 0], [s * 0.3, s * 0.42], [0, s * 0.5]], 4), IRON, { at: [x, y + s * 0.64, z], turn: [0, Math.PI / 4, 0], shine: 0.5, ...more }],
  [block(s * 1.16, s * 0.12, s * 1.16), IRON, { at: [x, y - s * 0.66, z], shine: 0.5, ...more }],
]
const coins = (n, r, high, seed) => Array.from({ length: n }, (_, i) => {
  const a = i * 2.4 + seed, far = Math.sqrt((i + 0.5) / n), y = high * (1 - far) + 0.03
  return [round([[0, 0], [0.062, 0], [0.062, 0.022], [0, 0.022]], 8), i % 9 === 4 ? RUBY : i % 7 === 3 ? SKY : [1, 0.76, 0.28], { at: [Math.cos(a) * far * r, y, Math.sin(a) * far * r], turn: [Math.sin(i * 1.7) * 0.7, 0, Math.cos(i * 2.3) * 0.7], shine: 0.9 }]
})
const mushroom = (x, z, r, tall, lean = 0) => [
  [limb(k => [x + lean * k * k, tall * 0.86 * k, z, r * (0.34 - 0.12 * k)], 4, 7), STEM, { glow: 0.06 }],
  [round([[r * 0.2, -r * 0.1], [r * 0.98, -r * 0.08], [r, 0.02], [r * 0.82, r * 0.34], [r * 0.4, r * 0.56], [0, r * 0.62]], 12), [0.3, 0.78, 0.42], { at: [x + lean, tall * 0.86, z], glow: 0.42 }],
  ...ring(5, (a, i) => [[new THREE.IcosahedronGeometry(r * 0.13), [0.95, 1, 0.72], { at: [x + lean + Math.cos(a + i) * r * 0.62, tall * 0.86 + r * 0.42, z + Math.sin(a + i) * r * 0.62], glow: 1 }]]),
]

/** A rose, open to the sky and a little to one side. */
const bloom = (x, y, z, r, color = BLOOM, more = {}) => [
  ...[[1, 0, 6], [0.68, 0.22, 5], [0.38, 0.4, 3]].flatMap(([out, up, n], k) => ring(n, (a) => { const b = a + k * 0.5; return [[new THREE.SphereGeometry(r * 0.46, 5, 3).scale(1, 0.55, 1), k === 1 ? color.map(v => v * 0.78) : color, { at: [x + Math.cos(b) * r * out * 0.62, y + r * up, z + Math.sin(b) * r * out * 0.62], turn: [Math.sin(b) * 0.5, 0, -Math.cos(b) * 0.5], glow: 0.1 + 0.1 * k, ...more }]] })),
  [new THREE.IcosahedronGeometry(r * 0.2), [1, 0.8, 0.4], { at: [x, y + r * 0.55, z], glow: 0.7, ...more }],
]
/** A mask, looking ahead: two cheeks, a nose and the dark of its eyes. */
const mask = (x, y, z, s, color, more = {}) => [
  [new THREE.SphereGeometry(s, 10, 7).scale(1, 0.72, 0.42), color, { at: [x, y, z], shine: 0.8, ...more }], [gem(s * 0.2, 1.8), color, { at: [x, y - s * 0.12, z + s * 0.44], shine: 0.8, ...more }],
  ...[-1, 1].map(i => [new THREE.SphereGeometry(s * 0.25, 7, 5).scale(1.25, 0.66, 0.5), [0.04, 0.02, 0.05], { at: [x + i * s * 0.42, y + s * 0.12, z + s * 0.33], ...more }]),
]
/** A branch of coral from (x, y, z), and the two it has. */
const coral = (x, y, z, tall, way, color = REEF) => [[0, 1, 0], [0.5, 0.55, 0.9], [0.3, 0.6, -0.8]].map(([from, long, lean]) => [limb(k => [x + Math.cos(way) * tall * (0.16 * from + Math.sin(lean) * long * 0.5 * k), y + tall * (from + long * k * 0.8), z + Math.sin(way) * tall * (Math.sin(lean) * long * 0.5 * k), tall * 0.07 * (1 - 0.6 * k)], 4, 5), color, { glow: 0.14 }])
const cord = (a, b, r = 0.008) => limb(k => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, r], 1, 4)

/** fires: [x, y, z, size] of a flame, in the colours of its board; glows: the same, of only its light. */
export const RELICS = {
  board_cripta: {
    great: { parts: () => [...crystal(0, 0, 0.19, 1.5), ...crystal(-0.2, 0.08, 0.13, 0.95, 0.24, Math.PI), ...crystal(0.2, 0.04, 0.14, 1.1, 0.2, 0), ...crystal(0.06, 0.24, 0.11, 0.6, 0.35, 1.3), ...crystal(-0.12, 0.25, 0.08, 0.42, 0.4, 2.1), ...crystal(0.3, 0.2, 0.07, 0.34, 0.3, 0.6),
      [round([[0.44, 0], [0.38, 0.07], [0, 0.1]], 9), FROST, { glow: 0.1 }],
      ...ring(3, (a, i) => [[gem(0.05 + i * 0.012, 1.8), FROST, { at: [Math.cos(a) * 0.36, 1 + i * 0.22, Math.sin(a) * 0.36], glow: 0.7, spin: 0.5, bob: 0.05 }]])], glows: [[0, 0.5, 0.2, 0.65]] },
    small: { parts: () => [[block(0.5, 0.1, 0.34), GRAVE, { at: [0, 0.05, 0] }], [block(0.36, 0.34, 0.11), GRAVE, { at: [0, 0.27, -0.03], turn: [-0.08, 0, 0.05] }], [round([[0, -0.055], [0.18, -0.055], [0.18, 0.055], [0, 0.055]], 14), GRAVE, { at: [-0.02, 0.44, -0.045], turn: [Math.PI / 2 - 0.08, 0, 0] }],
      [block(0.045, 0.24, 0.02), ICE, { at: [0, 0.34, 0.035], glow: 0.9 }], [block(0.16, 0.045, 0.02), ICE, { at: [0, 0.38, 0.035], glow: 0.9 }], ...crystal(0.25, 0.1, 0.08, 0.52, 0.2, 0), ...crystal(-0.25, 0.12, 0.06, 0.34, 0.25, 3)], glows: [[0, 0.1, 0.15, 0.36]] },
  },
  board_forja: {
    great: { parts: () => [[round([[0.46, 0], [0.46, 0.12], [0.4, 0.16], [0.38, 0.62], [0.27, 0.9], [0.19, 1.02], [0.17, 1.42], [0.23, 1.46], [0.23, 1.54], [0.13, 1.54]], 12), BRICK, {}],
      ...[0.2, 0.66, 1.03].map((y, i) => [hoop([0.41, 0.385, 0.2][i], 0.022, 18), IRON, { at: [0, y, 0], turn: [Math.PI / 2, 0, 0], shine: 0.7 }]),
      [block(0.34, 0.3, 0.1), LAVA, { at: [0, 0.38, 0.34], glow: 1.1 }], ...[-0.1, 0, 0.1].map(x => [block(0.03, 0.32, 0.03), IRON, { at: [x, 0.38, 0.405], shine: 0.6 }]), [block(0.44, 0.07, 0.14), IRON, { at: [0, 0.57, 0.35], shine: 0.6 }], [block(0.44, 0.07, 0.2), IRON, { at: [0, 0.2, 0.36], shine: 0.6 }],
      ...ring(5, (a) => [[block(0.035, 0.16, 0.03), LAVA, { at: [Math.cos(a) * 0.335, 0.78, Math.sin(a) * 0.335], turn: [0, -a + Math.PI / 2, 0], glow: 0.9 }]])], fires: [[0, 1.5, 0, 0.5]], glows: [[0, 0.3, 0.4, 0.50]] },
    small: { parts: () => [[round([[0.25, 0], [0.22, 0.05], [0.22, 0.26], [0.24, 0.28], [0, 0.28]], 10), WOOD, {}], [block(0.2, 0.1, 0.2), IRON, { at: [0, 0.33, 0], shine: 0.5 }], [block(0.44, 0.14, 0.24), IRON, { at: [0.02, 0.45, 0], shine: 0.7 }], [round([[0, 0], [0.05, 0.04], [0.085, 0.2], [0.085, 0.2], [0, 0.2]], 8), IRON, { at: [-0.38, 0.47, 0], turn: [0, 0, -Math.PI / 2], shine: 0.7 }],
      [block(0.46, 0.035, 0.07), LAVA, { at: [0.05, 0.54, 0.02], turn: [0, 0.3, 0], glow: 1.2 }], [block(0.1, 0.09, 0.19), ASHEN, { at: [0.2, 0.6, -0.06], turn: [0, 0.5, 0], shine: 0.7 }], [block(0.3, 0.03, 0.03), WOOD, { at: [0.08, 0.6, 0.02], turn: [0, 0.5, 0] }]], glows: [[0, 0.35, 0.1, 0.32]] },
  },
  board_lanterna: {
    great: { parts: () => [[round([[0.24, 0], [0.24, 0.08], [0.16, 0.14], [0.09, 0.2], [0, 0.2]], 8), ASHEN, {}], [limb(k => [0.02 * Math.sin(k * 5), 1.68 * k, 0, 0.055 - 0.015 * k], 6, 7), WOOD, {}], [block(0.86, 0.055, 0.06), WOOD, { at: [0, 1.52, 0] }],
      ...[-1, 1].flatMap(s => [[block(0.3, 0.035, 0.04), WOOD, { at: [s * 0.15, 1.38, 0], turn: [0, 0, s * 0.8] }], [block(0.014, 0.24, 0.014), IRON, { at: [s * 0.36, 1.4, 0] }], ...lantern(s * 0.36, 1.1 - (s > 0 ? 0.12 : 0), 0, 0.19, { bob: 0.018 }), [block(0.03, 0.16, 0.03), RUBY, { at: [s * 0.36, 0.87 - (s > 0 ? 0.12 : 0), 0], bob: 0.018, glow: 0.2 }]]),
      ...lantern(0, 1.78 - 0.14, 0, 0.14)], glows: [[-0.36, 0.95, 0.1, 0.40], [0.36, 0.83, 0.1, 0.40], [0, 1.5, 0.1, 0.32]] },
    small: { parts: () => [...lantern(-0.14, 0.24, 0, 0.27), ...lantern(0.2, 0.16, 0.1, 0.18), ...lantern(0.16, 0.5, -0.16, 0.12, { bob: 0.05 })], glows: [[-0.14, 0.15, 0.15, 0.43], [0.2, 0.08, 0.2, 0.29]] },
  },
  board_salao_cinzas: {
    great: { parts: () => [[block(0.66, 0.12, 0.66), ASHEN, { at: [0, 0.06, 0] }], [round([[0.3, 0], [0.3, 0.05], [0.25, 0.1], [0.23, 0.16], [0.215, 1.06], [0.25, 1.1], [0.25, 1.16], [0, 1.12]], 10), ASHEN, { at: [0, 0.12, 0] }], ...ring(10, a => [[block(0.035, 0.86, 0.035), [0.3, 0.27, 0.26], { at: [Math.cos(a) * 0.222, 0.72, Math.sin(a) * 0.222], turn: [0, -a, 0] }]]),
      [limb(k => [0.1 + 0.05 * Math.sin(k * 9), 0.3 + 0.85 * k, 0.208, 0.018], 7, 4), LAVA, { glow: 1 }], [limb(k => [-0.14 + 0.06 * Math.sin(k * 7), 0.2 + 0.5 * k, 0.185, 0.016], 6, 4), LAVA, { glow: 1 }],
      [rock(0.13), ASHEN, { at: [0.34, 0.11, 0.22] }], [rock(0.08), ASHEN, { at: [-0.33, 0.07, 0.28] }], ...ring(4, (a, i) => [[rock(0.05 + 0.01 * i), ASHEN, { at: [Math.cos(a) * 0.3, 1.42 + 0.09 * (i % 2), Math.sin(a) * 0.3], spin: 0.25, bob: 0.06 }]])], fires: [[0, 1.2, 0, 0.62]], glows: [[0.05, 0.4, 0.3, 0.32]] },
    small: { parts: () => [[round([[0.17, 0], [0.15, 0.04], [0.05, 0.08], [0.035, 0.3], [0.06, 0.33], [0, 0.34]], 8), GOLD, { shine: 0.8 }], ...[-1, 1].map(s => [limb(k => [s * 0.25 * Math.sin(k * 1.57), 0.27 - 0.07 * Math.sin(k * 3.14) + 0.12 * k, 0, 0.02], 6, 5), GOLD, { shine: 0.8 }]), ...[-1, 0, 1].map(s => [round([[0.045, 0], [0.04, 0.14], [0, 0.14]], 7), FROST, { at: [s * 0.25, s ? 0.39 : 0.34, 0], glow: 0.25 }]), [rock(0.1), ASHEN, { at: [0.28, 0.08, 0.14] }], [rock(0.07), ASHEN, { at: [-0.26, 0.06, 0.16] }]], fires: [[-0.25, 0.51, 0, 0.17], [0, 0.46, 0, 0.2], [0.25, 0.51, 0, 0.17]] },
  },
  board_sombras: {
    great: { parts: () => [[block(0.7, 0.1, 0.7), NIGHT, { at: [0, 0.05, 0], shine: 0.3 }], [round([[0.32, 0], [0.2, 1.05], [0, 1.3]], 4), NIGHT, { at: [0, 0.1, 0], turn: [0, Math.PI / 4, 0], shine: 0.5 }],
      ...[0, 1, 2, 3].map(i => { const y = 0.32 + i * 0.23, out = 0.226 - (y - 0.1) * 0.081; return [block(i % 2 ? 0.03 : 0.13, i % 2 ? 0.14 : 0.03, 0.03), RUNE, { at: [i % 2 ? 0.03 : 0, y, out], glow: 1 }] }), ...[0, 1, 2].map(i => [block(0.1 - i * 0.02, 0.028, 0.03), RUNE, { at: [-0.02 + i * 0.02, 0.38 + i * 0.23, 0.226 - (0.28 + i * 0.23) * 0.081], turn: [0, 0, 0.8 - i * 0.7], glow: 1 }]),
      [gem(0.1, 1.5), RUNE, { at: [0, 1.58, 0], glow: 0.9, spin: 0.9, bob: 0.05 }], ...ring(5, (a, i) => [[gem(0.055 + 0.012 * (i % 3), 2), NIGHT, { at: [Math.cos(a) * 0.4, 0.75 + 0.16 * (i % 3), Math.sin(a) * 0.4], turn: [0.3, 0, 0.3], shine: 0.9, glow: 0.12, spin: -0.4, bob: 0.07 }]]), [hoop(0.4, 0.012, 30), RUNE, { at: [0, 0.92, 0], turn: [Math.PI / 2 + 0.25, 0, 0], glow: 0.9, spin: 0.6, bob: 0.04 }]], glows: [[0, 1.2, 0.1, 0.43], [0, 0.3, 0.3, 0.36]] },
    small: { parts: () => [[round([[0.36, 0], [0.3, 0.035], [0.12, 0.05], [0, 0.03]], 12), NIGHT, { glow: 0.1 }], ...ring(4, (a, i) => { const t = 0.42 + 0.06 * (i % 3), c = Math.cos(a + 0.4), s = Math.sin(a + 0.4); return [[limb(k => { const out = 0.1 + 0.3 * Math.sin(k * 2.6); return [c * out, t * 1.3 * Math.sin(k * 1.75), s * out, 0.066 * (1 - k * 0.85)] }, 10, 6), [0.25, 0.12, 0.42], { shine: 0.7, glow: 0.1 }], [new THREE.IcosahedronGeometry(0.03), RUNE, { at: [c * 0.25, t * 1.28, s * 0.25], glow: 1 }]] }), [gem(0.07, 1.4), RUNE, { at: [0, 0.3, 0], glow: 1, spin: 1, bob: 0.05 }]], glows: [[0, 0.15, 0.1, 0.40]] },
  },
  board_tesouro: {
    great: { parts: () => [[round([[0.46, 0], [0.4, 0.14], [0.28, 0.32], [0.14, 0.45], [0, 0.48]], 11), [0.7, 0.45, 0.12], { shine: 0.7 }], ...coins(46, 0.44, 0.48, 0.3),
      [round([[0.13, 0], [0.12, 0.03], [0.035, 0.07], [0.03, 0.26], [0.1, 0.32], [0.19, 0.46], [0.2, 0.62], [0.17, 0.62], [0.15, 0.5], [0, 0.42]], 12), GOLD, { at: [0, 0.44, 0], shine: 0.95 }], ...ring(6, a => [[gem(0.034, 1.3), RUBY, { at: [Math.cos(a) * 0.19, 0.95, Math.sin(a) * 0.19], glow: 0.5 }]]),
      [gem(0.15, 1.35), [0.98, 0.3, 0.26], { at: [0, 1.42, 0], shine: 0.9, glow: 0.45, spin: 0.7, bob: 0.06 }], ...ring(6, (a, i) => [[round([[0, 0], [0.05, 0], [0.05, 0.018], [0, 0.018]], 8), [1, 0.78, 0.3], { at: [Math.cos(a) * 0.3, 1.22 + 0.1 * (i % 3), Math.sin(a) * 0.3], turn: [1.2, a, 0], shine: 0.9, glow: 0.2, spin: -0.8, bob: 0.05 }]]),
      [block(0.03, 0.6, 0.07), FROST, { at: [-0.27, 0.5, 0.1], turn: [0, 0.4, 0.35], shine: 0.9 }], [block(0.05, 0.035, 0.22), GOLD, { at: [-0.36, 0.74, 0.12], turn: [0, 0.4, 0.35], shine: 0.9 }], [block(0.03, 0.13, 0.03), RUBY, { at: [-0.39, 0.82, 0.12], turn: [0, 0.4, 0.35] }]], glows: [[0, 1.05, 0.1, 0.40]] },
    small: { parts: () => [[block(0.56, 0.24, 0.34), WOOD, { at: [0, 0.14, 0] }], [round([[0, 0], [0.17, 0], [0.17, 0.56], [0, 0.56]], 10), WOOD, { at: [0.28, 0.4, -0.2], turn: [0, 0, Math.PI / 2] }], ...[-0.24, 0, 0.24].flatMap(x => [[block(0.05, 0.26, 0.36), GOLD, { at: [x, 0.14, 0], shine: 0.8 }], [hoop(0.175, 0.016, 14), GOLD, { at: [x, 0.4, -0.2], turn: [0, Math.PI / 2, 0], shine: 0.8 }]]), [block(0.5, 0.06, 0.28), [1, 0.76, 0.28], { at: [0, 0.27, 0], shine: 0.9, glow: 0.35 }], ...coins(16, 0.2, 0.1, 1).map(([g, c, o]) => [g, c, { ...o, at: [o.at[0] * 1.2, o.at[1] + 0.27, o.at[2] * 0.7] }]), ...coins(9, 0.38, 0, 2).map(([g, c, o]) => [g, c, { ...o, at: [o.at[0], o.at[1], Math.abs(o.at[2]) + 0.0] }]), [block(0.1, 0.12, 0.03), GOLD, { at: [0, 0.18, 0.185], shine: 0.9 }]], glows: [[0, 0.25, 0.1, 0.36]] },
  },
  board_solar: {
    great: { parts: () => [[block(0.62, 0.1, 0.62), MARBLE, { at: [0, 0.05, 0] }], [round([[0.28, 0], [0.28, 0.05], [0.2, 0.1], [0.17, 0.74], [0.2, 0.78], [0.27, 0.86], [0.27, 0.92], [0, 0.92]], 14), MARBLE, { at: [0, 0.1, 0] }], ...[0.17, 0.86].map((y, i) => [hoop([0.225, 0.2][i], 0.024, 20), GOLD, { at: [0, y, 0], turn: [Math.PI / 2, 0, 0], shine: 0.9 }]),
      [new THREE.IcosahedronGeometry(0.17, 1), [1, 0.8, 0.34], { at: [0, 1.4, 0], glow: 0.75, spin: 0.55, bob: 0.03 }], // a sun, which has to be one from every side
      ...[0, Math.PI / 2].flatMap(way => [[hoop(0.22, 0.02, 20), GOLD, { at: [0, 1.4, 0], turn: [0, way, 0], shine: 0.9, glow: 0.15, spin: 0.55, bob: 0.03 }],
        ...ring(8, (a, i) => { const long = i % 2 ? 0.1 : 0.16, r = 0.24 + long / 2; return [[gem(0.05, long * 10).scale(0.8, 1, 0.8).rotateZ(a - Math.PI / 2), i % 2 ? GOLD : [1, 0.74, 0.26], { at: [Math.cos(a) * r * Math.cos(way), 1.4 + Math.sin(a) * r, -Math.cos(a) * r * Math.sin(way)], turn: [0, way, 0], shine: 0.9, glow: 0.3, spin: 0.55, bob: 0.03 }]] })])], glows: [[0, 1, 0.1, 0.61]] },
    small: { parts: () => [[round([[0.14, 0], [0.13, 0.04], [0.06, 0.07], [0.19, 0.24], [0.2, 0.34], [0.1, 0.46], [0.09, 0.52], [0.14, 0.56], [0.1, 0.56], [0, 0.5]], 14), MARBLE, {}], [hoop(0.2, 0.02, 20), GOLD, { at: [0, 0.32, 0], turn: [Math.PI / 2, 0, 0], shine: 0.9 }], [hoop(0.1, 0.018, 16), GOLD, { at: [0, 0.49, 0], turn: [Math.PI / 2, 0, 0], shine: 0.9 }], ...[-1, 1].map(s => [hoop(0.085, 0.018, 12), GOLD, { at: [s * 0.17, 0.44, 0], shine: 0.9 }]), ...ring(7, a => [[block(0.02, 0.1, 0.02), GOLD, { at: [Math.cos(a) * 0.19, 0.24, Math.sin(a) * 0.19], glow: 0.3, shine: 0.9 }]])], fires: [[0, 0.52, 0, 0.3]] },
  },
  board_astral: {
    great: { parts: () => [[round([[0.3, 0], [0.3, 0.05], [0.2, 0.1], [0.07, 0.18], [0.05, 0.44], [0.12, 0.52], [0.05, 0.56], [0, 0.56]], 12), GOLD, { shine: 0.85 }], ...ring(3, a => [[gem(0.05, 1.2), SKY, { at: [Math.cos(a) * 0.26, 0.09, Math.sin(a) * 0.26], glow: 0.8 }]]),
      [new THREE.IcosahedronGeometry(0.13, 1), [0.7, 0.86, 1], { at: [0, 1.06, 0], glow: 0.95, spin: 0.4 }], [hoop(0.43, 0.02, 36), GOLD, { at: [0, 1.06, 0], shine: 0.9, spin: 0.35 }], [hoop(0.36, 0.018, 32), [0.75, 0.8, 1], { at: [0, 1.06, 0], turn: [1.1, 0, 0.3], shine: 0.9, glow: 0.15, spin: -0.6 }], [hoop(0.29, 0.016, 28), GOLD, { at: [0, 1.06, 0], turn: [0.6, 0.8, 0], shine: 0.9, spin: 0.95 }], [hoop(0.445, 0.012, 36), SKY, { at: [0, 1.06, 0], turn: [Math.PI / 2 + 0.4, 0, 0], glow: 0.8, spin: 0.2 }],
      ...[[0.43, 0, RUBY, 0.35], [-0.36, 0.05, [1, 0.72, 0.4], -0.6], [0.28, -0.07, [0.8, 0.55, 1], 0.95]].map(([x, y, c, spin]) => [new THREE.IcosahedronGeometry(0.05, 1), c, { at: [x, 1.06 + y, 0], glow: 0.55, spin }])], glows: [[0, 0.7, 0.1, 0.54]] },
    small: { parts: () => [[rock(0.2).scale(1.3, 0.8, 1), DUSK, { at: [0, 0.26, 0], bob: 0.05 }], [round([[0, -0.2], [0.14, 0], [0, 0.02]], 6), DUSK, { at: [0.02, 0.18, 0], bob: 0.05 }], ...[[0, 0, 0.3, 0], [-0.12, 0.05, 0.2, 0.35], [0.13, 0.03, 0.18, -0.35]].map(([x, z, t, l]) => [round([[0.03, 0], [0.05, t * 0.2], [0.04, t * 0.7], [0, t]], 6), SKY, { at: [x, 0.36, z], turn: [0, 0, l], shine: 0.9, glow: 0.55, bob: 0.05 }]), ...ring(4, (a, i) => [[rock(0.035 + 0.01 * (i % 2)), DUSK, { at: [Math.cos(a) * 0.34, 0.3 + 0.07 * (i % 3), Math.sin(a) * 0.34], spin: 0.4, bob: 0.06 }]])], glows: [[0, 0.3, 0.1, 0.36]] },
  },
  board_rosas: {
    // An angel the garden is keeping
    great: { parts: () => [[block(0.5, 0.16, 0.5), STATUE, { at: [0, 0.08, 0] }], [round([[0.22, 0], [0.2, 0.05], [0.16, 0.3], [0.13, 0.62], [0.16, 0.8], [0.1, 0.92], [0.05, 0.96], [0, 0.96]], 10), STATUE, { at: [0, 0.16, 0] }], [new THREE.SphereGeometry(0.095, 10, 8), STATUE, { at: [0, 1.17, 0.02] }], [hoop(0.13, 0.014, 20), GOLD, { at: [0, 1.34, -0.02], turn: [1.2, 0, 0], shine: 0.9, glow: 0.5, bob: 0.02 }],
      ...[-1, 1].flatMap(s => [...[0, 1, 2, 3].map(i => [limb(k => [s * (0.08 + (0.36 - 0.05 * i) * k), 0.96 - 0.1 * i + (0.5 - 0.17 * i) * k - 0.14 * k * k, -0.1 - 0.05 * k, 0.05 * (1 - 0.75 * k)], 5, 5), STATUE, {}]), [limb(k => [s * (0.13 - 0.1 * k), 0.95 - 0.2 * k, 0.05 + 0.13 * k, 0.036], 3, 5), STATUE, {}]]),
      [limb(k => { const a = k * 11; return [Math.cos(a) * (0.25 - 0.08 * k), 0.14 + 0.72 * k, Math.sin(a) * (0.25 - 0.08 * k), 0.02 * (1 - 0.5 * k)] }, 24, 5), THORN, {}], ...bloom(0.0, 0.78, 0.2, 0.085, BLOOM), ...[[2.2, 0.2], [5.2, 0.42], [7.6, 0.62]].flatMap(([a, k]) => bloom(Math.cos(a) * 0.24, 0.16 + 0.72 * k, Math.sin(a) * 0.24, 0.06, k > 0.5 ? BLUSH : BLOOM)), ...bloom(0.3, 0.06, 0.26, 0.09), ...bloom(-0.3, 0.05, 0.24, 0.075, BLUSH)], glows: [[0, 1.1, 0.15, 0.4], [0, 0.3, 0.3, 0.34]] },
    // A stone basin that gave up on water
    small: { parts: () => [[round([[0.2, 0], [0.16, 0.04], [0.07, 0.08], [0.07, 0.16], [0.26, 0.28], [0.28, 0.33], [0.22, 0.32], [0, 0.29]], 12), STATUE, {}], [new THREE.SphereGeometry(0.2, 9, 6).scale(1, 0.55, 1), THORN, { at: [0, 0.34, 0] }], ...bloom(0, 0.45, 0.02, 0.1), ...bloom(0.16, 0.38, 0.08, 0.075, BLUSH), ...bloom(-0.15, 0.39, 0.07, 0.08), ...bloom(0.02, 0.37, 0.18, 0.06, BLUSH), ...bloom(-0.03, 0.38, -0.16, 0.07), [limb(k => [0.2 + 0.16 * k, 0.3 - 0.27 * k * k, 0.1 + 0.1 * k, 0.016], 5, 4), THORN, {}]], glows: [[0, 0.35, 0.15, 0.36]] },
  },
  board_baile: {
    // A candelabrum that wears what everybody wears
    great: { parts: () => [[round([[0.3, 0], [0.28, 0.05], [0.12, 0.1], [0.05, 0.2], [0.045, 0.5], [0.09, 0.56], [0.045, 0.62], [0.035, 1.05], [0.06, 1.1], [0, 1.12]], 12), GOLD, { shine: 0.9 }], ...ring(3, a => [[new THREE.SphereGeometry(0.055, 7, 5), GOLD, { at: [Math.cos(a) * 0.25, 0.06, Math.sin(a) * 0.25], shine: 0.9 }]]),
      ...ring(5, a => [[limb(k => [Math.cos(a) * 0.38 * Math.sin(k * 1.57), 1.08 - 0.16 * Math.sin(k * 3.14) + 0.14 * k, Math.sin(a) * 0.38 * Math.sin(k * 1.57), 0.02], 7, 5), GOLD, { shine: 0.9 }], [round([[0.05, 0], [0.055, 0.02], [0.03, 0.025], [0.03, 0.15], [0, 0.15]], 7), SHELL, { at: [Math.cos(a) * 0.38, 1.22, Math.sin(a) * 0.38], glow: 0.2 }]]), [round([[0.035, 0], [0.035, 0.2], [0, 0.2]], 7), SHELL, { at: [0, 1.12, 0], glow: 0.2 }],
      ...mask(0, 0.8, 0.09, 0.17, [1, 0.78, 0.36], { glow: 0.14 }), ...[-2, -1, 0, 1, 2].flatMap(i => [[limb(k => [Math.sin(i * 0.42) * (0.1 + 0.26 * k), 0.86 + Math.cos(i * 0.42) * (0.04 + 0.27 * k), 0.06, 0.016 + 0.026 * Math.sin(k * 2.6)], 5, 5), PLUME, { shine: 0.5, glow: 0.1 }], [new THREE.IcosahedronGeometry(0.026), [1, 0.82, 0.36], { at: [Math.sin(i * 0.42) * 0.34, 0.86 + Math.cos(i * 0.42) * 0.29, 0.1], glow: 0.7 }]])],
      fires: [0, 1, 2, 3, 4].map(i => [Math.cos(i * TAU / 5) * 0.38, 1.37, Math.sin(i * TAU / 5) * 0.38, 0.16]).concat([[0, 1.33, 0, 0.18]]), glows: [[0, 0.6, 0.25, 0.42]] },
    // A cushion, and the mask nobody came back for
    small: { parts: () => [[round([[0.2, 0], [0.18, 0.04], [0.12, 0.08], [0.11, 0.24], [0.17, 0.28], [0.2, 0.33], [0, 0.33]], 8), GOLD, { shine: 0.8 }], [block(0.4, 0.09, 0.32), VELVET, { at: [0, 0.37, 0], turn: [0.1, 0, 0] }], ...[-1, 1].flatMap(i => [-1, 1].map(j => [new THREE.IcosahedronGeometry(0.03), GOLD, { at: [i * 0.2, 0.36 - 0.015 * j, j * 0.16], shine: 0.9 }])), ...mask(0, 0.54, 0.02, 0.15, SHELL, { glow: 0.1 }), ...[-1, 0, 1].map(i => [limb(k => [0.1 + Math.sin(i * 0.5 + 0.5) * 0.2 * k, 0.6 + Math.cos(i * 0.5 + 0.3) * 0.13 * k, -0.02, 0.022 * Math.sin(0.5 + k * 2.4)], 4, 5), PLUME, { glow: 0.2 }]), ...bloom(-0.24, 0.05, 0.22, 0.07)], glows: [[0, 0.4, 0.2, 0.38]] },
  },
  board_mares: {
    // A column of the nave, with who lives there now
    great: { parts: () => [[block(0.6, 0.12, 0.6), SUNKEN, { at: [0, 0.06, 0] }], [round([[0.27, 0], [0.27, 0.05], [0.21, 0.1], [0.19, 0.94], [0.16, 1.0], [0, 0.94]], 12), SUNKEN, { at: [0, 0.12, 0] }], ...ring(12, a => [[block(0.022, 0.78, 0.022), [0.26, 0.38, 0.4], { at: [Math.cos(a) * 0.2, 0.62, Math.sin(a) * 0.2], turn: [0, -a, 0] }]]),
      ...coral(0.1, 1.02, 0.02, 0.44, 0.3), ...coral(-0.1, 1.0, 0.06, 0.34, 2.7, [0.95, 0.56, 0.7]), ...coral(0.34, 0.02, 0.2, 0.3, 0.8), ...coral(-0.32, 0.02, 0.24, 0.24, 2.4, [1, 0.7, 0.36]),
      // The clam on top, and what it keeps
      ...[-1, 1].map(s => [round([[0, 0], [0.15, 0.03], [0.17, 0.07], [0.15, 0.06], [0, 0.03]], 11), SHELL, { at: [0, 1.1 + (s > 0 ? 0.13 : 0), s > 0 ? -0.1 : 0.02], turn: [s > 0 ? -2.2 : 0.1, 0, 0], shine: 0.6 }]), [new THREE.IcosahedronGeometry(0.07, 1), [0.9, 1, 1], { at: [0, 1.22, 0.05], glow: 0.9, bob: 0.02 }],
      ...ring(5, (a, i) => [[new THREE.IcosahedronGeometry(0.022 + 0.008 * (i % 3), 1), [0.6, 0.95, 1], { at: [Math.cos(a) * 0.36, 0.6 + 0.2 * i, Math.sin(a) * 0.36], glow: 0.6, spin: 0.35, bob: 0.1 }]])], glows: [[0, 1.05, 0.2, 0.48], [0.2, 0.15, 0.3, 0.32]] },
    small: { parts: () => [[rock(0.2).scale(1.5, 0.6, 1.1), SUNKEN, { at: [0, 0.09, 0] }], ...[-1, 1].map(s => [round([[0, 0], [0.22, 0.05], [0.26, 0.12], [0.23, 0.1], [0, 0.05]], 13), s > 0 ? BLUSH : SHELL, { at: [0, s > 0 ? 0.3 : 0.18, s > 0 ? -0.15 : 0], turn: [s > 0 ? -2.0 : 0.12, 0, 0], shine: 0.6 }]), [new THREE.IcosahedronGeometry(0.09, 1), [0.92, 1, 1], { at: [0, 0.32, 0.05], glow: 1, bob: 0.015 }], ...coral(0.3, 0.02, 0.06, 0.32, 0.4), ...coral(-0.3, 0.02, 0.02, 0.24, 2.6, [1, 0.7, 0.36])], glows: [[0, 0.25, 0.15, 0.42]] },
  },
  board_aurora: {
    // A harp of ice. The wind plays it
    great: { parts: () => [[rock(0.3).scale(1.25, 0.42, 1), FROST, { at: [0, 0.07, 0], glow: 0.06 }], [limb(k => [-0.3 + 0.03 * Math.sin(k * 3), 0.1 + 1.42 * k, 0, 0.05 - 0.012 * k], 6, 6), ICE, { shine: 0.9, glow: 0.25 }], [limb(k => [-0.28 + 0.66 * k, 0.16 + 1.05 * k ** 1.5, 0, 0.085 - 0.035 * k], 8, 6), ICE, { shine: 0.9, glow: 0.2 }], [limb(k => [-0.3 + 0.68 * k, 1.5 - 0.42 * Math.sin(k * 2.6), 0, 0.045], 9, 6), FROST, { shine: 0.9, glow: 0.25 }],
      ...Array.from({ length: 8 }, (_, i) => { const k = 0.12 + i * 0.1, x = -0.3 + 0.68 * k, j = (x + 0.28) / 0.66; return [cord([x, 0.16 + 1.05 * j ** 1.5, 0], [x, 1.5 - 0.42 * Math.sin(k * 2.6), 0]), NORTH.map((v, c) => v + (DUSKY[c] - v) * (i / 7)), { glow: 1.3 }] }),
      [gem(0.075, 2), FROST, { at: [-0.3, 1.62, 0], glow: 0.9, bob: 0.02 }], ...crystal(0.3, 0.22, 0.08, 0.42, 0.3, 0.6), ...crystal(-0.3, 0.24, 0.07, 0.34, 0.3, 2.4)], glows: [[0, 0.8, 0.15, 0.52], [0, 0.15, 0.3, 0.32]] },
    // Shards, and a note that froze on its way out
    small: { parts: () => [...crystal(-0.1, -0.04, 0.1, 0.52, 0.12, 2.8), ...crystal(0.13, 0.02, 0.08, 0.4, 0.24, 0.3), ...crystal(0.0, 0.16, 0.06, 0.26, 0.3, 1.6), ...crystal(-0.26, 0.12, 0.05, 0.22, 0.3, 3), [round([[0.36, 0], [0.3, 0.05], [0, 0.07]], 9), FROST, { glow: 0.1 }],
      [new THREE.SphereGeometry(0.05, 8, 6).scale(1.25, 0.8, 0.8), NORTH, { at: [0.16, 0.5, 0.06], glow: 1, bob: 0.03 }], [block(0.016, 0.17, 0.016), NORTH, { at: [0.214, 0.585, 0.06], glow: 1, bob: 0.03 }], [block(0.07, 0.03, 0.016), DUSKY, { at: [0.245, 0.65, 0.06], turn: [0, 0, -0.4], glow: 1, bob: 0.03 }]], glows: [[0, 0.2, 0.15, 0.4]] },
  },
  board_esmeralda: {
    great: { parts: () => [[round([[0.44, 0], [0.38, 0.06], [0.2, 0.11], [0, 0.12]], 10), MOSS, {}], ...mushroom(-0.03, -0.06, 0.34, 1.34, 0.05), ...mushroom(0.24, 0.14, 0.19, 0.78, 0.04), ...mushroom(-0.27, 0.18, 0.16, 0.52, -0.02), ...mushroom(0.03, 0.31, 0.09, 0.26),
      ...ring(7, (a, i) => [[limb(k => [Math.cos(a) * (0.2 + 0.22 * k), 0.32 * Math.sin(k * 2.2), Math.sin(a) * (0.2 + 0.22 * k), 0.022 * (1 - k * 0.8)], 4, 4), i % 2 ? [0.2, 0.55, 0.26] : [0.36, 0.72, 0.3], {}]]), ...ring(4, (a, i) => [[new THREE.IcosahedronGeometry(0.022), SAP, { at: [Math.cos(a) * 0.4, 0.8 + 0.2 * i, Math.sin(a) * 0.4], glow: 1.2, spin: 0.5 - 0.2 * (i % 2), bob: 0.09 }]])], glows: [[0, 0.85, 0.2, 0.54], [0.24, 0.45, 0.25, 0.29]] },
    small: { parts: () => [[rock(0.22).scale(1, 1.35, 0.75), [0.36, 0.38, 0.34], { at: [-0.05, 0.27, -0.04], turn: [0.1, 0.3, 0.06] }], [rock(0.19).scale(1.05, 0.6, 0.9), MOSS, { at: [-0.05, 0.5, -0.05], turn: [0, 0.6, 0] }], [hoop(0.075, 0.014, 14), SAP, { at: [-0.03, 0.3, 0.145], glow: 1 }], [block(0.018, 0.2, 0.02), SAP, { at: [-0.03, 0.28, 0.15], glow: 1 }], ...mushroom(0.24, 0.1, 0.12, 0.34), ...mushroom(-0.28, 0.14, 0.08, 0.2), [limb(k => [0.05 + 0.3 * k, 0.1 * Math.sin(k * 3.1), -0.1 + 0.3 * k, 0.045 * (1 - 0.7 * k)], 6, 5), BARK, {}]], glows: [[0.1, 0.15, 0.2, 0.32]] },
  },
}

const VERT = `
attribute vec4 aStuff;
attribute vec4 aLive; // the axis it turns on (x, z), how fast, how far it floats
attribute float aGlow;
uniform float uTime;
varying vec4 vStuff;
varying vec3 vWorld;
varying vec3 vNormalW;
varying float vGlow;
void main() {
  float a = uTime * aLive.z, c = cos(a), s = sin(a);
  mat2 turn = mat2(c, -s, s, c);
  vec3 p = position, n = normal;
  p.xz = turn * (p.xz - aLive.xy) + aLive.xy;
  n.xz = turn * n.xz;
  p.y += aLive.w * sin(uTime * 1.3 + aLive.x * 3.0 + aLive.w * 90.0);
  vStuff = aStuff;
  vGlow = aGlow * (0.84 + 0.16 * sin(uTime * 2.1 + aLive.x * 5.0 + position.y * 3.0));
  vWorld = p;
  vNormalW = n;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`
const FRAG = `${LIGHT}${SOLID}
varying vec4 vStuff;
varying vec3 vWorld;
varying vec3 vNormalW;
varying float vGlow;
void main() {
  vec3 n = normalize(vNormalW);
  vec3 c = solid(vStuff.rgb, vStuff.a, n, vWorld);
  c *= mix(NL_COLD, NL_WARM, smoothstep(0.35, 0.7, dot(n, nlKeyDir()) * 0.5 + 0.5));
  c *= mix(0.5, 1.0, smoothstep(0.0, 0.35, vWorld.y));
  c *= 0.8 + 0.4 * step(0.5, solidHash(floor(vWorld * 19.0 + n * 0.01))) * step(vGlow, 0.05); // worn, in patches
  c += vStuff.rgb * nlUpTo(nlTorches(vWorld, n), 1.0) * 0.7;
  // Dark where it turns away from who looks, as the line round the figures
  float facing = abs(dot(n, normalize(cameraPosition - vWorld)));
  c *= mix(0.3, 1.0, smoothstep(0.1, 0.5, facing));
  c += vStuff.rgb * vGlow * (0.55 + 0.45 * facing);
  c *= min(1.0, 1.0 / max(nlMost(c), 0.001)); // bright, but never washed out
  gl_FragColor = vec4(nlAir(c, vWorld, 0.35), 1.0);
}`

/** One of them, made: { geometry, fires, glows }, standing at the spot. */
export function relicAt({ parts, fires = [], glows = [] }, { x = 0, z = 0, turn = 0, size = 1 } = {}) {
  const place = new THREE.Matrix4().makeRotationY(turn).scale(new THREE.Vector3(size, size, size)).setPosition(x, 0, z), v = new THREE.Vector3()
  const made = parts().map(([shape, color, { at = [0, 0, 0], turn: [rx, ry, rz] = [0, 0, 0], shine = 0, glow = 0, spin = 0, bob = 0 }]) => {
    shape.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(...at)).applyMatrix4(place)
    const g = shape.index ? shape.toNonIndexed() : shape
    if (g !== shape) shape.dispose()
    g.computeVertexNormals() // (flat sides, hard edges)
    const n = g.getAttribute('position').count
    for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name)
    const fill = (name, values) => g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(n * values.length).map((_, i) => values[i % values.length]), values.length))
    fill('aStuff', [...color, shine]); fill('aLive', [x, z, spin, bob * size]); fill('aGlow', [glow])
    return g
  })
  const geometry = mergeGeometries(made)
  made.forEach(g => g.dispose())
  const moved = (list) => list.map(([a, b, c, s]) => { v.set(a, b, c).applyMatrix4(place); return { x: v.x, y: v.y, z: v.z, size: s * size } })
  return { geometry, fires: moved(fires), glows: moved(glows) }
}

/**
 * All those of a hall, in one mesh, and the fires and the light they bring (for the flames of arena.js); null with no board worn.
 * boards: { mine, theirs }; light: light.js; time: the clock of the hall.
 */
export function relics(spots, boards, light, time) {
  const made = spots.filter(s => RELICS[boards[s.side]]).map(s => ({ side: s.side, ...relicAt(RELICS[boards[s.side]][s.which], s) }))
  if (!made.length) return null
  const geometry = mergeGeometries(made.map(m => m.geometry))
  made.forEach(m => m.geometry.dispose())
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...light, uTime: time }, side: THREE.DoubleSide }))
  mesh.frustumCulled = false
  const all = (what) => made.flatMap(m => m[what].map(f => ({ ...f, side: m.side })))
  return { mesh, fires: all('fires'), glows: all('glows') }
}
