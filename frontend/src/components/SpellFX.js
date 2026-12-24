import { Container, Graphics, Sprite, Texture } from 'pixi.js'
import { reducedMotion } from '../utils/heroMotion.js'
import { quality } from '../utils/quality.js'

/*
 * SpellFX: the light of the hero looks sold in the shop, when their hero uses a power.
 *
 * Drawn on the same canvas as CombatFX (see attach there), in additive light: hundreds of glowing
 * particles, shock rings, rays and a tint over the screen. A hero without a look keeps only the
 * pixel art films; one with a look also gets its theme (snow, shadow, gold, embers, sun, stars,
 * leaves), stronger the rarer the look is. Purely cosmetic, never read by the rules.
 * With less motion asked for, nothing here is drawn.
 * A particle that dies leaves the canvas but not the memory: its sprite waits in `free` for the next
 * one, and the rings and tints do the same with their drawings (`spare`). Out of the canvas, so that
 * it still sleeps when nothing is lit (CombatFX: sleepWhenIdle).
 */

/*
 * Each look: colours of its light (the first is the main one), the shapes it throws, how its
 * lingering motes move (fall > 0 falls, < 0 rises; sway: side to side; swirl: turns round), and,
 * when it has one, the dark ash that floats among the sparks. calm: a theme held back: reach (how
 * far everything goes and how big it is), light (how bright) and amount (how many particles), each
 * from 0 to 1.
 */
const THEMES = {
  skin_guerreiro_inverno: { colors: [0x9fdcff, 0xe6f7ff, 0x5fb4ff, 0xffffff], shapes: ['flake', 'spark', 'glow'], mote: 'flake', fall: 70, sway: 40 },
  skin_mago_sombra: { colors: [0xa45cff, 0xe07bff, 0x5a2ce0, 0xffb8ff], shapes: ['glow', 'spark', 'glow'], mote: 'glow', fall: -50, swirl: 2.4 },
  skin_arqueiro_ouro: { colors: [0xffd84a, 0xfff2b0, 0xffa41c, 0xffffff], shapes: ['spark', 'pixel', 'glow'], mote: 'spark', fall: -30, sway: 16 },
  skin_guerreiro_cinzas: { colors: [0xff7a1a, 0xffc23d, 0xff3a12, 0xfff0a0], shapes: ['pixel', 'glow', 'spark'], mote: 'pixel', fall: -110, sway: 30, ash: true },
  skin_mago_cinzas: { colors: [0xff6a1a, 0xffb43d, 0xd02a10, 0xfff0a0], shapes: ['glow', 'pixel', 'spark'], mote: 'pixel', fall: -100, swirl: 1.2, ash: true },
  skin_arqueiro_cinzas: { colors: [0xff8a2a, 0xffd04a, 0xff4a1a, 0xffffff], shapes: ['pixel', 'spark', 'glow'], mote: 'pixel', fall: -110, sway: 24, ash: true },
  skin_guerreiro_solar: { colors: [0xffd84a, 0xffffff, 0xffa020, 0xfff2a0], shapes: ['spark', 'glow', 'pixel'], mote: 'spark', fall: -70, sway: 20, rays: true },
  skin_mago_astral: { colors: [0x8fa8ff, 0xd38cff, 0x6cf0ff, 0xffffff], shapes: ['spark', 'glow', 'spark'], mote: 'spark', fall: 0, swirl: 2, rays: true },
  skin_arqueiro_esmeralda: { colors: [0x5dff8f, 0xc8ff6a, 0x1fd07a, 0xfff6a0], shapes: ['leaf', 'glow', 'spark'], mote: 'leaf', fall: 40, sway: 55, rays: true, calm: { reach: 0.55, light: 0.5, amount: 0.5 } },
}

/** How much of everything each rarity gets. */
const TIER = { COMMON: 0.7, RARE: 1, EPIC: 1.3, LEGENDARY: 1.7 }

/**
 * At most this many particles alive at once, whatever is asked, at each quality level (utils/quality.js).
 * One power at full strength, with its trail, stays under the lowest; only many lit at once (a power
 * over a whole field) meet the ceiling, and lighter devices meet it sooner.
 */
const MAX_PARTS = [1100, 800, 500]
/** Drawings of rings and tints kept for the next ones. */
const SPARE = 16

/** Every other theme: nothing held back. */
const FULL = { reach: 1, light: 1, amount: 1 }

const rand = (a, b) => a + Math.random() * (b - a)
const pick = (list) => list[Math.floor(Math.random() * list.length)]

