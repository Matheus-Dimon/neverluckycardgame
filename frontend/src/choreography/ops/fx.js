import { arc, debris, embers, flash, glare, inflow, light, lightning, mark, pillar, rand, ring, scaleOf, shafts, slit, smoke, sparks, TAU, rich } from '../../vfx/kit.js'
import { vfx } from '../../vfx/target.js'
import { WONDERS } from '../../vfx/wonders.js'
import { combatFX } from '../../vfx/combat.js'
import { reducedMotion } from '../../utils/heroMotion.js'

/*
 * What the archetypes and the schools draw over the legacy contact.
 * Every op reads its numbers from the entry: params given as [light, medium, heavy] follow the
 * damage (1 to 3, 4 to 6, 7 or more), and its duration is the entry's. They draw and return nothing:
 * the particles live on their own clock, so a failing one takes nothing else with it.
 */

/** 0, 1 or 2: how hard the blow is. */
export const tierOf = (damage = 0) => (damage >= 7 ? 2 : damage >= 4 ? 1 : 0)
/** A param, for this blow: [light, medium, heavy] or one number. */
const at = (value, scene) => (Array.isArray(value) ? value[tierOf(scene.damage)] : value)
const sec = (ms) => (ms || 0) / 1000

/** The palette of a school, for what the kit draws. */
export const RAMP = { fire: 'fire', ice: 'ice', lightning: 'bolt', holy: 'holy', shadow: 'shadow', nature: 'leaf', arcane: 'arcane', poison: 'poison', web: 'bone', physical: 'metal' }
const rampOf = (name, scene) => (name === 'school' ? RAMP[scene.school] || 'metal' : name || RAMP[scene.school] || 'metal')

/** Where each target is hit (the figure on it, when there is one), and how big it is. */
const targets = (scene) => (scene.ends?.length ? scene.ends : [{ at: scene.to, h: scene.to?.h || 100 }]).map(end => ({ x: end.at.x, y: end.at.y, h: end.h || 100, s: scaleOf(end.h) }))
const source = (scene) => ({ ...(scene.hand || scene.from), s: scaleOf(scene.from?.h) })
/* Each target, and whoever acts: what is drawn there is about them (see about in vfx/target.js) */
const over = (scene, draw) => { for (const t of targets(scene)) vfx.about(t.x, t.y, () => draw(t)) }
const hand = (scene, draw) => { const from = source(scene); vfx.about(from.x, from.y, () => draw(from)) }

/* ── the archetypes ─────────────────────────────────────────── */

/** A bright arc through the target, against the way of the blow. */
function slashArc({ params: p }, scene) {
  over(scene, (t) => {
    arc(t.x, t.y, t.s, scene.angle + Math.PI / 2, { ramp: 'metal', radius: at(p.radius, scene), width: at(p.width, scene), sweepTime: sec(p.sweepMs), life: sec(p.lifeMs), side: scene.from.x <= t.x ? 1 : -1 })
  })
}

/** The cut closes on the target: a straight line across it, along the arc's chord. */
function slashSeal({ params: p }, scene) {
  if (!rich()) return
  over(scene, (t) => {
    const half = (t.h * at(p.length, scene)) / 2, a = scene.angle + Math.PI / 2 + 0.5
    slit(t.x - Math.cos(a) * half, t.y - Math.sin(a) * half, t.x + Math.cos(a) * half, t.y + Math.sin(a) * half, t.s, { ramp: 'steel', width: 6, drawTime: sec(p.drawMs), life: sec(p.lifeMs) })
  })
}

/** The shadow of the card that falls grows under the target. */
function crushShadow(entry, scene) {
  over(scene, (t) => {
    vfx.emit('ground', { x: t.x, y: t.y + t.h * 0.32, sprite: 'glow', ramp: 'soot', size: at(entry.params.size, scene) * 0.4 * t.s, end: at(entry.params.size, scene) * t.s, life: sec(entry.dur) + 0.08, alpha: 0.7, aspect: -0.45, add: 0, u0: 0.4, u1: 0.9, fade: 0.08 })
  })
}

