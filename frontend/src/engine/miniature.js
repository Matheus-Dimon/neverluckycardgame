/*
 * The units and the heroes as solid miniatures: the figures of holograms/model (the same meshes, art
 * and joints), standing on the bases of the scene, lit by its light, with their own shadow on the
 * floor. Each card's mesh is made once and shared by every unit of it. What the player has to know of
 * one shows on it: it kneels when it is done, rises off the floor when it is the one acting, wears a
 * thick bright outline when it can be chosen, steps back when it cannot, turns to ice when it is frozen.
 */
import * as THREE from 'three'
import { GAIT, restPose, standing, strideDrop, writePose } from '../holograms/body.js'
import { HOLD } from '../holograms/model/gear.js'
import { modeOf, modelGeometry, modelTextures, modelUniforms, sceneMaterial, shadowMaterial, skinTexture } from '../holograms/model/material.js'
import { downUniforms, restFor, writeDown } from '../holograms/model/pose.js'
import { artImage } from '../holograms/model/sculpt.js'
import { themeOf } from '../holograms/themes.js'
import { lightOf, shieldOf, weaponOf } from '../holograms/weapons.js'
import { Actor } from './actors.js'
import { Breath, unitBreath, unitRise } from './breath.js'
import { LEAN, LIFT } from './layout.js'
import { LIGHT, SHADOW } from './light.js'
import { STAFF_MADE, UPRIGHT, madeAt, armsOf, carried, draw, handAt, leadOf, loopOf, stanceOf, tire, wait, waiting } from './stances.js'
import { CALM, feel, windAt } from './wind.js'

/* Which way each one faces, on its feet and on its knee: each army looks at the other, a little aside so that its shape is read; my hero, at the left of my rows, toward the rival's, who faces whoever is playing */
const FACING = { mine: Math.PI - 0.38, theirs: -0.38, hero: { mine: Math.PI - 1.08, theirs: -0.42 } }
const SHADE = [0.02, 0.016, 0.03, 0.5]
/* The outline: its width in CSS px and, but for the drawing's own dark line, its colour */
const LINE = { plain: [1.45], over: [2.2, '#ffe6ac'], acts: [2.3, '#fff1cd'], target: [2.1, '#ee4b33'], aimed: [3, '#ffa27c'], helped: [2.1, '#f2c14e'], chosen: [3, '#fff0b8'], picked: [2.8, '#ff6a4a'], refused: [1.8, '#8d8478'], victim: [2, '#d9574a'] }
const RISEN = 0.17 // how high the one acting is off the floor
const BIGGER = 1.045 // who the pointer is on
const BACK = 0.62 // how far back steps who cannot be chosen now
const ICE = { stone: 0.6, tint: [0.78, 1.08, 1.42] }
const SOON = 0.075 // seconds: how soon it is most of the way to where it goes
const KNEEL = 0.11, RISE = 0.045 // to its knee, and up from it when it has to act
const SUNK = -0.16 // how far under the floor the base of who comes in, or has left, is
const NEAR = 0.0015 // too little to be seen
const POISE = 0.07 // seconds: how soon a hero is back on guard, whatever they were at
const SPLIT = Math.PI / 2 // the phase of a stride with a foot in front and the other behind
const HERE = { x: 0, y: 0, z: 0 }
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0)

const lineOf = ({ aim, picked, selected, side }, over, victim) => (
  picked ? LINE.picked : aim === 'target' ? (side === 'mine' ? (over ? LINE.chosen : LINE.helped) : over ? LINE.aimed : LINE.target) : selected ? LINE.acts : victim ? LINE.victim : aim === 'barred' ? (over ? LINE.refused : LINE.plain) : over ? LINE.over : LINE.plain
)

/** Where the mouth of a figure is, as it was made: [height, how far to the front]. */
function lipsOf({ position, data, surface, neck }) {
  const high = neck + 0.05
  let front = 0.08
  for (let v = 0; v < surface; v++) {
    if (Math.round(data[v * 4]) === 1 && Math.abs(position[v * 3 + 1] - high) < 0.04 && Math.abs(position[v * 3]) < 0.06) front = Math.max(front, position[v * 3 + 2])
  }
  return [high, front]
}

