/*
 * The effects of the fight, inside the scene. It takes the two seats of vfx/target.js (particles and
 * painter) for as long as the engine shows the fight, so the recipes are the ones of always: they ask in
 * the page's pixels, and here each thing gets its place in the hall. What stands at that point of the
 * page (a figure, or else the floor) says how deep it is: light and smoke are drawn round the figure and
 * not over the whole field, chips fall on the real floor, an arrow goes from hand to chest over the heads
 * between them, and a blast lights the stone.
 *
 * With nothing alive it draws nothing and costs nothing. Everything it may draw is made and compiled as
 * it starts, not on the first blow. Nothing here is read by the rules, and nothing waits for it.
 */
import * as THREE from 'three'
import { reducedMotion } from '../../utils/heroMotion.js'
import { painters, particles } from '../../vfx/target.js'
import { BLASTS } from '../light.js'
import { Chunks, chunkMaterial, isSolid } from './chunks.js'
import { Lens } from './lens.js'
import { Drawings, Pool, Strips, UPRIGHT, drawingUniforms, particleMaterial, ribbonMaterial } from './particles.js'
import { Shots } from './shots.js'
import { Sprites } from './sprites.js'
import { Veil } from './veil.js'

const FLAT = 0.72 // how much shorter what lies on the floor looks from where the camera is
const HOLDS = 1.6 // heights from the middle of a figure: farther than this, what is asked for is not about it
const NEAR = 0.5 // heights from a body: nearer than this, it is about it
const HOT = { fire: 1, ember: 1, bolt: 0.85, metal: 0.5, holy: 0.85, gold: 0.7, arcane: 0.75, shadow: 0.55, solar: 1, cinder: 1, cindermage: 1, cinderbow: 1, astral: 0.8, shade: 0.6, crimson: 0.45, ice: 0.25, winter: 0.35 } // the chips that give light
const LAMP_MS = 3000 // a light carried by a flight that was dropped goes out by itself
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

/** How bright a blast is: up at once, then down slowly (as vfx/engine.js light). */
const glare = (p) => (p < 0.14 ? p / 0.14 : p < 0.45 ? 1 - ((p - 0.14) / 0.31) * 0.55 : Math.max(0, 0.45 * (1 - (p - 0.45) / 0.55)))

/** Where something is asked for: what it is about, seen through the camera of that moment. */
const spotOf = (lens, { x, y, h = 0, depth, ground = 0, radius = 0, z = 0 }) => ({
  lens, x, y, h, ground, radius, z, at: (px, py) => Math.min(depth, lens.floorDepth(px, py) - 0.02),
})

export class Effects {
  /**
   * scene, light: the engine's; budget: see budget.js; bodies(): who stands where now, on the page:
   * [{ key, x, y (its middle), h, depth, z, ground and radius: the height and the size of what it stands on,
   * aside: -1 or 1 while it is away, the side of whom it struck it is on }];
   * shake(px, angle): the camera's; wake(): something has to be drawn; felt(key, kind, value): the number
   * of a wound or of a cure has just come out of that one.
   */
  constructor({ scene, light, budget, bodies, shake, wake, felt = null }) {
    Object.assign(this, { hall: light, bodies, shaken: shake, wake, felt })
    this.drawings = new Drawings()
    this.uniforms = drawingUniforms(this.drawings)
    this.uniforms.uNear.value = 0.7
    this.materials = { piece: particleMaterial(this.uniforms), ribbon: ribbonMaterial(this.uniforms), chunk: chunkMaterial(light) }
    this.root = new THREE.Group()
    this.shots = new Shots(light)
    this.sprites = new Sprites()
    this.veil = new Veil()
    this.root.add(this.shots.group, this.sprites.mesh, this.veil.mesh)
    scene.add(this.root)
    this.lens = new Lens()
    this.page = { left: 0, top: 0, width: 1, height: 1 }
    this.spot = null // what is being drawn is about this
    this.ribbons = []
    this.blasts = []
    this.epoch = performance.now()
    this.point = new THREE.Vector3()
    this.setBudget(budget)
    this.warm = 1 // the next frame draws one of each, unseen: that compiles them
    this.loading = Promise.all([this.drawings.paint(), this.sprites.load().catch(error => console.warn('Battlefield numbers:', error?.message || error))])
  }