/* ── the shapes, drawn once on small canvases ───────────────── */
function canvas(size, draw) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  draw(c.getContext('2d'), size)
  return Texture.from(c)
}

function makeTextures() {
  const glow = canvas(64, (g, s) => {
    const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2)
    r.addColorStop(0, 'rgba(255,255,255,1)')
    r.addColorStop(0.25, 'rgba(255,255,255,0.75)')
    r.addColorStop(0.6, 'rgba(255,255,255,0.18)')
    r.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = r
    g.fillRect(0, 0, s, s)
  })
  // Four points and a hot centre: the sparkle
  const spark = canvas(64, (g, s) => {
    const c = s / 2
    g.fillStyle = '#fff'
    for (const [w, h] of [[3, c], [c, 3]]) {
      g.beginPath()
      g.moveTo(c, c - h); g.lineTo(c + w, c); g.lineTo(c, c + h); g.lineTo(c - w, c)
      g.closePath(); g.fill()
    }
    const r = g.createRadialGradient(c, c, 0, c, c, 12)
    r.addColorStop(0, 'rgba(255,255,255,1)')
    r.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = r
    g.fillRect(0, 0, s, s)
  })
  const flake = canvas(32, (g, s) => {
    const c = s / 2
    g.strokeStyle = '#fff'
    g.lineWidth = 2.5
    g.lineCap = 'round'
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3
      g.beginPath()
      g.moveTo(c - Math.cos(a) * 13, c - Math.sin(a) * 13)
      g.lineTo(c + Math.cos(a) * 13, c + Math.sin(a) * 13)
      g.stroke()
    }
  })
  const leaf = canvas(32, (g, s) => {
    g.fillStyle = '#fff'
    g.beginPath()
    g.ellipse(s / 2, s / 2, 13, 6, Math.PI / 4, 0, Math.PI * 2)
    g.fill()
  })
  // A long soft beam, for rays and the streak of fast sparks
  const beam = canvas(128, (g, s) => {
    const r = g.createLinearGradient(0, 0, s, 0)
    r.addColorStop(0, 'rgba(255,255,255,0)')
    r.addColorStop(0.06, 'rgba(255,255,255,0.95)')
    r.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = r
    const m = g.createLinearGradient(0, s / 2 - 10, 0, s / 2 + 10)
    g.fillRect(0, s / 2 - 6, s, 12)
    g.globalCompositeOperation = 'destination-in'
    m.addColorStop(0, 'rgba(0,0,0,0)')
    m.addColorStop(0.5, 'rgba(0,0,0,1)')
    m.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = m
    g.fillRect(0, s / 2 - 10, s, 20)
  })
  const pixel = canvas(8, (g, s) => { g.fillStyle = '#fff'; g.fillRect(0, 0, s, s) })
  pixel.source.scaleMode = 'nearest'
  return { glow, spark, flake, leaf, beam, pixel }
}

/* Sizes of each shape, in screen pixels at scale 1 */
const SHAPE_SIZE = { glow: 64, spark: 64, flake: 32, leaf: 32, beam: 128, pixel: 8 }

class SpellFXEngine {
  constructor() {
    this.app = null
    this.layer = null
    this.textures = null
    this.parts = []
    this.free = [] // sprites of dead particles, ready for new ones
    this.spare = [] // drawings of finished rings and tints
    this.looks = {}
    this.calm = FULL // how held back what is being drawn now is (see within)
    this.from = null // the point it is drawn around: everything shrinks towards it
    this.tick = this.tick.bind(this)
  }

  attach(app) {
    this.app = app
    this.textures = makeTextures()
    this.layer = new Container()
    app.stage.addChild(this.layer)
    app.ticker.add(this.tick)
  }

  detach() {
    this.app?.ticker?.remove(this.tick)
    this.parts = []
    for (const kept of [...this.free, ...this.spare]) kept.destroy()
    this.free = []
    this.spare = []
    if (this.textures) for (const texture of Object.values(this.textures)) texture.destroy(true)
    this.textures = null
    this.layer = null
    this.app = null
  }

  /** What a side wears, for its powers. key: the hero's data-hero ('player1', 'player2', ...). */
  setLook(key, skin, rarity) {
    if (skin && THEMES[skin]) this.looks[key] = { theme: THEMES[skin], power: TIER[rarity] || 1, legendary: rarity === 'LEGENDARY' }
    else delete this.looks[key]
  }

  /** Whether that side's powers get the light of a look. */
  has(key) {
    return !!(this.app && this.looks[key] && !reducedMotion())
  }