const clamp = (v, least, most) => Math.max(least, Math.min(most, v))
const hash = (text) => { let h = 7; for (const c of String(text)) h = (h * 31 + c.charCodeAt(0)) % 9973; return h / 9973 }

/** The meshes and textures of the figures, by card and cut. */
export class Figures {
  constructor(models) {
    this.models = models // { specOf, buildBody, texturePixels, ROSTER }
    this.made = new Map()
    this.textures = modelTextures(models.texturePixels())
  }

  /** fine: the closer cut (heroes); arms: what it carries to the field over what its portrait shows (holograms/weapons.js). */
  of(card, fine = false, arms = null) {
    const spec = this.models.specOf(card)
    const id = `${spec}|${fine ? 0 : 1}|${arms ? arms.key || 'arms' : ''}`
    let shared = this.made.get(id)
    if (!shared) {
      const body = this.models.buildBody(spec, fine ? 0 : 1, arms)
      shared = { id, spec, body, geometry: modelGeometry(body), skin: skinTexture(body.skin), rests: {}, users: 0 }
      this.made.set(id, shared)
    }
    return shared
  }

  /** Its picture, once decoded (a sculpted figure shows flat colours until then). */
  picture(shared) { return shared.body.art ? artImage(shared.body.art)?.decode().catch(() => {}) : null }

  /** Leaves on the GPU only what somebody on the field wears, and a few more. */
  trim(keep = 40) {
    if (this.made.size <= keep) return
    for (const [id, shared] of this.made) {
      if (shared.users > 0) continue
      this.drop(shared)
      this.made.delete(id)
      if (this.made.size <= keep) return
    }
  }

  drop(shared) { shared.geometry.dispose(); shared.skin.dispose() }
  dispose() {
    for (const shared of this.made.values()) this.drop(shared)
    this.made.clear()
    for (const texture of Object.values(this.textures)) texture.dispose()
  }
}