/** It lands: the floor cracks under the target, chips fly and the dust rolls out low. */
function crushCrack({ params: p, dur }, scene) {
  over(scene, (t) => {
    const floor = t.y + t.h * 0.42
    mark(t.x, floor - t.h * 0.08, t.s, { sprite: 'crack', ramp: 'soot', size: at(p.size, scene), life: sec(dur) + 0.5, alpha: 0.75, squash: 0.42 })
    debris(t.x, floor - t.h * 0.1, t.s, { n: at(p.chips, scene), ramp: 'stone', floor, up: [120, 320], life: [0.4, sec(dur)] })
    smoke(t.x, floor - t.h * 0.05, t.s, { n: at(p.dust, scene), ramp: 'dust', flat: 0.35, dir: 0, spread: Math.PI, speed: [60, 160], rise: 8, life: [0.4, sec(dur)], alpha: 0.42 })
  })
}

/** A straight line, very fast, from the attacker through the target. */
function thrustLine({ params: p }, scene) {
  const from = source(scene)
  over(scene, (t) => {
    const a = Math.atan2(t.y - from.y, t.x - from.x)
    slit(t.x - Math.cos(a) * t.h * 0.7, t.y - Math.sin(a) * t.h * 0.7, t.x + Math.cos(a) * t.h * 0.5, t.y + Math.sin(a) * t.h * 0.5, t.s, { ramp: 'steel', width: at(p.width, scene), drawTime: sec(p.drawMs), life: sec(p.lifeMs) })
  })
}

/** It goes through: sparks thrown out of the far side, along its axis. */
function thrustPierce({ params: p }, scene) {
  const from = source(scene)
  over(scene, (t) => {
    const a = Math.atan2(t.y - from.y, t.x - from.x), through = t.h * at(p.through, scene)
    sparks(t.x + Math.cos(a) * through, t.y + Math.sin(a) * through, t.s, { n: at(p.sparks, scene), dir: a, spread: 0.32, speed: [380, 820], ramp: 'metal', g: 500 })
  })
}

/** What will fly gathers in the hand. */
function shotCharge({ params: p }, scene) {
  if (reducedMotion()) return
  hand(scene, from => inflow(from.x, from.y, from.s, { n: 10, ramp: rampOf(scene.projectile === 'arrow' || scene.projectile === 'stone' ? 'steel' : 'school', scene), dur: sec(p.dur), reach: [26, 54], size: [5, 10] }))
}

/** The release: a short puff at the shooter, the push of the shot. */
function shotRecoil(entry, scene) {
  hand(scene, from => ring(from.x, from.y, from.s, 'dust', { from: 14, to: 64, life: 0.16, alpha: 0.4, squash: 0.6 }))
}

/** The contact of a shot: a ring that opens on the target, in what it is made of. */
function impactRing({ params: p, dur }, scene) {
  over(scene, t => ring(t.x, t.y, t.s * at(p.size, scene), rampOf(p.ramp, scene), { from: 18, to: 120, life: sec(dur) }))
}

/** The arrow from the mist leaves a grey veil along its way. */
function shotMist({ dur }, scene) {
  const from = source(scene)
  over(scene, (t) => {
    for (let i = 1; i <= 4; i++) {
      const f = i / 5
      smoke(from.x + (t.x - from.x) * f, from.y + (t.y - from.y) * f, t.s, { n: 2, ramp: 'smoke', size: [18, 30], alpha: 0.32, life: [sec(dur) * 0.7, sec(dur)], delay: [f * 0.12, f * 0.12 + 0.04] })
    }
  })
}

/** The dart: green where it lands, dripping. */
function shotVenom({ params: p, dur }, scene) {
  over(scene, (t) => {
    flash(t.x, t.y, t.s, 'poison', { size: 0.7 })
    for (let i = 0, n = at(p.drops, scene); i < n; i++) {
      vfx.emit('mid', { x: t.x + rand(-0.3, 0.3) * t.h * 0.5, y: t.y + rand(-0.1, 0.2) * t.h, sprite: 'drop', ramp: 'poison', vy: rand(30, 90), g: 900 * t.s, size: rand(5, 9) * t.s, end: 3 * t.s, life: rand(0.25, sec(dur)), u0: 0.1, u1: 0.6, delay: rand(0, 0.1) })
    }
    mark(t.x, t.y + t.h * 0.36, t.s, { sprite: 'splat', ramp: 'poison', size: 60, life: sec(dur) + 0.4, alpha: 0.5 })
  })
}

