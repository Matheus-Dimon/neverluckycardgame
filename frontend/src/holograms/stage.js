import * as THREE from 'three'
import { cardById, heroCard, plan, standIn } from './figures.js'
import { danceOf } from './dances.js'
import { SCHOOLS, themeOf } from './themes.js'
import { armsOf, weaponOf, wornBy } from './weapons.js'
import { looksForStage } from './index.js'
import { Losses, Watchdog } from './watchdog.js'
import { quality } from '../utils/quality.js'
import { GAIT, follow, restPose, running, standing, strideDrop, striking, writePose } from './body.js'
import { modeOf, modelGeometry, modelMaterial, modelTextures, modelUniforms, skinTexture } from './model/material.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { dropAt, downUniforms, restFor, writeDown } from './model/pose.js'
import { artImage } from './model/sculpt.js'

/*
 * The stage of the holograms: one canvas over the page, one WebGL context, one orthographic camera
 * in the page's own pixels (world x = px, world y = -py), so a figure stands exactly on its card.
 *
 * The figures are solid models built from code (model/), on a stone pedestal, one for every card and
 * hero. They move like puppets brought to life: the figure bends, twists, squashes and stretches in the
 * vertex shader, following the principles of animation — anticipation before each blow, a short freeze
 * when it lands (hit-stop), follow-through and a sway that lags behind (secondary motion), arcs when
 * they leap. From the hip down the shader walks the legs, swings the robes and sways the tails (GAIT
 * below); the arms, the knees, the weight on the feet and the head are in body.js and model/material.js.
 * Nothing turns like a showcase: each figure faces one way (FACING). A unit stands while it may strike
 * and until it does; once it has struck, or when it comes into the field unable to strike yet, it is
 * down on one knee, or its creature's equivalent (model/pose.js), until it may strike (data-spent,
 * BattlefieldLane). Heroes always stand.
 * What a look (skin) does is drawn into the figure itself (frost, void, gold, embers, smoke, flames,
 * sun, stars, leaves) and in particles shaped like what they are, never plain dots or rings.
 * See index.js for what it promises about performance; the numbers that keep them are here.
 */

// The art's colours go to the screen as they are, pixel for pixel: no colour management
THREE.ColorManagement.enabled = false

/*
 * The models (model/build.js: their meshes and roster) are a chunk of their own, fetched with the
 * stage (index.js). Should it not come, the cards keep their own art and no figure stands on them.
 */
let models = null
const modelsReady = Promise.all([import('./model/build.js'), import('./model/roster.js')]).then(([m, { ROSTER }]) => { models = { ...m, ROSTER } }, (error) => {
  console.warn('Holograms: models not loaded', error)
  models = { specOf: () => null }
})

const BASE_Z = 290 // over the cards and the board, under the combat effects (300) and every panel
const SPOT_Z = 950 // a preview (SkinPeek is 900)
const SCAN_MS = 300
const IDLE_FRAME = 1000 / 30
const DISPOSE_AFTER = 30000
const IDLE_FRAME_LIGHT = 1000 / 20
const MEASURE_MS = 100 // how often the cards' places are read
const COVER_MS = 1000 // how often it is asked whether a panel covers a card
const KEEP_BODIES = 40 // built models kept for the next unit of the same card (least recently used go first)
const RUNE = 0.55 // how bright the pedestal's runes are, in the colour of the side
const TAKE = 0.45 // how far a gesture moves a model's arm (radians) before it takes the arm over from its rest
const FIGURE_ORDER = -1 // figures are drawn before the sparks, columns and ornaments that light over them
const BIG_PREVIEW = 150 // px of height from which a preview gets the finer figure
const TILT = 0.38 // the board is seen from a little above
// A figure on the field: its size by the card's width, where its feet stand and how far above the
// card it may reach, so that it stays off the lane above (both by the card's height)
const FIGURE = { width: 1.1, max: 165, feet: 0.64, over: 0.27 }
// How far the front of the pedestal shows under the feet, by the figure's size: its radius (0.258)
// seen from above plus its thickness. The feet go up as far as needed for it to stand on the card's
// attack and health, never over them (on a phone they take most of the card)
const PLINTH_DROP = 0.258 * Math.sin(TILT) + 0.062 * Math.cos(TILT)
// A hero on their altar (.hero-holo): its size by the altar's width and height, where the base rests
const HERO = { width: 1.5, height: 0.87, max: 300, feet: 0.91 }
// The same hero in a preview: the base (0.82 of their size) stays inside the place given to it
const SPOT_HERO = { width: 1.15, height: 0.84, feet: 0.89 }
const COLUMN = 0.4 // how bright the solar frame's column of light is at its foot
const FADE_IN = 700, DEATH = 900, HIT = 380, HIT_STOP = 70
/** How long the pose holds when a blow lands (ms): the harder it is, the longer. */
const holdOf = (style, damage) => (style === 'melee' ? Math.max(HIT_STOP, Math.min(130, 52 + damage * 9)) : HIT_STOP)
/** Who strikes in person crouches, leaves the floor and lands (ms) a moment before the blow, which falls at `D`. */
const leapOf = (D) => ({ leaves: Math.min(170, D * 0.24), lands: D - 150 })
const ART_WAIT = 1500 // the longest a figure waits for its own picture before showing without it
const CRUMBLE = 550 // turned to stone, a figure stands this long before it breaks (CRUMBLE_AT in useBoardFX)
const SLUMP = 380 // how long the stone takes to set and the body to give way
/*
 * Which way each figure faces (radians from the camera): the armies turned against each other in three
 * quarters, which shows the volume and the bent knee; the heroes, who command, nearly to the front.
 */
const FACING = { mine: 0.85, theirs: -0.65, hero: 0.3, spot: 0.4, heroSpot: 0.2 }
/*
 * Going down on one knee once it has struck and is back in its place, and getting up again when it may
 * strike: the units of a side one after the other (up to RISE_SPREAD apart), and at once if it has to act.
 */
const KNEEL_MS = 520, KNEEL_WAIT = 90, RISE_MS = 440, RISE_SPREAD = 220, RISE_TO_ACT_MS = 120

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
/**
 * How a figure dies, by the kind its card was marked with (choreography/ops/death.js, data-death):
 * the colour it fades to and how its body goes. Each one also moves its own way, so they tell apart
 * without colour. slump: how far it bends and gives way (below 0 it straightens up); shake and freq:
 * the shudder's size (of its height) and period (ms); sink: how much it sinks into the pedestal; rise:
 * how much it lifts (of its height); flicker: the colour comes and goes; jerk: it moves in steps.
 */
const DEATH_LOOK = {
  stone: { tint: [0.95, 0.9, 0.82], slump: 1, shake: 0.025, freq: 12 },
  ice: { tint: [0.78, 0.92, 1.15], slump: 0.12, shake: 0.012, freq: 5 },
  lightning: { tint: [1.05, 1.05, 1.2], slump: 0.6, shake: 0.05, freq: 4, flicker: true },
  melt: { tint: [0.55, 0.5, 0.45], slump: 0.9, shake: 0.006, freq: 20, sink: 0.4 },
  holy: { tint: [1.2, 1.08, 0.78], slump: -0.3, shake: 0, freq: 12, rise: 0.1 },
  fire: { tint: [1.15, 0.6, 0.32], slump: 0.8, shake: 0.03, freq: 7 },
  thrown: { tint: [0.9, 0.86, 0.8], slump: 1.6, shake: 0.015, freq: 10 },
  machine: { tint: [0.72, 0.74, 0.78], slump: 0.9, shake: 0.04, freq: 30, jerk: true },
  legendary: { tint: [1.2, 1.0, 0.6], slump: 0.5, shake: 0.03, freq: 9, rise: 0.04 },
}

const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))
const out = (t) => 1 - (1 - clamp(t, 0, 1)) ** 3
const lerp = (a, b, t) => a + (b - a) * t
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }
const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
/** How far over the straight way what a figure lets go passes: low, so that it is seen to be fast. */
const arcOf = (from, to) => Math.min(80, Math.hypot(to.x - from.x, to.y - from.y) * 0.08)
/** Whether the unit of this card has struck and cannot strike again yet (BattlefieldLane marks its place). */
const isSpent = (el) => !!el?.closest('[data-spent]')

/* ── Shaders ───────────────────────────────────────────────── */
const DOT_VERT = `
attribute float aSeed;
attribute float aAlpha;
attribute float aScale;
attribute vec3 aColor;
attribute float aCell; // its own shape of the atlas, counted from 1; 0: the one of all
uniform float uCell;
uniform float uSize;
uniform float uTime;
uniform float uPR;
uniform float uSpin;
varying float vA;
varying float vRot;
varying float vCell;
varying vec3 vColor;
void main() {
  vA = aAlpha;
  vCell = aCell > 0.5 ? aCell - 1.0 : uCell;
  vColor = aColor;
  vRot = aSeed * 6.2832 + uTime * (aSeed - 0.5) * uSpin;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = uSize * aScale * uPR * (0.8 + 0.4 * aSeed);
}`
const DOT_FRAG = `
uniform sampler2D uAtlas;
uniform vec3 uColor;
uniform vec3 uCore;
uniform float uAlpha;
uniform float uOwnColor;
varying float vA;
varying float vRot;
varying float vCell;
varying vec3 vColor;
void main() {
  vec2 p = gl_PointCoord - 0.5;
  float c = cos(vRot), s = sin(vRot);
  p = vec2(c * p.x - s * p.y, s * p.x + c * p.y) + 0.5;
  if (p.x < 0.0 || p.y < 0.0 || p.x > 1.0 || p.y > 1.0) discard;
  vec2 uv = (vec2(mod(vCell + 0.5, 4.0) - 0.5, floor((vCell + 0.5) / 4.0)) + p) / 4.0;
  vec4 t = texture2D(uAtlas, uv);
  if (t.a < 0.04) discard;
  vec3 col = uOwnColor > 1.5 ? mix(vColor, uCore, t.r) : uOwnColor > 0.5 ? vColor : mix(uColor, uCore, t.r);
  gl_FragColor = vec4(col, t.a * vA * uAlpha);
}`
const LINE_VERT = `
varying float vY;
void main() { vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`
const LINE_FRAG = `
uniform vec3 uColor;
uniform float uAlpha;
uniform float uTime;
varying float vY;
void main() { gl_FragColor = vec4(uColor, (1.0 - vY) * uAlpha * (0.7 + 0.3 * sin(uTime * 6.0 + vY * 12.0))); }`

/* ── Shapes of the particles: an atlas drawn once, 4 x 4 cells ── */
const CELL = { spark: 0, snow: 1, void: 2, coin: 3, ember: 4, smoke: 5, flame: 6, ray: 7, star: 8, leaf: 9, shard: 10, pixel: 11, swirl: 12, rune: 13, planet: 14, tree: 15 }
function drawAtlas() {
  const S = 128
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = S * 4
  const g = canvas.getContext('2d')
  const cell = (n, draw) => {
    g.save()
    g.translate((n % 4) * S + S / 2, Math.floor(n / 4) * S + S / 2)
    draw(g)
    g.restore()
  }
  // Red is how much of the core colour (the bright middle), alpha the shape
  const core = (r0, r1) => {
    const grad = g.createRadialGradient(0, 0, r0, 0, 0, r1)
    grad.addColorStop(0, 'rgba(255,255,255,1)')
    grad.addColorStop(1, 'rgba(0,0,0,1)')
    return grad
  }
  const poly = (pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath() }
  cell(CELL.spark, () => { g.fillStyle = core(0, 50); poly([[0, -58], [10, -10], [58, 0], [10, 10], [0, 58], [-10, 10], [-58, 0], [-10, -10]]); g.fill() })
  cell(CELL.snow, () => {
    g.strokeStyle = core(0, 56); g.lineWidth = 9; g.lineCap = 'round'
    for (let k = 0; k < 6; k++) {
      g.save(); g.rotate((k * Math.PI) / 3)
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -52); g.moveTo(0, -30); g.lineTo(-14, -42); g.moveTo(0, -30); g.lineTo(14, -42); g.stroke()
      g.restore()
    }
  })
  cell(CELL.void, () => {
    g.fillStyle = core(0, 50)
    g.beginPath(); g.arc(0, 0, 44, 0.3, Math.PI * 1.7); g.arc(14, -6, 30, Math.PI * 1.6, 0.5, true); g.closePath(); g.fill()
  })
  cell(CELL.coin, () => {
    g.fillStyle = 'rgba(60,0,0,1)'; g.beginPath(); g.ellipse(0, 0, 36, 50, 0, 0, Math.PI * 2); g.fill()
    g.fillStyle = core(0, 44); g.beginPath(); g.ellipse(0, 0, 27, 40, 0, 0, Math.PI * 2); g.fill()
    g.fillStyle = 'rgba(255,255,255,1)'; g.fillRect(-6, -24, 12, 48)
  })
  cell(CELL.ember, () => { g.fillStyle = core(0, 40); poly([[0, -60], [14, 0], [0, 40], [-14, 0]]); g.fill() })
  cell(CELL.smoke, () => {
    g.fillStyle = 'rgba(40,0,0,0.75)'
    for (const [x, y, r] of [[-18, 8, 30], [16, 10, 28], [0, -14, 32], [24, -14, 18], [-26, -10, 18]]) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill() }
  })
  cell(CELL.flame, () => {
    g.fillStyle = core(4, 56)
    g.beginPath(); g.moveTo(0, -60); g.bezierCurveTo(30, -20, 38, 10, 30, 30); g.bezierCurveTo(22, 52, -22, 52, -30, 30); g.bezierCurveTo(-38, 10, -10, -10, 0, -60); g.fill()
  })
  cell(CELL.ray, () => { g.fillStyle = core(0, 60); poly([[0, -62], [6, 0], [0, 62], [-6, 0]]); g.fill() })
  cell(CELL.star, () => {
    g.fillStyle = core(0, 52)
    const pts = []
    for (let k = 0; k < 10; k++) { const r = k % 2 ? 22 : 56, a = (k * Math.PI) / 5 - Math.PI / 2; pts.push([Math.cos(a) * r, Math.sin(a) * r]) }
    poly(pts); g.fill()
  })
  cell(CELL.leaf, () => {
    g.fillStyle = core(10, 56)
    g.beginPath(); g.moveTo(0, -58); g.quadraticCurveTo(42, -10, 0, 58); g.quadraticCurveTo(-42, -10, 0, -58); g.fill()
    g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -50); g.lineTo(0, 50); g.stroke()
  })
  cell(CELL.shard, () => { g.fillStyle = core(0, 58); poly([[0, -60], [26, 10], [8, 54], [-22, 20]]); g.fill() })
  // Two arms round a heart: a galaxy, or the mouth of the night
  cell(CELL.swirl, () => {
    const glow = g.createRadialGradient(0, 0, 4, 0, 0, 62)
    glow.addColorStop(0, 'rgba(255,0,0,0.75)'); glow.addColorStop(0.3, 'rgba(70,0,0,0.34)'); glow.addColorStop(0.8, 'rgba(0,0,0,0.26)'); glow.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = glow; g.beginPath(); g.arc(0, 0, 62, 0, Math.PI * 2); g.fill()
    g.lineCap = 'round'
    for (const from of [0, Math.PI]) for (let k = 0; k < 60; k++) {
      const at = (c) => [Math.cos(from + c * 5.2) * (8 + c * 47), Math.sin(from + c * 5.2) * (8 + c * 47)], c = k / 60
      g.strokeStyle = `rgba(${Math.round(210 * (1 - c))},0,0,${(0.85 - 0.45 * c).toFixed(3)})`
      g.lineWidth = 7 + 9 * Math.sin(Math.min(1, c * 1.25) * Math.PI)
      g.beginPath(); g.moveTo(...at(c)); g.lineTo(...at(c + 1 / 60)); g.stroke()
    }
  })
  cell(CELL.rune, () => {
    g.strokeStyle = core(0, 60); g.lineWidth = 9; g.lineCap = 'square'
    g.beginPath()
    for (const [x, y, u, v] of [[0, -50, 0, 50], [0, -34, 26, -14], [26, -14, 0, 4], [0, 4, -28, 24], [-28, -30, 0, -10], [14, 36, 30, 20]]) { g.moveTo(x, y); g.lineTo(u, v) }
    g.stroke()
  })
  cell(CELL.planet, () => {
    const lit = g.createRadialGradient(-12, -14, 2, 0, 0, 34)
    lit.addColorStop(0, 'rgba(230,0,0,1)'); lit.addColorStop(0.45, 'rgba(60,0,0,1)'); lit.addColorStop(1, 'rgba(0,0,0,0.75)')
    g.fillStyle = lit; g.beginPath(); g.arc(0, 0, 32, 0, Math.PI * 2); g.fill()
    g.strokeStyle = 'rgba(255,0,0,1)'; g.lineWidth = 6; g.rotate(-0.4); g.beginPath(); g.ellipse(0, 0, 54, 14, 0, -0.35, Math.PI + 0.35); g.stroke()
  })
  // The oldest tree of the wood, seen from far: its boughs and its leaves
  cell(CELL.tree, () => {
    g.lineCap = 'round'
    for (const s of [-1, 1]) for (const [x0, y0, x1, y1, x2, y2, w] of [[0, 62, 1, 30, 0, -10, 9], [0, 28, 16, 12, 28, 4, 5], [28, 4, 40, -4, 50, -6, 3], [28, 4, 34, -14, 36, -26, 3], [0, 8, 12, -12, 17, -26, 4], [17, -26, 20, -38, 22, -50, 2.5], [0, -10, 6, -30, 8, -54, 3], [0, 58, 14, 62, 26, 63, 4]]) {
      g.strokeStyle = 'rgba(200,0,0,0.95)'; g.lineWidth = w
      g.beginPath(); g.moveTo(s * x0, y0); g.quadraticCurveTo(s * x1, y1, s * x2, y2); g.stroke()
    }
    for (let i = 0; i < 150; i++) {
      const [cx, cy] = [[50, -6], [36, -26], [22, -50], [8, -54], [17, -26]][i % 5], a = i * 2.4, r = 2 + 12 * ((i * 0.618) % 1), s = i % 2 ? 1 : -1
      g.fillStyle = `rgba(${i % 7 ? 30 + (i % 4) * 30 : 235},0,0,${i % 7 ? 0.6 : 1})`
      g.fillRect(Math.min(56, Math.max(-60, s * cx + Math.cos(a) * r)), Math.max(-61, cy + Math.sin(a) * r * 0.8), 4, 4)
    }
  })
  cell(CELL.pixel, () => { g.fillStyle = 'rgba(255,255,255,1)'; g.fillRect(-44, -44, 88, 88) })
  const texture = new THREE.CanvasTexture(canvas)
  texture.flipY = false
  texture.generateMipmaps = false
  texture.minFilter = THREE.LinearFilter
  return texture
}

