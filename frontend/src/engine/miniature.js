/*
 * The units and the heroes as solid miniatures: the figures of holograms/model (the same meshes, art
 * and joints), standing on the bases of the scene, lit by its light, with their own shadow on the
 * floor. Each card's mesh is made once and shared by every unit of it.
 */
import * as THREE from 'three'
import { GAIT, restPose, standing, writePose } from '../holograms/body.js'
import { modelGeometry, modelTextures, modelUniforms, sceneMaterial, shadowMaterial, skinTexture } from '../holograms/model/material.js'
import { downUniforms, restFor, writeDown } from '../holograms/model/pose.js'
import { artImage } from '../holograms/model/sculpt.js'
import { themeOf } from '../holograms/themes.js'
import { LEAN, LIFT, ALTAR } from './layout.js'
import { LIGHT, SHADOW } from './light.js'

/* Which way each one faces: the armies turned toward each other, their faces still to the player */
const FACING = { mine: 0.5, theirs: -0.38, hero: 0.28 }
/* The looks that live in the figure itself (the same numbers as the shader's uMode) */
const MODE = { snow: 1, void: 2, coins: 3, embers: 4, smoke: 5, flames: 6, rays: 7, stars: 8, leaves: 9 }
const OUTLINE = 1.45 // CSS px
const SHADE = [0.02, 0.016, 0.03, 0.5]

const hash = (text) => { let h = 7; for (const c of String(text)) h = (h * 31 + c.charCodeAt(0)) % 9973; return h / 9973 }

/** The meshes and textures of the figures, by card and cut. */
export class Figures {
  constructor(models) {
    this.models = models // { specOf, buildBody, texturePixels, ROSTER }
    this.made = new Map()
    this.textures = modelTextures(models.texturePixels())
  }

  /** fine: the closer cut (heroes). */
  of(card, fine = false) {
    const spec = this.models.specOf(card)
    const id = `${spec}|${fine ? 0 : 1}`
    let shared = this.made.get(id)
    if (!shared) {
      const body = this.models.buildBody(spec, fine ? 0 : 1)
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
    this.shared = figures.of(unit.card, this.hero && budget.fine)
    this.shared.users++
    const { body, spec } = this.shared
    const theme = themeOf(unit)
    this.theme = theme
    const gait = GAIT[body.gait]
    this.uniforms = modelUniforms({
      uTint: { value: new THREE.Color(theme.tint) }, uAlpha: { value: 1 }, uFlash: { value: 0 }, uCharge: { value: 0 }, uTime: { value: 0 },
      uScan: { value: 1 }, uReveal: { value: 1 }, uDissolve: { value: 0 }, uBase: { value: 0 }, uHeight: { value: 10 }, uMode: { value: MODE[theme.particles] || 0 },
      uBend: { value: 0 }, uTwist: { value: 0 }, uSway: { value: 0 }, uBreath: { value: 0 }, uExtrude: { value: 1 }, uTop: { value: body.height },
      uHip: { value: body.hip }, uDrift: { value: this.phase }, uLimp: { value: gait.sway }, uWag: { value: gait.wag },
      uArmL: { value: new THREE.Vector3() }, uArmR: { value: new THREE.Vector3() }, uLegs: { value: new THREE.Vector2() },
      uWalk: { value: new THREE.Vector2() }, uPose: { value: new THREE.Vector4() }, uOutline: { value: OUTLINE },
      uQuiet: { value: this.hero ? 0.55 : 0.4 }, uPxAtOne: pixel, uShadowDir: { value: new THREE.Vector3(...SHADOW) }, uShadowFloor: { value: 0.006 }, uShade: { value: new THREE.Vector4(...SHADE) },
      ...downUniforms(), ...light,
    }, figures.textures, body, this.shared.skin, theme.ring)
    const knee = unit.side === 'mine' ? -1 : 1
    this.rest = this.hero ? null : (this.shared.rests[knee] ||= restFor(figures.models.ROSTER?.[spec], body, knee))
    this.down = 0
    this.pose = restPose()

    this.root = new THREE.Group() // where it stands
    this.lean = new THREE.Group()
    this.lean.rotation.x = -LEAN
    this.yaw = new THREE.Group()
    this.yaw.rotation.y = this.hero ? FACING.hero : FACING[unit.side]
    const mesh = new THREE.Mesh(this.shared.geometry, sceneMaterial(this.uniforms, LIGHT))
    mesh.rotation.y = body.yaw || 0
    mesh.frustumCulled = false
    mesh.renderOrder = 5
    this.mesh = mesh
    this.yaw.add(mesh)
    this.lean.add(this.yaw)
    this.root.add(this.lean)
    if (budget.shapes) {
      const shadow = new THREE.Mesh(this.shared.geometry, shadowMaterial(this.uniforms, {
        stencilWrite: true, stencilFunc: THREE.EqualStencilFunc, stencilRef: 0, stencilZPass: THREE.IncrementStencilOp,
      }))
      shadow.rotation.y = mesh.rotation.y
      shadow.frustumCulled = false
      shadow.renderOrder = 3
      this.shadow = shadow
      this.yaw.add(shadow)
    }
  }

  /** The state of the match changed: whether it stands or is on its knee. */
  set(unit) {
    this.unit = unit
    this.down = unit.kneels && !this.hero ? 1 : 0
  }

  /** Puts it in its place. at: { x, y, z } on the floor. */
  stand(at, scale) {
    this.root.position.set(at.x, this.hero ? ALTAR.height : LIFT, at.z)
    this.lean.scale.setScalar(scale)
  }

  /** The pose of this moment: it breathes and shifts its weight, or rests on its knee. time in seconds. */
  update(time, still) {
    const t = still ? 0 : time, { uniforms: u, phase: ph } = this
    u.uTime.value = time
    u.uDrift.value = still ? ph : t * 1.7 + ph
    u.uBreath.value = still ? 0 : 0.018 * Math.sin(t * 2.1 + ph)
    u.uBend.value = still ? 0 : Math.sin(t * 1.3 + ph) * 0.02
    writePose(u, standing(t, ph, this.pose), this.shared.body.joints)
    if (!this.rest) return
    writeDown(u, this.rest, this.down, still ? {} : { rise: 0.007 * Math.sin(t * 2.1 + ph), lean: 0.02 * Math.sin(t * 0.53 + ph * 2) })
  }

  dispose() {
    this.root.removeFromParent()
    this.mesh.material.dispose()
    this.shadow?.material.dispose()
    this.shared.users--
  }
}