  /** The pools of this level; what was in the air goes with the old ones. */
  setBudget(budget) {
    this.budget = budget
    for (const pool of Object.values(this.pools || {})) pool.dispose()
    this.strips?.dispose()
    this.chunks?.dispose()
    const { piece, ribbon, chunk } = this.materials // (kept from a level to the next: they are compiled once)
    this.pools = { ground: new Pool(budget.marks, piece, 4.5), mid: new Pool(budget.sparks, piece, 10), top: new Pool(budget.sparks, piece, 12) }
    this.strips = new Strips(budget.ribbon, ribbon, 11)
    this.chunks = new Chunks(budget.chunks, chunk)
    this.root.add(...Object.values(this.pools).map(pool => pool.mesh), this.strips.mesh, this.chunks.mesh)
    this.ribbons = []
    this.warm = 1
  }

  /** Takes both seats: from now on every effect of the page is drawn here. */
  take() {
    const leave = [particles.take(this), painters.take(this)]
    this.leave = () => leave.forEach(give => give())
  }

  /** The camera or the canvas is another: camera, and where the canvas is on the page. */
  look(camera, page, ratio) {
    this.page = page
    this.lens = new Lens().set(camera, page) // what is in the air keeps the old one: it stays where it was
    this.uniforms.uUp.value.copy(this.lens.up)
    this.uniforms.uBack.value.copy(this.lens.back)
    this.sprites.setView(page.width, page.height, ratio)
  }

  /** Where the far wall of the hall is now (its z): nothing that rises goes behind it. */
  before(wall) { this.uniforms.uWall.value = wall + 0.05 }

  get ready() { return this.drawings.ready && !this.gone }
  /** Whether many blows or cures are drawn at once: the ribbons that can be spared are then left out. */
  get crowded() { return this.ribbons.length > this.budget.crowd }
  get flying() { return this.ribbons.length > 0 || this.chunks.top > 0 || Object.values(this.pools).some(pool => pool.top > 0) }
  /** Whether the next frame shows something of this. */
  get busy() { return !!this.warm || this.flying || this.blasts.length > 0 || this.shots.busy || this.sprites.busy || this.veil.busy }

  now() { return (performance.now() - this.epoch) / 1000 }

  /** With nothing in the air, time starts over: the shaders keep small numbers. */
  rewind() {
    this.epoch = performance.now()
    for (const pool of [...Object.values(this.pools), this.chunks]) pool.clear()
  }

  /* ── What it is about ── */

  /** Who stands at that point of the page, or the floor there. */
  spotAt(x, y) {
    let best = null, least = NEAR
    for (const body of this.bodies()) {
      const dx = x - body.x, dy = y - body.y
      const far = (Math.hypot(dx, Math.max(0, Math.abs(dy) - body.h * 0.4)) + 0.04 * Math.hypot(dx, dy)) / body.h
      if (far < least) { least = far; best = body }
    }
    return spotOf(this.lens, best || { x, y, depth: this.lens.floorDepth(x, y) })
  }

  /** What `draw` asks for is about what stands at (x, y), wherever around it each piece is born. */
  about(x, y, draw) { return this.on(this.spotAt(x, y), draw) }

  on(spot, draw) {
    const before = this.spot
    this.spot = spot
    try { return draw() } finally { this.spot = before }
  }

  /** The spot of a piece born at (x, y). */
  at(x, y) {
    const { spot } = this
    return spot && (spot.flight || Math.hypot(x - spot.x, y - spot.y) < HOLDS * Math.max(60, spot.h)) ? spot : this.spotAt(x, y)
  }