/** One figure standing in the scene. unit: see field.js. */
export class Miniature {
  constructor(figures, unit, { light, pixel, budget }) {
    this.unit = unit
    this.key = unit.id
    this.phase = hash(unit.id) * 10
    this.hero = !!unit.hero
    this.shared = figures.of(unit.card, this.hero && budget.fine, this.hero ? armsOf(unit.card, unit.weapon, unit.skin) : null)
    this.shared.users++
    const { body, spec } = this.shared
    const theme = themeOf(unit)
    this.theme = theme
    this.facing = (this.hero ? FACING.hero : FACING)[unit.side] - (unit.side === 'mine' ? body.yaw || 0 : 0) // (one made turned aside too)
    this.ground = this.hero ? 0 : LIFT // how high it stands: a hero on the floor itself
    if (this.hero) {
      this.weapon = weaponOf(unit.card, unit.weapon) // the giant one, if they wear it
      this.lit = lightOf(unit.card, unit.weapon, unit.skin) // that one, or the bow of their skin: what the air lives round
      this.shield = shieldOf(unit.card, unit.weapon, unit.skin) // the one that gives light, if theirs does
      this.stance = stanceOf(unit.card, unit.weapon)
      this.poise = wait(this.stance, 0) // how they are now, and how they are asked to be
      this.asked = waiting()
      this.waited = unit.side === 'mine' ? 0 : loopOf(this.stance) * 0.45 // seconds into their loop: the two never do the same at once
      this.lifted = 0
      this.breath = new Breath(unit.card, unit.id)
      this.puff = { at: new THREE.Vector3(), way: new THREE.Vector3() } // (mouth)
    }
    this.tint = new THREE.Color(theme.tint)
    this.actor = null // while it has something to do (actors.js)
    const gait = GAIT[body.gait]
    this.uniforms = modelUniforms({
      uTint: { value: this.tint.clone() }, uAlpha: { value: 1 }, uFlash: { value: 0 }, uCharge: { value: 0 }, uTime: { value: 0 },
      uScan: { value: 1 }, uReveal: { value: 1 }, uDissolve: { value: 0 }, uBase: { value: 0 }, uHeight: { value: 10 }, uMode: { value: modeOf(theme.particles, this.hero) },
      uBend: { value: 0 }, uTwist: { value: 0 }, uSway: { value: 0 }, uBreath: { value: 0 }, uChest: { value: new THREE.Vector4() }, uWind: { value: new THREE.Vector4() }, uExtrude: { value: 1 }, uTop: { value: body.height },
      uHip: { value: body.hip }, uDrift: { value: this.phase }, uLimp: { value: gait.sway }, uWag: { value: gait.wag },
      uArmL: { value: new THREE.Vector3() }, uArmR: { value: new THREE.Vector3() }, uLegs: { value: new THREE.Vector2() },
      uWalk: { value: new THREE.Vector2() }, uPose: { value: new THREE.Vector4() }, uOutline: { value: LINE.plain[0] }, uInk: { value: new THREE.Vector4() }, uDim: { value: 0 },
      uQuiet: { value: this.hero ? theme.loud || 0.55 : 0.4 }, uPxAtOne: pixel, uShadowDir: { value: new THREE.Vector3(...SHADOW) }, uShadowFloor: { value: this.hero ? 0.012 : 0.006 }, uShade: { value: new THREE.Vector4(...SHADE) },
      ...downUniforms(), ...light,
    }, figures.textures, body, this.shared.skin, theme.ring)
    const knee = unit.side === 'mine' ? -1 : 1
    this.rest = this.hero ? null : (this.shared.rests[knee] ||= restFor(figures.models.ROSTER?.[spec], body, knee))
    this.pose = restPose()
    // Where it is now and where it goes: its place, how high off the floor, how big, how far down on its knee, how far back
    this.now = { x: 0, z: 0, lift: 0, grow: 1, down: 0, dim: 0 }
    this.goal = { ...this.now }
    this.placed = false
    this.colour = new THREE.Color()

    this.root = new THREE.Group() // where it stands
    this.leans = LEAN // how far back, for a camera that looks from high up
    this.lean = new THREE.Group()
    this.lean.rotation.x = -LEAN
    this.yaw = new THREE.Group()
    this.yaw.rotation.y = this.facing
    const mesh = new THREE.Mesh(this.shared.geometry, sceneMaterial(this.uniforms, LIGHT))
    mesh.rotation.y = body.yaw || 0
    mesh.frustumCulled = false
    mesh.renderOrder = 5
    this.mesh = mesh
    this.yaw.add(mesh)
    this.lean.add(this.yaw)
    this.root.add(this.lean)
    const shadow = new THREE.Mesh(this.shared.geometry, shadowMaterial(this.uniforms, {
      stencilWrite: true, stencilFunc: THREE.EqualStencilFunc, stencilRef: 0, stencilZPass: THREE.IncrementStencilOp,
    }))
    shadow.rotation.y = mesh.rotation.y
    shadow.scale.x = mesh.scale.x
    shadow.frustumCulled = false
    shadow.renderOrder = 3
    this.shadow = shadow
    this.yaw.add(shadow)
    this.setLevel(budget)
  }

  setLevel(budget) { this.shades = budget.shapes; this.show(this.mesh.visible, this.shadow.visible || this.mesh.visible) }

  /** Whether it is seen, and its shadow with it. */
  show(figure, shadow = figure) { this.mesh.visible = figure; this.shadow.visible = shadow && this.shades }

  /** What it is doing, for who tells it to do something more. now: ms. */
  acts(now) { return (this.actor ||= new Actor(this, now)) }

  /** It has nothing else to do: it stands in its place as the match says. */
  settle() {
    const { uniforms: u, shared: { body } } = this
    this.actor = null
    this.lean.position.set(0, 0, 0)
    this.lean.rotation.set(-this.leans, 0, 0)
    this.yaw.rotation.y = this.facing
    for (const name of ['uTwist', 'uSway', 'uCharge', 'uFlash', 'uDissolve']) u[name].value = 0
    u.uReveal.value = 1
    u.uWalk.value.set(0, 0)
    u.uTint.value.copy(this.tint)
    u.uRestL.value.set(...this.rests.l)
    u.uRestR.value.set(...this.rests.r)
    this.show(true)
    this.ice()
    this.put()
  }

