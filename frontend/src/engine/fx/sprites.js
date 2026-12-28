/*
 * What is drawn in the page's own pixels over the scene, under the plates of the units: the numbers of
 * a wound, a cure or an armour, and the few films of pixel art that are an object (the hands that come
 * out of the floor, the card drawn, the crystal of mana). All of them in one picture and one draw.
 * Each one goes with a point of the scene: when the camera moves it stays over who it is about.
 */
import * as THREE from 'three'
import { density, films, numbers } from '../../images/fx/fx.json'
import draw from '../../images/fx/draw.webp'
import hands from '../../images/fx/hands.webp'
import mana from '../../images/fx/mana.webp'
import armor from '../../images/fx/numeros-armadura.webp'
import heal from '../../images/fx/numeros-cura.webp'
import damage from '../../images/fx/numeros-dano.webp'
import { PREMULTIPLIED } from './particles.js'

const MOST = 96
const ROWS = { hands, draw, mana, damage, heal, armor }
const STEP = numbers.w - 2 // from a digit to the next
/* A number, in seconds: it jumps, stays to be read, goes up and leaves. Still: it only stays. */
const JUMP = 0.14, UP = 0.2, GOES = 0.62, FADES = 1.05, OVER = 1.22, STILL = 1.3

const VERT = `
attribute vec4 iBox; // the centre and the size, in CSS px
attribute vec4 iCell; // in the picture
attribute vec2 iLook; // alpha, quarter turns
uniform vec2 uView;
varying vec2 vUv;
varying float vAlpha;
void main() {
  vUv = iCell.xy + (position.xy + 0.5) * iCell.zw;
  vAlpha = iLook.x;
  vec2 at = position.xy * iBox.zw;
  float a = iLook.y * 1.5707963, c = cos(a), s = sin(a);
  at = iBox.xy + vec2(c * at.x - s * at.y, s * at.x + c * at.y);
  gl_Position = vec4(at.x / uView.x * 2.0 - 1.0, 1.0 - at.y / uView.y * 2.0, 0.0, 1.0);
}`
const FRAG = `
uniform sampler2D uAtlas;
varying vec2 vUv;
varying float vAlpha;
void main() {
  vec4 c = texture2D(uAtlas, vUv);
  if (c.a < 0.01) discard;
  gl_FragColor = c * vAlpha;
}`

const picture = async (url) => { const image = new Image(); image.src = url; await image.decode(); return image }

