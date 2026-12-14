import React from 'react'
import { Application, Container, Sprite, Texture, Graphics, Text, TextStyle } from 'pixi.js'
import { gsap } from 'gsap'

/**
 * CombatFX — positioned, GPU-accelerated combat spectacle (PixiJS v8).
 *
 * A single full-viewport overlay canvas exposes an imperative API
 * (`combatFX.projectile/impact/slash/heal/heroPower/floatNumber/shake`).
 * Effects are placed in viewport (clientX/clientY) coordinates, so callers
 * can feed them straight from getBoundingClientRect(). Purely cosmetic and
 * fully decoupled from game state — it replaces the old centred
 * HologramLayer and the imperative DOM particles in AnimationLayer.
 */

function makeGlowTexture() {
  const size = 64
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  grd.addColorStop(0, 'rgba(255,255,255,1)')
  grd.addColorStop(0.35, 'rgba(255,255,255,0.55)')
  grd.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grd
  g.fillRect(0, 0, size, size)
  return Texture.from(c)
}

// Not `true`: that also wipes the pools PixiJS shares between every app on the
// page, and crashes the one still drawing (menu and board overlap for a moment).
const REMOVE_CANVAS = { removeView: true }

const rand = (a, b) => a + Math.random() * (b - a)

const PROJECTILE = {
  arrow: { color: 0xf3ead0, size: 14, trail: 0xd9c89a },
  stone: { color: 0xcabfa6, size: 16, trail: 0x8d8372 },
  spark: { color: 0xaecbff, size: 15, trail: 0x6f9bff },
  fireball: { color: 0xff7a2a, size: 26, trail: 0xff4d1a },
  healglow: { color: 0x8cf0ac, size: 18, trail: 0x37c46a },
}

const IMPACT = {
  strike: { color: 0xfff2c8, ring: 0xffe08a, sparks: 10 },
  fire: { color: 0xffb060, ring: 0xff5a1e, sparks: 16 },
  heal: { color: 0xa8ffc6, ring: 0x37c46a, sparks: 10 },
}

class CombatFXEngine {
  constructor() {
    this.app = null
    this.glow = null
    this.ready = false
  }

  attach(app) {
    this.app = app
    this.glow = makeGlowTexture()
    this.ready = true
  }

  detach() {
    this.ready = false
    this.app = null
    this.glow = null
  }

  _add(child) {
    if (this.ready) this.app.stage.addChild(child)
    return child
  }

  _sprite(x, y, size, color, alpha = 1, blend = 'add') {
    const s = new Sprite(this.glow)
    s.anchor.set(0.5)
    s.x = x
    s.y = y
    s.width = s.height = size
    s.tint = color
    s.alpha = alpha
    s.blendMode = blend
    return s
  }

  _kill(obj) {
    if (!obj) return
    gsap.killTweensOf(obj)
    if (obj.parent) obj.parent.removeChild(obj)
    obj.destroy?.()
  }

  /* ── floating damage / heal number ─────────────────────────── */
  floatNumber(x, y, value, kind = 'damage') {
    if (!this.ready) return
    const isHeal = kind === 'heal'
    const style = new TextStyle({
      fontFamily: 'Cinzel, serif',
      fontSize: 42,
      fontWeight: '900',
      fill: isHeal ? 0x9dffbd : 0xff6a52,
      stroke: { color: 0x120608, width: 6 },
      dropShadow: { color: 0x000000, blur: 6, distance: 2, alpha: 0.8, angle: Math.PI / 2 },
    })
    const label = new Text({ text: (isHeal ? '+' : '') + value, style })
    label.anchor.set(0.5)
    label.x = x
    label.y = y
    label.scale.set(0.3)
    this._add(label)

    gsap.timeline({ onComplete: () => this._kill(label) })
      .to(label.scale, { x: 1.15, y: 1.15, duration: 0.18, ease: 'back.out(3)' })
      .to(label.scale, { x: 1, y: 1, duration: 0.12 })
      .to(label, { y: y - 70, duration: 0.9, ease: 'power1.out' }, 0)
      .to(label, { alpha: 0, duration: 0.4 }, 0.7)
  }

