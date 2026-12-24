import React from 'react'
// The site's Content-Security-Policy has no 'unsafe-eval' (vercel.json): without this, Pixi writes its
// shader code with new Function and refuses to start. It must come before any renderer is made.
import 'pixi.js/unsafe-eval'
import { AnimatedSprite, Application, Container, Graphics, Rectangle, Sprite, Texture } from 'pixi.js'
import { gsap } from 'gsap'
import { density, films, numbers } from '../images/fx/fx.json'
import { reducedMotion } from '../utils/heroMotion.js'
import { spellFX } from './SpellFX.js'
import { fxGone, fxSettled } from '../utils/gpuTurn.js'

/**
 * CombatFX — the board's animations, in pixel art (PixiJS v8).
 *
 * One full-viewport canvas that plays the films drawn by scripts/pixel-art/fx.mjs. Effects are
 * placed in viewport (clientX/clientY) coordinates, so callers can feed them straight from
 * getBoundingClientRect(). Purely cosmetic and fully decoupled from game state.
 */

const files = import.meta.glob('../images/fx/*.webp', { eager: true, query: '?url', import: 'default' })

// The files are read once; each canvas makes its own textures out of them
let pictures = null
const loadPictures = () => (pictures ||= Promise.all(
  [...Object.keys(films), 'numeros-dano', 'numeros-cura', 'numeros-armadura'].map(async (name) => {
    const image = new Image()
    image.src = files[`../images/fx/${name}.webp`]
    await image.decode()
    return [name, image]
  })
).catch((err) => { pictures = null; throw err }))

const cut = (image, w, h, count) => {
  const { source } = Texture.from(image, true)
  source.scaleMode = 'nearest'
  source.resolution = density // the files have this many pixels for each one the films are measured in
  return Array.from({ length: count }, (_, i) => new Texture({ source, frame: new Rectangle(i * w, 0, w, h) }))
}

// Not `true`: that also wipes the pools PixiJS shares between every app on the
// page, and crashes the one still drawing (menu and board overlap for a moment).
const REMOVE_CANVAS = { removeView: true }

const NUMBER_KIND = { damage: 'dano', heal: 'cura', armor: 'armadura' }
/*
 * Numbers with the target's name (see marked): one shown by the blow waits this long for the board
 * to catch up, and a cure already counted ignores a late correction of itself for as long.
 */
const NAMED_MARK_MS = 6000

// What each projectile leaves behind, and how often (ms); an arrow leaves a thin streak (SpellFX)
const TRAIL = { arrow: [null, 16], stone: ['puff', 90], spark: ['glint', 40], fireball: ['ember', 22], healglow: ['glint', 35] }
// How each one covers its way: what is loosed or thrown keeps its speed, what is conjured gathers it
const FLIGHT_EASE = { fireball: 'power1.in', healglow: 'sine.in', spark: 'sine.in' }

const ARROW_WAKE = 30 // ms between two sparks of the wake of a hero's arrow

class CombatFXEngine {
  constructor() {
    this.app = null
    this.textures = {}
    this.ready = false
    this.marks = []
    this.struck = 0 // when the last blow landed
  }

  attach(app, loaded) {
    this.app = app
    this.textures = Object.fromEntries(loaded.map(([name, image]) => {
      const film = films[name]
      return [name, film ? cut(image, film.w, film.h, film.n) : cut(image, numbers.w, numbers.h, numbers.glyphs.length)]
    }))
    spellFX.attach(app) // the light of the looks sold in the shop, on the same canvas
    this.sleepWhenIdle(app)
    this.ready = true
  }

  /**
   * Sprites and Graphics all draw with Pixi's one batch shader, compiled on its first draw: that was
   * 2.9 s with the page frozen on the first blow of a match (Windows/D3D). It is compiled now, on the
   * way into the match, with one invisible pixel. Four textures a batch instead of sixteen make that
   * shader a quarter of the size; the effects never show more than a few textures at once.
   */
  warmUp(app) {
    try {
      const limits = app.renderer.limits
      if (limits?.maxBatchableTextures > 4) limits.maxBatchableTextures = 4
      const dot = new Sprite(Texture.WHITE)
      dot.width = dot.height = 1
      dot.alpha = 0.004
      dot.position.set(-4, -4)
      app.stage.addChild(dot)
      app.render()
      dot.destroy()
    } catch (err) {
      console.warn('CombatFX warm-up:', err?.message || err)
    }
  }

