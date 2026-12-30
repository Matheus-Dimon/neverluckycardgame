/*
 * The particles of the scene: instanced quads whose place is worked out in the vertex shader from
 * their age, as in the 2D engine (vfx/shaders.js, the same numbers, in px), so that nothing is stepped
 * per frame. Each one is born at a point of the scene, where a px takes `per` of the world, and moves
 * on the plane that faces the camera; what falls to the floor falls upright and bounces on it, and what
 * lies on the floor is a true mark on it. Fixed pools: nothing is allocated per particle.
 */
import * as THREE from 'three'
import { CELL, COLS, ROWS, SPRITE, atlasSteps, noisePixels, rampPixels, rampRow } from '../../vfx/textures.js'

const STRIDE = 32
/** What is seen upright from above looks shorter by the camera's tilt: this gives it back its height. */
export const UPRIGHT = 1.44

/*
 * A fall onto a floor `under` px below, with two bounces and then at rest, `age` seconds after leaving
 * at v0 px/s down: how many seconds of its way along it has gone (x), how far down it is (y), its speed
 * down (z) and how much of its speed along is left (w: none at rest).
 */
export const FALL = `
vec4 nlFall(float age, float v0, float g, float under) {
  g = max(g, 1.0);
  float t1 = (-v0 + sqrt(max(v0 * v0 + 2.0 * g * under, 0.0))) / g;
  if (age < t1) return vec4(age, v0 * age + 0.5 * g * age * age, v0 + g * age, 1.0);
  float v1 = -(v0 + g * t1) * 0.42, a1 = age - t1, t2 = -2.0 * v1 / g;
  if (a1 < t2) return vec4(t1 + 0.55 * a1, under + v1 * a1 + 0.5 * g * a1 * a1, v1 + g * a1, 0.55);
  float v2 = v1 * 0.42, a2 = a1 - t2, t3 = -2.0 * v2 / g, r = min(a2, t3);
  return vec4(t1 + 0.55 * t2 + 0.25 * r, under + v2 * r + 0.5 * g * r * r, a2 < t3 ? v2 + g * a2 : 0.0, a2 < t3 ? 0.25 : 0.0);
}`

/* What rises straight up the page leans back in the hall, as the camera sees it: high enough it would go into the wall. It stays before it. */
const BEFORE = `
uniform float uWall; // where the wall is
vec3 nlBefore(vec3 at) { return at.z < uWall ? at + (cameraPosition - at) * ((uWall - at.z) / (cameraPosition.z - at.z)) : at; }`

