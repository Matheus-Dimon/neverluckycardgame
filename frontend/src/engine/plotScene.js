/*
 * Draws the ground of the heroes (plots.js): the earth, laid flat over the floor and worn away at its
 * edge; what stands in it, solid and lit as the rest of the hall; and what is in its air, which is mist,
 * sparks, the magic of whoever practises it (the orb over a hand, the small bolts of a staff) and the breath
 * of who stands there. Three draws for both heroes. The graphics card moves all of it from the hour: at rest
 * it costs no work of its own, and with nothing moving (reduced motion, the lightest level) it is a still picture.
 */
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { lightOf, shieldOf } from '../holograms/weapons.js'
import { LIGHT } from './light.js'
import { REACH, plotOf } from './plots.js'
import { SOLID } from './props.js'
import { WIND } from './wind.js'

const SIDES = ['mine', 'theirs']
const PUFFS = 12, SPARKS = 16, BOLTS = 5, MOONS = 3 // of each hero; how many of the first two are drawn follows the level
const SIGHS = 2, WISPS = 3 // a hero's last breaths that can still be seen, and what each one is made of
const VAPOUR = '#cfc8ba' // of no school and of no side: it is nothing that anybody does
const STILL = 2.4 // the moment shown when nothing moves

/* ── The earth ── */

const EARTH_VERT = `
attribute vec4 iPlace; // x, z, how far it reaches across and along
attribute vec3 iDark, iMid, iLight, iGlow;
attribute vec4 iCover; // what lies over it, and how much of it that takes
attribute vec4 iMore; // cracks, specks, rays, runes
attribute float iGrass;
varying vec2 vAt;
varying vec3 vWorld, vDark, vMid, vLight, vGlow;
varying vec4 vCover, vMore;
varying float vGrass;
void main() {
  vAt = position.xz * 1.3;
  vDark = iDark; vMid = iMid; vLight = iLight; vGlow = iGlow; vCover = iCover; vMore = iMore; vGrass = iGrass;
  vWorld = vec3(iPlace.x + vAt.x * iPlace.z, 0.003, iPlace.y + vAt.y * iPlace.w);
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
}`
const EARTH_FRAG = `${LIGHT}
uniform float uTime;
uniform vec2 uFeet[2]; // where each hero is now: the dark goes with them
varying vec2 vAt;
varying vec3 vWorld, vDark, vMid, vLight, vGlow;
varying vec4 vCover, vMore;
varying float vGrass;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float clouds(vec2 p) { return noise(p) * 0.6 + noise(p * 2.3 + 7.0) * 0.4; }
void main() {
  // In texels of the size of the floor's, so that it is of the same drawing
  vec2 cell = floor(vWorld.xz * 48.0), p = (cell + 0.5) / 48.0;
  vec2 at = vAt + (p - vWorld.xz) * 0.8;
  float r = length(at), grain = hash(cell), checker = mod(cell.x + cell.y, 2.0) < 0.5 ? 0.35 : 0.65;
  // The edge is worn away, in patches
  float edge = 1.0 + (clouds(p * 4.2) - 0.5) * 0.62 - r, solid = smoothstep(-0.02, 0.22, edge);
  float runes = 0.0;
  if (vMore.w > 0.0) {
    // A circle cut in the stone: two rings, the signs between them and a star of three
    float turn = atan(at.y, at.x) / 6.28318 + 0.5, sign_ = hash(vec2(floor(turn * 20.0), 5.0)), across = fract(turn * 20.0);
    float lines = max(step(abs(r - 0.86), 0.022), step(abs(r - 0.62), 0.016));
    float mark = step(abs(r - 0.74), 0.06) * step(0.28, across) * step(across, 0.72) * step(0.4, hash(vec2(floor(turn * 20.0) + floor(across * 5.0) * 31.0, floor(r * 26.0) + sign_ * 9.0)));
    vec2 q = vec2(abs(at.x), at.y);
    float star = step(abs(max(q.x * 0.866 + q.y * 0.5, -q.y) - 0.3), 0.014) * step(r, 0.62);
    runes = max(max(lines, mark), star) * vMore.w;
  }
  if (solid < checker && runes < 0.5) discard;
  float t = clouds(p * 3.4) * 3.0 + (grain > 0.93 ? 0.8 : grain < 0.08 ? -0.8 : 0.0) + vGrass * step(0.62, noise(p * vec2(26.0, 9.0))) * 1.1;
  float band = floor(t) + step(checker, fract(t));
  vec3 c = band < 1.0 ? vDark : band < 2.0 ? vMid : vLight;
  if (vGrass > 0.5 && noise(p * vec2(30.0, 8.0) + 4.0) > 0.7) c = mix(c, vGlow * 0.55, 0.4);
  // What lies over it, thicker at the edge than where they tread
  float lies = clouds(p * 2.6 + 9.0) + 0.16 * smoothstep(0.3, 0.9, r);
  if (vCover.a > 0.0 && lies > 1.0 - vCover.a * 0.92 + (checker - 0.5) * 0.09) c = vCover.rgb * (0.82 + 0.24 * floor(noise(p * 9.0) * 3.0) / 2.0);
  c *= mix(0.5, 1.0, smoothstep(0.05, 0.42, min(distance(p, uFeet[0]), distance(p, uFeet[1])))); // the dark under the feet
  vec3 lit = c * mix(NL_COLD, NL_WARM, 0.75) * 0.92 + c * nlSteps(nlTorches(vWorld, vec3(0.0, 1.0, 0.0)), 9.0) * 1.7;
  // What gives light of its own: never more than a fire
  float breath = 0.72 + 0.28 * sin(uTime * 1.6 + r * 5.0), shine = 0.0;
  float vein = abs(clouds(p * 3.1 + 21.0) - 0.5);
  shine = max(shine, vMore.x * step(vein, 0.018 + 0.02 * vMore.x) * smoothstep(1.05, 0.5, r));
  if (hash(cell + 17.0) > 1.0 - 0.035 * vMore.y) shine = max(shine, 0.55 + 0.45 * sin(uTime * 2.2 + hash(cell) * 30.0));
  if (vMore.z > 0.0) {
    float turn = atan(at.y, at.x) / 6.28318 + 0.5, ray = abs(fract(turn * 12.0) - 0.5);
    shine = max(shine, vMore.z * 0.6 * step(ray, 0.13 * (1.0 - r * 0.7)) * step(0.4, r) * step(r, 0.96));
    shine = max(shine, vMore.z * 0.7 * step(abs(r - 0.38), 0.02));
  }
  shine = max(shine, runes * 0.85);
  c = mix(lit, vGlow * (0.55 + 0.3 * breath), clamp(shine, 0.0, 1.0) * 0.78);
  gl_FragColor = vec4(nlAir(c, vWorld, 0.4), 1.0);
}`

/* ── What stands in it ── */

const SOLID_VERT = `
attribute vec4 aStuff; // its colour, and how much it shines; over 1: how much light it gives of its own
varying vec4 vStuff;
varying vec3 vWorld;
varying vec3 vNormalW;
void main() {
  vStuff = aStuff;
  vWorld = position;
  vNormalW = normal;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}`
const SOLID_FRAG = `${LIGHT}${SOLID}
uniform float uTime;
varying vec4 vStuff;
varying vec3 vWorld;
varying vec3 vNormalW;
void main() {
  vec3 n = normalize(vNormalW);
  if (!gl_FrontFacing) n = -n;
  float own = max(vStuff.a - 1.0, 0.0);
  vec3 c = solid(vStuff.rgb, own > 0.0 ? 0.4 : vStuff.a, n, vWorld);
  c *= mix(NL_COLD, NL_WARM, smoothstep(0.35, 0.7, dot(n, nlKeyDir()) * 0.5 + 0.5));
  c *= mix(0.42, 1.0, smoothstep(0.0, 0.34, vWorld.y)); // darker where it goes into the earth
  c += vStuff.rgb * nlUpTo(nlTorches(vWorld, n), 1.4) * 0.9;
  if (own > 0.0) c = mix(c, vStuff.rgb * (0.75 + 0.35 * sin(uTime * 1.9 + vWorld.x * 3.0 + vWorld.z * 5.0)), own * 0.62);
  gl_FragColor = vec4(nlAir(c, vWorld, 0.35), 1.0);
}`

const METAL = [0.5, 0.52, 0.56, 0.7], GOLD = [0.66, 0.48, 0.2, 0.8], LEATHER = [0.24, 0.15, 0.1, 0], WOOD = [0.34, 0.23, 0.14, 0], BONE = [0.62, 0.56, 0.45, 0], STONE = [0.33, 0.3, 0.27, 0], DARK = [0.05, 0.045, 0.05, 0]
const tone = (hex, much = 1, alpha = 0) => { const c = new THREE.Color(hex); return [c.r * much, c.g * much, c.b * much, alpha] }

const painted = (g, stuff) => {
  const geometry = g.index ? g.toNonIndexed() : g
  if (geometry !== g) g.dispose()
  geometry.deleteAttribute('uv')
  geometry.computeVertexNormals()
  const n = geometry.getAttribute('position').count, colors = new Float32Array(n * 4)
  for (let i = 0; i < n; i++) colors.set(stuff, i * 4)
  geometry.setAttribute('aStuff', new THREE.BufferAttribute(colors, 4))
  return geometry
}
const box = (w, h, d, y, stuff) => painted(new THREE.BoxGeometry(w, h, d).translate(0, y, 0), stuff)
const rod = (r, h, y, stuff, sides = 6, top = r) => painted(new THREE.CylinderGeometry(top, r, h, sides).translate(0, y, 0), stuff)
/* A flat shape, [x, y] round its edge, as thick as `deep` */
const cut = (points, deep, stuff) => painted(new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), { depth: deep, bevelEnabled: false }).translate(0, 0, -deep / 2), stuff)

