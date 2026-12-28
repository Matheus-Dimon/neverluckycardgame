/*
 * What each unit leaves on the floor: the dark where its base touches it and, round the base, whether
 * it may act: a whole ring (it may), a broken one (it has just come and waits), none (it is done). Told
 * apart by the shape, not only by the light. One draw for all of them.
 */
import * as THREE from 'three'
import { BASE } from './layout.js'

const REACH = 1.75 // of the base's radius

const VERT = `
attribute vec4 iPlace; // x, z, size, state (0 none, 1 broken, 2 whole)
attribute vec3 iColor;
attribute float iRaise; // the height it lies at: the floor's, or an altar's
varying vec2 vAt;
varying float vState;
varying vec3 vColor;
void main() {
  vAt = position.xz * ${REACH.toFixed(2)};
  vState = iPlace.w;
  vColor = iColor;
  vec3 world = vec3(iPlace.x, 0.012 + iRaise, iPlace.y) + position * iPlace.z * ${REACH.toFixed(2)};
  gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
}`

/* Premultiplied: the shadow takes light away and the ring gives it, in the same pass */
const FRAG = `
varying vec2 vAt;
varying float vState;
varying vec3 vColor;
void main() {
  float r = length(vAt);
  float dark = 0.72 * (1.0 - smoothstep(0.86, 1.42, length(vAt - vec2(0.1, -0.04))));
  float ring = smoothstep(0.04, 0.018, abs(r - 1.17)) * step(0.5, vState);
  float turn = atan(vAt.y, vAt.x) / 6.28318 + 0.5;
  if (vState < 1.5) ring *= step(0.45, fract(turn * 9.0)) * 0.85;
  float halo = vState > 1.5 ? 0.09 * exp(-pow((r - 1.17) * 6.0, 2.0)) : 0.0;
  gl_FragColor = vec4(vColor * (ring + halo), max(dark * (1.0 - ring), ring * 0.95));
}`

/** set(): [{ x, z, size, state, color, raise }]. */
export function groundMarks(most) {
  const geometry = new THREE.InstancedBufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 1, 1, 0, 1, 1, 0, -1, -1, 0, -1]), 3))
  geometry.setIndex([0, 1, 2, 0, 2, 3])
  const place = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4), tint = new THREE.InstancedBufferAttribute(new Float32Array(most * 3), 3)
  const raise = new THREE.InstancedBufferAttribute(new Float32Array(most), 1)
  geometry.setAttribute('iPlace', place)
  geometry.setAttribute('iColor', tint)
  geometry.setAttribute('iRaise', raise)
  geometry.instanceCount = 0
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  }))
  mesh.frustumCulled = false
  mesh.renderOrder = 2
  const color = new THREE.Color()
  mesh.userData.set = (list) => {
    geometry.instanceCount = Math.min(most, list.length)
    list.slice(0, most).forEach((m, i) => {
      place.setXYZW(i, m.x, m.z, (m.size || 1) * BASE.radius, m.state)
      color.set(m.color)
      tint.setXYZ(i, color.r, color.g, color.b)
      raise.setX(i, m.raise || 0)
    })
    place.needsUpdate = tint.needsUpdate = raise.needsUpdate = true
  }
  return mesh
}
