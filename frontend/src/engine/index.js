/*
 * The engine of the battlefield: one canvas, one WebGL context, one camera. It draws the hall, the two
 * armies and their numbers from what field.js reads of the match, and nothing else: no rule lives here
 * and nothing of the interface. In goes the field and where the pointer is; out comes who is under it.
 * Battlefield.jsx puts it on the page; the match does it through components/EngineField.jsx, behind a flag (flag.js).
 *
 *   const engine = new Engine({ canvas, view, calm, onRest, onFail })
 *   engine.rehearse(field); engine.adopt({ ... }) // made ahead of the match, and then given to it (ahead.js)
 *   await engine.setField(fieldOf(state, ...))   // when it is on screen
 *   engine.at(x, y)                              // the id of the unit or of the hero there, or null
 *   present(engine)                              // from then on it shows the fight too (present.js)
 *   engine.dispose()
 *
 * view: { width, height, area, page } in CSS px: the canvas, the part of it no panel covers, and where its
 * corner is on the page, { left, top }: it is told (stay), and never asked of the page, which would have to
 * work out its whole layout for it, at every frame of a fight.
 * calm: nothing moves about (the player asked for reduced motion).
 * onRest: everybody has got to where they were going (who is under the pointer may be another now).
 * onFail(reason): once, when it can draw no more (contexts lost again and again, an error). It has let go
 * of everything by then, and whoever made it shows the field another way. Without WebGL the constructor throws.
 */
import * as THREE from 'three'
import mistImage from '../images/stone/nevoa.webp'
import { Losses } from '../holograms/watchdog.js'
import { Arena } from './arena.js'
import { picturesOf } from './boards.js'
import { LEVELS, budgetOf, pixelRatio } from './budget.js'
import { Rig } from './camera.js'
import { Fight } from './fight.js'
import { Effects } from './fx/index.js'
import { ACT, SIGN, groundMarks } from './ground.js'
import { BASE, LEAN, LIFT, arrangement, boxesOf, fitCamera, headOf, heroOfSide, lifeAt, pickAt, pixelAtOne, pixelsPerUnit, platesOf, PLOT, project, reachOf, slotOf } from './layout.js'
import { lightUniforms } from './light.js'
import { Figures, Miniature } from './miniature.js'
import { Pace } from './pace.js'
import { Plates } from './plates.js'
import { PlotScene } from './plotScene.js'
import { bases } from './props.js'
import { primed } from './stone.js'
import { wards } from './wards.js'

// The art's colours go to the screen as they are (as in holograms/stage.js)
THREE.ColorManagement.enabled = false

const MOST_UNITS = 32, MOST_PLATES = 160
const PICTURES_MS = 2500 // how long the first field waits for the pictures of its figures
const COMPILE_MS = 6000 // how long the shaders have to compile aside; after that they are waited for as they are used
const BACK_MS = 4000 // how long a lost context has to come back, with the page in sight
const SIDE_RIM = { mine: '#c99a3e', theirs: '#9c2f25' }
const RING = '#ffd98a'
const MIDDLE = new THREE.Vector3(0, 0, 0) // what stays still on the screen when the camera slides

const texture = (url) => new Promise((done) => {
  new THREE.TextureLoader().load(url, (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; done(t) }, undefined, () => done(null))
})
const webgl = (canvas) => new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, stencil: true, powerPreference: 'high-performance' })
const wait = (ms) => new Promise(done => setTimeout(done, ms))

/* Another figure, another look or another side is another miniature */
const lookOf = ({ card, side, skin, frame, weapon }) => `${card?.id ?? card}|${side}|${skin}|${frame}|${weapon || ''}`
const actOf = ({ act }) => (act === 'ready' ? ACT.may : act === 'summoned' ? ACT.waits : ACT.none)
const signOf = (one, victim) => (one.picked ? SIGN.picked : one.aim === 'target' ? (one.side === 'mine' ? SIGN.helped : SIGN.target) : one.selected ? SIGN.acts : one.id === victim ? SIGN.victim : SIGN.none)