  /* ── impact burst (ring + sparks + flash) ──────────────────── */
  impact(x, y, kind = 'strike') {
    if (!this.ready) return
    const cfg = IMPACT[kind] || IMPACT.strike

    const flash = this._sprite(x, y, 20, cfg.color, 0.95)
    this._add(flash)
    gsap.timeline({ onComplete: () => this._kill(flash) })
      .to(flash, { width: 150, height: 150, alpha: 0, duration: 0.4, ease: 'power3.out' })

    const ring = new Graphics()
    ring.circle(0, 0, 14).stroke({ width: 3, color: cfg.ring, alpha: 0.9 })
    ring.x = x
    ring.y = y
    ring.blendMode = 'add'
    this._add(ring)
    gsap.timeline({ onComplete: () => this._kill(ring) })
      .to(ring.scale, { x: 4.2, y: 4.2, duration: 0.45, ease: 'power3.out' }, 0)
      .to(ring, { alpha: 0, duration: 0.45, ease: 'power2.out' }, 0)

    for (let i = 0; i < cfg.sparks; i++) {
      const ang = (i / cfg.sparks) * Math.PI * 2 + rand(-0.3, 0.3)
      const dist = rand(40, 95)
      const sp = this._sprite(x, y, rand(6, 12), cfg.color, 1)
      this._add(sp)
      gsap.timeline({ onComplete: () => this._kill(sp) })
        .to(sp, { x: x + Math.cos(ang) * dist, y: y + Math.sin(ang) * dist, duration: rand(0.4, 0.7), ease: 'power3.out' }, 0)
        .to(sp, { width: 1, height: 1, alpha: 0, duration: 0.5, ease: 'power2.in' }, 0.1)
    }
  }

  /* ── crescent slash (melee contact) ────────────────────────── */
  slash(x, y, angle = 0, color = 0xfff0c0) {
    if (!this.ready) return
    const g = new Graphics()
    g.arc(0, 0, 46, -0.9, 0.9).stroke({ width: 7, color, alpha: 0.95, cap: 'round' })
    g.x = x
    g.y = y
    g.rotation = angle
    g.blendMode = 'add'
    g.scale.set(0.2)
    g.alpha = 0
    this._add(g)
    gsap.timeline({ onComplete: () => this._kill(g) })
      .to(g, { alpha: 1, duration: 0.06 }, 0)
      .to(g.scale, { x: 1.3, y: 1.3, duration: 0.22, ease: 'power4.out' }, 0)
      .to(g, { rotation: angle + 0.5, duration: 0.22, ease: 'power2.out' }, 0)
      .to(g, { alpha: 0, duration: 0.18, ease: 'power2.in' }, 0.14)
  }

  /* ── traveling projectile with trail ───────────────────────── */
  projectile(from, to, kind = 'spark', duration = 800) {
    if (!this.ready) return
    const cfg = PROJECTILE[kind] || PROJECTILE.spark
    const durS = Math.max(0.15, (duration * 0.62) / 1000)

    const head = this._sprite(from.x, from.y, cfg.size * 2.2, cfg.color, 1)
    this._add(head)

    let lastTrail = 0
    const emitTrail = () => {
      const t = this._sprite(head.x, head.y, cfg.size * 1.4, cfg.trail, 0.7)
      this._add(t)
      gsap.to(t, {
        width: 2, height: 2, alpha: 0, duration: 0.4, ease: 'power2.out',
        onComplete: () => this._kill(t),
      })
    }
    const ticker = () => {
      const now = performance.now()
      if (now - lastTrail > 16) { emitTrail(); lastTrail = now }
    }
    if (this.ready) this.app.ticker.add(ticker)

    gsap.to(head, {
      x: to.x,
      y: to.y,
      duration: durS,
      ease: kind === 'fireball' ? 'power1.in' : 'none',
      onComplete: () => {
        if (this.ready) this.app.ticker.remove(ticker)
        this._kill(head)
      },
    })
  }

  /* ── holy heal aura (upward motes + ring) ──────────────────── */
  heal(x, y) {
    if (!this.ready) return
    const ring = new Graphics()
    ring.circle(0, 0, 18).stroke({ width: 3, color: 0x7cf0a8, alpha: 0.85 })
    ring.x = x
    ring.y = y
    ring.blendMode = 'add'
    this._add(ring)
    gsap.timeline({ onComplete: () => this._kill(ring) })
      .to(ring.scale, { x: 3, y: 3, duration: 0.6, ease: 'power2.out' }, 0)
      .to(ring, { alpha: 0, duration: 0.6 }, 0)

    for (let i = 0; i < 14; i++) {
      const sp = this._sprite(x + rand(-34, 34), y + rand(-10, 24), rand(5, 10), i % 3 ? 0x8cf0ac : 0xe9ffd0, 0.9)
      this._add(sp)
      gsap.timeline({ onComplete: () => this._kill(sp), delay: rand(0, 0.25) })
        .to(sp, { y: `-=${rand(60, 110)}`, duration: rand(0.7, 1.1), ease: 'power1.out' }, 0)
        .to(sp, { alpha: 0, width: 1, height: 1, duration: 0.6, ease: 'power2.in' }, 0.3)
    }
  }