/* The particles of each look: atlas shape, how many, size (px for a figure 100 px tall), spin, path */
const PARTICLES = {
  snow: { sprite: 'snow', n: 14, size: 9, spin: 1.5, at(i, s, t, p) { const c = (t * 0.22 + s) % 1; p.set(Math.sin(s * 12) * 0.45 + Math.sin(t + s * 7) * 0.06, 1.25 - c * 1.3, Math.cos(s * 12) * 0.3); return Math.sin(c * Math.PI) } },
  leaves: { sprite: 'leaf', n: 10, size: 10, spin: 3, at(i, s, t, p) { const c = (t * 0.18 + s) % 1, a = t * 1.5 + s * 9; p.set(Math.cos(a) * 0.38 * (0.5 + c * 0.5), 1.2 - c * 1.2, Math.sin(a) * 0.25); return Math.sin(c * Math.PI) } },
  coins: { sprite: 'coin', n: 10, size: 9, spin: 6, at(i, s, t, p) { const c = (t * 0.28 + s) % 1; p.set((s - 0.5) * 0.9, 1.2 - c * 1.25, Math.sin(s * 20) * 0.2); return Math.sin(c * Math.PI) } },
  embers: { sprite: 'ember', n: 16, size: 7, spin: 0.5, at(i, s, t, p) { const c = (t * 0.35 + s) % 1; p.set(Math.sin(s * 17) * 0.36 + Math.sin(t * 3 + s * 10) * 0.05, c * 1.25, Math.cos(s * 17) * 0.25); return 1 - c } },
  flames: { sprite: 'flame', n: 14, size: 9, spin: 0.3, at(i, s, t, p) { const c = (t * 0.9 + s) % 1; p.set(Math.sin(s * 23) * 0.32 * (1 - c), c * 0.75, Math.cos(s * 23) * 0.2); return 1 - c } },
  smoke: { sprite: 'smoke', n: 8, size: 20, spin: 0.6, at(i, s, t, p) { const c = (t * 0.12 + s) % 1; p.set(Math.sin(t * 0.5 + s * 9) * 0.3, 0.15 + c * 1.1, Math.cos(t * 0.5 + s * 9) * 0.2); return Math.sin(c * Math.PI) * 0.55 } },
  void: { sprite: 'void', n: 10, size: 12, spin: 2, at(i, s, t, p) { const a = t * 0.9 + s * 6.283, r = 0.46 + 0.08 * Math.sin(t * 2 + s * 5); p.set(Math.cos(a) * r, 0.5 + 0.35 * Math.sin(t * 1.3 + s * 9), Math.sin(a) * r * 0.6); return 0.85 } },
  stars: { sprite: 'star', n: 12, size: 8, spin: 1, at(i, s, t, p) { const ring = i % 2, a = t * (ring ? 0.7 : -0.5) + s * 6.283; p.set(Math.cos(a) * 0.5, 0.6 + (ring ? 0.25 : -0.1) + Math.sin(a) * 0.15 * (ring ? 1 : -1), Math.sin(a) * 0.4); return 0.6 + 0.4 * Math.sin(t * 6 + s * 30) } },
  rays: { sprite: 'ray', n: 12, size: 16, spin: 0, at(i, s, t, p, n) { const a = t * 0.35 + (i / n) * 6.283; p.set(Math.cos(a) * 0.5, 0.6 + Math.sin(a) * 0.5, -0.3); return 0.6 } },
}
/* What the hero who wears one of these has round them, in the place of what their units have */
const AURAS = {
  /*
   * The two mages have several things round them, in turns, so that half of them is still a bit of each.
   * is(i): the shape of that one, how big it is and its own colour. A spin of 0 leaves each as its seed turns it.
   */
  void: {
    sprite: 'void', n: 33, size: 11, spin: 2.4,
    is: (i) => (i === 0 ? { cell: 'swirl', scale: 7.4, color: '#7a2ae0' } : [{ cell: 'void', scale: 1.05 }, { cell: 'smoke', scale: 2, color: '#4a1c86' }, { cell: 'void', scale: 0.85 }, { cell: 'rune', scale: 0.9, color: '#d08cff' }][i % 4]),
    at(i, s, t, p) {
      if (i === 0) { p.set(0, 0.92, -0.42); return 0.75 + 0.15 * Math.sin(t * 1.9) } // the mouth of the night, behind the hood
      const part = i % 4, own = Math.floor(i / 4) / 8
      if (part === 1) { // smoke that pours from the hood
        const c = (t * 0.16 + own) % 1, side = i % 8 > 3 ? 1 : -1
        p.set(side * (0.05 + 0.4 * Math.sqrt(c)), 1.02 - 0.72 * c * c, -0.16 + 0.1 * c)
        return Math.sin(c * Math.PI) * 0.42
      }
      if (part === 3) { // runes that light and go out
        const a = t * 0.45 + own * 6.283
        p.set(Math.sin(a) * 0.54, 0.76 - 0.26 * Math.cos(a), Math.cos(a) * 0.45)
        return 0.1 + 0.9 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.3 + own * 39), 2)
      }
      const c = (own + t * 0.12) % 1, a = 6.283 * ((part ? 0.5 : 0) + c * 1.35) + t * 0.7, r = 0.5 - 0.2 * c // the two trails that climb
      p.set(Math.sin(a) * r, 0.04 + c * 0.72, Math.cos(a) * r)
      return Math.sin(c * Math.PI) * 0.95
    },
  },
  stars: {
    sprite: 'star', n: 32, size: 8, spin: 0.8,
    is: (i) => (i === 0 ? { cell: 'swirl', scale: 10.5, color: '#4f8cff' } : i < 4 ? { cell: 'planet', scale: [0, 2.1, 1.7, 1.4][i], color: ['', '#5fdcff', '#c394ff', '#ffb066'][i] } : i % 4 === 1 && i < 14 ? { cell: 'spark', scale: 1.7, color: '#9fe9ff' } : { cell: i % 3 ? 'spark' : 'star', scale: 0.55 + 0.25 * (i % 3) }),
    at(i, s, t, p) {
      if (i === 0) { p.set(0, 0.94, -0.42); return 0.8 + 0.12 * Math.sin(t * 1.3) }
      if (i < 4) { // the planets, on orbits that go down in front and up behind
        const roll = [0, -0.36, 0.42, 0.04][i], far = [0, 0.52, 0.6, 0.44][i], a = t * [0, 0.8, -0.55, 0.62][i] + i * 2.1, x = Math.sin(a) * far, z = Math.cos(a) * far
        p.set(x * Math.cos(roll), 0.72 + (x * Math.sin(roll) - z * 0.5) * 0.7, z * 0.86)
        return 1
      }
      if (i % 4 === 1 && i < 14) { // comets, up and round
        const c = (t * 0.2 + i * 0.13) % 1, a = i * 2.4 + c * 5.6, r = 0.66 - 0.2 * c
        p.set(Math.sin(a) * r, 0.05 + 1.1 * c, Math.cos(a) * r)
        return Math.sin(c * Math.PI)
      }
      const c = (t * 0.12 * (0.7 + 0.6 * ((s * 9) % 1)) + s) % 1, a = s * 31 + c * 6.5, r = (0.22 + 0.36 * ((s * 5.3) % 1)) * (1.15 - 0.5 * c) // dust in a column
      p.set(Math.sin(a) * r, c * 1.3, Math.cos(a) * r)
      return Math.sin(c * Math.PI) * (0.55 + 0.45 * Math.sin(t * 5 + s * 57)) * (Math.cos(a) > 0 && Math.abs(Math.sin(a) * r) < 0.17 && c > 0.55 && c < 0.8 ? 0 : 1) // none before the face
    },
  },
  // The lord of the wood: its oldest tree behind him, two vines of light that climb, leaves in a whirl and fireflies
  leaves: {
    sprite: 'leaf', n: 36, size: 9, spin: 1.6,
    is: (i) => (i === 0 ? { cell: 'tree', scale: 12.5, color: '#4ade80' } : [{ cell: 'leaf', scale: 1.15, color: i % 8 ? '#6ade86' : '#f2d24a' }, { cell: 'spark', scale: 0.75, color: '#8affb0' }, { cell: 'leaf', scale: 0.85, color: '#2fae55' }, { cell: 'spark', scale: 1.15, color: '#e6ff8a' }][i % 4]),
    at(i, s, t, p) {
      if (i === 0) { p.set(0, 0.86, -0.42); return 0.7 + 0.12 * Math.sin(t * 1.1) }
      const part = i % 4, own = Math.floor(i / 4) / 9
      if (part === 3) { // fireflies
        const a = own * 6.283
        p.set(0.52 * Math.sin(t * 0.31 + a * 3) + 0.14 * Math.sin(t * 0.83 + a * 7), 0.72 + 0.5 * Math.sin(t * 0.43 + a * 5), 0.5 * Math.cos(t * 0.37 + a * 4))
        return Math.pow(0.5 + 0.5 * Math.sin(t * (1.3 + own) + a * 11), 2)
      }
      const vine = part === 1, c = (own + t * (vine ? 0.12 : 0.1) + (part ? 0 : 0.05)) % 1, a = vine ? 6.283 * ((i % 8 > 4 ? 0.5 : 0) + c * 1.35) + t * 0.7 : s * 31 + c * 7.5, r = vine ? 0.5 - 0.2 * c : 0.38 + 0.22 * ((s * 5.3) % 1)
      p.set(Math.sin(a) * r, 0.03 + c * (vine ? 0.95 : 1.25), Math.cos(a) * r)
      return Math.sin(c * Math.PI) * 0.95 * (Math.cos(a) > 0 && Math.abs(Math.sin(a) * r) < 0.17 && c > 0.5 && c < 0.85 ? 0 : 1) // none before the face
    },
  },
}
// The shape of the shots of each look
const SKIN_SPRITE = { snow: 'snow', void: 'void', coins: 'coin', embers: 'ember', smoke: 'smoke', flames: 'flame', rays: 'ray', stars: 'star', leaves: 'leaf' }