export class Engine {
  /** parts: how the renderer and the texture of the fog are made (tests/engineLife.test.mjs has its own). */
  constructor({ canvas, view, calm = false, onRest = null, onFail = null, parts = {} }) {
    this.canvas = canvas
    this.view = view
    this.calm = calm
    this.onRest = onRest
    this.onFail = onFail
    this.minis = new Map() // on the field, by id
    this.made = new Map() // ready for the next one
    this.field = null // the one on screen, with who has just fallen
    this.wanted = null // the one to show
    this.asked = null // the last one shown, as it was asked for
    this.over = null // who the pointer is on
    this.victim = null // who the last words of the unit being described would hit
    this.frames = 0
    this.shown = 0
    this.losses = new Losses()
    this.renderer = (parts.renderer || webgl)(canvas)
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace
    this.renderer.setClearColor(0x0b0a0d, 1)
    this.renderer.info.autoReset = false
    this.renderer.debug.onShaderError = (gl, program) => { console.error('Battlefield engine:', gl.getProgramInfoLog(program)); this.broken = 'a shader did not compile' }
    this.pace = new Pace()
    this.level = this.pace.level
    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera()
    this.rig = new Rig(this.camera)
    this.tags = []
    this.light = lightUniforms()
    this.pixel = { value: 0.001 }
    this.army = new THREE.Group()
    this.bases = bases(MOST_UNITS, this.light)
    this.bases.renderOrder = 4
    this.marks = groundMarks(MOST_UNITS + 4)
    this.wards = wards(MOST_UNITS, this.light)
    this.plates = new Plates(MOST_PLATES)
    this.plots = new PlotScene(this.light)
    this.scene.add(this.plots.group, this.army, this.marks, this.bases, this.wards, this.plates.mesh)
    this.past = []
    this.fx = new Effects({
      scene: this.scene, light: this.light, budget: budgetOf(this.level), bodies: () => this.bodies, shake: (px, angle) => this.rig.push(px, angle), wake: () => this.wake(),
      felt: (key, kind, value) => { if (kind !== 'armor') this.fight.flinch(key.replace('card:', ''), kind === 'heal', value) },
    })
    this.fight = new Fight(this)
    this.tick = this.tick.bind(this)
    this.onLost = (event) => {
      event.preventDefault() // or it never comes back
      this.lost = true
      this.stop()
      if (this.losses.add(performance.now())) this.fail(`its context was lost ${this.losses.times.length} times in 2 min`)
      else this.waitForIt()
    }
    this.onBack = () => {
      clearTimeout(this.waiting)
      this.lost = false
      this.attempt(() => { if (this.arena) { this.raise(); this.wake() } })
    }
    this.onHidden = () => {
      if (document.hidden) { this.stop(); clearTimeout(this.waiting) }
      else if (this.lost) this.waitForIt()
      else if (this.wanted) this.setField(this.wanted)
      else this.wake()
    }
    canvas.addEventListener('webglcontextlost', this.onLost)
    canvas.addEventListener('webglcontextrestored', this.onBack)
    document.addEventListener('visibilitychange', this.onHidden)
    this.loading = Promise.all([
      import('../holograms/model/build.js'), import('../holograms/model/roster.js'), (parts.texture || texture)(mistImage), document.fonts?.load('900 20px Cinzel').catch(() => {}),
    ]).then(([build, { ROSTER }, mist]) => {
      if (this.gone) { mist?.dispose(); return }
      this.figures = new Figures({ ...build, ROSTER })
      this.mist = mist
    })
  }

  /** Nothing moves while nobody acts, but for the heroes' breath: the lightest level, or the player's own choice. */
  get still() { return this.calm || budgetOf(this.level).still }
  /** How deeply the heroes breathe (budget.js): not at all when the player asked for reduced motion. */
  get breath() { return this.calm ? 0 : budgetOf(this.level).breath }
  /** ms from one frame to the next while nobody acts; Infinity: nothing would change, and it sleeps. */
  get rest() {
    const { still, rest } = budgetOf(this.level)
    return this.calm || (still && !this.field?.heroes.length) ? Infinity : 1000 / rest
  }

  setCalm(calm) {
    if (calm === this.calm) return
    this.calm = calm
    this.wake()
  }

  /* ── The hall and the camera ── */

  /** The canvas or the free area changed: the camera, the hall and everyone's place are worked out again. */
  setView(view) {
    this.view = view
    if (!this.arena) return
    this.attempt(() => {
      this.frameUp()
      this.raise()
      // The page moved, not they
      for (const mini of this.minis.values()) mini.placed = false
      this.place()
    })
  }

