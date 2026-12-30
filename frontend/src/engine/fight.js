/*
 * What the scores ask of the figures (choreography/), in the terms of the scene: who goes and strikes
 * whom and from where, what is let go from which hand, who is struck back, who has just come in and lands,
 * who has left the match and is still seen to die. The match is only read, as everywhere here: a figure is
 * told what has been decided already, and whatever it is doing never holds a state that arrives.
 * present.js gives it to the scores, in the page's pixels; without it, the field just changes.
 */
import { danceOf } from '../holograms/dances.js'
import { plan } from '../holograms/figures.js'
import { withFallen } from './field.js'
import { LEAN, runBetween, strikeFrom } from './layout.js'
import { FALL_MS, KINDS, RISE, blowOf, clamp, homeAt, ran, shotOf } from './poses.js'

const DANCED = 0.35 // how much of their breath a dance takes (breath.js)
const ANSWER = 230 // ms from a blow to the one that answers it
const SOONEST = 110 // the least it takes to raise a weapon
const RETORT = 80 // when who should answer has fallen: both blows are one
const AFTER = 140 // how long who struck stays there after the answer
const THROUGH = 200 // ms of a blow after the pose is held (poses.js)
const STAGGER = 80 // ms between two of a side who come in together (cues/board.js, entry.land)
const SINK = 170 // ms before its place closes, the base of who fell goes under the floor
const FLINCHED = 420 // ms: a wound that is shown later than this after another is another blow
const HERO_FALLS = { stoneAt: 60, stoneMs: 380, crumbleAt: 640, dur: 1100 } // (cues/deaths.js, death.hero)

/** As it is seen once it has left the match. */
const fell = (one) => ({ ...one, fallen: true, life: 0, act: null, selected: false, aim: null, picked: false, immune: false, shielded: false, frozen: false })

export class Fight {
  constructor(engine) {
    this.engine = engine
    this.told = null // the match as it was last told (field.js)
    this.seen = null // the same, with who has fallen
    this.beaten = new Map() // how many blows each hero has taken since they last stood up: 'hero:<key>' → 1 to 3
    this.fallen = new Map() // who left it and is still seen, by id: { unit, until }
    this.coming = new Map() // who has just come in, by id: { start, weight }
    /*
     * Who tells how the fight is shown, and draws what goes with it (present.js); nobody: nothing is shown.
     *   stays(id)              ms who has just left takes to die
     *   lands(unit, ms)        that one touches the ground `ms` from now
     *   breaks(mini, kind)     the figure has just come apart
     *   swings(mini, act, target) that hero strikes with the giant weapon they wear
     *   answered(id, value, ms) who struck falls to the answer, which lands `ms` from now
     */
    this.scores = null
  }

  /** Something is going on: it needs its frames. */
  get busy() { return this.fallen.size > 0 || [...this.engine.minis.values()].some(mini => mini.actor && !mini.actor.lies) }

  /** Who stands there and can act: a unit's id, or 'hero:<player1|player2>'. */
  who(id) {
    const mini = this.engine.minis.get(id)
    return mini && !mini.actor?.death && !mini.unit.fallen ? mini : null
  }

  /* ── What the match says ── */