const VERT = `
attribute vec4 iFrom; // where it is born; how much of the world a px takes there
attribute vec4 iWay; // px/s to the right, down and toward the player; 1: it lies on the floor
attribute vec4 iLife; // birth, life, size at birth, size at death
attribute vec4 iForce; // drag, gravity, turbulence, its frequency
attribute vec4 iShape; // sprite, ramp row, stretch, spin
attribute vec4 iLook; // alpha, additive, erosion, seed
attribute vec4 iTint; // ramp u at birth, at death, rotation; how many px the floor is under it (0: it has none)
attribute vec4 iMore; // swirl, twinkle, aspect, fade in
uniform float uNow, uNear;
uniform vec3 uUp, uBack;
varying vec2 vUv;
varying vec3 vLook;
varying vec2 vRamp;
${FALL}
${BEFORE}
void main() {
  float age = uNow - iLife.x;
  if (age < 0.0 || age >= iLife.y) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vUv = vec2(0.0); vLook = vec3(0.0); vRamp = vec2(0.0);
    return;
  }
  float t = age / iLife.y, g = iForce.y, under = iTint.w, moving = 1.0, run;
  vec2 v0 = iWay.xy, p, v;
  if (under > 0.0) {
    vec4 fall = nlFall(age, v0.y, g, under);
    run = fall.x;
    p = vec2(v0.x * run, fall.y);
    v = vec2(v0.x * fall.w, fall.z);
    moving = step(0.01, fall.w);
  } else {
    float k = max(iForce.x, 0.001), e = exp(-k * age);
    vec2 end = vec2(0.0, g / k);
    run = (1.0 - e) / k;
    p = end * age + (v0 - end) * run;
    v = end + (v0 - end) * e;
  }
  if (iMore.x != 0.0) {
    float a = iMore.x * age, c = cos(a), s = sin(a);
    mat2 turn = mat2(c, s, -s, c);
    p = turn * p;
    v = turn * v;
  }
  if (iForce.z != 0.0) {
    vec2 q = (p + vec2(iFrom.x, -iFrom.y) / iFrom.w) * iForce.w;
    float s = iLook.w * 6.2831853, clock = uNow * 1.4;
    float a = s + clock, b = s * 1.7 - clock * 0.8, w = 2.1 * q.x - 1.7 * q.y + s * 2.9 + clock * 1.6;
    p += vec2(sin(q.x + a) * cos(q.y + b) - 0.85 * cos(w), -cos(q.x + a) * sin(q.y + b) - 1.05 * cos(w)) * iForce.z * smoothstep(0.0, 0.45, t);
  }
  bool lies = iWay.w > 0.5;
  float size = mix(iLife.z, iLife.w, 1.0 - (1.0 - t) * (1.0 - t));
  vec2 scale = vec2(size, size * abs(iMore.z));
  float angle = iTint.z + iShape.w * (moving > 0.5 ? age : 0.0);
  if (iShape.z > 0.0) {
    float speed = length(v);
    if (speed > 2.0) angle = atan(v.y, v.x);
    scale.x *= 1.0 + speed * iShape.z * 0.001;
  }
  vec2 corner = position.xy * scale;
  float c = cos(angle), s = sin(angle);
  corner = vec2(c * corner.x - s * corner.y, s * corner.x + c * corner.y);
  vec3 at;
  if (lies) at = vec3(p.x + corner.x, -p.y * ${UPRIGHT.toFixed(2)}, corner.y); // flat, even if it rises
  else at = vec3(corner.x, 0.0, 0.0) - uUp * corner.y + (under > 0.0 ? vec3(p.x, -p.y * ${UPRIGHT.toFixed(2)}, 0.0) : vec3(p.x, 0.0, 0.0) - uUp * p.y);
  at.z += iWay.z * run;
  at = iFrom.xyz + at * iFrom.w;
  gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
  // Drawn as if a little nearer: round what it is on, not cut by it nor by the floor
  vec4 near = projectionMatrix * viewMatrix * vec4(nlBefore(at + uBack * (lies ? 0.14 : uNear)), 1.0);
  gl_Position.z = near.z / near.w * gl_Position.w;

  float sprite = floor(iShape.x + 0.5);
  vUv = (vec2(mod(sprite, ${COLS}.0), floor(sprite / ${COLS}.0)) + position.xy * 0.97 + 0.5) / vec2(${COLS}.0, ${ROWS}.0);
  float alpha = iLook.x * (iMore.w > 0.0 ? min(1.0, t / iMore.w) : 1.0) * (1.0 - smoothstep(0.62, 1.0, t));
  if (iMore.y > 0.0) alpha *= 0.62 + 0.38 * sin(age * iMore.y + iLook.w * 40.0);
  vLook = vec3(alpha, iLook.y, iLook.z * t);
  vRamp = vec2(mix(iTint.x, iTint.y, t), iShape.y);
}`

const FRAG = `
uniform sampler2D uAtlas, uRamps;
varying vec2 vUv;
varying vec3 vLook;
varying vec2 vRamp;
void main() {
  vec4 tex = texture2D(uAtlas, vUv);
  float a = tex.a;
  // Eaten from its faint edges, unevenly
  if (vLook.z > 0.0) a = clamp((a - vLook.z * (0.3 + 1.35 * tex.g)) / max(0.22, 1.0 - vLook.z), 0.0, 1.0);
  a *= vLook.x;
  // Premultiplied: an additive one adds its light and covers nothing
  gl_FragColor = vec4(texture2D(uRamps, vRamp).rgb * tex.r * a, a * (1.0 - vLook.y));
}`