  frameUp() {
    const { view, camera } = this, { width, height, area } = view
    this.ratio = pixelRatio(this.level, window.devicePixelRatio || 1)
    this.renderer.setPixelRatio(this.ratio)
    this.renderer.setSize(width, height, false)
    this.arrangement = arrangement(area.width, area.height)
    fitCamera(this.arrangement, view, undefined, camera)
    this.rig.settle(MIDDLE)
    this.pixel.value = pixelAtOne(camera, area.height)
    this.plates.setView(width, height, this.ratio)
    this.wards.userData.ratio.value = this.ratio
    this.aimFx()
  }

  /** The effects are asked for in the page's px: they need the camera of now, and where the canvas is. */
  aimFx() {
    const { width, height } = this.view
    this.fx.look(this.camera, { ...this.page, width, height }, this.ratio)
    this.standing = null
  }

  /** Where the corner of the canvas is on the page: { left, top }. */
  get page() { return this.view.page || { left: 0, top: 0 } }

  /** The canvas is somewhere else on the page. */
  stay(page) {
    if (page.left === this.page.left && page.top === this.page.top) return
    this.view = { ...this.view, page }
    if (this.arena) this.aimFx()
  }

  /** The hall, for the arrangement and the boards of now. */
  raise() {
    const { z } = this.arrangement, budget = budgetOf(this.level), old = this.arena
    this.rig.rest()
    this.arena = new Arena(this.renderer, {
      layout: this.arrangement, light: this.light, budget, mist: this.mist, reach: reachOf(this.camera, [z['theirs.ranged'] - 1.2, z['mine.ranged']]), eye: this.camera.position,
      boards: this.boards, pictures: this.pictures,
    })
    // It leaves the scene now, and lets go of its shaders once the new one has been drawn with them: none is compiled again
    if (old) { old.group.removeFromParent(); this.past.push(old) }
    this.arena.setLevel(budget, this.ratio)
    this.arena.setTurn(this.field?.turn !== 'theirs', true)
    this.scene.add(this.arena.group)
    this.fx.before(this.arena.wall)
    this.rig.lean()
  }

  /** The halls that the one on screen has taken the place of. */
  forget() { while (this.past.length) this.past.pop().dispose() }

  /** What each frame costs follows the level at once (budget.js); nobody and no number leaves the field. */
  setLevel(level) {
    this.level = level
    if (!this.arena) return
    const budget = budgetOf(level), { width, height } = this.view
    this.ratio = pixelRatio(level, window.devicePixelRatio || 1)
    this.renderer.setPixelRatio(this.ratio)
    this.plates.setView(width, height, this.ratio)
    this.wards.userData.ratio.value = this.ratio
    this.fx.setBudget(budget)
    this.aimFx()
    this.arena.setLevel(budget, this.ratio)
    for (const mini of this.minis.values()) mini.setLevel(budget)
    if (!this.field) return
    this.place()
    this.draw(performance.now()) // the canvas has just been emptied
  }

  /* ── The field ── */

  /**
   * Who is on the field now (field.js). It resolves when it is on screen, or when a newer one has taken
   * its place. The figures not seen before are made one per task, so that a full board never holds the
   * page; when all of them are there the field changes at once. With the page hidden, only the last is kept.
   */
  setField(field) {
    if (field !== this.fight.told) this.fight.news(field)
    this.wanted = field
    if (!this.busy) this.bringing = this.bring()
    return this.bringing
  }

  /** Ahead of a match (ahead.js): everything a first field waits for, with the figures of a field nobody sees. */
  rehearse(field) {
    this.trial = field
    if (!this.busy) this.bringing = this.bring()
    return this.bringing
  }

  /** The match it was made for has come: where it is seen, and who hears of it. */
  adopt({ view, calm, onRest, onFail }) {
    Object.assign(this, { view, calm, onRest, onFail })
    this.reframed = true // (once the first field is made: until then nobody sees it)
  }

