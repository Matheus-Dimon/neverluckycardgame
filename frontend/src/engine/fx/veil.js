/*
 * What falls over the whole scene for a moment, under the numbers: the dark that closes round the place
 * where a great spell lands, and the flash of its colour. In steps, as the rest of the game's own light.
 */
import * as THREE from 'three'
import { PREMULTIPLIED } from './particles.js'

const VERT = `
varying vec2 vAt;
void main() { vAt = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`
const FRAG = `
uniform vec4 uFlash; // its colour, how much of it
uniform vec4 uDark; // where it is left clear (from the bottom left, 0 to 1), how dark, the canvas's width over its height
varying vec2 vAt;
void main() {
  float far = length((vAt - uDark.xy) * vec2(uDark.w, 1.0));
  float dark = uDark.z * mix(0.2, 0.8, smoothstep(0.1, 1.05, far));
  gl_FragColor = vec4(mix(vec3(0.016, 0.012, 0.024) * dark, uFlash.rgb, uFlash.a), dark + uFlash.a - dark * uFlash.a);
}`

export class Veil {
  constructor() {
    this.flash = new THREE.Vector4()
    this.dark = new THREE.Vector4(0.5, 0.5, 0, 1)
    this.color = new THREE.Color()
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))
    this.mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uFlash: { value: this.flash }, uDark: { value: this.dark } }, depthTest: false, ...PREMULTIPLIED }))
    this.mesh.frustumCulled = false
    this.mesh.visible = false
    this.mesh.renderOrder = 18
    this.clear()
  }

  get busy() { return !!this.lit || !!this.closed }

  /** color: 0xrrggbb; it goes in `seconds`. */
  light(color, alpha, seconds) { this.lit = { color, alpha, ms: seconds * 1000, start: performance.now() } }
  /** depth: how dark, 0 to 1; at: where it stays clear, on the canvas (0 to 1 each way, from the top left). */
  close({ x, y }, depth, ms) { this.closed = { x, y, depth, ms, start: performance.now() } }
  clear() { this.lit = this.closed = null }

  step(now, width, height) {
    const { lit, closed } = this
    this.flash.w = this.dark.z = 0
    if (lit) {
      const p = Math.max(0, now - lit.start) / lit.ms
      if (p >= 1) this.lit = null
      else {
        this.color.setHex(lit.color)
        this.flash.set(this.color.r, this.color.g, this.color.b, lit.alpha * (1 - Math.floor(p * 4) / 4))
      }
    }
    if (closed) {
      const p = Math.max(0, now - closed.start) / closed.ms
      if (p >= 1) this.closed = null
      else this.dark.set(closed.x, 1 - closed.y, closed.depth * (Math.ceil(Math.min(1, p / 0.15, (1 - p) / 0.2) * 6) / 6), width / height)
    }
    this.mesh.visible = this.flash.w > 0 || this.dark.z > 0
  }

  dispose() {
    this.mesh.removeFromParent()
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }
}
