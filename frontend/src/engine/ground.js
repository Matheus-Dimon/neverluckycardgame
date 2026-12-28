/*
 * What each one leaves on the floor: the dark where its base touches it and, round the base, what the
 * player has to know. Told apart by the shape, not only by the light:
 *   act    a whole ring (it may act), a broken one (it has just come and waits), none (it is done)
 *   sign   two rings (it is the one acting), a sight of four wedges pointing in (a target: red for a
 *          blow, gold for a help), the same sight closed (the first of two targets, already chosen),
 *          dots (its last words would hit it)
 * One draw for all of them.
 */
import * as THREE from 'three'
import { BASE } from './layout.js'

const REACH = 1.75 // of the base's radius
export const ACT = { none: 0, waits: 1, may: 2 }
export const SIGN = { none: 0, acts: 1, target: 2, picked: 3, victim: 4, helped: 5 }

const VERT = `
attribute vec4 iPlace; // x, z, size, the height it lies at (the floor's, or an altar's)
attribute vec4 iState; // act, sign, how dark it is under it, how bright the ring
attribute vec3 iColor;
varying vec2 vAt;
varying vec4 vState;
varying vec3 vColor;
void main() {
  vAt = position.xz * ${REACH.toFixed(2)};
  vState = iState;
  vColor = iColor;
  vec3 world = vec3(iPlace.x, 0.012 + iPlace.w, iPlace.y) + position * iPlace.z * ${REACH.toFixed(2)};
  gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
}`

/* Premultiplied: the shadow takes light away and the rings give it, in the same pass */
const FRAG = `
uniform float uTime;
varying vec2 vAt;
varying vec4 vState;
varying vec3 vColor;
float line(float r, float at, float wide) { return smoothstep(wide + 0.022, wide, abs(r - at)); }
void main() {
  float r = length(vAt), turn = atan(vAt.y, vAt.x) / 6.28318 + 0.5;
  int act = int(vState.x + 0.5), sign_ = int(vState.y + 0.5);
  float dark = 0.72 * vState.z * (1.0 - smoothstep(0.86, 1.42, length(vAt - vec2(0.1, -0.04))));
  // Whether it may act
  float ring = 0.0, halo = 0.0;
  if (act == 2) { ring = line(r, 1.17, 0.018); halo = 0.09 * exp(-pow((r - 1.17) * 6.0, 2.0)); }
  else if (act == 1) ring = line(r, 1.17, 0.018) * step(0.45, fract(turn * 9.0)) * 0.85;
  vec3 c = vColor * (ring + halo) * vState.w;
  float over = ring * vState.w;
  // What it is to whoever is choosing
  if (sign_ > 0) {
    vec3 own = sign_ == 1 ? vec3(1.0, 0.95, 0.82) : sign_ == 4 ? vec3(0.86, 0.34, 0.3) : sign_ == 5 ? vec3(1.0, 0.80, 0.36) : vec3(1.0, 0.33, 0.22);
    float m = 0.0;
    if (sign_ == 1) m = max(line(r, 1.12, 0.028), line(r, 1.3, 0.016));
    else if (sign_ == 4) m = line(r, 1.24, 0.045) * step(0.42, fract(turn * 18.0));
    else {
      // The nearest of the four directions: along it (x), and across (y)
      vec2 q = abs(vAt);
      if (q.x < q.y) q = q.yx;
      float go = sign_ == 3 ? 0.0 : 0.045 + 0.045 * sin(uTime * 3.2), tip = 1.16 + go;
      float wedge = step(tip, q.x) * step(q.x, tip + 0.3) * step(q.y, (q.x - tip) * 0.62);
      float arcs = line(r, 1.17, 0.034) * (sign_ == 3 ? 1.0 : step(0.3, q.y) * step(q.y, 0.78));
      m = max(wedge, arcs);
      if (sign_ == 3) m = max(m, line(r, 1.4, 0.02));
    }
    c = mix(c, own, m);
    over = max(over, m);
  }
  gl_FragColor = vec4(c, max(dark * (1.0 - over), over * 0.95));
}`

/** set(): [{ x, z, size, raise, act, sign, shade, bright, color }]. userData.time: { value }, for the sight that breathes. */
export function groundMarks(most) {
  const geometry = new THREE.InstancedBufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 1, 1, 0, 1, 1, 0, -1, -1, 0, -1]), 3))
  geometry.setIndex([0, 1, 2, 0, 2, 3])
  const attribute = (name, size) => {
    const own = new THREE.InstancedBufferAttribute(new Float32Array(most * size), size)
    geometry.setAttribute(name, own)
    return own
  }
  const place = attribute('iPlace', 4), state = attribute('iState', 4), tint = attribute('iColor', 3)
  geometry.instanceCount = 0
  const time = { value: 0 }
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, uniforms: { uTime: time }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  }))
  mesh.frustumCulled = false
  mesh.renderOrder = 2
  const color = new THREE.Color()
  mesh.userData.time = time
  mesh.userData.set = (list) => {
    geometry.instanceCount = Math.min(most, list.length)
    list.slice(0, most).forEach(({ x, z, size = 1, raise = 0, act = ACT.none, sign = SIGN.none, shade = 1, bright = 1, color: own = '#ffffff' }, i) => {
      place.setXYZW(i, x, z, size * BASE.radius, raise)
      state.setXYZW(i, act, sign, shade, bright)
      color.set(own)
      tint.setXYZ(i, color.r, color.g, color.b)
    })
    for (const attribute of [place, state, tint]) attribute.needsUpdate = true
  }
  return mesh
}