  async rehearsal(field) {
    this.trial = null
    const old = () => this.gone || this.lost || document.hidden
    await this.compiled(() => primed(this.renderer))
    if (old()) return
    this.frameUp()
    this.raise()
    this.worn = null // (the boards of the match are not known yet)
    this.cast = [...field.units, ...field.heroes].map(unit => new Miniature(this.figures, unit, { light: this.light, pixel: this.pixel, budget: budgetOf(this.level) }))
    this.stage(field.heroes)
    for (const mini of this.cast) { mini.stand({ x: 0, y: 0, z: this.arrangement.middle }, 1); this.army.add(mini.root) }
    await Promise.race([Promise.all([this.fx.loading, ...this.cast.map(mini => this.figures.picture(mini.shared))]), wait(PICTURES_MS)])
    if (old()) return
    await this.compiled(() => this.renderer.compileAsync(this.scene, this.camera))
    // Two frames: the first draws one of each effect, unseen, and sends the textures to the graphics card (fx/index.js, compile)
    for (let i = 0; i < 2 && !old(); i++) {
      this.fx.update()
      this.renderer.render(this.scene, this.camera)
      await wait(0)
    }
  }

  /** The figures of the rehearsal go only when those of the match are there: the shaders they share are not let go of. */
  clearCast() {
    this.cast?.forEach(mini => mini.dispose())
    this.cast = null
  }

  async bring() {
    this.busy = true
    try {
      if (!this.figures) await this.loading
      if (this.trial && !this.arena && !this.gone && !document.hidden) await this.rehearsal(this.trial)
      while (this.wanted && !this.gone && !document.hidden) await this.prepare(this.wanted)
    } catch (error) {
      console.error('Battlefield engine:', error)
      this.fail(`the field was not made: ${error?.message || error}`)
    } finally { this.busy = false }
  }

  async prepare(field) {
    const old = () => this.gone || this.wanted !== field || document.hidden
    const worn = `${field.boards?.mine}|${field.boards?.theirs}`
    if (!this.arena || this.reframed || this.worn !== worn) {
      const pictures = await picturesOf(field.boards || {})
      if (old()) return
      Object.assign(this, { pictures, boards: field.boards || {}, worn })
      if (!this.arena) {
        await this.compiled(() => primed(this.renderer))
        if (old()) return
      }
      if (!this.arena || this.reframed) { this.reframed = false; this.frameUp() }
      this.raise()
    }
    const pictures = []
    for (const unit of [...field.units, ...field.heroes]) {
      const look = lookOf(unit), ready = this.made.get(unit.id)
      if (ready?.look === look) continue
      if (ready) { ready.dispose(); this.made.delete(unit.id) }
      if (this.minis.get(unit.id)?.look === look) continue
      const mini = new Miniature(this.figures, unit, { light: this.light, pixel: this.pixel, budget: budgetOf(this.level) })
      mini.look = look
      this.made.set(unit.id, mini)
      pictures.push(this.figures.picture(mini.shared))
      await wait(0)
      if (old()) return
    }
    if (!this.field) {
      const all = new THREE.Group()
      for (const mini of this.made.values()) all.add(mini.root)
      await Promise.race([Promise.all(pictures), wait(PICTURES_MS)])
      if (old()) return
      await this.compiled(() => Promise.all([this.renderer.compileAsync(this.scene, this.camera), this.renderer.compileAsync(all, this.camera, this.scene)]))
    }
    else pictures.forEach(picture => picture?.then(() => this.wake()))
    if (old()) return
    // (the field before was shown again meanwhile, and let go of someone this one has: once more, for them)
    if ([...field.units, ...field.heroes].some(u => !this.made.has(u.id) && !this.minis.has(u.id))) return
    this.wanted = null
    this.show(field)
  }

  /**
   * The shaders of a first field compile aside, while the page goes on: compiled at their first use, they would
   * hold it for seconds. Then all are asked what they take, before any is drawn with: asked one by one between
   * the first draws, each answer waits for the graphics card to finish the draw before it.
   */
  async compiled(start) {
    if (!this.renderer.compileAsync) return
    await Promise.race([start(), wait(COMPILE_MS)])
    if (this.gone || this.lost) return
    for (const program of this.renderer.info.programs) { program.getUniforms(); program.getAttributes() }
  }