/** Three rakes side by side, torn across the target against the way of the blow. */
function clawRake({ params: p }, scene) {
  over(scene, (t) => {
    const a = scene.angle + Math.PI / 2 + 0.6, half = (t.h * at(p.length, scene)) / 2
    const nx = Math.cos(a + Math.PI / 2), ny = Math.sin(a + Math.PI / 2), gap = t.h * 0.11
    for (let i = 0; i < p.rakes; i++) {
      const o = (i - (p.rakes - 1) / 2) * gap
      slit(t.x + nx * o - Math.cos(a) * half, t.y + ny * o - Math.sin(a) * half, t.x + nx * o + Math.cos(a) * half, t.y + ny * o + Math.sin(a) * half, t.s,
        { ramp: 'steel', width: at(p.width, scene), drawTime: sec(p.drawMs), life: sec(p.lifeMs), delay: i * 0.025, bend: 0.12 })
    }
  })
}
function clawTear({ params: p, dur }, scene) {
  over(scene, t => sparks(t.x, t.y, t.s, { n: at(p.bits, scene), dir: scene.angle, spread: 0.9, ramp: 'blood', speed: [140, 380], size: [4, 8], life: [0.2, sec(dur)] }))
}
/** The blow is charged in the attacker's hand. */
function arcaneCharge({ dur }, scene) {
  if (reducedMotion()) return
  hand(scene, from => inflow(from.x, from.y, from.s, { n: 10, ramp: 'arcane', sprite: 'rune', dur: sec(dur), reach: [30, 60], size: [6, 10] }))
}
function arcaneSigil({ params: p, dur }, scene) {
  over(scene, (t) => {
    const s = t.s * at(p.size, scene)
    flash(t.x, t.y, s, 'arcane', { size: 0.9 })
    ring(t.x, t.y, s, 'arcane', { sprite: 'rune', from: 30, to: 120, life: sec(dur), rot: 0.8 })
  })
}
/** The attacker darkens; at the contact the dark bites inward. */
function shadowVeil({ dur }, scene) {
  hand(scene, from => smoke(from.x, from.y, from.s, { n: 5, ramp: 'dark', alpha: 0.5, life: [sec(dur), sec(dur) + 0.2], rise: 12 }))
}
function shadowBite({ params: p, dur }, scene) {
  over(scene, (t) => {
    const s = t.s * at(p.size, scene)
    ring(t.x, t.y, s, 'shadow', { from: 130, to: 16, life: sec(dur) * 0.45, alpha: 0.65, add: 0 })
    inflow(t.x, t.y, s, { n: 10, ramp: 'dark', sprite: 'wisp', dur: sec(dur) * 0.45, reach: [50, 90], size: [10, 18] })
  })
}
/** The blow that kills: a white thread through the target and a ring of its material. */
function lethalBurst({ params: p, dur }, scene) {
  over(scene, (t) => {
    const s = t.s * at(p.size, scene)
    glare(t.x, t.y, s, scene.angle, { ramp: 'white', length: 260, width: 10, life: 0.18 })
    ring(t.x, t.y, s, 'steel', { from: 20, to: 190, life: sec(dur) * 0.6, alpha: 0.5 })
    light(t.x, t.y, 150 * s, 'steel', { life: 0.3 })
  })
}

/* ── the magic: the circle, and for each school its crescendo, climax and residue ── */

/** The casting: a circle at the caster's feet, in the school's own sign. */
function spellCircle({ params: p, dur }, scene) {
  const from = source(scene), ramp = RAMP[p.school] || 'arcane', s = from.s * (p.size || 1)
  const sprite = { arcane: 'rune', holy: 'sigil', shadow: 'rune2', fire: 'scorch', ice: 'frost', lightning: 'sigil', nature: 'leaf' }[p.school] || 'rune'
  mark(from.x, from.y + (from.h || 100) * 0.3, s, { sprite, ramp, size: 110, grow: 1.15, life: sec(dur) + 0.2, alpha: 0.7, add: 1, spin: p.school === 'arcane' ? 1.4 : 0.4, u: [0.1, 0.5] })
}

const each = (draw) => ({ params: p, dur }, scene) => over(scene, t => draw(t, t.s * (p?.size || 1), sec(dur), scene))

