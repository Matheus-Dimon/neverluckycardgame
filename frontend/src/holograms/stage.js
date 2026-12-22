import * as THREE from 'three'
import { buildRelief, cardById, heroCard, loadArt, plan, standIn } from './figures.js'
import { danceOf } from './dances.js'
import { SCHOOLS, themeOf } from './themes.js'
import { looksForStage } from './index.js'
import { Losses, Watchdog } from './watchdog.js'
import { quality } from '../utils/quality.js'
import { follow, jointsOf, restPose, running, standing, strideDrop, striking, writePose, BODY_GLSL, BODY_UNIFORMS } from './body.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/*
 * The stage of the holograms: one canvas over the page, one WebGL context, one orthographic camera
 * in the page's own pixels (world x = px, world y = -py), so a figure stands exactly on its card.
 *
 * The figures are the cards' art in relief (figures.js). They move like puppets brought to life:
 * the whole relief bends, twists, squashes and stretches in the vertex shader, following the
 * principles of animation — anticipation before each blow, a short freeze when it lands (hit-stop),
 * follow-through and a sway that lags behind (secondary motion), arcs when they leap. From the hip down
 * the same shader walks the legs, swings the robes and sways the tails (GAIT below); the arms, the knees,
 * the weight on the feet and the head are in body.js.
 * What a look (skin) does is drawn into the figure itself (frost, void, gold, embers, smoke, flames,
 * sun, stars, leaves) and in particles shaped like what they are, never plain dots or rings.
 * See index.js for what it promises about performance; the numbers that keep them are here.
 */

// The art's colours go to the screen as they are, pixel for pixel: no colour management
THREE.ColorManagement.enabled = false

const BASE_Z = 290 // over the cards and the board, under the combat effects (300) and every panel
const SPOT_Z = 950 // a preview (SkinPeek is 900)
const SCAN_MS = 300
const IDLE_FRAME = 1000 / 30
const DISPOSE_AFTER = 30000
const IDLE_FRAME_LIGHT = 1000 / 20
const MEASURE_MS = 100 // how often the cards' places are read
const COVER_MS = 1000 // how often it is asked whether a panel covers a card
const KEEP_RELIEFS = 14 // pictures in relief kept for the next unit of the same card (least recently used go first)
const BIG_PREVIEW = 150 // px of height from which a preview gets the finer relief
const TILT = 0.38 // the board is seen from a little above
// A figure on the field: its size by the card's width, where its feet stand and how far above the
// card it may reach, so that it stays off the lane above (both by the card's height)
const FIGURE = { width: 1.1, max: 165, feet: 0.64, over: 0.27 }
// A hero on their altar (.hero-holo): its size by the altar's width and height, where the base rests
const HERO = { width: 1.5, height: 0.87, max: 300, feet: 0.91 }
// The same hero in a preview: the base (0.82 of their size) stays inside the place given to it
const SPOT_HERO = { width: 1.15, height: 0.84, feet: 0.89 }
/*
 * From the hip down, by gait (gaits.js): how much of the stride the figure takes, how far its cloth or its
 * tail sways, and how far a tail beside the legs wags (in the units of a figure).
 */
const GAIT = {
  legs: { stride: 1, sway: 0, wag: 0 }, tailed: { stride: 0.8, sway: 0, wag: 0.035 }, robe: { stride: 0.35, sway: 0.01, wag: 0 },
  tail: { stride: 0, sway: 0.03, wag: 0 }, float: { stride: 0, sway: 0.045, wag: 0 }, whole: { stride: 0, sway: 0, wag: 0 },
}
const COLUMN = 0.4 // how bright the solar frame's column of light is at its foot
const FADE_IN = 700, DEATH = 900, HIT = 380, HIT_STOP = 70

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))
const out = (t) => 1 - (1 - clamp(t, 0, 1)) ** 3
const lerp = (a, b, t) => a + (b - a) * t
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }
const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

/* ── Shaders ───────────────────────────────────────────────── */
const FIGURE_VERT = `
uniform float uBend;
uniform float uTwist;
uniform float uSway;
uniform float uBreath;
uniform float uExtrude;
uniform float uTop;
uniform float uHip;
uniform float uDrift;
uniform float uLimp;
uniform float uWag;
${BODY_UNIFORMS}
varying vec2 vUv;
varying vec3 vN;
varying vec3 vLocal;
varying float vY;
void main() {
  vec3 p = position;
  vec3 n = normal;
#ifdef DEFORM
  float h = clamp((p.y - uHip) / (uTop - uHip), 0.0, 1.0);
  p.z *= uExtrude;
  // Below the hip: how far down (0 to 1), the leg it belongs to, and the tail beside them
  float low = uHip > 0.0 ? clamp((uHip - p.y) / uHip, 0.0, 1.0) : 0.0;
  float beside = step(0.0001, uWag) * smoothstep(0.19, 0.28, p.x);
${BODY_GLSL}
  p.x += sin(uDrift + low * 3.4) * (uLimp * low * low + uWag * beside * low);
  p.z += cos(uDrift * 0.8 + low * 3.0) * (uLimp * low * low + uWag * beside * low) * 0.8;
  p.y -= uHip;
  p.x *= 1.0 + uBreath * sin(h * 3.1416);
  float a = uBend * h;
  float ca = cos(a), sa = sin(a);
  p = vec3(p.x, p.y * ca - p.z * sa, p.y * sa + p.z * ca);
  n = vec3(n.x, n.y * ca - n.z * sa, n.y * sa + n.z * ca);
  float t = uTwist * h;
  float ct = cos(t), st = sin(t);
  p = vec3(p.x * ct + p.z * st, p.y, -p.x * st + p.z * ct);
  n = vec3(n.x * ct + n.z * st, n.y, -n.x * st + n.z * ct);
  p.x += uSway * h * h;
  p.y += uHip;
#endif
  vUv = uv;
  vLocal = position;
  vN = normalize(normalMatrix * n);
  vec4 wp = modelMatrix * vec4(p, 1.0);
  vY = wp.y;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`