  show(asked) {
    this.asked = asked
    const field = this.field = this.fight.shown(asked)
    const here = new Set([...field.units, ...field.heroes].map(u => u.id))
    for (const [id, mini] of this.minis) if (!here.has(id)) { mini.dispose(); this.minis.delete(id) }
    for (const [id, mini] of this.made) {
      if (!here.has(id)) { // made for the field that is still being prepared: who finishes dying meanwhile shows this one again
        if (!this.wanted) { mini.dispose(); this.made.delete(id) }
        continue
      }
      const before = this.minis.get(id)
      if (before) { // somebody else's now, or dressed otherwise: it goes from where it was
        Object.assign(mini.now, before.now)
        mini.placed = true
        before.dispose()
      } else mini.rises = this.fight.enter(mini)
      this.minis.set(id, mini)
      this.made.delete(id)
      this.army.add(mini.root)
    }
    this.clearCast()
    this.figures.trim()
    this.place()
  }

  /** What is seen of the fight goes to its end at once: the field as the match has it. */
  settle() {
    this.fight.settle()
    this.fx.clear()
    if (this.asked && this.arena) this.attempt(() => this.show(this.asked))
  }

  /** The ground each hero fights from (plots.js), where they stand. */
  stage(heroes) {
    const { arrangement: a } = this
    this.plots.set(heroes, hero => heroOfSide(a, hero.side), a.heroColumn / 2 + 0.2)
    this.plots.setLevel(budgetOf(this.level).motes)
  }

  /** Everyone goes to their slot, each showing its own state, and the numbers of all are set out. */
  place() {
    const { field, arrangement: a } = this
    if (!field) return
    const plates = []
    this.tags = []
    this.rig.rest()
    this.stage(field.heroes)
    for (const hero of field.heroes) {
      const mini = this.minis.get(hero.id)
      const spot = heroOfSide(a, hero.side)
      this.tell(mini, hero)
      mini.stand(spot, spot.scale)
      if (a.phone && !hero.fallen) this.heroLife(hero, spot, mini, plates)
    }
    // From the far row to the near one: a number of a near row is drawn over the ones behind
    for (const unit of [...field.units].sort((x, y) => a.z[x.row] - a.z[y.row])) {
      const mini = this.minis.get(unit.id), slot = slotOf(a, unit.row, unit.index, unit.count)
      this.tell(mini, unit)
      mini.stand(slot, a.unitScale, mini.rises)
      mini.rises = false // (once: framed again, it is just there)
      if (!unit.bare) this.number(unit, slot, mini, plates)
    }
    // No life is ever under anything, not even another number
    this.plates.set([...plates.filter(p => p.kind !== 'life'), ...plates.filter(p => p.kind === 'life')])
    this.rig.lean()
    this.arena.setTurn(field.turn === 'mine')
    this.lay()
    this.follow()
    this.wake()
  }

  tell(mini, unit) { mini.set(unit, this.over === unit.id, this.victim === unit.id) }

  /** What goes with each one, where it is now: its base, the dark and the signs under it, what guards or holds it. */
  lay() {
    const { field, victim } = this
    const stands = [], ground = [], kept = { immune: [], shielded: [], frozen: [] }
    for (const hero of field.heroes) {
      const { x, z } = this.minis.get(hero.id).now, sign = signOf(hero, victim)
      if (sign) ground.push({ x, z, raise: 0.004, size: 1.12, shade: 0, sign })
    }
    for (const unit of field.units) {
      const mini = this.minis.get(unit.id), { x, z, lift, dim } = mini.now, { theme } = mini, sign = signOf(unit, victim)
      stands.push({ x, y: lift, z, color: theme.ornament || unit.frame ? theme.ring : SIDE_RIM[unit.side], act: actOf(unit) / 2, ornament: theme.ornament, dim })
      ground.push({ x, z, act: sign === SIGN.acts ? ACT.none : actOf(unit), sign, shade: unit.bare ? 0 : Math.min(1, 1 - lift * 1.8), bright: field.aiming ? 0.4 : 1, color: RING })
      const feet = { x, y: LIFT + lift, z, tall: mini.tall }
      for (const state of Object.keys(kept)) if (unit[state]) kept[state].push(feet)
    }
    this.bases.userData.set(stands)
    this.marks.userData.set(ground)
    this.wards.userData.set(kept)
  }

