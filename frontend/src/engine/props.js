/*
 * The solid things of the hall that are not figures: the altars, the pillars with their torches, the
 * braziers at the ends of the middle line and the base of each unit. Turned shapes (lathes) and boxes
 * put together into one mesh, in the colours of stone, iron and gold, shaded in hard bands like the
 * figures and with a grain of their pixels.
 */
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { ALTAR, BASE } from './layout.js'
import { LIGHT } from './light.js'

/* What a thing is made of: its colour in full light, and how much it shines */
const STUFF = {
  stone: [0.40, 0.355, 0.305, 0], dark: [0.25, 0.225, 0.21, 0], iron: [0.205, 0.2, 0.225, 0.55], gold: [0.72, 0.53, 0.22, 0.8], blood: [0.60, 0.17, 0.13, 0.5], coal: [0.09, 0.075, 0.075, 0],
}

const finish = (g, stuff) => {
  const geometry = g.index ? g.toNonIndexed() : g
  geometry.deleteAttribute('uv')
  const n = geometry.getAttribute('position').count, colors = new Float32Array(n * 4)
  for (let i = 0; i < n; i++) colors.set(STUFF[stuff], i * 4)
  geometry.setAttribute('aStuff', new THREE.BufferAttribute(colors, 4))
  return geometry
}
/** A turned shape: [radius, height] pairs from the bottom up, with flat sides (hard edges). */
const lathe = (profile, stuff, sides = 20) => {
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0001), y)), sides).toNonIndexed()
  g.computeVertexNormals()
  return finish(g, stuff)
}
const box = (w, h, d, stuff) => finish(new THREE.BoxGeometry(w, h, d), stuff)
const at = (g, x, y, z) => g.translate(x, y, z)

/** The altar of a hero: two steps of stone, a line of the side's metal round the top one, and its top cut in wedges. */
function altar(x, z, side) {
  const r = ALTAR.radius, h = ALTAR.height, metal = side === 'mine' ? 'gold' : 'blood'
  const cuts = Array.from({ length: 10 }, (_, k) => {
    const cut = box(r * 0.2, 0.008, 0.018, 'coal')
    cut.translate(r * 0.7, h, 0)
    cut.rotateY(((k + 0.5) / 10) * Math.PI * 2)
    return cut
  })
  return [
    ...cuts,
    lathe([[r * 0.6, h - 0.01], [r * 0.6, h + 0.005], [r * 0.575, h + 0.005], [r * 0.575, h - 0.01]], 'coal', 28),
    lathe([[r * 1.08, 0], [r * 1.08, h * 0.38], [r * 1.02, h * 0.46], [0, h * 0.46]], 'dark', 24),
    lathe([[r * 0.88, h * 0.4], [r * 0.88, h * 0.86], [r * 0.83, h], [0, h]], 'stone', 24),
    lathe([[r * 0.893, h * 0.6], [r * 0.905, h * 0.63], [r * 0.905, h * 0.75], [r * 0.893, h * 0.78]], metal, 24),
  ].map(part => at(part, x, 0, z))
}

/** A pillar against the wall, with an iron bracket for its torch. */
function pillar(x, wall) {
  return [
    at(box(0.86, 0.3, 0.62, 'stone'), x, 0.15, wall + 0.28),
    at(box(0.66, 6, 0.44, 'stone'), x, 3.2, wall + 0.2),
    at(box(0.78, 0.1, 0.54, 'dark'), x, 0.36, wall + 0.24),
    at(box(0.07, 0.07, 0.34, 'iron'), x, 1.34, wall + 0.56),
    at(lathe([[0.03, 0], [0.05, 0.05], [0.055, 0.32], [0.13, 0.42], [0.14, 0.52], [0.1, 0.52]], 'iron', 10), x, 1.14, wall + 0.72),
  ]
}