  /** The state of the match changed, or what the pointer is on: over, it; victim, one whose last words would hit it. */
  set(unit, over = false, victim = false) {
    this.unit = unit
    if (this.hero) this.breath.health = unit.health ?? 1
    const { goal, uniforms: u } = this
    goal.down = this.kneels ? 1 : 0
    goal.lift = unit.sinks ? SUNK : unit.selected && !this.hero ? RISEN : 0
    goal.dim = unit.aim === 'barred' ? BACK : 0
    goal.grow = over && unit.aim !== 'barred' ? BIGGER : 1
    const [width, color] = lineOf(unit, over, victim)
    u.uOutline.value = width
    if (color) this.colour.set(color)
    u.uInk.value.set(this.colour.r, this.colour.g, this.colour.b, color ? 1 : 0)
    if (!this.actor?.death) this.ice()
  }

  ice() {
    this.uniforms.uStone.value = this.unit.frozen ? ICE.stone : 0
    this.uniforms.uStoneTint.value.set(...ICE.tint)
  }

  /** Its place, { x, z }: the first time it is there at once, its base coming up out of the floor if it `rises`, and then it goes. */
  stand(at, scale, rises = false) {
    this.scale = scale
    this.goal.x = at.x
    this.goal.z = at.z
    if (!this.placed) { Object.assign(this.now, this.goal, rises ? { lift: SUNK } : null); this.placed = true }
    this.put()
  }

  put() {
    const { x, z, lift, grow } = this.now
    this.root.position.set(x, this.ground + lift, z)
    if (!this.actor) this.lean.scale.setScalar(this.scale * grow)
    this.uniforms.uDim.value = this.now.dim
  }

  /** Whether it has to be on its knee now: it has struck, and is not doing anything else. */
  get kneels() { return !!this.unit.kneels && !this.hero && !this.actor?.up }

  /** Where its feet are. */
  get feet() {
    const { x, z, lift } = this.now, off = this.actor?.off || HERE
    return { x: x + off.x, y: this.ground + lift + off.y, z: z + off.z }
  }

  /** Where a point of its body, as it was made, is in the hall (its matrices are of the last frame). */
  point(x, y, z) { const at = this.mesh.localToWorld(new THREE.Vector3(x, y, z)); return { x: at.x, y: at.y, z: at.z } }

  /** How far up it reaches from its feet, in the world: less when it is on its knee. */
  get tall() { return this.shared.body.height * this.scale * this.now.grow * (1 - 0.24 * this.now.down) }

  get moving() { return Object.keys(this.goal).some(key => this.now[key] !== this.goal[key]) }

  /** Nearer to where it goes; at once: no moving about (reduced motion). Returns whether it moved. */
  go(seconds, atOnce) {
    const { now, goal, actor } = this
    if (!actor?.death) goal.down = this.kneels ? 1 : 0 // (it dies as it was)
    if (!this.moving) return false
    for (const key of Object.keys(goal)) {
      const left = goal[key] - now[key]
      now[key] = atOnce || Math.abs(left) < NEAR ? goal[key] : now[key] + left * (1 - Math.exp(-Math.min(0.1, seconds) / (key === 'down' ? (actor?.up ? RISE : KNEEL) : SOON)))
    }
    this.put()
    return true
  }

