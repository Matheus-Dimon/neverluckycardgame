import { reducedMotion } from '../utils/heroMotion.js'
import { load, vfx } from '../vfx/target.js'
import { TAU, count, debris, embers, flash, light, outline, pick, rand, ring, scaleOf, shafts, smoke, sparks } from '../vfx/kit.js'

/*
 * SpellFX: the light of the hero looks sold in the shop, when their hero uses a power, and the marks
 * that are not one card's (dust, rubble, the fields of the area spells).
 *
 * Drawn with the particles of whoever shows the fight (vfx/target.js). A hero without a look keeps only the
 * effect of its element; one with a look also gets its theme (snow, shadow, gold, embers, sun,
 * stars, leaves), stronger the rarer the look is. Purely cosmetic, never read by the rules.
 * With less motion asked for, nothing here is drawn.
 */

/*
 * Each look: its palette (vfx/textures RAMPS), the shapes it throws, how its lingering motes move
 * (fall > 0 falls, < 0 rises; turb: how much they drift; swirl: turns round), and, when it has one,
 * the dark ash that floats among the sparks. calm: a theme held back: reach (how far everything goes
 * and how big it is), light (how bright) and amount (how many particles), each from 0 to 1.
 */
const THEMES = {
  skin_guerreiro_inverno: { ramp: 'winter', shapes: ['flake', 'star', 'crystal'], mote: 'flake', fall: 60, turb: 14, light: 'rgb(80,130,180)' },
  skin_mago_sombra: { ramp: 'shade', shapes: ['wisp', 'star', 'core'], mote: 'core', fall: -45, turb: 10, swirl: 2.4, light: 'rgb(115,60,165)' },
  skin_arqueiro_ouro: { ramp: 'goldbow', shapes: ['star', 'shard2', 'core'], mote: 'star', fall: -25, turb: 7, light: 'rgb(170,130,45)' },
  skin_guerreiro_cinzas: { ramp: 'cinder', shapes: ['shard2', 'core', 'streak'], mote: 'core', fall: -100, turb: 15, ash: true, light: 'rgb(195,85,25)' },
  skin_mago_cinzas: { ramp: 'cindermage', shapes: ['flame', 'shard2', 'core'], mote: 'core', fall: -90, turb: 12, swirl: 1.2, ash: true, light: 'rgb(190,75,20)' },
  skin_arqueiro_cinzas: { ramp: 'cinderbow', shapes: ['shard2', 'streak', 'core'], mote: 'core', fall: -100, turb: 13, ash: true, light: 'rgb(195,100,30)' },
  skin_guerreiro_solar: { ramp: 'solar', shapes: ['star', 'core', 'shard2'], mote: 'star', fall: -60, turb: 9, rays: true, light: 'rgb(185,145,55)' },
  skin_mago_astral: { ramp: 'astral', shapes: ['star', 'rune', 'core'], mote: 'star', fall: 0, turb: 9, swirl: 2, rays: true, light: 'rgb(105,105,185)' },
  skin_arqueiro_esmeralda: { ramp: 'emerald', shapes: ['leaf', 'core', 'star'], mote: 'leaf', fall: 40, turb: 17, rays: true, calm: { reach: 0.6, light: 0.6, amount: 0.55 }, light: 'rgb(50,135,85)' },
}

/** How much of everything each rarity gets. */
const TIER = { COMMON: 0.7, RARE: 1, EPIC: 1.3, LEGENDARY: 1.7 }
const FULL = { reach: 1, light: 1, amount: 1 }
/** Pieces that point where they go. */
const AIMED = ['streak', 'wisp']

/** A piece of the look: a theme shape, tinted by its palette, `size` px. */
function piece(look, p) {
  const shape = p.shape || pick(look.theme.shapes)
  const solid = shape === 'shard2' || shape === 'leaf'
  vfx.emit(solid ? 'mid' : 'top', {
    sprite: shape, ramp: look.theme.ramp, stretch: AIMED.includes(shape) ? 3 : 0, spin: shape === 'flake' || solid ? rand(-5, 5) : 0,
    add: solid ? 0.35 : 1, u0: rand(0, 0.3), u1: rand(0.45, 0.75), fade: 0.04, ...p,
  })
}

class SpellFXEngine {
  constructor() {
    this.looks = {}
  }

