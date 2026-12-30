/*
 * A figure that is doing something: it goes and strikes, lets something go, strikes back, takes a blow,
 * comes down on its base, dances, dies. One of these is on a miniature from the moment it has to act until
 * it stands again as it was; the base, the marks and the numbers stay in its place, only the figure goes.
 * What each gesture is, moment by moment, is in poses.js; here it is put on the figure, each joint following
 * what is asked of it so that nothing jumps, with its weight behind it. It reads the clock and never the match.
 */
import * as THREE from 'three'
import { GAIT, follow, restPose, running, strideDrop, writePose } from '../holograms/body.js'
import { SCHOOLS } from '../holograms/themes.js'
import { LEAN } from './layout.js'
import { DROP, LYING, WOUND, answer, blow, body, dying, ease, floored, landing, look, possess, reel, shot, wound } from './poses.js'

const STEP = 50 // ms: the phase of the steps of who runs
const TAKE = 0.45 // how far a gesture moves an arm (radians) before it takes the arm over from what it holds
const QUIET = 330 // ms it takes to stand again as it was, once it has nothing else to do
/* How soon it is most of the way to what is asked of it (s): while it acts, and once it rests */
const SOON = { joints: [0.018, 0.096], turn: [0.036, 0.15], arms: [0.024, 0.096] }
const WALK = 0.047
/* What each thing takes out of a hero, 0 to 1 of all their breath (breath.js): a blow given in person, one let go, one taken (and more, the harder it is), getting up from the floor */
const EFFORT = { melee: 0.9, shot: 0.6, hit: 0.22, rise: 1 }
const DOWN = 1.02 // the way who lies on the floor is turned, from who watches to the middle of the hall: along it, a little toward them
const AXIS = new THREE.Vector3(1, 0, 0)

const soft = (seconds, tau) => 1 - Math.exp(-Math.min(0.1, seconds) / tau)
/** The same angle, the short way round. */
const near = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle))
const lerp = (a, b, k) => a + (b - a) * k
const unit = (x, z) => { const far = Math.hypot(x, z) || 1; return { x: x / far, z: z / far } }

export class Actor {
  constructor(mini, now) {
    this.mini = mini
    this.body = body()
    this.look = look()
    const { left, right, legs, ...rest } = mini.pose
    this.pose = { ...restPose(), ...rest, left: [...left], right: [...right], legs: [...legs] } // as it is drawn
    this.stood = new Float64Array(6)
    this.turned = mini.yaw.rotation.y
    this.take = [0, 0]
    this.off = { x: 0, y: 0, z: 0 } // how far from its place it is now
    this.along = { x: 0, z: mini.unit.side === 'theirs' ? -1 : 1 } // the way of the last blow it took
    this.inward = mini.unit.side === 'theirs' ? -1 : 1 // the way to the middle of the hall from where its hero stands
    this.walk = this.sway = this.lag = 0
    this.act = this.back = this.land = this.dance = this.death = null
    this.hits = []
    this.reel = null // a hero off balance: { level, at }
    this.fall = null // a hero on the floor: { at, up: when they begin to rise }
    this.quiet = now
  }

  /** What it is at needs it on its feet. */
  get up() { return !!(this.act || this.back || this.land || this.dance) }
  get busy() { return this.up || this.hits.length > 0 || !!this.reel || !!this.fall || !!this.death }
  /** On the floor, and nothing else: it is as still as who stands. */
  get lies() { return !!this.fall && this.fall.up === null && !this.up && !this.hits.length && !this.death && performance.now() - this.fall.at > LYING }
  /** Its feet are at something else than its guard. */
  get runs() { return this.walk > 0.01 || this.act?.style === 'melee' }
  /** It is not where its base is. */
  get away() { return this.act?.style === 'melee' && this.body.way > 0.02 }
  /** The side of whom it goes to strike it stands on: -1 or 1. */
  get aside() { return this.act?.at.x > this.act?.to.x ? 1 : -1 }

  /* ── What it is told to do ── */

