import * as THREE from 'three'
import { buildBody, cardById, disposeShapes, paletteOf, plan } from './figures.js'
import { themeOf } from './themes.js'
import { looksForStage } from './index.js'

/*
 * The stage of the holograms: one canvas over the page, one WebGL context, one orthographic camera
 * in the page's own pixels (world x = px, world y = -py), so a figure stands exactly on its card.
 * See index.js for what it promises; the numbers that keep those promises are here.
 */

const BASE_Z = 290 // over the cards and the board, under the combat effects (300) and every panel
const SPOT_Z = 950 // a preview (SkinPeek is 900)
const SCAN_MS = 300 // how often the cards on the field are looked for
const IDLE_FRAME = 1000 / 30 // the figures only breathe: 30 frames are plenty
const DISPOSE_AFTER = 30000 // the GPU is freed this long after the last figure is gone
const TILT = 0.42 // the board is seen from a little above
const FADE_IN = 480, FADE_OUT = 520, HIT = 340

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))
const lerp = (a, b, t) => a + (b - a) * t
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }
const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

/* ── Shaders ───────────────────────────────────────────────── */
const HOLO_VERT = `
varying vec3 vN;
varying float vY;
void main() {
  vN = normalize(normalMatrix * normal);
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vY = wp.y;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`
const HOLO_FRAG = `
uniform vec3 uColor;
uniform vec3 uTint;
uniform float uBright;
uniform float uAlpha;
uniform float uFlash;
uniform float uTime;
uniform float uScan;
uniform float uReveal;
uniform float uDissolve;
uniform float uBase;
uniform float uHeight;
varying vec3 vN;
varying float vY;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  float h = (vY - uBase) / uHeight;
  if (h > uReveal * 1.3 - 0.15) discard;
  if (uDissolve > 0.0 && hash(floor(gl_FragCoord.xy / 2.0) + floor(uTime * 20.0)) < uDissolve) discard;
  vec3 n = normalize(vN);
  float light = 0.42 + 0.58 * max(dot(n, normalize(vec3(0.35, 0.75, 0.55))), 0.0);
  float rim = pow(1.0 - abs(n.z), 2.0);
  vec3 c = mix(uColor, uTint, 0.38) * light * uBright + uTint * rim * 0.85;
  c *= 0.8 + 0.2 * sin(vY * 0.9 * uScan - uTime * 6.0);
  float edge = 1.0 - smoothstep(0.0, 0.06, abs(h - (uReveal * 1.3 - 0.15)));
  c += uTint * edge * step(uReveal, 0.999) * 1.5;
  c = mix(c, vec3(1.0), uFlash);
  float flicker = 0.95 + 0.05 * sin(uTime * 37.0 + vY * 0.05);
  gl_FragColor = vec4(c, uAlpha * (0.8 + 0.2 * rim) * flicker);
}`
const BEAM_VERT = `
varying float vY;
void main() { vY = position.y + 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`
const BEAM_FRAG = `
uniform vec3 uColor;
uniform float uAlpha;
uniform float uTime;
varying float vY;
void main() {
  float a = pow(1.0 - vY, 2.0) * (0.65 + 0.35 * sin(vY * 40.0 - uTime * 5.0));
  gl_FragColor = vec4(uColor, a * uAlpha);
}`
const DOT_VERT = `
attribute float aSeed;
attribute float aAlpha;
uniform float uSize;
uniform float uTime;
uniform float uPR;
varying float vA;
void main() {
  vA = aAlpha;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = uSize * uPR * (0.75 + 0.25 * sin(uTime * 4.0 + aSeed * 40.0));
}`
const DOT_FRAG = `
uniform vec3 uColor;
uniform vec3 uCore;
uniform float uAlpha;
varying float vA;
void main() {
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  gl_FragColor = vec4(mix(uColor, uCore, smoothstep(0.35, 0.0, d)), smoothstep(0.5, 0.1, d) * vA * uAlpha);
}`

/* The particles of each hero look: how many, how big (px for a figure 100 px tall), where each is at time t */
const PARTICLES = {
  snow: { n: 16, size: 4, at(i, s, t, p) { const c = (t * 0.25 + s) % 1; p.set(Math.sin(s * 12) * 0.45 + Math.sin(t + s * 7) * 0.05, 1.3 - c * 1.3, Math.cos(s * 12) * 0.3); return Math.sin(c * Math.PI) } },
  leaves: { n: 12, size: 5, at(i, s, t, p) { const c = (t * 0.2 + s) % 1, a = t * 1.5 + s * 9; p.set(Math.cos(a) * 0.35 * (0.5 + c * 0.5), 1.2 - c * 1.2, Math.sin(a) * 0.25); return Math.sin(c * Math.PI) } },
  coins: { n: 12, size: 5, at(i, s, t, p) { const c = (t * 0.3 + s) % 1; p.set((s - 0.5) * 0.9, 1.25 - c * 1.25, Math.sin(s * 20) * 0.2); return Math.sin(c * Math.PI) * (0.5 + 0.5 * Math.abs(Math.sin(t * 8 + s * 30))) } },
  embers: { n: 16, size: 3.5, at(i, s, t, p) { const c = (t * 0.35 + s) % 1; p.set(Math.sin(s * 17) * 0.35 + Math.sin(t * 3 + s * 10) * 0.04, c * 1.3, Math.cos(s * 17) * 0.25); return 1 - c } },
  flames: { n: 18, size: 4, at(i, s, t, p) { const c = (t * 0.9 + s) % 1; p.set(Math.sin(s * 23) * 0.3 * (1 - c), c * 0.8, Math.cos(s * 23) * 0.2); return 1 - c } },
  smoke: { n: 8, size: 10, at(i, s, t, p) { const c = (t * 0.12 + s) % 1; p.set(Math.sin(t * 0.5 + s * 9) * 0.3, 0.2 + c * 1.1, Math.cos(t * 0.5 + s * 9) * 0.2); return Math.sin(c * Math.PI) * 0.6 } },
  void: { n: 12, size: 6, at(i, s, t, p) { const a = t * 0.9 + s * 6.283, r = 0.45 + 0.08 * Math.sin(t * 2 + s * 5); p.set(Math.cos(a) * r, 0.5 + 0.35 * Math.sin(t * 1.3 + s * 9), Math.sin(a) * r * 0.6); return 0.8 } },
  stars: { n: 14, size: 4, at(i, s, t, p) { const ring = i % 2, a = t * (ring ? 0.7 : -0.5) + s * 6.283; p.set(Math.cos(a) * 0.5, 0.6 + (ring ? 0.25 : -0.1) + Math.sin(a) * 0.15 * (ring ? 1 : -1), Math.sin(a) * 0.4); return 0.6 + 0.4 * Math.sin(t * 6 + s * 30) } },
  rays: { n: 12, size: 7, at(i, s, t, p, n) { const a = t * 0.4 + (i / n) * 6.283; p.set(Math.cos(a) * 0.55, 0.55 + Math.sin(a) * 0.55, -0.25); return 0.7 } },
}