/** A brazier: an iron bowl of coals on three legs. */
function brazier(x, z) {
  const legs = [0, 1, 2].map(k => {
    const a = (k / 3) * Math.PI * 2 + 0.5
    const leg = box(0.055, 0.62, 0.055, 'iron')
    leg.rotateX(Math.sin(a) * 0.3)
    leg.rotateZ(-Math.cos(a) * 0.3)
    return at(leg, x + Math.cos(a) * 0.17, 0.29, z + Math.sin(a) * 0.17)
  })
  return [
    ...legs,
    at(lathe([[0.06, 0], [0.2, 0.06], [0.3, 0.2], [0.33, 0.3], [0.29, 0.3], [0.25, 0.22]], 'iron', 14), x, 0.5, z),
    at(lathe([[0.27, 0], [0.18, 0.07], [0, 0.1]], 'coal', 12), x, 0.74, z),
  ]
}

const VERT = `
attribute vec4 aStuff;
varying vec4 vStuff;
varying vec3 vWorld;
varying vec3 vNormalW;
void main() {
  vStuff = aStuff;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * world;
}`

/* Hard bands, a checker between them and a grain, in texels of the size of the floor's */
const SOLID = `
float solidHash(vec3 p) { return fract(sin(dot(p, vec3(12.98, 78.23, 37.72))) * 43758.54); }
vec3 solid(vec3 own, float shine, vec3 n, vec3 at) {
  vec3 cell = floor(at * 52.0 + n * 0.01);
  float light = dot(n, nlKeyDir()) * 0.5 + 0.5;
  float grain = solidHash(cell);
  float t = light * 5.2 + (grain > 0.94 ? 0.8 : grain < 0.08 ? -0.8 : 0.0) * (1.0 - shine);
  t = floor(t) + step(mod(cell.x + cell.y + cell.z, 2.0) < 0.5 ? 0.36 : 0.64, fract(t));
  if (shine > 0.0) t += step(0.9, light) * 1.5 - step(light, 0.45) * 0.6;
  vec3 c = own * (0.26 + 0.2 * t);
  return c;
}`

const FRAG = `${LIGHT}${SOLID}
varying vec4 vStuff;
varying vec3 vWorld;
varying vec3 vNormalW;
void main() {
  vec3 n = normalize(vNormalW);
  vec3 c = solid(vStuff.rgb, vStuff.a, n, vWorld);
  c *= mix(NL_COLD, NL_WARM, smoothstep(0.35, 0.7, dot(n, nlKeyDir()) * 0.5 + 0.5));
  c *= mix(0.55, 1.0, smoothstep(0.0, 0.5, vWorld.y));
  c += vStuff.rgb * nlUpTo(nlTorches(vWorld, n), 1.6) * 1.1;
  gl_FragColor = vec4(nlAir(c, vWorld, 0.45), 1.0);
}`

/** Everything still that stands in the hall, in one mesh. where: see arena.js. */
export function hall({ altars, pillars, braziers, wall }, light) {
  const parts = [
    ...altars.flatMap(({ x, z, side }) => altar(x, z, side)),
    ...pillars.flatMap(x => pillar(x, wall)),
    ...braziers.flatMap(({ x, z }) => brazier(x, z)),
  ]
  const geometry = mergeGeometries(parts)
  parts.forEach(g => g.dispose())
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: light }))
  mesh.frustumCulled = false
  return mesh
}
/** Where the flames sit on what hall() makes. */
export const flameOnPillar = (x, wall) => ({ x, y: 1.66, z: wall + 0.72, size: 0.62 })
export const flameOnBrazier = ({ x, z }) => ({ x, y: 0.8, z, size: 0.72 })

/* ── The bases ── */