  /* ── The particles (vfx/target.js) ── */

  emit(layer, piece) {
    if (!this.ready) return
    if (!this.flying) this.rewind()
    this.wake()
    const { x, y, floor = 0, aspect = 1, low = 0, vx = 0, vy = 0, g = 0, size = 16 } = piece
    const spot = this.at(x, y), { lens } = spot, now = this.now(), seed = Math.random(), { point } = this, pool = this.pools[layer]
    if (layer === 'ground' || aspect < 0) { // it lies on the floor, or on the base of who stands there
      const under = spot.h > 0 && Math.abs(x - spot.x) < spot.h * 0.5 && y > spot.y - spot.h * 0.1 && y < spot.y + spot.h * 0.8
      lens.lift(x, y, lens.floorDepth(x, y, (under ? spot.ground : 0) + 0.014), point)
      if (under) point.z = spot.z + clamp(point.z - spot.z, -0.08, 0.14) // round it
      const depth = lens.depthOf(point)
      if (under) point.x = lens.across(x, depth)
      pool.add(now, point, lens.per * depth, seed, { ...piece, add: piece.add ?? (layer === 'top' ? 1 : 0), aspect: aspect < 0 ? 1 : aspect / FLAT }, { lies: true })
      return
    }
    const depth = spot.at(x, y), per = lens.per * depth
    lens.lift(x, y, depth, point)
    if (floor) { // it falls on the real floor: on the base of who stands there while it is over it, or past it
      const pull = Math.max(g, 1), down = Math.max(0, point.y - spot.ground) / (per * UPRIGHT)
      const lands = (-vy + Math.sqrt(Math.max(0, vy * vy + 2 * pull * down))) / pull, toward = (seed - 0.42) * (90 + Math.abs(vx)) * 0.9
      const stays = Math.hypot(point.x + vx * lands * per - lens.across(spot.x, depth), toward * lands * per) < spot.radius
      const under = Math.max(2, (point.y - (stays ? spot.ground : 0)) / (per * UPRIGHT))
      if (isSolid(piece.sprite)) {
        const { ramp = 'stone', u0 = 0 } = piece, glow = HOT[ramp] || 0
        // (the light end of a palette is its glow: what gives none is of its own middle tones, and the light of the hall does the rest)
        this.chunks.add(now, point, per, piece, { under, toward, color: this.drawings.color(ramp, glow > 0.5 ? u0 : 0.3 + u0 * 0.6), glow })
      } else pool.add(now, point, per, seed, { ...piece, add: piece.add ?? (layer === 'top' ? 1 : 0) }, { under, toward })
      return
    }
    // Low smoke rolls out over the floor, all round, and not in a line
    if (low) pool.add(now, point, per, seed, { ...piece, size, vy: 0, add: piece.add ?? 0 }, { toward: vy / low })
    else pool.add(now, point, per, seed, { ...piece, add: piece.add ?? (layer === 'top' ? 1 : 0) })
  }

  /**
   * A figure comes apart: `pieces`, [{ x, y, z (in the hall), color }], fly out from its middle, fall on the
   * floor and roll. size: of each one, in the world; tint: what it has turned into, keeps: how much of its
   * own colours is left in it; glow: the light it gives; up: how high they go.
   */
  shatter(pieces, { size, tint, keeps = 0.4, glow = 0, up = 1 }) {
    if (!this.ready || !pieces.length) return
    if (!this.flying) this.rewind()
    this.wake()
    const { lens } = this, now = this.now(), rand = (a, b) => a + Math.random() * (b - a)
    const middle = (axis) => pieces.reduce((sum, p) => sum + p[axis], 0) / pieces.length, x = middle('x'), z = middle('z')
    for (const p of pieces) {
      const per = lens.per * lens.depthOf(p), grey = (p.color[0] * 0.3 + p.color[1] * 0.59 + p.color[2] * 0.11) * 1.15 + 0.06
      this.chunks.add(now, p, per, {
        vx: ((p.x - x) / per) * 2.4 + rand(-55, 55), vy: -rand(20, 190) * up, g: 1300, life: rand(0.75, 1.35), size: (size / per) * rand(0.75, 1.6), spin: rand(-9, 9), sprite: Math.random() < 0.7 ? 'shard' : 'shard2',
      }, { under: Math.max(2, p.y / (per * UPRIGHT)), toward: ((p.z - z) / per) * 2.4 + rand(-40, 90), color: p.color.map((v, i) => Math.min(1, grey * tint[i] * (1 - keeps) * 1.5 + v * keeps)), glow })
    }
  }