  /* ── hero-power flavour burst ──────────────────────────────── */
  heroPower(x, y, effect, faction) {
    if (!this.ready) return
    if (effect === 'damage') {
      this.impact(x, y, 'fire')
      for (let i = 0; i < 14; i++) {
        const sp = this._sprite(x + rand(-14, 14), y + rand(-4, 10), rand(8, 18), i % 2 ? 0xff7a2a : 0xffc24d, 0.95)
        this._add(sp)
        gsap.timeline({ onComplete: () => this._kill(sp), delay: rand(0, 0.18) })
          .to(sp, { y: `-=${rand(60, 120)}`, x: `+=${rand(-26, 26)}`, duration: rand(0.5, 0.9), ease: 'power1.out' }, 0)
          .to(sp, { alpha: 0, duration: 0.5 }, 0.2)
      }
      this.shake(10)
    } else if (effect === 'heal_target' || effect === 'heal') {
      this.heal(x, y)
      const ring = new Graphics()
      ring.circle(0, 0, 18).stroke({ width: 3, color: 0xffe9a8, alpha: 0.9 })
      ring.x = x
      ring.y = y
      ring.blendMode = 'add'
      this._add(ring)
      gsap.timeline({ onComplete: () => this._kill(ring) })
        .to(ring.scale, { x: 3.4, y: 3.4, duration: 0.6, ease: 'power2.out' }, 0)
        .to(ring, { alpha: 0, duration: 0.6 }, 0)
    } else {
      this.impact(x, y, 'strike')
      this.cast(x, y, faction)
    }
  }

  /* ── summon / battlecry rune pulse ─────────────────────────── */
  cast(x, y, faction) {
    if (!this.ready) return
    const color = faction === 'trevas' ? 0xb166e6 : 0xe3c15a
    for (const [startR, endR, delay] of [[0.2, 2.6, 0], [0.2, 3.4, 0.08]]) {
      const ring = new Graphics()
      ring.circle(0, 0, 16).stroke({ width: 3, color, alpha: 0.85 })
      ring.x = x
      ring.y = y
      ring.blendMode = 'add'
      ring.scale.set(startR)
      this._add(ring)
      gsap.timeline({ onComplete: () => this._kill(ring), delay })
        .to(ring.scale, { x: endR, y: endR, duration: 0.55, ease: 'power3.out' }, 0)
        .to(ring, { alpha: 0, duration: 0.5 }, 0.1)
    }
    for (let i = 0; i < 8; i++) {
      const sp = this._sprite(x + rand(-18, 18), y + rand(-6, 14), rand(4, 8), color, 0.9)
      this._add(sp)
      gsap.timeline({ onComplete: () => this._kill(sp), delay: rand(0, 0.15) })
        .to(sp, { y: `-=${rand(40, 80)}`, duration: rand(0.5, 0.8), ease: 'power1.out' }, 0)
        .to(sp, { alpha: 0, duration: 0.5 }, 0.2)
    }
  }

  /* ── death dissolve (ash + dark ring) ──────────────────────── */
  death(x, y) {
    if (!this.ready) return
    for (let i = 0; i < 16; i++) {
      const ang = rand(0, Math.PI * 2)
      const dist = rand(18, 66)
      const sp = this._sprite(x + rand(-8, 8), y + rand(-8, 8), rand(9, 20), i % 3 ? 0x6b6f7a : 0x2a2d36, 0.85, 'normal')
      this._add(sp)
      gsap.timeline({ onComplete: () => this._kill(sp) })
        .to(sp, { x: x + Math.cos(ang) * dist, y: y + Math.sin(ang) * dist + 22, duration: rand(0.6, 1.0), ease: 'power2.out' }, 0)
        .to(sp, { alpha: 0, width: '+=22', height: '+=22', duration: 0.6, ease: 'power1.in' }, 0.2)
    }
    const ring = new Graphics()
    ring.circle(0, 0, 16).stroke({ width: 3, color: 0x9aa0ad, alpha: 0.7 })
    ring.x = x
    ring.y = y
    this._add(ring)
    gsap.timeline({ onComplete: () => this._kill(ring) })
      .to(ring.scale, { x: 3, y: 3, duration: 0.4, ease: 'power2.out' }, 0)
      .to(ring, { alpha: 0, duration: 0.4 }, 0)
  }

