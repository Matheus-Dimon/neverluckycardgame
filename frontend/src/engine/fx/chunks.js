/*
 * What breaks: chips of stone, bone, wood or ice, solid and lit like everything else in the hall. Each
 * is one small rock of eight faces, stretched into its own shape, that tumbles, falls on the real
 * floor, bounces twice and is gone a little later. As with the particles, all of it is worked out in
 * the shader from its age.
 */
import * as THREE from 'three'
import { LIGHT } from '../light.js'
import { FALL, UPRIGHT } from './particles.js'

const STRIDE = 24
/* How long, high and wide each kind is, for its size */
const FORM = { shard: [0.95, 0.75, 0.8], shard2: [1.1, 0.5, 0.75], crystal: [0.42, 1.35, 0.42], splinter: [0.2, 1.5, 0.24] }
/** Whether that drawing of a particle is of something solid. */
export const isSolid = (sprite) => sprite in FORM

const VERT = `
attribute vec4 iFrom; // where it is born; how much of the world a px takes there
attribute vec4 iWay; // px/s to the right, down and toward the player; gravity
attribute vec4 iLife; // birth, life, size in px, how many px the floor is under it
attribute vec4 iForm; // how long, high and wide it is; how fast it turns
attribute vec4 iAxis; // about what, and from which angle
attribute vec4 iTint; // its colour; how much light of its own it gives
uniform float uNow;
varying vec3 vColor, vFacing, vAt;
varying float vGlow;
${FALL}
vec3 turned(vec3 v, vec3 axis, float a) { float c = cos(a); return v * c + cross(axis, v) * sin(a) + axis * dot(axis, v) * (1.0 - c); }
void main() {
  float age = uNow - iLife.x;
  vColor = iTint.rgb; vGlow = iTint.a; vFacing = vec3(0.0, 1.0, 0.0); vAt = iFrom.xyz;
  if (age < 0.0 || age >= iLife.y) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vec4 fall = nlFall(age, iWay.y, iWay.w, iLife.w);
  float angle = iAxis.w + iForm.w * fall.x, size = iLife.z * (1.0 - smoothstep(0.72, 1.0, age / iLife.y));
  vFacing = normalize(turned(normal / iForm.xyz, iAxis.xyz, angle));
  vAt = iFrom.xyz + (vec3(iWay.x * fall.x, -fall.y * ${UPRIGHT.toFixed(2)}, iWay.z * fall.x) + turned(position * iForm.xyz * size, iAxis.xyz, angle)) * iFrom.w;
  gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
}`
const FRAG = `
${LIGHT}
varying vec3 vColor, vFacing, vAt;
varying float vGlow;
void main() {
  float light = floor(clamp(dot(vFacing, nlKeyDir()) * 0.5 + 0.5, 0.0, 1.0) * 5.0 + 0.5) / 5.0; // a face, a tone
  vec3 c = vColor * mix(NL_COLD, NL_WARM, light) * (0.42 + 0.85 * light);
  c = nlAir(c + vColor * nlUpTo(nlTorches(vAt, vFacing), 1.2) * 0.8, vAt, 0.22);
  gl_FragColor = vec4(mix(c, vColor * 1.25, vGlow), 1.0);
}`

/** A rock of eight faces, none like another. */
function rock() {
  const [right, left, top, foot, front, back] = [[0.5, 0.06, -0.08], [-0.46, -0.1, 0.05], [0.07, 0.5, 0.06], [-0.05, -0.47, -0.04], [0.1, -0.04, 0.5], [-0.08, 0.1, -0.46]]
  const points = []
  for (const across of [right, left]) for (const up of [top, foot]) for (const along of [front, back]) {
    const outward = (across === right) === (up === top) === (along === front)
    points.push(...across, ...(outward ? [...up, ...along] : [...along, ...up]))
  }
  const geometry = new THREE.InstancedBufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(points), 3))
  geometry.computeVertexNormals()
  return geometry
}

/** light: the hall's (light.js); uNow: their clock, in seconds. */
export const chunkMaterial = (light) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uNow: { value: 0 }, ...light } })

export class Chunks {
  constructor(most, material) {
    this.most = most
    this.until = new Float64Array(most)
    this.top = 0
    this.next = 0
    this.changed = false
    this.buffer = new THREE.InstancedInterleavedBuffer(new Float32Array(most * STRIDE), STRIDE).setUsage(THREE.DynamicDrawUsage)
    const geometry = rock()
    ;['iFrom', 'iWay', 'iLife', 'iForm', 'iAxis', 'iTint'].forEach((name, i) => geometry.setAttribute(name, new THREE.InterleavedBufferAttribute(this.buffer, 4, i * 4)))
    geometry.instanceCount = 0
    this.mesh = new THREE.Mesh(geometry, material)
    this.mesh.frustumCulled = false
    this.mesh.visible = false
    this.mesh.renderOrder = 5.5
  }

  /** at, per, under, toward: as in Pool.add. color: [r, g, b], 0 to 1; glow: 0 to 1, how much it shines by itself. */
  add(now, at, per, { vx = 0, vy = 0, g = 1400, delay = 0, life = 0.7, size = 10, spin = 6, sprite = 'shard' }, { under = 2, toward = 0, color, glow = 0 }) {
    let i = this.next
    while (i < this.most && this.until[i] > now) i++
    this.next = Math.min(i + 1, this.most)
    if (i >= this.most) return false
    const [long, high, wide] = FORM[sprite] || FORM.shard, own = () => 0.75 + Math.random() * 0.5
    const lean = Math.random() * 2 - 1, round = Math.random() * Math.PI * 2, flat = Math.sqrt(1 - lean * lean)
    this.buffer.array.set([
      at.x, at.y, at.z, per, vx, vy, toward, g, now + delay, life, size, Math.max(1, under - size * 0.3),
      long * own(), high * own(), wide * own(), spin, Math.cos(round) * flat, lean, Math.sin(round) * flat, Math.random() * 6.28, ...color, glow,
    ], i * STRIDE)
    this.until[i] = now + delay + life
    this.top = Math.max(this.top, i + 1)
    this.changed = true
    return true
  }

  step(now) {
    this.mesh.material.uniforms.uNow.value = now
    this.next = 0
    while (this.top > 0 && this.until[this.top - 1] <= now) this.top--
    this.mesh.geometry.instanceCount = this.top
    this.mesh.visible = this.top > 0
    if (this.changed && this.top) {
      this.buffer.clearUpdateRanges()
      this.buffer.addUpdateRange(0, this.top * STRIDE)
      this.buffer.needsUpdate = true
    }
    this.changed = false
  }

  clear() {
    this.until.fill(0)
    this.top = this.next = 0
  }

  dispose() {
    this.mesh.removeFromParent()
    this.mesh.geometry.dispose()
  }
}
