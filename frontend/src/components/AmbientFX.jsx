import React from 'react'
import { Application, Container, Sprite, Texture } from 'pixi.js'

/**
 * AmbientFX — GPU-accelerated atmospheric layer (PixiJS v8).
 *
 * Renders rising embers and drifting dust, both in fat pixels, and soft faction light
 * (dried blood up top, the enemy's side; old gold at the bottom, the player's) behind
 * the board. Purely decorative: pointer-events are disabled and the
 * whole thing degrades to nothing if WebGL is unavailable.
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

// Embers and dust are pixels of the same size as the board's effects, on the same grid
const PIXEL = 3
const snap = (v) => Math.round(v / PIXEL) * PIXEL
const inSteps = (v) => Math.round(v * 5) / 5

export default function AmbientFX({ className = '' }) {
  const hostRef = React.useRef(null)

  React.useEffect(() => {
    const host = hostRef.current
    if (!host) return

    const reduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let app = null
    let glow = null
    let destroyed = false
    let cleanupResize = null

    const start = async () => {
      try {
        app = new Application()
        await app.init({
          resizeTo: host,
          backgroundAlpha: 0,
          antialias: false,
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
        glow = makeGlowTexture()
        const W = () => app.screen.width
        const H = () => app.screen.height

        /* ── Faction light (top = blood, bottom = gold) ──────── */
        const lightTop = new Sprite(glow)
        lightTop.anchor.set(0.5)
        lightTop.tint = 0x8a2318
        lightTop.alpha = 0.16
        lightTop.blendMode = 'add'

        const lightBottom = new Sprite(glow)
        lightBottom.anchor.set(0.5)
        lightBottom.tint = 0xb78f3d
        lightBottom.alpha = 0.16
        lightBottom.blendMode = 'add'

        const layoutLights = () => {
          lightTop.x = W() * 0.5
          lightTop.y = H() * 0.06
          lightTop.width = lightTop.height = Math.max(W(), 640) * 1.25
          lightBottom.x = W() * 0.5
          lightBottom.y = H() * 0.96
          lightBottom.width = lightBottom.height = Math.max(W(), 640) * 1.25
        }
        layoutLights()
        app.stage.addChild(lightBottom, lightTop)

        /* ── Particle pools ──────────────────────────────────── */
        const emberLayer = new Container()
        const moteLayer = new Container()
        app.stage.addChild(moteLayer, emberLayer)

        const area = Math.max(1, (W() * H()) / (1280 * 720))
        const EMBERS = reduced ? 0 : Math.round(46 * Math.min(area, 1.6))
        const MOTES = reduced ? 0 : Math.round(34 * Math.min(area, 1.6))

        const embers = []
        const motes = []

        const spawnEmber = (p, initial) => {
          p.x = rand(0, W())
          p.y = initial ? rand(0, H()) : H() + rand(0, 40)
          p.vy = rand(10, 26)
          p.vx = rand(-6, 6)
          p.size = Math.random() < 0.25 ? 2 : 1
          p.base = rand(0.45, 0.95)
          p.flick = rand(0, Math.PI * 2)
          p.flickSpeed = rand(2, 5)
          p.warm = Math.random() < 0.5 ? 0xffb765 : 0xff7a3c
        }
        const spawnMote = (p, initial) => {
          p.x = rand(0, W())
          p.y = rand(0, H())
          p.vy = rand(-5, 5)
          p.vx = rand(-8, 8)
          p.size = 1
          p.base = rand(0.2, 0.45)
          p.flick = rand(0, Math.PI * 2)
          p.flickSpeed = rand(0.6, 1.6)
          p.cool = Math.random() < 0.5 ? 0xcabfa6 : 0x9c9284 // dust
        }

        for (let i = 0; i < EMBERS; i++) {
          const s = new Sprite(Texture.WHITE)
          const p = { sprite: s }
          spawnEmber(p, true)
          s.width = s.height = PIXEL * p.size
          s.tint = p.warm
          embers.push(p)
          emberLayer.addChild(s)
        }
        for (let i = 0; i < MOTES; i++) {
          const s = new Sprite(Texture.WHITE)
          const p = { sprite: s }
          spawnMote(p, true)
          s.width = s.height = PIXEL * p.size
          s.tint = p.cool
          motes.push(p)
          moteLayer.addChild(s)
        }

        let t = 0
        const tick = (ticker) => {
          const dt = ticker.deltaMS / 1000
          t += dt

          lightTop.alpha = 0.14 + Math.sin(t * 0.6) * 0.05
          lightBottom.alpha = 0.14 + Math.sin(t * 0.6 + Math.PI) * 0.05

          for (const p of embers) {
            p.y -= p.vy * dt
            p.x += p.vx * dt + Math.sin(t * 0.8 + p.flick) * 0.25
            p.flick += p.flickSpeed * dt
            const s = p.sprite
            s.position.set(snap(p.x), snap(p.y))
            s.alpha = inSteps(p.base * (0.6 + 0.4 * Math.sin(p.flick)))
            if (p.y < -20) spawnEmber(p, false)
          }
          for (const p of motes) {
            p.y += p.vy * dt
            p.x += p.vx * dt
            p.flick += p.flickSpeed * dt
            const s = p.sprite
            s.position.set(snap(p.x), snap(p.y))
            s.alpha = inSteps(p.base * (0.5 + 0.5 * Math.sin(p.flick)))
            if (p.x < -20) p.x = W() + 10
            else if (p.x > W() + 20) p.x = -10
            if (p.y < -20) p.y = H() + 10
            else if (p.y > H() + 20) p.y = -10
          }
        }

        if (!reduced) app.ticker.add(tick)
        else app.render()

        const onResize = () => layoutLights()
        app.renderer.on('resize', onResize)
        cleanupResize = () => app.renderer.off('resize', onResize)
      } catch (err) {
        // WebGL unavailable or init failed — silently degrade.
        console.warn('AmbientFX disabled:', err?.message || err)
        if (app) {
          try {
            app.destroy(REMOVE_CANVAS)
          } catch {}
          app = null
        }
      }
    }

    start()

    return () => {
      destroyed = true
      if (cleanupResize) cleanupResize()
      if (app) {
        try {
          app.destroy(REMOVE_CANVAS, { children: true })
          glow?.destroy(true)
        } catch {}
        app = null
      }
    }
  }, [])

  return <div ref={hostRef} className={`ambient-fx ${className}`} aria-hidden="true" />
}