  /** flat: it runs along the floor, whatever it is about. */
  ribbon(draw, delay = 0, spare = false, flat = false) {
    if (!this.ready) return
    if (!this.flying) this.rewind()
    const { lens } = this
    this.ribbons.push({ draw, start: this.now() + delay, spare, spot: flat ? { ...this.spot, lens, at: (x, y) => lens.floorDepth(x, y, 0.02) } : this.spot })
    this.wake()
  }

  /** A blast of light on what is round (x, y): the figures, the stone and the wall. */
  light(x, y, radius, color, { life = 0.32, delay = 0, strength = 0.85 } = {}) {
    const blast = this.bulb(x, y, radius, color)
    if (blast) this.blasts.push(Object.assign(blast, { start: performance.now() + delay * 1000, ms: life * 1000, strength, shine: glare }))
  }

  /** A light carried by what flies: move(x, y) with it, off() as it lands. */
  lamp(x, y, radius, color, strength = 0.5) {
    const blast = this.bulb(x, y, radius, color)
    if (!blast) return null
    this.blasts.push(Object.assign(blast, { start: performance.now(), ms: LAMP_MS, strength, shine: (p) => (p < 1 ? 1 : 0) }))
    return {
      move: (nx, ny) => this.shine(blast, nx, ny),
      off: () => Object.assign(blast, { start: performance.now(), ms: 160, shine: (p) => Math.max(0, 1 - p) }),
    }
  }

  bulb(x, y, radius, color) {
    if (!this.ready || !this.budget.blasts || reducedMotion()) return null
    this.wake()
    return this.shine({ place: new THREE.Vector3(), radius, color: color.match(/[\d.]+/g).slice(0, 3).map(v => v / 255) }, x, y)
  }

  shine(blast, x, y) {
    const { lens, ...spot } = this.at(x, y), depth = Math.max(1, spot.at(x, y) - 0.45) // a little before it, or it would only light its back
    lens.lift(x, y, depth, blast.place)
    blast.place.y = Math.max(0.35, blast.place.y)
    blast.reach = Math.max(1.2, blast.radius * lens.per * depth * 1.5)
    return blast
  }

  /* ── The painter (vfx/combat.js) ── */

  /** How many px each pixel of a drawing takes. */
  get px() { return Math.min(window.innerWidth, window.innerHeight) < 600 ? 2 : 3 }

  film(name, x, y, { at, scale = 0, turn, flip, speed, size = 0, squash } = {}) {
    if (!this.sprites.has(name)) return
    const spot = this.at(x, y), px = (!size || size >= 170 ? this.px : size >= 56 ? 2 : 1.5) + scale
    this.sprites.film(name, spot.lens.lift(x, y, spot.at(x, y)), { at, px, turn, flip, speed, squash })
    this.wake()
  }

