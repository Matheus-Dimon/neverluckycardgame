/*
 * The engine of the battlefield: one canvas, one WebGL context, one camera. It draws the hall, the two
 * armies and their numbers from what field.js reads of the match, and nothing else: no rule lives here
 * and nothing of the interface. Today it is a still field, seen only in the studio (?studio&engine).
 *
 *   const engine = new Engine({ canvas, view, level, still })
 *   await engine.setField(fieldOf(state, ...))   // when it is on screen
 *   engine.dispose()
 *
 * view: { width, height, area } in CSS px: the canvas, and the part of it no panel covers.
 */
import * as THREE from 'three'
import mistImage from '../images/stone/nevoa.webp'
import { Arena } from './arena.js'
import { budgetOf, pixelRatio } from './budget.js'
import { Rig } from './camera.js'
import { groundMarks } from './ground.js'
import { ALTAR, arrangement, fitCamera, headOf, heroOfSide, pixelAtOne, pixelsPerUnit, plateAt, plateHeight, plateWidth, project, reachOf, slotOf, BASE } from './layout.js'
import { lightUniforms } from './light.js'
import { Figures, Miniature } from './miniature.js'
import { Plates } from './plates.js'
import { bases } from './props.js'

// The art's colours go to the screen as they are (as in holograms/stage.js)
THREE.ColorManagement.enabled = false

const MOST_UNITS = 32, MOST_PLATES = 160
const REST_FRAME = 1000 / 30 // at rest they only breathe: half the frames are enough
const SIDE_RIM = { mine: '#c99a3e', theirs: '#9c2f25' }
const RING = '#ffd98a'
const MIDDLE = new THREE.Vector3(0, 0, 0) // what stays still on the screen when the camera slides

const texture = (url) => new Promise((done) => {
  new THREE.TextureLoader().load(url, (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; done(t) }, undefined, () => done(null))
})
const task = () => new Promise(done => setTimeout(done, 0))

