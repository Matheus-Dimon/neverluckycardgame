import { gsap } from 'gsap'
import { reducedMotion } from '../utils/heroMotion.js'
import { combatSettings } from '../choreography/settings.js'
import { spellFX } from '../components/SpellFX.js'
import { painters, vfx } from './target.js'
import { arc, scaleOf, wake } from './kit.js'
import {
  bolt, buff, calm, curse, dash, drain, element, gather, glint, heal, jaws, leap, legendary, loose, nock, puff, revive, rush, rushLines, seal, shaft, shield, soul, spring, strike, ward, zap,
} from './effects.js'
import { flares, lands, recoils, tail } from './weapons.js'

/*
 * combatFX: what each thing that happens in a fight shows, asked for by name or by what it is: a blow
 * on this material, a bolt of that school, a cure, a number. Effects are placed in viewport
 * (clientX/clientY) coordinates, so callers can feed them straight from getBoundingClientRect().
 * Purely cosmetic and fully decoupled from the state of the match.
 *
 * The particles are recipes (effects.js), drawn by whoever holds the seat (target.js). What is an
 * object or a number is asked of the painter that sits beside it: the canvas of Pixi over the page
 * (components/CombatFX.jsx) or the engine of the battlefield (engine/fx). A painter has:
 *
 *   film(name, x, y, options)          plays a film of pixel art once (see play)
 *   number(x, y, value, kind)          a number that jumps, stays to be read and goes
 *   solid(kind, h)                     an arrow or a stone in flight: { half: half its length in px,
 *                                      at(x, y, heading), stick(x, y, heading), gone() }
 *   way(from, to, options)             how what flies gets there: { at(t): { x, y, heading }, on(draw):
 *                                      runs draw, whose drawings go with the flight }; without one it
 *                                      is an arc on the page (wayOver). options: high, short: as there;
 *                                      plain: one of a rain; head: its solid(), if it is one
 *   flash(color, alpha, seconds)       the whole scene in one colour, for a moment
 *   shake(push, angle)                 the board gives way `push` px along a blow and comes back
 *   raise(on)                          draws over the windows of the page (the shop's preview)
 */

/*
 * What play() draws with particles, by name: (x, y, height of what it is on, ramp for calm).
 * With less motion asked for, a still glow of that ramp stands for any of them.
 */
const EFFECTS = {
  hit: [(x, y, h) => strike(x, y, h, { kind: 'blunt', angle: -Math.PI / 2 }), 'metal'],
  slash: [(x, y, h) => strike(x, y, h, { kind: 'slash', angle: 0 }), 'metal'],
  explosion: [(x, y, h) => element('fire', x, y, h), 'fire'],
  shock: [(x, y, h) => element('ice', x, y, h), 'ice'],
  frost: [(x, y, h) => element('ice', x, y, h), 'ice'],
  storm: [(x, y, h) => element('lightning', x, y, h), 'bolt'],
  holy: [(x, y, h) => element('holy', x, y, h), 'holy'],
  shadow: [(x, y, h) => element('shadow', x, y, h), 'shadow'],
  poison: [(x, y, h) => element('poison', x, y, h), 'poison'],
  nature: [(x, y, h) => element('nature', x, y, h), 'leaf'],
  arcane: [(x, y, h) => element('arcane', x, y, h), 'arcane'],
  curse: [curse, 'shadow'],
  heal: [heal, 'heal'],
  drain: [drain, 'crimson'],
  ward: [ward, 'holy'],
  shield: [shield, 'armor'],
  buff: [buff, 'gold'],
  revive: [revive, 'heal'],
  death: [soul, 'smoke'],
  puff: [puff, 'dust'],
  rush: [rush, 'metal'],
  summon: [puff, 'dust'],
  legendary: [legendary, 'gold'],
  zap: [zap, 'bolt'],
  'cast-luz': [(x, y, h) => seal(x, y, h, 'luz'), 'gold'],
  'cast-trevas': [(x, y, h) => seal(x, y, h, 'trevas'), 'crimson'],
}

/*
 * Numbers with the target's name (see marked): one shown by the blow waits this long for the board
 * to catch up, and a cure already counted ignores a late correction of itself for as long.
 */
const NAMED_MARK_MS = 6000

// Which element a conjured bolt is made of, when the caller does not say
const BOLT = { spark: 'arcane', fireball: 'fire', healglow: 'holy' }
// How each one covers its way: what is loosed or thrown keeps its speed, what is conjured gathers it
const FLIGHT_EASE = { fireball: 'power1.in', healglow: 'sine.in', spark: 'sine.in' }