  number(x, y, value, kind, key) {
    // Over who it is about, wherever they have gone; who went to strike takes it home, on the side away from whom it struck
    const over = (body) => {
      const spot = spotOf(this.lens, body), at = { x: body.x + body.aside * body.h * 0.3, y: body.y + (body.aside ? body.h * 0.12 : 0) }
      return spot.lens.lift(at.x, at.y, spot.at(body.x, body.y))
    }
    const who = () => this.bodies().find(b => b.key === key), body = key && who(), spot = !body && this.spotAt(x, y)
    const tall = body?.h || spot?.h || undefined
    this.sprites.number(body ? over(body) : spot.lens.lift(x, y, spot.at(x, y)), value, kind, {
      size: tall ? clamp(Math.round(tall / 24), 2, this.px + 1) : this.px + 1, still: reducedMotion(), key, tall, goes: body?.aside ? () => { const now = who(); return now?.aside ? over(now) : null } : null,
    })
    if (body) this.felt?.(key, kind, value)
    this.wake()
  }

  /** An arrow or a stone: its way moves it (see way). */
  solid(kind, h) {
    const shot = this.shots.add(kind), arrow = kind === 'arrow'
    this.wake()
    return {
      shot, length: arrow ? h * 0.74 : h * 0.24, half: h * 0.32,
      at: () => !!shot && !this.gone,
      gone: () => this.shots.drop(shot),
      stick: () => { if (shot) shot.stuck = performance.now() },
    }
  }

  /**
   * How what flies gets there: in the hall, from who lets it go to who it hits, over the heads between them.
   * plain: it falls from the sky, one of a rain. on(draw): what `draw` asks for goes with the flight.
   */
  way(from, to, { high = 0, short = 0, plain = false, head = null } = {}) {
    const { lens } = this, end = this.spotAt(to.x, to.y), start = plain ? end : this.spotAt(from.x, from.y)
    const a = lens.lift(from.x, from.y, plain ? end.at(to.x, to.y) : start.at(from.x, from.y)), b = lens.lift(to.x, to.y, end.at(to.x, to.y))
    const span = new THREE.Vector3().subVectors(b, a), long = span.length() || 1, way = span.clone().divideScalar(long)
    b.addScaledVector(way, -short * lens.per * lens.depthOf(b))
    span.subVectors(b, a)
    const over = plain ? 0 : Math.max(high * lens.per * lens.depthOf(b) * UPRIGHT, long * 0.1)
    const point = new THREE.Vector3(), place = (t, out = point) => { out.copy(a).addScaledVector(span, t); out.y += Math.sin(t * Math.PI) * over; return out }
    const first = lens.see(a), last = lens.see(b), dx = last.x - first.x, dy = last.y - first.y, far = dx * dx + dy * dy || 1
    const spot = {
      lens, flight: true, x: to.x, y: to.y, h: 0, ground: 0, radius: 0, z: b.z,
      at: (x, y) => lens.depthOf(place(clamp(((x - first.x) * dx + (y - first.y) * dy) / far, 0, 1))),
    }
    return {
      on: (draw) => this.on(spot, draw),
      at: (t) => {
        const before = lens.see(place(Math.max(0, t - 0.01))), after = lens.see(place(Math.min(1, t + 0.01)))
        const { x, y, depth } = lens.see(place(t))
        if (head?.shot) {
          head.shot.at.copy(point)
          head.shot.way.copy(span)
          head.shot.way.y += Math.cos(t * Math.PI) * Math.PI * over
          head.shot.way.normalize()
          head.shot.size = head.length * lens.per * depth
        }
        this.shade(point, head ? 0.4 : 0.55)
        return { x, y, heading: Math.atan2(after.y - before.y, after.x - before.x) }
      },
    }
  }

  /** The dark that goes along the floor under what flies. */
  shade(point, size) {
    if (!this.ready || !this.budget.blasts) return
    this.wake()
    const at = { x: point.x + 0.1, y: 0.014, z: point.z }
    this.pools.ground.add(this.now(), at, size / 40, 0, { sprite: 'glow', ramp: 'soot', size: 40, life: 0.05, alpha: 0.5 / (1 + point.y * 0.5), add: 0, u0: 0.6, u1: 0.6, rot: 0, fade: 0 }, { lies: true })
  }