  /** Smaller screens: fewer and smaller particles. */
  get unit() { return Math.min(window.innerWidth, window.innerHeight) < 600 ? 0.7 : 1 }
  count(n, power) { return Math.max(1, Math.round(n * power * this.unit * this.calm.amount)) }

  /** Draws around a point, held back as much as the theme asks. */
  within(look, x, y, draw) {
    this.calm = look.theme.calm || FULL
    this.from = { x, y }
    try { draw() } finally { this.calm = FULL; this.from = null }
  }
  /** A place, brought nearer to the point it is drawn around. */
  near(x, y) {
    const { reach } = this.calm, from = this.from
    return from && reach !== 1 ? [from.x + (x - from.x) * reach, from.y + (y - from.y) * reach] : [x, y]
  }

  /* ── one particle ──────────────────────────────────────────── */
  /**
   * shape, color, x, y; vx, vy (px/s), ax, ay (px/s²); drag: how much speed is left after a second;
   * life, delay (s); size, end: scale at birth and death; spin; twinkle: flicker speed;
   * swirl: turns its speed round; sway: side to side; dark: ash, drawn without light;
   * stretch: long along its speed (fast sparks); rot: fixed rotation.
   */
  emit(p) {
    if (!this.layer || this.parts.length >= MAX_PARTS[quality.level]) return null
    const sprite = this.free.pop() || new Sprite()
    sprite.texture = this.textures[p.shape || 'glow']
    sprite.anchor.set(p.shape === 'beam' ? 0 : 0.5, 0.5) // a beam starts at the point
    sprite.tint = p.color ?? 0xffffff
    sprite.blendMode = p.dark ? 'normal' : 'add'
    sprite.visible = false
    sprite.rotation = p.rot ?? (p.spin ? Math.random() * Math.PI * 2 : 0)
    this.layer.addChild(sprite)
    const { reach, light } = this.calm
    const [x, y] = this.near(p.x, p.y)
    const base = (p.px ?? 16) / SHAPE_SIZE[p.shape || 'glow'] * this.unit * reach
    const part = {
      sprite, x, y, vx: (p.vx || 0) * reach, vy: (p.vy || 0) * reach, ax: (p.ax || 0) * reach, ay: (p.ay || 0) * reach,
      drag: p.drag ?? 1, life: p.life || 1, age: -(p.delay || 0), size: (p.size ?? 1) * base, end: (p.end ?? 0.2) * base,
      alpha: (p.alpha ?? 1) * light, spin: p.spin || 0, twinkle: p.twinkle || 0, swirl: p.swirl || 0,
      sway: (p.sway || 0) * reach, phase: Math.random() * 6.28, stretch: p.stretch || 0, fadeIn: p.fadeIn ?? 0.08,
    }
    this.parts.push(part)
    return part
  }

  tick(ticker) {
    const dt = Math.min(ticker.deltaMS, 50) / 1000
    if (!this.parts.length) return
    const alive = []
    for (const p of this.parts) {
      p.age += dt
      if (p.age < 0) { alive.push(p); continue }
      if (p.age >= p.life || p.sprite.destroyed) { this.retire(p.sprite); continue }
      const t = p.age / p.life
      if (p.swirl) {
        const a = p.swirl * dt, c = Math.cos(a), s = Math.sin(a)
        const vx = p.vx * c - p.vy * s
        p.vy = p.vx * s + p.vy * c
        p.vx = vx
      }
      p.vx += p.ax * dt
      p.vy += p.ay * dt
      if (p.drag !== 1) {
        const keep = Math.pow(p.drag, dt)
        p.vx *= keep
        p.vy *= keep
      }
      p.x += p.vx * dt + (p.sway ? Math.cos(p.age * 3 + p.phase) * p.sway * dt : 0)
      p.y += p.vy * dt
      const s = p.size + (p.end - p.size) * t
      const fade = t < p.fadeIn ? t / p.fadeIn : t > 0.55 ? 1 - (t - 0.55) / 0.45 : 1
      const flicker = p.twinkle ? 0.55 + 0.45 * Math.sin(p.age * p.twinkle + p.phase) : 1
      const sprite = p.sprite
      sprite.visible = true
      sprite.position.set(p.x, p.y)
      if (p.stretch) {
        const speed = Math.hypot(p.vx, p.vy)
        sprite.rotation = Math.atan2(p.vy, p.vx)
        sprite.scale.set(s * (1 + Math.min(speed / 140, p.stretch)), s * 0.5)
      } else {
        sprite.scale.set(s)
        sprite.rotation += p.spin * dt
      }
      sprite.alpha = Math.max(0, p.alpha * fade * flicker)
      alive.push(p)
    }
    this.parts = alive
  }