const ribbonVert = `
attribute vec4 aAlong; // along, across (-1 to 1), ramp u, alpha
attribute vec4 aStyle; // ramp row, additive, erosion, offset of the noise
uniform float uNear;
uniform vec3 uBack;
varying vec4 vAlong;
varying vec4 vStyle;
${BEFORE}
void main() {
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  vec4 near = projectionMatrix * viewMatrix * vec4(nlBefore(position + uBack * uNear), 1.0);
  gl_Position.z = near.z / near.w * gl_Position.w;
  vAlong = aAlong;
  vStyle = aStyle;
}`
const ribbonFrag = `
uniform sampler2D uRamps, uNoise;
varying vec4 vAlong;
varying vec4 vStyle;
void main() {
  float core = clamp(1.0 - vAlong.y * vAlong.y, 0.0, 1.0);
  float n = texture2D(uNoise, vec2(vAlong.x * 1.7 + vStyle.w, vAlong.y * 0.22 + vStyle.w * 0.37)).r;
  float a = core * core;
  a = clamp((a * (0.55 + 0.95 * n) - vStyle.z) / max(0.2, 1.0 - vStyle.z), 0.0, 1.0) * vAlong.w;
  // Hot along the middle, cooler at the edges
  gl_FragColor = vec4(texture2D(uRamps, vec2(vAlong.z + (1.0 - core) * 0.45, vStyle.x)).rgb * a, a * (1.0 - vStyle.y));
}`

/** Light is added and matter covers, in the same draw: the colours come multiplied by their alpha. */
export const PREMULTIPLIED = {
  transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
}

const picture = ({ data, width, height }, wrap = THREE.ClampToEdgeWrapping) => {
  const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat)
  texture.magFilter = texture.minFilter = THREE.LinearFilter
  texture.wrapS = texture.wrapT = wrap
  texture.needsUpdate = true
  return texture
}

/** The drawings the particles are cut from, their colours and the noise that eats them; made in code (vfx/textures.js). */
export class Drawings {
  constructor() {
    this.ramps = picture(rampPixels())
    this.noise = picture(noisePixels(), THREE.RepeatWrapping)
    this.atlas = picture({ data: new Uint8Array(CELL * COLS * CELL * ROWS * 4), width: CELL * COLS, height: CELL * ROWS })
    this.atlas.generateMipmaps = true
    this.atlas.minFilter = THREE.LinearMipmapLinearFilter
    this.ready = false
    this.colors = this.ramps.image
  }

  /** A few milliseconds at a time: all at once it would hold the page. */
  async paint() {
    const steps = atlasSteps(this.atlas.image.data)
    for (let done = false; !done && !this.gone;) {
      const until = performance.now() + 6
      while (!done && performance.now() < until) done = steps.next().done
      if (!done) await new Promise(next => setTimeout(next, 0))
    }
    if (this.gone) return
    this.atlas.needsUpdate = true
    this.ready = true
  }

  /** The colour of a ramp at u, from 0 to 1 each. */
  color(ramp, u) {
    const { data, width, height } = this.colors
    const i = (Math.floor(rampRow(ramp) * height) * width + Math.round(Math.max(0, Math.min(1, u)) * (width - 1))) * 4
    return [data[i] / 255, data[i + 1] / 255, data[i + 2] / 255]
  }

  dispose() {
    this.gone = true
    for (const texture of [this.ramps, this.noise, this.atlas]) texture.dispose()
  }
}

/** What both kinds draw with, shared by all of them. near: how much nearer than their place they are drawn. */
export const drawingUniforms = (drawings) => ({
  uNow: { value: 0 }, uUp: { value: new THREE.Vector3(0, 1, 0) }, uBack: { value: new THREE.Vector3(0, 0, 1) }, uNear: { value: 0.6 }, uWall: { value: -100 },
  uAtlas: { value: drawings.atlas }, uRamps: { value: drawings.ramps }, uNoise: { value: drawings.noise },
})
export const particleMaterial = (uniforms) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms, ...PREMULTIPLIED })
export const ribbonMaterial = (uniforms) => new THREE.ShaderMaterial({ vertexShader: ribbonVert, fragmentShader: ribbonFrag, uniforms, ...PREMULTIPLIED })