  flash(color, alpha, seconds) { this.veil.light(color, alpha, seconds); this.wake() }
  /** The scene goes dark but where (x, y) is. */
  gloom({ x, y }, depth, ms) {
    this.veil.close({ x: (x - this.page.left) / this.page.width, y: (y - this.page.top) / this.page.height }, depth, ms)
    this.wake()
  }

  shake(push, angle) { this.shaken(push, angle); this.wake() }

  /* ── The loop ── */

  /** One frame of everything that is in the air. */
  update() {
    const time = performance.now(), now = this.now(), { strips, uniforms, chunks } = this
    uniforms.uNow.value = now
    for (const pool of Object.values(this.pools)) pool.step(now)
    chunks.step(now)
    if (this.ribbons.length) {
      const { crowded, spot: before } = this
      this.ribbons = this.ribbons.filter((r) => {
        const age = now - r.start
        if (age < 0) return true
        if (r.spare && crowded) return false
        r.spare = false
        this.spot = r.spot // what it sheds is born where it is
        // One that began out of any scope is about what stands where it is first drawn
        strips.spot = r.spot || { lens: this.lens, at: (x, y) => { strips.spot = r.spot = this.spotAt(x, y); return r.spot.at(x, y) } }
        return r.draw(strips, age) !== false
      })
      this.spot = before
    }
    strips.step()
    this.shots.step(time)
    this.sprites.step(time, (point) => { const { x, y } = this.lens.see(point); return { x: x - this.page.left, y: y - this.page.top } })
    this.veil.step(time, this.page.width, this.page.height)
    this.shed(time)
    if (this.warm) this.compile()
  }

  /** The brightest blasts of now go to the light of the scene (light.js). */
  shed(time) {
    this.blasts = this.blasts.filter(b => time - b.start < b.ms)
    const on = this.blasts.map(b => ({ b, much: time < b.start ? 0 : b.strength * b.shine((time - b.start) / b.ms) })).filter(l => l.much > 0.01).sort((p, q) => q.much - p.much)
    for (let i = 0; i < BLASTS; i++) {
      const { b, much } = i < this.budget.blasts && on[i] ? on[i] : { b: null, much: 0 }
      this.hall.nlBlast.value[i].set(b?.place.x ?? 0, b?.place.y ?? -100, b?.place.z ?? 0, b ? 1 / b.reach ** 2 : 0)
      this.hall.nlBlastLight.value[i].fromArray(b?.color || [0, 0, 0]).multiplyScalar(much * 3.4)
    }
  }

  /** One of each, where nobody sees it: the programs are made now and not on the first blow. */
  compile() {
    if (this.warm === 1) {
      const all = [...Object.values(this.pools), this.strips, this.chunks, this.sprites, this.veil].map(one => one.mesh)
      for (const mesh of [...all, ...Object.values(this.shots.meshes)]) {
        if (mesh.visible) continue
        mesh.visible = true
        if (mesh.isInstancedMesh) { mesh.count = 1; mesh.setMatrixAt(0, new THREE.Matrix4().makeScale(0, 0, 0)) }
        else if (mesh.geometry.isInstancedBufferGeometry) mesh.geometry.instanceCount = 1
        else if (mesh === this.strips.mesh) mesh.geometry.setDrawRange(0, 3)
      }
      this.warm = 2
    } else {
      this.warm = 0
      this.wake()
    }
  }

  /** Nothing is left in the air. */
  clear() {
    this.ribbons = []
    this.blasts = []
    this.rewind()
    this.shots.clear()
    this.sprites.clear()
    this.veil.clear()
    this.wake()
  }

  dispose() {
    if (this.gone) return
    this.gone = true
    this.leave?.()
    this.blasts = []
    this.shed(0)
    for (const pool of Object.values(this.pools)) pool.dispose()
    this.strips.dispose()
    this.chunks.dispose()
    this.shots.dispose()
    this.sprites.dispose()
    this.veil.dispose()
    for (const material of Object.values(this.materials)) material.dispose()
    this.drawings.dispose()
    this.root.removeFromParent()
  }
}