export class Sprites {
  constructor() {
    this.list = []
    this.rows = null // name → { y: from the top, h }, in the picture's px, once it is made
    this.canvas = document.createElement('canvas')
    this.texture = new THREE.CanvasTexture(this.canvas)
    this.texture.generateMipmaps = false
    this.texture.minFilter = this.texture.magFilter = THREE.NearestFilter
    this.texture.premultiplyAlpha = true
    this.texture.flipY = false
    this.view = new THREE.Vector2(1, 1)
    this.ratio = 1
    const geometry = new THREE.InstancedBufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3))
    geometry.setIndex([0, 2, 1, 0, 3, 2])
    const attribute = (name, size) => {
      const own = new THREE.InstancedBufferAttribute(new Float32Array(MOST * size), size).setUsage(THREE.DynamicDrawUsage)
      geometry.setAttribute(name, own)
      return own
    }
    this.box = attribute('iBox', 4)
    this.cell = attribute('iCell', 4)
    this.look = attribute('iLook', 2)
    geometry.instanceCount = 0
    this.mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, uniforms: { uAtlas: { value: this.texture }, uView: { value: this.view } }, depthTest: false, ...PREMULTIPLIED,
    }))
    this.mesh.frustumCulled = false
    this.mesh.visible = false
    this.mesh.renderOrder = 19
  }

  /** The files, one under the other in one picture. */
  async load() {
    const images = await Promise.all(Object.entries(ROWS).map(async ([name, url]) => [name, await picture(url)]))
    if (this.gone) return
    const rows = {}
    let y = 0
    for (const [name, image] of images) { rows[name] = { y, h: image.naturalHeight, image }; y += image.naturalHeight + 2 }
    this.canvas.width = Math.max(...images.map(([, image]) => image.naturalWidth))
    this.canvas.height = y
    const g = this.canvas.getContext('2d')
    for (const { y: top, image } of Object.values(rows)) g.drawImage(image, 0, top)
    this.texture.dispose()
    this.texture.needsUpdate = true
    this.rows = rows
  }

  /** ratio: real pixels per CSS px. */
  setView(width, height, ratio) { this.view.set(width, height); this.ratio = ratio }

  get busy() { return this.list.length > 0 }
  has(name) { return !!this.rows?.[name] }

  /** Plays a film once at a point of the scene; as in the painter of vfx/combat.js, px: CSS px for each of its own. */
  film(name, point, { at = 0.5, px = 3, turn = 0, flip = false, speed = 1, squash = 1 } = {}) {
    if (!this.has(name)) return
    const { w, h, n, fps } = films[name], born = performance.now()
    this.list.push({
      point, until: born + (n / (fps * speed)) * 1000,
      draw: (x, y, age, put) => {
        const i = Math.min(n - 1, Math.floor(age * fps * speed)), wide = w * px, tall = h * px * squash
        put(name, flip ? i + 1 : i, w * (flip ? -1 : 1), h, x, y - (at - 0.5) * tall, wide, tall, 1, turn)
      },
    })
  }

  /**
   * A number over a point of the scene. key: whose it is, so that two at once do not hide each other;
   * goes(): where it is now, for one who walks with it (none: it stays there); tall: how tall whom it is
   * about is on the page: it goes up no farther than their head, where the plates of the next row are.
   */
  number(point, value, kind, { size, still = false, key = null, goes = null, tall = 120 } = {}) {
    if (!this.has(kind)) return
    const glyphs = [...`${kind === 'damage' ? '-' : '+'}${value}`].map(g => numbers.glyphs.indexOf(g)), born = performance.now()
    const beside = key ? this.list.filter(s => s.key === key && born - s.born < 450).length : 0
    const aside = beside ? (beside % 2 ? 1 : -1) * Math.ceil(beside / 2) * STEP * size * 1.4 : 0
    this.list.push({
      point, key, born, goes, until: born + (still ? STILL : OVER) * 1000, room: Infinity, // px across it may take: a whole row may be struck at once
      draw(x, y, age, put) {
        const fits = (most) => Math.max(2, Math.min(most, Math.floor(this.room / (glyphs.length * STEP))))
        const own = fits(size), grown = still ? own : Math.round(own + (Math.max(own, fits(size + 2)) - own) * (1 - Math.min(1, age / JUMP) ** 3))
        const up = still ? 0 : -Math.min(26, tall * 0.24) * (1 - (1 - Math.min(1, age / UP)) ** 4) - Math.min(40, tall * 0.2) * Math.max(0, Math.min(1, (age - GOES) / 0.6)) ** 2
        glyphs.forEach((glyph, i) => put(kind, glyph, numbers.w, numbers.h, x + aside + (i + 0.5 - glyphs.length / 2) * STEP * grown, y + up, numbers.w * grown, numbers.h * grown, !still && age > FADES ? 0.55 : 1, 0))
      },
    })
  }

  clear() { this.list = [] }

  /** see: where a point of the scene is on the canvas now, in CSS px. */
  step(now, see) {
    this.list = this.list.filter(s => now < s.until)
    let n = 0
    const whole = (v) => Math.round(v * this.ratio) / this.ratio, { width, height } = this.canvas
    const put = (row, i, w, h, x, y, wide, tall, alpha, turn) => {
      if (n >= MOST) return
      this.box.setXYZW(n, whole(x - wide / 2) + wide / 2, whole(y - tall / 2) + tall / 2, wide, tall)
      this.cell.setXYZW(n, (i * Math.abs(w) * density) / width, this.rows[row].y / height, (w * density) / width, (h * density) / height)
      this.look.setXY(n++, alpha, turn)
    }
    const at = this.list.map((sprite) => { sprite.point = sprite.goes?.() || sprite.point; return see(sprite.point) })
    this.list.forEach((a, i) => this.list.forEach((b, j) => { // each number leaves room for those of its row that came out with it
      const beside = Math.abs(at[i].x - at[j].x)
      if (a.room && b.room && b.key !== a.key && beside > 8 && beside < a.room && Math.abs(at[i].y - at[j].y) < beside * 0.5 && Math.abs(b.born - a.born) < 250) a.room = beside
    }))
    this.list.forEach((sprite, i) => sprite.draw(at[i].x, at[i].y, Math.max(0, now - (sprite.born ||= now)) / 1000, put))
    this.mesh.geometry.instanceCount = n
    this.mesh.visible = n > 0
    if (n) for (const attribute of [this.box, this.cell, this.look]) attribute.needsUpdate = true
  }

  dispose() {
    this.gone = true
    this.mesh.removeFromParent()
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
    this.texture.dispose()
  }
}
