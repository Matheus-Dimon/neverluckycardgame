/*
 * The five heroes of the main menu: the same miniatures of the field (miniature.js), on their own ground
 * (plotScene.js) and in their own stance (stances.js), seen from the front, on a canvas with nothing behind
 * them: the hall is the menu's (src/menu). It is a download of its own, asked for once the menu is on
 * screen; until it draws, and wherever it cannot, the menu shows their pictures (menu/MenuHeroes.jsx).
 *
 *   const stage = new MenuStage({ canvas, looks, calm, level, onReady, onFail })
 *   stage.setView(width, height); stage.see(false)  // out of sight: it draws nothing
 *   stage.wear(looks)                               // { guerreiro: { skin, weapon }, ... }: only who changed is made again
 *   stage.look(px); stage.over('mago')              // how far from the middle the pointer is, and who is under it; null: nowhere, nobody
 *   stage.act('mago', dance)                        // a blow or a spell for nobody, or that dance (holograms/dances.js)
 *   stage.dispose()                                 // leaving the menu frees the graphics card for the match
 *
 * calm: nothing moves (reduced motion): one picture is drawn, and no more.
 *
 * The menu never waits for it: each thing it is made of is made in a task of its own, and the graphics card is
 * never asked a question while it works, which on a cold machine held the page for as long as that lasted
 * (seconds). onReady comes when the first picture has really been drawn. Until then time does not run, so that
 * picture is always the same: picture() copies it, for whoever comes back to the menu.
 */
import * as THREE from 'three'
import { danceOf } from '../holograms/dances.js'
import { heroCard } from '../holograms/figures.js'
import { skinPortrait } from '../utils/cosmeticLook.js'
import { budgetOf, pixelRatio } from './budget.js'
import { pixelAtOne } from './layout.js'
import { FIRE, lightUniforms } from './light.js'
import { Figures, Miniature } from './miniature.js'
import { PlotScene } from './plotScene.js'
import { blowOf, shotOf } from './poses.js'
import { wait } from './stances.js'

THREE.ColorManagement.enabled = false // as in engine/index.js

const FRAME_MS = 1000 / 30
const PICTURES_MS = 3000
const ASK_MS = 20 // between two looks at whether the graphics card has finished
const BEGUN = 20 // seconds: what drifts and glows has been doing it for a while
/* From left to right, as far from one another. Who, where (across, along), which way each one looks (0: at the player) and how far into their loop each begins, so that no two do the same */
export const CAST = [
  { portrait: 'guerreiro', x: -1.48, z: -0.05, facing: 0.34, from: 0, plots: 0, side: 'mine' },
  { portrait: 'sacerdotisa', x: -0.74, z: -0.62, facing: 0.16, from: 3.7, plots: 1, side: 'theirs' },
  { portrait: 'mago', x: 0, z: 0.3, facing: -0.12, from: 5.6, plots: 1, side: 'mine' },
  { portrait: 'encantadora', x: 0.74, z: -0.62, facing: -0.26, from: 1.1, plots: 2, side: 'mine' },
  { portrait: 'arqueiro', x: 1.48, z: -0.05, facing: -0.42, from: 2.4, plots: 0, side: 'theirs' },
]
const TALL = 1.72, WIDE = 4.25 // what has to be seen of them
const FEET = 0.36 // how much of the floor in front of them
const FOV = 20, PITCH = 0.2
/* What each one does when touched: the blow or the shot of a match, with nobody in front of them. ms until it lands, ms it flies */
const GESTURE = {
  guerreiro: { style: 'melee', lands: 760, step: 0.42 },
  mago: { style: 'cast', lands: 900, flies: 260, school: 'arcane' },
  arqueiro: { style: 'bow', lands: 860, flies: 200 },
  sacerdotisa: { style: 'cast', lands: 900, flies: 260, school: 'holy' },
  encantadora: { style: 'cast', lands: 900, flies: 260, school: 'arcane' },
}
const TURN = 0.22 // how soon they look at the pointer (s)
const POKES = 3, POKED_MS = 2600 // touched that many times in that long, they lose their balance
const NOWHERE = { x: 0, y: -9, z: 0 }, UNARMED = { from: NOWHERE, to: NOWHERE, hub: NOWHERE }

const rest = () => new Promise(done => setTimeout(done, 0)) // the menu goes on answering

/*
 * What a figure holds is marked with one byte in each corner. The graphics card (Direct3D) has no such number: it
 * would have the whole shader compiled again, for bytes, at the first draw, with everything else waiting for it.
 */