  /** The numbers and the signs of a unit, where they are seen in its slot with the camera at rest. */
  number(unit, slot, mini, plates) {
    const { arrangement: a, camera, view } = this
    const at = (point) => project(camera, point, view.width, view.height)
    const { attack, life } = platesOf(a, pixelsPerUnit(camera, slot, view.width, view.height)), { height } = life
    const front = at({ x: slot.x, y: 0.04, z: slot.z + a.front }), left = { x: front.x + attack.x, y: front.y }, right = { x: front.x + life.x, y: front.y }
    const tag = { mini, home: at({ x: slot.x, y: 0, z: slot.z + a.front }), dx: 0, dy: 0 }
    this.tags.push(tag)
    const add = (kind, cell, x, y, w, h) => { if (cell) plates.push({ kind, cell, x, y, width: w, height: h, tag }) }
    // The signs of what it does: the first between the numbers, or over them where there is no room; the others up the side
    const gap = right.x - left.x - (attack.width + life.width) / 2, roomy = gap >= 15
    const size = roomy ? Math.min(17, gap - 1) : 12
    const signs = unit.signs.slice(0, roomy ? 3 : 1)
    signs.forEach((effect, i) => {
      const x = i === 0 ? (left.x + right.x) / 2 : right.x + life.width / 2 - size / 2, y = i === 0 ? (roomy ? left.y + 1 : left.y - height / 2 - 3) : right.y - height / 2 - 2 - (i - 0.5) * (size + 1)
      add('sign', this.plates.sign(effect, size), x, y, size + 2, size + 2)
    })
    add('attack', this.plates.number(unit.left.kind, unit.left.value, attack.width, attack.height), left.x, left.y, attack.width + 4, attack.height + 4)
    add('life', this.plates.number('life', unit.life, life.width, life.height), right.x, right.y, life.width + 4, life.height + 4)
  }

  /** On a phone the panels are far from who they are about: the life of a hero is at their feet as well. */
  heroLife(hero, spot, mini, plates) {
    const { view } = this, place = lifeAt(hero.side, spot), home = project(this.camera, place, view.width, view.height)
    const height = 24, width = hero.life > 99 ? 30 : 25, tag = { mini, rise: place.y, front: place.z - spot.z, home, dx: 0, dy: 0 }
    this.tags.push(tag)
    plates.push({ kind: 'life', cell: this.plates.number('life', hero.life, width, height), x: home.x, y: home.y, width: width + 4, height: height + 4, tag })
  }

  /** The camera or somebody moved: every number goes along with its unit, and the effects see it as it is now. */
  follow() {
    this.aimFx()
    const { camera, view, arrangement: a } = this
    for (const tag of this.tags) {
      const { x, z, lift } = tag.mini.now, now = project(camera, { x, y: lift + (tag.rise || 0), z: z + (tag.front ?? a.front) }, view.width, view.height)
      tag.dx = now.x - tag.home.x
      tag.dy = now.y - tag.home.y
    }
    this.boxes = null
    this.plates.move(!this.sliding && !this.moving)
  }

  /**
   * Where the figure of everyone is seen now, on the page (CSS px): { key, x, y: its middle, h: its height },
   * and where that is in the hall. What the effects of a fight are about (fx/index.js).
   */
  get bodies() {
    return this.standing ||= [...this.minis.values()].map((mini) => {
      const { lens } = this.fx, { x, y, z } = mini.feet, { tall, hero } = mini
      const feet = lens.see({ x, y, z }), head = lens.see({ x, y: y + tall * Math.cos(LEAN), z: z - tall * Math.sin(LEAN) }), h = (feet.y - head.y) * 1.09
      const away = !!mini.actor?.away
      return {
        id: mini.key, key: hero ? mini.key : `card:${mini.key}`, x: feet.x, y: feet.y - h * 0.46, h, depth: (feet.depth + head.depth) / 2, z,
        ground: away ? 0 : mini.ground, radius: away ? 0 : hero ? PLOT.radius : BASE.radius, aside: away ? mini.actor.aside : 0,
      }
    })
  }

  /** The point of the floor under a point of the page. */
  floorAt({ x, y }) { const { lens } = this.fx; return lens.lift(x, y, lens.floorDepth(x, y)) }

  /* ── The pointer ── */

  /** Where the pointer is on the page, from -1 to 1 each way; nothing: there is none (a finger, or it left). */
  look(x = 0, y = 0) {
    this.rig.look(x, y)
    if (this.sliding) this.start()
  }

  get sliding() { return (!this.still && this.rig.moving) || this.rig.pushed }