  /**
   * The canvas is there the whole time, but most of the time it has nothing on it: the ticker (and
   * the 60 renders a second it drives) stops once the stage has been empty for a few frames, and
   * starts again the moment anything is added to it or to the spells' layer.
   */
  sleepWhenIdle(app) {
    const { ticker, stage } = app
    let quiet = 0
    const wake = () => { quiet = 0; if (!ticker.started) ticker.start() }
    for (const container of [stage, spellFX.layer]) {
      if (!container) continue
      for (const method of ['addChild', 'addChildAt']) {
        const original = container[method].bind(container)
        container[method] = (...args) => { wake(); return original(...args) }
      }
    }
    // After the render of the frame (lower priority runs later): that frame was already empty
    ticker.add(() => {
      const busy = stage.children.some(child => child !== spellFX.layer) || spellFX.layer?.children.length > 0
      if (busy) { quiet = 0; return }
      if (++quiet >= 3) ticker.stop()
    }, null, -100)
    this.wake = wake
  }

  detach() {
    this.ready = false
    spellFX.detach()
    this.app = null
    for (const [first] of Object.values(this.textures)) first.source.destroy()
    this.textures = {}
  }

  /** How many screen pixels each drawn pixel takes. */
  get px() { return Math.min(window.innerWidth, window.innerHeight) < 600 ? 2 : 3 }
  snap(v) { return Math.round(v / this.px) * this.px }
  /**
   * The same, for a film over something `height` px tall. A card gets a film of about its own size
   * (2 is one file pixel per screen pixel on a desktop), so its neighbours and their numbers stay
   * readable.
   */
  pxFor(height) {
    if (!height || height >= 170) return this.px
    return height >= 56 ? 2 : 1.5
  }

  _kill(obj) {
    if (!obj || obj.destroyed) return
    gsap.killTweensOf(obj)
    obj.parent?.removeChild(obj)
    obj.destroy({ children: true })
  }

  /**
   * Plays a film once. at: which part of the picture stays on the point (0 top, 1 bottom);
   * scale: whole number added to the size of the pixels; turn: quarter turns;
   * size: height in px of what it plays on, which sets the size of the pixels (see pxFor);
   * squash: height over width, to lay a round film flat on the floor.
   */
  play(name, x, y, { at = 0.5, scale = 0, turn = 0, flip = false, delay = 0, speed = 1, size = 0, squash = 1 } = {}) {
    if (!this.ready) return
    if (delay) {
      gsap.delayedCall(delay, () => this.play(name, x, y, { at, scale, turn, flip, speed, size, squash }))
      return
    }
    const sprite = new AnimatedSprite(this.textures[name])
    const px = this.pxFor(size) + scale
    sprite.anchor.set(0.5, at)
    sprite.position.set(this.snap(x), this.snap(y))
    sprite.scale.set(px * (flip ? -1 : 1), px * squash)
    sprite.rotation = turn * (Math.PI / 2)
    sprite.animationSpeed = (films[name].fps / 60) * speed
    sprite.loop = false
    sprite.onComplete = () => this._kill(sprite)
    this.app.stage.addChild(sprite)
    sprite.play()
  }

  /**
   * Whether this wound or cure already has its number, so the same one is not shown twice.
   * key: the target ('card:<id>', 'hero:<key>'). A number the blow showed for that target is
   * taken by the first change of the board that follows, however late the state comes; a cure
   * counted that way also covers the server's correction of it. Without names, the place decides.
   */
  marked(x, y, kind, within = 900, key = null) {
    const now = performance.now()
    this.marks = this.marks.filter(mark => now - mark.time < (mark.key ? NAMED_MARK_MS : within))
    if (key) {
      const waiting = this.marks.find(mark => mark.key === key && mark.kind === kind && !mark.taken)
      if (waiting) {
        waiting.taken = now
        return true
      }
      if (kind === 'heal' && this.marks.some(mark => mark.key === key && mark.kind === kind && mark.blow && mark.taken && now - mark.taken < NAMED_MARK_MS)) return true
    }
    return this.marks.some(mark => !mark.key && mark.kind === kind && now - mark.time < within && Math.hypot(mark.x - x, mark.y - y) < 90)
  }