function plain(geometry) {
  const mark = geometry.getAttribute('aProp')
  if (mark && !(mark.array instanceof Float32Array)) geometry.setAttribute('aProp', new THREE.BufferAttribute(Float32Array.from(mark.array), 1))
}

export class MenuStage {
  constructor({ canvas, looks = {}, calm = false, level = 0, onReady = null, onFail = null, renderer = null }) {
    Object.assign(this, { canvas, looks, pointer: null, calm, onReady, onFail, budget: budgetOf(level), level, seen: true })
    this.renderer = renderer || new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, stencil: true }) // (the tests bring their own)
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace
    this.renderer.setClearColor(0, 0)
    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 60)
    this.light = lightUniforms()
    this.light.nlHaze.value.w = -50 // no fog here
    this.pixel = { value: 0.001 }
    this.plots = [0, 1, 2].map(() => new PlotScene(this.light)) // (two in each: a side of the field apiece)
    this.plots.forEach(plots => this.scene.add(plots.group))
    this.minis = []
    this.time = BEGUN
    this.tick = this.tick.bind(this)
    this.onLost = (event) => { event.preventDefault(); this.fail('its context was lost') }
    this.onHidden = () => this.wake()
    canvas.addEventListener('webglcontextlost', this.onLost)
    document.addEventListener('visibilitychange', this.onHidden)
    this.raise().catch(error => this.fail(error?.message || String(error)))
  }

  /** calm, or a device that struggles: a still picture. */
  get still() { return this.calm || this.budget.still }

  async raise() {
    const [build, { ROSTER }] = await Promise.all([import('../holograms/model/build.js'), import('../holograms/model/roster.js')])
    if (this.gone) return
    this.figures = new Figures({ ...build, ROSTER })
    const pictures = []
    for (const one of CAST) {
      const mini = this.make(one)
      this.scene.add(mini.root)
      this.minis.push(mini)
      pictures.push(this.figures.picture(mini.shared))
      await rest() // one figure per task
      if (this.gone) return
    }
    this.stand()
    // (one that comes later than that is one more to draw, also for who stands still)
    const worn = Promise.all(pictures).then(() => { this.dirty = true; this.wake() })
    await Promise.race([worn, new Promise(done => setTimeout(done, PICTURES_MS))])
    if (this.gone) return
    await this.prepare()
    if (this.gone) return
    this.raised = true
    this.wake()
    this.wear(this.looks) // (they may have changed clothes meanwhile)
  }

  /** One of them, in what they wear now. */
  make(one) {
    const { skin = null, weapon = null } = this.looks[one.portrait] || {}
    const unit = { id: `hero:menu-${one.portrait}`, side: one.side, hero: true, skin, frame: null, weapon, card: heroCard(skinPortrait(skin, one.portrait)) }
    const mini = new Miniature(this.figures, unit, { light: this.light, pixel: this.pixel, budget: this.budget })
    mini.one = one
    mini.facing = mini.yaw.rotation.y = one.facing - (mini.shared.body.yaw || 0)
    mini.leans = mini.lean.rotation.x = 0 // (the field leans them back, for a camera that looks from high up)
    mini.waited = this.still ? 0 : one.from
    wait(mini.stance, mini.waited, mini.poise) // (there already, not on the way to it)
    mini.set(unit)
    plain(mini.shared.geometry)
    return mini
  }

  /** Whether that one is still in other clothes than those asked for. */
  stale({ one, unit }) {
    const { skin = null, weapon = null } = this.looks[one.portrait] || {}
    return unit.skin !== skin || unit.weapon !== weapon
  }

  /** What each one wears: who changed is made again, out of sight, and takes their own place once ready. */
  async wear(looks) {
    this.looks = looks
    if (!this.raised || this.changing) return // (it is looked at again when that ends)
    this.changing = true
    try {
      for (let n; !this.gone && (n = this.minis.findIndex(mini => this.stale(mini))) >= 0;) {
        const mini = this.make(this.minis[n].one)
        await Promise.race([this.figures.picture(mini.shared), new Promise(done => setTimeout(done, PICTURES_MS))])
        if (!this.gone) await this.renderer.compileAsync(mini.root, this.camera, this.scene)
        if (this.gone) return void mini.dispose()
        const [old] = this.minis.splice(n, 1, mini)
        mini.waited = old.waited
        if (this.under === mini.one.portrait) mini.set(mini.unit, true)
        this.scene.add(mini.root)
        old.dispose()
        this.figures.trim(12)
        this.stand()
        this.dirty = true
        this.wake()
        if (this.told && !this.still && this.seen) this.strike(mini, performance.now()) // it is shown off
      }
    } catch (error) { console.warn('Menu stage: they stay as they were,', error?.message || error) } finally { this.changing = false }
  }

  /* ── Who is touched ── */

  /** How far from the middle of the hall the pointer is, in px of the page: they look that way. null: it is not here. */
  look(px) { this.pointer = px === null || !this.unit ? null : px / this.unit }

  /** Who the pointer is on: outlined, and a little larger. */
  over(portrait) {
    if (this.under === portrait) return
    this.under = portrait
    for (const mini of this.minis) mini.set(mini.unit, mini.one.portrait === portrait)
    this.dirty = true
    this.wake()
  }

  /** They do what they do in a match, for nobody, or that dance. Returns whether they are seen doing it. */
  act(portrait, dance = null) {
    const mini = this.minis.find(({ one }) => one.portrait === portrait), now = performance.now()
    if (!mini || !this.told || this.still || !this.seen) return false
    mini.pokes = [...(mini.pokes || []).filter(at => now - at < POKED_MS), now]
    const actor = mini.acts(now)
    if (actor.reel) return false
    if (mini.pokes.length > POKES && !actor.act) { // enough
      mini.pokes = []
      actor.dance = null
      actor.reels(1, now)
      return true
    }
    if (actor.act) return false
    const def = danceOf(dance)
    if (def) actor.dance = { def, start: now, fired: 0, burst: null }
    else this.strike(mini, now)
    this.wake()
    return true
  }

  /** The blow or the shot of a match, for nobody. */
  strike(mini, now) {
    const { style, lands, flies, school = null, step = 0 } = GESTURE[mini.one.portrait], { x, z } = mini.now, actor = mini.acts(now)
    const plan = style === 'melee' ? blowOf(lands, 4) : shotOf(style, lands, flies, { hero: true, heavy: !!mini.weapon?.heavy })
    actor.begin(plan, { at: step ? { x: x * 0.92, z: z + step } : null, to: { x: x * 0.7, z: z + 3 }, start: now, school })
    actor.colour(school)
  }

  /** How far apart they stand, on the page. */
  get apart() { return CAST.at(-1).x / 2 * (this.close || 1) * (this.unit || 0) }

  /**
   * What the graphics card has to do once (a shader, the first draw with it, a shape, a picture), a piece at a
   * time and out of sight: while it is at one, the whole page waits for its next picture.
   */
  async prepare() {
    const { renderer, scene, camera } = this, parts = [], asked = new Set()
    scene.traverse(part => { if (part.material && part.visible) parts.push(part) })
    for (const part of parts) {
      await renderer.compileAsync(part, camera, scene)
      if (this.gone) return
      // What each shader takes is asked now: asked at its first draw, the answer waits for the draws before it
      for (const program of renderer.info.programs) if (!asked.has(program)) { asked.add(program); program.getUniforms(); program.getAttributes() }
    }
    for (const part of parts) part.visible = false
    for (const part of parts) {
      part.visible = true
      renderer.render(scene, camera)
      await this.done()
      if (this.gone) return
    }
  }

  /** When the graphics card has made all it was asked for: it is looked at now and then, never waited for. */
  async done() {
    const gl = this.renderer.getContext(), mark = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
    gl.flush()
    do await new Promise(then => setTimeout(then, ASK_MS))
    while (!this.gone && mark && gl.getSyncParameter(mark, gl.SYNC_STATUS) !== gl.SIGNALED)
    gl.deleteSync(mark)
  }

  /** Each in their place: closer together where the hall is narrow. */
  stand() {
    const close = this.close || 1
    for (const mini of this.minis) mini.stand({ x: mini.one.x * close, z: mini.one.z * (2 - close) }, 1)
    this.minis.forEach(mini => { mini.placed = false })
    this.plots.forEach((plots, n) => {
      const here = this.minis.filter(mini => mini.one.plots === n)
      if (here.length) plots.set(here.map(mini => mini.unit), hero => { const { one } = here.find(mini => mini.unit === hero); return { x: one.x * close, z: one.z * (2 - close), scale: 1 } }, 0.62 * close)
      plots.setLevel(this.budget.motes * 0.6)
    })
  }

  setView(width, height) {
    if (!width || !height || this.gone || (width === this.width && height === this.height)) return
    Object.assign(this, { width, height })
    this.renderer.setPixelRatio(pixelRatio(this.level, window.devicePixelRatio || 1))
    this.renderer.setSize(width, height, false)
    const { camera } = this, aspect = width / height, half = Math.tan((FOV * Math.PI) / 360)
    // As close as lets all of them in; in a narrow hall they stand closer
    this.close = Math.max(0.72, Math.min(1, aspect / 1.5))
    const far = Math.max((TALL + FEET) / (2 * half), (WIDE * this.close) / (2 * half * aspect)), seen = far * half * 2
    camera.aspect = aspect
    const middle = seen / 2 - FEET // their feet always as far from the lower edge
    camera.position.set(0, middle + Math.sin(PITCH) * far, Math.cos(PITCH) * far)
    camera.lookAt(0, middle, 0)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    this.pixel.value = pixelAtOne(camera, height)
    this.unit = height / seen // px of the page in one of the scene, where they stand
    this.stand()
    this.dirty = true
    this.wake()
  }

  /** Whether the menu's hall is on the screen (a phone scrolls past it). */
  see(seen) { this.seen = seen; this.wake() }

  wake() {
    if (this.frame || this.gone || !this.raised || this.unveiling || !this.width || !this.seen || document.hidden) return
    this.shown = 0
    this.frame = requestAnimationFrame(this.tick)
  }

  tick(now) {
    this.frame = 0
    if (this.gone || !this.seen || document.hidden) return
    if (!this.shown || now - this.shown >= FRAME_MS - 3) {
      try { this.draw(now) } catch (error) { console.error('Menu stage:', error); this.fail(error?.message || String(error)); return }
    }
    if (!this.told && !this.settling) { this.unveil(); return }
    if (!this.told || !this.still || this.settling > 0) this.frame = requestAnimationFrame(this.tick)
  }

  /** The first picture is shown when it has really been made, and until then no other is asked for. */
  async unveil() {
    this.unveiling = true
    await this.done()
    if (this.gone) return
    this.unveiling = false
    this.told = true
    this.onReady?.()
    this.wake()
  }

  /** A copy of the first picture (ImageBitmap): asked for in onReady. */
  picture() {
    this.shown = 0
    this.draw(performance.now()) // (what was drawn before has already gone to the screen)
    return createImageBitmap(this.canvas)
  }

  draw(now) {
    const seconds = this.told && this.shown ? Math.min(0.1, (now - this.shown) / 1000) : 0, time = this.time += seconds, { still } = this
    this.shown = now
    // Two fires, one at each side, as those of the hall
    ;[-1, 1].forEach((side, i) => {
      const flicker = still ? 1 : 0.92 + 0.06 * Math.sin(time * 7.1 + i * 2.1) + 0.05 * Math.sin(time * 12.3 + i * 4.7)
      this.light.nlTorch.value[i].set(side * 2.15, 1.2, 0.7, 1.05 * flicker)
      this.light.nlFlame.value[i].set(...FIRE)
    })
    for (const mini of this.minis) {
      if (!still) this.turn(mini, seconds)
      mini.go(seconds, still)
      mini.update(time, still, now, seconds)
      const plots = this.plots[mini.one.plots], { hand, orb, staff, bolt } = mini.magic
      plots.magic(mini.unit.side, hand, orb, staff, bolt)
      plots.stands(mini.unit.side, mini.point(0, 0, 0), 1, mini.point(0, 1, 0))
      plots.wields(mini.unit.side, mini.blade || UNARMED, mini.lit ? 1 : 0)
      plots.guards(mini.unit.side, mini.guarded || UNARMED, mini.shield ? 1 : 0)
    }
    this.plots.forEach(plots => plots.update(time, still, this.camera))
    this.renderer.render(this.scene, this.camera)
    // Still, a few frames: where each hand is follows from the frame before
    this.settling = this.dirty ? 3 : Math.max(0, (this.settling || 0) - 1)
    this.dirty = false
  }

  /** They look at who is watching, wherever the pointer goes. */
  turn(mini, seconds) {
    const { one, shared: { body } } = mini, { pointer } = this
    const to = (pointer === null ? one.facing : one.facing * 0.3 + Math.atan2(pointer - mini.now.x, 2.4) * 0.55) - (body.yaw || 0)
    if (Math.abs(to - mini.facing) < 1e-4) return
    mini.facing += (to - mini.facing) * (1 - Math.exp(-seconds / TURN))
    if (!mini.actor) mini.yaw.rotation.y = mini.facing
  }

  fail(reason) {
    if (this.gone) return
    console.warn('Menu stage: the pictures stay,', reason)
    this.dispose()
    this.onFail?.(reason)
  }

  dispose() {
    if (this.gone) return
    this.gone = true
    cancelAnimationFrame(this.frame)
    this.canvas.removeEventListener('webglcontextlost', this.onLost)
    document.removeEventListener('visibilitychange', this.onHidden)
    this.minis.forEach(mini => mini.dispose())
    this.scene.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.() })
    this.figures?.dispose()
    this.renderer.dispose()
    this.renderer.forceContextLoss() // a match needs the context: it is not left to the collector
  }
}
