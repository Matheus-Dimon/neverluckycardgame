/*
 * What floats in the air of the hall: a few sparks off each fire and, over the half of whoever wears a
 * board, what that board has in its air (boards.js). Few, small and dim: they belong to the place, not to
 * the match. The graphics card moves them from the hour alone, in one draw, and the numbers of the field
 * are drawn over them. How many follows the level (budget.js, motes); at the lightest there is none.
 */
import * as THREE from 'three'

const KIND = { spark: 0, rise: 1, fall: 2, drift: 3, glint: 4 }
const LIFE = { spark: 1.7, rise: 5.5, fall: 8, drift: 1, glint: 1 } // seconds; the last two go on and on
const BY_FIRE = 5, BY_HALF = 26

const VERT = `
attribute vec4 aSeed; // where in its life, how fast, how big, its kind
attribute vec3 aColor;
uniform float uTime, uRatio;
varying float vAlpha;
varying float vKind;
varying vec3 vColor;
void main() {
  vec3 p = position;
  float life = fract(uTime * aSeed.y + aSeed.x), turn = aSeed.x * 40.0;
  vAlpha = 1.0;
  if (aSeed.w < 0.5) {
    p += vec3(sin(life * 7.0 + turn) * 0.09 * (0.3 + life), life * 1.15, 0.0);
    vAlpha = smoothstep(0.0, 0.08, life) * (1.0 - life);
  } else if (aSeed.w < 1.5) {
    p += vec3(sin(life * 6.0 + turn) * 0.2, life * 1.7, 0.0);
    vAlpha = smoothstep(0.0, 0.15, life) * (1.0 - life) * 0.8;
  } else if (aSeed.w < 2.5) {
    p += vec3(sin(life * 5.0 + turn) * 0.3, (1.0 - life) * 2.3, 0.0);
    vAlpha = smoothstep(0.0, 0.15, life) * smoothstep(1.0, 0.8, life) * 0.7;
  } else if (aSeed.w < 3.5) {
    float t = uTime * aSeed.y;
    p += vec3(sin(t * 0.37 + turn) * 0.6, 0.45 + 0.3 * sin(t * 0.61 + turn * 1.7), cos(t * 0.29 + turn * 2.3) * 0.4);
    vAlpha = 0.25 + 0.6 * pow(0.5 + 0.5 * sin(t * 1.3 + turn), 2.0);
  } else {
    vAlpha = pow(max(0.0, sin(uTime * aSeed.y * 0.9 + turn)), 10.0);
  }
  vKind = aSeed.w;
  vColor = aColor;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  gl_PointSize = floor(aSeed.z * uRatio * (aSeed.w > 3.5 ? 2.6 : 1.0) + 0.5);
}`
/* A block of the figures' pixels; a glint is a small cross. Light is added, nothing is covered */
const FRAG = `
varying float vAlpha;
varying float vKind;
varying vec3 vColor;
void main() {
  vec2 q = abs(gl_PointCoord - 0.5);
  if (vKind > 3.5 && min(q.x, q.y) > 0.11) discard;
  gl_FragColor = vec4(vColor * vAlpha, 1.0);
}`

const rnd = (i, k) => { const x = Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x) }

/** fires: [{ x, y, z, colors: [a, b] }]; halves: [{ x, z, wide, air: [kind, a, b] }], those with a board. */
export function motes(fires, halves, time) {
  const list = []
  fires.forEach(({ x, y, z, colors }, f) => {
    for (let i = 0; i < BY_FIRE; i++) list.push({ at: [x + (rnd(i, f + 1) - 0.5) * 0.2, y + 0.2, z], kind: 'spark', color: colors[i % 2], i: i + f * 7 })
  })
  halves.forEach(({ x, z, wide, air: [kind, ...colors] }, h) => {
    for (let i = 0; i < BY_HALF; i++) list.push({ at: [x + (rnd(i, h * 5 + 2) - 0.5) * wide * 1.35, 0.03, z + (rnd(i, h * 5 + 3) - 0.5) * 5], kind, color: colors[i % 2], i: i + h * 31 })
  })
  // In an order of their own, so that fewer of them are fewer of each
  const order = list.map((m, i) => [rnd(i, 9), m]).sort((a, b) => a[0] - b[0]).map(([, m]) => m)
  const geometry = new THREE.BufferGeometry(), color = new THREE.Color()
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(order.flatMap(m => m.at)), 3))
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(new Float32Array(order.flatMap(({ i, kind }) => [rnd(i, 11), (0.75 + rnd(i, 12) * 0.5) / LIFE[kind], 1.6 + rnd(i, 13) * 1.5, KIND[kind]])), 4))
  geometry.setAttribute('aColor', new THREE.BufferAttribute(new Float32Array(order.flatMap(m => color.set(m.color).toArray())), 3))
  const uniforms = { uTime: time, uRatio: { value: 1 } }
  const points = new THREE.Points(geometry, new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }))
  points.frustumCulled = false
  points.renderOrder = 9
  /** much: 0 to 1, how many of them; ratio: real pixels per CSS px. */
  points.userData.set = (much, ratio) => {
    points.visible = much > 0
    geometry.setDrawRange(0, Math.ceil(order.length * much))
    uniforms.uRatio.value = ratio
  }
  return points
}