  /* ── floating number ───────────────────────────────────────── */
  /**
   * key: the target, so the board does not count it again (see marked); counted: the board is the
   * one showing it, so it waits for nothing; delay: in seconds.
   */
  floatNumber(x, y, value, kind = 'damage', { key = null, counted = false, delay = 0 } = {}) {
    const now = performance.now()
    this.marks.push({ x, y, kind, key, time: now, taken: counted ? now : 0, blow: !counted })
    if (!this.ready) return
    if (delay) {
      gsap.delayedCall(delay, () => this.drawNumber(x, y, value, kind))
      return
    }
    this.drawNumber(x, y, value, kind)
  }

  drawNumber(x, y, value, kind) {
    if (!this.ready) return
    const size = this.px + 1, glyphs = `${kind === 'damage' ? '-' : '+'}${value}`
    const label = new Container()
    ;[...glyphs].forEach((glyph, i) => {
      const digit = new Sprite(this.textures[`numeros-${NUMBER_KIND[kind]}`][numbers.glyphs.indexOf(glyph)])
      digit.x = i * (numbers.w - 2)
      label.addChild(digit)
    })
    label.pivot.set((glyphs.length * (numbers.w - 2)) / 2, numbers.h / 2)
    label.position.set(this.snap(x), this.snap(y))
    this.app.stage.addChild(label)

    // Less motion: the number only appears, stays to be read and goes
    if (reducedMotion()) {
      label.scale.set(size)
      gsap.delayedCall(1.3, () => this._kill(label))
      return
    }

    // It jumps, stays to be read and goes up, always in whole pixels
    const move = { y: 0, size: size + 2 }
    gsap.timeline({
      onUpdate: () => {
        if (label.destroyed) return
        label.scale.set(Math.round(move.size))
        label.y = this.snap(y + move.y)
      },
      onComplete: () => this._kill(label),
    })
      .to(move, { size, duration: 0.14, ease: 'power2.in' })
      .to(move, { y: -26, duration: 0.2, ease: 'power3.out' }, 0)
      .to(move, { y: -66, duration: 0.6, ease: 'power1.in' }, 0.62)
      .call(() => { if (!label.destroyed) label.alpha = 0.55 }, null, 1.05)
  }

  /* ── contact ───────────────────────────────────────────────── */
  /** size: height of what is hit (see pxFor). The flash is brightest at once and goes fast. */
  impact(x, y, kind = 'strike', size = 0) {
    this.struck = performance.now()
    if (kind === 'fire') this.play('explosion', x, y, { size })
    else if (kind === 'magic') this.play('shock', x, y, { size })
    else if (kind === 'heal') this.play('heal', x, y, { at: 0.6, size })
    else this.play('hit', x, y, { size, speed: 1.2 })
  }

  /** The cut follows the strike, in one of four directions. */
  slash(x, y, angle = 0, size = 0) {
    this.play('slash', x, y, { turn: Math.round(angle / (Math.PI / 2)), scale: size ? 0 : 1, size, speed: 1.2 })
  }

  /* ── what flies, with its trail ────────────────────────────── */
  /**
   * caster: the hero whose look lights the trail (see SpellFX), if it is a power.
   * flight: ms in the air, for one that must land at an exact instant; else 62% of `duration`.
   */
  projectile(from, to, kind = 'spark', duration = 800, caster = null, { flight = 0 } = {}) {
    if (!this.ready) return
    const textures = this.textures[kind] || this.textures.spark
    const [trail, every] = TRAIL[kind] || TRAIL.spark
    const head = new AnimatedSprite(textures)
    head.anchor.set(0.5)
    head.scale.set(this.px)
    const heading = Math.atan2(to.y - from.y, to.x - from.x)
    if (kind === 'arrow') { // one picture for each direction
      const turn = Math.atan2(to.y - from.y, to.x - from.x) / (Math.PI * 2)
      head.gotoAndStop(((Math.round(turn * textures.length) % textures.length) + textures.length) % textures.length)
    } else {
      head.animationSpeed = films[kind].fps / 60
      head.play()
    }
    this.app.stage.addChild(head)

    // What is thrown goes over the board in a low arc; arrows and spells go straight
    const high = kind === 'stone' ? 60 : kind === 'fireball' ? 26 : 0
    const way = { t: 0 }
    let last = 0, lit = 0
    const place = () => {
      if (head.destroyed) return
      head.position.set(this.snap(from.x + (to.x - from.x) * way.t), this.snap(from.y + (to.y - from.y) * way.t - Math.sin(way.t * Math.PI) * high))
      const now = performance.now()
      if (caster && kind !== 'arrow') spellFX.trailAt(caster, head.x, head.y)
      else if (caster && now - lit >= ARROW_WAKE) { lit = now; spellFX.trailAt(caster, head.x, head.y, true) }
      if (now - last < every) return
      last = now
      if (!trail) { spellFX.streak(head.x, head.y, heading); return }
      const spread = this.px * 3
      this.play(trail, head.x + (Math.random() - 0.5) * spread, head.y + (Math.random() - 0.5) * spread)
    }
    place()
    gsap.to(way, {
      t: 1,
      duration: Math.max(0.15, (flight || duration * 0.62) / 1000),
      ease: FLIGHT_EASE[kind] || 'none',
      onUpdate: place,
      onComplete: () => this._kill(head),
    })
  }

