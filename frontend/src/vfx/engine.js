import { Buffer, BufferImageSource, BufferUsage, Container, Geometry, GlProgram, Mesh, Shader } from 'pixi.js'
import { quality } from '../utils/quality.js'
import { reducedMotion } from '../utils/heroMotion.js'
import { PARTICLE_FRAGMENT, PARTICLE_VERTEX, RIBBON_FRAGMENT, RIBBON_VERTEX } from './shaders.js'
import { CELL, COLS, ROWS, SPRITE, atlasSteps, noisePixels, rampPixels, rampRow } from './textures.js'

/*
 * The particle engine of the effects, inside the CombatFX canvas (no second WebGL context): three
 * pools of instanced quads (ground marks, matter, light) drawn in three calls, a fourth mesh of
 * ribbons, and the flashes that light the cards beneath the canvas (a DOM layer blended into them).
 * Pools are fixed, so nothing is allocated per particle; with nothing alive the meshes are hidden and
 * CombatFX lets the ticker sleep.
 */
const STRIDE = 28
/** Particles per pool at each quality level (utils/quality.js). */
const CAPS = { ground: [96, 64, 40], mid: [1500, 1000, 600], top: [1500, 1000, 600] }
/** Vertices for the ribbons of one frame, by level: many blows or cures at once fill them. */
const RIBBON_VERTS = [4800, 3600, 3000]
const RIBBON_STRIDE = 10
/** From how many ribbons on the spare ones are left out, by level. */
const CROWD = [18, 12, 10]
const LIGHTS = 8

/** How much of everything this device draws: fewer and smaller on phones and slow devices. */
export const load = () => [1, 0.7, 0.45][quality.level] * (Math.min(window.innerWidth, window.innerHeight) < 600 ? 0.7 : 1)

const source = ({ data, width, height }, over = {}) => new BufferImageSource({
  resource: data, width, height, format: 'rgba8unorm', alphaMode: 'no-premultiply-alpha', scaleMode: 'linear', ...over,
})

class Pool {
  constructor(cap, shader, quad, index) {
    this.data = new Float32Array(cap * STRIDE)
    this.until = new Float64Array(cap) // engine time at which each slot is free again
    this.top = 0 // slots in use: what is drawn and uploaded
    this.next = 0
    this.dirty = false
    this.buffer = new Buffer({ data: this.data, usage: BufferUsage.VERTEX | BufferUsage.COPY_DST })
    const at = (i) => ({ buffer: this.buffer, format: 'float32x4', stride: STRIDE * 4, offset: i * 16, instance: true })
    this.geometry = new Geometry({
      attributes: {
        aPosition: { buffer: quad, format: 'float32x2' },
        aMove: at(0), aLife: at(1), aForce: at(2), aShape: at(3), aLook: at(4), aTint: at(5), aMore: at(6),
      },
      indexBuffer: index,
      instanceCount: 1,
    })
    this.mesh = new Mesh({ geometry: this.geometry, shader })
  }

  /** The lowest free slot, or -1 when all are busy. */
  slot(now) {
    for (let i = this.next; i < this.until.length; i++) {
      if (this.until[i] <= now) { this.next = i + 1; return i }
    }
    this.next = this.until.length
    return -1
  }

  step(now) {
    this.next = 0
    while (this.top > 0 && this.until[this.top - 1] <= now) this.top--
    this.geometry.instanceCount = this.top
    this.mesh.visible = this.top > 0
    if (this.dirty && this.top > 0) this.buffer.update(this.top * STRIDE * 4)
    this.dirty = false
  }

  clear() {
    this.until.fill(0)
    this.top = this.next = 0
    this.step(0)
  }
}

/** The ribbons of one frame, written as triangles. */
class Strips {
  constructor(shader, room) {
    this.room = room
    this.data = new Float32Array(room * RIBBON_STRIDE)
    this.count = 0
    this.drawn = 0
    this.style = { row: 0, add: 1, erode: 0, seed: 0 }
    this.buffer = new Buffer({ data: this.data, usage: BufferUsage.VERTEX | BufferUsage.COPY_DST })
    const at = (format, offset) => ({ buffer: this.buffer, format, stride: RIBBON_STRIDE * 4, offset })
    this.geometry = new Geometry({ attributes: { aPosition: at('float32x2', 0), aUvc: at('float32x4', 8), aFx: at('float32x4', 24) } })
    this.mesh = new Mesh({ geometry: this.geometry, shader })
  }