const SHOTS_IN_FLIGHT = 8

export class HologramStage {
  constructor({ onGiveUp } = {}) {
    this.onGiveUp = onGiveUp
    this.awake = false
    this.entries = new Map()
    this.spotKeys = new WeakMap()
    this.spotCount = 0
    this.looks = null
    this.renderer = null
    this.level = 0 // 0 full · 1 lower resolution, fewer particles · 2 no idle motion, no particles · 3 off
    this.time = { value: 0 }
    this.pixelRatio = { value: 1 }
    this.lastRender = 0
    this.raf = 0
    this.dirty = false
    this.lost = 0
    this.shots = []
    this.bursts = []
    this.perf = { frames: 0, cpu: 0, gaps: 0, busyFrames: 0, since: 0, strikes: 0, last: 0 }
    this.reduced = reducedMotion()
    // Devices that are slow to begin with start with less
    const memory = navigator.deviceMemory ?? 8
    const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches
    if (memory <= 4 || coarse) this.level = 1
    this.onScroll = () => { this.dirty = true; this.kick() }
    this.onResize = () => { this.resize(); this.kick() }
    this.onVisible = () => { if (!document.hidden) { this.scan(); this.kick() } }
  }

  /* ── Waking and sleeping ── */
  wake() {
    if (this.awake || this.level >= 3) return
    this.awake = true
    clearTimeout(this.disposeTimer)
    this.looks = this.looks || looksForStage()
    window.addEventListener('resize', this.onResize)
    window.addEventListener('scroll', this.onScroll, { capture: true, passive: true })
    document.addEventListener('visibilitychange', this.onVisible)
    this.scanTimer = setInterval(() => this.scan(), SCAN_MS)
    this.scan()
  }

  sleep() {
    if (!this.awake) return
    this.awake = false
    clearInterval(this.scanTimer)
    window.removeEventListener('resize', this.onResize)
    window.removeEventListener('scroll', this.onScroll, { capture: true })
    document.removeEventListener('visibilitychange', this.onVisible)
    cancelAnimationFrame(this.raf)
    this.raf = 0
    for (const entry of [...this.entries.values()]) this.dispose(entry)
    this.shots.forEach(s => { s.active = false; s.group.visible = false })
    this.bursts.forEach(b => { b.active = false; b.mesh.visible = false })
    if (this.canvas) this.canvas.style.display = 'none'
    clearTimeout(this.disposeTimer)
    this.disposeTimer = setTimeout(() => this.freeGPU(), DISPOSE_AFTER)
  }

  setLooks(looks) {
    this.looks = looks
    if (this.awake) this.scan()
  }

  /** Whether the unit `id` has a hologram on screen now. */
  has(id) {
    const entry = this.entries.get(`c:${id}`)
    return !!entry && entry.state !== 'out' && entry.visible
  }