  /** The match changed: who has fallen stays in its place while it dies, who comes in will land, who lost life to whom it struck is struck back. */
  news(field) {
    const { told: was, fallen, coming, scores } = this, now = performance.now()
    this.told = field
    if (!scores || !was || was.game !== field.game || document.hidden) {
      fallen.clear()
      coming.clear()
      if (was?.game !== field.game) { this.beaten.clear(); for (const mini of this.engine.minis.values()) mini.breath?.fresh() }
      this.seen = field
      return
    }
    if (was.turn !== field.turn) for (const hero of field.heroes) if (hero.side === field.turn) this.getsUp(hero.id, now)
    const here = new Map([...field.units, ...field.heroes].map(u => [u.id, u]))
    // (first: a blow that is answered takes longer to come home, and nobody dies before that)
    for (const unit of was.units) if (!(here.get(unit.id)?.life >= unit.life)) this.answered(unit.id, here, now)
    for (const one of [...was.units, ...was.heroes]) if (!here.has(one.id) && !fallen.has(one.id)) fallen.set(one.id, { unit: fell(one), until: now + scores.stays(one.id) })
    const old = new Set(was.units.map(u => u.id)), order = { mine: 0, theirs: 0 }, came = []
    for (const unit of field.units) {
      if (old.has(unit.id)) continue
      fallen.delete(unit.id)
      const wait = order[unit.side]++ * STAGGER, { mana = 0 } = unit.card || {}
      coming.set(unit.id, { start: now + wait, weight: Math.min(1, 0.45 + mana * 0.08) })
      came.push([unit, wait + FALL_MS])
    }
    this.seen = withFallen(field, fallen, this.engine.field || was)
    for (const [unit, ms] of came) scores.lands(unit, ms)
  }

  /** The field to put on the screen, `field` being the one that is ready. */
  shown(field) { return withFallen(field, this.fallen, this.engine.field || field) }

  /** A miniature takes its place: it lands, if it has just come in. */
  enter(mini) {
    const land = this.coming.get(mini.key)
    this.coming.delete(mini.key)
    if (land && !this.engine.calm) mini.acts(performance.now()).land = land
    return !!land
  }

  /** Every frame: the place of who has finished dying closes. Returns whether the field on the screen is another. */
  step(now) {
    let changed = false
    for (const [id, one] of this.fallen) {
      const mini = this.engine.minis.get(id)
      if (one.until <= now) { this.fallen.delete(id); changed = true }
      else if (!one.unit.bare && mini && !mini.mesh.visible) { one.unit = { ...one.unit, bare: true }; changed = true } // its numbers go with it
      else if (!one.unit.sinks && one.until - now < SINK) { one.unit = { ...one.unit, sinks: true }; changed = true }
    }
    if (changed && this.told) this.seen = withFallen(this.told, this.fallen, this.engine.field || this.told)
    return changed
  }

  /** What is being shown goes to its end at once. */
  settle() {
    this.fallen.clear()
    this.coming.clear()
    this.seen = this.told
    for (const mini of this.engine.minis.values()) {
      if (!mini.actor) continue
      const lies = mini.actor.fall?.up === null
      mini.settle()
      if (lies) mini.acts(performance.now()).reels(3, -1e6) // (who is on the floor stays there)
    }
  }

  /* ── Who acts ── */

  /** Where a figure is seen on the page now: { x, y, h }. */
  seenAt(mini) { return this.engine.bodies.find(b => b.id === mini.key) }

  /** The page's point of a place over a point of the floor. */
  page(x, y, z) { const { x: px, y: py } = this.engine.fx.lens.see({ x, y, z }); return { x: px, y: py } }

  /** Where a figure holds what it is about to let go, at the top of its gesture. */
  handOf(mini, style) {
    const { now, scale, ground, shared: { body } } = mini, tall = body.height * scale * 0.72, lift = (style === 'bow' ? 0 : style === 'slam' ? 0.2 : 0.14) * scale
    return this.page(now.x, ground + tall * Math.cos(LEAN) + lift, now.z - tall * Math.sin(LEAN) + (mini.unit.side === 'mine' ? -0.1 : 0.1) * scale)
  }