const SCHOOL_OPS = {
  fire: {
    // A spiral that tightens on the target and bursts
    gather: each((t, s, d) => inflow(t.x, t.y, s, { n: 18, ramp: 'ember', sprite: 'flame', dur: d, reach: [50, 96], swirl: 7, size: [8, 15] })),
    climax: each((t, s) => {
      flash(t.x, t.y, s, 'fire', { size: 1.2 })
      ring(t.x, t.y, s, 'fire', { from: 20, to: 160, life: 0.3 })
      sparks(t.x, t.y, s, { n: 14, ramp: 'ember', speed: [200, 520] })
      light(t.x, t.y, 120 * s, 'fire')
    }),
    residue: each((t, s, d) => {
      mark(t.x, t.y + t.h * 0.36, s, { sprite: 'scorch', ramp: 'soot', size: 90, life: 1.2 + d })
      embers(t.x, t.y, s, { n: 10 })
    }),
  },
  ice: {
    // Crystals grow out of the floor round the target; a short silence; they shatter
    gather: each((t, s, d) => {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU
        vfx.emit('mid', { x: t.x + Math.cos(a) * t.h * 0.32, y: t.y + t.h * 0.34 + Math.sin(a) * t.h * 0.08, sprite: 'crystal', ramp: 'ice', size: 4 * s, end: 34 * s, life: d + 0.1, rot: -Math.PI / 2 + Math.cos(a) * 0.5, u0: 0.1, u1: 0.3, fade: 0.02 })
      }
    }),
    climax: each((t, s) => {
      flash(t.x, t.y, s, 'ice')
      debris(t.x, t.y, s, { n: 16, ramp: 'ice', sprites: ['shard', 'crystal', 'flake'], speed: 260, floor: t.y + t.h * 0.42 })
    }),
    residue: each((t, s, d) => mark(t.x, t.y + t.h * 0.36, s, { sprite: 'frost', ramp: 'ice', size: 100, life: 1 + d, add: 1, alpha: 0.5 })),
  },
  lightning: {
    // Small sparks crawl over the target; then the bolt, branching, from above; the light stays a moment
    gather: each((t, s, d) => sparks(t.x, t.y, s, { n: 6, ramp: 'bolt', speed: [60, 160], g: 0, life: [0.1, d], size: [4, 7] })),
    climax: each((t, s) => {
      lightning(t.x + rand(-30, 30), t.y - Math.max(220, t.h * 2.4), t.x, t.y, s, { width: 8, branches: 4 })
      flash(t.x, t.y, s, 'bolt', { size: 1.25 })
      light(t.x, t.y, 160 * s, 'lightning', { life: 0.45 })
    }),
    residue: each((t, s) => embers(t.x, t.y, s, { n: 8, ramp: 'bolt', life: [0.3, 0.6], rise: [10, 40] })),
  },
  holy: {
    // Columns of light come down, rings go up
    gather: each((t, s, d) => shafts(t.x, t.y, s, { n: 7, length: 100, life: d + 0.15, alpha: 0.4 })),
    climax: each((t, s) => {
      pillar(t.x, t.y, s, { height: 220, life: 0.6 })
      for (let i = 0; i < 3; i++) vfx.emit('top', { x: t.x, y: t.y + t.h * 0.3, vy: -170 * s, sprite: 'wave', ramp: 'holy', size: 50 * s, end: 90 * s, aspect: -0.35, life: 0.5, delay: i * 0.08, alpha: 0.6, u0: 0.1, u1: 0.5 })
      light(t.x, t.y, 130 * s, 'holy')
    }),
    residue: each((t, s) => embers(t.x, t.y, s, { n: 10, ramp: 'holy', rise: [50, 120] })),
  },
  shadow: {
    // The scene is drawn into one point, and given back
    gather: each((t, s, d) => inflow(t.x, t.y, s, { n: 22, ramp: 'dark', sprite: 'wisp', dur: d, reach: [80, 150], size: [12, 22], u: [0.2, 0.8] })),
    climax: each((t, s) => {
      ring(t.x, t.y, s, 'shadow', { from: 150, to: 10, life: 0.16, alpha: 0.7, add: 0 })
      ring(t.x, t.y, s, 'shadow', { from: 10, to: 170, life: 0.34, delay: 0.16 })
      flash(t.x, t.y, s, 'shadow', { delay: 0.16, core: false })
    }),
    residue: each((t, s) => smoke(t.x, t.y, s, { n: 6, ramp: 'dark', alpha: 0.45 })),
  },
  nature: {
    // Roots run along the board from the caster to the target
    gather: ({ params: p, dur }, scene) => {
      const from = source(scene)
      for (const t of targets(scene)) {
        const floor = t.y + t.h * 0.4
        for (const bend of [-0.18, 0.12]) slit(from.x, from.y + (from.h || 100) * 0.4, t.x, floor, t.s * (p?.size || 1), { ramp: 'leaf', width: 7, drawTime: sec(dur) * 0.9, life: sec(dur) + 0.3, bend, hot: false, flat: true, add: 0 })
      }
    },
    climax: each((t, s) => {
      debris(t.x, t.y + t.h * 0.3, s, { n: 12, ramp: 'leaf', sprites: ['leaf'], up: [160, 360], speed: 150, g: 600 })
      ring(t.x, t.y + t.h * 0.36, s, 'leaf', { from: 20, to: 140, squash: 0.35, life: 0.36 })
    }),
    residue: each((t, s) => embers(t.x, t.y, s, { n: 8, ramp: 'leaf', sprite: 'leaf', size: [6, 10], rise: [10, 40] })),
  },
  arcane: {
    // A circle in layers, with runes of its own, that closes in
    gather: each((t, s, d) => {
      ring(t.x, t.y, s, 'arcane', { sprite: 'rune', from: 170, to: 50, life: d, alpha: 0.6, rot: 0.6 })
      ring(t.x, t.y, s, 'arcane', { sprite: 'rune2', from: 120, to: 30, life: d, alpha: 0.5, delay: d * 0.25, rot: -0.6 })
    }),
    climax: each((t, s) => {
      flash(t.x, t.y, s, 'arcane')
      ring(t.x, t.y, s, 'arcane', { from: 30, to: 150, life: 0.3 })
    }),
    residue: each((t, s) => sparks(t.x, t.y, s, { n: 8, ramp: 'arcane', speed: [60, 180], g: -100, size: [4, 7] })),
  },
}