  vertex(x, y, s, v, u, a, style) {
    const i = this.count++ * RIBBON_STRIDE, d = this.data
    d[i] = x; d[i + 1] = y; d[i + 2] = s; d[i + 3] = v; d[i + 4] = u; d[i + 5] = a
    d[i + 6] = style.row; d[i + 7] = style.add; d[i + 8] = style.erode; d[i + 9] = style.seed
  }

  /**
   * A strip through points { x, y, w: width, s: 0..1 along, u: ramp, a: alpha }; only the first `n` when
   * given (a list kept from frame to frame, see kit.js thread). style: { ramp, add, erode, seed }.
   */
  strip(points, { ramp = 'white', add = 1, erode = 0, seed = 0 } = {}, n = points.length) {
    if (n < 2 || this.count + (n - 1) * 6 > this.room) return
    const { style } = this
    style.row = rampRow(ramp); style.add = add; style.erode = erode; style.seed = seed
    let q = null, qlx = 0, qly = 0, qrx = 0, qry = 0
    for (let i = 0; i < n; i++) {
      const p = points[i], a = points[i ? i - 1 : 0], b = points[i < n - 1 ? i + 1 : i]
      const dx = b.x - a.x, dy = b.y - a.y, half = p.w / 2 / (Math.hypot(dx, dy) || 1)
      const lx = p.x - dy * half, ly = p.y + dx * half, rx = p.x + dy * half, ry = p.y - dx * half
      if (q) {
        this.vertex(qlx, qly, q.s, -1, q.u, q.a, style)
        this.vertex(qrx, qry, q.s, 1, q.u, q.a, style)
        this.vertex(lx, ly, p.s, -1, p.u, p.a, style)
        this.vertex(lx, ly, p.s, -1, p.u, p.a, style)
        this.vertex(qrx, qry, q.s, 1, q.u, q.a, style)
        this.vertex(rx, ry, p.s, 1, p.u, p.a, style)
      }
      q = p; qlx = lx; qly = ly; qrx = rx; qry = ry
    }
  }

  step() {
    if (this.count < this.drawn) this.data.fill(0, this.count * RIBBON_STRIDE, this.drawn * RIBBON_STRIDE)
    const used = Math.max(this.count, this.drawn)
    this.mesh.visible = this.count > 0
    if (used > 0) this.buffer.update(used * RIBBON_STRIDE * 4)
    this.drawn = this.count
    this.count = 0
  }
}

class Engine {
  constructor() {
    this.app = null
    this.root = null
    this.ribbons = []
    this.epoch = 0
    this.onWake = null
    this.host = null
    this.lights = []
    this.tick = this.tick.bind(this)
  }

  get ready() { return !!this.root && this.painted }
  /** Whether many blows or cures are drawn at once: the ribbons that can be spared are then left out. */
  get crowded() { return this.ribbons.length > CROWD[quality.level] }
  /** Whether anything is still on the canvas or about to be. */
  get busy() { return !!this.root && (this.ribbons.length > 0 || Object.values(this.pools).some(pool => pool.top > 0)) }

  now() { return (performance.now() - this.epoch) / 1000 }

  /**
   * With nothing alive, time starts over (the shader keeps small numbers) and the pools with it:
   * what is left in them was born on the old clock and would play again.
   */
  rewind() {
    this.epoch = performance.now()
    for (const pool of Object.values(this.pools)) { pool.until.fill(0); pool.top = pool.next = 0 }
  }