  /** What a side wears, for its powers. key: the hero's data-hero ('player1', 'player2', ...). */
  setLook(key, skin, rarity) {
    if (skin && THEMES[skin]) this.looks[key] = { theme: THEMES[skin], power: TIER[rarity] || 1, legendary: rarity === 'LEGENDARY' }
    else delete this.looks[key]
  }

  /** Whether that side's powers get the light of a look. */
  has(key) {
    return !!(vfx.ready && this.looks[key] && !reducedMotion())
  }

  /* what a look is drawn with: its size, how held back it is */
  of(key) {
    const look = this.looks[key], calm = look.theme.calm || FULL
    const unit = (Math.min(window.innerWidth, window.innerHeight) < 600 ? 0.7 : 1) * calm.reach
    return { ...look, s: unit, calm, n: (n) => Math.max(1, Math.round(n * look.power * load() * calm.amount)) }
  }

  glow(look, x, y, radius, delay = 0, life = 0.55) {
    light(x, y, radius * look.s, look.theme.light, { delay, life, strength: look.calm.light * (look.legendary ? 1 : 0.8) })
  }

  /** The hero gathers the light of the look, which then bursts out of it. */
  cast(key, x, y) {
    if (!this.has(key)) return
    const look = this.of(key), { s, theme, power } = look, gather = 0.32, big = Math.sqrt(power)
    for (let i = 0, n = look.n(26); i < n; i++) {
      const a = rand(0, TAU), r = rand(65, 125) * s
      piece(look, { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: (-Math.cos(a) * r) / gather, vy: (-Math.sin(a) * r) / gather, size: rand(9, 18) * s, end: 6 * s, life: gather, delay: rand(0, 0.07), stretch: 2.5, fade: 0.45 })
    }
    vfx.emit('top', { x, y, sprite: 'glow', ramp: theme.ramp, size: 24 * s, end: 150 * s * big, life: gather + 0.14, u0: 0.55, u1: 0.25, alpha: 0.8, fade: 0.6 })
    // ...and it goes out again
    flash(x, y, s, theme.ramp, { delay: gather - 0.04, size: 0.9 * big })
    ring(x, y, s, theme.ramp, { from: 24, to: 156 * big, delay: gather - 0.04, life: 0.4, alpha: 0.45 })
    this.burst(look, x, y, look.n(18), { speed: [110, 340], delay: gather - 0.04, life: [0.45, 0.85] })
    // a column of light going up from the hero
    for (let i = 0, n = look.n(18); i < n; i++) {
      piece(look, { x: x + rand(-36, 36) * s, y: y + rand(8, 48) * s, vy: -rand(120, 280) * s, g: -110 * s, drag: 0.8, turb: theme.turb * s * 0.6, size: rand(7, 15) * s, end: 3 * s, twinkle: 16, life: rand(0.6, 1.05), delay: rand(0, gather) })
    }
    if (look.legendary) shafts(x, y, s, { ramp: theme.ramp, n: 9, length: 120, width: 18, life: 0.8, delay: gather - 0.05 })
    this.glow(look, x, y, 170, gather - 0.05)
  }

