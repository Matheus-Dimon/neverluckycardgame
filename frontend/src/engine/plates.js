/*
 * The numbers of the field: attack (or healing) and life at the front of each base, and between them
 * the signs of what the unit does. Drawn over everything else, in real pixels, so that no figure, light
 * or effect ever covers them, in the same cut stones the cards wear (cards.css): a blood red one for
 * the attack, a parchment cross for healing, an iron shield for the life.
 */
import * as THREE from 'three'
import { EFFECTS, GLYPHS } from '../components/icons.jsx'

const GEMS = {
  attack: { cut: [[50, 0], [100, 36], [84, 100], [16, 100], [0, 36]], fill: ['#d2503f', '#8f231d', '#4a100d'], ink: '#fff3d6', line: '#0b0605' },
  heal: { cut: [[30, 0], [70, 0], [70, 16], [100, 16], [100, 84], [70, 84], [70, 100], [30, 100], [30, 84], [0, 84], [0, 16], [30, 16]], fill: ['#fbf0cf', '#d8bf8c', '#97804b'], ink: '#2a1c08', line: '#0b0605' },
  life: { cut: [[0, 10], [50, 0], [100, 10], [100, 60], [50, 100], [0, 60]], fill: ['#b3aca1', '#676059', '#2f2b27'], ink: '#fff3d6', line: '#0b0605' },
}
const CHIP = { offense: '#e8806d', defense: '#d8d1c3', holy: '#f3d98a', utility: '#e9b063' }
/* A number that is not the one printed on its card, as the cards show it */
const CHANGED = { up: '#b8f5a0', down: '#ff9a86' }

const PER_ROW = 16
const VERT = `
attribute vec4 iBox; // the centre and the size, in CSS px
attribute vec4 iCell; // in the atlas
uniform vec2 uView;
varying vec2 vUv;
void main() {
  vUv = iCell.xy + (position.xy + 0.5) * iCell.zw;
  vec2 at = iBox.xy + position.xy * iBox.zw;
  gl_Position = vec4(at.x / uView.x * 2.0 - 1.0, 1.0 - at.y / uView.y * 2.0, 0.0, 1.0);
}`
const FRAG = `
uniform sampler2D uAtlas;
varying vec2 vUv;
void main() {
  vec4 c = texture2D(uAtlas, vUv);
  if (c.a < 0.01) discard;
  gl_FragColor = c;
}`