  /* ── legendary reveal (golden burst + rays) ────────────────── */
  legendaryReveal(x, y) {
    if (!this.ready) return
    const gold = 0xffcf6b
    const flash = this._sprite(x, y, 40, 0xffffff, 0.9)
    this._add(flash)
    gsap.to(flash, { width: 360, height: 360, alpha: 0, duration: 0.5, ease: 'power3.out', onComplete: () => this._kill(flash) })

    const ring = new Graphics()
    ring.circle(0, 0, 22).stroke({ width: 4, color: gold, alpha: 0.95 })
    ring.x = x
    ring.y = y
    ring.blendMode = 'add'
    this._add(ring)
    gsap.timeline({ onComplete: () => this._kill(ring) })
      .to(ring.scale, { x: 6, y: 6, duration: 0.6, ease: 'power3.out' }, 0)
      .to(ring, { alpha: 0, duration: 0.6 }, 0)

    for (let i = 0; i < 22; i++) {
      const ang = (i / 22) * Math.PI * 2
      const dist = rand(80, 180)
      const sp = this._sprite(x, y, rand(6, 14), i % 2 ? gold : 0xfff2c8, 1)
      this._add(sp)
      gsap.timeline({ onComplete: () => this._kill(sp) })
        .to(sp, { x: x + Math.cos(ang) * dist, y: y + Math.sin(ang) * dist, duration: rand(0.5, 0.9), ease: 'power3.out' }, 0)
        .to(sp, { alpha: 0, width: 1, height: 1, duration: 0.5 }, 0.2)
    }
  }

  /* ── full-screen colour flash ──────────────────────────────── */
  screenFlash(color = 0xffffff, alpha = 0.5, duration = 0.6) {
    if (!this.ready) return
    const w = this.app.renderer.width / this.app.renderer.resolution
    const h = this.app.renderer.height / this.app.renderer.resolution
    const g = new Graphics()
    g.rect(0, 0, w, h).fill({ color, alpha })
    g.blendMode = 'screen'
    this._add(g)
    gsap.to(g, { alpha: 0, duration, ease: 'power2.out', onComplete: () => this._kill(g) })
  }

  /* ── board screen-shake ────────────────────────────────────── */
  shake(intensity = 8) {
    const el = document.querySelector('.board-root')
    if (!el) return
    gsap.killTweensOf(el, 'x,y')
    gsap.fromTo(
      el,
      { x: 0, y: 0 },
      {
        x: `random(-${intensity}, ${intensity})`,
        y: `random(-${intensity * 0.6}, ${intensity * 0.6})`,
        duration: 0.05,
        repeat: 6,
        yoyo: true,
        repeatRefresh: true,
        ease: 'power1.inOut',
        onComplete: () => gsap.set(el, { clearProps: 'x,y' }),
      }
    )
  }
}

export const combatFX = new CombatFXEngine()

export default function CombatFXCanvas() {
  const hostRef = React.useRef(null)

  React.useEffect(() => {
    const host = hostRef.current
    if (!host) return
    let app = null
    let destroyed = false

    const start = async () => {
      try {
        app = new Application()
        await app.init({
          resizeTo: window,
          backgroundAlpha: 0,
          antialias: true,
          autoDensity: true,
          resolution: Math.min(window.devicePixelRatio || 1, 2),
          preference: 'webgl',
        })
        if (destroyed) {
          app.destroy(REMOVE_CANVAS)
          app = null
          return
        }
        host.appendChild(app.canvas)
        combatFX.attach(app)
      } catch (err) {
        console.warn('CombatFX disabled:', err?.message || err)
        if (app) {
          try { app.destroy(REMOVE_CANVAS) } catch {}
          app = null
        }
      }
    }
    start()

    return () => {
      destroyed = true
      combatFX.detach()
      if (app) {
        try { app.destroy(REMOVE_CANVAS, { children: true, texture: true }) } catch {}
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