  /** It goes and strikes in person; the blow lands D ms from now. */
  goes(mini, target, D, damage) {
    this.acting(mini)
    const { engine } = this, now = performance.now(), actor = mini.acts(now), at = strikeFrom(engine.arrangement, mini.now, target.now, { plot: target.hero, hero: mini.hero })
    const { z } = engine.arrangement, row = (name) => ({ z: z[name], xs: [...engine.minis.values()].filter(one => one.unit.row === name && one !== mini).map(one => one.now.x) })
    const through = mini.hero ? [row('theirs.melee'), row('mine.melee')] : [] // (only a hero goes past the front rows)
    const path = (from, to) => runBetween(engine.arrangement, from, to, { plot: target.hero, through })
    const act = actor.begin(blowOf(D, damage), { at, path, to: target.now, start: now })
    act.foe = target.key
    const tall = mini.shared.body.height * mini.scale * 0.95, time = act.lands - act.leaves
    // Where its feet strike the floor on the way, and when: the dust of its run
    const steps = [0, 0.2, 0.4, 0.6, 0.8, 1].map(k => { const { x, z } = act.runs(ran(k)), { x: px, y } = this.page(x, 0, z); return { x: px, y, at: act.leaves + k * time } })
    act.cue = { run: {
      steps,
      blade: this.page(at.x, tall * Math.cos(LEAN), at.z - tall * Math.sin(LEAN)),
    } }
    if (mini.weapon) this.scores?.swings?.(mini, act, target)
    engine.wake()
    return act
  }

  /** It lets something go at `to` (a place of the hall); it lands D ms from now. style: see holograms/figures.js. */
  shoots(mini, to, D, flight, { style, shot, over, onRelease, school = null }) {
    this.acting(mini)
    const now = performance.now(), actor = mini.acts(now), rest = this.handOf(mini, style)
    // A giant weapon lets it go itself, from where it is by then
    const out = () => { const { blade } = mini; return blade ? this.page(blade.hub.x, blade.hub.y, blade.hub.z) : rest }
    const act = actor.begin(shotOf(style, D, flight, { hero: mini.hero, floats: mini.shared.body.float > 0, heavy: !!mini.weapon?.heavy }), { to, start: now, school, onRelease: onRelease && ((late) => onRelease(out(), Math.max(60, flight - late))) })
    actor.colour(school)
    act.cue = { release: act.release, get hand() { return out() }, over, shot }
    this.engine.wake()
    return act
  }

  /**
   * A unit acts: the same as holograms.act (holograms/index.js), and its cue, or false when nobody is seen
   * doing it. `to`: the middle of its target on the page; `shoot` draws what it lets go.
   */
  act({ attackerId, targetId, kind, to, duration = 600, damage = 0, shoot }) {
    const { engine } = this, mini = this.who(attackerId), target = targetId ? this.who(targetId) : null
    if (!mini || engine.calm) return false
    const D = Math.max(300, duration), heal = kind === 'heal', own = plan(mini.unit.card)
    const style = heal || (kind !== 'melee' && own.style === 'melee') ? 'cast' : own.style
    const along = target && { x: target.now.x - mini.now.x, z: target.now.z - mini.now.z }
    let act
    if (style === 'melee') {
      if (!target) return false
      act = this.goes(mini, target, D, damage)
    } else {
      const from = this.seenAt(mini), far = Math.hypot(to.x - from.x, to.y - from.y)
      const flight = style === 'bow' ? clamp(far * 0.55, 170, Math.min(300, D - 160)) : clamp(far * 0.85, heal ? 320 : 200, Math.min(420, D - 160))
      const over = Math.min(80, far * 0.08), body = target && this.seenAt(target), at = body ? { x: body.x, y: body.y } : to
      act = this.shoots(mini, target?.now || engine.floorAt(to), D, flight, { style, shot: own.shot, over, onRelease: (hand, left) => shoot?.({ from: hand, to: at, flight: left, over }) })
    }
    // What it touches answers the blow as it lands
    if (target && target !== mini) {
      target.acts(performance.now()).struck(performance.now() + D, { heal, along, force: clamp(0.8 + damage * 0.06, 0.85, 1.4) })
      if (target.hero && !heal) this.beats(target, performance.now() + D)
    }
    return act.cue
  }