const ARROW_WAKE = 30 // ms between two sparks of the wake of a hero's arrow

/** An arc on the page from one point to another, `high` px over the straight way; an arrow stops `short` px before the end. */
function wayOver(from, to, { high, short }) {
  const headingAt = (t) => Math.atan2(to.y - from.y - Math.cos(t * Math.PI) * Math.PI * high, to.x - from.x)
  const last = headingAt(1), end = { x: to.x - Math.cos(last) * short, y: to.y - Math.sin(last) * short }
  return { on: (draw) => draw(), at: (t) => ({ x: from.x + (end.x - from.x) * t, y: from.y + (end.y - from.y) * t - Math.sin(t * Math.PI) * high, heading: headingAt(t) }) }
}

class CombatFX {
  constructor() {
    this.marks = []
    this.struck = 0 // when the last blow landed
    this.raised = false
  }

  get painter() { return painters.current }
  get ready() { return !!painters.current }

  /**
   * Plays an effect or a film once. at: which part of the picture stays on the point (0 top, 1 bottom);
   * scale: whole number added to the size of the pixels; turn: quarter turns;
   * size: height in px of what it plays on, which sets the size of what is drawn;
   * squash: height over width, to lay a round film flat on the floor.
   */
  play(name, x, y, { at = 0.5, scale = 0, turn = 0, flip = false, delay = 0, speed = 1, size = 0, squash = 1 } = {}) {
    if (!this.ready) return
    if (delay) {
      gsap.delayedCall(delay, () => this.play(name, x, y, { at, scale, turn, flip, speed, size, squash }))
      return
    }
    const effect = EFFECTS[name]
    if (effect && vfx.ready) {
      vfx.about(x, y, () => (reducedMotion() ? calm(x, y, size || 110, effect[1]) : effect[0](x, y, size || 110)))
      return
    }
    this.painter.film(name, x, y, { at, scale, turn, flip, speed, size, squash })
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
      gsap.delayedCall(delay, () => this.painter?.number(x, y, value, kind, key))
      return
    }
    this.painter.number(x, y, value, kind, key)
  }

  /* ── contact ───────────────────────────────────────────────── */
  /**
   * size: height of what is hit. kind: strike, fire, magic, heal or curse.
   * For a strike: blow (slash, claw, bite, stab, heavy, arrow, stone, blunt), angle it came from,
   * material of the target and damage; for magic: school of the spell; power: less for each of many;
   * for a cure, damage is how much it heals.
   */
  impact(x, y, kind = 'strike', size = 0, what = {}) {
    this.struck = performance.now()
    if (this.ready && vfx.ready) vfx.about(x, y, () => this.contact(x, y, kind, size || 110, what))
  }

  contact(x, y, kind, h, { school, blow, angle, material, damage, power }) {
    if (reducedMotion()) { calm(x, y, h, kind === 'heal' ? 'heal' : kind === 'fire' ? 'fire' : kind === 'strike' ? 'metal' : 'arcane'); return }
    if (kind === 'heal') heal(x, y, h, { power: damage ? Math.min(1.25, 0.84 + damage * 0.04) : 1 })
    else if (kind === 'strike') strike(x, y, h, { kind: blow, angle, material, damage })
    else if (kind === 'curse' && (!school || school === 'shadow' || school === 'arcane')) curse(x, y, h)
    else element(school || (kind === 'fire' ? 'fire' : 'arcane'), x, y, h, { power })
  }

  /** The cut alone, along the strike. */
  slash(x, y, angle = 0, size = 0) {
    if (vfx.ready && !reducedMotion()) vfx.about(x, y, () => arc(x, y, scaleOf(size || 110), angle))
  }

  /**
   * What shows before a melee blow lands at (x, y), `delay` s from now: the dust of whoever drives
   * forward from `foot` and the rush, or the leap of a figure (`jump`: see HologramStage.act) whose
   * weapon catches the light, or its run (`run`: see engine/fight.js); and the jaws of a bite.
   */
  anticipate(blow, x, y, size, angle, delay, { foot = null, jump = null, run = null } = {}) {
    if (!this.ready || !vfx.ready || reducedMotion()) return
    const h = size || 110
    if (run) {
      dash(run.steps, h)
      vfx.about(x, y, () => glint(run.blade.x, run.blade.y, h, Math.max(0, delay - 0.13)))
    } else if (jump) {
      leap(jump.from, jump.stand, h, jump.leaves / 1000, jump.lands / 1000)
      vfx.about(x, y, () => glint(jump.blade.x, jump.blade.y, h, Math.max(0, delay - 0.13)))
    } else {
      if (foot) spring(foot.x, foot.y, h, angle, delay * 0.43)
      vfx.about(x, y, () => rushLines(x, y, h, angle, Math.max(0, delay - 0.15)))
    }
    if (blow === 'bite') vfx.about(x, y, () => jaws(x, y, h, delay))
  }

  /** An archer draws the bow, for `dur` s: x, y is the hand that holds it, angle where it points. */
  tense(x, y, size, angle, dur) {
    if (this.ready && vfx.ready && !reducedMotion()) vfx.about(x, y, () => nock(x, y, size || 110, angle, dur))
  }

  /** The element comes to the caster's hand before it flies (`dur` s). */
  gather(school, x, y, size, dur) {
    if (this.ready && vfx.ready && !reducedMotion()) vfx.about(x, y, () => gather(school, x, y, size || 110, dur))
  }

  /** Runs `draw`: what it asks for hangs over (x, y), however high up, and is as far away as what stands there. */
  over(x, y, draw) {
    const way = this.painter?.way?.({ x, y: y - 400 }, { x, y }, { plain: true })
    return way ? way.on(draw) : draw()
  }

  /** One half of a wonder (wonders.js) over somebody: `draw`, or, with less motion asked for, a still glow as it lands. */
  wonder({ ramp }, { x, y, h }, draw, coming = false) {
    if (!this.ready || !vfx.ready) return
    if (!coming) this.struck = performance.now()
    if (!reducedMotion()) vfx.about(x, y, draw)
    else if (!coming) calm(x, y, h || 110, ramp)
  }

  /* ── what flies, with its trail ────────────────────────────── */
  /**
   * Arrows and stones are drawn and leave a wake; spells are bolts of their school (particles).
   * caster: the hero whose look lights the trail (see SpellFX), if it is a power.
   * flight: ms in the air, for one that must land at an exact instant; else 62% of `duration`.
   * size: height of the target. over: how far above the straight way it goes (px), for one a hologram
   * shoots, at an even speed; plain: one arrow of a rain, that no bow lets go before our eyes.
   * weapon: the giant weapon that lets it go (holograms/weapons.js): it has its tail, and bursts as it does.
   * With less motion asked for nothing flies: only the impact shows. Returns whether it is drawn.
   */
  projectile(from, to, kind = 'spark', duration = 800, caster = null, { flight = 0, school = null, size = 0, over = null, plain = false, weapon = null } = {}) {
    if (!this.ready || reducedMotion()) return false
    const solid = kind === 'arrow' || kind === 'stone', arrow = kind === 'arrow'
    if (!solid && !vfx.ready) return false
    const h = size || 100, s = scaleOf(h)
    // What is thrown goes over the board in a low arc; arrows and spells go straight
    const high = over ?? (kind === 'stone' ? 60 : kind === 'fireball' ? 26 : 0)
    const head = solid ? this.painter.solid(kind, weapon ? h * (weapon.heavy ? 1.7 : 1.3) : h) : null
    // The drawn arrow stops with its point in what it hits, not its middle
    const path = { high, short: arrow ? head.half * 0.5 : 0, plain, head }
    const way = this.painter.way?.(from, to, path) || wayOver(from, to, path)
    let flying = null, trail = null, own = null
    way.on(() => {
      if (vfx.ready && solid && !arrow) trail = wake(s, { ramp: 'dust', width: 15, last: 0.15, u: 0.3, add: 0.25, erode: 0.45 })
      if (vfx.ready && arrow) flying = shaft(h, way.at(0).heading, { plain, half: head.half })
      if (!solid) flying = bolt(school || BOLT[kind] || 'arcane', h)
      if (vfx.ready && weapon) own = tail(weapon, h)
    })
    if (vfx.ready && arrow && !plain) vfx.about(from.x, from.y, () => loose(from.x, from.y, h, way.at(0).heading))
    if (own && weapon.heavy) { vfx.about(from.x, from.y, () => recoils(weapon, from.x, from.y, h, way.at(0).heading)); this.shake(7, way.at(0).heading + Math.PI) }

    const gone = { t: 0 }
    let lit = 0, shed = 0
    const place = () => way.on(() => {
      const { x, y, heading } = way.at(gone.t)
      const now = performance.now()
      if (head?.at(x, y, heading) === false) return
      trail?.push(x, y)
      own?.at(x, y)
      flying?.step(x, y)
      if (kind === 'stone' && vfx.ready && now - shed > 45) { shed = now; puff(x, y, h * 0.45) }
      if (caster && !arrow) spellFX.trailAt(caster, x, y)
      else if (caster && now - lit >= ARROW_WAKE) { lit = now; spellFX.trailAt(caster, x, y, true) }
    })
    place()
    gsap.to(gone, {
      t: 1,
      duration: Math.max(0.15, (flight || duration * 0.62) / 1000),
      ease: over === null ? FLIGHT_EASE[kind] || 'none' : 'none',
      onUpdate: place,
      onComplete: () => way.on(() => {
        trail?.stop()
        flying?.end()
        if (own) { own.gone(); vfx.about(to.x, to.y, () => lands(weapon, to.x, to.y, h, { thin: arrow })) }
        if (!head) return
        const { x, y, heading } = way.at(1)
        if (arrow) head.stick(x, y, heading) // it stays in what it hit for a moment, still quivering
        else head.gone()
      }),
    })
    return true
  }

  /**
   * The light a giant weapon lets go by itself, with a magic that comes from somewhere else (wonders.js): it
   * gets to where that lands as it does, `flight` ms from now. to: null, it only flares.
   */
  streak(from, to, weapon, { flight = 300, size = 0 } = {}) {
    if (!this.ready || !vfx.ready || reducedMotion()) return
    const h = size || 100
    vfx.about(from.x, from.y, () => flares(weapon, from.x, from.y, h))
    if (!to) return
    const way = this.painter.way?.(from, to, { high: 30 }) || wayOver(from, to, { high: 30 }), gone = { t: 0 }
    let own = null
    const place = () => way.on(() => { const { x, y } = way.at(gone.t); (own ||= tail(weapon, h)).at(x, y) })
    place()
    gsap.to(gone, { t: 1, duration: Math.max(0.15, flight / 1000), ease: 'power1.in', onUpdate: place, onComplete: () => way.on(() => { own.gone(); vfx.about(to.x, to.y, () => lands(weapon, to.x, to.y, h, { thin: true })) }) })
  }

  /* ── summons, deaths and the rest ──────────────────────────── */
  cast(x, y, faction) { this.play(faction === 'trevas' ? 'cast-trevas' : 'cast-luz', x, y) }
  /** size: of the smoke of a fall (about 0.6 of the card's height). */
  death(x, y, { size = 0, delay = 0 } = {}) { this.play('death', x, y, { size: size ? size / 0.6 : 0, delay }) }

  /**
   * A unit sets foot on the field, in { x, y, h }, `delay` s from now, with the weight of its cost: dust, a
   * push of the board for the heaviest, and the seal of its side ('luz' | 'trevas').
   */
  arrive({ x, y, h }, { mana = 0, legendary = false, faction = 'luz', delay = 0 } = {}) {
    spellFX.dust(x, y + h * 0.46, h * 0.75, { n: 6 + Math.min(6, mana), delay })
    if (legendary || mana >= 5) gsap.delayedCall(delay, () => this.shake(legendary ? 10 : 6, Math.PI / 2))
    if (legendary) this.legendaryReveal(x, y, h)
    // The seal lies on the floor under it: the portrait of who arrived stays in sight
    else this.play(faction === 'trevas' ? 'cast-trevas' : 'cast-luz', x, y + h * 0.44, { delay, size: h })
  }

  legendaryReveal(x, y, size = 120) {
    this.play('legendary', x, y, { size })
    this.screenFlash(0xf6d878, 0.16, 0.4)
  }

  /** Full-screen colour flash, in steps. */
  screenFlash(color = 0xffffff, alpha = 0.5, duration = 0.6) { this.painter?.flash(color, alpha, duration) }

  /**
   * While a window drawn over the canvas shows a power (the shop's preview), the canvas goes
   * over it; false puts it back under the screens.
   */
  raise(on) {
    this.raised = on
    this.painter?.raise?.(on)
  }

  /* ── board screen-shake ────────────────────────────────────── */
  /** One push along the blow (any way when not given) that dies out in 240 ms; at most 8 px. */
  shake(intensity = 8, angle = Math.random() * Math.PI * 2) {
    if (reducedMotion() || !combatSettings.shake) return
    this.painter?.shake(Math.min(8, intensity * 0.6), angle)
  }
}

export const combatFX = new CombatFX()
