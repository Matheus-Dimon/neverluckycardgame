/*
 * What guards a unit or holds it, told from afar by its shape and not only by its colour: a cut stone
 * round who cannot be touched yet (the diamond of the ward's own sign), a dome of brass with its rim
 * over who has a shield, and spikes of ice at the feet of who is frozen. The first two are glass, drawn
 * after the figures; the numbers go over all of it. One draw for each kind, and none when nobody has it.
 */
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { BASE, LEAN } from './layout.js'
import { LIGHT } from './light.js'

const WIDE = 0.47 // so that it never gets to the unit beside it
const OVER = 0.2 // how far over the figure's head it closes

const VERT = `
attribute vec4 iPlace; // x, y, z of its feet, how tall it is
attribute vec3 aEdge;
uniform vec2 uLean; // cosine, sine: it leans back with its figure
varying vec3 vEdge;
varying vec3 vWorld;
varying vec3 vN;
vec3 leant(vec3 p) { return vec3(p.x, p.y * uLean.x + p.z * uLean.y, p.z * uLean.x - p.y * uLean.y); }
void main() {
  vEdge = aEdge;
  vec3 p = leant(vec3(position.x, position.y * iPlace.w, position.z));
  vWorld = p + iPlace.xyz;
  vN = normalize(leant(normal));
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
}`

/* Glass: each facet of one tone, the edges bright */
const GLASS = `
uniform vec3 uColor;
uniform float uTime, uRatio;
varying vec3 vEdge;
varying vec3 vWorld;
varying vec3 vN;
/* How far from an edge, in CSS px */
float off(float d) { return d / max(fwidth(d) * uRatio, 0.00001); }
void main() {
  vec3 n = normalize(vN), eye = normalize(cameraPosition - vWorld);
  float turned = 1.0 - abs(dot(n, eye));
  float line = 1.0 - smoothstep(0.7, 1.3, min(off(vEdge.x), min(off(vEdge.y), off(vEdge.z))));
  // Clear in front, where the figure is seen through it, and deeper at the sides
  float much = floor((0.04 + 0.42 * turned * turned) * 12.0 + 0.5) / 12.0;
  float a = max(much, line * 0.92) * (0.94 + 0.06 * sin(uTime * 1.7));
  gl_FragColor = vec4(uColor * (0.7 + 0.35 * line), a);
}`

const ICE = `${LIGHT}
varying vec3 vEdge;
varying vec3 vWorld;
varying vec3 vN;
void main() {
  float light = dot(normalize(vN), nlKeyDir()) * 0.5 + 0.5 + vEdge.y * 0.22;
  vec3 c = light > 0.92 ? vec3(0.93, 0.98, 1.0) : light > 0.7 ? vec3(0.66, 0.85, 0.97) : light > 0.45 ? vec3(0.40, 0.64, 0.85) : vec3(0.22, 0.40, 0.62);
  gl_FragColor = vec4(nlAir(c + c * nlUpTo(nlTorches(vWorld, vN), 0.8) * 0.3, vWorld, 0.2), 1.0);
}`

/** A diamond on its point, 1 tall. */
function stone() {
  const g = new THREE.OctahedronGeometry(1), p = g.getAttribute('position')
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * WIDE, p.getY(i) * 0.5 + 0.5, p.getZ(i) * WIDE * 0.8)
  g.computeVertexNormals()
  g.setAttribute('aEdge', new THREE.BufferAttribute(new Float32Array(Array.from({ length: p.count }, (_, i) => [i % 3 === 0 ? 1 : 0, i % 3 === 1 ? 1 : 0, i % 3 === 2 ? 1 : 0]).flat()), 3))
  return g
}