export class Plates {
  constructor(most) {
    this.most = most
    this.cells = new Map()
    this.canvas = document.createElement('canvas')
    this.texture = new THREE.CanvasTexture(this.canvas)
    this.texture.generateMipmaps = false
    this.texture.minFilter = this.texture.magFilter = THREE.LinearFilter
    this.texture.premultiplyAlpha = true
    this.texture.flipY = false
    this.view = { value: new THREE.Vector2(1, 1) }
    const geometry = new THREE.InstancedBufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3))
    geometry.setIndex([0, 2, 1, 0, 3, 2])
    this.box = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4)
    this.cell = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4)
    geometry.setAttribute('iBox', this.box)
    geometry.setAttribute('iCell', this.cell)
    geometry.instanceCount = 0
    this.mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, uniforms: { uAtlas: { value: this.texture }, uView: this.view }, side: THREE.DoubleSide,
      transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    }))
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 20
  }

  /** ratio: real pixels per CSS px. A new one starts the atlas again. */
  setView(width, height, ratio) {
    this.view.value.set(width, height)
    if (this.ratio === ratio) return
    this.ratio = ratio
    this.side = Math.ceil(34 * ratio) // the largest plate, with its line
    this.canvas.width = this.side * PER_ROW
    this.canvas.height = this.side * PER_ROW
    this.cells.clear()
    this.texture.dispose()
    this.texture.needsUpdate = true
  }

  /** The place in the atlas of one drawing, made the first time it is asked for. */
  cellOf(id, width, height, draw) {
    let cell = this.cells.get(id)
    if (!cell) {
      if (this.cells.size >= PER_ROW * PER_ROW) { this.cells.clear(); this.canvas.getContext('2d').clearRect(0, 0, this.canvas.width, this.canvas.height) }
      const n = this.cells.size, x = (n % PER_ROW) * this.side, y = Math.floor(n / PER_ROW) * this.side
      const g = this.canvas.getContext('2d')
      g.save()
      g.translate(x, y)
      g.beginPath(); g.rect(0, 0, this.side, this.side); g.clip()
      g.scale(this.ratio, this.ratio)
      draw(g)
      g.restore()
      const total = this.side * PER_ROW
      cell = [x / total, y / total, (width * this.ratio) / total, (height * this.ratio) / total]
      this.cells.set(id, cell)
      this.texture.needsUpdate = true
    }
    return cell
  }

  number(kind, value, width, height, change) {
    const line = 2
    return this.cellOf(`${kind}|${value}|${width}x${height}|${change || ''}`, width + 2 * line, height + 2 * line, (g) => {
      const gem = GEMS[kind], text = String(value)
      const shape = (grow) => {
        g.beginPath()
        gem.cut.forEach(([x, y], i) => {
          const px = line + (x / 100) * width + Math.sign(x - 50) * grow, py = line + (y / 100) * height + Math.sign(y - 50) * grow
          i ? g.lineTo(px, py) : g.moveTo(px, py)
        })
        g.closePath()
      }
      shape(1.5)
      g.fillStyle = gem.line
      g.fill()
      shape(-0.4)
      const fill = g.createLinearGradient(line, line, line + width * 0.25, line + height)
      gem.fill.forEach((c, i) => fill.addColorStop(i / 2, c))
      g.fillStyle = fill
      g.fill()
      // The edge the light reaches
      g.save(); g.clip()
      g.strokeStyle = 'rgba(255, 240, 210, 0.45)'
      g.lineWidth = 1
      g.beginPath(); gem.cut.slice(0, kind === 'heal' ? 2 : 3).forEach(([x, y], i) => { const px = line + (x / 100) * width, py = line + (y / 100) * height + 0.9; i ? g.lineTo(px, py) : g.moveTo(px, py) }); g.stroke()
      g.restore()
      // The number: as large as fits, with its own dark line
      const size = text.length > 1 ? height * 0.6 : height * 0.74
      g.font = `900 ${size}px Cinzel, Georgia, serif`
      g.textAlign = 'center'
      g.textBaseline = 'alphabetic'
      const m = g.measureText(text), up = m.actualBoundingBoxAscent, down = m.actualBoundingBoxDescent
      const x = line + width / 2, y = line + height * (kind === 'life' ? 0.47 : kind === 'attack' ? 0.57 : 0.5) + (up - down) / 2
      if (kind !== 'heal') { g.lineJoin = 'round'; g.lineWidth = Math.max(2.2, height * 0.13); g.strokeStyle = 'rgba(8, 4, 3, 0.92)'; g.strokeText(text, x, y) }
      g.fillStyle = (kind !== 'heal' && CHANGED[change]) || gem.ink
      g.fillText(text, x, y)
    })
  }

  /** The sign of an effect: its glyph, on a small dark stone with the colour of its kind. */
  sign(effect, size) {
    const [glyph, kind] = EFFECTS[effect] || []
    if (!glyph) return null
    return this.cellOf(`${effect}|${size}`, size + 2, size + 2, (g) => {
      const c = 1 + size / 2, cut = size * 0.28
      g.beginPath()
      for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const ex = c + (x * size) / 2, ey = c + (y * size) / 2
        const a = x * y > 0 ? [ex, ey - y * cut] : [ex - x * cut, ey], b = x * y > 0 ? [ex - x * cut, ey] : [ex, ey - y * cut]
        g.lineTo(...a); g.lineTo(...b)
      }
      g.closePath()
      g.fillStyle = 'rgba(20, 15, 13, 0.94)'
      g.fill()
      g.strokeStyle = CHIP[kind]
      g.globalAlpha = 0.75
      g.lineWidth = 1
      g.stroke()
      g.globalAlpha = 1
      const inside = size * 0.74
      g.translate(c - inside / 2, c - inside / 2)
      g.scale(inside / 24, inside / 24)
      g.lineWidth = 2.4
      g.lineCap = g.lineJoin = 'round'
      g.stroke(new Path2D(GLYPHS[glyph]))
    })
  }

  /**
   * list: [{ x, y (CSS px, the centre), width, height, cell, tag }], in the order they are drawn. tag:
   * { dx, dy }, how far its unit is seen now from where it was then (move() reads it again).
   */
  set(list) {
    this.list = list.slice(0, this.most)
    this.mesh.geometry.instanceCount = this.list.length
    this.list.forEach((p, i) => this.cell.setXYZW(i, ...p.cell))
    this.cell.needsUpdate = true
    this.move()
  }

  /** Everything where its tag says. settled: on whole pixels, since a number between two of them is a blurred one. */
  move(settled = true) {
    const snap = settled ? (v) => Math.round(v * this.ratio) / this.ratio : (v) => v
    this.list?.forEach(({ x, y, width: w, height: h, tag }, i) => {
      this.box.setXYZW(i, snap(x + tag.dx - w / 2) + w / 2, snap(y + tag.dy - h / 2) + h / 2, w, h)
    })
    this.box.needsUpdate = true
  }

  dispose() {
    this.mesh.removeFromParent()
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
    this.texture.dispose()
  }
}