  /** A dead particle's sprite: off the canvas, kept for the next one. */
  retire(sprite) {
    if (sprite.destroyed) return
    sprite.parent?.removeChild(sprite)
    if (this.free.length < MAX_PARTS[0]) this.free.push(sprite)
    else sprite.destroy()
  }

  /** A drawing for a ring or a tint: a kept one, wiped, or a new one. */
  drawing() {
    const g = this.spare.pop() || new Graphics()
    g.clear()
    g.position.set(0, 0)
    g.alpha = 1
    g.visible = true
    return g
  }
  /** A finished ring or tint: off the canvas, kept for the next one. */
  putAway(g) {
    if (g.destroyed) return
    g.parent?.removeChild(g)
    if (this.spare.length < SPARE) this.spare.push(g)
    else g.destroy()
  }

  /* ── pieces the effects are made of ────────────────────────── */
  /** A ring of light that opens and thins out. */
  ring(x, y, color, { from = 12, to = 140, width = 8, life = 0.5, delay = 0, alpha = 0.95 } = {}) {
    if (!this.layer) return
    const g = this.drawing()
    g.blendMode = 'add'
    g.position.set(...this.near(x, y))
    g.visible = false
    this.layer.addChild(g)
    const u = this.unit * this.calm.reach, bright = this.calm.light
    let age = -delay
    const step = (ticker) => {
      age += Math.min(ticker.deltaMS, 50) / 1000
      if (g.destroyed) { this.app?.ticker.remove(step); return }
      if (age < 0) return
      const t = Math.min(1, age / life)
      if (t >= 1) { this.app?.ticker.remove(step); this.putAway(g); return }
      const ease = 1 - Math.pow(1 - t, 3)
      const r = (from + (to - from) * ease) * u
      g.clear()
      g.circle(0, 0, r).stroke({ width: Math.max(1, width * (1 - t) * u), color, alpha: alpha * bright * (1 - t) })
      g.circle(0, 0, r * 0.94).stroke({ width: Math.max(1, width * 2.2 * (1 - t) * u), color: 0xffffff, alpha: 0.25 * bright * (1 - t) })
      g.visible = true
    }
    this.app.ticker.add(step)
  }

  /** A burst of light: a white core inside a coloured halo. */
  flash(x, y, color, { size = 3.2, life = 0.45, delay = 0 } = {}) {
    this.emit({ shape: 'glow', color, x, y, px: 64, size: size * 0.6, end: size * 1.25, life, delay, fadeIn: 0.02 })
    this.emit({ shape: 'glow', color: 0xffffff, x, y, px: 64, size: size * 0.35, end: size * 0.6, life: life * 0.7, delay, fadeIn: 0.02 })
  }