/* Each thing upright, its foot in the earth at (0, 0), in the hero's own units. look: the plot (plots.js) */
const THINGS = {
  sword: () => [
    cut([[-0.03, -0.05], [0.03, -0.05], [0.033, 0.4], [-0.033, 0.4]], 0.014, METAL), box(0.01, 0.38, 0.02, 0.19, [0.3, 0.31, 0.35, 0.5]),
    box(0.17, 0.028, 0.04, 0.412, GOLD), rod(0.016, 0.11, 0.48, LEATHER), painted(new THREE.IcosahedronGeometry(0.028, 0).translate(0, 0.55, 0), GOLD),
  ],
  /* A blade broken off */
  shard: () => [cut([[-0.032, -0.04], [0.032, -0.04], [0.034, 0.2], [0.012, 0.17], [-0.004, 0.24], [-0.034, 0.18]], 0.014, METAL)],
  kite: (look) => {
    const shape = [[0, -0.12], [0.1, 0.08], [0.14, 0.26], [0.12, 0.36], [0, 0.4], [-0.12, 0.36], [-0.14, 0.26], [-0.1, 0.08]]
    return [
      cut(shape.map(([x, y]) => [x * 1.1, 0.14 + (y - 0.14) * 1.1]), 0.022, METAL), cut(shape.map(([x, y]) => [x * 0.94, 0.14 + (y - 0.14) * 0.94]), 0.04, tone(look.magic, 0.5)),
      box(0.034, 0.3, 0.056, 0.2, GOLD), box(0.16, 0.034, 0.056, 0.25, GOLD),
    ]
  },
  round: (look) => {
    const disc = (r, deep, stuff, sides = 14) => painted(new THREE.CylinderGeometry(r, r, deep, sides).rotateX(Math.PI / 2).translate(0, 0.13, 0), stuff)
    return [disc(0.17, 0.024, METAL), disc(0.146, 0.04, WOOD), disc(0.08, 0.05, tone(look.magic, 0.5)), disc(0.04, 0.085, GOLD, 8)]
  },
  /* The magic is in the feathers, in the nock and in the rings of the shaft */
  arrow: (look) => {
    const feather = (turn) => painted(new THREE.PlaneGeometry(0.075, 0.13).translate(0, 0.375, 0).rotateY(turn), tone(look.magic, 0.9, 1.75))
    const ring = (y) => rod(0.0155, 0.022, y, tone(look.glow, 0.95, 1.9), 6)
    return [rod(0.0095, 0.46, 0.2, WOOD, 5), feather(0.4), feather(0.4 + Math.PI / 2), ring(0.14), ring(0.27), painted(new THREE.IcosahedronGeometry(0.02, 0).translate(0, 0.445, 0), tone(look.glow, 1, 2))]
  },
  tuft: (look) => [-0.5, -0.15, 0.2, 0.55].map((lean, i) => painted(new THREE.ConeGeometry(0.016, 0.13 + (i % 2) * 0.05, 3).translate(0, 0.06, 0).rotateZ(lean * 0.9).rotateY(i * 1.3).translate((i - 1.5) * 0.022, 0, 0), i % 2 ? tone(look.magic, 0.42) : [0.2, 0.27, 0.13, 0])),
  crystal: (look) => [
    painted(new THREE.OctahedronGeometry(0.06, 0).scale(1, 3.2, 1).translate(0, 0.13, 0), tone(look.magic, 0.85, 1.6)),
    painted(new THREE.OctahedronGeometry(0.036, 0).scale(1, 2.8, 1).rotateZ(-0.5).translate(0.065, 0.06, 0.02), tone(look.magic, 0.7, 1.45)),
    painted(new THREE.OctahedronGeometry(0.03, 0).scale(1, 2.6, 1).rotateZ(0.6).translate(-0.06, 0.045, 0.03), tone(look.glow, 0.7, 1.45)),
    painted(new THREE.IcosahedronGeometry(0.075, 0).scale(1.2, 0.5, 1).translate(0, 0.01, 0), STONE),
  ],
  skull: (look) => [
    painted(new THREE.IcosahedronGeometry(0.078, 1).scale(1, 0.95, 1.1).translate(0, 0.08, 0), BONE), box(0.075, 0.05, 0.07, 0.025, BONE).translate(0, 0, 0.045),
    ...[-1, 1].map(s => painted(new THREE.IcosahedronGeometry(0.02, 0).translate(s * 0.03, 0.075, 0.072), tone(look.magic, 0.9, 1.7))), box(0.014, 0.022, 0.01, 0.048, DARK).translate(0, 0, 0.082),
  ],
  bone: () => [rod(0.016, 0.3, 0.12, BONE, 6), ...[-1, 1].map(s => painted(new THREE.IcosahedronGeometry(0.026, 0).translate(s * 0.02, 0.28, 0), BONE))],
  rock: () => [painted(new THREE.DodecahedronGeometry(0.13, 0).scale(1.1, 0.95, 0.9).translate(0, 0.06, 0), STONE), painted(new THREE.DodecahedronGeometry(0.07, 0).translate(0.13, 0.025, 0.05), [0.27, 0.245, 0.23, 0])],
  pebble: () => [painted(new THREE.DodecahedronGeometry(0.036, 0).scale(1.2, 0.7, 1).translate(0, 0.01, 0), STONE), painted(new THREE.DodecahedronGeometry(0.022, 0).translate(0.06, 0.008, 0.02), STONE)],
  coins: () => [[0, 0, 5], [0.085, 0.03, 3], [-0.06, 0.06, 2], [0.03, 0.09, 1], [-0.075, -0.035, 4]].flatMap(([x, z, n]) => Array.from({ length: n }, (_, i) => painted(new THREE.CylinderGeometry(0.04, 0.04, 0.014, 9).translate(x + (i % 2) * 0.006, 0.008 + i * 0.017, z), i % 2 ? [0.5, 0.36, 0.14, 0.7] : GOLD))),
}

/** Everything that stands in the ground of a hero, where it stands in the hall. spot: { x, z, scale, wide, long }. */
function standing(look, { x, z, scale, wide, long }) {
  return look.stands.flatMap(([what, across, along, size, turn, lean]) => {
    const way = new THREE.Matrix4().makeRotationZ(Math.sign(across || 1) * -lean).multiply(new THREE.Matrix4().makeRotationY(turn))
    const at = new THREE.Matrix4().makeTranslation(x + across * wide, 0, z + along * long).multiply(way).multiply(new THREE.Matrix4().makeScale(size * scale, size * scale, size * scale))
    return THINGS[what](look).map(part => part.applyMatrix4(at))
  })
}

/* ── What is in its air ── */

const AIR = { puff: 0, rise: 1, fall: 2, orbit: 3, glint: 4, orb: 5, moon: 6, bolt: 7, sigh: 8, cinder: 9, circle: 10, flake: 11, fleck: 12, halo: 13, rays: 14, aurora: 15, arc: 16, soul: 17, portal: 18, shroud: 19, helix: 20, rune: 21, tongue: 22, galaxy: 23, planet: 24, ring: 25, comet: 26, dust: 27, sign: 28, tree: 29, leaf: 30, vine: 31, firefly: 32, fern: 33, beam: 34, lick: 40, coil: 41, crystal: 42, steam: 43, petal: 44, note: 45, rose: 46, plume: 47 }
/*
 * What lives round a giant weapon (holograms/weapons.js, air), wherever the arm takes it: [kind, how many are
 * always seen, how many can be spared (budget.js, motes)].
 */
const ROUND = {
  ember: [['halo', 2, 0], ['cinder', 4, 10]],
  spark: [['halo', 2, 0], ['fleck', 3, 6], ['cinder', 2, 4]],
  mote: [['halo', 2, 0], ['circle', 4, 8], ['fleck', 1, 3]],
  soul: [['halo', 2, 0], ['soul', 2, 2], ['cinder', 2, 5]],
  storm: [['halo', 2, 0], ['arc', 3, 2], ['circle', 2, 4]],
  snow: [['halo', 2, 0], ['flake', 3, 9], ['fleck', 1, 3]],
  // The bows of Dom Robinaldo: fire that climbs the horns, the steam and the sparks of a machine, a star of snow that turns
  // over the hand with motes that wind round the ice, and the leaves and the sap of a tree that is still alive
  horn: [['halo', 2, 0], ['lick', 6, 6], ['cinder', 3, 7], ['coil', 2, 4]],
  siege: [['halo', 2, 0], ['steam', 3, 3], ['fleck', 3, 5], ['cinder', 2, 6]],
  boreal: [['halo', 2, 0], ['crystal', 1, 0], ['coil', 4, 8], ['flake', 3, 7], ['fleck', 1, 3]],
  grove: [['halo', 2, 0], ['coil', 4, 7], ['petal', 2, 5], ['fleck', 1, 3]],
  // Fire that stands on it; what is on the stove; planets
  pyre: [['halo', 2, 0], ['lick', 5, 5], ['cinder', 4, 8]],
  kitchen: [['halo', 2, 0], ['steam', 3, 3], ['fleck', 2, 3], ['cinder', 2, 4]],
  orbit: [['halo', 2, 0], ['circle', 5, 7], ['fleck', 3, 5]],
  // The chapel: roses that shed, smoke of incense, the sea that goes up and down it, feathers
  bloom: [['halo', 2, 0], ['rose', 4, 7], ['fleck', 2, 3]],
  censer: [['halo', 2, 0], ['steam', 4, 4], ['cinder', 3, 7]],
  tide: [['halo', 2, 0], ['coil', 5, 9], ['circle', 3, 5], ['fleck', 1, 3]],
  grace: [['halo', 2, 0], ['plume', 3, 6], ['fleck', 3, 5]],
  // And the music: the notes leave by themselves, each with what its instrument is made of
  song: [['halo', 2, 0], ['note', 5, 6], ['fleck', 2, 4]],
  ballad: [['halo', 2, 0], ['note', 4, 4], ['lick', 3, 3], ['cinder', 3, 6]],
  serenade: [['halo', 2, 0], ['note', 4, 5], ['circle', 4, 6]],
  hymn: [['halo', 2, 0], ['note', 4, 5], ['coil', 4, 6], ['flake', 2, 5]],
  thunder: [['halo', 2, 0], ['note', 4, 4], ['arc', 3, 2], ['circle', 1, 3]],
}
/* And round a shield made of the same: less of it, over all of its face */
const GUARD = {
  ember: [['halo', 1, 0], ['cinder', 3, 7]],
  spark: [['halo', 1, 0], ['fleck', 3, 5]],
  snow: [['halo', 1, 0], ['flake', 3, 6], ['fleck', 1, 2]],
}
const ROUND_MOST = 32 // of all that, at most, by hero
/*
 * What lives round the body of who wears one of these looks, wherever they go (stands): [kind, how many are
 * always seen, how many can be spared, its colour]. Of the shadows: a mouth of the night open behind the hood,
 * smoke that pours from it over the shoulders, two trails that climb the body, runes that light and go out, and
 * tongues of shadow from the earth. Of the stars: a galaxy behind the hood, planets on tilted orbits of gold,
 * comets, dust that rises in a column and a constellation that draws itself over the head. Of the emerald: the
 * oldest tree of the wood, made of light, behind him; beams that come down through its leaves, two vines that climb
 * the body, leaves in a whirl, fireflies, and ferns that grow where he stands. None of it covers the
 * face: what passes in front of it is not seen there (AIR_VERT, veil).
 */