export class Engine {
  constructor({ canvas, view, level = 'high', still = false, onLost = null, onBack = null }) {
    this.canvas = canvas
    this.level = level
    this.asksStill = still
    this.minis = new Map()
    this.field = null
    this.frames = 0
    this.shown = 0
    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera()
    this.rig = new Rig(this.camera)
    this.tags = []
    this.light = lightUniforms()
    this.pixel = { value: 0.001 }
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, stencil: true, powerPreference: 'high-performance' })
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace
    this.renderer.setClearColor(0x0b0a0d, 1)
    this.renderer.info.autoReset = false
    this.army = new THREE.Group()
    this.bases = bases(MOST_UNITS, this.light)
    this.bases.renderOrder = 4
    this.marks = groundMarks(MOST_UNITS + 2)
    this.plates = new Plates(MOST_PLATES)
    this.scene.add(this.army, this.marks, this.bases, this.plates.mesh)
    this.onLost = (event) => { event.preventDefault(); this.lost = true; this.stop(); onLost?.() }
    this.onBack = () => { this.lost = false; this.build(); this.start(); onBack?.() }
    this.onHidden = () => { if (document.hidden) this.stop(); else this.start() }
    canvas.addEventListener('webglcontextlost', this.onLost)
    canvas.addEventListener('webglcontextrestored', this.onBack)
    document.addEventListener('visibilitychange', this.onHidden)
    this.loaded = Promise.all([import('../holograms/model/build.js'), import('../holograms/model/roster.js'), texture(mistImage), document.fonts?.load('900 20px Cinzel').catch(() => {})])
      .then(([build, { ROSTER }, mist]) => {
        if (this.gone) return
        this.figures = new Figures({ ...build, ROSTER })
        this.mist = mist
        this.setView(view)
      })
  }

  get still() { return this.asksStill || budgetOf(this.level).still }

  /** The canvas or the free area changed: the camera, the hall and everyone's place are worked out again. */
  setView(view) {
    this.view = view
    const { width, height, area } = view
    const ratio = pixelRatio(this.level, window.devicePixelRatio || 1)
    this.renderer.setPixelRatio(ratio)
    this.renderer.setSize(width, height, false)
    this.arrangement = arrangement(area.width, area.height)
    fitCamera(this.arrangement, view, undefined, this.camera)
    this.rig.settle(MIDDLE)
    this.pixel.value = pixelAtOne(this.camera, area.height)
    this.plates.setView(width, height, ratio)
    this.build()
  }

  /** high, medium or low: everything it costs goes together (budget.js). */
  async setLevel(level) {
    if (level === this.level) return
    this.level = level
    this.clear()
    this.setView(this.view)
    if (this.field) await this.setField(this.field)
  }

  build() {
    this.rig.rest()
    this.arena?.dispose()
    const { z } = this.arrangement
    this.arena = new Arena(this.renderer, {
      layout: this.arrangement, light: this.light, budget: budgetOf(this.level), mist: this.mist, reach: reachOf(this.camera, [z['theirs.ranged'] - 1.2, z['mine.ranged']]), eye: this.camera.position,
    })
    this.scene.add(this.arena.group)
    this.rig.lean()
    if (this.field) this.place()
  }

  /**
   * Who is on the field now (field.js). The figures that are not there yet are made one per task, so
   * that a full board never holds the page; it resolves with everyone on screen.
   */
  async setField(field) {
    this.field = field
    await this.loaded
    if (this.gone) return
    const wanted = [...field.units, ...field.heroes]
    const ids = new Set(wanted.map(u => u.id))
    for (const [id, mini] of this.minis) if (!ids.has(id)) { mini.dispose(); this.minis.delete(id) }
    const pictures = []
    for (const unit of wanted) {
      let mini = this.minis.get(unit.id)
      if (!mini) {
        mini = new Miniature(this.figures, unit, { light: this.light, pixel: this.pixel, budget: budgetOf(this.level) })
        this.minis.set(unit.id, mini)
        this.army.add(mini.root)
        mini.root.visible = false
        pictures.push(this.figures.picture(mini.shared))
        await task()
        if (this.gone || this.field !== field) return
      }
      mini.set(unit)
    }
    await Promise.race([Promise.all(pictures), new Promise(done => setTimeout(done, 4000))])
    if (this.gone || this.field !== field) return
    this.place()
    this.figures.trim()
    this.draw(performance.now())
    this.start()
  }

  /** Everyone in their slot, and what goes with them: the base, the dark and the ring under it, the numbers. */
  place() {
    const { field, arrangement: a } = this
    const stands = [], ground = [], plates = []
    this.tags = []
    this.rig.rest()
    for (const hero of field.heroes) {
      const mini = this.minis.get(hero.id)
      if (!mini) continue
      const altar = heroOfSide(a, hero.side)
      mini.stand(altar, a.heroScale)
      ground.push({ x: altar.x, z: altar.z, raise: ALTAR.height, size: 0.72, state: 0, color: RING })
      mini.root.visible = true
    }
    // From the far row to the near one: a number of a near row is drawn over the ones behind
    const order = [...field.units].sort((x, y) => a.z[x.row] - a.z[y.row])
    for (const unit of order) {
      const mini = this.minis.get(unit.id)
      if (!mini) continue
      const slot = slotOf(a, unit.row, unit.index, unit.count)
      mini.stand(slot, a.unitScale)
      mini.root.visible = true
      const rim = mini.theme.ornament || unit.frame ? mini.theme.ring : SIDE_RIM[unit.side]
      const act = unit.act === 'ready' ? 1 : unit.act === 'attacked' ? 0 : 0.5
      stands.push({ ...slot, color: rim, act, ornament: mini.theme.ornament })
      ground.push({ x: slot.x, z: slot.z, state: unit.act === 'ready' ? 2 : unit.act === 'summoned' ? 1 : 0, color: RING })
      this.number(unit, slot, plates)
    }
    this.bases.userData.set(stands)
    this.marks.userData.set(ground)
    this.plates.set(plates)
    this.rig.lean()
    this.follow()
    this.arena.setTurn(field.turn === 'mine')
    this.dirty = true
  }

  /** The numbers and the signs of a unit, where they are seen with the camera at rest. */
  number(unit, slot, plates) {
    const { arrangement: a, camera, view } = this
    const at = (point) => project(camera, point, view.width, view.height)
    const per = pixelsPerUnit(camera, slot, view.width, view.height)
    const height = plateHeight(per), width = plateWidth(height)
    const left = at(plateAt(a, slot, 'left')), right = at(plateAt(a, slot, 'right'))
    const tag = { point: { x: slot.x, y: 0, z: slot.z + a.front }, dx: 0, dy: 0 }
    tag.home = at(tag.point)
    this.tags.push(tag)
    const add = (cell, x, y, w, h) => { if (cell) plates.push({ cell, x, y, width: w, height: h, tag }) }
    // The signs of what it does: the first between the numbers, or over them where there is no room; the others up the side
    const gap = right.x - left.x - width, roomy = gap >= 15
    const size = roomy ? Math.min(17, gap - 1) : 12
    const signs = unit.signs.slice(0, roomy ? 3 : 1)
    signs.forEach((effect, i) => {
      const x = i === 0 ? (left.x + right.x) / 2 : right.x + width / 2 - size / 2, y = i === 0 ? (roomy ? left.y + 1 : left.y - height / 2 - 3) : right.y - height / 2 - 2 - (i - 0.5) * (size + 1)
      add(this.plates.sign(effect, size), x, y, size + 2, size + 2)
    })
    add(this.plates.number(unit.left.kind, unit.left.value, width, height), left.x, left.y, width + 4, height + 4)
    add(this.plates.number('life', unit.life, width, height), right.x, right.y, width + 4, height + 4)
  }

  /** The camera moved: every number goes along with its unit. */
  follow() {
    const { camera, view } = this
    for (const tag of this.tags) {
      const now = project(camera, tag.point, view.width, view.height)
      tag.dx = now.x - tag.home.x
      tag.dy = now.y - tag.home.y
    }
    this.plates.move(!this.rig.moving)
  }

  /** Where the pointer is on the page, from -1 to 1 each way; nothing: there is none (a finger, or it left). */
  look(x = 0, y = 0) { this.rig.look(x, y) }

  /* ── The loop ── */
  start() {
    if (this.frame || this.gone || this.lost || !this.field || document.hidden) return
    const tick = (now) => {
      this.frame = requestAnimationFrame(tick)
      if (this.still && !this.dirty) return
      if (now - this.shown < REST_FRAME - 3 && !this.rig.moving) return
      this.draw(now)
    }
    this.frame = requestAnimationFrame(tick)
  }

  stop() { cancelAnimationFrame(this.frame); this.frame = 0 }

  draw(now) {
    if (!this.arena || this.lost) return
    const time = now / 1000, still = this.still
    if (this.rig.update((now - this.shown) / 1000, still)) this.follow()
    this.shown = now
    this.arena.update(time, still)
    for (const mini of this.minis.values()) mini.update(time, still)
    this.renderer.info.reset()
    this.renderer.render(this.scene, this.camera)
    this.frames++
    this.dirty = false
  }

  /** The place of a unit on the page (CSS px): its figure, its base and its numbers. */
  boxOf(side, lane, index) {
    const unit = this.field?.units.find(u => u.side === side && u.lane === lane && u.index === index)
    if (!unit) return null
    const { arrangement: a, camera, view } = this
    const slot = slotOf(a, unit.row, unit.index, unit.count), page = this.canvas.getBoundingClientRect()
    const per = pixelsPerUnit(camera, slot, view.width, view.height)
    const head = project(camera, headOf(a, slot), view.width, view.height), foot = project(camera, { x: slot.x, y: 0, z: slot.z + BASE.radius }, view.width, view.height)
    const wide = per * a.spacing * 1.1, top = head.y - 8, bottom = foot.y + 14
    return { x: page.left + head.x - wide / 2, y: page.top + top, width: wide, height: bottom - top }
  }

  /** What it is spending: for the measurement and for whoever reports a problem. */
  diagnostics() {
    const { info } = this.renderer
    return {
      level: this.level, still: this.still, ratio: this.renderer.getPixelRatio(), canvas: `${this.canvas.width}x${this.canvas.height}`,
      calls: info.render.calls, triangles: info.render.triangles, programs: info.programs?.length ?? 0, geometries: info.memory.geometries, textures: info.memory.textures,
      figures: this.minis.size, frames: this.frames, lost: !!this.lost,
    }
  }

  clear() {
    for (const mini of this.minis.values()) mini.dispose()
    this.minis.clear()
  }

  dispose() {
    if (this.gone) return
    this.gone = true
    this.stop()
    this.canvas.removeEventListener('webglcontextlost', this.onLost)
    this.canvas.removeEventListener('webglcontextrestored', this.onBack)
    document.removeEventListener('visibilitychange', this.onHidden)
    this.clear()
    this.figures?.dispose()
    this.arena?.dispose()
    this.plates.dispose()
    for (const mesh of [this.bases, this.marks]) { mesh.geometry.dispose(); mesh.material.dispose() }
    this.mist?.dispose()
    this.renderer.dispose()
    this.renderer.forceContextLoss()
  }
}