  /** Builds textures, shaders and pools on a Pixi app (WebGL 2); one invisible frame compiles them. */
  attach(app) {
    if (this.root) return
    if (app.renderer.context?.webGLVersion === 1) return
    const atlas = { data: new Uint8Array(CELL * COLS * CELL * ROWS * 4), width: CELL * COLS, height: CELL * ROWS }
    this.textures = {
      atlas: source(atlas, { autoGenerateMipmaps: true }),
      ramps: source(rampPixels()),
      noise: source(noisePixels(), { addressMode: 'repeat' }),
    }
    this.globals = () => ({ uNow: { value: 0, type: 'f32' }, uRes: { value: new Float32Array([1, 1]), type: 'vec2<f32>' } })
    this.particleShader = new Shader({
      glProgram: GlProgram.from({ vertex: PARTICLE_VERTEX, fragment: PARTICLE_FRAGMENT, name: 'vfx-particles' }),
      resources: { uAtlas: this.textures.atlas, uRamps: this.textures.ramps, globals: this.globals() },
    })
    this.ribbonShader = new Shader({
      glProgram: GlProgram.from({ vertex: RIBBON_VERTEX, fragment: RIBBON_FRAGMENT, name: 'vfx-ribbons' }),
      resources: { uRamps: this.textures.ramps, uNoise: this.textures.noise, globals: this.globals() },
    })
    this.quad = new Buffer({ data: new Float32Array([-0.5, -0.5, 0.5, -0.5, 0.5, 0.5, -0.5, 0.5]), usage: BufferUsage.VERTEX | BufferUsage.COPY_DST })
    this.index = new Buffer({ data: new Uint16Array([0, 1, 2, 0, 2, 3]), usage: BufferUsage.INDEX | BufferUsage.COPY_DST })
    const level = quality.level
    this.pools = Object.fromEntries(Object.entries(CAPS).map(([name, caps]) => [name, new Pool(caps[level], this.particleShader, this.quad, this.index)]))
    this.strips = new Strips(this.ribbonShader, RIBBON_VERTS[level])
    this.root = new Container()
    this.root.addChild(this.pools.ground.mesh, this.pools.mid.mesh, this.strips.mesh, this.pools.top.mesh)
    app.stage.addChild(this.root)
    this.app = app
    this.epoch = performance.now()
    app.ticker.add(this.tick)
    this.paint(atlasSteps(atlas.data))
  }

  /**
   * Paints the atlas a few milliseconds at a time: all at once it would freeze the page, for seconds
   * on a slow phone. Until it is done the engine is not ready and CombatFX plays its films instead.
   */
  paint(steps) {
    this.steps = steps
    this.painted = false
    const slice = () => {
      if (this.steps !== steps) return // detached meanwhile
      const until = performance.now() + 8
      while (performance.now() < until) {
        if (!steps.next().done) continue
        this.textures.atlas.update()
        this.painted = true
        return
      }
      setTimeout(slice, 0)
    }
    setTimeout(slice, 0)
  }

  /** The first draw compiles the shaders: call it once, before render(), then settle(). */
  warm() {
    if (!this.root) return
    for (const pool of Object.values(this.pools)) { pool.geometry.instanceCount = 1; pool.mesh.visible = true }
    this.strips.mesh.visible = true
  }

  settle() {
    if (!this.root) return
    for (const pool of Object.values(this.pools)) pool.step(this.now())
    this.strips.mesh.visible = false
  }

  detach() {
    this.app?.ticker?.remove(this.tick)
    this.steps = null
    this.painted = false
    this.ribbons = []
    for (const light of this.lights) light.remove()
    this.lights = []
    if (this.root) {
      this.root.destroy({ children: true })
      for (const pool of Object.values(this.pools)) { pool.geometry.destroy(); pool.buffer.destroy() }
      this.strips.geometry.destroy()
      this.strips.buffer.destroy()
      this.quad.destroy()
      this.index.destroy()
      this.particleShader.destroy()
      this.ribbonShader.destroy()
      for (const texture of Object.values(this.textures)) texture.destroy()
    }
    this.root = null
    this.pools = null
    this.app = null
  }

  /**
   * One particle. layer: 'ground' (marks under everything), 'mid' (matter), 'top' (light).
   * Sizes in px; drag per second; g: pull down (negative: rises); turb: swirl in px at frequency freq;
   * erode: how much is eaten away by the end; u0→u1: colour along the ramp; floor: y it bounces on.
   */
  emit(layer, {
    x, y, vx = 0, vy = 0, delay = 0, life = 0.5, size = 16, end = size, drag = 0, g = 0, turb = 0, freq = 0.03,
    sprite = 'glow', ramp = 'white', stretch = 0, spin = 0, rot, alpha = 1, add = layer === 'top' ? 1 : 0,
    erode = 0, u0 = 0, u1 = u0, floor = 0, swirl = 0, twinkle = 0, aspect = 1, fade = 0.05,
  }) {
    if (!this.root) return
    if (!this.busy) this.rewind()
    const pool = this.pools[layer]
    const now = this.now()
    const i = pool.slot(now)
    if (i < 0) return
    const d = pool.data, o = i * STRIDE
    const birth = now + delay
    d[o] = x; d[o + 1] = y; d[o + 2] = vx; d[o + 3] = vy
    d[o + 4] = birth; d[o + 5] = life; d[o + 6] = size; d[o + 7] = end
    d[o + 8] = drag; d[o + 9] = g; d[o + 10] = turb; d[o + 11] = freq
    d[o + 12] = SPRITE[sprite] ?? 0; d[o + 13] = rampRow(ramp); d[o + 14] = stretch; d[o + 15] = spin
    d[o + 16] = alpha; d[o + 17] = add; d[o + 18] = erode; d[o + 19] = Math.random()
    d[o + 20] = u0; d[o + 21] = u1; d[o + 22] = rot ?? Math.random() * Math.PI * 2; d[o + 23] = floor
    d[o + 24] = swirl; d[o + 25] = twinkle; d[o + 26] = aspect; d[o + 27] = fade
    pool.until[i] = birth + life
    if (i >= pool.top) pool.top = i + 1
    pool.dirty = true
    this.onWake?.()
  }