  /**
   * A hero casts (holograms.cast): `to`: who or what it is for, on the page; strike: they go in person;
   * throws({ from, to, flight }): draws what flies, for a spell nobody else draws (to: null, for one that is for nobody). Returns when it leaves
   * the hand, in ms, or null when nobody is seen casting it.
   */
  cast({ key, school = 'arcane', to = [], duration = 500, strike = false, damage = 0, throws = null }) {
    const { engine } = this, mini = this.who(`hero:${key}`)
    if (!mini || engine.calm || mini.actor?.act) return null
    const D = Math.max(150, duration), target = strike && to[0]?.key ? this.who(to[0].key.replace(/^card:/, '')) : null
    if (target) {
      this.goes(mini, target, D, damage)
      target.acts(performance.now()).struck(performance.now() + D, { along: { x: target.now.x - mini.now.x, z: target.now.z - mini.now.z }, force: clamp(0.8 + damage * 0.06, 0.85, 1.4) })
      return D
    }
    const flight = clamp(D * 0.55, 80, 460), at = to[0] ? engine.floorAt(to[0]) : { x: mini.now.x - Math.sign(mini.now.x) * 2.4, z: mini.unit.side === 'mine' ? mini.now.z - 3 : mini.now.z + 3 }
    const from = this.seenAt(mini), over = to[0] ? Math.min(80, Math.hypot(to[0].x - from.x, to[0].y - from.y) * 0.08) : 0
    this.shoots(mini, at, D, flight, { style: plan(mini.unit.card).style, shot: null, over, school, onRelease: throws && ((hand, left) => (to.length ? to.slice(0, 3) : [null]).forEach(place => throws({ from: hand, to: place, flight: left }))) })
    return D - flight
  }

  /** What goes with the gesture it has just begun (holograms.cueOf); null: it does nothing now. */
  cueOf(id) { return this.engine.minis.get(id)?.actor?.act?.cue || null }

  /** A hero dances (holograms/dances.js). burst([ms, x, y], look): draws its sparks. */
  dance(key, id, burst) {
    const def = danceOf(id), mini = this.who(`hero:${key}`)
    if (!def || !mini || this.engine.calm || mini.actor?.up || mini.actor?.fall) return false
    const now = performance.now(), { x, z } = mini.now, { scale, ground } = mini
    mini.acts(now).dance = { def, start: now, fired: 0, burst: ([, bx, by], look) => burst?.(this.page(x + bx * scale, ground + by * mini.shared.body.height * scale * Math.cos(LEAN), z), look) }
    mini.actor.colour(def.sigil)
    mini.breath.spends(DANCED)
    this.engine.wake()
    return true
  }

  /* ── Who is struck ── */

  /**
   * A unit that struck in person lost life while it stands there: that is the answer of who it struck, who
   * is seen giving it. If that one has fallen, both blows are one; if it is on its way home already, the
   * wound shows there (awayFor).
   */
  answered(id, here, now) {
    const { minis } = this.engine, mini = minis.get(id), actor = mini?.actor, act = actor?.act
    if (act?.style !== 'melee' || act.answer) return
    const e = now - act.start, leaves = act.D + act.hold + THROUGH, foe = minis.get(act.foe)
    if (e < act.D - 60 || e > leaves || !foe || foe.hero) return
    const { x, z } = act.at, lives = here.has(foe.key), ms = lives ? Math.max(SOONEST, act.D + ANSWER - e) : RETORT
    const { lane, left } = foe.unit, close = lane === 'melee' && left?.kind === 'attack' // the others are not seen to strike back
    if (close && lives && !foe.actor?.up) foe.acts(now).strikeBack({ x, z }, now, ms)
    actor.struck(now + ms, { force: clamp(0.8 + (left?.value || 0) * 0.06, 0.85, 1.4), along: { x: x - foe.now.x, z: z - foe.now.z } })
    if (close && !here.has(id)) this.scores.answered(id, left.value, ms) // (the board shows the wounds of who is still on it)
    act.answer = now + ms
    act.stay = Math.max(0, e + ms + AFTER - leaves)
  }