/** The still pieces of a frame's ornament, baked into one geometry (one draw per figure). */
function bakeOrnament(kind) {
  const d = new THREE.Object3D()
  const parts = []
  const add = (geo, size, pos, turn = 0, lean = 0) => {
    d.position.set(pos[0], pos[1], pos[2])
    d.rotation.set(0, turn, lean)
    d.scale.set(size[0], size[1], size[2])
    d.updateMatrix()
    parts.push(geo.clone().applyMatrix4(d.matrix))
  }
  const box = new THREE.BoxGeometry(1, 1, 1), cone = new THREE.ConeGeometry(0.5, 1, 4), octa = new THREE.OctahedronGeometry(0.5, 0)
  if (kind === 'column') {
    // Wound to be seen from inside: only its far half is drawn, behind the figure
    const column = new THREE.CylinderGeometry(0.3, 0.36, 1, 10, 1, true)
    column.translate(0, 0.5, 0)
    column.scale(-1, 1, 1)
    parts.push(column)
  } else if (kind === 'shards') {
    // Splinters of volcanic glass stuck in the base, each leaning its own way
    for (const [x, z, h, turn, lean] of [[-0.2, -0.17, 0.4, 0.4, 0.3], [-0.23, -0.04, 0.2, 1.2, 0.42], [0.2, -0.18, 0.32, 2.2, -0.32], [0.24, -0.06, 0.46, 0.9, -0.24], [0.2, 0.18, 0.15, 1.7, -0.45], [-0.2, 0.19, 0.18, 2.6, 0.4]]) add(octa, [0.09, h, 0.075], [x, h * 0.36, z], turn, lean)
  } else if (kind === 'octa') parts.push(octa.clone())
  else if (kind === 'rivets') for (const [x, z] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) add(box, [0.05, 0.035, 0.05], [x, 0.015, z], Math.PI / 4)
  else if (kind === 'sun') for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; add(box, [0.17, 0.01, 0.032], [Math.cos(a) * 0.37, -0.035, Math.sin(a) * 0.37], -a) }
  else if (kind === 'crown') {
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; add(cone, [0.05, 0.11, 0.05], [Math.cos(a) * 0.12, 0.05, Math.sin(a) * 0.12]) }
    // an open band, not a slab: from the board's height a flat top read as a box on the head
    const band = new THREE.CylinderGeometry(0.5, 0.5, 1, 10, 1, true)
    add(band, [0.25, 0.028, 0.25], [0, 0.004, 0])
    band.dispose()
  } else if (kind === 'arc') for (let i = 0; i < 7; i++) { const a = (0.08 + (i / 6) * 0.84) * Math.PI, big = i === 3 ? 1.6 : 1; add(octa, [0.05 * big, 0.09 * big, 0.04], [Math.cos(a) * 0.25, Math.sin(a) * 0.25 - 0.2, -0.14], 0, a - Math.PI / 2) }
  const merged = mergeGeometries(parts.map(p => (p.index ? p.toNonIndexed() : p)))
  ;[box, cone, octa, ...parts].forEach(p => p.dispose())
  return merged
}

/* ── The sigil that opens behind a hero who casts: the mark of each school, cut like a rune ── */
function drawSigil(school) {
  const S = 256, { color, core } = SCHOOLS[school]
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = S
  const g = canvas.getContext('2d')
  g.translate(S / 2, S / 2)
  g.lineJoin = 'miter'
  const line = (pts, width, style, close = false) => { g.lineWidth = width; g.strokeStyle = style; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath(); g.stroke() }
  const at = (a, r) => [Math.cos(a) * r, Math.sin(a) * r]
  const shape = (n, r, turn = -Math.PI / 2, jump = 1) => Array.from({ length: n }, (_, i) => at(turn + (i * jump * Math.PI * 2) / n, r))
  // A broken wheel of blades, not a plain ring
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8, big = i % 4 === 0
    line([at(a - 0.15, 106), at(a, big ? 126 : 112), at(a + 0.15, 106)], 5, color)
    line([at(a - 0.15, 96), at(a + 0.15, 96)], 3, color)
    // A rune in each gap, always the same for each school
    const k = (n) => hash(i * 7 + n + school.length * 13) - 0.5
    line([at(a + 0.2 + k(1) * 0.1, 92), at(a + 0.2 + k(2) * 0.12, 82), at(a + 0.2 + k(3) * 0.14, 74)], 3, core)
  }
  const mark = {
    fire: () => { for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; line([at(a, 18), at(a + 0.28, 42), at(a, 68), at(a - 0.2, 40)], 5, color, true) } },
    ice: () => { for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; line([[0, 0], at(a, 68)], 5, color); line([at(a - 0.34, 50), at(a, 36), at(a + 0.34, 50)], 4, core) } },
    lightning: () => { for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + 0.4; line([[0, 0], at(a + 0.3, 26), at(a - 0.16, 34), at(a + 0.1, 68)], 6, color) } },
    holy: () => { line([[0, -68], [0, 68]], 9, color); line([[-40, -20], [40, -20]], 9, color); line(shape(4, 52, 0), 3, core, true) },
    nature: () => { for (let i = 0; i < 5; i++) { const a = (i * Math.PI * 2) / 5 - Math.PI / 2; line([[0, 0], at(a, 68)], 4, core); line([at(a, 24), at(a - 0.3, 48), at(a, 70), at(a + 0.3, 48)], 5, color, true) } },
    shadow: () => { line(shape(7, 66, -Math.PI / 2, 3), 4, color, true); line([[-34, 0], [0, -18], [34, 0], [0, 18]], 5, core, true); line([[0, -14], [0, 14]], 7, core) },
    arcane: () => { line(shape(3, 66), 5, color, true); line(shape(3, 66, Math.PI / 2), 5, color, true); line(shape(6, 30), 3, core, true) },
  }[school]
  mark()
  const texture = new THREE.CanvasTexture(canvas)
  texture.generateMipmaps = false
  texture.minFilter = THREE.LinearFilter
  return texture
}

const SHOTS_IN_FLIGHT = 8
const BURSTS = 8

export class HologramStage {
  constructor({ onGiveUp, onStatus, start = 0 } = {}) {
    this.onGiveUp = onGiveUp
    this.onStatus = onStatus
    this.off = false // only without WebGL, or with a context the browser keeps taking away
    this.offReason = null
    this.awake = false
    this.entries = new Map()
    this.spotKeys = new WeakMap()
    this.spotCount = 0
    this.looks = null
    this.renderer = null
    // 0 full · 1 lighter (coarser figures, half the particles, idle at 20 fps) · 2 still; never hidden
    this.time = { value: 0 }
    this.pixelRatio = { value: 1 }
    this.lastRender = 0
    this.raf = 0
    this.dirty = false
    this.down = false // the context is lost and not back yet
    this.losses = new Losses()
    this.shots = []
    this.bursts = []
    this.shatters = []
    // key|lod → { body, geometry, refs, used }
    this.bodies = new Map()
    this.queue = new Map() // models waiting to be built: id → { key, lod, ready: [fn] }
    this.buildTimer = null
    this.maps = null // the textures of the models' shader
    this.sigils = new Map() // school → texture
    this.reduced = reducedMotion()
    const memory = navigator.deviceMemory ?? 8
    const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches
    this.watchdog = new Watchdog(quality.forced ?? Math.max(start, memory <= 4 || coarse ? 1 : 0))
    // A forced level (the studio, ?perf&q=) stays where it was put
    this.level = quality.level = quality.forced ?? this.watchdog.level
    this.onScroll = () => { this.dirty = true; this.kick() }
    this.onResize = () => { this.resize(); this.kick() }
    this.onVisible = () => { if (!document.hidden) { this.scan(); this.kick() } }
  }

  /* ── Waking and sleeping ── */
  wake() {
    if (this.awake || this.off) return
    this.awake = true
    // Each match starts again from what the device can do, whatever the last one ended at
    this.watchdog.reset()
    if (this.level !== this.watchdog.level) this.applyLevel(this.watchdog.level, 'new match')
    clearTimeout(this.disposeTimer)
    this.disposeTimer = null
    this.looks = this.looks || looksForStage()
    window.addEventListener('resize', this.onResize)
    window.addEventListener('scroll', this.onScroll, { capture: true, passive: true })
    document.addEventListener('visibilitychange', this.onVisible)
    this.scanTimer = setInterval(() => this.scan(), SCAN_MS)
    this.scan()
  }

  sleep() {
    if (!this.awake) return
    this.awake = false
    clearInterval(this.scanTimer)
    window.removeEventListener('resize', this.onResize)
    window.removeEventListener('scroll', this.onScroll, { capture: true })
    document.removeEventListener('visibilitychange', this.onVisible)
    cancelAnimationFrame(this.raf)
    this.raf = 0
    this.watchdog.pause()
    for (const entry of [...this.entries.values()]) this.dispose(entry)
    this.shots.forEach(s => { s.active = false; s.group.visible = false })
    this.bursts.forEach(b => { b.active = false; b.points.visible = false })
    this.shatters.forEach(s => this.endShatter(s))
    if (this.canvas) this.canvas.style.display = 'none'
    clearTimeout(this.disposeTimer)
    this.disposeTimer = setTimeout(() => this.freeGPU(), DISPOSE_AFTER)
  }

  setLooks(looks) {
    this.looks = looks
    if (this.awake) this.scan()
  }

  /** Whether the unit `id` has a hologram on screen now. */
  has(id) {
    const entry = this.entries.get(`c:${id}`)
    return !!entry && entry.ready && entry.state !== 'out' && entry.visible
  }

  /** The middle of a figure where it rests (a low creature's, a little over its back; on its knee, lower). */
  middle(entry) {
    const { H, rig, down } = entry, sunk = rig.down ? rig.down.head.y * down.k * 0.5 : 0
    return { x: entry.homeX, y: entry.homeY + Math.max(H * (rig.top * 0.42 - sunk), entry.rect.height * 0.3) }
  }

  /** The same, in the page's pixels, for 'card:<id>' or 'hero:<player1|player2>'; null without a figure there. */
  bodyOf(key) {
    const id = key.startsWith('card:') ? key.slice(5) : key
    if (!this.has(id)) return null
    const { x, y } = this.middle(this.entries.get(`c:${id}`))
    return { x, y: -y }
  }

  /** Where a figure holds what it is about to let go, at the top of its gesture (see pose). */
  hand(entry, style) {
    const lift = style === 'bow' ? 0 : style === 'slam' ? 0.2 : 0.14
    return { x: entry.homeX, y: entry.homeY + entry.H * (entry.rig.top * 0.72 * Math.cos(TILT) - 0.1 * Math.sin(TILT) + lift) }
  }

  /**
   * What goes with the gesture a figure has just begun, for who draws the light and the dust round it
   * (AnimationLayer): in the page's pixels, and in ms from the start. A blow struck in person: `jump`,
   * from its feet to where it stands to strike, when it leaves the floor and lands, and where the raised
   * weapon is. What it lets go: when (`release`), from which `hand`, how far `over` the straight way and
   * what it is (`shot`: SHOTS in figures.js; none for a hero). null: it does nothing now.
   */
  cueOf(id) {
    const entry = this.entries.get(`c:${id}`), a = entry?.action
    if (!a) return null
    const page = ({ x, y }) => ({ x, y: -y })
    if (a.style === 'melee') {
      const blade = { x: a.stop.x, y: a.stop.y + entry.H * entry.rig.top * 0.95 * Math.cos(TILT) }
      return { jump: { from: page({ x: entry.homeX, y: entry.homeY }), stand: page(a.stop), blade: page(blade), leaves: a.leaves, lands: a.lands } }
    }
    const hand = this.hand(entry, a.style)
    return { release: a.D - a.flight, hand: page(hand), over: arcOf(hand, a.at), shot: a.hero ? null : entry.plan.shot }
  }