/** A dome over the whole figure: its rim on the floor, and four ribs. */
function dome() {
  const g = new THREE.SphereGeometry(1, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed(), p = g.getAttribute('position'), uv = g.getAttribute('uv')
  const edge = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) {
    const up = p.getY(i)
    // How far from the nearest rib, from the rim on the floor, and from the ring over it
    const rib = Math.abs(((uv.getX(i) * 6 + 0.25) % 1) - 0.5) * 2
    edge.set([rib, up, Math.abs(up - 0.13)], i * 3)
    p.setXYZ(i, p.getX(i) * WIDE, up, p.getZ(i) * WIDE)
  }
  g.computeVertexNormals()
  g.setAttribute('aEdge', new THREE.BufferAttribute(edge, 3))
  return g
}

/** Spikes round the base, most of them to its sides: what is in front leaves the numbers room. */
function ice() {
  const spikes = [[-2.5, 0.30, 0.11], [-2.05, 0.44, 0.13], [-1.62, 0.24, 0.1], [-0.55, 0.2, 0.09], [0.5, 0.17, 0.09], [1.5, 0.3, 0.11], [1.95, 0.46, 0.13], [2.4, 0.28, 0.11], [3.05, 0.36, 0.12]]
  return mergeGeometries(spikes.map(([turn, tall, wide], i) => {
    const g = new THREE.ConeGeometry(wide, tall, 4).toNonIndexed()
    g.computeVertexNormals()
    const p = g.getAttribute('position'), up = new Float32Array(p.count * 3)
    for (let k = 0; k < p.count; k++) up[k * 3 + 1] = p.getY(k) / tall + 0.5
    g.setAttribute('aEdge', new THREE.BufferAttribute(up, 3))
    g.rotateY(i * 0.7)
    g.translate(0, tall / 2 - 0.03, 0)
    g.rotateX(0.34) // out, away from the middle
    g.translate(0, 0, BASE.radius * 0.9)
    return g.rotateY(turn)
  }))
}

/* over: it is as tall as its figure, and a little more */
const kind = (shape, material, most, order, over) => {
  const geometry = new THREE.InstancedBufferGeometry()
  for (const name of ['position', 'normal', 'aEdge']) geometry.setAttribute(name, shape.getAttribute(name))
  const place = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4)
  geometry.setAttribute('iPlace', place)
  geometry.instanceCount = 0
  const mesh = new THREE.Mesh(geometry, material)
  mesh.frustumCulled = false
  mesh.visible = false
  mesh.renderOrder = order
  mesh.userData.set = (list) => {
    mesh.visible = list.length > 0
    geometry.instanceCount = Math.min(most, list.length)
    list.slice(0, most).forEach(({ x, y, z, tall }, i) => place.setXYZW(i, x, y, z, over ? tall + OVER : 1))
    place.needsUpdate = true
  }
  return mesh
}

/** Of every unit. set({ immune, shielded, frozen }): lists of { x, y, z, tall }, where the feet of each one are and how tall it is. */
export function wards(most, light) {
  const time = { value: 0 }, ratio = { value: 1 }, lean = { value: new THREE.Vector2(Math.cos(LEAN), Math.sin(LEAN)) }, flat = { value: new THREE.Vector2(1, 0) }
  const glass = (color) => new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: GLASS, uniforms: { uColor: { value: new THREE.Color(color) }, uTime: time, uRatio: ratio, uLean: lean },
    transparent: true, depthWrite: false,
  })
  const kinds = {
    immune: kind(stone(), glass('#f6ead0'), most, 6, true),
    shielded: kind(dome(), glass('#e0a63c'), most, 6, true),
    frozen: kind(ice(), new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: ICE, uniforms: { ...light, uLean: flat } }), most, 4, false),
  }
  const group = new THREE.Group()
  group.add(...Object.values(kinds))
  group.userData.time = time
  group.userData.ratio = ratio // real pixels per CSS px
  group.userData.set = (lists) => { for (const [name, mesh] of Object.entries(kinds)) mesh.userData.set(lists[name] || []) }
  group.userData.dispose = () => { for (const mesh of Object.values(kinds)) { mesh.geometry.dispose(); mesh.material.dispose() } }
  return group
}