  /** Flung out of a point: falls or rises the way the look does, and drifts. */
  burst(look, x, y, n, { speed = [180, 560], life = [0.55, 1.15], delay = 0, up = 0 } = {}) {
    const { theme, s } = look
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), v = rand(speed[0], speed[1]) * s
      piece(look, { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up * s, g: theme.fall * 3 * s, drag: 3.2, turb: theme.turb * s * 0.5, size: rand(9, 21) * s, end: 4 * s, life: rand(life[0], life[1]), delay })
    }
  }

  /** What lingers: the motes of the look, and its ash. */
  motes(look, x, y, n, { spread = 55, delay = 0 } = {}) {
    const { theme, s } = look
    for (let i = 0; i < n; i++) {
      piece(look, {
        shape: theme.mote, x: x + rand(-spread, spread) * s, y: y + rand(-spread, spread) * s * 0.7, vx: rand(-35, 35) * s, vy: rand(-35, 35) * s,
        g: theme.fall * s, drag: 1, turb: theme.turb * s, swirl: theme.swirl ? theme.swirl * (Math.random() < 0.5 ? -1 : 1) : 0,
        size: rand(7, 15) * s, end: 3 * s, twinkle: rand(8, 16), life: rand(1.2, 2.1), delay: delay + rand(0, 0.25), fade: 0.12,
      })
    }
    if (theme.ash) embers(x, y, s, { n: n / 3, ramp: 'soot', sprite: 'shard2', spread, rise: [25, 80], size: [3.5, 6], life: [1.4, 2.2], delay: [delay, delay + 0.3], turb: 14, u: [0.1, 0.6] })
  }

  /**
   * What follows the projectile of a power, called at every step of its flight.
   * thin: an arrow's, a short wake of sparks instead of a ball of light (the archer shoots two at a time).
   */
  trailAt(key, x, y, thin = false) {
    if (!this.has(key)) return
    const look = this.of(key), { s, theme, power } = look
    vfx.emit('top', { x, y, sprite: 'glow', ramp: theme.ramp, size: (thin ? 24 : 56 + power * 8) * s, end: 14 * s, life: 0.14, alpha: thin ? 0.4 : 0.6, u0: 0.35, u1: 0.7, fade: 0 })
    for (let i = 0, n = thin ? 1 : Math.max(2, Math.round(2.4 * power * load())); i < n; i++) {
      piece(look, { x: x + rand(-7, 7) * s, y: y + rand(-7, 7) * s, vx: rand(-60, 60) * s, vy: rand(-60, 60) * s, g: theme.fall * 2 * s, drag: 2.4, turb: theme.turb * s * 0.5, size: rand(thin ? 5 : 8, thin ? 10 : 17) * s, end: 2 * s, life: rand(0.25, thin ? 0.45 : 0.7), twinkle: 18 })
    }
  }

  /**
   * Where the power lands. heal: the light rises and soothes instead of exploding;
   * scale: smaller for each of many targets; delay: in seconds; thin: an arrow's, which lights only
   * what it hits (no bursts around, fewer and shorter rays).
   */
  impact(key, x, y, { heal = false, scale = 1, delay = 0, thin = false } = {}) {
    if (!this.has(key)) return
    if (delay) { setTimeout(() => this.impact(key, x, y, { heal, scale, thin }), delay * 1000); return }
    const look = this.of(key), { s, theme } = look
    const power = look.power * scale, big = Math.sqrt(power)
    if (heal) {
      flash(x, y, s, theme.ramp, { size: 0.8 * big, core: false })
      ring(x, y + 24 * s, s, theme.ramp, { from: 130 * big, to: 40, squash: 0.4, life: 0.6 })
      for (let i = 0, n = look.n(26); i < n; i++) {
        const a = rand(0, TAU), r = rand(8, 46) * s
        piece(look, { x: x + Math.cos(a) * r, y: y + 30 * s + rand(-10, 18) * s, vx: Math.cos(a) * 18 * s, vy: -rand(80, 200) * s, g: -50 * s, drag: 0.9, swirl: 2.4 * (i % 2 ? 1 : -1), size: rand(7, 15) * s, end: 3 * s, twinkle: 14, life: rand(0.8, 1.4), delay: rand(0, 0.35), fade: 0.15 })
      }
      this.motes(look, x, y, look.n(8), { spread: 38 })
      this.glow(look, x, y, 130 * big, 0, 0.8)
      return
    }
    flash(x, y, s, theme.ramp, { size: 1.15 * big })
    ring(x, y, s, theme.ramp, { from: 28, to: 196 * big, life: 0.42, alpha: 0.55 })
    this.burst(look, x, y, look.n(34))
    // hot pieces thrown up that fall and bounce
    debris(x, y, s, { n: 9 * power, ramp: theme.ramp, sprites: ['shard2', 'shard'], speed: 260, up: [150, 480], floor: y + 52 * s, size: [4, 9], life: [0.7, 1.1], u: [0, 0.3] })
    sparks(x, y, s, { n: 14 * power, ramp: theme.ramp, floor: y + 52 * s, u: 0.7 })
    this.motes(look, x, y, look.n(14), { delay: 0.1 })
    smoke(x, y, s, { n: 4 * power, ramp: theme.ash ? 'soot' : theme.ramp, size: [30, 50], alpha: 0.3, add: theme.ash ? 0 : 0.6, rise: 30, delay: [0.1, 0.25], life: [0.8, 1.3], u: [0.4, 0.9] })
    if (look.legendary) {
      shafts(x, y, s, { ramp: theme.ramp, n: thin ? 6 : 12, length: (thin ? 80 : 150) * big, width: 20, life: thin ? 0.5 : 0.85 })
      if (!thin) {
        // two more bursts around the first, a moment later
        for (const [dx, dy, wait] of [[rand(-50, -26), rand(-38, 10), 0.14], [rand(26, 50), rand(-18, 28), 0.26]]) {
          flash(x + dx * s, y + dy * s, s, theme.ramp, { delay: wait, size: 0.55 })
          this.burst(look, x + dx * s, y + dy * s, look.n(10), { speed: [110, 300], life: [0.4, 0.8], delay: wait })
        }
      }
    }
    this.glow(look, x, y, (power >= 1.25 && !thin ? 330 : 190) * big)
  }

  /** Powers without a target: the light of the look rises around the hero. */
  aura(key, x, y) {
    if (!this.has(key)) return
    const look = this.of(key), { s, theme, power } = look, big = Math.sqrt(power)
    flash(x, y, s, theme.ramp, { size: 0.85 * big, core: false })
    ring(x, y + 34 * s, s, theme.ramp, { from: 40, to: 214 * big, squash: 0.42, life: 0.6, alpha: 0.6 })
    ring(x, y + 34 * s, s, theme.ramp, { from: 20, to: 140 * big, squash: 0.42, life: 0.5, delay: 0.14, alpha: 0.4 })
    for (let i = 0, n = look.n(40); i < n; i++) {
      const a = (i / n) * TAU, r = rand(38, 68) * s
      piece(look, { x: x + Math.cos(a) * r, y: y + 40 * s + Math.sin(a) * r * 0.35, vx: -Math.sin(a) * 55 * s, vy: -rand(140, 310) * s, g: -70 * s, drag: 0.9, swirl: 2.2, size: rand(8, 17) * s, end: 3 * s, twinkle: 16, life: rand(0.7, 1.2), delay: rand(0, 0.3), fade: 0.1 })
    }
    this.motes(look, x, y, look.n(10), { delay: 0.15 })
    if (look.legendary) shafts(x, y, s, { ramp: theme.ramp, n: 10, length: 135, width: 19, life: 0.9 })
    this.glow(look, x, y, (power >= 1.25 ? 250 : 170) * big, 0, 0.7)
  }

  /* ── what a blow and a fall leave, whoever wears what ──────── */
  /** Sparks and chips thrown off a blow, along it. */
  chips(x, y, angle, { n = 14 } = {}) {
    if (reducedMotion() || !vfx.ready) return
    sparks(x, y, 1, { n, dir: angle, spread: 1.1, floor: y + 50 })
    debris(x, y, 1, { n: n * 0.5, dir: angle, floor: y + 50, size: [5, 9] })
  }

  /** Dust kicked up at the foot of what lands or falls, rolling out along the ground. */
  dust(x, y, width, { n = 8, delay = 0 } = {}) {
    if (reducedMotion() || !vfx.ready) return
    for (let i = 0, m = count(n * 1.3); i < m; i++) {
      const side = i % 2 ? 1 : -1, d = width * rand(0.28, 0.46)
      vfx.emit('mid', {
        x: x + side * rand(0, width * 0.34), y: y + rand(-4, 4), sprite: pick(['smoke', 'smoke2', 'smoke3']), ramp: 'dust',
        vx: side * rand(width * 0.6, width * 2.4), vy: -rand(6, 40), drag: 4.5, g: -50, turb: 4, size: d * 0.6, end: d * 1.55, spin: side * rand(0.1, 0.9),
        alpha: 0.6, erode: 0.95, fade: 0.1, life: rand(0.45, 0.85), delay: delay + rand(0, 0.04), u0: rand(0, 0.3), u1: 0.7,
      })
    }
    debris(x, y, scaleOf(width), { n: 3, ramp: 'stone', speed: 120, up: [40, 150], floor: y + 6, size: [3, 6], delay })
  }

  /** A card turned to stone coming apart (box: centre and size): chunks fall and bounce, dust rises. */
  rubble(box, { delay = 0 } = {}) {
    if (reducedMotion() || !vfx.ready) return
    const s = scaleOf(box.h), floor = box.y + box.h * 0.52
    for (let i = 0, n = count(26); i < n; i++) {
      const d = rand(5, 14) * s, shade = rand(0.05, 0.6)
      vfx.emit('mid', {
        x: box.x + rand(-0.45, 0.45) * box.w, y: box.y + rand(-0.42, 0.42) * box.h, sprite: pick(['shard', 'shard2']), ramp: 'stone',
        vx: rand(-100, 100) * s, vy: -rand(20, 180) * s, g: 1500 * s, floor, size: d, end: d * 0.9, spin: rand(-10, 10),
        delay: delay + rand(0, 0.12), life: rand(0.65, 1.15), u0: shade, u1: shade + 0.15, fade: 0,
      })
    }
    smoke(box.x, floor - 6 * s, s, { n: 12, ramp: 'stone', size: [24, 40], flat: 0.45, speed: [40, 150], rise: 14, alpha: 0.55, delay: [delay + 0.08, delay + 0.2], life: [0.7, 1.3], u: [0.35, 0.8] })
  }

  /** A danger shows on the ground where an area spell is about to fall, and is gone once it has. */
  telegraph(box, color, seconds) {
    if (reducedMotion() || !vfx.ready) return
    const ramp = color === 0x5c8a22 ? 'poison' : color === 0x5b7c99 ? 'ice' : 'crimson'
    const life = seconds + 0.22
    vfx.emit('ground', { x: box.x, y: box.y, sprite: 'glow', ramp, size: box.w * 1.15, end: box.w * 1.3, aspect: (box.h * 1.5) / (box.w * 1.3), rot: 0, life, alpha: 0.75, add: 0.45, u0: 0.35, u1: 0.15, fade: seconds / life })
    const { x, y, w, h } = box, l = x - w / 2, r = x + w / 2, t = y - h / 2, b = y + h / 2
    const edge = (ax, ay, bx, by) => outline(Array.from({ length: 16 }, (_, i) => [ax + ((bx - ax) * i) / 15, ay + ((by - ay) * i) / 15]), 1, { ramp, width: 5, life, drawTime: seconds * 0.7, alpha: 0.8, flat: true })
    edge(l, b, r, b)
    edge(r, t, l, t)
    for (let i = 0, n = count(Math.min(40, w / 14)); i < n; i++) {
      vfx.emit('top', { x: l + rand(0, w), y: b - rand(0, h * 0.4), sprite: 'core', ramp, vy: -rand(20, 75), turb: 5, size: rand(4, 8), end: 2, delay: rand(0, seconds * 0.8), life: rand(0.3, 0.6), u0: 0.1, u1: 0.6 })
    }
  }

  /* ── the area spells, whoever casts them ───────────────────── */
  /** The wake of the arrows falling over a lane (the arrows themselves: useBoardFX). */
  rain(box) {
    if (reducedMotion() || !vfx.ready) return
    const s = scaleOf(box.h * 0.8)
    for (let i = 0, n = count(30); i < n; i++) {
      const fall = rand(0.16, 0.24), x = box.x + rand(-0.5, 0.5) * box.w, y = box.y + rand(-0.3, 0.45) * box.h, delay = rand(0, 0.4)
      const vx = 320, vy = rand(1150, 1450), speed = Math.hypot(vx, vy), ux = vx / speed, uy = vy / speed
      const thick = rand(10, 13) * s, half = (thick * (1 + speed * 0.0032)) / 2 // the shaft's half length on screen
      const flight = { vx, vy, delay, life: fall, fade: 0 }
      vfx.emit('mid', { x: x - vx * fall, y: y - vy * fall, sprite: 'splinter', ramp: 'wood', size: thick, stretch: 3.2, add: 0.25, u0: 0, u1: 0.15, ...flight })
      vfx.emit('mid', { x: x - vx * fall + ux * half * 0.85, y: y - vy * fall + uy * half * 0.85, sprite: 'crystal', ramp: 'steel', size: thick * 1.15, stretch: 0.3, add: 0.35, u0: 0, u1: 0.1, ...flight })
      vfx.emit('mid', { x: x - vx * fall - ux * half * 0.8, y: y - vy * fall - uy * half * 0.8, sprite: 'feather', ramp: 'crimson', size: thick * 1.2, stretch: 0.3, aspect: 0.8, add: 0.2, u0: 0.1, u1: 0.3, ...flight })
      vfx.emit('top', { x: x - vx * fall - ux * half * 1.6, y: y - vy * fall - uy * half * 1.6, sprite: 'streak', ramp: 'steel', vx, vy, size: rand(7, 10) * s, stretch: 5, alpha: 0.4, delay, life: fall, u0: 0.1, u1: 0.5, fade: 0.2 })
      // the shaft that stays in the ground
      vfx.emit('mid', { x: x - ux * half * 0.6, y: y - uy * half * 0.6, sprite: 'splinter', ramp: 'wood', size: half * 2, aspect: 0.36, rot: Math.atan2(vy, vx), add: 0.15, delay: delay + fall, life: 0.45, u0: 0.1, u1: 0.3, fade: 0 })
      // where it hits the ground
      if (i % 2) smoke(x, y, 0.7, { n: 1, ramp: 'dust', size: [18, 28], alpha: 0.4, delay: [delay + fall, delay + fall + 0.02], life: [0.35, 0.6], speed: [10, 50], rise: 10 })
      debris(x, y, s, { n: 1, ramp: 'wood', sprites: ['splinter'], delay: delay + fall, up: [60, 220], floor: y + 8, size: [7, 11] })
      if (i % 3 === 0) sparks(x, y, s, { n: 3, speed: [80, 240], delay: delay + fall, floor: y + 8, size: [5, 8] })
    }
  }

  /** A sun that bursts over the field it judges. */
  sun(box) {
    if (reducedMotion() || !vfx.ready) return
    const { x, y, w } = box, big = Math.max(1, w / 420)
    flash(x, y, 1.15, 'solar', { size: big })
    vfx.emit('top', { x, y, sprite: 'glow', ramp: 'solar', size: 170 * big, end: 300 * big, life: 0.75, alpha: 0.45, u0: 0.15, u1: 0.7, fade: 0.2 })
    shafts(x, y, 1, { ramp: 'solar', n: 15, length: Math.max(170, w * 0.48), width: 30, life: 0.85, turn: 0.35, alpha: 0.34 })
    ring(x, y, 1, 'solar', { from: 60, to: Math.max(360, w * 1.15), life: 0.6, delay: 0.1, squash: 0.45 })
    sparks(x, y, 1, { n: 34, ramp: 'solar', speed: [200, 620], g: 500, u: 0.7, life: [0.4, 0.95] })
    embers(x, y, 1, { n: 30, ramp: 'solar', spread: w * 0.45, rise: [-30, 45], life: [0.9, 1.7], size: [4, 9], delay: [0.1, 0.4], u: [0, 0.7] })
    light(x, y, Math.max(230, w * 0.65), 'holy', { life: 0.8 })
  }

  /** Acid mist that rolls over a field, with bubbles in it. */
  mist(box) {
    if (reducedMotion() || !vfx.ready) return
    for (let i = 0, n = count(24); i < n; i++) {
      const d = rand(box.h * 0.7, box.h * 1.15)
      vfx.emit('mid', {
        x: box.x + rand(-0.52, 0.52) * box.w, y: box.y + rand(-0.05, 0.55) * box.h, sprite: pick(['smoke', 'smoke2', 'smoke3']), ramp: 'poison',
        vx: rand(-55, 55), vy: rand(-14, 8), turb: 12, freq: 0.02, size: d * 0.6, end: d * 1.3, spin: rand(-0.35, 0.35), alpha: 0.36, erode: 0.9, fade: 0.25,
        delay: rand(0, 0.28), life: rand(1.15, 1.8), u0: rand(0.15, 0.4), u1: 0.75,
      })
    }
    for (let i = 0, n = count(26); i < n; i++) {
      const d = rand(6, 14), delay = rand(0.1, 0.8), life = rand(0.45, 0.85), rise = rand(20, 55)
      const x = box.x + rand(-0.5, 0.5) * box.w, y = box.y + rand(-0.05, 0.45) * box.h
      vfx.emit('top', { x, y, sprite: 'bubble', ramp: 'poison', vy: -rise, turb: 5, size: d * 0.6, end: d, delay, life, add: 0.55, rot: 0, u0: 0, u1: 0.3, fade: 0.2 })
      vfx.emit('top', { x, y: y - rise * life, sprite: 'ring', ramp: 'poison', size: d * 0.7, end: d * 2, delay: delay + life * 0.92, life: 0.15, add: 0.7, u0: 0.05, u1: 0.3, fade: 0 })
    }
    light(box.x, box.y, box.w * 0.5, 'poison', { delay: 0.2, life: 0.9, strength: 0.7 })
  }
}

/* What each of these draws is about whoever stands at the (x, y) it is given (see about in vfx/target.js) */
for (const [name, first] of [['cast', 1], ['impact', 1], ['aura', 1], ['chips', 0], ['dust', 0]]) {
  const draw = SpellFXEngine.prototype[name]
  SpellFXEngine.prototype[name] = function (...args) { return vfx.about(args[first], args[first + 1], () => draw.apply(this, args)) }
}

export const spellFX = new SpellFXEngine()