  /* ── The renderer, made when needed and freed when idle ── */
  ensureRenderer() {
    if (this.renderer) return true
    try {
      const canvas = document.createElement('canvas')
      canvas.className = 'holo-canvas'
      canvas.setAttribute('aria-hidden', 'true')
      Object.assign(canvas.style, { position: 'fixed', left: '0', top: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: String(BASE_Z) })
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'low-power', premultipliedAlpha: true, stencil: false })
      renderer.setClearColor(0x000000, 0)
      renderer.outputColorSpace = THREE.LinearSRGBColorSpace
      this.canvas = canvas
      this.renderer = renderer
      this.scene = new THREE.Scene()
      this.camera = new THREE.OrthographicCamera(0, 1, 0, -1, 1, 4000)
      this.camera.position.z = 2000
      this.atlas = drawAtlas()
      canvas.addEventListener('webglcontextlost', this.onLost = (e) => { e.preventDefault(); this.contextLost() })
      canvas.addEventListener('webglcontextrestored', this.onRestored = () => { this.contextBack() })
      document.body.appendChild(canvas)
      this.resize()
      return true
    } catch (error) {
      console.warn('Holograms: WebGL not available', error)
      this.giveUp('WebGL not available')
      return false
    }
  }

  resize() {
    if (!this.renderer) return
    const w = window.innerWidth, h = window.innerHeight
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5) * (this.level >= 2 ? 0.75 : this.level >= 1 ? 0.85 : 1)
    this.renderer.setPixelRatio(ratio)
    this.pixelRatio.value = ratio
    this.renderer.setSize(w, h, false)
    this.camera.left = 0; this.camera.right = w; this.camera.top = 0; this.camera.bottom = -h
    this.camera.updateProjectionMatrix()
    this.dirty = true
  }

  freeGPU() {
    for (const entry of [...this.entries.values()]) this.dispose(entry)
    for (const shot of this.shots) shot.dispose()
    for (const burst of this.bursts) { burst.geo.dispose(); burst.mat.dispose() }
    this.shatters.forEach(s => this.endShatter(s))
    this.shots = []
    this.warmed = false // a new renderer compiles them again
    this.bursts = []
    clearTimeout(this.buildTimer)
    this.buildTimer = null
    this.queue.clear()
    for (const shared of this.bodies.values()) this.drop(shared)
    this.bodies.clear()
    this.maps?.ramps.dispose()
    this.maps = null
    for (const texture of this.sigils.values()) texture.dispose()
    this.sigils.clear()
    this.warmSigil?.dispose()
    this.warmSigil = null
    for (const key of ['sigilGeo', 'ornamentGeo', 'bakedOrnaments', 'arrowGeo']) {
      const geo = this[key]
      if (geo?.dispose) geo.dispose()
      else if (geo) Object.values(geo).forEach(g => g.dispose())
      this[key] = null
    }
    this.atlas?.dispose()
    this.atlas = null
    if (this.renderer) {
      this.canvas.removeEventListener('webglcontextlost', this.onLost)
      this.canvas.removeEventListener('webglcontextrestored', this.onRestored)
      this.renderer.dispose()
      this.renderer.forceContextLoss?.()
      this.canvas.remove()
    }
    this.renderer = null
    this.canvas = null
    this.scene = null
  }

  contextLost() {
    cancelAnimationFrame(this.raf)
    this.raf = 0
    this.down = true
    const why = 'WebGL context lost'
    this.note(why)
    if (this.losses.add(performance.now())) { this.giveUp(`${why} ${this.losses.times.length} times in 2 min`); return }
    // Usually it comes back by itself (webglcontextrestored); if not, a new context is made
    clearTimeout(this.restoreTimer)
    this.restoreTimer = setTimeout(() => { if (this.down) this.contextBack() }, 3000)
  }

  /**
   * Everything the GPU held belonged to the lost context: models, tiles, atlas, shots, bursts. It is
   * all let go and the next scan builds it again on a new canvas, each figure already as it was.
   */
  contextBack() {
    clearTimeout(this.restoreTimer)
    this.down = false
    this.freeGPU()
    this.rebuilt = true
    if (this.awake) this.scan()
    this.rebuilt = false
  }

  giveUp(reason = 'unknown') {
    this.off = true
    this.offReason = reason
    this.note(`off: ${reason}`)
    this.sleep()
    this.freeGPU()
    this.onGiveUp?.(reason)
  }

  /** Why the holograms changed, for whoever reports a problem (console and holograms.diagnostics()). */
  note(why) {
    console.info(`[holograms] ${why} (level ${this.level})`)
    this.onStatus?.()
  }

  diagnostics() {
    return {
      level: this.level, off: this.off, offReason: this.offReason, down: this.down,
      changes: this.watchdog.reasons, losses: this.losses.times.length,
      figures: this.entries.size, reliefs: this.bodies.size,
      programs: this.renderer?.info.programs?.length ?? null, calls: this.renderer?.info.render.calls ?? null, triangles: this.renderer?.info.render.triangles ?? null,
    }
  }

  /** A new level: resolution, particles, idle and the detail of the figures already standing follow it. */
  applyLevel(level, why) {
    this.level = quality.level = quality.forced ?? level // the light of the powers follows (utils/quality.js)
    this.note(`level ${level}: ${why}`)
    this.resize()
    for (const entry of this.entries.values()) {
      if (entry.particles) {
        entry.particles.points.visible = level < 2
        entry.particles.geo.setDrawRange(0, level >= 1 ? Math.ceil(entry.particles.n / 2) : entry.particles.n)
      }
      if (entry.ready && entry.state !== 'out' && entry.step !== this.stepFor(entry)) this.dress(entry)
    }
    this.dirty = true
    this.kick()
  }

  /** How finely a figure is built (1 fine, 2 coarse): fine only for a big preview on a device that keeps up. */
  stepFor(entry) {
    return this.level === 0 && ((entry.spot && entry.H > BIG_PREVIEW) || entry.card.hero) ? 1 : 2
  }

  /* ── Finding the units on screen ── */
  scan() {
    if (!this.awake || document.hidden || this.off || this.down) return
    const looks = this.looks || {}
    const seen = new Set()
    const now0 = performance.now()
    const coverCheck = now0 - (this.coverAt || 0) >= COVER_MS
    if (coverCheck) this.coverAt = now0
    let topZ = BASE_Z
    const nodes = document.querySelectorAll('.card.card-field[data-card-id], .holo-spot[data-holo-card], .holo-spot[data-holo-portrait], .hero-holo[data-holo-hero]')
    for (const el of nodes) {
      const spot = el.classList.contains('holo-spot')
      const hero = el.dataset.holoHero // 'player1' or 'player2'
      const portrait = hero ? el.dataset.holoArt : spot ? el.dataset.holoPortrait : null // a hero's figure
      let key, cardId, side, skin, frame, weapon = null
      if (hero) {
        cardId = el.dataset.holoArt
        key = `c:hero:${hero}`
        side = hero === 'player1' ? 'mine' : 'theirs'
        skin = looks[side]?.skin || null
        weapon = looks[side]?.weapon || null
        frame = looks[side]?.frame || null
      } else if (spot) {
        if (!this.spotKeys.has(el)) this.spotKeys.set(el, `s:${++this.spotCount}`)
        key = el.dataset.holoName ? `c:hero:${el.dataset.holoName}` : this.spotKeys.get(el)
        cardId = el.dataset.holoCard
        side = el.dataset.holoSide || 'mine'
        skin = el.dataset.holoSkin || null
        weapon = el.dataset.holoWeapon || null
        frame = el.dataset.holoFrame || null
      } else {
        cardId = el.dataset.cardId
        key = `c:${cardId}`
        side = el.closest('.board-bottom') ? 'mine' : 'theirs'
        skin = looks[side]?.skin || null
        frame = el.closest('[data-frame]')?.dataset.frame || looks[side]?.frame || null
      }
      if (seen.has(key)) continue
      // Every unit on the field has a figure; one the catalog does not know gets its side's recruit
      const card = portrait ? heroCard(portrait) : cardById(cardId) || (spot ? null : standIn(cardId, side))
      if (!card || card.kind === 'spell') continue
      seen.add(key)
      const themeKey = `${side}|${skin}|${frame}${portrait ? `|${portrait}|${weapon}` : ''}`
      let entry = this.entries.get(key)
      // A unit that is falling is not raised again while its card is still on the way out
      if ((!entry || entry.state === 'out') && !hero && !spot && el.closest('.is-petrifying, .is-dying')) continue
      // A hero who fell stands up again once the result is gone (the next match on the same board)
      if (entry?.dyingAt && hero && now0 - entry.dyingAt > 3000 && !document.querySelector('.game-over-overlay')) { entry.dyingAt = 0; entry.u.uStone.value = 0; this.markDeath(entry, 'stone') }
      if (entry && (entry.themeKey !== themeKey || entry.state === 'out')) {
        const keepShown = entry.state !== 'out'
        this.dispose(entry)
        entry = null
        if (!this.ensureRenderer()) return
        entry = this.make(key, card, { side, skin, frame, weapon, themeKey, spot, spent: isSpent(el), instant: keepShown || this.rebuilt || this.reduced })
      }
      if (!entry) {
        if (!this.ensureRenderer()) return
        entry = this.make(key, card, { side, skin, frame, weapon, themeKey, spot, spent: isSpent(el), instant: this.rebuilt || this.reduced })
      }
      if (entry.el !== el) entry.rect = null
      entry.el = el
      if (spot) entry.spotYaw = el.dataset.holoYaw === undefined ? null : Number(el.dataset.holoYaw) || 0
      if (!entry.ready) entry.yaw.rotation.y = this.restYaw(entry)
      // Asking the page what is on top costs a hit test per card: once a second is enough
      if (spot) entry.covered = false
      else if (coverCheck || entry.coveredAt === undefined) { entry.covered = this.covered(el); entry.coveredAt = now0 }
      if (spot) topZ = Math.max(topZ, Number(el.dataset.holoZ) || SPOT_Z)
    }
    const now = performance.now()
    for (const entry of this.entries.values()) {
      if (!seen.has(entry.key) && entry.state !== 'out') this.die(entry, now)
    }
    if (this.canvas) {
      this.canvas.style.zIndex = String(topZ)
      this.canvas.style.display = this.entries.size || this.shatters.length ? '' : 'none'
    }
    if (this.entries.size || this.busyFx()) {
      clearTimeout(this.disposeTimer)
      this.disposeTimer = null
      this.dirty = true
      this.kick()
    } else if (this.renderer && !this.disposeTimer) {
      this.disposeTimer = setTimeout(() => { this.disposeTimer = null; if (!this.entries.size) this.freeGPU() }, DISPOSE_AFTER)
    }
  }

  /** A card under a panel, a tooltip or a dialog: its hologram is not drawn over them. */
  covered(el) {
    const r = el.getBoundingClientRect()
    if (r.width < 4) return true
    const x = r.left + r.width / 2, y = r.top + r.height / 2
    if (x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight) return false
    const hit = document.elementFromPoint(x, y)
    return !!hit && !el.contains(hit) && !hit.contains(el)
  }

  /* ── A figure ── */
  make(key, card, { side, skin, frame, weapon: worn = null, themeKey, spot, spent = false, instant = false }) {
    const theme = themeOf({ side, skin, frame }), weapon = weaponOf(card, worn)
    const p = plan(card)
    const tint = new THREE.Color(theme.tint)
    const own = tint.clone() // the body's: a hero who casts takes on the colour of the spell
    const glow = new THREE.Color(theme.glow)
    const ringColor = new THREE.Color(theme.ring)
    const u = {
      uTint: { value: own }, uAlpha: { value: 1 }, uFlash: { value: 0 }, uCharge: { value: 0 }, uTime: this.time,
      uScan: { value: theme.ornament === 'scan' ? 2.6 : 1 }, uReveal: { value: instant ? 1 : 0 }, uDissolve: { value: 0 },
      uBase: { value: 0 }, uHeight: { value: 100 }, uMode: { value: modeOf(theme.particles, !!card.hero) },
      uBend: { value: 0 }, uTwist: { value: 0 }, uSway: { value: 0 }, uBreath: { value: 0 }, uExtrude: { value: instant ? 1 : 0 }, uTop: { value: 0.8 },
      uHip: { value: 0 }, uDrift: { value: 0 }, uLimp: { value: 0 }, uWag: { value: 0 },
      uArmL: { value: new THREE.Vector3() }, uArmR: { value: new THREE.Vector3() },
      uLegs: { value: new THREE.Vector2() }, uWalk: { value: new THREE.Vector2() }, uPose: { value: new THREE.Vector4() },
      // The models' own (model/material.js): the arms' rest, the outline's width, the runes and the pedestal held rigid
      uRestL: { value: new THREE.Vector3() }, uRestR: { value: new THREE.Vector3() }, uOutline: { value: 1.2 },
      uRune: { value: RUNE }, uSquash: { value: new THREE.Vector2(1, 1) }, uLive: { value: this.reduced ? 0 : 1 }, uStone: { value: 0 }, uStoneTint: { value: new THREE.Vector3(0.95, 0.9, 0.82) },
      ...downUniforms(),
    }
    const group = new THREE.Group()
    const tilt = new THREE.Group()
    tilt.rotation.x = TILT
    group.add(tilt)
    const yaw = new THREE.Group()
    tilt.add(yaw)
    const root = new THREE.Group()
    yaw.add(root)

    const basics = []
    const basic = (color, opacity) => {
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true })
      basics.push({ mat, base: opacity })
      return mat
    }

    // Only the units kneel. One that had struck before its figure was made (the page loaded halfway
    // through a match, a lost context) is down from the start, without the way there
    const knee = spent ? 1 : 0
    const down = card.hero || spot ? null : { k: knee, from: knee, to: knee, at: 0, ms: 1 }
    const entry = {
      key, card, plan: p, theme, themeKey, spot, side, group, tilt, yaw, root, u, mats: [], basics, down,
      state: instant ? 'live' : 'in', fadeAt: performance.now(), action: null, hit: null, visible: false, covered: false,
      x: null, y: null, H: 80, phase: hash(key.length * 7 + key.charCodeAt(key.length - 1)) * 10, el: null,
      ready: false, rig: null, sway: 0, swayV: 0, lastX: null, theme0: theme, tint, glow, ringColor, instant, weapon, skin,
    }
    entry.ornament = this.ornament(entry, theme.ornament, ringColor, glow, basic)
    if (theme.particles && this.level < 2) entry.particles = this.particles(entry, theme.particles, tint, glow, !!card.hero)
    // What lives round a giant weapon, unless a look already fills the air
    else if (weapon && this.level < 2) entry.particles = this.particles(entry, weapon.particles, new THREE.Color(weapon.color), new THREE.Color(weapon.core))
    group.visible = false
    this.scene.add(group)
    this.entries.set(key, entry)
    this.dress(entry)
    return entry
  }

  /** Puts the model of the card or hero on its entry, once it is built. */
  dress(entry) {
    const step = this.stepFor(entry)
    entry.step = step
    if (!models) {
      modelsReady.then(() => { if (entry.group && entry.step === step) this.dress(entry) })
      return
    }
    const spec = models.specOf(entry.card), { weapon, skin } = entry
    // (with no giant weapon the hands stay as their picture has them)
    const arms = weapon ? armsOf(entry.card, weapon.id, skin) : wornBy(entry.card, skin)
    if (spec) this.body(`${spec}|${step - 1}${arms ? `|${arms.key}` : ''}`, spec, step - 1, (shared) => this.wear(entry, step, shared), arms)
  }

  /** A built figure goes onto its entry, and shows once its shaders are ready. */
  wear(entry, step, shared) {
    if (!shared || !entry.group || this.entries.get(entry.key) !== entry || entry.step !== step) return
    shared.refs++
    shared.used = performance.now()
    // A figure dressed again (another grain): the old body goes once the new one is there
    if (entry.rig) {
      entry.rig.body.removeFromParent()
      entry.mats.forEach(m => m.dispose())
      entry.mats = []
      this.release(entry.shared)
    }
    entry.shared = shared
    const pose = entry.rig?.pose || restPose()
    entry.rig = this.wearModel(entry, shared, pose)
    if (entry.ornamentHolder) entry.ornamentHolder.position.y = entry.rig.top + 0.06
    if (!entry.ready) entry.yaw.rotation.y = this.restYaw(entry)
    const show = () => {
      if (this.entries.get(entry.key) !== entry || !entry.group) return
      // The entrance starts when it can be seen: a slow build or picture does not eat it
      if (!entry.ready && entry.state === 'in') entry.fadeAt = performance.now()
      entry.ready = true
      this.dirty = true
      this.kick()
      this.warmEffects()
    }
    const { ready } = entry
    if (entry.state === 'live') entry.solidify = true // shown whole from its next pose (see update)
    if (ready) { show(); return }
    // A sculpted figure waits for its picture (without it it shows flat colours), but never for long
    const image = shared.body.art && artImage(shared.body.art)
    const drawn = image && Promise.race([image.decode().catch(() => {}), new Promise(done => setTimeout(done, ART_WAIT))])
    if (!this.renderer?.compileAsync) { if (drawn) drawn.then(show); else show(); return }
    // Its shaders are compiled before it is shown, off the main thread where the browser can
    // (KHR_parallel_shader_compile): compiled on the first draw, they froze the page for seconds on
    // Windows (6.5 s of 8 in the measurement of docs/perf-animacoes.md). Shared by every figure.
    const shown = entry.group.visible
    entry.group.visible = true
    let job = null
    try { job = this.renderer.compileAsync(entry.group, this.camera, this.scene) } catch { job = null }
    entry.group.visible = shown
    Promise.all([job, drawn]).then(show, show)
  }

  /* A model: its own mesh, the arms resting round what they hold, the pedestal part of it */
  wearModel(entry, shared, pose) {
    const { body } = shared
    const u = entry.u
    const gait = GAIT[body.gait]
    u.uTop.value = body.height
    u.uHip.value = body.hip
    u.uLimp.value = gait.sway
    u.uWag.value = gait.wag
    u.uRestL.value.set(...body.rest.l)
    u.uRestR.value.set(...body.rest.r)
    const mesh = this.modelMesh(entry, shared)
    const group = new THREE.Group()
    group.rotation.y = body.yaw // a creature shows its flank; its pedestal is round
    group.add(mesh)
    entry.root.add(group)
    let down = null
    if (entry.down) {
      // The knee that goes to the ground is the one the camera sees. Worked out once for each figure and side
      const knee = entry.side === 'mine' ? -1 : 1
      down = (shared.rests ||= {})[knee] ||= restFor(models.ROSTER?.[models.specOf(entry.card)], body, knee)
    }
    return { body: group, bust: mesh, gait, top: body.height, joints: body.joints, rest: body.rest, take: [0, 0], hip: body.hip, pose, floats: body.float > 0, yaw: body.yaw || 0, down }
  }

  modelMesh(entry, shared) {
    const textures = (this.maps ||= modelTextures(models.texturePixels()))
    const mat = modelMaterial(modelUniforms(entry.u, textures, shared.body, shared.skin, entry.theme.ring))
    entry.mats.push(mat)
    const mesh = new THREE.Mesh(shared.geometry, mat)
    mesh.frustumCulled = false
    mesh.renderOrder = FIGURE_ORDER
    return mesh
  }

  modelShared(body) {
    return { body, geometry: modelGeometry(body), skin: skinTexture(body.skin), refs: 0, used: performance.now() }
  }

  /** The giant weapon that side's hero is seen with (weapons.js), or null. */
  weaponOf(key) { return (this.has(`hero:${key}`) && this.entries.get(`c:hero:${key}`).weapon) || null }

  /**
   * The model `key` at `lod` (arms: with those in its hands, weapons.js), made once and shared by every unit of that card, then handed to
   * `ready`. Builds wait their turn and run one per task, so that a board that fills at once never
   * holds the page.
   */
  body(id, key, lod, ready, arms = null) {
    const shared = this.bodies.get(id)
    if (shared) { ready(shared); return }
    let job = this.queue.get(id)
    if (!job) this.queue.set(id, (job = { key, lod, arms, ready: [] }))
    job.ready.push(ready)
    this.buildTimer ||= setTimeout(this.buildNext, 0)
  }

  buildNext = () => {
    this.buildTimer = null
    const next = this.queue.entries().next().value
    if (!next) return
    const [id, job] = next
    this.queue.delete(id)
    // One that cannot be built must not hold up the ones behind it
    try {
      const shared = this.built(id, job.key, job.lod, job.arms)
      job.ready.forEach(fn => fn(shared))
    } catch (error) { this.note(`model ${job.key}: ${error.message}`) }
    if (this.queue.size) this.buildTimer ||= setTimeout(this.buildNext, 0)
  }

  built(id, key, lod, arms = null) {
    let shared = this.bodies.get(id)
    if (!shared) this.bodies.set(id, (shared = this.modelShared(models.buildBody(key, lod, arms))))
    return shared
  }

  /**
   * The cards that may come to the field soon (the hand): their models are built while the browser has
   * nothing else to do, one at a time, so that a unit played does not wait for one in the middle of its
   * entrance. Only as many as the cache keeps.
   */
  prefetch(cardIds) {
    if (!models) { modelsReady.then(() => { if (this.awake) this.prefetch(cardIds) }); return }
    const idle = (fn) => (window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout: 2000 }) : setTimeout(fn, 60))
    const cards = [...new Set(cardIds)].map(cardById).filter(c => c && c.kind !== 'spell')
    const next = () => {
      const card = cards.shift()
      if (!card || !this.awake || this.off) return
      const spec = models.specOf(card)
      idle(() => { if (spec && this.awake && this.bodies.size < KEEP_BODIES) this.built(`${spec}|1`, spec, 1); next() })
    }
    idle(next)
  }

  /**
   * What the frame adds. Each one is a single draw: the still pieces are baked into one geometry
   * (bakeOrnament), the ones that move on their own are instances of one mesh.
   */
  ornament(entry, kind, ring, glow, basic) {
    if (!kind) return null
    const g = new THREE.Group()
    entry.tilt.add(g)
    const baked = (name) => ((this.bakedOrnaments ||= {})[name] ||= bakeOrnament(name))
    const items = []
    if (kind === 'rivets' || kind === 'shards' || kind === 'sun') {
      g.add(new THREE.Mesh(baked(kind), basic(ring, kind === 'sun' ? 0.7 : kind === 'shards' ? 0.8 : 0.95)))
      if (kind === 'sun') {
        // The light rising from the disc: the projector lines' own shader, bright at the foot
        const column = new THREE.ShaderMaterial({
          uniforms: { uColor: { value: ring }, uAlpha: { value: COLUMN }, uTime: { value: 0 } },
          vertexShader: LINE_VERT, fragmentShader: LINE_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        })
        g.add(new THREE.Mesh(baked('column'), column))
        return { kind, group: g, items, column }
      }
    } else if (kind === 'scan') {
      this.ornamentGeo ||= { box: new THREE.BoxGeometry(1, 1, 1) }
      const bar = new THREE.Mesh(this.ornamentGeo.box, basic(ring, 0.7))
      bar.scale.set(0.9, 0.012, 0.5)
      g.add(bar)
      items.push(bar)
    } else if (kind === 'wisps') {
      const n = 2
      const inst = new THREE.InstancedMesh(baked('octa'), basic(ring, 0.9), n)
      inst.frustumCulled = false
      inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
      g.add(inst)
      return { kind, group: g, items, inst, n, size: [0.07, 0.1, 0.07] }
    } else if (kind === 'crown' || kind === 'arc') {
      // A crown of spikes over the head, or an arc of sapphires standing behind it
      const holder = new THREE.Group()
      entry.root.add(holder)
      const mat = basic(kind === 'crown' ? ring : glow, 0.9)
      // the crown is solid: added light over the pale stone turned its crimson into pink
      if (kind === 'crown') { mat.blending = THREE.NormalBlending; mat.color.multiplyScalar(0.55) }
      holder.add(new THREE.Mesh(baked(kind), mat))
      items.push(holder)
      entry.ornamentHolder = holder
    }
    // 'ember': the pedestal's runes flicker like coals (see decorate)
    return { kind, group: g, items }
  }

  /** Points with the look's shape (atlas), moving along its path. */
  pointsOf(n, sprite, color, core, size, spin = 1, own = false) {
    const geo = new THREE.BufferGeometry()
    const pos = new Float32Array(n * 3)
    const alpha = new Float32Array(n)
    const scale = new Float32Array(n).fill(1)
    const seed = new Float32Array(n)
    const colors = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) seed[i] = hash(i + 1)
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage))
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1).setUsage(THREE.DynamicDrawUsage))
    geo.setAttribute('aScale', new THREE.BufferAttribute(scale, 1).setUsage(THREE.DynamicDrawUsage))
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3))
    geo.setAttribute('aCell', new THREE.BufferAttribute(new Float32Array(n), 1))
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uAtlas: { value: this.atlas }, uColor: { value: color }, uCore: { value: core }, uAlpha: { value: 1 }, uSize: { value: size },
        uTime: this.time, uPR: this.pixelRatio, uCell: { value: CELL[sprite] ?? 0 }, uSpin: { value: spin }, uOwnColor: { value: own ? 1 : 0 },
      },
      vertexShader: DOT_VERT, fragmentShader: DOT_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    })
    const points = new THREE.Points(geo, mat)
    points.frustumCulled = false
    return { points, geo, mat, pos, alpha, scale, seed, colors, n }
  }

  /** own: of the look a hero wears, and not of their weapon nor of a unit's. */
  particles(entry, kind, tint, glow, own = false) {
    const spec = (own && AURAS[kind]) || PARTICLES[kind]
    if (!spec) return null
    const colour = kind === 'coins' ? new THREE.Color('#ffd25a') : kind === 'leaves' ? new THREE.Color('#6ade86') : tint
    const pts = this.pointsOf(spec.n, spec.sprite, colour, glow, spec.size, spec.spin)
    if (spec.is) {
      const cells = pts.geo.attributes.aCell.array, its = new THREE.Color()
      for (let i = 0; i < spec.n; i++) {
        const { cell, scale = 1, color } = spec.is(i)
        cells[i] = CELL[cell] + 1
        pts.scale[i] = scale
        its.set(color || colour).toArray(pts.colors, i * 3)
      }
      pts.mat.uniforms.uOwnColor.value = 2 // each its own, brighter in the middle
    }
    entry.tilt.add(pts.points)
    if (this.level >= 1) pts.geo.setDrawRange(0, Math.ceil(spec.n / 2))
    return { ...pts, spec, tmp: new THREE.Vector3() }
  }

  dispose(entry) {
    if (this.entries.get(entry.key) === entry) this.entries.delete(entry.key)
    if (!entry.group) return
    entry.group.removeFromParent()
    entry.mats.forEach(m => m.dispose())
    entry.basics.forEach(b => b.mat.dispose())
    entry.ornament?.column?.dispose()
    entry.sigil?.material.dispose()
    if (entry.particles) { entry.particles.geo.dispose(); entry.particles.mat.dispose() }
    this.release(entry.shared)
    entry.shared = null
    entry.group = null
  }

  /** One figure less on a model. Unused ones are kept for the next unit, up to a limit. */
  release(shared) {
    if (!shared) return
    shared.refs--
    if (this.bodies.size <= KEEP_BODIES) return
    const unused = [...this.bodies].filter(([, s]) => s.refs <= 0).sort((a, b) => (a[1].used || 0) - (b[1].used || 0))
    for (const [id, s] of unused.slice(0, this.bodies.size - KEEP_BODIES)) {
      this.drop(s)
      this.bodies.delete(id)
    }
  }

  drop(shared) {
    shared.geometry.dispose()
    shared.skin.dispose()
  }

  /** A unit is gone: its hologram breaks into the card's own pixels. */
  die(entry, now) {
    entry.state = 'out'
    entry.fadeAt = now
    entry.action = null
    if (!entry.ready || !entry.visible || !entry.group || this.level >= 2 || this.reduced) return
    const { shatter } = entry.shared.body
    const n = Math.min(shatter.length, this.level >= 1 ? 220 : 520)
    if (!n) return
    const pts = this.pointsOf(n, 'pixel', entry.tint, entry.tint, Math.max(2, entry.H / 34), 4, true)
    entry.group.updateMatrixWorld(true)
    const m = entry.rig.bust.matrixWorld
    const v = new THREE.Vector3()
    const vel = new Float32Array(n * 3)
    const every = shatter.length / n
    // Roughly the pose it dies in: what is over the hips comes down with them
    const rest = entry.rig.down, k = entry.down?.k || 0, hip = entry.rig.hip
    const drop = rest ? dropAt(rest, k) : 0
    for (let i = 0; i < n; i++) {
      let [x, y, z, r, g, b] = shatter[Math.floor(i * every)]
      if (rest) {
        y = (y > hip ? y - drop : y * Math.max(0, 1 - drop / hip)) * (1 - rest.crouch * k)
        z += rest.back * k
      }
      v.set(x, y, z).applyMatrix4(m)
      pts.pos.set([v.x, v.y, 150], i * 3)
      pts.colors.set([r * 0.75 + entry.tint.r * 0.25, g * 0.75 + entry.tint.g * 0.25, b * 0.75 + entry.tint.b * 0.25], i * 3)
      pts.alpha[i] = 1
      const a = hash(i * 3.1) * Math.PI * 2, sp = (0.25 + hash(i * 7.7) * 0.6) * entry.H / 300
      vel.set([Math.cos(a) * sp, Math.abs(Math.sin(a)) * sp * 1.2 + 0.08 * entry.H / 300, 0], i * 3)
    }
    pts.geo.attributes.aColor.needsUpdate = true
    pts.mat.blending = THREE.NormalBlending
    this.scene.add(pts.points)
    this.shatters.push({ ...pts, vel, start: now, H: entry.H })
  }

  endShatter(s) {
    s.points.removeFromParent()
    s.geo.dispose()
    s.mat.dispose()
    this.shatters = this.shatters.filter(x => x !== s)
  }

  /* ── Acting ── */
  /** A unit acts (see holograms.act, index.js). Returns what goes with it (cueOf), or false without a hologram to show it. */
  act(move) {
    if (!this.awake || this.off || this.down) return false
    const entry = this.entries.get(`c:${move.attackerId}`)
    if (!entry || !entry.ready || entry.state === 'out' || !entry.visible || entry.covered) return false
    const now = performance.now()
    const target = move.targetId != null ? this.entries.get(`c:${move.targetId}`) : null
    const D = Math.max(300, move.duration || 600), damage = move.damage || 0, heal = move.kind === 'heal'
    const to = { x: move.to?.x ?? entry.x, y: -(move.to?.y ?? -entry.y) }
    const at = target?.visible ? this.middle(target) : to // what is struck is the figure, not the card under it
    let style = entry.plan.style
    if (heal) style = 'cast'
    else if (move.kind === 'melee' && style !== 'melee') style = entry.plan.style
    else if (move.kind !== 'melee' && style === 'melee') style = 'cast'
    const dist = Math.hypot(to.x - entry.x, to.y - entry.y)
    // An arrow is drawn for longer and then crosses the board in a breath; a spell takes its time, a cure more
    const flight = style === 'bow' ? clamp(dist * 0.55, 170, Math.min(300, D - 160)) : clamp(dist * 0.85, heal ? 320 : 200, Math.min(420, D - 160))
    const dx = entry.x - to.x, dy = entry.y - to.y
    const len = Math.hypot(dx, dy) || 1
    const back = target ? target.H * 0.55 : 40
    entry.action = {
      style, start: now, D, to, at, flight, fired: false, heal, shoot: move.shoot, ...leapOf(D), hold: holdOf(style, damage),
      stop: { x: to.x + (dx / len) * back, y: to.y + (dy / len) * back },
    }
    if (target && target !== entry) target.hit = { at: now + D, heal, force: clamp(0.8 + damage * 0.06, 0.85, 1.4) }
    this.kick()
    return this.cueOf(move.attackerId)
  }

  /**
   * A hero casts. key: 'player1' | 'player2'; school: see SCHOOLS; to: [{ x, y }] on screen, or none
   * for a spell of their own side (at: the middle of what is there, when it is not the same); duration:
   * when it lands (ms); flies: whether the stage draws what flies (false: the board's effects do, from
   * `release` on); strike: they go in person, as hard as `damage`.
   * Returns when it leaves the hand, in ms, or null if there is no hologram to show it.
   */
  cast({ key, school = 'arcane', to = [], duration = 500, flies = false, heal = false, strike = false, damage = 0 }) {
    if (!this.awake || this.off || this.down || this.reduced) return null
    const entry = this.entries.get(`c:hero:${key}`)
    if (!entry || !entry.ready || entry.state === 'out' || !entry.visible || entry.covered || entry.action) return null
    this.endDance(entry) // the match comes first
    const look = SCHOOLS[school] || SCHOOLS.arcane
    const now = performance.now(), D = Math.max(150, duration)
    const targets = to.slice(0, 3).map(p => ({ x: p.x, y: -p.y }))
    // With nobody to aim at, towards the other side
    const aim = targets[0] || { x: entry.x, y: entry.y + (key === 'player1' ? 200 : -200) }
    const at = to[0]?.at ? { x: to[0].at.x, y: -to[0].at.y } : aim
    const flight = strike ? 0 : clamp(D * 0.55, 80, 460)
    const dx = entry.x - aim.x, dy = entry.y - aim.y, len = Math.hypot(dx, dy) || 1
    const style = strike ? 'melee' : entry.plan.style
    entry.action = {
      style, hero: true, start: now, D, to: aim, at, targets, flight, fired: false, heal, school, look, flies, tail: 650, ...leapOf(D), hold: holdOf(style, damage),
      stop: { x: aim.x + (dx / len) * entry.H * 0.4, y: aim.y + (dy / len) * entry.H * 0.4 },
    }
    if (!strike) { this.sigil(entry, school); this.gather(entry, look) }
    this.kick()
    return D - flight
  }

  /** A hero does an emote (dances.js). Returns whether there is a hologram to do it. */
  dance(key, id) {
    const def = danceOf(id)
    if (!def || !this.awake || this.off || this.down || this.reduced) return false
    const entry = this.entries.get(`c:hero:${key}`)
    if (!entry || !entry.ready || entry.state === 'out' || !entry.visible || entry.covered || entry.action) return false
    this.endDance(entry)
    entry.dance = { def, start: performance.now(), fired: 0 }
    if (def.sigil) this.sigil(entry, def.sigil)
    this.kick()
    return true
  }

  endDance(entry) {
    if (entry.dance?.def.sigil && entry.sigil) entry.sigil.visible = false
    entry.dance = null
  }

  /** How this figure will die (DEATH_LOOK); stone when the kind is unknown. */
  markDeath(entry, kind) {
    entry.deathKind = DEATH_LOOK[kind] ? kind : 'stone'
    entry.u.uStoneTint?.value.set(...DEATH_LOOK[entry.deathKind].tint)
  }

  /** A hero has fallen: they turn to stone and sink on their altar. */
  fall(key) {
    const entry = this.entries.get(`c:hero:${key}`)
    if (!entry || !entry.ready || entry.state === 'out' || this.reduced) return
    this.endDance(entry)
    entry.action = null
    entry.dyingAt = performance.now()
    this.markDeath(entry, 'stone')
    this.kick()
  }

  /** A hero is hurt (or healed) now. */
  hurt(key, heal = false) {
    const entry = this.entries.get(`c:hero:${key}`)
    if (!entry || !entry.ready || entry.state === 'out') return
    if (!heal) this.endDance(entry)
    entry.hit = { at: performance.now(), heal }
    this.kick()
  }

  /** The mark of the school, standing behind the hero; it opens and goes out with the gesture (see pose). */
  sigil(entry, school) {
    if (!entry.sigil) {
      entry.sigil = this.sigilMesh(school)
      entry.sigil.position.set(0, 0.62, -0.34)
      entry.tilt.add(entry.sigil)
    }
    entry.sigil.material.map = this.sigilMap(school)
    entry.sigil.visible = true
  }

  sigilMap(school) {
    if (!this.sigils.has(school)) this.sigils.set(school, drawSigil(school))
    return this.sigils.get(school)
  }

  sigilMesh(school) {
    this.sigilGeo ||= new THREE.PlaneGeometry(1, 1)
    const mat = new THREE.MeshBasicMaterial({ map: this.sigilMap(school), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.AdditiveBlending })
    return new THREE.Mesh(this.sigilGeo, mat)
  }

  /** What the spell is made of comes in from around the hero. */
  gather(entry, look) {
    const b = this.takeBurst(entry, 14, false, look)
    if (!b) return
    b.mode = 'gather'
    const cx = entry.x, cy = entry.y + entry.H * 0.62
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + hash(i) * 0.5, r = entry.H * (0.7 + hash(i * 3) * 0.35)
      b.pos.set([cx + Math.cos(a) * r, cy + Math.sin(a) * r, 140], i * 3)
      b.vel.set([(-Math.cos(a + 0.35) * r) / 165, (-Math.sin(a + 0.35) * r) / 165, 0], i * 3)
      b.alpha[i] = 1
      b.scale[i] = 0.7 + hash(i * 5) * 0.7
    }
  }

  /* ── The loop ── */
  /** Something on the board changed that the figures show: the next frame is drawn, even with the loop stopped. */
  stir() {
    this.dirty = true
    this.kick()
  }

  kick() {
    if (this.raf || !this.awake || !this.renderer || document.hidden || this.down) return
    this.raf = requestAnimationFrame(this.frame)
  }

  frame = (now) => {
    this.raf = 0
    if (!this.awake || !this.renderer || document.hidden) return
    const busy = this.isBusy(now)
    const idle = !this.reduced && this.level < 2
    const due = busy || this.dirty || (idle && now - this.lastRender >= (this.level >= 1 ? IDLE_FRAME_LIGHT : IDLE_FRAME) - 2)
    let cpu = 0
    if (due) {
      const t0 = performance.now()
      this.update(now)
      this.renderer.render(this.scene, this.camera)
      this.dirty = false
      cpu = performance.now() - t0 || 0.01
      this.lastRender = now
    }
    // Every frame counts, drawn or not: the gaps between them say how the whole page is doing
    const level = this.watchdog.frame(now, cpu, busy)
    if (level !== null) this.applyLevel(level, this.watchdog.reasons.at(-1)?.why || '')
    if ((this.entries.size && (busy || idle)) || this.busyFx()) this.kick()
    else this.watchdog.pause()
  }

  busyFx() {
    return this.shots.some(s => s.active) || this.bursts.some(b => b.active) || this.shatters.length > 0
  }

  isBusy(now) {
    for (const entry of this.entries.values()) {
      if (entry.action || entry.dance || entry.state !== 'live' || (entry.hit && now < entry.hit.at + HIT) || (entry.dyingAt && now < entry.dyingAt + CRUMBLE)) return true
      // On the way down or up, or about to be: a card is marked and unmarked without another scan
      if (entry.down && entry.visible && !entry.dyingAt && (entry.down.k !== entry.down.to || entry.down.to !== (isSpent(entry.el) ? 1 : 0))) return true
    }
    return this.busyFx()
  }

  update(now) {
    this.time.value = now / 1000
    const t = now / 1000
    const idle = !this.reduced && this.level < 2
    // Where the cards are: read for all of them at once, ten times a second (or after a scroll or a
    // resize), not once per figure per frame — each read made the browser lay out the page again
    const measure = this.dirty || now - (this.measuredAt || 0) >= MEASURE_MS
    if (measure) this.measuredAt = now
    for (const entry of [...this.entries.values()]) {
      const el = entry.el
      let shown = !!el && el.isConnected && !entry.covered
      if (shown && (measure || !entry.rect)) {
        entry.rect = el.getBoundingClientRect()
        const stat = entry.spot || entry.card.hero ? null : el.querySelector('.nlc-stat')
        entry.statTop = stat ? stat.getBoundingClientRect().top : Infinity
      }
      if (shown) {
        const r = entry.rect
        if (r.width < 4 || r.bottom < -200 || r.top > window.innerHeight + 200) shown = false
        else if (entry.spot) {
          entry.homeX = r.left + r.width / 2
          entry.homeY = -(entry.card.hero ? r.top + r.height * SPOT_HERO.feet : r.bottom - 2)
          // A hero is shown whole: as tall as the place allows, and no wider than it
          entry.H = entry.card.hero
            ? clamp(Math.min(r.width * SPOT_HERO.width, (r.height * SPOT_HERO.height) / (Math.cos(TILT) * (entry.rig?.top || 1))), 40, HERO.max)
            : clamp(r.height * 0.9, 30, 220)
          entry.cardTop = -(r.top + r.height * 0.3)
          // A preview grown big enough deserves the finer figure (and back again)
          if (entry.ready && entry.state !== 'out' && entry.step !== this.stepFor(entry)) this.dress(entry)
        } else if (entry.card.hero) {
          entry.homeX = r.left + r.width / 2
          entry.homeY = -(r.top + r.height * HERO.feet)
          entry.H = clamp(Math.min(r.width * HERO.width, (r.height * HERO.height) / (Math.cos(TILT) * (entry.rig?.top || 1))), 40, HERO.max)
          entry.cardTop = -(r.top + r.height * 0.7)
        } else {
          entry.homeX = r.left + r.width / 2
          // A tall creature is held back so that its head does not reach the lane above
          const reach = (r.height * (FIGURE.feet + FIGURE.over)) / (Math.cos(TILT) * (entry.rig?.top || 1))
          entry.H = clamp(Math.min(r.width * FIGURE.width, reach), 34, FIGURE.max)
          entry.homeY = -Math.min(r.top + r.height * FIGURE.feet, entry.statTop - 1 - PLINTH_DROP * entry.H)
          entry.cardTop = -(r.top + r.height * 0.35) // the middle of the card's art
        }
      }
      if (entry.state === 'out') {
        const p = (now - entry.fadeAt) / 260
        if (p >= 1 || entry.x === null || !entry.ready) { this.dispose(entry); continue }
        entry.u.uDissolve.value = 0.3 + p * 0.7
        entry.u.uFlash.value = Math.max(0, 0.8 - p)
        this.fade(entry, 1 - p)
        continue
      }
      // Death. The card dies its kind of death first (choreography) and its figure with it (DEATH_LOOK), then both break. A
      // card taken off the page between two scans dies here too, while its figure can still be seen
      if (entry.ready && !entry.spot && !entry.card.hero) {
        const gone = entry.visible && el && !el.isConnected && !!document.querySelector('.board-root')
          && !document.querySelector(`.card.card-field[data-card-id="${CSS.escape(el.dataset.cardId)}"]`)
        const a = entry.action
        if (!entry.dyingAt && shown && el.closest('.is-petrifying, .is-dying') && (!a || now - a.start > a.D + a.hold + 580)) {
          entry.dyingAt = now
          this.markDeath(entry, el.closest('.is-dying')?.dataset.death)
          entry.action = null
        }
        if (gone || (entry.dyingAt && shown && now - entry.dyingAt >= (this.reduced ? 0 : CRUMBLE))) { this.die(entry, now); continue }
      }
      entry.visible = shown && entry.ready
      entry.group.visible = entry.visible
      if (!entry.visible) continue
      if (entry.x === null) { entry.x = entry.homeX; entry.y = entry.homeY }
      entry.tilt.scale.setScalar(entry.H)
      entry.u.uHeight.value = entry.H * (entry.rig.top + 0.1)
      entry.u.uOutline.value = clamp(entry.H / 70, 0.9, 1.7) // the ink: about a pixel and a half on screen
      this.pose(entry, now, t, idle && !entry.dyingAt)
      if (entry.solidify) { entry.solidify = false; this.fade(entry, 1) }
      entry.group.position.set(entry.x, entry.y, entry.action ? 80 : 0)
      entry.u.uBase.value = entry.y - entry.H * 0.05
      this.decorate(entry, t, idle)
    }
    this.updateFx(now)
  }

  fade(entry, k) {
    entry.u.uAlpha.value = k
    if (entry.ornament?.column) entry.ornament.column.uniforms.uAlpha.value = COLUMN * k
    // The bodies stay in the blended pass even standing: flipped to opaque before their first draw,
    // each shader was compiled a second time, in the middle of a frame (FIGURE_ORDER keeps them first)
    for (const b of entry.basics) b.mat.opacity = b.base * k
    if (entry.particles) entry.particles.mat.uniforms.uAlpha.value = k
  }

  /** Which way a figure faces when it does nothing (its own turn, a creature's flank, taken back). */
  restYaw(entry) {
    if (entry.spot) return entry.spotYaw ?? (entry.card.hero ? FACING.heroSpot : FACING.spot)
    if (entry.card.hero) return entry.side === 'mine' ? FACING.hero : -FACING.hero
    return FACING[entry.side] - (entry.rig?.yaw || 0)
  }

  /** How far down a unit is, 0 standing to 1 on its knee: towards `to`, in `ms`, after `wait`. */
  settle(entry, to, now, ms, wait = 0) {
    const d = entry.down
    // Another way to go, or the same one in a hurry (told to strike while it is still getting up)
    if (d.to !== to || ms < d.ms) Object.assign(d, { from: d.k, to, at: now + wait, ms })
    if (this.reduced) d.k = to
    else if (d.k !== to && now >= d.at) {
      const p = clamp((now - d.at) / d.ms, 0, 1)
      d.k = p >= 1 ? to : lerp(d.from, to, ms <= RISE_TO_ACT_MS ? out(p) : ease(p))
    }
    return d.k
  }

  /**
   * The body. Every action is a few poses eased into each other: where it stands (x, y and a hop),
   * where it faces, how it bends and twists, how it squashes, how far it stands out.
   */
  pose(entry, now, t, idle) {
    const rig = entry.rig
    const ph = entry.phase
    let x = entry.homeX, y = entry.homeY, hop = 0
    // It faces one way and stays there (a preview may ask for its own angle, data-holo-yaw)
    let yaw = this.restYaw(entry)
    let bend = idle ? Math.sin(t * 1.3 + ph) * 0.02 : 0
    let twist = 0
    let sx = 1, sy = 1, step = 0, charge = 0
    const breath = idle ? 0.018 * Math.sin(t * 2.1 + ph) : 0
    const stride = now / 62 // the phase of the steps
    const joints = (this.asked ||= restPose())
    standing(idle ? t : 0, ph, joints)
    const stood = (this.stood ||= new Float64Array(6))
    stood.set(joints.left, 0)
    stood.set(joints.right, 3)

    // Coming out of the card: it rises from the middle of the art, flat, and takes its depth
    if (entry.state === 'in') {
      const p = clamp((now - entry.fadeAt) / FADE_IN, 0, 1)
      const k = out(p)
      entry.u.uReveal.value = Math.min(1, p * 1.4)
      entry.u.uExtrude.value = k
      y = lerp(entry.cardTop ?? entry.homeY, entry.homeY, k)
      sy *= lerp(0.2, 1, k)
      sx *= lerp(1.3, 1, k)
      yaw = lerp(yaw * 0.6, yaw, k)
      this.fade(entry, Math.min(1, p * 2.5))
      // It comes down on its plinth with its weight: a squash, then back
      const thud = Math.sin(clamp((p - 0.62) / 0.38, 0, 1) * Math.PI)
      sy *= 1 - 0.11 * thud; sx *= 1 + 0.08 * thud
      joints.dip += 0.05 * thud
      if (p >= 1) { entry.state = 'live'; entry.u.uReveal.value = 1; entry.u.uExtrude.value = 1; this.fade(entry, 1) }
    }

    const a = entry.action
    const d = a || entry.state !== 'live' ? null : entry.dance
    if (d) {
      const { def } = d, e = now - d.start
      if (e >= def.ms) this.endDance(entry)
      else {
        const b = { x: 0, hop: 0, yaw: 0, bend: 0, twist: 0, sx: 1, sy: 1, step: 0, charge: 0 }
        def.at(e / 1000, e / def.ms, joints, b)
        const k = ease(Math.min(1, e / 250, (def.ms - e) / 250)) // in from how it stood, and back to it
        x += b.x * entry.H; hop += b.hop
        yaw = yaw * (1 - k) + b.yaw; bend = bend * (1 - k) + b.bend; twist = twist * (1 - k) + b.twist
        sx *= b.sx; sy *= b.sy; step = b.step; charge = b.charge
        if (step > 0.5) running(stride, joints)
        for (; d.fired < def.bursts.length && def.bursts[d.fired][0] <= e; d.fired++) {
          const [, bx, by] = def.bursts[d.fired]
          this.burst(x + bx * entry.H, entry.homeY + by * entry.H * rig.top, entry, 'impact', false, def.look)
        }
      }
    }
    if (a) {
      let e = now - a.start
      const D = a.D
      // Hit-stop: the pose holds for an instant when the blow lands
      if (e > D) e = Math.max(D, e - a.hold)
      // A creature stands turned to show its flank; to strike, it takes that turn back (the short way round)
      const face = (tx, ty) => {
        const v = Math.atan2(tx - entry.x, -(ty - entry.y)) - rig.yaw
        return Math.atan2(Math.sin(v), Math.cos(v))
      }
      if (a.style === 'melee') {
        const crouch = a.leaves // anticipation
        const land = a.lands // the leap ends; the blow follows
        const back = 380
        if (e < crouch) {
          const k = ease(e / crouch)
          yaw = lerp(yaw, face(a.stop.x, a.stop.y), k)
          sy = 1 - 0.14 * k; sx = 1 + 0.1 * k; bend = -0.22 * k; twist = -0.35 * k
          joints.dip += 0.05 * k
        } else if (e < land) {
          const k = (e - crouch) / (land - crouch)
          const kk = ease(k)
          x = lerp(entry.homeX, a.stop.x, kk); y = lerp(entry.homeY, a.stop.y, kk)
          hop = Math.sin(k * Math.PI) * 0.45 // an arc
          yaw = face(a.stop.x, a.stop.y)
          const stretch = Math.sin(k * Math.PI)
          sy = 1 + 0.14 * stretch; sx = 1 - 0.09 * stretch
          bend = lerp(-0.22, 0.2, kk); twist = lerp(-0.35, -0.6, kk); step = 1
          running(stride, joints)
          striking('melee', { drawn: ease(k * 2 - 1) }, joints, rig.joints) // the blow is already being raised
        } else if (e < D) {
          const k = ease((e - land) / (D - land))
          x = a.stop.x; y = a.stop.y
          yaw = face(a.to.x, a.to.y)
          // Wind-up: the whole figure coils back, a little squashed from the landing
          bend = lerp(0.2, -0.38, k); twist = lerp(-0.6, -0.95, k)
          sy = 1 - 0.1 * (1 - k); sx = 1 + 0.07 * (1 - k)
          striking('melee', { drawn: 1 }, joints, rig.joints)
        } else if (e < D + 200) {
          const k = (e - D) / 200
          x = a.stop.x; y = a.stop.y
          yaw = face(a.to.x, a.to.y)
          if (!a.fired) { a.fired = true; this.slash(entry, a.at); this.burst(a.at.x, a.at.y, entry, 'impact') }
          // The strike snaps through, then settles (follow-through)
          const snap = out(Math.min(1, k * 3))
          bend = lerp(-0.38, 0.5, snap) * (1 - ease(Math.max(0, k * 1.5 - 0.5)) * 0.6)
          twist = lerp(-0.95, 0.75, snap) * (1 - ease(Math.max(0, k * 1.5 - 0.5)) * 0.6)
          sy = 1 + 0.08 * (1 - k); sx = 1 - 0.05 * (1 - k)
          striking('melee', { drawn: 1, thrown: snap, gone: ease(k * 1.5 - 0.5) * 0.6 }, joints, rig.joints)
        } else if (e < D + 200 + back) {
          const k = (e - D - 200) / back
          const kk = ease(k)
          x = lerp(a.stop.x, entry.homeX, kk); y = lerp(a.stop.y, entry.homeY, kk)
          hop = Math.abs(Math.sin(k * Math.PI * 2)) * 0.16 // two hops home
          yaw = face(entry.homeX, entry.homeY)
          bend = 0.2 * (1 - kk); twist = 0.3 * (1 - kk); step = 1
          running(stride, joints)
        } else if (e >= D + 200 + back + 180) entry.action = null
      } else {
        // Ranged: turn, coil (draw the bow / gather the spell), let go so it lands at D, recoil
        const release = D - a.flight
        const target = face(a.to.x, a.to.y)
        if (e < release) {
          const k = ease(e / Math.max(1, release))
          yaw = lerp(yaw, target, Math.min(1, k * 2))
          if (a.style === 'bow') { twist = -0.5 * k; bend = -0.14 * k; sy = 1 - 0.05 * k; if (a.hero) charge = k * 0.6 }
          else if (a.style === 'slam') { bend = -0.44 * k; hop += 0.2 * k; charge = k; sy = 1 + 0.1 * k; sx = 1 - 0.06 * k; twist = -0.25 * k }
          else { bend = -0.32 * k; hop += 0.14 * k; charge = k; sy = 1 + 0.06 * k; sx = 1 - 0.04 * k }
          striking(a.style, { drawn: k }, joints, rig.joints)
          if (rig.floats) { bend = -0.4 * k; sy = 1 - 0.1 * k; sx = 1 + 0.08 * k }
        } else {
          if (!a.fired) {
            a.fired = true
            entry.group.updateMatrixWorld(true)
            const from = new THREE.Vector3(0, rig.top * 0.72, 0.1)
            entry.tilt.localToWorld(from)
            if (a.hero) this.letGo(entry, from, a)
            else this.fire(entry, from, a)
          }
          const k = (e - release) / Math.max(1, D + (a.tail || 300) - release)
          const snap = out(Math.min(1, k * 4))
          yaw = lerp(target, yaw, ease(Math.max(0, k * 1.4 - 0.4)))
          if (a.style === 'bow') { twist = lerp(-0.5, 0.18, snap) * (1 - ease(k)); bend = lerp(-0.14, -0.26, snap) * (1 - ease(k)) }
          else if (a.style === 'slam') {
            // Down with the whole body, and the ground answers
            bend = lerp(-0.44, 0.42, snap) * (1 - ease(k)); twist = lerp(-0.25, 0.3, snap) * (1 - ease(k)); hop += 0.2 * (1 - snap)
            sy = 1 - 0.16 * Math.sin(Math.min(1, k * 2.4) * Math.PI); sx = 1 + 0.1 * Math.sin(Math.min(1, k * 2.4) * Math.PI); charge = 1 - ease(k)
          } else { bend = lerp(-0.32, 0.38, snap) * (1 - ease(k)); hop += 0.14 * (1 - ease(k)); charge = 1 - snap; sy = 1 + 0.12 * (1 - snap) }
          striking(a.style, { drawn: 1, thrown: snap, gone: ease(k) }, joints, rig.joints)
          if (rig.floats) { bend = lerp(-0.4, 0.45, snap) * (1 - ease(k)); sx = 1 - 0.08 * (1 - snap); sy = 1 + 0.12 * (1 - snap) }
          if (k >= 1) entry.action = null
        }
      }
    }

    // On its feet until it strikes, and on its knee from the end of the blow until it may strike again
    const spent = !!entry.down && isSpent(entry.el)
    // Picked to strike, it readies its weapon (a spent one can still be picked, as the target of a power)
    if (entry.down && !spent && !a && entry.state === 'live' && entry.el?.classList.contains('selected')) striking(entry.plan.style, { drawn: 0.3 }, joints, rig.joints)
    let down = 0
    if (entry.down) {
      if (entry.dyingAt) down = entry.down.k // turned to stone as it was
      else if (a) down = this.settle(entry, 0, now, RISE_TO_ACT_MS)
      else if (entry.state !== 'live') down = entry.down.k // it comes out of its card as it is
      else down = spent ? this.settle(entry, 1, now, KNEEL_MS, KNEEL_WAIT) : this.settle(entry, 0, now, RISE_MS, (ph % 1) * RISE_SPREAD)
    }
    // Now and then it looks about, each unit in its own time: standing, the trunk turns a little and
    // the feet stay where they are; on its knee, only the head lifts (writeDown, below)
    const life = t * 0.11 + ph * 0.137
    const glance = idle && life % 1 < 0.2 ? Math.sin(((life % 1) / 0.2) * Math.PI) ** 2 : 0
    if (entry.down && !a && !d) {
      twist += (Math.floor(life) % 2 ? 0.16 : -0.16) * glance * (1 - down)
      joints.nod -= 0.08 * glance * (1 - down)
    }

    let shake = 0, jolt = 0
    if (a?.school) {
      // Each school takes the body its own way
      if (a.school === 'lightning') charge *= 0.55 + 0.45 * Math.sign(Math.sin(now / 21))
      else if (a.school === 'ice') shake += Math.sin(now / 13) * charge * entry.H * 0.012
      else if (a.school === 'shadow') { sx *= 1 - 0.1 * charge; sy *= 1 + 0.05 * charge }
      else if (a.school === 'holy') hop += 0.08 * charge
      else if (a.school === 'fire') sy *= 1 + 0.025 * Math.sin(now / 34) * charge
      entry.u.uTint.value.copy(entry.tint).lerp(this.schoolColor(a.look), Math.min(1, charge * 1.2))
    }
    if (entry.sigil?.visible) {
      const s = entry.sigil, dancing = !a && entry.dance, e = a ? now - a.start : dancing ? now - dancing.start : Infinity
      const open = a ? out(Math.min(1, e / Math.max(120, a.D - a.flight))) : dancing ? out(Math.min(1, e / 900)) : 0
      const gone = a ? clamp((e - a.D) / (a.tail || 300), 0, 1) : dancing ? clamp((e - dancing.def.ms + 600) / 600, 0, 1) : 1
      s.material.opacity = open * (1 - gone) * 0.9
      s.scale.setScalar((0.5 + 0.8 * open) * (1 + gone * 0.35))
      s.rotation.z = now / 900
      if ((!a && !dancing) || gone >= 1) { s.visible = false; entry.u.uTint.value.copy(entry.tint) }
    }

    if (rig.rest) this.takeArms(entry, joints, !!(a || d))

    // Hit: a flash, a jolt backwards, a squash, a shake
    if (entry.hit) {
      const p = (now - entry.hit.at) / HIT
      if (p >= 0 && p < 1) {
        const k = 1 - p
        if (entry.hit.heal) { entry.u.uFlash.value = 0; charge = Math.max(charge, k); sy *= 1 + 0.05 * k }
        else {
          const f = k * (entry.hit.force || 1) // harder for a harder blow
          jolt = k
          entry.u.uFlash.value = p < 0.18 ? 0.85 : k * 0.4
          shake += Math.sin(p * 46) * f * entry.H * 0.045
          bend += -0.45 * Math.sin(Math.min(1, p * 2.2) * Math.PI) * f
          sy *= 1 - 0.12 * f; sx *= 1 + 0.08 * f
          joints.left[0] -= 0.7 * k; joints.right[0] -= 0.7 * k; joints.left[1] += 0.35 * k; joints.right[1] += 0.35 * k
          joints.dip += 0.05 * k; joints.nod -= 0.25 * k
        }
      } else if (p >= 1) { entry.hit = null; entry.u.uFlash.value = 0 }
    }

    // Falling: a shudder as death takes it, and the body goes its kind's way (DEATH_LOOK) and stays
    if (entry.dyingAt && !this.reduced) {
      const look = DEATH_LOOK[entry.deathKind] || DEATH_LOOK.stone
      let k = ease((now - entry.dyingAt) / SLUMP)
      if (look.jerk) k = Math.floor(k * 5) / 5
      const give = Math.max(0, look.slump), limp = Math.min(1, give)
      shake += Math.sin((now - entry.dyingAt) / look.freq) * entry.H * look.shake * (1 - k)
      bend += 0.34 * k * look.slump; sy *= 1 - (0.1 * limp + (look.sink || 0)) * k; sx *= 1 + 0.04 * k
      hop += (look.rise || 0) * k
      joints.nod += 0.3 * k * limp; joints.dip += 0.1 * k * limp
      for (const arm of [joints.left, joints.right]) { arm[0] *= 1 - 0.7 * k * limp; arm[1] *= 1 - 0.7 * k * limp }
      entry.u.uStone.value = look.flicker ? k * (0.55 + 0.45 * Math.sign(Math.sin(now / 23))) : k
      entry.u.uCharge.value = 0
    }

    // Secondary motion: the top lags behind the movement, on a spring
    const vx = entry.lastX === null ? 0 : (x - entry.lastX) / Math.max(1, entry.H)
    entry.lastX = x
    const target = clamp(-vx * 2.2, -0.12, 0.12)
    entry.swayV += (target - entry.sway) * 0.18 - entry.swayV * 0.22
    entry.sway += entry.swayV

    entry.x = x + shake
    entry.y = y + hop * entry.H
    if (d && entry.dance) {
      entry.yaw.rotation.y += (yaw - entry.yaw.rotation.y) * 0.5 // whole turns and all
      entry.turned = true
    } else {
      if (entry.turned) { entry.turned = false; entry.yaw.rotation.y -= Math.round(entry.yaw.rotation.y / (2 * Math.PI)) * 2 * Math.PI }
      entry.yaw.rotation.y += (yaw - entry.yaw.rotation.y) * (a ? 0.32 : 0.1)
    }
    entry.root.scale.set(sx, sy, sx)
    entry.u.uSquash.value.set(sx, sy) // the pedestal stays as it is
    const u = entry.u
    u.uBend.value = bend
    u.uTwist.value = twist
    u.uSway.value = entry.sway + (idle ? Math.sin(t * 1.7 + ph) * 0.006 : 0)
    u.uBreath.value = breath
    u.uCharge.value = charge
    // The stride while it runs, the joints, and the cloth and the tail, that never stop
    const walk = u.uWalk.value
    walk.x = stride
    walk.y += (step * rig.gait.stride - walk.y) * 0.3
    if (walk.y < 0.002) walk.y = 0
    entry.y -= strideDrop(rig.hip, stride, walk.y) * entry.H
    follow(rig.pose, joints, a || entry.hit || entry.dance ? 0.5 : 0.16)
    if (!rig.gait.stride) rig.pose.legs[0] = rig.pose.legs[1] = 0
    writePose(u, rig.pose, rig.joints)
    u.uDrift.value = idle ? t * 1.7 + ph : ph
    // On its knee it is alive too: it breathes, shifts its weight a little and lifts its head now and then
    writeDown(u, rig.down, down, {
      rise: idle ? 0.007 * Math.sin(t * 2.1 + ph) : 0,
      lean: idle ? 0.02 * Math.sin(t * 0.53 + ph * 2) : 0,
      peek: 0.2 * glance,
      jolt,
    })
    // What a frame wears over or behind the head goes where the head went
    if (entry.ornamentHolder && rig.down) entry.ornamentHolder.position.set(0, rig.top + 0.06 - rig.down.head.y * down, rig.down.head.z * down)
  }

  /*
   * A model's arms rest round what they hold. A gesture that moves an arm far from where it stood takes
   * it over: the rest gives way, as much as the arm is free to go.
   */
  takeArms(entry, joints, acting) {
    const { rig, u } = entry
    const stood = this.stood
    for (let s = 0; s < 2; s++) {
      const side = s ? 'right' : 'left', arm = joints[side], i = s * 3
      const far = Math.max(Math.abs(arm[0] - stood[i]), Math.abs(arm[1] - stood[i + 1]), Math.abs(arm[2] - stood[i + 2]))
      rig.take[s] += (clamp(far / TAKE, 0, 1) - rig.take[s]) * (acting ? 0.5 : 0.16)
      const rest = s ? rig.rest.r : rig.rest.l, keep = 1 - rig.take[s] * rig.joints[side]
      ;(s ? u.uRestR : u.uRestL).value.set(rest[0] * keep, rest[1] * keep, rest[2] * keep)
    }
  }

  /** The frame's ornament and the look's particles. */
  decorate(entry, t, idle) {
    const tt = idle ? t : 0
    const o = entry.ornament
    if (o) {
      const k = o.kind
      if (k === 'scan') { const c = (tt * 0.6) % 1; o.items[0].position.y = c * entry.rig.top; o.items[0].material.opacity = 0.7 * Math.sin(c * Math.PI) * entry.u.uAlpha.value }
      else if (k === 'wisps') {
        const d = (this.dummy ||= new THREE.Object3D())
        for (let i = 0; i < o.n; i++) {
          // They wander: waves out of step, so that no path shows; each stays on its side
          const s = i ? 1 : -1, p = tt + i * 7.3
          d.position.set(s * (0.4 + Math.sin(p * 0.83) * 0.1 + Math.sin(p * 1.71) * 0.05), 0.48 + Math.sin(p * 0.57) * 0.26 + Math.sin(p * 1.37) * 0.09, Math.sin(p * 0.69 + 1) * 0.22)
          d.rotation.set(0, Math.sin(p) * 0.8, 0)
          d.scale.set(o.size[0], o.size[1], o.size[2])
          d.updateMatrix()
          o.inst.setMatrixAt(i, d.matrix)
        }
        o.inst.instanceMatrix.needsUpdate = true
      }
      else if (k === 'ember') entry.u.uRune.value = RUNE + 0.45 * Math.sin(tt * 9) * Math.sin(tt * 5.3) // the runes flicker like coals
      else if (k === 'sun') o.column.uniforms.uAlpha.value = COLUMN * entry.u.uAlpha.value * (0.8 + 0.2 * Math.sin(tt * 1.2))
    }
    const pt = entry.particles
    if (pt && pt.points.visible) {
      const { spec, pos, alpha, seed, n, tmp } = pt
      const height = entry.rig.top - (entry.rig.down?.head.y || 0) * (entry.down?.k || 0)
      // Only those drawn (the lighter levels draw half): the rest are neither moved nor sent
      const drawn = Math.min(n, pt.geo.drawRange.count)
      for (let i = 0; i < drawn; i++) {
        const al = spec.at(i, seed[i], idle ? t : seed[i] * 4, tmp, n)
        pos[i * 3] = tmp.x; pos[i * 3 + 1] = tmp.y * Math.max(0.6, height); pos[i * 3 + 2] = tmp.z
        alpha[i] = clamp(al, 0, 1)
      }
      pt.geo.attributes.position.clearUpdateRanges()
      pt.geo.attributes.position.addUpdateRange(0, drawn * 3)
      pt.geo.attributes.position.needsUpdate = true
      pt.geo.attributes.aAlpha.clearUpdateRanges()
      pt.geo.attributes.aAlpha.addUpdateRange(0, drawn)
      pt.geo.attributes.aAlpha.needsUpdate = true
      pt.mat.uniforms.uSize.value = spec.size * entry.H / 100
    }
  }

  /**
   * The arrows, bolts and sparks of a blow draw with shaders no figure uses: compiled on the first
   * blow, they froze it for 1.4 s on Windows (docs/perf-animacoes.md). They are compiled once, in the
   * browser's spare time, as soon as the first figure stands; the shots made for it stay in the pool.
   */
  warmEffects() {
    if (this.warmed || !this.renderer?.compileAsync) return
    this.warmed = true
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 200))
    idle(() => {
      if (!this.renderer || !this.scene) { this.warmed = false; return }
      const white = new THREE.Color(1, 1, 1)
      const parts = ['arrow', 'bolt'].map(type => this.shot(type, 'spark', white, white)).filter(Boolean)
        .flatMap(s => [s.group, s.trail.points])
      // The sigil of a cast draws with a shader of its own too: compiled here, and kept so it stays
      const sigil = this.sigilMesh('arcane')
      this.warmSigil = sigil.material
      parts.push(sigil)
      // Only these: compiling the whole scene again would add a variant for every figure standing solid
      try { for (const part of parts) this.renderer.compileAsync(part, this.camera, this.scene).catch(() => {}) } catch {}
    }, { timeout: 2000 })
  }

  /* ── What flies: arrows and bolts of the look's own shape ── */
  shot(type, sprite, color, core) {
    let s = this.shots.find(x => !x.active && x.type === type)
    if (!s) {
      if (this.shots.filter(x => x.type === type).length >= SHOTS_IN_FLIGHT) return null
      const group = new THREE.Group()
      const mats = []
      let arrow = null
      if (type === 'arrow') {
        this.arrowGeo ||= { box: new THREE.BoxGeometry(1, 1, 1), cone: new THREE.ConeGeometry(0.5, 1, 4) }
        const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
        mats.push(mat)
        const shaft = new THREE.Mesh(this.arrowGeo.box, mat); shaft.scale.set(1, 0.05, 0.05); shaft.position.x = -0.4
        const head = new THREE.Mesh(this.arrowGeo.cone, mat); head.scale.set(0.16, 0.28, 0.16); head.position.x = 0.18; head.rotation.z = -Math.PI / 2
        const fletch = new THREE.Mesh(this.arrowGeo.box, mat); fletch.scale.set(0.22, 0.22, 0.02); fletch.position.x = -0.86; fletch.rotation.x = Math.PI / 4
        arrow = new THREE.Group()
        arrow.add(shaft, head, fletch)
        group.add(arrow)
      }
      const trail = this.pointsOf(10, sprite, color, core, 14, 3)
      this.scene.add(trail.points)
      group.visible = false
      this.scene.add(group)
      s = {
        type, group, arrow, trail, mats, active: false, history: [],
        dispose: () => { group.removeFromParent(); trail.points.removeFromParent(); mats.forEach(m => m.dispose()); trail.geo.dispose(); trail.mat.dispose() },
      }
      this.shots.push(s)
    }
    s.trail.mat.uniforms.uCell.value = CELL[sprite] ?? 0
    s.trail.mat.uniforms.uColor.value = color
    s.trail.mat.uniforms.uCore.value = core
    if (s.arrow) s.mats[0].color.copy(core)
    return s
  }

  schoolColor(look) {
    return ((this.schoolColors ||= {})[look.color] ||= new THREE.Color(look.color))
  }

  /** The spell leaves the hero: the burst at the hand, the ground under a slam, and what flies. */
  letGo(entry, from, a) {
    this.burst(from.x, from.y, entry, 'impact', a.heal, a.look)
    if (a.style === 'slam') for (const s of [-1, 1]) this.burst(entry.homeX + s * entry.H * 0.3, entry.homeY, entry, 'impact', a.heal, a.look)
    if (a.flies) for (const at of a.targets) this.fire(entry, from, { ...a, at })
  }

  /** What a figure lets go, from its hand to where it lands as the blow does. */
  fire(entry, from, a) {
    const theme = entry.theme
    const isArrow = a.style === 'bow'
    const now = performance.now(), to = a.at || a.to, over = arcOf(from, to)
    const flight = Math.max(60, a.start + a.D - now)
    // The board's effects draw it (AnimationLayer) when they can; the trail of a look from the shop goes with it
    const drawn = !!a.shoot?.({ from: { x: from.x, y: -from.y }, to: { x: to.x, y: -to.y }, flight, over })
    if (drawn && (a.heal || !theme.particles)) return
    // The look's own shape, when there is a look; else what the unit throws
    const sprite = a.look ? a.look.sprite : a.heal ? 'leaf' : SKIN_SPRITE[theme.particles] || entry.plan.shotSprite
    const color = new THREE.Color(a.look ? a.look.color : a.heal ? '#7affa0' : theme.particles ? theme.tint : entry.plan.shotColor)
    const core = new THREE.Color(a.look ? a.look.core : theme.glow)
    const s = this.shot(isArrow ? 'arrow' : 'bolt', sprite, color, core)
    if (!s) return
    Object.assign(s, {
      active: true, start: now, end: now + flight, from: { x: from.x, y: from.y }, to: { x: to.x, y: to.y }, arc: over,
      entry, sprite, heal: a.heal, look: a.look || null, H: entry.H, history: [],
    })
    s.group.scale.setScalar(entry.H * 0.42)
    s.trail.mat.uniforms.uSize.value = entry.H * (isArrow ? 0.12 : 0.24)
    s.group.position.set(from.x, from.y, 120)
    s.group.visible = isArrow && !drawn
    s.trail.points.visible = true
  }

  /** The sword's arc: sprites of the look along the swing, gone in a moment. */
  slash(entry, to) {
    const b = this.takeBurst(entry, 12)
    if (!b) return
    const ang = Math.atan2(to.y - entry.y, to.x - entry.x)
    b.mode = 'slash'
    b.points.position.set(0, 0, 0)
    for (let i = 0; i < 12; i++) {
      const k = i / 11
      const a = ang + (k - 0.5) * 2.2
      const r = entry.H * 0.42
      b.pos.set([to.x - Math.cos(ang) * entry.H * 0.2 + Math.cos(a) * r * 0.6, to.y - Math.sin(ang) * entry.H * 0.2 + Math.sin(a) * r, 140], i * 3)
      b.vel.set([Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0], i * 3)
      b.alpha[i] = 1
      b.scale[i] = 0.6 + Math.sin(k * Math.PI) * 0.9
    }
  }

  /** Where a blow or a shot lands: sprites of the look burst out. */
  burst(x, y, entry, mode = 'impact', heal = false, look = null) {
    const b = this.takeBurst(entry, 14, heal, look)
    if (!b) return
    b.mode = mode
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + hash(i) * 0.4
      const sp = (0.12 + hash(i * 3) * 0.16) * entry.H / 100
      b.pos.set([x, y, 140], i * 3)
      b.vel.set([Math.cos(a) * sp, Math.sin(a) * sp + (heal ? 0.06 : 0), 0], i * 3)
      b.alpha[i] = 1
      b.scale[i] = 0.7 + hash(i * 5) * 0.6
    }
  }

  takeBurst(entry, n, heal = false, look = null) {
    if (!this.scene) return null
    let b = this.bursts.find(v => !v.active)
    if (!b) {
      if (this.bursts.length >= BURSTS) return null
      const pts = this.pointsOf(14, 'spark', new THREE.Color(1, 1, 1), new THREE.Color(1, 1, 1), 16, 2)
      b = { ...pts, vel: new Float32Array(14 * 3) }
      this.scene.add(b.points)
      this.bursts.push(b)
    }
    const theme = entry.theme
    b.mat.uniforms.uCell.value = CELL[look ? look.sprite : heal ? 'leaf' : SKIN_SPRITE[theme.particles] || 'spark']
    b.mat.uniforms.uColor.value = new THREE.Color(look ? look.color : heal ? '#7affa0' : theme.tint)
    b.mat.uniforms.uCore.value = new THREE.Color(look ? look.core : theme.glow)
    b.mat.uniforms.uSize.value = entry.H * 0.2
    b.geo.setDrawRange(0, n)
    b.start = performance.now()
    b.active = true
    b.points.visible = true
    return b
  }

  updateFx(now) {
    for (const s of this.shots) {
      if (!s.active) continue
      const p = (now - s.start) / (s.end - s.start)
      if (p >= 1) {
        s.active = false
        s.group.visible = false
        s.trail.points.visible = false
        this.burst(s.to.x, s.to.y, s.entry, 'impact', s.heal, s.look)
        continue
      }
      const k = Math.max(0, p)
      const x = lerp(s.from.x, s.to.x, k)
      const y = lerp(s.from.y, s.to.y, k) + Math.sin(k * Math.PI) * s.arc
      if (s.arrow) {
        const dx = s.to.x - s.from.x
        const dy = (s.to.y - s.from.y) + Math.cos(k * Math.PI) * Math.PI * s.arc
        s.group.rotation.z = Math.atan2(dy, dx)
        s.group.position.set(x, y, 120)
      }
      s.history.unshift([x, y])
      if (s.history.length > 20) s.history.length = 20
      const { pos, alpha, scale } = s.trail
      for (let i = 0; i < 10; i++) {
        const h = s.history[Math.min(s.history.length - 1, i * 2)]
        pos.set([h[0], h[1], 130 - i], i * 3)
        alpha[i] = (1 - i / 10) * (s.arrow && i === 0 ? 0.4 : 1)
        scale[i] = i === 0 ? (s.arrow ? 0.6 : 1.4) : 1 - i / 12
      }
      s.trail.geo.attributes.position.needsUpdate = true
      s.trail.geo.attributes.aAlpha.needsUpdate = true
      s.trail.geo.attributes.aScale.needsUpdate = true
    }
    for (const b of this.bursts) {
      if (!b.active) continue
      const life = b.mode === 'slash' ? 260 : 460
      const p = (now - b.start) / life
      if (p >= 1) { b.active = false; b.points.visible = false; continue }
      for (let i = 0; i < 14; i++) {
        b.pos[i * 3] += b.vel[i * 3] * 16
        b.pos[i * 3 + 1] += b.vel[i * 3 + 1] * 16
        b.vel[i * 3] *= 0.9; b.vel[i * 3 + 1] *= 0.9
        b.alpha[i] = (1 - p) ** 1.5
      }
      b.geo.attributes.position.needsUpdate = true
      b.geo.attributes.aAlpha.needsUpdate = true
      b.geo.attributes.aScale.needsUpdate = true
    }
    for (const s of [...this.shatters]) {
      const p = (now - s.start) / DEATH
      if (p >= 1) { this.endShatter(s); continue }
      const n = s.n
      for (let i = 0; i < n; i++) {
        s.vel[i * 3 + 1] -= 0.006 * s.H / 100 // they fall
        s.pos[i * 3] += s.vel[i * 3] * 16
        s.pos[i * 3 + 1] += s.vel[i * 3 + 1] * 16
        s.alpha[i] = 1 - p * p
      }
      s.geo.attributes.position.needsUpdate = true
      s.geo.attributes.aAlpha.needsUpdate = true
    }
  }
}