  /* ── summons, deaths and the rest ──────────────────────────── */
  cast(x, y, faction) { this.play(faction === 'trevas' ? 'cast-trevas' : 'cast-luz', x, y) }
  death(x, y, { size = 0, delay = 0 } = {}) { this.play('death', x, y, { at: 0.6, size, delay }) }

  legendaryReveal(x, y) {
    this.play('legendary', x, y)
    this.screenFlash(0xf6d878, 0.16, 0.4)
  }

  /* ── full-screen colour flash, in three steps ──────────────── */
  screenFlash(color = 0xffffff, alpha = 0.5, duration = 0.6) {
    if (!this.ready) return
    const { width, height } = this.app.screen
    const g = new Graphics()
    g.rect(0, 0, width, height).fill({ color })
    g.alpha = alpha
    this.app.stage.addChildAt(g, 0)
    gsap.to(g, { alpha: 0, duration, ease: 'steps(4)', onComplete: () => this._kill(g) })
  }

  /**
   * While a window drawn over the canvas shows a power (the shop's preview), the canvas goes
   * over it; false puts it back under the screens.
   */
  raise(on) {
    if (this.host) this.host.style.zIndex = on ? 950 : 300
  }

  /* ── board screen-shake ────────────────────────────────────── */
  /** One push along the blow (any way when not given) that dies out in 240 ms; at most 8 px. */
  shake(intensity = 8, angle = Math.random() * Math.PI * 2) {
    const el = document.querySelector('.board-root')
    if (!el || reducedMotion()) return
    const push = Math.min(8, intensity * 0.6)
    const decay = (v) => [0, v, -v * 0.65, v * 0.4, -v * 0.2, 0]
    gsap.killTweensOf(el, 'x,y')
    gsap.to(el, {
      keyframes: { x: decay(Math.cos(angle) * push), y: decay(Math.sin(angle) * push * 0.7), easeEach: 'sine.inOut' },
      duration: 0.24,
      ease: 'none',
      onComplete: () => gsap.set(el, { clearProps: 'x,y' }),
    })
  }
}

export const combatFX = new CombatFXEngine()

export default function CombatFXCanvas() {
  const hostRef = React.useRef(null)

  React.useEffect(() => {
    const host = hostRef.current
    if (!host) return
    combatFX.host = host
    let app = null
    let destroyed = false

    const start = async () => {
      try {
        app = new Application()
        const pictures = loadPictures()
        pictures.catch(() => {}) // handled where it is awaited
        await app.init({
          resizeTo: window,
          backgroundAlpha: 0,
          antialias: false,
          roundPixels: true,
          autoDensity: true,
          // Pixel art in blocks of 2–3 px and soft light: one canvas pixel per CSS pixel is enough,
          // and on a phone (dpr 3) it is a ninth of the pixels to fill
          resolution: 1,
          preference: 'webgl',
        })
        // Its shader compiled, the holograms can start theirs (utils/gpuTurn.js): not after the pictures
        combatFX.warmUp(app)
        fxSettled()
        const loaded = await pictures
        if (destroyed) {
          app.destroy(REMOVE_CANVAS)
          app = null
          return
        }
        host.appendChild(app.canvas)
        combatFX.attach(app, loaded)
      } catch (err) {
        console.warn('CombatFX disabled:', err?.message || err)
        if (app) {
          try { app.destroy(REMOVE_CANVAS) } catch {}
          app = null
        }
      } finally {
        fxSettled()
      }
    }
    start()

    return () => {
      destroyed = true
      fxGone()
      if (app && combatFX.app === app) {
        combatFX.ready = false
        try { app.destroy(REMOVE_CANVAS, { children: true }) } catch {}
        combatFX.detach()
        app = null
      }
    }
  }, [])

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 300 }}
    />
  )
}