const FIGURE_FRAG = `
uniform sampler2D uMap;
uniform vec3 uColor;
uniform vec3 uTint;
uniform float uAlpha;
uniform float uFlash;
uniform float uCharge;
uniform float uTime;
uniform float uReveal;
uniform float uDissolve;
uniform float uBase;
uniform float uHeight;
uniform float uMode;
uniform float uScan;
uniform float uTop;
varying vec2 vUv;
varying vec3 vN;
varying vec3 vLocal;
varying float vY;
#ifdef DEFORM
varying float vCut;
#endif
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
#ifdef DEFORM
  if (vCut > 0.16) discard;
#endif
#ifdef USE_MAP
  vec4 tex = texture2D(uMap, vUv);
  if (tex.a < 0.5) discard;
  vec3 base = tex.rgb;
#else
  vec3 base = uColor;
#endif
  float h = (vY - uBase) / uHeight;
  float cut = uReveal * 1.3 - 0.15;
  if (h > cut) discard;
  if (uDissolve > 0.0 && hash(floor(gl_FragCoord.xy / 3.0) + floor(uTime * 24.0)) < uDissolve) discard;
  vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
  float light = 0.76 + 0.4 * max(dot(n, normalize(vec3(-0.35, 0.7, 0.6))), 0.0);
  float rim = pow(1.0 - abs(n.z), 2.5);
  float lum = dot(base, vec3(0.3, 0.59, 0.11));
  // The art a little fuller in colour and contrast: a solid figure, not a ghost
  base = clamp((mix(vec3(lum), base, 1.16) - 0.5) * 1.08 + 0.52, 0.0, 1.0);
  vec3 c = base * light;
  vec2 sp = gl_FragCoord.xy;
  vec2 q = vLocal.xy;
  int mode = int(uMode + 0.5);
  if (mode == 1) {
    // Frost: the colours go cold, ice glints come and go
    c = mix(c, c * vec3(0.72, 0.95, 1.3) + 0.07, 0.55);
    c += vec3(0.8, 0.95, 1.0) * step(0.986, hash(floor(sp / 2.0) + floor(uTime * 3.0))) * 0.9;
    c += vec3(0.7, 0.9, 1.0) * rim * 0.5;
  } else if (mode == 2) {
    // Void: the outline is eaten away, violet light in the gaps
    float e = noise(q * 42.0 + vec2(0.0, uTime * 1.6));
    if (rim > 0.3 && e > 0.6) discard;
    c = mix(c, c * vec3(0.75, 0.55, 1.2), 0.45) + vec3(0.7, 0.4, 1.0) * rim * (0.4 + e);
  } else if (mode == 3) {
    // Gold: a metallic shine runs across
    float b = fract((q.x + q.y) * 1.3 - uTime * 0.3);
    c = mix(c, c * vec3(1.25, 1.0, 0.55), 0.4) + vec3(1.0, 0.86, 0.45) * smoothstep(0.07, 0.0, abs(b - 0.5)) * (0.35 + lum) * 0.8;
  } else if (mode == 4) {
    // Embers: glowing cracks in the darker parts, breathing
    float k = noise(q * 52.0);
    float crack = smoothstep(0.05, 0.0, abs(k - 0.5));
    c = c * 0.82 + vec3(1.0, 0.42, 0.08) * crack * (0.6 + 0.4 * sin(uTime * 3.0 + k * 9.0)) * (1.2 - lum) * 1.5;
  } else if (mode == 5) {
    // Smoke: the lower part frays into smoke that rises
    float f = noise(vec2(q.x * 24.0, q.y * 24.0 - uTime * 1.3));
    float low = 1.0 - clamp(q.y / (uTop * 0.3), 0.0, 1.0);
    if (f < low * 0.8) discard;
    c = mix(c, vec3(0.62, 0.55, 0.72), low * 0.6) + vec3(1.0, 0.55, 0.2) * rim * 0.35;
  } else if (mode == 6) {
    // Flames lick up the silhouette
    float f = noise(vec2(q.x * 30.0, q.y * 16.0 - uTime * 3.2));
    c += vec3(1.0, 0.35, 0.08) * rim * (0.6 + f) * 1.3 + vec3(1.0, 0.6, 0.2) * smoothstep(0.62, 1.0, f) * 0.3;
  } else if (mode == 7) {
    // Sun: radiance from the edges, warm bands rising
    float b = fract(q.y * 1.4 - uTime * 0.25);
    c = c * 1.08 + vec3(1.0, 0.85, 0.45) * (rim * 0.95 + smoothstep(0.1, 0.0, abs(b - 0.5)) * 0.28);
  } else if (mode == 8) {
    // Astral: a sky of stars inside the dark parts of the figure
    vec2 cell = floor(sp / 2.0);
    float s = step(0.991, hash(cell)) * (0.5 + 0.5 * sin(uTime * 4.0 + hash(cell + 3.0) * 20.0));
    c = mix(c, c * vec3(0.7, 0.8, 1.35), 0.32) + vec3(0.92, 0.88, 1.0) * s * (1.1 - lum) * 2.2 + vec3(0.5, 0.6, 1.0) * rim * 0.4;
  } else if (mode == 9) {
    // Emerald: a green shimmer, like light through leaves
    float b = sin(q.x * 30.0 + q.y * 24.0 - uTime * 2.0) * 0.5 + 0.5;
    c = mix(c, c * vec3(0.85, 1.22, 0.85), 0.35) + vec3(0.5, 1.0, 0.6) * (b * rim * 0.6 + b * 0.06);
  }
  c += uTint * (smoothstep(0.12, 0.75, rim) * 0.62 + uCharge * 0.55);
  c *= 0.975 + 0.025 * sin(vY * 0.8 * uScan - uTime * 5.0);
  float edge = 1.0 - smoothstep(0.0, 0.05, abs(h - cut));
  c += uTint * edge * step(uReveal, 0.999) * 1.6;
  c = mix(c, vec3(1.0), uFlash);
  gl_FragColor = vec4(c, uAlpha);
}`
const DOT_VERT = `
attribute float aSeed;
attribute float aAlpha;
attribute float aScale;
attribute vec3 aColor;
uniform float uSize;
uniform float uTime;
uniform float uPR;
uniform float uSpin;
varying float vA;
varying float vRot;
varying vec3 vColor;
void main() {
  vA = aAlpha;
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
uniform float uCell;
uniform float uOwnColor;
varying float vA;
varying float vRot;
varying vec3 vColor;
void main() {
  vec2 p = gl_PointCoord - 0.5;
  float c = cos(vRot), s = sin(vRot);
  p = vec2(c * p.x - s * p.y, s * p.x + c * p.y) + 0.5;
  if (p.x < 0.0 || p.y < 0.0 || p.x > 1.0 || p.y > 1.0) discard;
  vec2 uv = (vec2(mod(uCell, 4.0), floor(uCell / 4.0)) + p) / 4.0;
  vec4 t = texture2D(uAtlas, uv);
  if (t.a < 0.04) discard;
  vec3 col = uOwnColor > 0.5 ? vColor : mix(uColor, uCore, t.r);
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
const CELL = { spark: 0, snow: 1, void: 2, coin: 3, ember: 4, smoke: 5, flame: 6, ray: 7, star: 8, leaf: 9, shard: 10, pixel: 11 }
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
// What each look does to the figure itself (FIGURE_FRAG's modes) and the shape of its shots
const MODE = { snow: 1, void: 2, coins: 3, embers: 4, smoke: 5, flames: 6, rays: 7, stars: 8, leaves: 9 }
const SKIN_SPRITE = { snow: 'snow', void: 'void', coins: 'coin', embers: 'ember', smoke: 'smoke', flames: 'flame', rays: 'ray', stars: 'star', leaves: 'leaf' }

/* ── The tile under each figure: a square of the board, with the look's emblem ── */
function drawTile(theme) {
  const S = 128
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = S
  const g = canvas.getContext('2d')
  g.fillStyle = 'rgba(0,0,0,0)'
  g.clearRect(0, 0, S, S)
  const ring = theme.ring, tint = theme.tint
  // The square: a dark floor, a faint fill, a double border in the frame's colour, notches at the corners
  g.fillStyle = 'rgba(4,6,12,0.5)'; g.fillRect(8, 8, S - 16, S - 16)
  g.fillStyle = tint + '2e'; g.fillRect(8, 8, S - 16, S - 16)
  g.strokeStyle = ring; g.lineWidth = 6; g.strokeRect(8, 8, S - 16, S - 16)
  g.globalAlpha = 0.5; g.lineWidth = 2; g.strokeRect(18, 18, S - 36, S - 36); g.globalAlpha = 1
  g.fillStyle = ring
  for (const [x, y] of [[8, 8], [S - 8, 8], [8, S - 8], [S - 8, S - 8]]) { g.beginPath(); g.moveTo(x - 9, y); g.lineTo(x, y - 9); g.lineTo(x + 9, y); g.lineTo(x, y + 9); g.fill() }
  // The emblem of the look, in the middle
  g.save(); g.translate(S / 2, S / 2); g.strokeStyle = tint; g.fillStyle = tint; g.lineWidth = 3; g.lineCap = 'round'
  const kind = theme.particles
  if (kind === 'snow') for (let k = 0; k < 6; k++) { g.save(); g.rotate((k * Math.PI) / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -36); g.moveTo(0, -20); g.lineTo(-10, -30); g.moveTo(0, -20); g.lineTo(10, -30); g.stroke(); g.restore() }
  else if (kind === 'void') { g.beginPath(); for (let a = 0; a < 14; a += 0.1) { const r = a * 2.8; g.lineTo(Math.cos(a) * r, Math.sin(a) * r) } g.stroke() }
  else if (kind === 'coins') for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(-8 + k * 8, 10 - k * 10, 16, 7, 0, 0, Math.PI * 2); g.stroke() }
  else if (kind === 'embers') for (let k = 0; k < 7; k++) { const a = k * 0.9; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 18, Math.sin(a) * 18); g.lineTo(Math.cos(a + 0.4) * 40, Math.sin(a + 0.4) * 40); g.stroke() }
  else if (kind === 'smoke') for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(0, 0, 10 + k * 12, k, k + 4.2); g.stroke() }
  else if (kind === 'flames') { for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(k * 16, 30); g.quadraticCurveTo(k * 16 + 16, 0, k * 16, -30 + Math.abs(k) * 10); g.quadraticCurveTo(k * 16 - 16, 0, k * 16, 30); g.stroke() } }
  else if (kind === 'rays') for (let k = 0; k < 12; k++) { g.save(); g.rotate((k * Math.PI) / 6); g.beginPath(); g.moveTo(0, -12); g.lineTo(4, -40); g.lineTo(-4, -40); g.fill(); g.restore() }
  else if (kind === 'stars') { const pts = [[-30, -18], [-8, -30], [12, -10], [32, -22], [20, 20], [-14, 26]]; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); pts.forEach(([x, y]) => g.fillRect(x - 3, y - 3, 6, 6)) }
  else if (kind === 'leaves') for (let k = 0; k < 4; k++) { g.save(); g.rotate((k * Math.PI) / 2 + 0.4); g.beginPath(); g.moveTo(0, -4); g.quadraticCurveTo(16, -22, 0, -40); g.quadraticCurveTo(-16, -22, 0, -4); g.fill(); g.restore() }
  else { g.globalAlpha = 0.6; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(k * 16, -40); g.lineTo(k * 16, 40); g.moveTo(-40, k * 16); g.lineTo(40, k * 16); g.stroke() } }
  g.restore()
  // The contact shadow, where the feet touch it
  const shadow = g.createRadialGradient(S / 2, S / 2, 6, S / 2, S / 2, 40)
  shadow.addColorStop(0, 'rgba(0,0,0,0.85)')
  shadow.addColorStop(0.55, 'rgba(0,0,0,0.5)')
  shadow.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = shadow
  g.fillRect(0, 0, S, S)
  const texture = new THREE.CanvasTexture(canvas)
  texture.generateMipmaps = false
  texture.minFilter = THREE.LinearFilter
  return texture
}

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
    for (const [x, z, h, turn, lean] of [[-0.4, -0.34, 0.42, 0.4, 0.28], [-0.46, -0.08, 0.22, 1.2, 0.42], [0.41, -0.36, 0.34, 2.2, -0.3], [0.47, -0.12, 0.5, 0.9, -0.2], [0.4, 0.36, 0.17, 1.7, -0.45], [-0.4, 0.38, 0.2, 2.6, 0.4]]) add(octa, [0.11, h, 0.09], [x, h * 0.36, z], turn, lean)
  } else if (kind === 'octa') parts.push(octa.clone())
  else if (kind === 'rivets') for (const [x, z] of [[-0.41, -0.41], [0.41, -0.41], [-0.41, 0.41], [0.41, 0.41]]) add(box, [0.07, 0.05, 0.07], [x, 0.03, z])
  else if (kind === 'sun') for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; add(box, [0.24, 0.01, 0.035], [Math.cos(a) * 0.6, 0.01, Math.sin(a) * 0.6], -a) }
  else if (kind === 'crown') {
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; add(cone, [0.05, 0.11, 0.05], [Math.cos(a) * 0.12, 0.05, Math.sin(a) * 0.12]) }
    add(box, [0.26, 0.04, 0.26], [0, 0, 0])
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
    // 0 full · 1 lighter (coarser relief, half the particles, idle at 20 fps) · 2 still; never hidden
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
    this.reliefs = new Map() // url|step → { relief, texture, refs }
    this.tiles = new Map() // theme key → texture
    this.reduced = reducedMotion()
    const memory = navigator.deviceMemory ?? 8
    const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches
    this.watchdog = new Watchdog(Math.max(start, memory <= 4 || coarse ? 1 : 0))
    this.level = quality.level = this.watchdog.level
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
    for (const { relief, texture } of this.reliefs.values()) { relief.geometry.dispose(); texture.dispose() }
    this.reliefs.clear()
    for (const texture of this.tiles.values()) texture.dispose()
    this.tiles.clear()
    for (const key of ['tileGeo', 'lineGeo', 'ornamentGeo', 'bakedOrnaments', 'arrowGeo']) {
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
   * Everything the GPU held belonged to the lost context: reliefs, tiles, atlas, shots, bursts. It is
   * all let go and the next scan builds it again on a new canvas, the figures already standing.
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
      figures: this.entries.size, reliefs: this.reliefs.size,
      programs: this.renderer?.info.programs?.length ?? null, calls: this.renderer?.info.render.calls ?? null, triangles: this.renderer?.info.render.triangles ?? null,
    }
  }

  /** A new level: resolution, particles, idle and the relief of the figures already standing follow it. */
  applyLevel(level, why) {
    this.level = quality.level = level // the light of the powers follows (utils/quality.js)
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

  /** The relief's grain: the finer one only for a big preview on a device that keeps up. */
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
      let key, cardId, side, skin, frame
      if (hero) {
        cardId = el.dataset.holoArt
        key = `c:hero:${hero}`
        side = hero === 'player1' ? 'mine' : 'theirs'
        skin = looks[side]?.skin || null
        frame = looks[side]?.frame || null
      } else if (spot) {
        if (!this.spotKeys.has(el)) this.spotKeys.set(el, `s:${++this.spotCount}`)
        key = el.dataset.holoName ? `c:hero:${el.dataset.holoName}` : this.spotKeys.get(el)
        cardId = el.dataset.holoCard
        side = el.dataset.holoSide || 'mine'
        skin = el.dataset.holoSkin || null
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
      const themeKey = `${side}|${skin}|${frame}${portrait ? `|${portrait}` : ''}`
      let entry = this.entries.get(key)
      if (entry && (entry.themeKey !== themeKey || entry.state === 'out')) {
        const keepShown = entry.state !== 'out'
        this.dispose(entry)
        entry = null
        if (!this.ensureRenderer()) return
        entry = this.make(key, card, { side, skin, frame, themeKey, spot, instant: keepShown || this.rebuilt })
      }
      if (!entry) {
        if (!this.ensureRenderer()) return
        entry = this.make(key, card, { side, skin, frame, themeKey, spot, instant: this.rebuilt })
      }
      if (entry.el !== el) entry.rect = null
      entry.el = el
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
  make(key, card, { side, skin, frame, themeKey, spot, instant = false }) {
    const theme = themeOf({ side, skin, frame })
    const p = plan(card)
    const tint = new THREE.Color(theme.tint)
    const own = tint.clone() // the body's: a hero who casts takes on the colour of the spell
    const glow = new THREE.Color(theme.glow)
    const ringColor = new THREE.Color(theme.ring)
    const u = {
      uTint: { value: own }, uAlpha: { value: 1 }, uFlash: { value: 0 }, uCharge: { value: 0 }, uTime: this.time,
      uScan: { value: theme.ornament === 'scan' ? 2.6 : 1 }, uReveal: { value: instant ? 1 : 0 }, uDissolve: { value: 0 },
      uBase: { value: 0 }, uHeight: { value: 100 }, uMode: { value: MODE[theme.particles] || 0 },
      uBend: { value: 0 }, uTwist: { value: 0 }, uSway: { value: 0 }, uBreath: { value: 0 }, uExtrude: { value: instant ? 1 : 0 }, uTop: { value: 0.8 },
      uHip: { value: 0 }, uDrift: { value: 0 }, uLimp: { value: 0 }, uWag: { value: 0 },
      uArm: { value: new THREE.Vector4(1, 2, 1, 0.5) }, uWrist: { value: 0.3 }, uArmL: { value: new THREE.Vector3() }, uArmR: { value: new THREE.Vector3() },
      uLegs: { value: new THREE.Vector2() }, uWalk: { value: new THREE.Vector2() }, uPose: { value: new THREE.Vector4() },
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
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
      basics.push({ mat, base: opacity })
      return mat
    }

    // The tile it stands on, and the projector's four lines rising from its corners
    this.tileGeo ||= new THREE.PlaneGeometry(1, 1)
    let tileTex = this.tiles.get(`${theme.ring}|${theme.tint}|${theme.particles}`)
    if (!tileTex) { tileTex = drawTile(theme); this.tiles.set(`${theme.ring}|${theme.tint}|${theme.particles}`, tileTex) }
    const tileMat = new THREE.MeshBasicMaterial({ map: tileTex, transparent: true, opacity: 1, depthWrite: false, side: THREE.DoubleSide })
    basics.push({ mat: tileMat, base: 1 })
    const tile = new THREE.Mesh(this.tileGeo, tileMat)
    tile.rotation.x = -Math.PI / 2
    tile.scale.setScalar(0.82)
    tilt.add(tile)
    if (!this.lineGeo) {
      const pts = []
      for (const [x, z] of [[-0.41, -0.41], [0.41, -0.41], [-0.41, 0.41], [0.41, 0.41]]) pts.push(x, 0, z, x * 0.7, 1, z * 0.7)
      this.lineGeo = new THREE.BufferGeometry()
      this.lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
    }
    const lineMat = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: ringColor }, uAlpha: { value: 0.55 }, uTime: this.time },
      vertexShader: LINE_VERT, fragmentShader: LINE_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    })
    const lines = new THREE.LineSegments(this.lineGeo, lineMat)
    tilt.add(lines)

    const entry = {
      key, card, plan: p, theme, themeKey, spot, side, group, tilt, yaw, root, u, mats: [], basics, tile, tileMat, lineMat,
      state: instant ? 'live' : 'in', fadeAt: performance.now(), action: null, hit: null, visible: false, covered: false,
      x: null, y: null, H: 80, phase: hash(key.length * 7 + key.charCodeAt(key.length - 1)) * 10, el: null,
      ready: false, rig: null, sway: 0, swayV: 0, lastX: null, theme0: theme, tint, glow, ringColor, instant,
    }
    entry.ornament = this.ornament(entry, theme.ornament, ringColor, glow, basic)
    if (theme.particles && this.level < 2) entry.particles = this.particles(entry, theme.particles, tint, glow)
    group.visible = false
    this.scene.add(group)
    this.entries.set(key, entry)
    this.dress(entry)
    return entry
  }

  /** Puts the card's art in relief on the figure, once its picture has come. */
  dress(entry) {
    const p = entry.plan
    const step = this.stepFor(entry)
    const id = `${p.art}|${step}`
    entry.step = step
    const done = (shared) => {
      if (!shared || !entry.group || !this.entries.has(entry.key) || this.entries.get(entry.key) !== entry || entry.step !== step) return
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
      const { relief, texture } = shared
      const u = entry.u
      u.uTop.value = relief.height
      const gait = GAIT[p.gait] || GAIT.legs
      u.uHip.value = relief.hip
      u.uLimp.value = gait.sway
      u.uWag.value = gait.wag
      const { joints } = shared
      u.uArm.value.set(...joints.arm)
      u.uWrist.value = joints.wrist
      const reliefMat = new THREE.ShaderMaterial({
        uniforms: { ...u, uMap: { value: texture }, uColor: { value: new THREE.Color('#888888') } },
        defines: { USE_MAP: '', DEFORM: '' }, vertexShader: FIGURE_VERT, fragmentShader: FIGURE_FRAG, transparent: true, depthWrite: true, side: THREE.DoubleSide,
      })
      entry.mats.push(reliefMat)
      const body = new THREE.Group()
      entry.root.add(body)
      const bust = new THREE.Mesh(relief.geometry, reliefMat)
      bust.frustumCulled = false
      body.add(bust)
      const floats = p.gait === 'float' || p.gait === 'whole'
      const scale = p.size * (p.gait === 'whole' ? 1.15 : 1)
      body.scale.setScalar(scale)
      const top = relief.height * scale
      entry.rig = { body, bust, gait, top, joints, hip: relief.hip * scale, pose: entry.rig?.pose || restPose(), floats: floats && !p.hero }
      if (entry.ornamentHolder) entry.ornamentHolder.position.y = top + 0.06
      const show = () => {
        if (this.entries.get(entry.key) !== entry || !entry.group) return
        entry.ready = true
        this.dirty = true
        this.kick()
        this.warmEffects()
      }
      const { ready } = entry
      if (entry.state === 'live') entry.solidify = true // opaque from its next pose (see update)
      if (ready || !this.renderer?.compileAsync) { show(); return }
      // Its shaders are compiled before it is shown, off the main thread where the browser can
      // (KHR_parallel_shader_compile): compiled on the first draw, they froze the page for seconds on
      // Windows (6.5 s of 8 in the measurement of docs/perf-animacoes.md). Shared by every figure.
      const shown = entry.group.visible
      entry.group.visible = true
      let job = null
      try { job = this.renderer.compileAsync(entry.group, this.camera, this.scene) } catch { job = null }
      entry.group.visible = shown
      ;(job || Promise.resolve()).then(show, show)
    }
    const cached = this.reliefs.get(id)
    if (cached) { done(cached); return }
    loadArt(p.art, p.fallbackArt).then(art => {
      if (!art || !this.renderer) { if (!art) this.note(`no picture for ${entry.card.id}`); return }
      done(this.relief(id, art, step, p))
    })
  }

  /** The picture `art` in relief at `step`, made once and shared by every unit of that card. */
  relief(id, art, step, plan) {
    let shared = this.reliefs.get(id)
    if (shared) return shared
    const relief = buildRelief(art, step * (plan.grain || 1), plan.hero)
    const canvas = document.createElement('canvas')
    canvas.width = art.w; canvas.height = art.h
    canvas.getContext('2d').putImageData(art.color, 0, 0)
    const texture = new THREE.CanvasTexture(canvas)
    texture.magFilter = THREE.NearestFilter
    texture.minFilter = THREE.NearestFilter
    texture.generateMipmaps = false
    const joints = jointsOf({ w: art.w, h: art.h, hero: plan.hero, gait: plan.gait, solid: (x, y) => art.color.data[(y * art.w + x) * 4 + 3] >= 128 })
    shared = { relief, texture, joints, refs: 0, used: performance.now() }
    this.reliefs.set(id, shared)
    return shared
  }

  /**
   * The cards that may come to the field soon (the hand): their pictures are fetched and their
   * reliefs built while the browser has nothing else to do, one at a time, so that a unit played
   * does not wait for it in the middle of its entrance. Only as many as the cache keeps.
   */
  prefetch(cardIds) {
    const idle = (fn) => (window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout: 2000 }) : setTimeout(fn, 60))
    const plans = [...new Set(cardIds)].map(cardById).filter(c => c && c.kind !== 'spell').map(plan)
    const next = () => {
      const p = plans.shift()
      if (!p || !this.awake || this.off) return
      loadArt(p.art, p.fallbackArt).then(art => {
        const id = `${p.art}|2`
        if (art && this.awake && !this.reliefs.has(id) && this.reliefs.size < KEEP_RELIEFS) idle(() => { if (this.awake) this.relief(id, art, 2, p); next() })
        else idle(next)
      })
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
      holder.add(new THREE.Mesh(baked(kind), basic(kind === 'crown' ? ring : glow, 0.9)))
      items.push(holder)
      entry.ornamentHolder = holder
    }
    // 'ember': the tile's edge flickers like coals (see decorate)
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

  particles(entry, kind, tint, glow) {
    const spec = PARTICLES[kind]
    if (!spec) return null
    const colour = kind === 'coins' ? new THREE.Color('#ffd25a') : kind === 'leaves' ? new THREE.Color('#6ade86') : tint
    const pts = this.pointsOf(spec.n, spec.sprite, colour, glow, spec.size, spec.spin)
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
    entry.lineMat.dispose()
    entry.ornament?.column?.dispose()
    entry.sigil?.material.dispose()
    if (entry.particles) { entry.particles.geo.dispose(); entry.particles.mat.dispose() }
    this.release(entry.shared)
    entry.shared = null
    entry.group = null
  }

  /** One figure less on a relief. Unused ones are kept for the next unit, up to KEEP_RELIEFS. */
  release(shared) {
    if (!shared) return
    shared.refs--
    if (this.reliefs.size <= KEEP_RELIEFS) return
    const unused = [...this.reliefs].filter(([, r]) => r.refs <= 0).sort((a, b) => (a[1].used || 0) - (b[1].used || 0))
    for (const [id, r] of unused.slice(0, this.reliefs.size - KEEP_RELIEFS)) {
      r.relief.geometry.dispose()
      r.texture.dispose()
      this.reliefs.delete(id)
    }
  }

  /** A unit is gone: its hologram breaks into the card's own pixels. */
  die(entry, now) {
    entry.state = 'out'
    entry.fadeAt = now
    entry.action = null
    if (!entry.ready || !entry.visible || !entry.group || this.level >= 2 || this.reduced) return
    const relief = entry.shared.relief
    const n = Math.min(relief.shatter.length, this.level >= 1 ? 220 : 520)
    if (!n) return
    const pts = this.pointsOf(n, 'pixel', entry.tint, entry.tint, Math.max(2, entry.H / 34), 4, true)
    entry.group.updateMatrixWorld(true)
    const m = entry.rig.bust.matrixWorld
    const v = new THREE.Vector3()
    const vel = new Float32Array(n * 3)
    const every = relief.shatter.length / n
    for (let i = 0; i < n; i++) {
      const [x, y, z, r, g, b] = relief.shatter[Math.floor(i * every)]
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
  act(move) {
    if (!this.awake || this.off || this.down) return false
    const entry = this.entries.get(`c:${move.attackerId}`)
    if (!entry || !entry.ready || entry.state === 'out' || !entry.visible || entry.covered) return false
    const now = performance.now()
    const target = move.targetId != null ? this.entries.get(`c:${move.targetId}`) : null
    const D = Math.max(300, move.duration || 600)
    const to = { x: move.to?.x ?? entry.x, y: -(move.to?.y ?? -entry.y) }
    let style = entry.plan.style
    if (move.kind === 'heal') style = 'cast'
    else if (move.kind === 'melee' && style !== 'melee') style = entry.plan.style
    else if (move.kind !== 'melee' && style === 'melee') style = 'cast'
    const dist = Math.hypot(to.x - entry.x, to.y - entry.y)
    const flight = clamp(dist * 0.85, 200, Math.min(420, D - 160))
    const dx = entry.x - to.x, dy = entry.y - to.y
    const len = Math.hypot(dx, dy) || 1
    const back = target ? target.H * 0.55 : 40
    entry.action = {
      style, start: now, D, to, flight, fired: false, heal: move.kind === 'heal',
      stop: { x: to.x + (dx / len) * back, y: to.y + (dy / len) * back },
    }
    if (target && target !== entry) target.hit = { at: now + D, heal: move.kind === 'heal' }
    this.kick()
    return true
  }

  /**
   * A hero casts. key: 'player1' | 'player2'; school: see SCHOOLS; to: [{ x, y }] on screen, or none
   * for a spell of their own side; duration: when it lands (ms); flies: whether the stage draws what
   * flies (false: the board's films do, from `release` on); strike: they go in person.
   * Returns when it leaves the hand, in ms, or null if there is no hologram to show it.
   */
  cast({ key, school = 'arcane', to = [], duration = 500, flies = false, heal = false, strike = false }) {
    if (!this.awake || this.off || this.down || this.reduced) return null
    const entry = this.entries.get(`c:hero:${key}`)
    if (!entry || !entry.ready || entry.state === 'out' || !entry.visible || entry.covered || entry.action) return null
    this.endDance(entry) // the match comes first
    const look = SCHOOLS[school] || SCHOOLS.arcane
    const now = performance.now(), D = Math.max(150, duration)
    const targets = to.slice(0, 3).map(p => ({ x: p.x, y: -p.y }))
    // With nobody to aim at, towards the other side
    const aim = targets[0] || { x: entry.x, y: entry.y + (key === 'player1' ? 200 : -200) }
    const flight = strike ? 0 : clamp(D * 0.55, 80, 460)
    const dx = entry.x - aim.x, dy = entry.y - aim.y, len = Math.hypot(dx, dy) || 1
    entry.action = {
      style: strike ? 'melee' : entry.plan.style, hero: true, start: now, D, to: aim, targets, flight, fired: false, heal, school, look, flies, tail: 650,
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
    const id = `sigil|${school}`
    if (!this.tiles.has(id)) this.tiles.set(id, drawSigil(school))
    if (!entry.sigil) {
      // Same kind of material as the tile's: no other shader to compile
      const mat = new THREE.MeshBasicMaterial({ map: this.tiles.get(id), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
      entry.sigil = new THREE.Mesh(this.tileGeo, mat)
      entry.sigil.position.set(0, 0.62, -0.34)
      entry.tilt.add(entry.sigil)
    }
    entry.sigil.material.map = this.tiles.get(id)
    entry.sigil.visible = true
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
      if (entry.action || entry.dance || entry.state !== 'live' || (entry.hit && now < entry.hit.at + HIT)) return true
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
      if (shown && (measure || !entry.rect)) entry.rect = el.getBoundingClientRect()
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
          // A preview grown big enough deserves the finer relief (and back again)
          if (entry.ready && entry.state !== 'out' && entry.step !== this.stepFor(entry)) this.dress(entry)
        } else if (entry.card.hero) {
          entry.homeX = r.left + r.width / 2
          entry.homeY = -(r.top + r.height * HERO.feet)
          entry.H = clamp(Math.min(r.width * HERO.width, (r.height * HERO.height) / (Math.cos(TILT) * (entry.rig?.top || 1))), 40, HERO.max)
          entry.cardTop = -(r.top + r.height * 0.7)
        } else {
          entry.homeX = r.left + r.width / 2
          entry.homeY = -(r.top + r.height * FIGURE.feet)
          // A tall creature is held back so that its head does not reach the lane above
          const reach = (r.height * (FIGURE.feet + FIGURE.over)) / (Math.cos(TILT) * (entry.rig?.top || 1))
          entry.H = clamp(Math.min(r.width * FIGURE.width, reach), 34, FIGURE.max)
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
      entry.visible = shown && entry.ready
      entry.group.visible = entry.visible
      if (!entry.visible) continue
      if (entry.x === null) { entry.x = entry.homeX; entry.y = entry.homeY }
      entry.tilt.scale.setScalar(entry.H)
      entry.u.uHeight.value = entry.H * (entry.rig.top + 0.1)
      this.pose(entry, now, t, idle)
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
    // Standing, the body is opaque; it only blends while it comes or goes. The flag alone (without
    // needsUpdate) changes the blending and compiles no other program
    for (const m of entry.mats) m.transparent = k < 1
    for (const b of entry.basics) b.mat.opacity = b.base * k
    entry.lineMat.uniforms.uAlpha.value = 0.55 * k
    if (entry.particles) entry.particles.mat.uniforms.uAlpha.value = k
  }

  /**
   * The body. Every action is a few poses eased into each other: where it stands (x, y and a hop),
   * where it faces, how its relief bends and twists, how it squashes, how far it stands out.
   */
  pose(entry, now, t, idle) {
    const rig = entry.rig
    const ph = entry.phase
    let x = entry.homeX, y = entry.homeY, hop = 0
    // A hero watches the field more than they turn
    let yaw = idle ? Math.sin(t * 0.45 + ph) * (entry.card.hero ? 0.26 : 0.42) : entry.card.hero ? 0.15 : 0.35
    let bend = idle ? Math.sin(t * 1.3 + ph) * 0.04 : 0
    let twist = idle ? Math.sin(t * 0.8 + ph * 2) * 0.08 : 0
    let sx = 1, sy = 1, step = 0, charge = 0
    const breath = idle ? 0.018 * Math.sin(t * 2.1 + ph) : 0
    const stride = now / 62 // the phase of the steps
    const joints = (this.asked ||= restPose())
    standing(idle ? t : 0, ph, joints)
    if (rig.floats) hop += (idle ? Math.sin(t * 1.8 + ph) * 0.04 : 0.02) + 0.06

    // Coming out of the card: it rises from the middle of the art, flat, and takes its depth
    if (entry.state === 'in') {
      const p = clamp((now - entry.fadeAt) / FADE_IN, 0, 1)
      const k = out(p)
      entry.u.uReveal.value = Math.min(1, p * 1.4)
      entry.u.uExtrude.value = k
      y = lerp(entry.cardTop ?? entry.homeY, entry.homeY, k)
      sy *= lerp(0.2, 1, k)
      sx *= lerp(1.3, 1, k)
      yaw = lerp(0, yaw, k)
      this.fade(entry, Math.min(1, p * 2.5))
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
      if (e > D && e < D + HIT_STOP) e = D
      else if (e >= D + HIT_STOP) e -= HIT_STOP
      const face = (tx, ty) => Math.atan2(tx - entry.x, -(ty - entry.y))
      if (a.style === 'melee') {
        const crouch = Math.min(170, D * 0.24) // anticipation
        const land = D - 150 // the leap ends; the blow follows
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
          if (!a.fired) { a.fired = true; this.slash(entry, a.to); this.burst(a.to.x, a.to.y, entry, 'impact') }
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
        } else if (e < D + 200 + back + 180) {
          yaw = 0
        } else entry.action = null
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

    let shake = 0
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

    // Hit: a flash, a jolt backwards, a squash, a shake
    if (entry.hit) {
      const p = (now - entry.hit.at) / HIT
      if (p >= 0 && p < 1) {
        const k = 1 - p
        if (entry.hit.heal) { entry.u.uFlash.value = 0; charge = Math.max(charge, k); sy *= 1 + 0.05 * k }
        else {
          entry.u.uFlash.value = p < 0.18 ? 0.85 : k * 0.4
          shake += Math.sin(p * 46) * k * entry.H * 0.045
          bend += -0.45 * Math.sin(Math.min(1, p * 2.2) * Math.PI) * k
          sy *= 1 - 0.12 * k; sx *= 1 + 0.08 * k
          joints.left[0] -= 0.7 * k; joints.right[0] -= 0.7 * k; joints.left[1] += 0.35 * k; joints.right[1] += 0.35 * k
          joints.dip += 0.05 * k; joints.nod -= 0.25 * k
        }
      } else if (p >= 1) { entry.hit = null; entry.u.uFlash.value = 0 }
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
      else if (k === 'ember') entry.tileMat.opacity = entry.u.uAlpha.value * (0.7 + 0.3 * Math.sin(tt * 9) * Math.sin(tt * 5.3))
      else if (k === 'sun') o.column.uniforms.uAlpha.value = COLUMN * entry.u.uAlpha.value * (0.8 + 0.2 * Math.sin(tt * 1.2))
      else if (k === 'crown' && entry.ornamentHolder) entry.ornamentHolder.rotation.y = Math.sin(tt * 0.5) * 0.35
    }
    const pt = entry.particles
    if (pt && pt.points.visible) {
      const { spec, pos, alpha, seed, n, tmp } = pt
      // Only those drawn (the lighter levels draw half): the rest are neither moved nor sent
      const drawn = Math.min(n, pt.geo.drawRange.count)
      for (let i = 0; i < drawn; i++) {
        const al = spec.at(i, seed[i], idle ? t : seed[i] * 4, tmp, n)
        pos[i * 3] = tmp.x; pos[i * 3 + 1] = tmp.y * Math.max(0.6, entry.rig.top); pos[i * 3 + 2] = tmp.z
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
      const was = parts.map(o => o.visible)
      parts.forEach(o => { o.visible = true })
      try { this.renderer.compileAsync(this.scene, this.camera).catch(() => {}) } catch {}
      parts.forEach((o, i) => { o.visible = was[i] })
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
    if (a.flies) for (const to of a.targets) this.fire(entry, from, { ...a, to })
  }

  fire(entry, from, a) {
    const theme = entry.theme
    const isArrow = a.style === 'bow'
    // The look's own shape, when there is a look; else what the unit throws
    const sprite = a.look ? a.look.sprite : a.heal ? 'leaf' : SKIN_SPRITE[theme.particles] || entry.plan.shotSprite
    const color = new THREE.Color(a.look ? a.look.color : a.heal ? '#7affa0' : theme.particles ? theme.tint : entry.plan.shotColor)
    const core = new THREE.Color(a.look ? a.look.core : theme.glow)
    const s = this.shot(isArrow ? 'arrow' : 'bolt', sprite, color, core)
    if (!s) return
    const now = performance.now()
    Object.assign(s, {
      active: true, start: now, end: now + a.flight, from: { x: from.x, y: from.y }, to: { ...a.to },
      arc: Math.min(120, Math.hypot(a.to.x - from.x, a.to.y - from.y) * (isArrow ? 0.2 : 0.12)),
      entry, sprite, heal: a.heal, look: a.look || null, H: entry.H, history: [],
    })
    s.group.scale.setScalar(entry.H * 0.42)
    s.trail.mat.uniforms.uSize.value = entry.H * (isArrow ? 0.12 : 0.24)
    s.group.position.set(from.x, from.y, 120)
    s.group.visible = isArrow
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