  /** Where each one is seen now, on the canvas. */
  get places() {
    // (who has fallen cannot be chosen any more)
    const there = (list) => list.filter(u => !u.fallen)
    return this.boxes ||= !this.field || !this.arena ? [] : boxesOf(this.arrangement, this.camera, this.view, { units: there(this.field.units), heroes: there(this.field.heroes) }, ({ id }) => {
      const { now, shared } = this.minis.get(id)
      return { x: now.x, y: now.lift, z: now.z, tall: shared.body.height }
    })
  }

  /** Who is at that point of the canvas (CSS px): the id of a unit or of a hero, or null. */
  at(x, y) { return pickAt(this.places, x, y) }

  /** What one of them takes of the canvas: { left, right, top, bottom }, or null. */
  rectOf(id) {
    const box = this.places.find(b => b.id === id)
    return box ? { ...box.figure, bottom: Math.max(box.figure.bottom, box.numbers?.bottom ?? 0) } : null
  }

  /** Who the pointer is on (an id, or null): it stands out, whatever its state. */
  hover(id) {
    if (id === this.over) return
    this.over = id
    for (const mini of this.minis.values()) this.tell(mini, mini.unit)
    this.wake()
  }

  /** Who the last words of the unit being described would hit now (an id, or null). */
  mark(id) {
    if (id === this.victim) return
    this.victim = id
    if (!this.field) return
    for (const mini of this.minis.values()) this.tell(mini, mini.unit)
    this.lay()
    this.wake()
  }

  /* ── The loop: every frame while something moves, some of them at rest (budget.js), none when nothing would change ── */

  wake() { this.dirty = true; this.start() }

  start() {
    if (this.frame || this.gone || this.lost || !this.field || document.hidden) return
    this.fresh = true
    this.frame = requestAnimationFrame(this.tick)
  }

  stop() {
    cancelAnimationFrame(this.frame)
    this.frame = 0
    this.pace.pause()
  }

  get idle() { return !this.dirty && !this.moving && !this.sliding && !this.fx.busy && !this.fight.busy && !this.arena?.turning }

  tick(now) {
    this.frame = 0
    if (this.fresh) { this.shown = now - 1000 / 60; this.fresh = false } // the time asleep is not a step
    let cost = 0
    const { rest } = this
    if (!this.idle || now - this.shown >= rest - 3) {
      const from = performance.now()
      if (!this.attempt(() => this.draw(now))) return
      cost = performance.now() - from
    }
    const level = this.pace.frame(now, cost)
    if (this.frames <= 1) this.pace.pause() // the first one makes the programs: it says nothing of the others
    if (level !== null && !this.attempt(() => this.setLevel(level))) return
    if (rest === Infinity && this.idle && !this.pace.climbing) { this.pace.pause(); return } // until wake()
    this.frame ||= requestAnimationFrame(this.tick)
  }

  draw(now) {
    if (!this.arena || !this.field || this.lost) return
    const seconds = Math.max(0, now - this.shown) / 1000, time = now / 1000, clock = performance.now(), { still, breath, minis } = this
    this.shown = now
    this.dirty = false
    if (this.fight.step(clock)) this.show(this.asked)
    let moved = false, acting = false
    this.moving = false
    for (const mini of minis.values()) {
      if (mini.go(seconds, this.calm)) moved = true
      if (mini.moving) this.moving = true
      if (mini.actor) acting = true
      mini.update(time, still, clock, seconds, breath)
      if (mini.hero) this.aura(mini, still ? null : time)
    }
    if (acting) this.standing = null // (whoever asks where somebody is wants to know it now)
    const slid = this.rig.update(seconds, still)
    if (moved) this.lay()
    if (moved || slid) this.follow()
    if (moved && !this.moving) this.onRest?.()
    this.arena.update(time, still, seconds)
    this.plots.update(time, still, this.camera)
    this.marks.userData.time.value = this.wards.userData.time.value = still ? 0 : time
    this.fx.update()
    this.renderer.info.reset()
    this.renderer.render(this.scene, this.camera)
    this.forget()
    this.frames++
    if (this.broken) throw new Error(this.broken)
  }