/** Only what changed goes up to the GPU. */
const send = (buffer, from, count) => {
  buffer.clearUpdateRanges()
  buffer.addUpdateRange(from, count)
  buffer.needsUpdate = true
}

export class Pool {
  constructor(most, material, order) {
    this.most = most
    this.until = new Float64Array(most) // when each slot is free again
    this.top = 0 // slots in use: what is drawn
    this.next = 0
    this.low = most // the slots written since the last frame
    this.high = -1
    this.buffer = new THREE.InstancedInterleavedBuffer(new Float32Array(most * STRIDE), STRIDE).setUsage(THREE.DynamicDrawUsage)
    const geometry = new THREE.InstancedBufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3))
    geometry.setIndex([0, 1, 2, 0, 2, 3])
    ;['iFrom', 'iWay', 'iLife', 'iForce', 'iShape', 'iLook', 'iTint', 'iMore'].forEach((name, i) => geometry.setAttribute(name, new THREE.InterleavedBufferAttribute(this.buffer, 4, i * 4)))
    geometry.instanceCount = 0
    this.mesh = new THREE.Mesh(geometry, material)
    this.mesh.frustumCulled = false
    this.mesh.visible = false
    this.mesh.renderOrder = order
  }

  /** at: { x, y, z } of the scene; per: how much of it a px takes there; under: px to the floor (0: none); toward: px/s to the player. */
  add(now, at, per, seed, { vx = 0, vy = 0, delay = 0, life = 0.5, size = 16, end = size, drag = 0, g = 0, turb = 0, freq = 0.03,
    sprite = 'glow', ramp = 'white', stretch = 0, spin = 0, rot = seed * Math.PI * 2, alpha = 1, add = 1, erode = 0, u0 = 0, u1 = u0, swirl = 0, twinkle = 0, aspect = 1, fade = 0.05 },
  { under = 0, toward = 0, lies = false } = {}) {
    let i = this.next
    while (i < this.most && this.until[i] > now) i++
    this.next = Math.min(i + 1, this.most)
    if (i >= this.most) return false
    const birth = now + delay
    this.buffer.array.set([
      at.x, at.y, at.z, per, vx, vy, toward, lies ? 1 : 0, birth, life, size, end, drag, g, turb, freq,
      SPRITE[sprite] ?? 0, rampRow(ramp), stretch, spin, alpha, add, erode, seed, u0, u1, rot, under, swirl, twinkle, aspect, fade,
    ], i * STRIDE)
    this.until[i] = birth + life
    this.top = Math.max(this.top, i + 1)
    this.low = Math.min(this.low, i)
    this.high = Math.max(this.high, i)
    return true
  }

  step(now) {
    this.next = 0
    while (this.top > 0 && this.until[this.top - 1] <= now) this.top--
    this.mesh.geometry.instanceCount = this.top
    this.mesh.visible = this.top > 0
    if (this.high >= 0) send(this.buffer, this.low * STRIDE, (this.high - this.low + 1) * STRIDE)
    this.low = this.most
    this.high = -1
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

const RIBBON = 11
const EDGE = 0.84 // how far along a blade its light is hottest
/** The ribbons of one frame (blades, wakes, bolts, pillars of light), written as triangles that face the camera. */
export class Strips {
  constructor(room, material, order) {
    this.room = room
    this.count = 0
    this.drawn = 0
    this.style = { row: 0, add: 1, erode: 0, seed: 0 }
    this.buffer = new THREE.InterleavedBuffer(new Float32Array(room * RIBBON), RIBBON).setUsage(THREE.DynamicDrawUsage)
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.InterleavedBufferAttribute(this.buffer, 3, 0))
    geometry.setAttribute('aAlong', new THREE.InterleavedBufferAttribute(this.buffer, 4, 3))
    geometry.setAttribute('aStyle', new THREE.InterleavedBufferAttribute(this.buffer, 4, 7))
    geometry.setDrawRange(0, 0)
    this.mesh = new THREE.Mesh(geometry, material)
    this.mesh.frustumCulled = false
    this.mesh.visible = false
    this.mesh.renderOrder = order
    this.spot = null // where the one being drawn is (fx/index.js)
    this.point = new THREE.Vector3()
  }

  vertex(x, y, s, side, u, a) {
    const { spot, point } = this
    this.corner(spot.lens.lift(x, y, spot.at(x, y), point) || point, s, side, u, a)
  }

  /** One corner, at a point of the hall. */
  corner(point, s, side, u, a) {
    const { style } = this, d = this.buffer.array, i = this.count++ * RIBBON
    d[i] = point.x; d[i + 1] = point.y; d[i + 2] = point.z
    d[i + 3] = s; d[i + 4] = side; d[i + 5] = u; d[i + 6] = a
    d[i + 7] = style.row; d[i + 8] = style.add; d[i + 9] = style.erode; d[i + 10] = style.seed
  }

  /** As in vfx/engine.js: through points { x, y, w: width, s: along, u: ramp, a: alpha }, in the page's px. */
  strip(points, { ramp = 'white', add = 1, erode = 0, seed = 0 } = {}, n = points.length) {
    if (n < 2 || this.count + (n - 1) * 6 > this.room || !this.spot) return
    Object.assign(this.style, { row: rampRow(ramp), add, erode, seed })
    let q = null, qlx = 0, qly = 0, qrx = 0, qry = 0
    for (let i = 0; i < n; i++) {
      const p = points[i], a = points[i ? i - 1 : 0], b = points[i < n - 1 ? i + 1 : i]
      const dx = b.x - a.x, dy = b.y - a.y, half = p.w / 2 / (Math.hypot(dx, dy) || 1)
      const lx = p.x - dy * half, ly = p.y + dx * half, rx = p.x + dy * half, ry = p.y - dx * half
      if (q) {
        this.vertex(qlx, qly, q.s, -1, q.u, q.a)
        this.vertex(qrx, qry, q.s, 1, q.u, q.a)
        this.vertex(lx, ly, p.s, -1, p.u, p.a)
        this.vertex(lx, ly, p.s, -1, p.u, p.a)
        this.vertex(qrx, qry, q.s, 1, q.u, q.a)
        this.vertex(rx, ry, p.s, 1, p.u, p.a)
      }
      q = p; qlx = lx; qly = ly; qrx = rx; qry = ry
    }
  }

  /**
   * The sheet a blade sweeps through the hall (engine/trail.js): rows of { inner, outer (points of the hall),
   * age (0 to 1), lit }, oldest first. Hottest along the outer edge, soft beyond it and long gone at the inner one.
   */
  sheet(rows, ramp) {
    const n = rows.length
    if (n < 2 || this.count + (n - 1) * 12 > this.room) return
    Object.assign(this.style, { row: rampRow(ramp), add: 1, erode: 0.12, seed: 0.3 })
    const { point } = this
    const put = ({ inner, outer, age, lit }, i, far) => { // far: how far along the blade; -1, 0 and 1 across the light
      point.set(inner.x + (outer.x - inner.x) * far, inner.y + (outer.y - inner.y) * far, inner.z + (outer.z - inner.z) * far)
      this.corner(point, i / 14, far === EDGE ? 0 : far ? 1 : -1, 0.05 + age * 0.75, lit * (1 - age) ** 1.4)
    }
    for (let i = 1; i < n; i++) {
      const a = rows[i - 1], b = rows[i]
      if (a.lit + b.lit < 0.02) continue
      for (const [near, far] of [[0, EDGE], [EDGE, 1.08]]) {
        put(a, i - 1, near); put(a, i - 1, far); put(b, i, near)
        put(b, i, near); put(a, i - 1, far); put(b, i, far)
      }
    }
  }

  /** What was written since the last frame is what is drawn in this one. */
  step() {
    this.mesh.visible = this.count > 0
    this.mesh.geometry.setDrawRange(0, this.count)
    if (this.count) send(this.buffer, 0, this.count * RIBBON)
    this.drawn = this.count
    this.count = 0
  }

  dispose() {
    this.mesh.removeFromParent()
    this.mesh.geometry.dispose()
  }
}