const AURA = {
  skin_mago_sombra: [['portal', 1, 0, '#a24dff'], ['shroud', 5, 7, '#8a4fd0'], ['helix', 12, 12, '#a855ff'], ['rune', 3, 4, '#d9a2ff'], ['tongue', 5, 6, '#9a45f5']],
  skin_mago_astral: [['galaxy', 1, 0, '#7fb8ff'], ['ring', 3, 0, '#ffd98a'], ['planet', 3, 0, '#6ae0ff'], ['sign', 1, 0, '#dff2ff'], ['comet', 1, 2, '#9fe9ff'], ['dust', 7, 17, '#cfe4ff']],
  skin_arqueiro_esmeralda: [['tree', 1, 0, '#4ade80'], ['beam', 2, 1, '#e8ffb0'], ['vine', 12, 12, '#6ade86'], ['leaf', 5, 11, '#6ade86'], ['firefly', 4, 9, '#e6ff8a'], ['fern', 2, 5, '#3cbf6c']],
}
const PLANETS = ['#6ae0ff', '#d2a8ff', '#ffb066'] // one on each orbit
const AURA_MOST = Math.max(...Object.values(AURA).map(all => all.reduce((sum, [, held, more]) => sum + held + more, 0)))
const AIR_VERT = `${WIND}
attribute vec4 iPlace; // the middle of its plot: x, z; the scale of its hero; whose it is
attribute vec4 iKind; // what it is, its own number (0 to 1), how far across and along it may go
attribute vec3 iColor;
uniform float uTime;
uniform vec3 uRight, uUp;
uniform vec4 uHand[2]; // where the free hand is, and how much magic is in it
uniform vec4 uStaff[2]; // the same of the end of the staff, or of the other hand
uniform vec4 uArmFrom[4], uArmTo[4], uArmHub[4]; // where the giant weapon of each begins, ends and glows most, and then their shields (iKind.z: 1); from.w: how much of it is seen
uniform vec4 uMouth[${2 * SIGHS}]; // each breath let out: where from, and when
uniform vec4 uSigh[${2 * SIGHS}]; // which way it went, and how hard they were breathing
uniform vec4 uAura[2]; // where each of them stands now, and how much of what is round them is seen
uniform vec3 uAxis[2]; // which way their body goes up
varying vec2 vAt;
varying vec3 vColor;
varying vec4 vWhat; // what it is, its number, how much of it is seen, its shape
/* The two trails: how high (0 to 1), and which of them */
vec3 trail(float high, float one, vec3 side, vec3 up, vec3 front) {
  float a = 6.28318 * (one + high * 1.35) + uTime * 0.7, far = mix(0.47, 0.27, high);
  return side * sin(a) * far + front * cos(a) * far + up * (0.03 + high * 0.98);
}
/* The way of a comet: up, round and closer */
vec3 flight(float life, float turn, vec3 side, vec3 up, vec3 front) {
  float a = turn + life * 5.6, far = 0.68 - 0.2 * life;
  return side * sin(a) * far + front * cos(a) * far + up * (0.1 + 1.5 * life);
}
void main() {
  int kind = int(iKind.x + 0.5), who = int(iPlace.w + 0.5);
  float own = iKind.y, turn = own * 6.28318, s = iPlace.z, seen = 1.0;
  vec3 mid = vec3(iPlace.x, 0.0, iPlace.y);
  vec4 hand = uHand[who], staff = uStaff[who];
  vec2 size = vec2(0.03);
  if (kind == 0) {
    // The mist goes round them, low, coming and going
    float a = turn + uTime * (0.1 + 0.07 * fract(own * 7.0)), far = 0.45 + 0.55 * fract(own * 5.3);
    mid += vec3(cos(a) * iKind.z * far, (0.07 + 0.09 * fract(own * 11.0) + 0.02 * sin(uTime * 0.7 + turn)) * s, sin(a) * iKind.w * far);
    size = vec2(0.36, 0.15) * (0.8 + 0.5 * fract(own * 3.7));
    seen = 0.55 + 0.45 * sin(uTime * 0.5 + turn * 3.0);
  } else if (kind <= 2) {
    float life = fract(uTime * (kind == 1 ? 0.24 : 0.13) * (0.7 + 0.6 * fract(own * 9.0)) + own), far = 0.35 + 0.65 * fract(own * 6.1);
    float high = kind == 1 ? life : 1.0 - life;
    mid += vec3(cos(turn * 3.0) * iKind.z * far + sin(life * 6.0 + turn) * 0.05 * s, high * 0.75 * s, sin(turn * 3.0) * iKind.w * far);
    mid.xz += NL_WAY * nlWind(uTime, iPlace.xy) * life * (kind == 1 ? life : 1.0) * 0.45 * s; // the wind of the hall takes them
    size *= kind == 1 ? 0.75 : 0.95;
    seen = smoothstep(0.0, 0.12, life) * smoothstep(1.0, 0.6, life);
  } else if (kind == 3) {
    float a = turn + uTime * (0.35 + 0.3 * fract(own * 4.0));
    mid += vec3(cos(a) * iKind.z * 0.92, (0.12 + 0.5 * fract(own * 8.0) + 0.05 * sin(uTime + turn)) * s, sin(a) * iKind.w * 0.92);
    seen = 0.5 + 0.5 * sin(uTime * 2.0 + turn * 5.0);
  } else if (kind == 4) {
    mid += vec3(cos(turn * 5.0) * iKind.z * (0.5 + 0.5 * fract(own * 6.1)), 0.05 * s + 0.4 * s * fract(own * 13.0), sin(turn * 5.0) * iKind.w * (0.5 + 0.5 * fract(own * 6.1)));
    size *= 1.6;
    seen = pow(max(0.0, sin(uTime * (0.7 + own) + turn * 7.0)), 10.0);
  } else if (kind == 5) {
    mid = hand.xyz + vec3(0.0, 0.015 * s * sin(uTime * 3.0), 0.0);
    size = vec2(0.17 * (0.55 + 0.45 * hand.w));
    seen = hand.w;
  } else if (kind == 6) {
    // Small ones that go round the first
    float a = turn * 6.0 + uTime * 3.4;
    mid = hand.xyz + vec3(cos(a) * 0.12, sin(a * 1.3) * 0.06, sin(a) * 0.12) * s;
    size *= 0.9;
    seen = smoothstep(0.35, 0.8, hand.w);
  } else if (kind == 8) {
    // The breath they let out: quick as it leaves the mouth, then it hangs, opens, rises a little and is gone
    vec4 from = uMouth[int(iKind.z + 0.5)], way = uSigh[int(iKind.z + 0.5)];
    float age = (uTime - from.w) / (0.85 + 0.45 * way.w), late = age - 0.09 * fract(own * 3.0), left = 1.0 - clamp(late, 0.0, 1.0), gone = 1.0 - left * left;
    mid = from.xyz + (way.xyz * (0.05 + (0.15 + 0.2 * way.w) * gone * (0.75 + 0.5 * fract(own * 5.0))) + vec3(0.05 * sin(turn), 0.09 + 0.05 * sin(turn * 2.0), 0.0) * gone) * s;
    mid.xz += NL_WAY * nlWind(uTime, iPlace.xy) * gone * gone * 0.3 * s;
    size = vec2(0.075, 0.06) * (0.45 + (1.0 + 0.5 * way.w) * gone) * (0.85 + 0.3 * fract(own * 7.0));
    seen = late < 0.0 || age > 1.2 ? 0.0 : way.w * left * smoothstep(0.0, 0.1, late);
  } else if (kind >= 18 && kind < 40) {
    // Round the body of who wears one of those looks, which leans as they do: up is theirs, side and front as they are seen
    vec4 aura = uAura[who];
    vec3 to = cross(uRight, uUp), up = uAxis[who], side = normalize(cross(up, to)), front = cross(side, up), hood = aura.xyz + up * 1.2 * s, way = vec3(0.0);
    vec2 at = position.xy;
    bool trails = kind == 20 || kind == 31;
    seen = 1.0;
    if (kind == 29) {
      // The tree has its roots where he stands, and opens over his head
      mid = aura.xyz + (side * at.x * 0.8 + up * (0.98 + at.y * 1.02) - front * 0.3) * s;
    } else if (kind == 34) {
      // Light that falls slanted through the leaves, wider below
      float lean = 0.16 + 0.1 * own, wide = (0.05 + 0.05 * fract(own * 7.0)) * (1.35 - 0.55 * (at.y * 0.5 + 0.5)), high = at.y * 0.5 + 0.5;
      mid = aura.xyz + (side * ((fract(own * 3.3) - 0.5) * 0.9 + at.x * wide + lean * high * 1.9) + up * (0.02 + 2.05 * high) - front * 0.24) * s;
      seen = 0.45 + 0.55 * sin(uTime * 0.6 + turn * 3.0);
    } else if (kind == 30) {
      // Leaves in a whirl, up and round, each turning on itself
      float life = fract(uTime * 0.115 * (0.75 + 0.5 * fract(own * 9.0)) + own), a = turn * 7.0 + life * 7.5, far = 0.36 + 0.26 * fract(own * 5.3) + 0.06 * sin(life * 12.0), roll = uTime * (1.2 + own) + turn * 4.0;
      mid = aura.xyz + (side * sin(a) * far + front * cos(a) * far + up * (0.04 + life * 1.6)) * s;
      at = mat2(cos(roll), -sin(roll), sin(roll), cos(roll)) * (position.xy * vec2(0.3 + 0.7 * abs(cos(uTime * 1.7 + turn * 9.0)), 1.0));
      size = vec2(0.062) * (0.75 + 0.5 * fract(own * 17.0));
      seen = smoothstep(0.0, 0.1, life) * smoothstep(1.0, 0.8, life);
    } else if (kind == 32) {
      // Fireflies go where they like, and light up when they want
      vec3 to_ = vec3(sin(uTime * 0.31 + turn * 3.0) + 0.5 * sin(uTime * 0.83 + turn * 7.0), sin(uTime * 0.43 + turn * 5.0), cos(uTime * 0.37 + turn * 4.0));
      mid = aura.xyz + (side * to_.x * 0.46 + up * (0.72 + 0.62 * to_.y) + front * to_.z * 0.48) * s;
      size = vec2(0.055);
      seen = pow(0.5 + 0.5 * sin(uTime * (1.3 + own) + turn * 11.0), 2.0);
    } else if (kind == 18 || kind == 23) {
      // Upright behind them, so that it never cuts the body, whatever the height it is seen from
      vec2 wide = at * (kind == 18 ? vec2(0.5, 0.56) : vec2(0.57, 0.62)) * (1.0 + 0.035 * sin(uTime * 1.3));
      mid = hood + (side * wide.x + up * (0.12 + wide.y) - front * 0.25) * s;
    } else if (kind == 19) {
      // Out of the top of the hood, over the shoulders and down the back
      float life = fract(uTime * 0.17 * (0.8 + 0.4 * fract(own * 9.0)) + own), edge = fract(own * 3.7) < 0.5 ? -1.0 : 1.0;
      mid = hood + (side * edge * (0.05 + 0.34 * sqrt(life) + 0.04 * sin(uTime + turn)) + up * (0.24 - 0.95 * life * life) - front * (0.13 - 0.1 * life)) * s;
      mid.xz += NL_WAY * nlWind(uTime, iPlace.xy) * life * life * 0.2 * s;
      size = vec2(0.1 + 0.15 * life, 0.11 + 0.1 * life);
      seen = smoothstep(0.0, 0.15, life) * smoothstep(1.0, 0.55, life);
    } else if (trails || kind == 26) {
      // Long things, each laid along its own way
      float life = fract(trails ? own + uTime * 0.11 : uTime * 0.16 * (0.8 + 0.4 * own) + own), long_ = trails ? 0.0834 : 0.15, from = max(life - long_, 0.0);
      vec3 a = trails ? trail(from, iKind.z, side, up, front) : flight(from, turn * 3.0, side, up, front), b = trails ? trail(life + 0.004, iKind.z, side, up, front) : flight(life, turn * 3.0, side, up, front);
      way = normalize(cross(b - a, to) + 0.0001 * side);
      float here = trails ? mix(from, life, at.y * 0.5 + 0.5) : life; // (the pieces of a trail are one: each goes on where the last ends)
      seen = smoothstep(0.0, 0.14, here) * smoothstep(1.0, 0.7, here);
      if (trails) own = here;
      mid = aura.xyz + mix(a, b, at.y * 0.5 + 0.5) * s;
      if (trails) {
        // It bends: how far its middle is from the straight line, in its own widths, goes in the place of the colour
        float wide = (kind == 31 ? 0.062 : 0.05) - 0.02 * here, bend = dot(trail((from + life) * 0.5, iKind.z, side, up, front) - (a + b) * 0.5, way) / wide;
        at.x *= 1.0 + abs(bend);
        mid += way * at.x * wide * s;
        vColor = vec3(bend, 0.0, 0.0);
      } else mid += way * at.x * 0.026 * s;
    } else if (kind == 21) {
      // The runes go behind the hood high, and before the chest low
      float a = turn + uTime * 0.42;
      mid = aura.xyz + (side * sin(a) * 0.55 + front * cos(a) * 0.46 + up * (1.0 - 0.36 * cos(a) + 0.03 * sin(uTime * 1.7 + turn * 3.0))) * s;
      size = vec2(0.07, 0.085);
      seen = 0.12 + 0.88 * pow(0.5 + 0.5 * sin(uTime * 1.25 + own * 39.0), 1.6);
    } else if (kind == 33) {
      // Ferns open where he stands, and bow to the wind
      float a = turn + 0.3, high = (0.3 - 0.1 * cos(a)) * (0.85 + 0.3 * fract(own * 7.0)), lift = at.y * 0.5 + 0.5;
      mid = aura.xyz + (side * (sin(a) * 0.45 + at.x * 0.13 + sin(a) * 0.12 * lift * lift + 0.03 * lift * sin(uTime * 1.3 + turn * 2.0)) + front * cos(a) * 0.38 + up * high * lift) * s;
    } else if (kind == 22) {
      float a = turn + 0.3, high = (0.34 - 0.13 * cos(a)) * (0.8 + 0.25 * sin(uTime * 1.4 + own * 31.0));
      mid = aura.xyz + (side * (sin(a) * 0.43 + at.x * 0.1 + 0.05 * (at.y * 0.5 + 0.5) * sin(uTime * 1.9 + turn * 2.0)) + front * cos(a) * 0.36 + up * high * (at.y * 0.5 + 0.5)) * s;
    } else if (kind == 24 || kind == 25) {
      // Three orbits, each with its own tilt; all go down in front, under the face
      int one = int(iKind.z + 0.5);
      float roll = one == 0 ? -0.36 : one == 1 ? 0.42 : 0.04, far = one == 0 ? 0.5 : one == 1 ? 0.58 : 0.42;
      vec3 e1 = side * cos(roll) + up * sin(roll), e2 = front * 0.86 - up * 0.51;
      float a = uTime * (one == 1 ? -0.55 : 0.8 - 0.12 * float(one)) + own * 6.28318;
      mid = aura.xyz + (up + (kind == 24 ? e1 * sin(a) + e2 * cos(a) : (e1 * at.x - e2 * at.y) * 1.05) * far) * s;
      size = vec2(one == 0 ? 0.1 : one == 1 ? 0.085 : 0.066);
    } else if (kind == 27) {
      float life = fract(uTime * 0.12 * (0.7 + 0.6 * fract(own * 9.0)) + own), a = turn * 5.0 + life * 6.5, far = (0.2 + 0.36 * fract(own * 5.3)) * (1.15 - 0.5 * life);
      mid = aura.xyz + (side * sin(a) * far + front * cos(a) * far + up * life * 1.85) * s;
      size *= 0.45 + 0.6 * fract(own * 17.0);
      seen = smoothstep(0.0, 0.1, life) * smoothstep(1.0, 0.7, life) * (0.55 + 0.45 * sin(uTime * 5.0 + turn * 9.0));
    } else {
      mid = hood + (uUp * 0.6 - to * 0.2) * s;
      size = vec2(0.5, 0.2);
    }
    // Nothing goes before the face
    vec3 off = (mid - hood) / s;
    if (kind != 25 && kind != 29 && dot(off, to) > 0.0) seen *= smoothstep(0.13, 0.25, length(vec2(dot(off, uRight), dot(off, uUp) + 0.03)));
    seen *= aura.w;
    if (kind != 18 && kind != 23 && !trails && kind != 22 && kind != 25 && kind != 26 && kind != 29 && kind < 33) mid += (uRight * at.x * size.x + uUp * at.y * size.y) * s;
    vAt = kind == 30 ? position.xy : at;
    if (!trails) vColor = iColor;
    vWhat = vec4(iKind.x, own, seen, uTime);
    gl_Position = aura.w < 0.02 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(mid, 1.0);
    return;
  } else if (kind >= 9 && kind != 16) {
    bool guard = iKind.z > 0.5;
    int arm = guard ? who + 2 : who;
    vec4 from = uArmFrom[arm], to = uArmTo[arm];
    vec3 hub = uArmHub[arm].xyz;
    if (kind == 9 || kind == 11) {
      // An ember leaves it and goes up, or a flake of snow comes off it: each time from another place of it
      float age = uTime * (kind == 9 ? 0.5 : 0.34) * (0.7 + 0.6 * fract(own * 9.0)) + own, life = fract(age);
      mid = mix(from.xyz, to.xyz, fract(own * 7.3 + floor(age) * 0.618));
      mid += vec3(sin(life * 7.0 + turn) * 0.05, life * (kind == 9 ? 0.36 : -0.42), cos(turn * 2.0) * 0.05) * s;
      mid.xz += NL_WAY * nlWind(uTime, iPlace.xy) * life * life * 0.4 * s;
      size *= kind == 9 ? 1.15 - 0.6 * life : 1.05;
      seen = smoothstep(0.0, 0.1, life) * smoothstep(1.0, 0.5, life);
    } else if (kind == 10 || kind == 17) {
      // Round what glows most: motes in a ring, or souls that never go twice the same way
      float a = turn * 5.0 + uTime * (kind == 10 ? 1.5 : 1.05) * (0.8 + 0.4 * fract(own * 4.0)), far = (kind == 10 ? 0.17 : 0.2) + 0.06 * fract(own * 5.3);
      mid = hub + vec3(cos(a), (kind == 10 ? 0.45 : 0.8) * sin(a * 0.7 + turn * 3.0), sin(a)) * far * s;
      size = kind == 10 ? size * 1.15 : vec2(0.05, 0.075);
      seen = 0.7 + 0.3 * sin(uTime * 2.0 + turn * 5.0);
    } else if (kind == 12) {
      float age = uTime * (0.55 + 0.3 * own) + own * 3.0;
      mid = mix(from.xyz, to.xyz, fract(own * 6.1 + floor(age) * 0.618)) + vec3(sin(turn + floor(age)), cos(turn * 3.0 + floor(age)), 0.6) * 0.045 * s;
      size *= 2.3;
      seen = pow(sin(fract(age) * 3.14159), 5.0);
    } else if (kind == 13) {
      // Its own light on the air, breathing with it
      mid = mix(from.xyz, to.xyz, 0.12 + 0.76 * own);
      size = vec2(guard ? 0.44 : 0.34);
      seen = 0.8 + 0.2 * sin(uTime * 1.9635);
    } else if (kind == 14) {
      mid = hub;
      size = vec2(0.42);
    } else if (kind == 40) {
      // Tongues of fire stand all along it, each leaning as it likes
      float k = fract(own * 7.3), lift = position.y * 0.5 + 0.5, high = (0.15 + 0.09 * fract(own * 5.0)) * (0.75 + 0.35 * sin(uTime * 3.1 + turn * 5.0));
      vAt = position.xy;
      vColor = iColor;
      vWhat = vec4(iKind.xy, from.w, uTime);
      mid = mix(from.xyz, to.xyz, k) + (uRight * (position.x * 0.062 + lift * lift * 0.06 * sin(uTime * 2.3 + turn * 3.0)) + vec3(0.0, lift * high - 0.02, 0.0)) * s;
      mid.xz += NL_WAY * nlWind(uTime, iPlace.xy) * lift * lift * 0.12 * s;
      gl_Position = from.w < 0.02 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(mid, 1.0);
      return;
    } else if (kind == 41) {
      // Motes that wind round it from one end to the other
      vec3 along = normalize(to.xyz - from.xyz), e1 = normalize(cross(along, vec3(0.31, 0.2, 0.93))), e2 = cross(along, e1);
      float life = fract(uTime * 0.21 + own), a = life * 15.0 + (fract(own * 2.0) < 0.5 ? 0.0 : 3.14159);
      mid = mix(from.xyz, to.xyz, life) + (e1 * cos(a) + e2 * sin(a)) * (0.075 + 0.07 * sin(life * 3.14159)) * s;
      size *= 0.9 + 0.5 * sin(uTime * 4.0 + turn * 3.0);
      seen = smoothstep(0.0, 0.12, life) * smoothstep(1.0, 0.88, life);
    } else if (kind == 42) {
      mid = hub;
      size = vec2(0.3) * (1.0 + 0.05 * sin(uTime * 1.9635));
    } else if (kind == 43) {
      // Steam it lets go in puffs, and that opens as it goes up
      float age = uTime * 0.42 + own * 3.0, life = fract(age);
      mid = mix(from.xyz, to.xyz, 0.12 + 0.3 * fract(own * 5.0 + floor(age) * 0.618)) + vec3(0.06 * sin(turn + life * 3.0), 0.05 + 0.42 * life, 0.0) * s;
      mid.xz += NL_WAY * nlWind(uTime, iPlace.xy) * life * life * 0.5 * s;
      size = vec2(0.05 + 0.12 * life);
      seen = smoothstep(0.0, 0.12, life) * (1.0 - life) * 0.8;
    } else if (kind == 45) {
      // A note goes up from the strings, and dances from one side to the other on its way
      float age = uTime * 0.24 * (0.8 + 0.4 * fract(own * 9.0)) + own, life = fract(age), beat = sin(life * 11.0 + turn * 3.0);
      mid = mix(from.xyz, to.xyz, 0.1 + 0.8 * fract(own * 7.3 + floor(age) * 0.618)) + (uRight * ((0.1 + 0.16 * life) * beat) + vec3(0.0, 0.05 + 0.62 * life + 0.03 * abs(beat), 0.05)) * s;
      mid.xz += NL_WAY * nlWind(uTime, iPlace.xy) * life * life * 0.3 * s;
      size = vec2(0.052) * (0.85 + 0.35 * sin(life * 3.14159));
      seen = smoothstep(0.0, 0.1, life) * smoothstep(1.0, 0.62, life);
    } else if (kind == 44 || kind > 45) {
      // A leaf lets go of it and comes down, rocking
      float age = uTime * 0.23 * (0.8 + 0.4 * fract(own * 9.0)) + own, life = fract(age);
      mid = mix(from.xyz, to.xyz, fract(own * 7.3 + floor(age) * 0.618)) + vec3(0.11 * sin(life * 9.0 + turn), -0.5 * life, 0.08 * cos(life * 7.0 + turn)) * s;
      mid.xz += NL_WAY * nlWind(uTime, iPlace.xy) * life * 0.4 * s;
      size = vec2(0.05) * vec2(0.35 + 0.65 * abs(sin(life * 9.0 + turn)), 1.0);
      seen = smoothstep(0.0, 0.1, life) * smoothstep(1.0, 0.75, life);
    } else {
      // A curtain of light from one end to the other
      vAt = position.xy;
      vColor = iColor;
      vWhat = vec4(iKind.xy, from.w, uTime);
      mid = mix(from.xyz, to.xyz, 0.5 + 0.46 * position.y) + uRight * (position.x * 0.17 + 0.05 * sin(uTime * 0.9 + position.y * 3.0)) * s;
      gl_Position = from.w < 0.02 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(mid, 1.0);
      return;
    }
    seen *= from.w;
    if (guard) mid += kind == 13 ? vec3(0.0) : uRight * (fract(own * 4.7) - 0.5) * 0.4 * s;
  } else {
    // A small bolt: from the staff to somewhere near it, another every little while; or out of a storm somebody carries
    float beat = floor(uTime * 9.0 + own * 5.0), n = fract(sin(beat * 12.9 + own * 78.2) * 43758.5), a = n * 6.28318;
    mid = kind == 7 ? staff.xyz : uArmHub[who].xyz;
    seen = (kind == 7 ? staff.w : uArmFrom[who].w) * step(0.42, fract(n * 7.0));
    vec2 way = vec2(cos(a), sin(a)), aside = vec2(way.y, -way.x);
    float long_ = (0.1 + 0.11 * fract(n * 13.0)) * (kind == 7 ? 1.0 : 1.25) * s;
    vec2 at = way * (position.y + 1.0) * long_ + aside * position.x * long_ * 0.34;
    vAt = position.xy;
    vColor = iColor;
    vWhat = vec4(iKind.x, n, seen, beat);
    gl_Position = seen < 0.02 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(mid + uRight * at.x + uUp * at.y, 1.0);
    return;
  }
  vAt = position.xy;
  vColor = iColor;
  vWhat = vec4(iKind.xy, seen, kind == 14 || kind == 42 ? uTime : floor(uTime * 8.0));
  gl_Position = seen < 0.02 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(mid + (uRight * position.x * size.x + uUp * position.y * size.y) * s, 1.0);
}`
/* Premultiplied: the mist covers, and what shines adds its light, in the same pass */
const AIR_FRAG = `
varying vec2 vAt;
varying vec3 vColor;
varying vec4 vWhat;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
  int kind = int(vWhat.x + 0.5);
  float seen = vWhat.z;
  if (kind == 8) {
    vec2 p = floor(vAt * 6.0 + 0.5) / 6.0;
    float body = (1.0 - dot(p, p)) * (0.6 + 0.8 * noise(p * 2.6 + vWhat.y * 40.0));
    float a = floor(clamp(body, 0.0, 1.0) * 4.0) / 4.0 * 0.3 * seen;
    if (a < 0.01) discard;
    gl_FragColor = vec4(vColor * a, a);
  } else if (kind == 0) {
    vec2 p = floor(vAt * vec2(18.0, 9.0) + 0.5) / vec2(18.0, 9.0);
    float body = (1.0 - dot(p, p)) * (0.45 + 0.9 * noise(p * vec2(3.4, 2.2) + vWhat.y * 40.0 + vWhat.w * 0.03));
    float a = floor(clamp(body, 0.0, 1.0) * 5.0) / 5.0 * 0.42 * seen;
    if (a < 0.01) discard;
    gl_FragColor = vec4(vColor * a * 0.8, a * 0.62);
  } else if (kind == 5) {
    vec2 p = floor(vAt * 11.0 + 0.5) / 11.0;
    float r = length(p) + 0.05 * sin(vWhat.w * 2.1 + atan(p.y, p.x) * 3.0);
    float core = step(r, 0.24), ball = step(r, 0.44), halo = max(0.0, 1.0 - r) * 0.42;
    vec3 c = core > 0.5 ? mix(vColor, vec3(1.0), 0.72) : ball > 0.5 ? vColor : vColor * halo;
    gl_FragColor = vec4(c * seen, max(ball * 0.85, halo * 0.3) * seen);
  } else if (kind == 13) {
    vec2 p = floor(vAt * 14.0 + 0.5) / 14.0;
    float a = floor(pow(max(0.0, 1.0 - length(p)), 1.6) * 7.0 + 0.5) / 7.0 * 0.3 * seen;
    if (a < 0.01) discard;
    gl_FragColor = vec4(vColor * a, a * 0.12);
  } else if (kind == 14) {
    // Twelve rays that turn, one long and one short, as a sun that comes up behind the hilt
    vec2 p = floor(vAt * 26.0 + 0.5) / 26.0;
    float r = length(p), turns = (atan(p.y, p.x) / 6.28318 + vWhat.w * 0.045) * 12.0, along = abs(fract(turns) - 0.5) * 2.0;
    float far = mod(floor(turns), 2.0) < 0.5 ? 1.0 : 0.72, a = step(along, 0.62 * (1.0 - r / far)) * step(0.2, r) * step(r, far) * (1.0 - r * 0.6) * 0.5 * seen;
    if (a < 0.01) discard;
    gl_FragColor = vec4(vColor * a, a * 0.25);
  } else if (kind == 15) {
    vec2 p = vec2(vAt.x, floor(vAt.y * 40.0 + 0.5) / 40.0);
    float folds = noise(vec2(p.y * 3.2 + vWhat.w * 0.35, vWhat.w * 0.22)), at = (folds - 0.5) * 0.9, wide = 0.16 + 0.3 * noise(vec2(p.y * 5.0 - vWhat.w * 0.5, 3.0));
    float a = max(0.0, 1.0 - abs(p.x - at) / wide) * smoothstep(1.0, 0.72, abs(p.y));
    a = floor(a * 4.0 + 0.5) / 4.0 * 0.46 * seen;
    if (a < 0.01) discard;
    vec3 c = mix(vColor, vec3(0.36, 1.0, 0.72), smoothstep(0.25, 0.75, noise(vec2(p.y * 2.2 - vWhat.w * 0.3, 9.0))));
    gl_FragColor = vec4(c * a, a * 0.3);
  } else if (kind == 17) {
    // A face of light with its trail over it
    vec2 p = floor(vAt * 8.0 + 0.5) / 8.0;
    float r = length(vec2(p.x * (1.0 + 0.9 * max(p.y, 0.0)), p.y > -0.3 ? (p.y + 0.3) * 0.75 : (p.y + 0.3) * 1.5));
    if (r > 0.8) discard;
    bool eyes = abs(abs(p.x) - 0.25) < 0.13 && abs(p.y + 0.25) < 0.13;
    vec3 c = eyes ? vColor * 0.12 : r < 0.42 ? mix(vColor, vec3(1.0), 0.55) : vColor;
    gl_FragColor = vec4(c * seen * 0.85, seen * 0.6);
  } else if (kind == 18) {
    // A mouth of the night: it turns, it eats its own edge, and what light it has goes round it
    vec2 p = floor(vAt * 24.0 + 0.5) / 24.0;
    float r = length(p), a = vWhat.w * 0.55 + (1.0 - r) * 4.2;
    vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * p;
    float n = noise(q * 3.1 + 20.0) * 0.62 + noise(q * 7.3 + 5.0) * 0.38, rough = r + (n - 0.5) * 0.42;
    float body = floor(smoothstep(0.98, 0.7, rough) * 4.0 + 0.5) / 4.0;
    if (body < 0.1) discard;
    float arms = floor(smoothstep(0.5, 0.74, n) * 3.0 + 0.5) / 3.0 * smoothstep(0.2, 0.5, r), ring_ = floor(smoothstep(0.15, 0.0, abs(rough - 0.76)) * 3.0 + 0.5) / 3.0;
    vec3 c = vec3(0.028, 0.006, 0.055) * body + vColor * (arms * 0.5 + ring_ * 0.8) + vec3(0.9, 0.7, 1.0) * step(0.95, ring_) * 0.22;
    gl_FragColor = vec4(c * seen, body * 0.86 * seen);
  } else if (kind == 19) {
    vec2 p = floor(vAt * 9.0 + 0.5) / 9.0;
    float body = (1.0 - dot(p, p)) * (0.35 + 1.0 * noise(p * 2.4 + vec2(vWhat.y * 40.0, vWhat.w * 0.35)));
    float a = floor(clamp(body, 0.0, 1.0) * 4.0 + 0.3) / 4.0 * 0.78 * seen;
    if (a < 0.02) discard;
    gl_FragColor = vec4(mix(vec3(0.05, 0.016, 0.09), vColor * 0.75, smoothstep(0.1, 0.9, p.y * 0.5 + 0.5) * (1.0 - body)) * a, a);
  } else if (kind == 20) {
    // Shadow outside, light within, frayed as it goes
    const vec3 violet = vec3(0.66, 0.33, 1.0);
    float along = floor(vWhat.y * 110.0) / 110.0, across = floor((vAt.x - vColor.x * (1.0 - vAt.y * vAt.y)) * 4.0 + 0.5) / 4.0, n = noise(vec2(across * 1.7 + 9.0, along * 34.0 - vWhat.w * 2.4));
    float body = (1.0 - abs(across + 0.7 * (noise(vec2(along * 16.0 - vWhat.w, 4.0)) - 0.5))) * (0.35 + n), run = pow(fract(along * 2.0 - vWhat.w * 0.42), 6.0);
    if (body < 0.3) discard;
    vec3 c = body > 0.7 ? mix(violet, vec3(1.0), 0.6 * run) * (0.75 + 0.5 * run) : vec3(0.075, 0.016, 0.15);
    gl_FragColor = vec4(c * seen * 0.9, (body > 0.7 ? 0.6 : 0.72) * seen);
  } else if (kind == 21) {
    // A letter nobody reads: a stem and three strokes, each up or down
    vec2 p = floor(vAt * vec2(8.0, 10.0) + 0.5) / vec2(8.0, 10.0);
    float on = step(abs(p.x), 0.07) * step(abs(p.y), 0.82);
    for (int i = 0; i < 3; i++) {
      float n = hash(vec2(float(i) + 1.0, floor(vWhat.y * 97.0))), way = i == 1 ? -1.0 : 1.0, x = p.x * way;
      on = max(on, step(0.0, x) * step(x, 0.52) * step(abs(p.y - (0.55 - 0.5 * float(i)) - x * (n > 0.5 ? 0.75 : -0.75)), 0.12));
    }
    float halo = floor(max(0.0, 1.0 - length(vAt)) * 4.0 + 0.5) / 4.0 * 0.34;
    if (on < 0.5 && halo < 0.05) discard;
    gl_FragColor = vec4((on > 0.5 ? mix(vColor, vec3(1.0), 0.35) : vec3(0.55, 0.22, 0.95) * halo) * seen, (on > 0.5 ? 0.8 : halo * 0.5) * seen);
  } else if (kind == 22) {
    vec2 p = vec2(floor(vAt.x * 6.0 + 0.5) / 6.0, floor((vAt.y * 0.5 + 0.5) * 12.0) / 12.0);
    float wide = (1.0 - p.y) * (0.55 + 0.75 * noise(vec2(p.y * 3.0 - vWhat.w * 1.5, vWhat.y * 50.0))), in_ = wide - abs(p.x + 0.35 * (noise(vec2(p.y * 2.5 - vWhat.w, vWhat.y * 70.0)) - 0.5));
    if (in_ < 0.0) discard;
    float a = 0.88 * (1.0 - p.y * 0.4) * seen;
    gl_FragColor = vec4((in_ < 0.17 ? vColor * 0.85 : vec3(0.035, 0.008, 0.065)) * a, a);
  } else if (kind == 23) {
    // Two arms of stars that turn round a heart of gold
    vec2 p = floor(vAt * 30.0 + 0.5) / 30.0;
    float r = length(p), a = atan(p.y, p.x);
    if (r > 1.0) discard;
    float arm = pow(0.5 + 0.5 * cos(2.0 * a + 5.5 * log(r + 0.12) + vWhat.w * 0.6), 1.7) * pow(1.0 - r, 0.7) * smoothstep(0.05, 0.3, r), dust = noise(p * 9.0 + 3.0);
    float light = floor((arm * (0.65 + 0.8 * dust) + smoothstep(0.42, 0.0, r) * 0.6) * 6.0 + 0.5) / 6.0 * 1.5;
    vec2 cell = floor(vAt * 30.0 + 0.5);
    float star = step(0.955, hash(cell)) * step(r, 0.96) * (0.35 + 0.65 * abs(sin(vWhat.w * 1.4 + hash(cell + 5.0) * 30.0))) * smoothstep(1.0, 0.5, r);
    vec3 c = mix(mix(vColor, vec3(0.74, 0.45, 1.0), smoothstep(0.3, 0.8, dust * 0.6 + r * 0.5)), vec3(1.0, 0.86, 0.55), smoothstep(0.42, 0.05, r)) * light + vec3(0.92, 0.95, 1.0) * star;
    float dark = floor(smoothstep(1.0, 0.45, r) * 4.0 + 0.5) / 4.0;
    gl_FragColor = vec4((c * 0.95 + vec3(0.02, 0.025, 0.09) * dark) * seen, dark * 0.62 * seen);
  } else if (kind == 24) {
    // A small world lit from the left, with its bands; the first has a ring
    vec2 p = floor(vAt * 10.0 + 0.5) / 10.0;
    bool first = vWhat.y < 0.2;
    float r = length(p) / 0.56, ring_ = length(vec2(p.x + p.y * 0.35, (p.y - p.x * 0.35) * 3.4));
    if (first && ring_ > 0.72 && ring_ < 1.02 && (r > 1.0 || p.y < p.x * 0.35)) { gl_FragColor = vec4(vec3(1.0, 0.88, 0.62) * 0.95 * seen, seen); return; }
    if (r > 1.0) {
      float halo = max(0.0, 1.0 - length(vAt)) * 0.4 * seen;
      if (halo < 0.02) discard;
      gl_FragColor = vec4(vColor * halo, halo * 0.15);
      return;
    }
    float lit = dot(vec3(p / 0.56, sqrt(max(0.0, 1.0 - r * r))), normalize(vec3(-0.6, 0.6, 0.55))), band = step(0.5, fract(p.y * 2.6 + 0.2 + 0.25 * noise(vec2(p.x * 3.0 + vWhat.w * 0.8, vWhat.y * 9.0))));
    gl_FragColor = vec4(mix(vColor, vec3(1.0), 0.25 * band) * (lit > 0.62 ? 1.12 : lit > 0.2 ? 0.8 : lit > -0.15 ? 0.45 : 0.2) * seen, seen);
  } else if (kind == 25) {
    // A thread of gold with its marks, brighter where the light runs
    float r = length(vAt) * 1.05, px = max(fwidth(r), 0.004), turns = atan(vAt.x, vAt.y) / 6.28318, mark = step(0.86, fract(turns * 24.0)) * step(abs(r - 1.0), 0.028);
    float line = max(smoothstep(px * 1.4, px * 0.5, abs(r - 1.0)), mark), run = pow(fract(turns - vWhat.w * 0.13), 5.0);
    if (line < 0.05) discard;
    float a = line * (0.42 + 0.58 * run) * seen;
    gl_FragColor = vec4(mix(vColor, vec3(1.0), run * 0.5) * a, a * 0.45);
  } else if (kind == 26) {
    float along = floor((vAt.y * 0.5 + 0.5) * 16.0) / 16.0, across = abs(vAt.x), wide = along > 0.93 ? 0.5 : 0.1 + 0.8 * along * along * along;
    if (across > wide) discard;
    vec3 c = along > 0.84 && across < 0.5 ? vec3(1.0) : mix(vec3(0.6, 0.4, 1.0), vColor, along);
    gl_FragColor = vec4(c * along * seen, along * 0.35 * seen);
  } else if (kind == 28) {
    // Seven stars, and the line that goes from one to the next; then all of it fades and begins again
    vec2 at = vAt * vec2(2.5, 1.0), star[7] = vec2[7](vec2(-2.1, -0.35), vec2(-1.35, 0.3), vec2(-0.62, -0.05), vec2(0.05, 0.62), vec2(0.7, 0.02), vec2(1.4, 0.38), vec2(2.1, -0.42));
    float hour = fract(vWhat.w * 0.085) * 10.0, fade = smoothstep(10.0, 8.6, hour), light = 0.0, line = 0.0;
    for (int i = 0; i < 7; i++) {
      float born = smoothstep(float(i) - 0.15, float(i) + 0.25, hour + 0.3);
      vec2 d = abs(at - star[i]);
      float size = 0.09 + 0.05 * sin(vWhat.w * 2.6 + float(i) * 2.1);
      light = max(light, born * (step(d.x + d.y, size * 1.5) + 0.75 * step(min(d.x, d.y), 0.03) * step(max(d.x, d.y), size * 2.6)));
      if (i < 6) {
        vec2 v = star[i + 1] - star[i];
        float k = clamp(dot(at - star[i], v) / dot(v, v), 0.0, 1.0);
        line = max(line, step(length(at - star[i] - v * k), 0.028) * step(k, clamp(hour - float(i), 0.0, 1.0) - 0.001));
      }
    }
    float a = max(min(light, 1.0), line * 0.6) * fade * seen;
    if (a < 0.02) discard;
    gl_FragColor = vec4(mix(vColor, vec3(0.62, 0.72, 1.0), step(light, 0.1)) * a, a * 0.4);
  } else if (kind == 29) {
    // A tree of light: its boughs by their nearest line, the sap that runs up them, and leaves in bunches round the points
    vec2 p = floor(vAt * vec2(38.0, 46.0) + 0.5) / vec2(38.0, 46.0), q = vec2(abs(p.x + 0.03 * sin(p.y * 6.0)), p.y);
    float near = 9.0, along = 0.0, crown = 0.0;
    vec4 bough[9] = vec4[9](vec4(0.0, -1.0, 0.03, -0.1), vec4(0.03, -0.1, 0.0, 0.5), vec4(0.02, -0.3, 0.4, 0.08), vec4(0.4, 0.08, 0.72, 0.16), vec4(0.4, 0.08, 0.56, 0.44), vec4(0.02, 0.0, 0.27, 0.42), vec4(0.27, 0.42, 0.36, 0.78), vec4(0.0, 0.34, 0.13, 0.84), vec4(0.0, -0.94, 0.3, -0.99));
    for (int i = 0; i < 9; i++) {
      vec2 a = bough[i].xy, v = bough[i].zw - a;
      float k = clamp(dot(q - a, v) / dot(v, v), 0.0, 1.0), wide = i == 0 ? 0.075 - 0.03 * k : i == 1 ? 0.045 - 0.025 * k : 0.034 - 0.022 * k, d = length(q - a - v * k) - wide;
      if (d < near) { near = d; along = a.y + 1.2 * k + float(i) * 0.3; }
      if (i > 2 && i < 8) crown = max(crown, 1.0 - length((q - bough[i].zw) * vec2(1.0, 1.35)) / 0.27);
    }
    vec2 cell = floor(vAt * vec2(38.0, 46.0) + 0.5);
    float one = hash(floor(cell * 0.5)), bunch = smoothstep(0.05, 0.6, crown * (0.3 + 1.3 * noise(p * 8.0 + 7.0))), leaf = step(0.58, bunch * 0.75 + 0.5 * one), beat = 0.5 + 0.5 * sin(vWhat.w * 1.1 + one * 30.0);
    float low = smoothstep(-1.0, -0.55, p.y), wood = step(near, 0.0), halo = floor(smoothstep(0.16, 0.0, near) * 4.0 + 0.5) / 4.0, run = pow(fract(along * 0.55 - vWhat.w * 0.17), 5.0);
    vec3 c = leaf * mix(vec3(0.02, 0.17, 0.09), mix(vColor * 0.62, vec3(0.86, 0.95, 0.42), step(0.86, hash(floor(cell * 0.5) + 3.0))), beat * beat * 0.8);
    c += wood * mix(vec3(0.2, 0.34, 0.14), vec3(0.95, 1.0, 0.6), 0.15 + 0.85 * run) * 0.72 + vColor * halo * (1.0 - wood) * (0.13 + 0.3 * run);
    float a = max(leaf * 0.5, max(wood * 0.62, halo * 0.16)) * low * seen;
    if (a < 0.02) discard;
    gl_FragColor = vec4(c * low * seen, a);
  } else if (kind == 31) {
    // A vine of light, with a leaf at each side by turns
    float here = vWhat.y * 34.0, along = floor(here * 5.0) / 5.0, x = vAt.x - vColor.x * (1.0 - vAt.y * vAt.y), across = floor(x * 6.0 + 0.5) / 6.0;
    float k = fract(along), way = mod(floor(along), 2.0) < 0.5 ? 1.0 : -1.0, leaf = step(abs(across * way - 0.5), 0.46 * sin(k * 3.14159)) * step(0.05, across * way), run = pow(fract(vWhat.y * 2.0 - vWhat.w * 0.36), 5.0);
    bool stem = abs(across) < 0.14;
    if (!stem && leaf < 0.5) discard;
    vec3 c = stem ? mix(vec3(0.55, 0.95, 0.4), vec3(1.0, 1.0, 0.8), run) * (0.75 + 0.6 * run) : mix(vec3(0.1, 0.5, 0.24), vec3(0.5, 0.95, 0.5), k) * (0.8 + 0.7 * run);
    gl_FragColor = vec4(c * seen * 0.95, 0.72 * seen);
  } else if (kind == 30 || kind == 44) {
    vec2 p = floor(vAt * 7.0 + 0.5) / 7.0;
    float wide = 0.62 * sin(clamp(p.y * 0.5 + 0.5, 0.0, 1.0) * 3.14159) * (1.0 - 0.25 * p.y);
    if (abs(p.x) > wide || abs(p.y) > 0.96) discard;
    vec3 c = abs(p.x) < 0.08 ? vec3(0.9, 1.0, 0.66) : p.x < 0.0 ? vColor : vColor * 0.55;
    if (fract(vWhat.y * 13.0) > 0.72) c = c.grb * vec3(1.15, 0.8, 0.6); // one in four has turned to gold
    gl_FragColor = vec4(c * seen, 0.9 * seen);
  } else if (kind == 45) {
    // A head that leans, its stem, and one tail or two heads under the same bar
    vec2 p = floor(vAt * 8.0 + 0.5) / 8.0;
    bool pair = fract(vWhat.y * 7.0) > 0.5;
    vec2 q = p - (pair ? vec2(-0.5, -0.62) : vec2(-0.2, -0.6)), r = p - vec2(0.42, -0.5);
    float on = step(length(vec2(q.x + q.y * 0.35, q.y * 1.35)), 0.34);
    if (pair) on = max(on, max(step(length(vec2(r.x + r.y * 0.35, r.y * 1.35)), 0.34), max(step(abs(p.x - 0.69), 0.08) * step(abs(p.y - 0.15), 0.68), step(abs(p.y - 0.72 - p.x * 0.12), 0.15) * step(abs(p.x - 0.24), 0.52))));
    on = max(on, step(abs(p.x - (pair ? -0.22 : 0.08)), 0.08) * step(abs(p.y - 0.1), 0.72));
    if (!pair) on = max(on, step(abs(p.y - 0.68 + (p.x - 0.08) * 0.9), 0.17) * step(0.0, p.x) * step(p.x, 0.52));
    if (on < 0.5) discard;
    gl_FragColor = vec4(mix(vColor, vec3(1.0), 0.28) * seen, 0.85 * seen);
  } else if (kind == 46) {
    // The petal of a rose, darker where it was held
    vec2 p = floor(vAt * 6.0 + 0.5) / 6.0;
    if (length(vec2(p.x * 1.15, p.y + 0.35 * abs(p.x))) > 0.86) discard;
    gl_FragColor = vec4(mix(vColor * 0.5, mix(vColor, vec3(1.0), 0.15), smoothstep(-0.9, 0.5, p.y)) * seen, 0.92 * seen);
  } else if (kind == 47) {
    vec2 p = floor(vAt * 9.0 + 0.5) / 9.0;
    float bow = p.x - 0.22 * (1.0 - p.y * p.y), wide = 0.34 * sin(clamp(p.y * 0.5 + 0.62, 0.0, 1.0) * 3.14159);
    if (abs(bow) > wide || abs(p.y) > 0.97 || fract(p.y * 2.3 + bow * 1.4 + vWhat.y) < 0.1) discard;
    gl_FragColor = vec4((abs(bow) < 0.07 ? vColor : vec3(1.0, 0.99, 0.95)) * seen, 0.9 * seen);
  } else if (kind == 32) {
    vec2 p = floor(vAt * 7.0 + 0.5) / 7.0;
    float r = length(p), core = step(r, 0.3), halo = floor(max(0.0, 1.0 - r) * 5.0) / 5.0 * 0.5;
    if (r > 0.95) discard;
    gl_FragColor = vec4((core > 0.5 ? mix(vColor, vec3(1.0), 0.6) : vColor * halo) * seen, max(core * 0.8, halo * 0.15) * seen);
  } else if (kind == 33) {
    // A stem with its leaves in pairs, shorter towards the point
    vec2 p = vec2(floor(vAt.x * 11.0 + 0.5) / 11.0, floor((vAt.y * 0.5 + 0.5) * 20.0) / 20.0);
    float stem = step(abs(p.x), 0.06), pair = step(abs(fract((p.y - abs(p.x) * 0.3) * 6.0) - 0.5), 0.24) * step(abs(p.x), 0.9 * sin(clamp(1.0 - p.y, 0.0, 1.0) * 2.2) + 0.02);
    if (max(stem, pair) < 0.5 || p.y > 0.98) discard;
    vec3 c = mix(vec3(0.03, 0.22, 0.1), vColor, 0.2 + 0.8 * p.y) + vec3(0.7, 1.0, 0.5) * pow(fract(p.y * 0.7 - vWhat.w * 0.22 + vWhat.y), 6.0) * 0.7;
    gl_FragColor = vec4(c * 0.9 * seen, 0.85 * seen);
  } else if (kind == 34) {
    float high = vAt.y * 0.5 + 0.5, a = floor((1.0 - abs(vAt.x)) * 4.0 + 0.5) / 4.0 * smoothstep(0.0, 0.2, high) * smoothstep(1.0, 0.7, high) * 0.2 * max(seen, 0.0);
    if (a < 0.01) discard;
    gl_FragColor = vec4(vColor * a, a * 0.1);
  } else if (kind == 40) {
    vec2 p = vec2(floor(vAt.x * 5.0 + 0.5) / 5.0, floor((vAt.y * 0.5 + 0.5) * 10.0) / 10.0);
    float wide = (1.0 - p.y) * (0.6 + 0.7 * noise(vec2(p.y * 3.0 - vWhat.w * 3.4, vWhat.y * 50.0))) * smoothstep(-0.1, 0.18, p.y), in_ = wide - abs(p.x + 0.3 * (noise(vec2(p.y * 2.5 - vWhat.w * 2.2, vWhat.y * 70.0)) - 0.5));
    if (in_ < 0.0) discard;
    vec3 c = in_ > 0.42 ? vec3(1.0, 0.94, 0.66) : in_ > 0.2 ? vec3(1.0, 0.66, 0.18) : vec3(0.92, 0.27, 0.06);
    gl_FragColor = vec4(c * seen * 0.95, 0.6 * seen);
  } else if (kind == 42) {
    // Six arms of snow, each with its twigs, turning slowly
    vec2 p = floor(vAt * 24.0 + 0.5) / 24.0;
    float r = length(p), a = atan(p.y, p.x) + vWhat.w * 0.28, six = 1.0471976;
    a = abs(mod(a + six * 0.5, six) - six * 0.5);
    vec2 q = r * vec2(cos(a), sin(a));
    float arm = step(q.y, 0.035) * step(q.x, 0.94), twig = step(abs(q.y - (q.x - 0.42) * 0.9), 0.035) * step(0.42, q.x) * step(q.x, 0.62) + step(abs(q.y - (q.x - 0.66) * 0.9), 0.03) * step(0.66, q.x) * step(q.x, 0.8), hex = step(abs(q.x - 0.3), 0.03);
    float on = min(1.0, arm + twig + hex) * step(0.16, r), halo = floor(max(0.0, 1.0 - r) * 5.0 + 0.5) / 5.0 * 0.2;
    if (max(on, halo) < 0.02) discard;
    gl_FragColor = vec4(mix(vColor * halo, mix(vColor, vec3(1.0), 0.35) * 0.72, on) * seen, max(on * 0.4, halo * 0.3) * seen);
  } else if (kind == 43) {
    vec2 p = floor(vAt * 6.0 + 0.5) / 6.0;
    float body = (1.0 - dot(p, p)) * (0.55 + 0.9 * noise(p * 2.4 + vWhat.y * 40.0)), a = floor(clamp(body, 0.0, 1.0) * 4.0) / 4.0 * 0.5 * seen;
    if (a < 0.01) discard;
    gl_FragColor = vec4(mix(vec3(0.62, 0.58, 0.56), vec3(1.0, 0.6, 0.25), 0.5 - 0.5 * p.y) * a * 0.8, a);
  } else if (kind == 7 || kind == 16) {
    // A broken line: another at each beat
    float along = floor((vAt.y * 0.5 + 0.5) * 6.0), k = fract((vAt.y * 0.5 + 0.5) * 6.0);
    float a = (hash(vec2(along, vWhat.w)) - 0.5) * 1.3 * step(0.5, along), b = (hash(vec2(along + 1.0, vWhat.w)) - 0.5) * 1.3;
    float off = abs(vAt.x - mix(a, b, k));
    if (off > 0.2) discard;
    gl_FragColor = vec4((off < 0.09 ? mix(vColor, vec3(1.0), 0.65) : vColor * 0.7) * seen, 0.5 * seen);
  } else {
    if ((kind == 4 || kind == 12) && min(abs(vAt.x), abs(vAt.y)) > 0.24) discard;
    if ((kind == 2 || kind == 11 || kind == 27) && abs(vAt.x) + abs(vAt.y) > 1.1) discard;
    gl_FragColor = vec4(vColor * seen * 0.95, seen * 0.45);
  }
}`

