import React from 'react'

/**
 * AmbientFX — the atmosphere behind the board and the menu.
 *
 * Rising embers and drifting dust, in fat pixels of the same size as the board's effects, and the
 * soft light of each faction (dried blood up top, the enemy's side; old gold at the bottom, the
 * player's). Purely decorative: pointer-events are disabled.
 *
 * Since 19 Dec 2026 it is a 2D canvas the size of the pixel grid (a third of the screen), scaled up
 * without smoothing, at 30 frames a second, and the two lights are CSS gradients that only change
 * opacity. It looks the same as the PixiJS version it replaces, without a WebGL context of its own
 * (the page had three full-screen ones: this, the combat effects and the holograms).
 */

const rand = (a, b) => a + Math.random() * (b - a)

// Embers and dust are pixels of the same size as the board's effects, on the same grid
const PIXEL = 3
const FRAME_MS = 1000 / 30
const inSteps = (v) => Math.round(v * 5) / 5
const hex = (n) => `#${n.toString(16).padStart(6, '0')}`

export default function AmbientFX({ className = '' }) {
  const hostRef = React.useRef(null)
  const canvasRef = React.useRef(null)

  React.useEffect(() => {
    const host = hostRef.current
    const canvas = canvasRef.current
    if (!host || !canvas) return
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) return // the lights stay, still (CSS)
    const g = canvas.getContext('2d', { alpha: true })
    if (!g) return

    let W = 0, H = 0 // in screen pixels
    const resize = () => {
      W = host.clientWidth
      H = host.clientHeight
      canvas.width = Math.max(1, Math.ceil(W / PIXEL))
      canvas.height = Math.max(1, Math.ceil(H / PIXEL))
    }
    resize()

    const area = Math.max(1, (W * H) / (1280 * 720))
    const EMBERS = Math.round(46 * Math.min(area, 1.6))
    const MOTES = Math.round(34 * Math.min(area, 1.6))

    const spawnEmber = (p, initial) => {
      p.x = rand(0, W)
      p.y = initial ? rand(0, H) : H + rand(0, 40)
      p.vy = rand(10, 26)
      p.vx = rand(-6, 6)
      p.size = Math.random() < 0.25 ? 2 : 1
      p.base = rand(0.45, 0.95)
      p.flick = rand(0, Math.PI * 2)
      p.flickSpeed = rand(2, 5)
      p.color = hex(Math.random() < 0.5 ? 0xffb765 : 0xff7a3c)
      return p
    }
    const spawnMote = (p) => {
      p.x = rand(0, W)
      p.y = rand(0, H)
      p.vy = rand(-5, 5)
      p.vx = rand(-8, 8)
      p.size = 1
      p.base = rand(0.2, 0.45)
      p.flick = rand(0, Math.PI * 2)
      p.flickSpeed = rand(0.6, 1.6)
      p.color = hex(Math.random() < 0.5 ? 0xcabfa6 : 0x9c9284) // dust
      return p
    }
    const embers = Array.from({ length: EMBERS }, () => spawnEmber({}, true))
    const motes = Array.from({ length: MOTES }, () => spawnMote({}))

    let t = 0, last = 0, raf = 0
    const draw = (p, alpha) => {
      if (alpha <= 0) return
      g.globalAlpha = alpha
      g.fillStyle = p.color
      g.fillRect(Math.round(p.x / PIXEL), Math.round(p.y / PIXEL), p.size, p.size)
    }
    const frame = (now) => {
      raf = requestAnimationFrame(frame)
      if (now - last < FRAME_MS - 2) return
      const dt = Math.min(now - (last || now), 100) / 1000
      last = now
      t += dt
      g.clearRect(0, 0, canvas.width, canvas.height)
      for (const p of motes) {
        p.y += p.vy * dt
        p.x += p.vx * dt
        p.flick += p.flickSpeed * dt
        if (p.x < -20) p.x = W + 10
        else if (p.x > W + 20) p.x = -10
        if (p.y < -20) p.y = H + 10
        else if (p.y > H + 20) p.y = -10
        draw(p, inSteps(p.base * (0.5 + 0.5 * Math.sin(p.flick))))
      }
      for (const p of embers) {
        p.y -= p.vy * dt
        p.x += p.vx * dt + Math.sin(t * 0.8 + p.flick) * 0.25
        p.flick += p.flickSpeed * dt
        if (p.y < -20) spawnEmber(p, false)
        draw(p, inSteps(p.base * (0.6 + 0.4 * Math.sin(p.flick))))
      }
      g.globalAlpha = 1
    }
    // Nothing is drawn while the tab is hidden (requestAnimationFrame stops by itself)
    raf = requestAnimationFrame(frame)
    const observer = new ResizeObserver(resize)
    observer.observe(host)
    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
    }
  }, [])

  return (
    <div ref={hostRef} className={`ambient-fx ${className}`} aria-hidden="true">
      <span className="ambient-light ambient-light-top" />
      <span className="ambient-light ambient-light-bottom" />
      <canvas ref={canvasRef} />
    </div>
  )
}