  /** plan: see blowOf and shotOf; at: where it strikes from (none: it stays); path(from, at): the way it runs there (layout.js, runBetween); to: who or what it is about; start: ms. */
  begin(plan, { at = null, path = null, to, start, onRelease = null, school = null }) {
    const { now } = this.mini, from = { x: now.x + this.off.x, z: now.z + this.off.z }, stand = at || from
    this.dance = this.land = this.reel = null
    this.stands(start)
    this.mini.breath?.spends(plan.style === 'melee' ? EFFORT.melee : EFFORT.shot)
    this.act = {
      ...plan, start, from, at: stand, path, runs: path?.(from, stand), to, school, onRelease,
      faces: { target: this.facing(to.x - stand.x, to.z - stand.z) },
    }
    return this.act
  }

  /** It strikes back at who stands at `to`: the weapon touches `ms` after `start`. */
  strikeBack(to, start, ms) {
    const { now } = this.mini, way = unit(to.x - now.x, to.z - now.z)
    this.back = { D: ms, start, at: { x: now.x + way.x * 0.16, z: now.z + way.z * 0.16 }, face: this.facing(way.x, way.z) }
  }

  /** A blow (or a cure) lands on it at that time, coming along { x, z }. */
  struck(at, { heal = false, force = 1, along = null } = {}) { this.hits.push({ at, heal, force, along: along ? unit(along.x, along.z) : null }) }

  /** A hero struck for the second time or the third (poses.js, reel and floored), at that time. */
  reels(level, at) {
    if (this.fall) return
    if (level < 3) { this.reel = { level, at }; return }
    // They fall across the hall, away from the middle of it, where the whole of them is seen
    this.reel = null
    this.fall = { at, up: null }
  }

  /** Their turn begins, and they get up; or at once, because they have to act. */
  rises(now) { if (this.fall && this.fall.up === null) { this.fall.up = Math.max(now, this.fall.at + DROP + 500); this.recovers() } }
  stands(now) { if (this.fall) { this.fall = null; this.risen = { from: this.laid || 0, at: now }; this.recovers() } }
  /** The blows they had taken are behind them; it was hard work. */
  recovers() { const { breath } = this.mini; breath.beaten = 0; breath.spends(EFFORT.rise) }

  /** How far it has to turn to face that way. */
  facing(x, z) { return Math.atan2(x, z) - (this.mini.shared.body.yaw || 0) }

  /* ── Each moment ── */

  /** now: ms; seconds: since the last frame; p: how it would be standing, which this changes. */
  play(now, seconds, p) {
    const { mini, body: b, look: l, stood } = this, { shared: { body: made }, uniforms: u } = mini, stride = now / STEP
    Object.assign(b, body())
    Object.assign(l, look())
    stood.set(p.left, 0)
    stood.set(p.right, 3)
    this.gesture(now, b, p, made, stride)
    const own = mini.facing, facing = this.faces(b, own)
    this.wounds(now, b, p)
    this.beaten(now, b, p)
    const { death } = this
    if (death) {
      dying(death, (now - death.start) * death.speed, b, p, l)
      if (l.gone && !death.over) { death.over = true; death.onGone?.() }
    }

    const acting = this.busy ? 0 : 1
    this.arms(p, made, soft(seconds, SOON.arms[acting]))
    // It turns the short way round; a dance may ask for whole turns
    if (this.dance) this.turned += (facing - this.turned) * soft(seconds, SOON.turn[0])
    else this.turned = near(this.turned) + near(facing - this.turned) * soft(seconds, SOON.turn[acting])
    this.walk += (b.step * GAIT[made.gait].stride - this.walk) * soft(seconds, WALK)
    if (this.walk < 0.002) this.walk = 0
    this.place(b, stride, made, seconds)
    follow(this.pose, p, soft(seconds, SOON.joints[acting]))
    if (!GAIT[made.gait].stride) this.pose.legs[0] = this.pose.legs[1] = 0

    writePose(u, this.pose, made.joints)
    u.uBend.value += b.bend
    u.uTwist.value = b.twist + (mini.poise?.twist || 0)
    u.uSway.value = this.sway
    if (mini.hero && this.walk < 0.002) mini.feetApart()
    else u.uWalk.value.set(stride, this.walk)
    u.uCharge.value = b.charge
    u.uFlash.value = b.flash
    u.uTint.value.copy(mini.tint)
    if (this.glow && b.charge > 0) u.uTint.value.lerp(this.glow, Math.min(1, b.charge * 1.2))
    u.uDissolve.value = l.dissolve
    u.uReveal.value = l.reveal
    if (l.reveal < 1) { u.uBase.value = mini.feet.y; u.uHeight.value = mini.tall * Math.cos(LEAN) }
    if (death && l.tint) { u.uStone.value = l.stone; u.uStoneTint.value.set(...l.tint) }
    mini.show(!l.gone && l.dissolve < 0.98, l.dissolve < 0.4)
    if (this.busy) this.quiet = now
    return this.busy || now - this.quiet < QUIET
  }