  /**
   * The pose of this moment: it breathes and shifts its weight, or rests on its knee, or does what it is doing. time and
   * seconds (since the last one) in seconds, now in ms; breath: how deeply a hero breathes, however still the rest is (budget.js).
   */
  update(time, still, now = 0, seconds = 0, breath = still ? 0 : 1) {
    if (this.unit.frozen) still = true // the ice holds it
    const t = still ? 0 : time, { uniforms: u, phase: ph } = this
    u.uTime.value = time
    u.uLive.value = still ? 0 : 1
    u.uDrift.value = still ? ph : t * 1.7 + ph
    if (this.hero) this.guard(seconds, still, breath)
    else {
      const late = still ? null : unitRise(unitBreath(this.unit.card, ph, t), u.uChest.value)
      if (still) u.uChest.value.set(0, 0, 0, 0)
      u.uBend.value = still ? 0 : Math.sin(t * 0.57 + ph) * 0.012 + late.bend
      standing(t, ph, this.pose, late?.arms)
      if (late) this.pose.nod += late.nod
    }
    // The one wind of the hall, as it reaches it here and now
    feel(u.uWind.value, this.yaw.rotation.y + this.mesh.rotation.y, still ? CALM : windAt(time, this.now.x, this.now.z), still ? ph : time)
    const { actor } = this
    if (!actor || !actor.play(now, seconds, this.pose)) {
      if (actor) this.settle()
      writePose(u, this.pose, this.shared.body.joints)
      if (this.hero) this.poised()
    }
    if (!this.rest) return
    const jolt = this.actor?.body.jolt || 0
    writeDown(u, this.rest, this.now.down, still ? { jolt } : { rise: 0.007 * Math.sin(t * 2.1 + ph), lean: 0.02 * Math.sin(t * 0.53 + ph * 2), jolt })
  }

  /* ── A hero on guard (stances.js) ── */

  /** How its arms rest: what it was made holding, or a hero's guard of this moment. */
  get rests() { return this.hero ? this.poise : this.shared.body.rest }

  /**
   * Their loop goes on while they have nothing to do and the strength for it; anything the match asks of them begins from
   * the guard. Under it they breathe (breath.js): the more tired, the harder, and the lower that guard has come.
   */
  guard(seconds, still, much) {
    const { actor, asked, breath, poise, pose, uniforms: u, shared: { body } } = this, busy = !!actor?.busy
    breath.step(seconds, much, busy, !!actor?.death)
    this.waited = still || busy || breath.tired ? 0 : this.waited + Math.min(0.1, seconds)
    tire(this.stance, wait(this.stance, this.waited, asked), breath.sag * breath.free)
    if (busy) {
      asked.orb = asked.bolt = 0
      if (actor.fall || actor.risen || actor.dance || actor.death) asked.bend = asked.twist = asked.split = asked.dip = asked.nod = 0
      else if (actor.runs) asked.split = 0
    }
    draw(poise, asked, still && !busy ? 1 : 1 - Math.exp(-Math.min(0.1, seconds) / POISE))
    breath.stand(pose)
    breath.rise(u.uChest.value)
    pose.dip += poise.dip
    pose.nod += poise.nod
    u.uBend.value = poise.bend + breath.bend
    u.uDrawn.value = poise.drawn
    this.split = poise.split * GAIT[body.gait].stride
    this.lifted = poise.hop - strideDrop(body.hip, SPLIT, this.split) // the feet stay on the floor, one in front of the other
  }

  /** What the guard writes when nobody else does. */
  poised() {
    const { uniforms: u, poise, rests } = this
    u.uTwist.value = poise.twist
    u.uRestL.value.set(...rests.l)
    u.uRestR.value.set(...rests.r)
    this.feetApart()
    this.lean.position.y = this.lifted * this.scale * this.now.grow
  }

  feetApart() { this.uniforms.uWalk.value.set(SPLIT * leadOf(this.stance), this.split) }

  /** The magic a hero is trying: { hand, orb, staff, bolt }, the places in the hall and how much there is in each. */
  get magic() {
    const { poise, stance, shared: { body } } = this, { orb, bolt } = poise
    if (orb < 0.02 && bolt < 0.02) return { hand: HERE, orb: 0, staff: HERE, bolt: 0 }
    const arms = [this.arm(-1), this.arm(1)]
    const l = handAt(body.shoulder, -1, arms[0]), r = handAt(body.shoulder, 1, arms[1])
    let near = [l[0], l[1] + 0.09, l[2] + 0.04], far = r
    if (UPRIGHT.has(stance)) {
      // The end of the staff, which turns with the forearm
      const made = madeAt(stance), { weapon } = this, long = weapon && Math.hypot(...weapon.way)
      const up = carried(weapon ? weapon.way.map(v => v * weapon.hub / long) : [0, STAFF_MADE.top - handAt(body.shoulder, 1, made)[1], 0], 1, arms[1], made)
      far = r.map((v, i) => v + up[i])
    } else near = [(l[0] + r[0]) / 2, (l[1] + r[1]) / 2 + 0.05, (l[2] + r[2]) / 2 + 0.07]
    return { hand: this.held(near), orb, staff: this.held(far), bolt }
  }