/* ── each magic as what it is (vfx/wonders.js) ── */

/** It is on its way: from the sky, the floor or whoever loses it. */
function wonderComes({ params: p, dur }, scene, run) {
  for (const [i, end] of ends(scene).entries()) combatFX.wonder(WONDERS[p.of], end, () => WONDERS[p.of].comes(end, sec(dur) / (run?.speed || 1), { power: 1, from: caster(scene), ...p, i }), true)
}
/** And it lands. */
function wonderLands({ params: p }, scene) {
  for (const end of ends(scene)) combatFX.wonder(WONDERS[p.of], end, () => WONDERS[p.of].lands(end, { power: 1, from: caster(scene), ...p }))
}
const ends = (scene) => targets(scene).map(({ x, y, h }) => ({ x, y, h }))
const caster = (scene) => ({ x: scene.from.x, y: scene.from.y, h: scene.from.h || 100 })

const schoolOps = Object.fromEntries(Object.entries(SCHOOL_OPS).flatMap(([school, acts]) => Object.entries(acts).map(([act, op]) => [`spell.${school}.${act}`, op])))

export const FX_OPS = {
  'slash.arc': slashArc,
  'slash.seal': slashSeal,
  'crush.shadow': crushShadow,
  'crush.crack': crushCrack,
  'thrust.line': thrustLine,
  'thrust.pierce': thrustPierce,
  'shot.charge': shotCharge,
  'shot.recoil': shotRecoil,
  'shot.mist': shotMist,
  'shot.venom': shotVenom,
  'impact.ring': impactRing,
  'claw.rake': clawRake,
  'claw.tear': clawTear,
  'arcane.charge': arcaneCharge,
  'arcane.sigil': arcaneSigil,
  'shadow.veil': shadowVeil,
  'shadow.bite': shadowBite,
  'lethal.burst': lethalBurst,
  'spell.circle': spellCircle,
  'wonder.comes': wonderComes,
  'wonder.lands': wonderLands,
  ...schoolOps,
}