/* A mesh of quads (or of flat squares on the floor), one for each of `most` things, with those attributes */
const many = (corners, most, sizes, parameters) => {
  const geometry = new THREE.InstancedBufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(corners), 3))
  geometry.setIndex([0, 1, 2, 0, 2, 3])
  for (const [name, size] of Object.entries(sizes)) geometry.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(most * size), size))
  geometry.instanceCount = 0
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial(parameters))
  mesh.frustumCulled = false
  return mesh
}

/** The grounds of both heroes. */
export class PlotScene {
  constructor(light) {
    this.time = { value: STILL }
    this.right = { value: new THREE.Vector3(1, 0, 0) }
    this.up = { value: new THREE.Vector3(0, 1, 0) }
    this.feet = [new THREE.Vector2(99, 99), new THREE.Vector2(99, 99)] // mine, theirs
    this.hands = { value: SIDES.map(() => new THREE.Vector4()) }
    this.staffs = { value: SIDES.map(() => new THREE.Vector4()) }
    this.armFrom = { value: Array.from({ length: 4 }, () => new THREE.Vector4()) } // mine, theirs; and their shields
    this.armTo = { value: this.armFrom.value.map(() => new THREE.Vector4()) }
    this.armHub = { value: this.armFrom.value.map(() => new THREE.Vector4()) }
    this.mouths = { value: Array.from({ length: 2 * SIGHS }, () => new THREE.Vector4(0, 0, 0, -99)) }
    this.sighs = { value: this.mouths.value.map(() => new THREE.Vector4()) }
    this.auras = { value: SIDES.map(() => new THREE.Vector4(0, 0, 0, 0)) } // nobody is seen until they stand
    this.axes = { value: SIDES.map(() => new THREE.Vector3(0, 1, 0)) }
    this.next = [0, 0] // the one of its breaths that the next takes the place of, by side
    this.of = {} // by side: what is there, and where
    this.group = new THREE.Group()
    this.earth = many([-1, 0, 1, 1, 0, 1, 1, 0, -1, -1, 0, -1], 2, { iPlace: 4, iDark: 3, iMid: 3, iLight: 3, iGlow: 3, iCover: 4, iMore: 4, iGrass: 1 }, {
      vertexShader: EARTH_VERT, fragmentShader: EARTH_FRAG, uniforms: { ...light, uTime: this.time, uFeet: { value: this.feet } }, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
    })
    this.earth.renderOrder = 1
    this.solid = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ vertexShader: SOLID_VERT, fragmentShader: SOLID_FRAG, uniforms: { ...light, uTime: this.time }, side: THREE.DoubleSide }))
    this.solid.frustumCulled = false
    this.solid.renderOrder = 4
    this.air = many([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 2 * (PUFFS + SPARKS + BOLTS + MOONS + 1 + SIGHS * WISPS + ROUND_MOST + AURA_MOST), { iPlace: 4, iKind: 4, iColor: 3 }, {
      vertexShader: AIR_VERT, fragmentShader: AIR_FRAG, uniforms: { uTime: this.time, uRight: this.right, uUp: this.up, uHand: this.hands, uStaff: this.staffs, uArmFrom: this.armFrom, uArmTo: this.armTo, uArmHub: this.armHub, uMouth: this.mouths, uSigh: this.sighs, uAura: this.auras, uAxis: this.axes },
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    })
    this.air.renderOrder = 6
    this.group.add(this.earth, this.solid, this.air)
    this.much = 1
  }

  /**
   * The heroes that are there, each at `placeOf(hero)`: { x, z, scale }; room: how far across their ground may go.
   * One who has fallen leaves the ground as it was.
   */
  set(heroes, placeOf, room = Infinity) {
    let changed = false
    for (const hero of heroes) {
      const { x, z, scale } = placeOf(hero), wide = Math.min(REACH.x * scale, room), key = `${hero.card.portrait}|${hero.skin}|${hero.weapon || ''}|${hero.side}|${x.toFixed(3)}|${z.toFixed(3)}|${scale.toFixed(3)}|${wide.toFixed(3)}`
      if (this.of[hero.side]?.key === key) continue
      this.of[hero.side] = { key, look: plotOf(hero), weapon: lightOf(hero.card, hero.weapon, hero.skin), shield: shieldOf(hero.card, hero.weapon, hero.skin), aura: AURA[hero.skin] || null, spot: { x, z, scale, wide, long: REACH.z * scale } }
      changed = true
    }
    if (changed) this.build()
  }

  build() {
    const color = new THREE.Color(), rgb = (hex) => color.set(hex).toArray()
    const plots = SIDES.map((side, who) => ({ who, ...this.of[side] })).filter(plot => plot.look)
    const put = (mesh, i, values) => { for (const [name, value] of Object.entries(values)) mesh.geometry.getAttribute(name).set([].concat(value), i * mesh.geometry.getAttribute(name).itemSize) }
    plots.forEach(({ look, spot }, i) => put(this.earth, i, {
      iPlace: [spot.x, spot.z, spot.wide, spot.long], iDark: rgb(look.soil[0]), iMid: rgb(look.soil[1]), iLight: rgb(look.soil[2]), iGlow: rgb(look.magic),
      iCover: [...rgb(look.cover[0]), look.cover[1]], iMore: [look.cracks, look.specks, look.rays, look.runes], iGrass: look.grass,
    }))
    this.earth.geometry.instanceCount = plots.length
    // What stands there
    const parts = plots.flatMap(({ look, spot }) => standing(look, spot))
    this.solid.geometry.dispose()
    this.solid.geometry = parts.length ? mergeGeometries(parts) : new THREE.BufferGeometry()
    parts.forEach(part => part.dispose())
    // What is in the air: first what is always seen, then what can be spared, a little of each hero at a time
    const always = [], spare = []
    for (const { who, look, spot, weapon, shield, aura } of plots) {
      const place = [spot.x, spot.z, spot.scale, who]
      const add = (list, kind, own, hex, dim = 1) => list.push({ iPlace: place, iKind: [AIR[kind], own, spot.wide, spot.long], iColor: rgb(hex).map(v => v * dim) })
      const puffs = Math.round(PUFFS * look.mist)
      for (let i = 0; i < puffs; i++) add(i % 2 ? spare : always, 'puff', (i * 0.618034) % 1, look.magic, 0.72)
      add(always, 'orb', 0, look.magic)
      for (let i = 0; i < BOLTS; i++) add(always, 'bolt', (i * 0.618034) % 1, look.magic)
      for (let i = 0; i < SIGHS * WISPS; i++) always.push({ iPlace: place, iKind: [AIR.sigh, (i * 0.618034 + 0.2) % 1, who * SIGHS + (i % SIGHS), 0], iColor: rgb(VAPOUR) })
      for (let i = 0; i < MOONS; i++) add(spare, 'moon', (i + 0.5) / MOONS, look.glow)
      for (let i = 0; i < SPARKS; i++) add(spare, look.air, (i * 0.618034 + 0.13) % 1, i % 3 ? look.magic : look.glow, 0.85)
      for (const [kind, held, more, hex] of aura || []) for (let i = 0; i < held + more; i++) {
        const winds = kind === 'helix' || kind === 'vine'
        const list = i < held ? always : spare, own = winds ? ((i >> 1) + (i < held ? 0 : 0.5)) / (held / 2) % 1 : kind === 'planet' ? i / 3 : kind === 'rune' || kind === 'tongue' || kind === 'fern' ? i / (held + more) : (i * 0.618034 + 0.07) % 1
        add(list, kind, own, kind === 'planet' ? PLANETS[i] : hex)
        list[list.length - 1].iKind[2] = winds ? (i % 2) / 2 : i // which trail, which orbit
      }
      const round = (what, { color, core }, guard) => {
        for (const [kind, held, more] of what) for (let i = 0; i < held + more; i++) {
          const list = i < held ? always : spare
          add(list, kind, kind === 'halo' ? (guard ? 0.5 : i) : (i * 0.618034 + 0.31) % 1, i % 3 === 2 || kind === 'arc' ? core : color)
          list[list.length - 1].iKind[2] = guard
        }
      }
      if (shield) round(GUARD[shield.air], shield, 1)
      else this.armFrom.value[who + 2].w = 0
      if (!weapon) { this.armFrom.value[who].w = 0; continue }
      round(ROUND[weapon.air], weapon, 0)
      if (weapon.rays) { add(always, 'rays', 0, weapon.color); always[always.length - 1].iKind[2] = 0 }
      if (weapon.aurora) { add(always, 'aurora', 0, weapon.color); always[always.length - 1].iKind[2] = 0 }
    }
    spare.sort((a, b) => a.iKind[1] - b.iKind[1])
    ;[...always, ...spare].forEach((one, i) => put(this.air, i, one))
    this.always = always.length
    this.spare = spare.length
    for (const mesh of [this.earth, this.air]) for (const attribute of Object.values(mesh.geometry.attributes)) attribute.needsUpdate = true
    this.setLevel(this.much)
  }

  /** much: how much of what floats is drawn (budget.js, motes). */
  setLevel(much) {
    this.much = much
    this.air.geometry.instanceCount = (this.always || 0) + Math.round((this.spare || 0) * much)
  }

  /** The magic of a hero: hand and staff are { x, y, z }, and orb and bolt how much there is in each (0 to 1). */
  magic(side, hand, orb, staff, bolt) {
    const who = SIDES.indexOf(side)
    this.hands.value[who].set(hand.x, hand.y, hand.z, orb)
    this.staffs.value[who].set(staff.x, staff.y, staff.z, bolt)
  }

  /** Where the giant weapon of a hero is now, { from, to, hub } (miniature.js, blade), and how much of it is seen (0 to 1). */
  wields(side, arm, much) { this.holds(SIDES.indexOf(side), arm, much) }

  /** The same of their shield (miniature.js, guarded). */
  guards(side, arm, much) { this.holds(SIDES.indexOf(side) + 2, arm, much) }

  holds(who, { from, to, hub }, much) {
    this.armFrom.value[who].set(from.x, from.y, from.z, much)
    this.armTo.value[who].set(to.x, to.y, to.z, 0)
    this.armHub.value[who].set(hub.x, hub.y, hub.z, 0)
  }

  /** The hero of that side lets their breath out at that time (seconds): `at` the mouth, that `way` ({ x, y, z } both), as `hard` (0 to 1) as they breathe. */
  breathes(side, { at, way }, hard, time) {
    const who = SIDES.indexOf(side), i = who * SIGHS + this.next[who]
    this.next[who] = (this.next[who] + 1) % SIGHS
    this.mouths.value[i].set(at.x, at.y, at.z, time)
    this.sighs.value[i].set(way.x, way.y, way.z, hard)
  }

  /** Where the hero of that side stands now, on their ground or away from it, how much of them is seen (0 to 1), and a point over their feet in their own body: up, for who leans. */
  stands(side, { x, y = 0, z }, seen = 1, over = null) {
    const who = SIDES.indexOf(side)
    this.feet[who].set(x, z)
    this.auras.value[who].set(x, y, z, seen)
    if (over) this.axes.value[who].set(over.x - x, over.y - y, over.z - z).normalize()
  }

  /** time: in seconds; still: nothing moves. */
  update(time, still, camera) {
    this.time.value = still ? STILL : time
    this.right.value.setFromMatrixColumn(camera.matrixWorld, 0)
    this.up.value.setFromMatrixColumn(camera.matrixWorld, 1)
  }

  dispose() {
    for (const mesh of [this.earth, this.solid, this.air]) { mesh.geometry.dispose(); mesh.material.dispose() }
    this.group.removeFromParent()
  }
}