  /** What a hero gives the air of their ground: the magic they are trying, and the breath that leaves them, at that time (seconds; null: it is not seen). */
  aura(mini, time) {
    const { plots } = this, { unit: { side }, breath, actor } = mini, { hand, orb, staff, bolt } = mini.magic
    plots.magic(side, hand, orb, staff, bolt)
    const seen = mini.mesh.visible ? 1 - mini.uniforms.uDissolve.value : 0
    plots.stands(side, mini.point(0, 0, 0), seen, mini.point(0, 1, 0))
    if (mini.weapon) plots.wields(side, mini.blade, seen)
    if (mini.shield) plots.guards(side, mini.guarded, seen)
    if (breath.exhales && breath.way.mist && time !== null && (!actor?.busy || actor.lies)) plots.breathes(side, mini.mouth, 0.35 + 0.65 * breath.pant, time)
  }

  /* ── When it cannot go on ── */

  /** Does it, or gives up for good. */
  attempt(what) {
    try { what(); return !this.gone } catch (error) {
      console.error('Battlefield engine:', error)
      this.fail(error?.message || String(error))
      return false
    }
  }

  waitForIt() {
    clearTimeout(this.waiting)
    if (!document.hidden) this.waiting = setTimeout(() => this.fail('its context did not come back'), BACK_MS)
  }

  fail(reason) {
    if (this.gone) return
    console.warn('Battlefield engine: it gives up,', reason)
    this.dispose()
    this.onFail?.(reason)
  }

  /** The place of a unit on the page (CSS px): its figure, its base and its numbers. For the tools that take the pictures. */
  boxOf(side, lane, index) {
    const unit = this.field?.units.find(u => u.side === side && u.lane === lane && u.index === index)
    if (!unit) return null
    const { arrangement: a, camera, view } = this
    const slot = slotOf(a, unit.row, unit.index, unit.count), { page } = this
    const per = pixelsPerUnit(camera, slot, view.width, view.height)
    const head = project(camera, headOf(a, slot), view.width, view.height), foot = project(camera, { x: slot.x, y: 0, z: slot.z + BASE.radius }, view.width, view.height)
    const wide = per * a.spacing * 1.1, top = head.y - 8, bottom = foot.y + 14
    return { x: page.left + head.x - wide / 2, y: page.top + top, width: wide, height: bottom - top }
  }

  /** Where every figure and every number is seen on the page (CSS px): for the check of what covers what (scripts/campo/). */
  get drawn() {
    const { left, top } = this.page, edges = (l, r, t, b) => ({ left: left + l, right: left + r, top: top + t, bottom: top + b })
    return {
      view: this.view,
      figures: this.places.map(({ id, figure: f }) => ({ id, ...edges(f.left, f.right, f.top, f.bottom) })),
      plates: (this.plates.list || []).map(({ x, y, width: w, height: h, tag, kind }) => {
        const { id, side, lane, index } = tag.mini.unit
        return { id, side, lane, index, kind, ...edges(x + tag.dx - w / 2, x + tag.dx + w / 2, y + tag.dy - h / 2, y + tag.dy + h / 2) }
      }),
    }
  }

  /** What it is spending: for the measurement and for whoever reports a problem. */
  diagnostics() {
    const { info } = this.renderer
    return {
      level: LEVELS[this.level], still: this.still, ratio: this.renderer.getPixelRatio(), canvas: `${this.canvas.width}x${this.canvas.height}`,
      calls: info.render.calls, triangles: info.render.triangles, programs: info.programs?.length ?? 0, geometries: info.memory.geometries, textures: info.memory.textures,
      figures: this.minis.size, frames: this.frames, asleep: !this.frame, lost: !!this.lost, losses: this.losses.times.length, changes: this.pace.reasons,
    }
  }

  dispose() {
    if (this.gone) return
    this.leave?.() // (whoever shows the fight after it takes it from here: present.js)
    this.gone = true
    this.stop()
    clearTimeout(this.waiting)
    this.canvas.removeEventListener('webglcontextlost', this.onLost)
    this.canvas.removeEventListener('webglcontextrestored', this.onBack)
    document.removeEventListener('visibilitychange', this.onHidden)
    for (const mini of [...this.minis.values(), ...this.made.values()]) mini.dispose()
    this.minis.clear()
    this.made.clear()
    this.clearCast()
    this.figures?.dispose()
    this.fx.dispose()
    this.arena?.dispose()
    this.forget()
    this.plates.dispose()
    this.wards.userData.dispose()
    this.plots.dispose()
    for (const mesh of [this.bases, this.marks]) { mesh.geometry.dispose(); mesh.material.dispose() }
    this.mist?.dispose()
    this.renderer.dispose()
    this.renderer.forceContextLoss()
  }
}