  /** Beams of light turning out of a point. */
  rays(x, y, colors, { count = 10, length = 2.4, life = 0.9, delay = 0 } = {}) {
    const turn = rand(-1, 1) > 0 ? 1.2 : -1.2
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + rand(-0.1, 0.1)
      this.emit({
        shape: 'beam', color: colors[i % 2 ? 1 : 0], x, y, px: 128, size: length * rand(0.7, 1.1), end: length * 1.4,
        rot: a, spin: turn, life, delay, alpha: 0.75, fadeIn: 0.2,
      })
    }
  }

  /** A soft colour over the whole screen. */
  tint(color, alpha = 0.18, life = 0.4) {
    if (!this.layer) return
    alpha *= this.calm.light * this.calm.reach
    const { width, height } = this.app.screen
    const g = this.drawing()
    g.rect(0, 0, width, height).fill({ color })
    g.blendMode = 'add'
    g.alpha = alpha
    this.layer.addChildAt(g, 0)
    let age = 0
    const step = (ticker) => {
      age += Math.min(ticker.deltaMS, 50) / 1000
      if (g.destroyed || age >= life) { this.app?.ticker.remove(step); this.putAway(g); return }
      g.alpha = alpha * (1 - age / life)
    }
    this.app.ticker.add(step)
  }

  /** The look's motes, drifting the way it drifts. */
  motes(look, x, y, n, { spread = 60, life = [1.2, 2.2], delay = 0 } = {}) {
    const { theme } = look
    for (let i = 0; i < n; i++) {
      this.emit({
        shape: theme.mote, color: pick(theme.colors), x: x + rand(-spread, spread), y: y + rand(-spread, spread) * 0.7,
        vx: rand(-40, 40), vy: rand(-40, 40), ay: theme.fall, drag: 0.4, sway: theme.sway, swirl: theme.swirl ? theme.swirl * (Math.random() < 0.5 ? -1 : 1) : 0,
        px: theme.mote === 'pixel' ? rand(4, 7) : rand(10, 20), size: 1, end: 0.3, spin: rand(-3, 3), twinkle: rand(8, 16),
        life: rand(...life), delay: delay + rand(0, 0.25),
      })
    }
    if (theme.ash) for (let i = 0; i < Math.ceil(n / 3); i++) {
      this.emit({
        shape: 'pixel', dark: true, color: pick([0x2a2422, 0x463c38, 0x1a1514]), x: x + rand(-spread, spread), y: y + rand(-spread, spread) * 0.6,
        vx: rand(-30, 30), vy: rand(-90, -30), drag: 0.5, sway: 30, px: rand(3, 6), size: 1, end: 0.6, spin: rand(-2, 2),
        life: rand(1.4, 2.4), delay: delay + rand(0, 0.3), alpha: 0.9,
      })
    }
  }

  /** Particles flung out of a point, slowing as they go. */
  burst(look, x, y, n, { speed = [220, 620], life = [0.5, 1.1], delay = 0, up = 0 } = {}) {
    const { theme } = look
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2), v = rand(...speed)
      const shape = pick(theme.shapes)
      this.emit({
        shape, color: pick(theme.colors), x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, ay: theme.fall * 2,
        drag: 0.04, px: shape === 'pixel' ? rand(5, 9) : shape === 'glow' ? rand(14, 30) : rand(14, 26),
        size: 1, end: 0.15, spin: rand(-6, 6), twinkle: shape === 'spark' ? rand(14, 26) : 0,
        stretch: shape === 'glow' && v > 420 ? 2.5 : 0, life: rand(...life), delay,
      })
    }
  }

  /* ── the effects ───────────────────────────────────────────── */
  /** The hero gathers the light of the look, which then bursts out of it. */
  cast(key, x, y) {
    if (this.has(key)) this.within(this.looks[key], x, y, () => this.drawCast(this.looks[key], x, y))
  }
  drawCast(look, x, y) {
    const { theme, power } = look
    const [main, second] = theme.colors
    // The light comes in from around the hero...
    const gather = 0.32
    for (let i = 0, n = this.count(26, power); i < n; i++) {
      const a = rand(0, Math.PI * 2), r = rand(70, 130) * this.unit
      this.emit({
        shape: pick(theme.shapes), color: pick(theme.colors), x: x + Math.cos(a) * r, y: y + Math.sin(a) * r,
        vx: -Math.cos(a) * r / gather, vy: -Math.sin(a) * r / gather, px: rand(10, 20), size: 1.2, end: 0.4,
        life: gather, delay: rand(0, 0.08), stretch: 1.5,
      })
    }
    this.emit({ shape: 'glow', color: main, x, y, px: 64, size: 0.4, end: 2.6, life: gather + 0.15, fadeIn: 0.6 })
    // ...and goes out again, in a ring
    this.flash(x, y, main, { size: 2.6 * Math.sqrt(power), delay: gather - 0.04 })
    this.ring(x, y, main, { to: 110 * Math.sqrt(power), delay: gather - 0.04, width: 7 })
    this.burst(look, x, y, this.count(18, power), { speed: [160, 380], life: [0.4, 0.8], delay: gather - 0.04 })
    // A column of light going up from the hero
    for (let i = 0, n = this.count(16, power); i < n; i++) {
      this.emit({
        shape: pick(theme.shapes), color: pick([main, second]), x: x + rand(-40, 40), y: y + rand(10, 50),
        vy: rand(-260, -120), ay: -120, drag: 0.6, px: rand(8, 16), size: 1, end: 0.2, twinkle: 18,
        life: rand(0.6, 1), delay: rand(0, gather),
      })
    }
    if (look.legendary) this.rays(x, y, [main, second], { count: 8, length: 1.8, life: 0.7, delay: gather - 0.05 })
  }

  /**
   * What follows the projectile of a power, called at every step of its flight.
   * thin: an arrow's, a short wake of sparks instead of a ball of light (the archer shoots two at a time).
   */
  trailAt(key, x, y, thin = false) {
    if (this.has(key)) this.within(this.looks[key], x, y, () => this.drawTrail(this.looks[key], x, y, thin))
  }
  drawTrail(look, x, y, thin) {
    const { theme, power } = look
    if (thin) {
      this.emit({ shape: 'glow', color: theme.colors[0], x, y, px: 22, size: 1, end: 0.3, life: 0.14, alpha: 0.45, fadeIn: 0.01 })
      const shape = pick(theme.shapes)
      this.emit({
        shape, color: pick(theme.colors), x: x + rand(-4, 4), y: y + rand(-4, 4), vx: rand(-25, 25), vy: rand(-25, 25),
        ay: theme.fall * 0.5, drag: 0.2, px: shape === 'pixel' ? rand(3, 5) : rand(6, 11), size: 1, end: 0.1, spin: rand(-5, 5), life: rand(0.25, 0.45),
      })
      return
    }
    this.emit({ shape: 'glow', color: theme.colors[0], x, y, px: 64, size: 0.9 + power * 0.25, end: 0.5, life: 0.16, fadeIn: 0.01 })
    for (let i = 0, n = Math.max(2, Math.round(2.2 * power * this.unit)); i < n; i++) {
      const shape = pick(theme.shapes)
      this.emit({
        shape, color: pick(theme.colors), x: x + rand(-8, 8), y: y + rand(-8, 8), vx: rand(-70, 70), vy: rand(-70, 70),
        ay: theme.fall, drag: 0.2, sway: theme.sway, px: shape === 'pixel' ? rand(4, 7) : rand(8, 18), size: 1, end: 0.1,
        spin: rand(-5, 5), twinkle: shape === 'spark' ? 20 : 0, life: rand(0.35, 0.7),
      })
    }
  }

  /**
   * Where the power lands. heal: the light rises and soothes instead of exploding;
   * scale: smaller for each of many targets; delay: in seconds; thin: an arrow's, which lights only
   * what it hits (no tint over the screen, no bursts around, fewer and shorter rays).
   */
  impact(key, x, y, { heal = false, scale = 1, delay = 0, thin = false } = {}) {
    if (!this.has(key)) return
    if (delay) { setTimeout(() => this.impact(key, x, y, { heal, scale, thin }), delay * 1000); return }
    this.within(this.looks[key], x, y, () => this.drawImpact(this.looks[key], x, y, { heal, scale, thin }))
  }
  drawImpact(look, x, y, { heal, scale, thin }) {
    const { theme } = look
    const power = look.power * scale
    const [main, second] = theme.colors
    const big = Math.sqrt(power)

    if (heal) {
      this.flash(x, y, main, { size: 2.2 * big, life: 0.6 })
      this.ring(x, y + 20, main, { from: 60, to: 10, width: 5, life: 0.6 })
      for (let i = 0, n = this.count(34, power); i < n; i++) {
        const a = rand(0, Math.PI * 2), r = rand(10, 50)
        this.emit({
          shape: pick(theme.shapes), color: pick(theme.colors), x: x + Math.cos(a) * r, y: y + 30 + rand(-10, 20),
          vx: Math.cos(a) * 20, vy: rand(-220, -90), ay: -60, drag: 0.5, swirl: 3 * (i % 2 ? 1 : -1),
          px: rand(8, 18), size: 1, end: 0.2, twinkle: 16, life: rand(0.8, 1.4), delay: rand(0, 0.35),
        })
      }
      this.motes(look, x, y, this.count(8, power), { spread: 40 })
      return
    }

    this.flash(x, y, main, { size: 3.4 * big })
    this.ring(x, y, main, { to: 150 * big, width: 10 })
    this.ring(x, y, second, { to: 95 * big, width: 6, delay: 0.09, life: 0.45 })
    this.burst(look, x, y, this.count(46, power))
    // Hot debris thrown up and falling, in whole pixels
    for (let i = 0, n = this.count(16, power); i < n; i++) {
      const a = rand(-Math.PI * 0.95, -Math.PI * 0.05), v = rand(220, 520)
      this.emit({
        shape: 'pixel', color: pick(theme.colors), x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ay: 900, drag: 0.3,
        px: rand(4, 8), size: 1, end: 0.7, life: rand(0.6, 1), twinkle: 22,
      })
    }
    this.motes(look, x, y, this.count(14, power), { delay: 0.1 })
    if (look.legendary && thin) this.rays(x, y, [main, second], { count: 6, length: 1.5 * big, life: 0.5 })
    else if (look.legendary) {
      this.rays(x, y, [main, second], { count: 12, length: 2.6 * big, life: 0.8 })
      // Two more bursts around the first, a moment later
      for (const [dx, dy, wait] of [[rand(-50, -25), rand(-40, 10), 0.14], [rand(25, 50), rand(-20, 30), 0.26]]) {
        this.flash(x + dx, y + dy, second, { size: 1.6, delay: wait })
        this.burst(look, x + dx, y + dy, this.count(14, look.power), { speed: [140, 340], life: [0.4, 0.8], delay: wait })
      }
    }
    if (power >= 1.25 && !thin) this.tint(main, look.legendary ? 0.2 : 0.11)
  }

  /** Powers without a target: the light of the look rises around the hero. */
  aura(key, x, y) {
    if (this.has(key)) this.within(this.looks[key], x, y, () => this.drawAura(this.looks[key], x, y))
  }
  drawAura(look, x, y) {
    const { theme, power } = look
    const [main, second] = theme.colors
    const big = Math.sqrt(power)
    this.flash(x, y, main, { size: 2.4 * big, life: 0.55 })
    this.ring(x, y + 30, main, { from: 20, to: 120 * big, width: 8, life: 0.6 })
    this.ring(x, y + 30, second, { from: 10, to: 80 * big, width: 5, life: 0.5, delay: 0.12 })
    for (let i = 0, n = this.count(40, power); i < n; i++) {
      const a = (i / n) * Math.PI * 2, r = rand(40, 70)
      this.emit({
        shape: pick(theme.shapes), color: pick(theme.colors), x: x + Math.cos(a) * r, y: y + 40 + Math.sin(a) * r * 0.35,
        vx: -Math.sin(a) * 60, vy: rand(-320, -150), ay: -80, drag: 0.55, swirl: 2.5,
        px: rand(8, 18), size: 1.1, end: 0.15, twinkle: 18, life: rand(0.7, 1.2), delay: rand(0, 0.3),
      })
    }
    this.motes(look, x, y, this.count(10, power), { delay: 0.15 })
    if (look.legendary) this.rays(x, y, [main, second], { count: 10, length: 2, life: 0.85 })
    if (power >= 1.25) this.tint(main, look.legendary ? 0.14 : 0.08, 0.5)
  }

  /* ── what a blow and a fall leave, whoever wears what ──────── */
  /** The thin wake of a loosed arrow: one dash per call, along its heading (radians). */
  streak(x, y, angle) {
    if (reducedMotion()) return
    this.emit({
      shape: 'pixel', color: 0xd8ccb0, x, y, vx: Math.cos(angle) * 420, vy: Math.sin(angle) * 420, drag: 0.001,
      px: 4, size: 1, end: 0.4, stretch: 4, alpha: 0.55, life: 0.13, fadeIn: 0.01,
    })
  }

  /** Chips thrown off a blow, along it, and falling; sparks too when steel or fire is in it. */
  chips(x, y, angle, { n = 14, sparks = true, colors = [0x9a9184, 0x6f675c, 0xc2b8a5] } = {}) {
    if (reducedMotion()) return
    for (let i = 0, m = sparks ? this.count(n * 0.6, 1) : 0; i < m; i++) {
      const a = angle + rand(-0.9, 0.9), v = rand(260, 520)
      this.emit({
        shape: 'pixel', color: pick([0xfff2c0, 0xffd27a, 0xffffff]), x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        drag: 0.02, px: rand(3, 5), size: 1, end: 0.3, stretch: 4, life: rand(0.14, 0.26), fadeIn: 0.01,
      })
    }
    for (let i = 0, m = this.count(n * 0.5, 1); i < m; i++) {
      const a = angle + rand(-1.2, 1.2), v = rand(90, 260)
      this.emit({
        shape: 'pixel', dark: true, color: pick(colors), x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - rand(60, 160),
        ay: 900, drag: 0.5, px: rand(4, 7), size: 1, end: 0.8, spin: rand(-12, 12), life: rand(0.35, 0.55), fadeIn: 0.01,
      })
    }
  }

  /** Dust kicked up at the foot of what lands or falls, rolling out along the ground. */
  dust(x, y, width, { n = 8, delay = 0 } = {}) {
    if (reducedMotion()) return
    for (let i = 0, m = this.count(n, 1); i < m; i++) {
      const side = i % 2 ? 1 : -1
      this.emit({
        shape: 'glow', dark: true, color: pick([0x8d7e66, 0x6d604e, 0xa89a80]), x: x + side * rand(0, width * 0.3), y: y + rand(-4, 4),
        vx: side * rand(40, 140), vy: -rand(8, 40), drag: 0.04, px: width * rand(0.3, 0.5), size: 0.6, end: 1.25,
        alpha: 0.55, fadeIn: 0.12, life: rand(0.35, 0.6), delay: delay + rand(0, 0.04),
      })
    }
  }

  /** A card turned to stone coming apart (box: centre and size): chunks fall, dust rises at its foot. */
  rubble(box, { delay = 0 } = {}) {
    if (reducedMotion()) return
    for (let i = 0, n = this.count(18, 1); i < n; i++) {
      this.emit({
        shape: 'pixel', dark: true, color: pick([0x8c857b, 0x6e685f, 0xb4ac9d, 0x4a443d]),
        x: box.x + rand(-0.45, 0.45) * box.w, y: box.y + rand(-0.4, 0.4) * box.h, vx: rand(-90, 90), vy: rand(-160, -20),
        ay: 1100, drag: 0.7, px: rand(4, 9), size: 1, end: 0.8, spin: rand(-10, 10), life: rand(0.45, 0.7),
        delay: delay + rand(0, 0.12), fadeIn: 0.01,
      })
    }
    this.dust(box.x, box.y + box.h * 0.4, box.w, { n: 6, delay: delay + 0.1 })
  }

  /** A band of colour over where an area spell is about to fall, gone once it has. */
  telegraph(box, color, seconds) {
    if (!this.layer || reducedMotion()) return
    const g = this.drawing()
    const left = box.x - box.w / 2, top = box.y - box.h / 2
    g.blendMode = 'normal'
    g.rect(left, top, box.w, box.h).fill({ color, alpha: 0.3 })
    g.rect(left, top, box.w, box.h).stroke({ width: 3, color, alpha: 0.85 })
    g.alpha = 0.2
    this.layer.addChildAt(g, 0)
    let age = 0
    const step = (ticker) => {
      age += Math.min(ticker.deltaMS, 50) / 1000
      if (g.destroyed || age >= seconds + 0.2) { this.app?.ticker.remove(step); this.putAway(g); return }
      g.alpha = age < seconds ? 0.2 + 0.8 * (age / seconds) : 1 - (age - seconds) / 0.2
    }
    this.app.ticker.add(step)
  }

  /* ── the area spells, whoever casts them ───────────────────── */
  /** Arrows' wake falling over a lane (the arrows themselves: useBoardFX). */
  rain(box) {
    if (!this.layer || reducedMotion()) return
    for (let i = 0, n = this.count(26, 1); i < n; i++) {
      this.emit({
        shape: 'spark', color: pick([0xffe2a0, 0xffc46a, 0xffffff]), x: box.x + rand(-0.5, 0.5) * box.w - 70, y: box.y - rand(200, 330),
        vx: 190, vy: rand(780, 1000), px: rand(8, 14), size: 1, end: 0.7, stretch: 4, alpha: 0.7, life: 0.34, delay: rand(0, 0.35),
      })
    }
  }

  /** A sun that bursts behind the field it judges. */
  sun(box) {
    if (!this.layer || reducedMotion()) return
    const gold = [0xffc83a, 0xfff0b0, 0xff8a1e]
    this.flash(box.x, box.y, gold[0], { size: 7, life: 0.75 })
    this.ring(box.x, box.y, gold[0], { from: 30, to: Math.max(180, box.w * 0.6), width: 14, life: 0.65, delay: 0.08 })
    this.rays(box.x, box.y, gold, { count: 14, length: Math.max(2, box.w / 170), life: 0.95 })
    for (let i = 0, n = this.count(30, 1); i < n; i++) {
      const a = rand(0, Math.PI * 2), v = rand(160, 460)
      this.emit({ shape: pick(['glow', 'pixel']), color: pick(gold), x: box.x, y: box.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ay: -40, drag: 0.15, px: rand(6, 18), end: 0.1, life: rand(0.5, 1) })
    }
    this.tint(gold[0], 0.16, 0.5)
  }

  /** Acid mist that rolls over a field, with bubbles in it. */
  mist(box) {
    if (!this.layer || reducedMotion()) return
    for (let i = 0, n = this.count(16, 1); i < n; i++) {
      this.emit({
        shape: 'glow', dark: true, color: pick([0x7fae2a, 0x5c8a22, 0xa6d048]), x: box.x + rand(-0.55, 0.55) * box.w, y: box.y + rand(-0.4, 0.45) * box.h,
        vx: rand(-50, 50), vy: rand(-16, 10), px: rand(150, 260), size: 0.6, end: 1.25, alpha: 0.42, fadeIn: 0.3, life: rand(1.1, 1.7), delay: rand(0, 0.25),
      })
    }
    for (let i = 0, n = this.count(18, 1); i < n; i++) {
      this.emit({
        shape: 'pixel', color: pick([0xc6f25a, 0x8fce34]), x: box.x + rand(-0.5, 0.5) * box.w, y: box.y + rand(-0.1, 0.5) * box.h,
        vy: rand(-90, -35), sway: 22, px: rand(4, 8), end: 0.5, life: rand(0.6, 1.2), delay: rand(0.1, 0.7),
      })
    }
  }
}

export const spellFX = new SpellFXEngine()