  /** The one thing it is at. */
  gesture(now, b, p, made, stride) {
    const { act, back, land, dance } = this
    if (act) {
      const e = Math.max(0, now - act.start)
      const goes = act.style === 'melee' ? blow(act, e, b, p, made.joints, stride) : shot(act, e, b, p, made.joints)
      if (act.school) possess(act.school, e, b)
      if (act.onRelease && e >= act.release) { const letGo = act.onRelease; act.onRelease = null; letGo(e - act.release) }
      if (!goes) this.act = null
    } else if (back) {
      if (!answer(back, Math.max(0, now - back.start), b, p, made.joints)) this.back = null
    } else if (land) {
      if (!landing(land, now - land.start, b, p, this.look)) this.land = null
    } else if (dance) this.step(dance, now, b, p, stride)
  }

  /** A moment of a dance (holograms/dances.js), eased in from how it stood and back to it. */
  step(dance, now, b, p, stride) {
    const { def, start } = dance, e = Math.max(0, now - start)
    if (e >= def.ms) { this.dance = null; this.turned = near(this.turned); return }
    def.at(e / 1000, e / def.ms, p, b)
    b.own = 1 - ease(Math.min(1, e / 250, (def.ms - e) / 250)) // how much of its own way of facing is left
    if (b.step > 0.5) running(stride, p)
    for (; dance.fired < def.bursts.length && def.bursts[dance.fired][0] <= e; dance.fired++) dance.burst?.(def.bursts[dance.fired], def.look)
  }

  /** The way it has to face now. */
  faces(b, own) {
    if (this.dance) return near(own) * (b.own ?? 1) + b.yaw
    // On the floor they lie on their back, their face to who is watching; the last blow turns them on the way down
    if (b.tip && this.mini.hero) return own + near(DOWN * this.inward - (this.mini.shared.body.yaw || 0) - own) * Math.min(1, b.tip * 1.4)
    const to = this.act ? this.heading(b) : this.back?.face
    return to === undefined || !b.to ? own : own + near(to - own) * b.turn
  }

  /** Who runs looks where it is going. */
  heading(b) {
    const { act } = this
    if (!act.runs || b.to === 'target') return act.faces[b.to]
    if (b.to === 'home') this.leads(act)
    const { dx, dz } = act.runs(b.way), back = b.to === 'home' ? -1 : 1
    return this.facing(dx * back, dz * back)
  }

  /** On its way home it goes to where its base is now: its row may have closed or opened meanwhile. */
  leads(act) {
    const { x, z } = this.mini.now
    if (act.from.x === x && act.from.z === z) return
    act.from = { x, z }
    act.runs = act.path(act.from, act.at)
  }

  wounds(now, b, p) {
    this.hits = this.hits.filter(hit => now - hit.at < WOUND)
    for (const hit of this.hits) {
      const k = (now - hit.at) / WOUND
      if (k < 0) continue
      if (!hit.along) hit.along = this.along
      this.along = hit.along
      if (!hit.felt) { hit.felt = true; if (!hit.heal) this.mini.breath?.spends(EFFORT.hit * (1 + hit.force)) }
      // From the front it is thrown on its back; from behind, on its face
      const way = this.turned + (this.mini.shared.body.yaw || 0), x = Math.sin(way), z = Math.cos(way), { along } = hit
      wound({ ...hit, front: -(x * along.x + z * along.z), aside: x * along.z - z * along.x, big: this.mini.hero }, k, b, p)
    }
  }