  /** The angles of an arm as it is drawn now, side -1 the left one, 1 the right one. */
  arm(side) {
    const { uRestL, uRestR, uArmL, uArmR } = this.uniforms, rest = (side < 0 ? uRestL : uRestR).value, more = (side < 0 ? uArmL : uArmR).value
    return [clamp(rest.x + more.x, -1.2, 2.9), clamp(rest.y + more.y, -0.6, 2.5), clamp(rest.z + more.z, 0, 2.5)] // (as material.js)
  }

  /** Where a point of what hangs from the shoulders is in the hall: the trunk bends and turns over the hips, and it goes along (material.js). */
  held([x, y, z]) {
    const { uniforms: u, shared: { body } } = this, h = (body.shoulder[1] - body.hip) / Math.max(body.height - body.hip, 0.1), b = u.uBend.value * h, w = u.uTwist.value * h
    const up = y - u.uPose.value.y + u.uChest.value.y - body.hip, y1 = up * Math.cos(b) - z * Math.sin(b), z1 = up * Math.sin(b) + z * Math.cos(b)
    return this.point(x * Math.cos(w) + z1 * Math.sin(w), body.hip + y1, -x * Math.sin(w) + z1 * Math.cos(w))
  }

  /** Where the weapon that gives light is as it is drawn now, in the hall: { from, to, hub } (weapons.js, lightOf); null: theirs gives none. */
  get blade() {
    const { lit: weapon, shared: { body } } = this
    if (!weapon) return null
    const { side, way } = weapon, arm = this.arm(side), hand = handAt(body.shoulder, side, arm), long = Math.hypot(...way)
    const u = carried([side * way[0] / long, way[1] / long, way[2] / long], side, arm, UPRIGHT.has(weapon.kind) ? madeAt(weapon.kind) : HOLD[weapon.kind === 'bow' ? 'bow' : 'sword'].angles)
    const at = (k) => this.held(hand.map((v, i) => v + u[i] * k))
    return { from: at(weapon.from), to: at(weapon.to), hub: at(weapon.hub) }
  }

  /** Where their shield is as it is drawn now, in the hall: its two ends and its middle, { from, to, hub } (bulwark.js); null: it gives no light. */
  get guarded() {
    if (!this.shield) return null
    const arm = this.arm(-1), hand = handAt(this.shared.body.shoulder, -1, arm)
    const at = (up) => { const on = carried([-0.045, 0.02 + up, 0.1], -1, arm, HOLD.shield.angles); return this.held(hand.map((v, i) => v + on[i])) }
    return { from: at(-0.24), to: at(0.24), hub: at(0) }
  }

  /** Where what they breathe out leaves them, and which way it goes, as they are drawn now: { at, way }, always the same two. */
  get mouth() {
    const { puff: { at, way }, uniforms: u, shared, mesh } = this, { body } = shared, [high, front] = shared.lips ||= lipsOf(body)
    const nod = u.uPose.value.w, h = (body.neck - body.hip) / Math.max(body.height - body.hip, 0.1)
    // The head nods over the neck; the trunk, which carries it, bends and turns over the hips (material.js)
    at.set(0, high - body.neck, front).applyAxisAngle(X, nod)
    at.y += body.neck - u.uPose.value.y + u.uChest.value.z - body.hip
    at.applyAxisAngle(X, u.uBend.value * h).applyAxisAngle(Y, u.uTwist.value * h)
    at.y += body.hip
    mesh.localToWorld(at)
    way.set(0, -0.2, 1).applyAxisAngle(X, nod + u.uBend.value * h).applyAxisAngle(Y, u.uTwist.value * h).transformDirection(mesh.matrixWorld)
    return this.puff
  }

  dispose() {
    this.root.removeFromParent()
    this.mesh.material.dispose()
    this.shadow.material.dispose()
    this.shared.users--
  }
}