const BASE_VERT = `
attribute vec3 iPlace;
attribute vec4 iRim; // the colour of its rim; a: 1 when it may act, 0.5 when not yet, 0 when it is done
attribute vec2 iKind; // the pattern of the frame on the rim, how far back its unit steps
varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vLocal;
varying vec4 vRim;
varying vec2 vKind;
void main() {
  vLocal = position;
  vRim = iRim;
  vKind = iKind;
  vWorld = position + iPlace;
  vNormalW = normal;
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
}`
const BASE_FRAG = `${LIGHT}${SOLID}
varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vLocal;
varying vec4 vRim;
varying vec2 vKind;
void main() {
  vec3 n = normalize(vNormalW);
  float r = length(vLocal.xz) / ${BASE.radius.toFixed(3)};
  float turn = atan(vLocal.z, vLocal.x) / 6.28318 + 0.5;
  vec3 own = vec3(${STUFF.dark.slice(0, 3).join(', ')});
  float shine = 0.0;
  bool rim = r > 0.86;
  if (rim) {
    // The colour its owner wears, as enamel on old metal: never as bright as a light
    own = mix(vec3(dot(vRim.rgb, vec3(0.3, 0.59, 0.11))), vRim.rgb, 0.7) * (vRim.a > 0.25 ? 0.62 : 0.4);
    shine = 0.7;
  }
  // The frame's own mark on the rim: studs, rays, spikes, chips, links
  int kind = int(vKind.x + 0.5);
  float step_ = 0.0;
  if (rim && kind == 1) step_ = smoothstep(0.32, 0.2, abs(fract(turn * 16.0) - 0.5));
  else if (rim && kind == 2) step_ = step(abs(fract(turn * 24.0) - 0.5), 0.2);
  else if (rim && kind == 3) step_ = step(abs(fract(turn * 12.0) - 0.5) * 2.0, (r - 0.86) * 7.0);
  else if (rim && kind == 4) step_ = step(0.5, solidHash(vec3(floor(turn * 22.0), 1.0, 2.0)));
  else if (rim && kind == 5) step_ = step(0.5, fract(turn * 18.0));
  vec3 c = solid(own, shine, n, vWorld);
  if (kind > 0 && rim) c *= mix(0.72, 1.45, step_);
  if (!rim) c *= mix(0.45, 1.0, smoothstep(0.3, 0.8, r)); // the dark under the figure's feet
  c *= mix(0.6, 1.0, smoothstep(0.0, ${BASE.height.toFixed(3)}, vWorld.y));
  c += own * nlUpTo(nlTorches(vWorld, n), 1.2) * 0.8;
  c = mix(c, vec3(dot(c, vec3(0.3, 0.59, 0.11))) * vec3(0.42, 0.44, 0.5), vKind.y);
  gl_FragColor = vec4(nlAir(c, vWorld, 0.25), 1.0);
}`

/** The pattern of each ornament of a frame (holograms/themes.js) on the rim. */
const RIM = { rivets: 1, sun: 2, crown: 3, shards: 4, wisps: 5, ember: 4, arc: 5, scan: 2 }

/** The bases of every unit, one draw. set(): [{ x, y, z, color, act, ornament, dim }]. */
export function bases(most, light) {
  const { radius: r, height: h } = BASE
  const profile = [[r * 1.02, 0], [r * 1.02, h * 0.45], [r * 0.97, h * 0.7], [r * 0.97, h * 0.86], [r * 0.93, h], [r * 0.86, h], [r * 0.85, h * 0.9], [0, h * 0.9]]
  const turned = new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(Math.max(x, 0.0001), y)), 28).toNonIndexed()
  turned.computeVertexNormals()
  const geometry = new THREE.InstancedBufferGeometry()
  geometry.setAttribute('position', turned.getAttribute('position'))
  geometry.setAttribute('normal', turned.getAttribute('normal'))
  const place = new THREE.InstancedBufferAttribute(new Float32Array(most * 3), 3), rim = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4)
  const kind = new THREE.InstancedBufferAttribute(new Float32Array(most * 2), 2)
  geometry.setAttribute('iPlace', place)
  geometry.setAttribute('iRim', rim)
  geometry.setAttribute('iKind', kind)
  geometry.instanceCount = 0
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ vertexShader: BASE_VERT, fragmentShader: BASE_FRAG, uniforms: light }))
  mesh.frustumCulled = false
  const color = new THREE.Color()
  mesh.userData.set = (list) => {
    geometry.instanceCount = Math.min(list.length, most)
    list.slice(0, most).forEach((b, i) => {
      place.setXYZ(i, b.x, b.y, b.z)
      color.set(b.color)
      rim.setXYZW(i, color.r, color.g, color.b, b.act)
      kind.setXY(i, RIM[b.ornament] || 0, b.dim || 0)
    })
    for (const attribute of [place, rim, kind]) attribute.needsUpdate = true
  }
  return mesh
}
