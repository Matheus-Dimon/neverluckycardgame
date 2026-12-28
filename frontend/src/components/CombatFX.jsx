import React from 'react'
// The site's Content-Security-Policy has no 'unsafe-eval' (vercel.json): without this, Pixi writes its
// shader code with new Function and refuses to start. It must come before any renderer is made.
import 'pixi.js/unsafe-eval'
import { AnimatedSprite, Application, Container, Graphics, Rectangle, Sprite, Texture } from 'pixi.js'
import { gsap } from 'gsap'
import { density, films, numbers } from '../images/fx/fx.json'
import { reducedMotion } from '../utils/heroMotion.js'
import { fxGone, fxSettled } from '../utils/gpuTurn.js'
import { vfx } from '../vfx/engine.js'
import { combatFX } from '../vfx/combat.js'
import { painters } from '../vfx/target.js'
import { useEngineField } from './EngineField.jsx'

export { combatFX }

/**
 * The canvas of the board's animations over the page (PixiJS v8).
 *
 * One full-viewport canvas: particles and ribbons (src/vfx/engine.js) for blows, spells and healing,
 * and the pixel art drawn by scripts/pixel-art/fx.mjs for what is an object (arrows, stones, hands,
 * the card drawn, the mana crystal) and for the numbers. What to draw comes from src/vfx/combat.js,
 * in viewport (clientX/clientY) coordinates. Without WebGL 2 only the pixel art is drawn.
 */

/** The films still played; the others became particles. */
const FILMS = ['hands', 'draw', 'mana', 'arrow', 'stone']

const files = import.meta.glob('../images/fx/*.webp', { eager: true, query: '?url', import: 'default' })

// The files are read once; each canvas makes its own textures out of them
let pictures = null
const loadPictures = () => (pictures ||= Promise.all(
  [...FILMS, 'numeros-dano', 'numeros-cura', 'numeros-armadura'].map(async (name) => {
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

/** The painter of vfx/combat.js on that canvas, which hosts the particles as well. */
export class PixiPainter {
  constructor() {
    this.app = null
    this.host = null
    this.textures = {}
  }

  attach(app, loaded) {
    this.app = app
    this.textures = Object.fromEntries(loaded.map(([name, image]) => {
      const film = films[name]
      return [name, film ? cut(image, film.w, film.h, film.n) : cut(image, numbers.w, numbers.h, numbers.glyphs.length)]
    }))
    this.sleepWhenIdle(app)
    this.raise(combatFX.raised)
    this.leave = painters.take(this)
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
      try {
        vfx.attach(app) // the particle shaders compile on this same frame
        vfx.warm()
      } catch (err) {
        console.warn('Particles disabled:', err?.message || err)
        vfx.detach()
      }
      app.render()
      vfx.settle()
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
    for (const method of ['addChild', 'addChildAt']) {
      const original = stage[method].bind(stage)
      stage[method] = (...args) => { wake(); return original(...args) }
    }
    vfx.onWake = wake
    // After the render of the frame (lower priority runs later): that frame was already empty
    ticker.add(() => {
      const busy = vfx.busy || stage.children.some(child => child !== vfx.root)
      if (busy) { quiet = 0; return }
      if (++quiet >= 3) ticker.stop()
    }, null, -100)
    this.wake = wake
  }

  detach() {
    this.leave?.()
    vfx.onWake = null
    vfx.detach()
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

  film(name, x, y, { at = 0.5, scale = 0, turn = 0, flip = false, speed = 1, size = 0, squash = 1 } = {}) {
    if (!this.textures[name]) return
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

  number(x, y, value, kind) {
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

  /** An arrow or a stone in flight: see vfx/combat.js. */
  solid(kind) {
    const textures = this.textures[kind], arrow = kind === 'arrow', half = this.px * 17 // of the drawn arrow
    const head = new AnimatedSprite(textures)
    head.anchor.set(0.5)
    head.scale.set(this.px)
    if (!arrow) {
      head.animationSpeed = films[kind].fps / 60
      head.play()
    }
    this.app.stage.addChild(head)
    const turnTo = (heading) => { // one picture for each direction
      const n = textures.length, i = ((Math.round((heading / (Math.PI * 2)) * n) % n) + n) % n
      if (head.currentFrame !== i) head.gotoAndStop(i)
    }
    return {
      half,
      /** Returns false when it is gone. */
      at: (x, y, heading) => {
        if (head.destroyed) return false
        head.position.set(this.snap(x), this.snap(y))
        if (arrow) turnTo(heading)
        return true
      },
      gone: () => this._kill(head),
      /** The arrow stays in what it hit for a moment, still quivering. */
      stick: (atX, atY, heading) => {
        if (head.destroyed) return
        const c = Math.cos(heading), k = Math.sin(heading), x = this.snap(atX), y = this.snap(atY), quiver = { t: 0 }
        gsap.to(quiver, {
          t: 1, duration: 0.26, ease: 'none',
          onUpdate: () => {
            if (head.destroyed) return
            const off = Math.sin(quiver.t * 30) * 4 * (1 - quiver.t) ** 1.5
            head.position.set(x - k * off, y + c * off)
          },
        })
        gsap.to(head, { alpha: 0, duration: 0.16, delay: 0.4, ease: 'steps(3)', onComplete: () => this._kill(head) })
      },
    }
  }

  flash(color, alpha, duration) {
    const { width, height } = this.app.screen
    const g = new Graphics()
    g.rect(0, 0, width, height).fill({ color })
    g.alpha = alpha
    this.app.stage.addChildAt(g, 0)
    gsap.to(g, { alpha: 0, duration, ease: 'steps(4)', onComplete: () => this._kill(g) })
  }

  raise(on) {
    if (this.host) this.host.style.zIndex = on ? 950 : 300
  }

  /** One push of the board, by its element. */
  shake(push, angle) {
    const el = document.querySelector('.board-root')
    if (!el) return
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

/** inMatch: this is the canvas of a match. While the battlefield engine draws it, the effects are the engine's and no other context is opened. */
export default function CombatFXCanvas({ inMatch = false }) {
  const hostRef = React.useRef(null)
  const engine = useEngineField(), idle = inMatch && engine.on

  React.useEffect(() => {
    const host = hostRef.current
    if (!host || idle) return
    const painter = new PixiPainter()
    painter.host = vfx.host = host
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
        painter.warmUp(app)
        fxSettled()
        const loaded = await pictures
        if (destroyed) {
          vfx.detach()
          app.destroy(REMOVE_CANVAS)
          app = null
          return
        }
        host.appendChild(app.canvas)
        painter.attach(app, loaded)
      } catch (err) {
        console.warn('CombatFX disabled:', err?.message || err)
        if (app) {
          vfx.detach()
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
      if (app && painter.app === app) {
        painter.detach() // the particles first: they live on this app
        try { app.destroy(REMOVE_CANVAS, { children: true }) } catch {}
        app = null
      }
    }
  }, [idle])

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 300 }}
    />
  )
}