  /**
   * A ribbon drawn every frame: draw(strips, age in s) until it returns false. spare: a flourish, that
   * does not begin when too many are drawn at once (a whole side healed: all alike, none half done).
   */
  ribbon(draw, delay = 0, spare = false) {
    if (!this.root) return
    if (!this.busy) this.rewind()
    this.ribbons.push({ draw, start: this.now() + delay, spare })
    this.onWake?.()
  }

  /**
   * A flash of light on what is under the canvas: the cards and the stone brighten in its colour,
   * as lit by it (colour dodge). strength 0..1.
   */
  light(x, y, radius, color, { life = 0.32, delay = 0, strength = 0.85 } = {}) {
    const el = this.bulb(x, y, radius, color)
    if (!el) return
    const run = el.animate(
      [{ opacity: 0 }, { opacity: strength, offset: 0.14 }, { opacity: strength * 0.45, offset: 0.45 }, { opacity: 0 }],
      { duration: life * 1000, delay: delay * 1000, fill: 'both' },
    )
    run.onfinish = run.oncancel = () => el.remove()
  }

  /** A light carried by something in flight: move(x, y) with it, off() when it lands. */
  lamp(x, y, radius, color, strength = 0.5) {
    const el = this.bulb(x, y, radius, color)
    if (!el) return null
    // (it goes out by itself if the flight is dropped)
    const on = el.animate([{ opacity: 0 }, { opacity: strength, offset: 0.03 }, { opacity: strength, offset: 0.9 }, { opacity: 0 }], { duration: 3000 })
    on.onfinish = on.oncancel = () => el.remove()
    return {
      move: (nx, ny) => { el.style.transform = `translate(${nx - x}px, ${ny - y}px)` },
      off: () => {
        on.onfinish = on.oncancel = null
        on.cancel()
        const out = el.animate([{ opacity: strength }, { opacity: 0 }], { duration: 160, fill: 'forwards' })
        out.onfinish = out.oncancel = () => el.remove()
      },
    }
  }

  /** A free light laid over the page at the canvas' coordinates; null when all are on, or unwanted. */
  bulb(x, y, radius, color) {
    if (!this.host?.parentNode || quality.level > 1 || reducedMotion()) return null
    if (this.lights.filter(item => item.isConnected).length >= LIGHTS) return null
    let el = this.lights.find(item => !item.isConnected)
    if (!el) {
      el = document.createElement('div')
      el.className = 'vfx-light'
      el.setAttribute('aria-hidden', 'true')
      // it brightens what is under it, as a lamp would
      el.style.cssText = 'position:fixed;pointer-events:none;border-radius:50%;mix-blend-mode:color-dodge'
      this.lights.push(el)
    }
    Object.assign(el.style, {
      left: `${x - radius}px`, top: `${y - radius}px`, width: `${radius * 2}px`, height: `${radius * 2}px`, transform: '',
      zIndex: String((Number(this.host.style.zIndex) || 300) - 1),
      background: `radial-gradient(closest-side, ${color.replace('rgb(', 'rgba(').replace(')', ',0.72)')}, ${color.replace('rgb(', 'rgba(').replace(')', ',0.5)')} 55%, transparent)`,
    })
    this.host.parentNode.insertBefore(el, this.host)
    return el
  }

  tick() {
    if (!this.root) return
    const now = this.now()
    const { width, height } = this.app.screen
    for (const shader of [this.particleShader, this.ribbonShader]) {
      const { uniforms } = shader.resources.globals
      uniforms.uNow = now
      uniforms.uRes[0] = width
      uniforms.uRes[1] = height
      shader.resources.globals.update()
    }
    for (const pool of Object.values(this.pools)) pool.step(now)
    if (this.ribbons.length) {
      const { crowded } = this
      this.ribbons = this.ribbons.filter(r => {
        const age = now - r.start
        if (age < 0) return true
        if (r.spare && crowded) return false
        r.spare = false
        return r.draw(this.strips, age) !== false
      })
    }
    this.strips.step()
  }
}

export const vfx = new Engine()