  /* ── The renderer, made when needed and freed when idle ── */
  ensureRenderer() {
    if (this.renderer) return true
    try {
      const canvas = document.createElement('canvas')
      canvas.className = 'holo-canvas'
      canvas.setAttribute('aria-hidden', 'true')
      Object.assign(canvas.style, { position: 'fixed', left: '0', top: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: String(BASE_Z) })
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'low-power', premultipliedAlpha: true, stencil: false })
      renderer.setClearColor(0x000000, 0)
      this.canvas = canvas
      this.renderer = renderer
      this.scene = new THREE.Scene()
      this.camera = new THREE.OrthographicCamera(0, 1, 0, -1, 1, 4000)
      this.camera.position.z = 2000
      canvas.addEventListener('webglcontextlost', this.onLost = (e) => { e.preventDefault(); this.contextLost() })
      canvas.addEventListener('webglcontextrestored', this.onRestored = () => { this.contextBack() })
      document.body.appendChild(canvas)
      this.resize()
      return true
    } catch (error) {
      console.warn('Holograms: WebGL not available', error)
      this.giveUp()
      return false
    }
  }

  resize() {
    if (!this.renderer) return
    const w = window.innerWidth, h = window.innerHeight
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5) * (this.level >= 2 ? 0.75 : this.level >= 1 ? 0.85 : 1)
    this.renderer.setPixelRatio(ratio)
    this.pixelRatio.value = ratio
    this.renderer.setSize(w, h, false)
    this.camera.left = 0; this.camera.right = w; this.camera.top = 0; this.camera.bottom = -h
    this.camera.updateProjectionMatrix()
    this.dirty = true
  }

  freeGPU() {
    for (const entry of [...this.entries.values()]) this.dispose(entry)
    for (const shot of this.shots) shot.dispose()
    for (const burst of this.bursts) burst.mesh.material.dispose()
    this.shots = []
    this.bursts = []
    this.burstGeo?.dispose(); this.burstGeo = null
    this.slashGeo?.dispose(); this.slashGeo = null
    this.ringGeo?.dispose(); this.ringGeo = null
    this.beamGeo?.dispose(); this.beamGeo = null
    this.discGeo?.dispose(); this.discGeo = null
    if (this.ornamentGeo) Object.values(this.ornamentGeo).forEach(g => g.dispose())
    if (this.shotGeo) Object.values(this.shotGeo).forEach(g => g.dispose())
    this.ornamentGeo = null
    this.shotGeo = null
    disposeShapes()
    if (this.renderer) {
      this.canvas.removeEventListener('webglcontextlost', this.onLost)
      this.canvas.removeEventListener('webglcontextrestored', this.onRestored)
      this.renderer.dispose()
      this.renderer.forceContextLoss?.()
      this.canvas.remove()
    }
    this.renderer = null
    this.canvas = null
    this.scene = null
  }

  contextLost() {
    this.lost++
    cancelAnimationFrame(this.raf)
    this.raf = 0
    if (this.lost >= 2) this.giveUp()
  }

  contextBack() {
    // Everything on the GPU is gone: start the figures over
    for (const entry of [...this.entries.values()]) this.dispose(entry)
    this.scan()
  }

  giveUp() {
    this.level = 3
    this.sleep()
    this.freeGPU()
    this.onGiveUp?.()
  }

  /* ── Finding the units on screen ── */
  scan() {
    if (!this.awake || document.hidden || this.level >= 3) return
    const looks = this.looks || {}
    const seen = new Set()
    let topZ = BASE_Z
    const nodes = document.querySelectorAll('.card.card-field[data-card-id], .holo-spot[data-holo-card]')
    for (const el of nodes) {
      const spot = el.classList.contains('holo-spot')
      let key, cardId, side, skin, frame
      if (spot) {
        if (!this.spotKeys.has(el)) this.spotKeys.set(el, `s:${++this.spotCount}`)
        key = this.spotKeys.get(el)
        cardId = el.dataset.holoCard
        side = el.dataset.holoSide || 'mine'
        skin = el.dataset.holoSkin || null
        frame = el.dataset.holoFrame || null
      } else {
        cardId = el.dataset.cardId
        key = `c:${cardId}`
        side = el.closest('.board-bottom') ? 'mine' : 'theirs'
        skin = looks[side]?.skin || null
        frame = el.closest('[data-frame]')?.dataset.frame || looks[side]?.frame || null
      }
      if (seen.has(key)) continue
      const card = cardById(cardId)
      if (!card || card.kind === 'spell') continue
      seen.add(key)
      const themeKey = `${side}|${skin}|${frame}`
      let entry = this.entries.get(key)
      if (entry && (entry.themeKey !== themeKey || entry.state === 'out')) {
        const keepShown = entry.state !== 'out'
        this.dispose(entry)
        entry = null
        if (!this.ensureRenderer()) return
        entry = this.make(key, card, { side, skin, frame, themeKey, spot, instant: keepShown })
      }
      if (!entry) {
        if (!this.ensureRenderer()) return
        entry = this.make(key, card, { side, skin, frame, themeKey, spot })
      }
      entry.el = el
      entry.covered = !spot && this.covered(el)
      if (spot) topZ = Math.max(topZ, Number(el.dataset.holoZ) || SPOT_Z)
    }
    const now = performance.now()
    for (const entry of this.entries.values()) {
      if (!seen.has(entry.key) && entry.state !== 'out') { entry.state = 'out'; entry.fadeAt = now; entry.action = null }
    }
    if (this.canvas) {
      this.canvas.style.zIndex = String(topZ)
      this.canvas.style.display = this.entries.size ? '' : 'none'
    }
    if (this.entries.size || this.shots.some(s => s.active)) {
      clearTimeout(this.disposeTimer)
      this.disposeTimer = null
      this.dirty = true
      this.kick()
    } else if (this.renderer && !this.disposeTimer) {
      this.disposeTimer = setTimeout(() => { this.disposeTimer = null; if (!this.entries.size) this.freeGPU() }, DISPOSE_AFTER)
    }
  }

  /** A card under a panel, a tooltip or a dialog: its hologram is not drawn over them. */
  covered(el) {
    const r = el.getBoundingClientRect()
    if (r.width < 4) return true
    const x = r.left + r.width / 2, y = r.top + r.height / 2
    if (x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight) return false
    const hit = document.elementFromPoint(x, y)
    return !!hit && !el.contains(hit) && !hit.contains(el)
  }

  /* ── A figure ── */
  make(key, card, { side, skin, frame, themeKey, spot, instant = false }) {
    const theme = themeOf({ side, skin, frame })
    const p = plan(card)
    const palette = paletteOf(card.image)
    const tint = new THREE.Color(theme.tint)
    const glow = new THREE.Color(theme.glow)
    const u = {
      uTint: { value: tint }, uAlpha: { value: 0.9 }, uFlash: { value: 0 }, uTime: this.time,
      uScan: { value: theme.ornament === 'scan' ? 2.4 : 1 }, uReveal: { value: instant ? 1 : 0 }, uDissolve: { value: 0 },
      uBase: { value: 0 }, uHeight: { value: 100 },
    }
    const metal = new THREE.Color('#d8e4f0').lerp(tint, 0.3)
    const holo = (color, bright = 1) => new THREE.ShaderMaterial({
      uniforms: { ...u, uColor: { value: color }, uBright: { value: bright } },
      vertexShader: HOLO_VERT, fragmentShader: HOLO_FRAG, transparent: true, depthWrite: true,
    })
    const mats = { main: holo(palette.main), second: holo(palette.second), accent: holo(palette.accent), metal: holo(metal, 1.15), glow: holo(glow, 1.7) }
    const basics = []
    const basic = (color, opacity) => {
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
      basics.push({ mat, base: opacity })
      return mat
    }

    const group = new THREE.Group()
    const tilt = new THREE.Group()
    tilt.rotation.x = TILT
    group.add(tilt)
    const yaw = new THREE.Group()
    tilt.add(yaw)
    const root = new THREE.Group()
    yaw.add(root)
    const rig = buildBody(root, mats, p)
    if (rig.flyer) root.position.y = 0.12

    // The projector: a ring, a faint disc and a cone of light, in the frame's colour
    this.ringGeo ||= new THREE.RingGeometry(0.42, 0.48, 40)
    this.discGeo ||= new THREE.CircleGeometry(0.42, 32)
    this.beamGeo ||= new THREE.CylinderGeometry(0.4, 0.46, 1, 20, 1, true)
    const ringColor = new THREE.Color(theme.ring)
    const ring = new THREE.Mesh(this.ringGeo, basic(ringColor, 0.85))
    ring.rotation.x = -Math.PI / 2
    tilt.add(ring)
    const disc = new THREE.Mesh(this.discGeo, basic(ringColor, 0.16))
    disc.rotation.x = -Math.PI / 2
    tilt.add(disc)
    const beamMat = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: ringColor }, uAlpha: { value: 0.16 }, uTime: this.time },
      vertexShader: BEAM_VERT, fragmentShader: BEAM_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    })
    const beam = new THREE.Mesh(this.beamGeo, beamMat)
    beam.position.y = 0.5
    tilt.add(beam)

    const entry = {
      key, card, plan: p, theme, themeKey, spot, side, group, tilt, yaw, root, rig, u, mats: Object.values(mats), basics, beamMat, ring,
      state: instant ? 'live' : 'in', fadeAt: performance.now(), action: null, hit: null, visible: false, covered: false,
      x: null, y: null, H: 80, phase: hash(key.length + key.charCodeAt(key.length - 1)) * 10, el: null,
    }
    entry.ornament = this.ornament(entry, theme.ornament, ringColor, glow, basic)
    if (theme.particles && this.level < 2) entry.particles = this.particles(entry, theme.particles, tint, glow)
    // The sword's light, shown only at the blow
    if (p.style === 'melee') {
      this.slashGeo ||= new THREE.RingGeometry(0.3, 0.56, 14, 1, -0.4, Math.PI * 0.85)
      const slash = new THREE.Mesh(this.slashGeo, basic(glow, 0))
      slash.rotation.y = Math.PI / 2
      slash.position.set(rig.quad ? 0 : -0.18, rig.quad ? 0.55 : 0.62, 0.12)
      slash.visible = false
      yaw.add(slash)
      entry.slash = slash
    }
    group.visible = false
    this.scene.add(group)
    this.entries.set(key, entry)
    return entry
  }

  ornament(entry, kind, ring, glow, basic) {
    if (!kind) return null
    const g = new THREE.Group()
    entry.tilt.add(g)
    const geo = (name) => (this.ornamentGeo ||= {
      box: new THREE.BoxGeometry(1, 1, 1),
      octa: new THREE.OctahedronGeometry(0.5, 0),
      sphere: new THREE.SphereGeometry(0.5, 8, 6),
      torus: new THREE.TorusGeometry(0.5, 0.05, 4, 24),
      cone: new THREE.ConeGeometry(0.5, 1, 5),
    })[name]
    const mesh = (name, mat, size, pos, parent = g) => {
      const m = new THREE.Mesh(geo(name), mat)
      m.scale.set(size[0], size[1], size[2])
      m.position.set(pos[0], pos[1], pos[2])
      parent.add(m)
      return m
    }
    const items = []
    if (kind === 'rivets') {
      const mat = basic(ring, 0.9)
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; items.push(mesh('box', mat, [0.05, 0.04, 0.05], [Math.cos(a) * 0.45, 0.02, Math.sin(a) * 0.45])) }
    } else if (kind === 'scan') {
      items.push(mesh('torus', basic(ring, 0.6), [0.9, 0.9, 0.25], [0, 0, 0]))
      items[0].rotation.x = Math.PI / 2
    } else if (kind === 'shards') {
      const mat = basic(ring, 0.75)
      for (let i = 0; i < 4; i++) items.push(mesh('octa', mat, [0.08, 0.14, 0.08], [0, 0, 0]))
    } else if (kind === 'wisps') {
      const mat = basic(ring, 0.85)
      for (let i = 0; i < 3; i++) items.push(mesh('sphere', mat, [0.07, 0.07, 0.07], [0, 0, 0]))
    } else if (kind === 'ember') {
      const t = mesh('torus', basic(ring, 0.7), [1.08, 1.08, 0.6], [0, 0.01, 0])
      t.rotation.x = Math.PI / 2
      items.push(t)
    } else if (kind === 'crown' || kind === 'halo') {
      const head = entry.rig.head || entry.root
      const holder = new THREE.Group()
      holder.position.set(0, kind === 'crown' ? 0.16 : 0.26, 0)
      head.add(holder)
      const torus = mesh('torus', basic(kind === 'crown' ? ring : glow, 0.9), [0.24, 0.24, 0.5], [0, 0, 0], holder)
      torus.rotation.x = Math.PI / 2
      if (kind === 'crown') {
        const mat = basic(ring, 0.9)
        for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; mesh('cone', mat, [0.05, 0.09, 0.05], [Math.cos(a) * 0.12, 0.05, Math.sin(a) * 0.12], holder) }
      }
      items.push(holder)
      entry.ornamentHolder = holder
    } else if (kind === 'sun') {
      const mat = basic(ring, 0.55)
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2
        const ray = mesh('box', mat, [0.22, 0.01, 0.035], [Math.cos(a) * 0.62, 0.01, Math.sin(a) * 0.62])
        ray.rotation.y = -a
      }
    }
    return { kind, group: g, items }
  }

  particles(entry, kind, tint, glow) {
    const spec = PARTICLES[kind]
    if (!spec) return null
    const n = spec.n
    const geo = new THREE.BufferGeometry()
    const pos = new Float32Array(n * 3)
    const alpha = new Float32Array(n)
    const seed = new Float32Array(n)
    for (let i = 0; i < n; i++) seed[i] = hash(i + 1)
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage))
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1).setUsage(THREE.DynamicDrawUsage))
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.6, 0), 2)
    const colour = kind === 'coins' ? new THREE.Color('#ffd25a') : kind === 'leaves' ? new THREE.Color('#6ade86') : tint
    const mat = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: colour }, uCore: { value: glow }, uAlpha: { value: 1 }, uSize: { value: spec.size }, uTime: this.time, uPR: this.pixelRatio },
      vertexShader: DOT_VERT, fragmentShader: DOT_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    })
    const points = new THREE.Points(geo, mat)
    points.frustumCulled = false
    entry.tilt.add(points)
    return { spec, points, geo, mat, pos, alpha, seed, n, tmp: new THREE.Vector3() }
  }

  dispose(entry) {
    this.entries.delete(entry.key)
    if (!entry.group) return
    entry.group.removeFromParent()
    entry.mats.forEach(m => m.dispose())
    entry.basics.forEach(b => b.mat.dispose())
    entry.beamMat.dispose()
    if (entry.particles) { entry.particles.geo.dispose(); entry.particles.mat.dispose() }
    entry.group = null
  }

  /* ── Acting ── */
  /**
   * A unit acts: { kind: 'melee' | 'arrow' | 'spell' | 'heal', from, to, duration, attackerId, targetId }.
   * Returns whether its hologram shows it (then the board does not draw its own projectile).
   */
  act(move) {
    if (!this.awake || this.level >= 3) return false
    const entry = this.entries.get(`c:${move.attackerId}`)
    if (!entry || entry.state === 'out' || !entry.visible || entry.covered) return false
    const now = performance.now()
    const target = move.targetId != null ? this.entries.get(`c:${move.targetId}`) : null
    const D = Math.max(260, move.duration || 600)
    const to = { x: move.to?.x ?? entry.x, y: -(move.to?.y ?? -entry.y) }
    let style = entry.plan.style
    if (move.kind === 'heal') style = 'cast'
    else if (move.kind === 'melee' && style !== 'melee') style = entry.plan.weapon === 'bow' ? 'bow' : 'cast'
    else if (move.kind !== 'melee' && style === 'melee') style = 'cast' // a warrior that throws (an effect, not its blow)
    const shot = move.kind === 'heal' ? 'heal' : null
    const dist = Math.hypot(to.x - entry.x, to.y - entry.y)
    const flight = clamp(dist * 0.9, 200, Math.min(420, D - 120))
    entry.action = {
      style, start: now, D, to, flight, fired: false, shot,
      // A warrior stops before the target, on the side it came from
      stop: (() => {
        const dx = entry.x - to.x, dy = entry.y - to.y
        const len = Math.hypot(dx, dy) || 1
        const back = (target ? target.H * 0.55 : 40)
        return { x: to.x + (dx / len) * back, y: to.y + (dy / len) * back }
      })(),
    }
    if (target && target !== entry) target.hit = { at: now + D, heal: move.kind === 'heal' }
    else entry.action.burstOnly = true
    this.kick()
    return true
  }

  /* ── The loop ── */
  kick() {
    if (this.raf || !this.awake || !this.renderer || document.hidden || this.lost) return
    this.raf = requestAnimationFrame(this.frame)
  }

  frame = (now) => {
    this.raf = 0
    if (!this.awake || !this.renderer || document.hidden) return
    const busy = this.isBusy(now)
    const idle = !this.reduced && this.level < 2
    const due = busy || this.dirty || (idle && now - this.lastRender >= IDLE_FRAME - 2)
    if (due) {
      const t0 = performance.now()
      this.update(now)
      this.renderer.render(this.scene, this.camera)
      this.dirty = false
      this.watch(now, performance.now() - t0, busy)
      this.lastRender = now
    }
    if (this.entries.size && (busy || idle)) this.kick()
    else if (this.shots.some(s => s.active) || this.bursts.some(b => b.active)) this.kick()
  }

  isBusy(now) {
    for (const entry of this.entries.values()) {
      if (entry.action || entry.state !== 'live' || (entry.hit && now < entry.hit.at + HIT)) return true
    }
    return this.shots.some(s => s.active) || this.bursts.some(b => b.active)
  }

  /** Keeps the device from stuttering: lowers the work, and at last turns the holograms off. */
  watch(now, cpu, busy) {
    const perf = this.perf
    if (!perf.since) perf.since = now
    if (perf.last && busy) { perf.gaps += Math.min(now - perf.last, 200); perf.busyFrames++ }
    perf.last = now
    perf.frames++
    perf.cpu += cpu
    if (now - perf.since < 2000) return
    const cpuAvg = perf.cpu / Math.max(1, perf.frames)
    const gapAvg = perf.busyFrames > 10 ? perf.gaps / perf.busyFrames : 0
    const slow = perf.frames >= 15 && (cpuAvg > 7 || gapAvg > 34)
    perf.strikes = slow ? perf.strikes + 1 : 0
    Object.assign(perf, { frames: 0, cpu: 0, gaps: 0, busyFrames: 0, since: now })
    if (perf.strikes < 2) return
    perf.strikes = 0
    this.level++
    if (this.level >= 3) { this.giveUp(); return }
    this.resize()
    if (this.level >= 2) for (const entry of this.entries.values()) {
      if (entry.particles) { entry.particles.points.visible = false }
    } else for (const entry of this.entries.values()) {
      if (entry.particles) entry.particles.geo.setDrawRange(0, Math.ceil(entry.particles.n / 2))
    }
  }

  update(now) {
    this.time.value = now / 1000
    const t = now / 1000
    const idle = !this.reduced && this.level < 2
    for (const entry of [...this.entries.values()]) {
      // Where its card is now (cards move, shake and slide)
      const el = entry.el
      let shown = !!el && el.isConnected && !entry.covered
      if (shown) {
        const r = el.getBoundingClientRect()
        if (r.width < 4 || r.bottom < -200 || r.top > window.innerHeight + 200) shown = false
        else if (entry.spot) {
          entry.homeX = r.left + r.width / 2
          entry.homeY = -(r.bottom - 2)
          entry.H = clamp(r.height * 0.92, 30, 220)
        } else {
          entry.homeX = r.left + r.width / 2
          entry.homeY = -(r.top + r.height * 0.6)
          entry.H = clamp(r.width * 0.9, 34, 140)
        }
      }
      if (entry.state === 'out') {
        const p = (now - entry.fadeAt) / FADE_OUT
        if (p >= 1 || entry.x === null) { this.dispose(entry); continue }
        entry.u.uDissolve.value = ease(p)
        entry.u.uFlash.value = Math.max(0, 0.6 - p * 2)
        this.fade(entry, 1 - p)
        entry.tilt.scale.setScalar(entry.H * (1 + p * 0.15))
        continue
      }
      entry.visible = shown
      entry.group.visible = shown
      if (!shown) continue
      if (entry.x === null) { entry.x = entry.homeX; entry.y = entry.homeY }
      // The fade in: the figure is drawn from the feet up
      if (entry.state === 'in') {
        const p = (now - entry.fadeAt) / FADE_IN
        entry.u.uReveal.value = ease(p)
        this.fade(entry, Math.min(1, p * 2))
        if (p >= 1) { entry.state = 'live'; entry.u.uReveal.value = 1; this.fade(entry, 1) }
      }
      const tilt = entry.tilt
      tilt.scale.setScalar(entry.H)
      entry.u.uHeight.value = entry.H * 1.15
      this.pose(entry, now, t, idle)
      entry.group.position.set(entry.x, entry.y, entry.action ? 80 : 0)
      entry.u.uBase.value = entry.y - entry.H * 0.05
      this.decorate(entry, t, idle)
    }
    this.updateShots(now)
  }

  fade(entry, k) {
    entry.u.uAlpha.value = 0.9 * k
    for (const b of entry.basics) if (b.mat !== entry.slash?.material) b.mat.opacity = b.base * k
    entry.beamMat.uniforms.uAlpha.value = 0.16 * k
    if (entry.particles) entry.particles.mat.uniforms.uAlpha.value = k
  }

  /** The body: breathing, walking, the blow, the bow, the spell, the hit. */
  pose(entry, now, t, idle) {
    const rig = entry.rig
    const ph = entry.phase
    let x = entry.homeX, y = entry.homeY
    let walk = 0, yaw = idle ? Math.sin(t * 0.5 + ph) * 0.35 : 0.35
    let armR = rig.restArms || 0, armL = rig.restArms || 0, lean = 0, reach = 0
    // Breathing
    if (rig.body) rig.body.position.y = idle ? Math.sin(t * 2 + ph) * 0.012 : 0
    if (idle) { armR += Math.sin(t * 1.7 + ph) * 0.05; armL -= Math.sin(t * 1.7 + ph) * 0.05 }

    const a = entry.action
    if (a) {
      const e = now - a.start
      const D = a.D
      const face = (tx, ty) => Math.atan2(tx - entry.x, -(ty - entry.y)) // (dx, dy on screen)
      if (a.style === 'melee') {
        const go = Math.max(160, D - 220)
        const back = Math.max(260, go * 0.8)
        if (e < go) {
          const k = ease(e / go)
          x = lerp(entry.homeX, a.stop.x, k); y = lerp(entry.homeY, a.stop.y, k)
          yaw = face(a.stop.x, a.stop.y); walk = 1
          armR = -0.6
        } else if (e < D + 140) {
          x = a.stop.x; y = a.stop.y
          yaw = face(a.to.x, a.to.y)
          if (e < D) { const k = (e - go) / (D - go); armR = lerp(-0.6, -2.7, ease(k)); lean = -0.15 * k }
          else { const k = (e - D) / 140; armR = lerp(-2.7, -0.2, ease(Math.min(1, k * 2.5))); lean = 0.25 * (1 - k); reach = 0.12 * (1 - k) }
          if (entry.slash) {
            const show = e > D - 70 && e < D + 140
            entry.slash.visible = show
            if (show) {
              const k = (e - (D - 70)) / 210
              entry.slash.material.opacity = 0.9 * Math.sin(k * Math.PI)
              entry.slash.rotation.x = -1.2 + k * 2.2
            }
          }
          if (!a.fired && e >= D) { a.fired = true; this.burst(a.to.x, a.to.y, entry.theme.glow, entry.H) }
        } else if (e < D + 140 + back) {
          if (entry.slash) entry.slash.visible = false
          const k = ease((e - D - 140) / back)
          x = lerp(a.stop.x, entry.homeX, k); y = lerp(a.stop.y, entry.homeY, k)
          yaw = face(entry.homeX, entry.homeY); walk = 1
        } else if (e < D + 140 + back + 160) {
          yaw = 0
        } else entry.action = null
      } else {
        // Ranged: turn, draw or raise the staff, let go so it lands at D, then rest
        const release = D - a.flight
        const target = face(a.to.x, a.to.y)
        if (e < release) {
          const k = ease(e / Math.max(1, release))
          yaw = lerp(yaw, target, Math.min(1, k * 2))
          if (a.style === 'bow') { armL = -1.5 * k; armR = -1.35 * k; if (rig.nocked) rig.nocked.visible = k > 0.4 }
          else { armR = -2.5 * k; armL = -0.9 * k; if (rig.orb) rig.orb.scale.setScalar(0.11 * (1 + k * 0.8)) }
          lean = -0.1 * k
          if (rig.quad || rig.flyer || rig.spider || rig.slime) { reach = -0.08 * k; if (rig.head) rig.head.rotation.x = -0.4 * k }
        } else {
          if (!a.fired) {
            a.fired = true
            if (rig.nocked) rig.nocked.visible = false
            if (rig.orb) rig.orb.scale.setScalar(0.11)
            entry.group.updateMatrixWorld(true)
            const from = new THREE.Vector3()
            ;(rig.tip || rig.head || entry.root).getWorldPosition(from)
            this.fire(entry, from, a)
          }
          const k = (e - release) / Math.max(1, D + 260 - release)
          yaw = lerp(target, yaw, ease(Math.max(0, k * 1.4 - 0.4)))
          if (a.style === 'bow') { armL = lerp(-1.5, 0, ease(k)); armR = lerp(-0.4, 0, ease(k)) }
          else { armR = lerp(-1.4, 0, ease(k)); armL = lerp(-0.9, 0, ease(k)) }
          lean = 0.12 * (1 - k)
          reach = (rig.quad || rig.flyer || rig.spider || rig.slime) ? 0.1 * (1 - k) : 0
          if (rig.head) rig.head.rotation.x = 0.2 * (1 - k)
          if (k >= 1) { entry.action = null; if (rig.head) rig.head.rotation.x = 0 }
        }
      }
    }

    // Hit: a flash, a shake, a step back
    let shake = 0
    if (entry.hit) {
      const p = (now - entry.hit.at) / HIT
      if (p >= 0 && p < 1) {
        entry.u.uFlash.value = (1 - p) * (entry.hit.heal ? 0.45 : 0.75)
        shake = Math.sin(p * 42) * (1 - p) * (entry.hit.heal ? 0 : entry.H * 0.05)
        lean += entry.hit.heal ? 0 : -0.3 * (1 - p)
      } else if (p >= 1) { entry.hit = null; entry.u.uFlash.value = 0 }
    }

    entry.x = x + shake
    entry.y = y
    // Smoothly toward the facing asked
    entry.yaw.rotation.y += (yaw - entry.yaw.rotation.y) * (a ? 0.35 : 0.12)
    entry.root.rotation.x = lean
    entry.root.position.z = reach
    // Limbs
    if (rig.armR) rig.armR.rotation.x += (armR - rig.armR.rotation.x) * 0.45
    if (rig.armL) rig.armL.rotation.x += (armL - rig.armL.rotation.x) * 0.45
    const step = walk ? Math.sin(now / 60) : 0
    if (rig.legs) rig.legs.forEach((leg, i) => {
      if (rig.spider) leg.rotation.x = step * 0.35 * (i % 2 ? 1 : -1)
      else if (rig.quad) leg.rotation.x = step * 0.6 * ((i === 0 || i === 3) ? 1 : -1)
      else if (!rig.mount) leg.rotation.x = step * 0.7 * (i % 2 ? 1 : -1)
    })
    if (walk && rig.armL && !a?.style?.startsWith('b') && !rig.restArms) rig.armL.rotation.x = -step * 0.5
    if (rig.wings) {
      const flap = Math.sin(t * (walk || a ? 14 : idle ? 4 : 0) + ph) * (walk || a ? 0.6 : 0.3)
      rig.wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * flap })
      if (rig.body && idle) rig.body.position.y = 0.38 + Math.sin(t * 2.2 + ph) * 0.04
    }
    if (rig.tail && idle) rig.tail.rotation.y = Math.sin(t * 2.4 + ph) * 0.4
    if (rig.slime && rig.body) {
      const sq = idle || walk ? Math.sin(t * (walk ? 18 : 3) + ph) * 0.08 : 0
      rig.body.scale.set(1 + sq, 1 - sq, 1 + sq)
    }
  }

  /** The frame's ornament and the hero look's particles. */
  decorate(entry, t, idle) {
    const tt = idle ? t : 0
    entry.ring.rotation.z = tt * 0.6
    const o = entry.ornament
    if (o) {
      const k = o.kind
      if (k === 'rivets') o.group.rotation.y = tt * 0.6
      else if (k === 'scan') { const c = (tt * 0.6) % 1; o.items[0].position.y = c * 1.1; o.items[0].material.opacity = 0.6 * Math.sin(c * Math.PI) * entry.u.uAlpha.value / 0.9 }
      else if (k === 'shards') o.items.forEach((m, i) => { const a = tt * 1.1 + i * 1.571; m.position.set(Math.cos(a) * 0.55, 0.45 + Math.sin(tt * 2 + i) * 0.12, Math.sin(a) * 0.55); m.rotation.y = tt * 3 + i })
      else if (k === 'wisps') o.items.forEach((m, i) => { const a = -tt * 1.4 + i * 2.094; m.position.set(Math.cos(a) * 0.42, 0.3 + Math.sin(tt * 2.5 + i * 2) * 0.2, Math.sin(a) * 0.42); m.scale.setScalar(0.06 + 0.025 * Math.sin(tt * 6 + i)) })
      else if (k === 'ember') { const s = 1.08 + Math.sin(tt * 5) * 0.06; o.items[0].scale.set(s, s, 0.6) }
      else if (k === 'sun') o.group.rotation.y = -tt * 0.5
      else if (k === 'halo' && entry.ornamentHolder) entry.ornamentHolder.position.y = 0.26 + Math.sin(tt * 2) * 0.02
    }
    const pt = entry.particles
    if (pt && pt.points.visible) {
      const { spec, pos, alpha, seed, n, tmp } = pt
      for (let i = 0; i < n; i++) {
        const a = spec.at(i, seed[i], idle ? t : seed[i] * 4, tmp, n)
        pos[i * 3] = tmp.x; pos[i * 3 + 1] = tmp.y; pos[i * 3 + 2] = tmp.z
        alpha[i] = clamp(a, 0, 1)
      }
      pt.geo.attributes.position.needsUpdate = true
      pt.geo.attributes.aAlpha.needsUpdate = true
      pt.mat.uniforms.uSize.value = pt.spec.size * entry.H / 100
    }
  }

  /* ── What flies: arrows and orbs, from a small pool ── */
  shot(type) {
    let s = this.shots.find(x => !x.active && x.type === type)
    if (s) return s
    if (this.shots.filter(x => x.type === type).length >= SHOTS_IN_FLIGHT) return null
    const group = new THREE.Group()
    const mats = []
    const add = (geo, color, opacity, scale, pos) => {
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false })
      mats.push(mat)
      const m = new THREE.Mesh(geo, mat)
      m.scale.set(...scale)
      if (pos) m.position.set(...pos)
      group.add(m)
      return m
    }
    this.shotGeo ||= { box: new THREE.BoxGeometry(1, 1, 1), cone: new THREE.ConeGeometry(0.5, 1, 5), sphere: new THREE.SphereGeometry(0.5, 10, 8) }
    const g = this.shotGeo
    const parts = {}
    if (type === 'arrow') {
      parts.shaft = add(g.box, 0xffffff, 1, [1, 0.06, 0.06], [-0.4, 0, 0])
      parts.head = add(g.cone, 0xffffff, 1, [0.16, 0.26, 0.16], [0.18, 0, 0])
      parts.head.rotation.z = -Math.PI / 2
      parts.fletch = add(g.box, 0xffffff, 0.8, [0.2, 0.2, 0.02], [-0.86, 0, 0])
    } else {
      parts.core = add(g.sphere, 0xffffff, 1, [0.5, 0.5, 0.5])
      parts.halo = add(g.sphere, 0xffffff, 0.35, [1, 1, 1])
      parts.trail = [0, 1, 2, 3, 4].map(i => add(g.sphere, 0xffffff, 0.35 - i * 0.06, [0.6 - i * 0.09, 0.6 - i * 0.09, 0.6 - i * 0.09]))
    }
    group.visible = false
    this.scene.add(group)
    s = {
      type, group, parts, mats, active: false, history: [],
      dispose: () => { group.removeFromParent(); mats.forEach(m => m.dispose()) },
    }
    this.shots.push(s)
    return s
  }

  fire(entry, from, a) {
    const isArrow = a.style === 'bow'
    const s = this.shot(isArrow ? 'arrow' : 'orb')
    if (!s) return
    const theme = entry.theme
    const shotColor = new THREE.Color(a.shot === 'heal' ? '#7affa0' : entry.plan.shotColor)
    const tint = new THREE.Color(theme.tint)
    const glow = new THREE.Color(theme.glow)
    if (isArrow) {
      s.parts.shaft.material.color.copy(tint)
      s.parts.head.material.color.copy(glow)
      s.parts.fletch.material.color.copy(tint)
    } else {
      s.parts.core.material.color.copy(glow)
      s.parts.halo.material.color.copy(shotColor).lerp(tint, 0.4)
      s.parts.trail.forEach(m => m.material.color.copy(shotColor).lerp(tint, 0.6))
    }
    const size = entry.H * (isArrow ? 0.42 : 0.2)
    s.group.scale.setScalar(size)
    const now = performance.now()
    Object.assign(s, {
      active: true, start: now, end: now + a.flight, from: { x: from.x, y: from.y }, to: { ...a.to },
      arc: Math.min(120, Math.hypot(a.to.x - from.x, a.to.y - from.y) * (isArrow ? 0.18 : 0.1)),
      burstColor: a.shot === 'heal' ? '#7affa0' : theme.ring, H: entry.H, history: [],
    })
    s.group.position.set(from.x, from.y, 120)
    s.group.visible = true
  }

  updateShots(now) {
    for (const s of this.shots) {
      if (!s.active) continue
      const p = (now - s.start) / (s.end - s.start)
      if (p >= 1) {
        s.active = false
        s.group.visible = false
        this.burst(s.to.x, s.to.y, s.burstColor, s.H)
        continue
      }
      const k = Math.max(0, p)
      const x = lerp(s.from.x, s.to.x, k)
      const y = lerp(s.from.y, s.to.y, k) + Math.sin(k * Math.PI) * s.arc
      if (s.type === 'arrow') {
        const dx = s.to.x - s.from.x
        const dy = (s.to.y - s.from.y) + Math.cos(k * Math.PI) * Math.PI * s.arc
        s.group.rotation.z = Math.atan2(dy, dx)
      } else {
        s.history.unshift([x, y])
        if (s.history.length > 12) s.history.length = 12
        s.parts.trail.forEach((m, i) => {
          const h = s.history[Math.min(s.history.length - 1, (i + 1) * 2)]
          m.position.set((h[0] - x) / s.group.scale.x, (h[1] - y) / s.group.scale.y, -0.1)
        })
        const pulse = 1 + Math.sin(now / 40) * 0.12
        s.parts.halo.scale.setScalar(pulse)
      }
      s.group.position.set(x, y, 120)
    }
    for (const b of this.bursts) {
      if (!b.active) continue
      const p = (now - b.start) / 380
      if (p >= 1) { b.active = false; b.mesh.visible = false; continue }
      b.mesh.scale.setScalar(b.size * (0.3 + ease(p) * 1.1))
      b.mesh.material.opacity = 0.9 * (1 - p)
    }
  }

  /** A ring of light where a blow lands, in the colour of the attacker's look. */
  burst(x, y, color, H) {
    if (!this.scene) return
    this.burstGeo ||= new THREE.RingGeometry(0.7, 1, 32)
    let b = this.bursts.find(v => !v.active)
    if (!b) {
      if (this.bursts.length >= 6) return
      const mesh = new THREE.Mesh(this.burstGeo, new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }))
      mesh.rotation.x = -TILT * 2.2
      this.scene.add(mesh)
      b = { mesh }
      this.bursts.push(b)
    }
    b.mesh.material.color.set(color)
    b.mesh.position.set(x, y, 130)
    b.size = (H || 80) * 0.6
    b.start = performance.now()
    b.active = true
    b.mesh.visible = true
  }
}