  /** ms until who went to strike is back in its place; 0: it is there. */
  awayFor(id) {
    const act = this.engine.minis.get(id)?.actor?.act
    return act?.style === 'melee' ? Math.max(0, act.start + homeAt(act) - performance.now()) : 0
  }

  /** ms until who went to strike is seen struck back; null: nobody is seen doing it. */
  answerIn(id) {
    const at = this.engine.minis.get(id)?.actor?.act?.answer
    return at ? Math.max(0, at - performance.now()) : null
  }

  /** Its wound (or its cure) shows now: it feels it, unless the blow that made it has done that already. */
  flinch(id, heal = false, value = 1) {
    const mini = this.who(id), now = performance.now()
    if (!mini || this.engine.calm || mini.actor?.hits.some(hit => hit.heal === heal && Math.abs(now - hit.at) < FLINCHED)) return
    mini.acts(now).struck(now, { heal, force: clamp(0.7 + value * 0.06, 0.75, 1.3) })
    if (mini.hero && !heal) this.beats(mini, now)
    this.engine.wake()
  }

  /** One more blow on a hero, landing at that time: each is worse than the last, and the third throws them to the floor. */
  beats(mini, at) {
    const level = Math.min(3, (this.beaten.get(mini.key) || 0) + 1)
    this.beaten.set(mini.key, level)
    if (mini.actor.fall && mini.actor.fall.up === null) return // (down already)
    mini.actor.reels(level, at)
    this.scores?.reels?.(mini.unit, level, Math.max(0, at - performance.now()))
  }

  /** Whoever has to act is on their feet, whatever they had taken. */
  acting(mini) { if (mini.actor?.fall) this.beaten.delete(mini.key) }

  /** Their turn begins: who was on the floor gets up, and the count starts over. */
  getsUp(id, now) {
    const mini = this.who(id)
    if (!mini?.actor?.fall) return
    this.beaten.delete(id)
    mini.actor.rises(now)
    this.scores?.rises?.(mini.unit, RISE, Math.max(0, mini.actor.fall.up - now))
    this.engine.wake()
  }

  /* ── Who dies ── */

  /** It dies, as its score says: kind (poses.js, KINDS), q its times, faster by `speed`; angle: which way the blow went, on the page. */
  dies(id, kind, q, { speed = 1, angle = -Math.PI / 2 } = {}) {
    const mini = this.engine.minis.get(id)
    if (!mini || mini.actor?.death) return
    const now = performance.now(), actor = mini.acts(now)
    actor.act = actor.back = actor.land = actor.dance = actor.reel = null
    actor.along = { x: Math.cos(angle), z: Math.sin(angle) }
    actor.colour(kind === 'holy' || kind === 'legendary' ? 'holy' : null)
    actor.death = { kind: KINDS.includes(kind) ? kind : 'stone', q, speed, start: now, calm: this.engine.calm, onGone: () => this.scores?.breaks(mini, kind) }
    this.engine.wake()
  }

  /** A hero has fallen: they turn to stone where they stand, and break. */
  fall(key) { this.dies(`hero:${key}`, 'stone', HERO_FALLS) }

  /** The pieces a figure comes apart into: [{ x, y, z (in the hall), color }], at most `most` of them. */
  piecesOf(mini, most) {
    const { shared: { body }, now } = mini, { shatter } = body, n = Math.min(most, shatter.length)
    const low = mini.rest ? now.down * 0.22 * body.height : 0 // one that dies on its knee breaks from there
    mini.root.updateMatrixWorld(true)
    return Array.from({ length: n }, (_, i) => {
      const [x, y, z, ...color] = shatter[Math.floor((i * shatter.length) / n)]
      return { ...mini.point(x, Math.max(0.02, y - low * Math.min(1, y / body.hip)), z), color }
    })
  }
}