  /** Off balance, on the floor, or on the way up. */
  beaten(now, b, p) {
    const { breath } = this.mini
    if (this.reel) {
      if (now >= this.reel.at) breath.beaten = this.reel.level
      if (!reel(this.reel.level, now - this.reel.at, b, p)) this.reel = null
    }
    if (this.fall) {
      const { at, up } = this.fall
      if (now >= at && up === null) breath.beaten = 3
      this.laid = floored(now - at, up === null ? null : Math.max(0, now - up), b, p)
      if (!this.laid && now > at) this.fall = null
    } else if (this.risen) { // in a hurry
      const k = (now - this.risen.at) / 220
      this.laid = k < 1 ? this.risen.from * (1 - ease(k)) : 0
      b.tip = 1.5 * this.laid
      if (k >= 1) this.risen = null
    }
  }

  /** Where it is, how it squashes, and its top late behind it, on a spring. */
  place(b, stride, made, seconds) {
    const { mini, act, back, along } = this, { now, lean } = mini, s = mini.scale * now.grow
    let x = b.x * s, z = 0
    const goes = act || back
    if (goes && b.way > 0) {
      const at = act?.runs ? act.runs(b.way) : { x: lerp(now.x, goes.at.x, b.way), z: lerp(now.z, goes.at.z, b.way) }
      x += at.x - now.x
      z += at.z - now.z
    } else if (act && b.to !== 'home') { x += act.from.x - now.x; z += act.from.z - now.z }
    x += along.x * b.push; z += along.z * b.push
    // Who lies on the floor lies across the middle of their place
    const lies = this.laid > 0 && b.tip ? this.laid : 0, falls = lies ? { x: -this.inward, z: 0 } : along
    x += this.inward * lies * mini.shared.body.height * s * 0.45
    const before = this.across ?? x
    this.across = x
    this.off = {
      x: x + b.shake * s, z,
      y: (b.hop + (this.walk < 0.002 ? mini.lifted || 0 : 0) - strideDrop(made.hip, stride, this.walk)) * s - (act?.style === 'melee' ? mini.ground * ease(b.way * 6) : 0), // it runs, and strikes, on the floor
    }
    lean.position.set(this.off.x, this.off.y, this.off.z)
    lean.scale.set(s * b.sx, s * b.sy, s * b.sx)
    if (b.tip) lean.quaternion.setFromAxisAngle(new THREE.Vector3(falls.z, 0, -falls.x), b.tip).multiply(new THREE.Quaternion().setFromAxisAngle(AXIS, -mini.leans))
    else lean.rotation.set(-mini.leans, 0, 0)
    mini.yaw.rotation.y = this.turned
    // (its spring is worked out in steps of a sixtieth of a second, whatever the frames)
    const steps = Math.max(1, Math.min(4, Math.round(seconds * 60))), pull = Math.max(-0.12, Math.min(0.12, (-(x - before) / s / steps) * 2.2))
    for (let i = 0; i < steps; i++) { this.lag += (pull - this.sway) * 0.18 - this.lag * 0.22; this.sway += this.lag }
  }

  /** Its arms rest round what they hold: a gesture that moves one far takes it over, as much as it is free to go. */
  arms(p, made, k) {
    const { uniforms: u } = this.mini
    for (const [i, side] of ['left', 'right'].entries()) {
      const arm = p[side], rest = i ? this.mini.rests.r : this.mini.rests.l
      const far = Math.max(...arm.map((v, j) => Math.abs(v - this.stood[i * 3 + j])))
      this.take[i] += (Math.min(1, far / TAKE) - this.take[i]) * k
      const keep = 1 - this.take[i] * made.joints[side]
      ;(i ? u.uRestR : u.uRestL).value.set(rest[0] * keep, rest[1] * keep, rest[2] * keep)
    }
  }

  /** The light it gathers is of that school. */
  colour(school) { this.glow = SCHOOLS[school] ? new THREE.Color(SCHOOLS[school].color) : null }
}
