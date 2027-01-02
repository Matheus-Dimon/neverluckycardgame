/*
 * The magic that has no single target: the spells and the powers that fall on a side, call somebody or
 * bless everyone, each as what it is (vfx/wonders.js), and what a unit does as it sets foot on the field.
 * An arrival is drawn by what the card does and by what the card is: a dragon burns, an archer has the sky
 * full of arrows, the dead come up through the floor. From 8 mana on it is an event: the hall goes dark, the
 * stone gives, and the card has a sign of its own.
 *
 * useBoardFX says what has happened and where everybody stands. Nothing here touches the match, its times or
 * its sounds.
 */
import { AREA } from '../choreography/cues/wonders.js'
import { presenter } from '../choreography/presenter.js'
import { places } from '../choreography/places.js'
import { spellFX } from '../components/SpellFX.js'
import { combatFX } from '../vfx/combat.js'
import { arc, coil, embers, extra, flash, glare, inflow, light, lightning, mark, pick, pillar, rand, rich, ring, scaleOf, shafts, slit, smoke, sparks, TAU } from '../vfx/kit.js'
import { vfx } from '../vfx/target.js'
import { above, beam, clouds, falls, feathers, footOf, later, off, quake, siphon as thread, wonder } from '../vfx/wonders.js'
import { cueOf, paramOf } from '../choreography/cues/index.js'
import { reducedMotion } from '../utils/heroMotion.js'

const still = () => reducedMotion() || !vfx.ready
const siphon = (...args) => { if (!still()) thread(...args) }
/** Draws about somebody, `delay` seconds from now. */
const on = (t, draw, delay = 0) => { if (t) later(delay, () => { if (!still()) vfx.about(t.x, t.y, () => draw(t, scaleOf(t.h), footOf(t))) }) }
const dim = (t, depth, ms) => { if (t && !still()) (presenter.current?.ops['camera.dim'])?.({ params: { depth }, dur: ms }, { to: t }, { speed: 1 }) }
/** A box of the field as a place in it, for what hangs over all of it. */
const middleOf = (box, h = 110) => box && { x: box.x, y: box.y, h: Math.min(h, box.h) }
/** Over each of many: the more they are, the less of it each one has. */
const each = (name, list, d, { gap = 0.045, delay = 0, power, ...o } = {}) => list.forEach((t, i) => wonder(name, t, d, { delay: delay + i * gap, power: power ?? (list.length > 3 ? 0.6 : list.length > 1 ? 0.78 : 1), ...o }))
/** On an empty side it falls all the same, on the bare floor. */
const spotsOf = (list, box) => (list.length || !box ? list : [-0.3, 0, 0.3].map(k => ({ x: box.x + box.w * k, y: box.y, h: Math.min(100, box.h * 0.6) })))

/* ── The spells without a target ── */

/** foes, own: places of who was there; came: of who came with it; foeBox, ownBox: the two sides; caster, rival: the heroes; d: seconds until it counts. */
const CASTS = {
  p1_041({ caster }) { pages(caster, 'gold') },
  p1_046({ foes, foeBox, d }) { each('hallowed', spotsOf(foes, foeBox), d); on(middleOf(foeBox), (t, s, y) => mark(t.x, y, s, { sprite: 'sigil', ramp: 'holy', add: 1, size: Math.min(420, foeBox.w * 0.7) / s, squash: 0.36, alpha: 0.6, life: 1.6, spin: 0.35, rot: 0, u: [0.1, 0.5] })) },
  p1_047({ came, caster }) { horn(caster, 'gold'); came.forEach((t, i) => on(t, banner('gold'), 0.2 + i * 0.1)) },
  p1_056({ foes, foeBox, d }) { each('arrows', spotsOf(foes, foeBox), d) },
  p1_057({ foes, foeBox, d }) { sunOver(foeBox, 'solar'); each('sunray', spotsOf(foes, foeBox), d) },
  p1_058({ own, caster }) { [caster, ...own].forEach((t, i) => on(t, holyWater, i * 0.05)) },
  p1_059({ own, caster }) { horn(caster, 'gold'); own.forEach((t, i) => on(t, march('gold'), i * 0.05)) },
  p1_060({ own }) { own.forEach((t, i) => on(t, wall, i * 0.06)) },
  p1_064({ own, caster }) { horn(caster, 'gold'); dim(caster, 0.4, 900); own.forEach((t, i) => { on(t, banner('gold'), i * 0.07); on(t, march('gold'), 0.25 + i * 0.05) }) },
  p1_065({ came, ownBox }) { dim(middleOf(ownBox), 0.5, 1400); came.forEach((t, i) => on(t, risen('holy'), i * 0.16)) },
  p1_066({ own, caster, ownBox }) { // the vault opens over all of them
    dim(middleOf(ownBox), 0.45, 1500)
    on(middleOf(ownBox), (t, s) => { sunDisc(t, 'holy', 1.3); feathers(t, s, { n: 26, wide: Math.min(330, ownBox.w * 0.5) / s, from: 240 }) })
    ;[caster, ...own].forEach((t, i) => on(t, (at) => beam(at, { width: 60, life: 1.2, alpha: 0.6 }), 0.1 + i * 0.06))
    combatFX.screenFlash(0xfdedb0, 0.2, 0.7)
  },
  p1_067({ all, came }) { dim(middleOf(places.lane('player2')), 0.7, 1700); each('judgement', all, 0.2, { gap: 0.06 }); combatFX.screenFlash(0xffffff, 0.22, 0.5); came.forEach((t, i) => on(t, risen('holy'), 1 + i * 0.2)) },
  p1_072({ caster }) { on(caster, harvest); pages(caster, 'gold', 0.3); wonder('oath', caster, 0.25, { delay: 0.45 }) },
  p1_080({ all, caster, foeBox }) { // two plates over the hall: it weighs, and whoever is too much goes down with theirs
    dim(middleOf(foeBox), 0.6, 1500)
    on(foeBox && { x: foeBox.x, y: foeBox.y + foeBox.h * 0.5, h: 120 }, scales)
    all.forEach((t, i) => wonder('judgement', t, 0.2, { delay: i * 0.05, power: 0.5 }))
    pages(caster, 'gold', 0.6)
  },
  p1_082({ own, caster, ownBox }) { // ten verses, all of them standing
    dim(middleOf(ownBox), 0.5, 1600)
    on(middleOf(ownBox), (t, s, y) => { staves(t, Math.min(360, ownBox.w * 0.42) / s, 'gold')(t, s, y); sunDisc(t, 'holy', 1.1) })
    own.forEach((t, i) => { on(t, banner('gold'), 0.15 + i * 0.07); on(t, (o, s, y) => { coil(o.x, y, s, { ramp: 'fire', radius: 36, height: 130, turns: 2, width: 9, rise: 0.6, life: 1 }); embers(o.x, y, s, { n: 14, ramp: 'ember', rise: [60, 170] }) }, 0.4 + i * 0.07) })
    pages(caster, 'holy', 0.7)
  },
  p2_041({ caster }) { on(caster, bloodSeal); pages(caster, 'crimson', 0.35) },
  p2_043({ rival, caster }) { on(rival, (t, s) => { ring(t.x, t.y, s, 'crimson', { from: 150, to: 30, life: 0.35, alpha: 0.9 }); inflow(t.x, t.y, s, { n: 16, ramp: 'crimson', dur: 0.3, reach: [50, 100] }) }); siphon(rival, caster, 'blood', { n: 7, ms: 560, size: 90 }) },
  p2_046({ foes, foeBox, d }) { gale(foeBox); each('hail', spotsOf(foes, foeBox), d) },
  p2_047({ came }) { came.forEach((t, i) => on(t, risen('dark'), i * 0.1)) },
  p2_056({ all, foeBox, ownBox, d }) { for (const box of [foeBox, ownBox]) if (box) spellFX.mist(box); each('plague', all, d, { gap: 0.03 }) },
  p2_057({ foes, foeBox, d }) { each('hands', spotsOf(foes, foeBox), d) },
  p2_058({ foes, foeBox, rival }) { evilEye(middleOf(foeBox), rival); foes.forEach((t, i) => on(t, (at, s) => slit(at.x - 30 * s, at.y - 20 * s, at.x + 30 * s, at.y - 20 * s, s, { ramp: 'crimson', width: 6, life: 0.4 }), 0.25 + i * 0.04)) },
  p2_059({ came, caster }) { on(caster, bloodSeal); came.forEach(t => on(t, risen('dark'), 0.2)); pages(caster, 'crimson', 0.4) },
  p2_061({ rival, caster }) { on(rival, (t, s) => { feathers(t, s, { n: 14, ramp: 'dark' }); sparks(t.x, t.y, s, { n: 18, ramp: 'blood', speed: [120, 380], floor: footOf(t) }) }); siphon(rival, caster, 'blood', { n: 6, ms: 520, size: 80 }); pages(caster, 'crimson', 0.55) },
  p2_062({ came, rival, caster }) { came.forEach((t, i) => on(t, risen('bone'), i * 0.18)); on(caster, bloodSeal); wonder('hands', rival, 0.3) },
  p2_063({ foes, foeBox, rival, d }) { if (foeBox) spellFX.mist(foeBox); dim(middleOf(foeBox), 0.45, 1500); on(middleOf(foeBox), (t, s) => { for (const k of [-0.35, -0.1, 0.15, 0.4]) smoke(t.x + k * foeBox.w, t.y, s, { n: 3, ramp: 'dark', size: [70, 120], speed: [20, 70], rise: 6, alpha: 0.5, life: [1, 1.7] }) }); each('plague', [...spotsOf(foes, foeBox), rival].filter(Boolean), d) },
  p2_064({ foes, foeBox, rival, d }) { dim(middleOf(foeBox), 0.75, 1900); sunOver(foeBox, 'dark'); each('hail', spotsOf(foes, foeBox), d, { gap: 0.06 }); wonder('frost', rival, 0.35, { delay: 0.2 }) },
  p2_066({ came, ownBox }) { dim(middleOf(ownBox), 0.55, 1600); came.forEach((t, i) => on(t, risen('dark'), i * 0.12)) },
  p2_077({ foes, foeBox, d }) { // the sound goes out of the room
    dim(middleOf(foeBox), 0.7, 1500)
    on(middleOf(foeBox), (t, s) => { for (const delay of [0, 0.08, 0.16]) ring(t.x, t.y, s, 'dark', { from: Math.min(640, foeBox.w * 0.9) / s, to: 40, squash: 0.4, life: 0.5, delay, add: 0 }) })
    each('hush', spotsOf(foes, foeBox), d)
  },
  p2_082({ foes, foeBox, ownBox, came, caster, d }) { // everybody who fell sings once more
    dim(middleOf(foeBox), 0.65, 1800)
    on(middleOf(ownBox), (t, s, y) => { for (let i = 0; i < 14 + extra(10); i++) vfx.emit('mid', { x: t.x + rand(-0.45, 0.45) * ownBox.w, y, sprite: 'wisp', ramp: i % 3 ? 'ice' : 'shadow', vy: -rand(260, 460) * s, turb: 18 * s, size: rand(24, 40) * s, end: 8 * s, rot: -Math.PI / 2, delay: rand(0, 0.25), life: rand(0.6, 1), alpha: 0.8, u0: 0.05, u1: 0.55 }) })
    each('hands', spotsOf(foes, foeBox), d, { gap: 0.06 })
    came.forEach((t, i) => on(t, risen('dark'), 0.6 + i * 0.16))
    pages(caster, 'crimson', 0.8)
  },
  p2_067({ foes, foeBox, rival, d }) { // the sky comes down, all of it
    dim(middleOf(foeBox), 0.6, 2000)
    combatFX.screenFlash(0x8a1c08, 0.24, 1.1)
    each('meteor', spotsOf(foes, foeBox), d, { gap: 0.07 })
    if (!still()) for (let i = 0; i < 6 && foeBox; i++) later(0.35 + i * 0.13, () => { const t = { x: foeBox.x + rand(-0.5, 0.5) * foeBox.w, y: foeBox.y + rand(0, 0.45) * foeBox.h, h: 80 }; falls(t, 0.32, 'fireball', 'fire', { size: 70 }); on(t, (at, s) => quake(at, s * 0.7, { chips: 5 }), 0.32) })
    wonder('meteor', rival, 0.45, { delay: 0.35 })
    later(0.9, () => combatFX.shake(14, Math.PI / 2))
  },
}
/** Whether a spell without a target is drawn here, and draws it. */
export function castMagic(cardId, field) {
  const cast = CASTS[cardId]
  if (cast) cast(field)
  return !!cast
}

/** A power that strikes a side. Returns whether it is one of these. */
export function areaMagic(powerId, foes, { delay = 0, d = POWER_LANDS, box = null } = {}) {
  const name = AREA[powerId]
  if (!name) return false
  if (name === 'meteor') { // one rock for all of them: a great one in the middle, and what breaks off it
    dim(middleOf(box), 0.5, 1300)
    if (box) wonder('meteor', { x: box.x, y: box.y + box.h * 0.12, h: Math.min(170, box.h) }, d + 0.12)
    each('firerain', foes, d, { delay: delay + 0.14, gap: 0.05 })
  } else each(name, foes, d, { delay, gap: 0.06 })
  if (name === 'thunder' && box) on(middleOf(box), (t) => { for (const k of [-0.32, 0, 0.32]) clouds({ ...t, x: t.x + k * box.w }, d + 0.3, { crackles: 2 }) })
  return true
}
/** The other powers without a target, by what they are called. */
const POWERS = {
  hero_warrior_cry: ({ caster, own }) => { horn(caster, 'gold'); own.forEach((t, i) => on(t, banner('gold'), i * 0.05)) },
  hero_warrior_shout: ({ caster, rival }) => { horn(caster, 'metal'); wonder('steelfall', rival, 0.3, { delay: 0.1 }) },
  hero_warrior_guard: ({ came }) => came.forEach((t, i) => on(t, banner('gold'), 0.2 + i * 0.1)),
  hero_warrior_line: ({ own }) => own.forEach((t, i) => on(t, wall, i * 0.05)),
  hero_warrior_banner: ({ caster, own }) => { horn(caster, 'gold'); own.forEach((t, i) => on(t, banner('gold'), i * 0.06)) },
  hero_warrior_march: ({ own }) => own.forEach((t, i) => on(t, march('gold'), i * 0.05)),
  hero_warrior_spoils: ({ caster }) => on(caster, hoard),
  hero_warrior_reserves: ({ caster, own }) => [caster, ...own].forEach((t, i) => wonder('cure', t, 0.25, { delay: i * 0.05, power: 0.7 })),
  hero_mage_servants: ({ came }) => came.forEach((t, i) => wonder('starfall', t, 0.3, { delay: i * 0.12, power: 0.7 })),
  hero_mage_blessing: ({ caster, own }) => [caster, ...own].forEach((t, i) => wonder('grace', t, 0.25, { delay: i * 0.05 })),
  hero_mage_aegis: ({ own }) => own.forEach((t, i) => on(t, (at, s) => { ring(at.x, at.y, s, 'arcane', { sprite: 'rune', from: 150, to: 90, life: 0.5, rot: 0.5 }); flash(at.x, at.y, s, 'arcane', { size: 0.5 }) }, i * 0.05)),
  hero_mage_firerain: ({ rival }) => wonder('firerain', rival, 0.35, { delay: 0.25 }),
  hero_mage_flux: ({ caster }) => pages(caster, 'arcane'),
  hero_archer_bloodarrow: ({ caster, rival }) => { wonder('bloodletting', rival, 0.24, { from: caster }); later(0.24, () => siphon(rival, caster, 'blood', { n: 5, ms: 460, size: 76 })) },
  hero_archer_pack: ({ came }) => came.forEach((t, i) => on(t, pounce, 0.15 + i * 0.12)),
  hero_archer_aim: ({ own }) => own.forEach((t, i) => on(t, march('leaf'), i * 0.05)),
  hero_archer_shelter: ({ own }) => own.forEach((t, i) => on(t, canopy, i * 0.05)),
  hero_archer_trap: ({ held }) => wonder('frost', held, 0.28),
  hero_archer_supplies: ({ caster }) => wonder('cure', caster, 0.25),
  hero_priestess_light: ({ caster, own }) => { on(caster, (t) => sunDisc(t, 'holy', 0.8)); [caster, ...own].forEach((t, i) => wonder('cure', t, 0.25, { delay: 0.05 + i * 0.05, power: 0.7 })) },
  hero_priestess_tithe: ({ caster, rival }) => { on(rival, hoard); siphon(rival, caster, 'holy', { n: 6, ms: 520, size: 70 }); pages(caster, 'gold', 0.5) },
  hero_priestess_choir: ({ came, caster, own }) => { came.forEach((t, i) => on(t, risen('holy'), i * 0.14)); [caster, ...own].forEach((t, i) => on(t, holyWater, 0.3 + i * 0.05)) },
  hero_priestess_sanctuary: ({ caster, own }) => { on(caster, (t, s, y) => ring(t.x, y, s, 'holy', { from: 40, to: 420, squash: 0.36, life: 0.8 })); own.forEach((t, i) => on(t, holyWater, 0.1 + i * 0.05)); wonder('cure', caster, 0.25, { delay: 0.2 }) },
  hero_priestess_vigil: ({ caster }) => { on(caster, candles); wonder('cure', caster, 0.25, { delay: 0.2 }); pages(caster, 'holy', 0.5) },
  hero_priestess_rising: ({ came, caster }) => { came.forEach(t => { dim(t, 0.5, 1200); on(t, risen('holy')); on(t, (o) => beam(o, { width: 90, life: 1.3 }), 0.1) }); wonder('cure', caster, 0.25, { delay: 0.3 }) },
  hero_priestess_well: ({ caster, own }) => [caster, ...own].forEach((t, i) => on(t, holyWater, i * 0.05)),
  hero_enchantress_lullaby: ({ caster, foes, foeBox, strongest: held }) => { on(caster, song); on(middleOf(foeBox), (t, s, y) => staves(t, Math.min(330, foeBox.w * 0.42) / s, 'winter')(t, s, y), 0.1); foes.forEach((t, i) => on(t, drowsy, 0.15 + i * 0.05)); wonder('frost', held, 0.3, { delay: 0.3 }) },
  hero_enchantress_ballad: ({ caster, rival }) => { on(caster, song); wonder('serenade', rival, 0.24, { from: caster }); later(0.3, () => siphon(rival, caster, 'blood', { n: 5, ms: 480, size: 76 })); pages(caster, 'arcane', 0.5) },
  hero_enchantress_march: ({ caster, own, foes }) => { on(caster, song); own.forEach((t, i) => on(t, march('gold'), 0.1 + i * 0.05)); foes.forEach((t, i) => on(t, drowsy, 0.2 + i * 0.05)) },
  hero_enchantress_audience: ({ caster, came, strongest: held }) => { on(caster, song); came.forEach((t, i) => on(t, banner('arcane'), 0.15 + i * 0.1)); wonder('frost', held, 0.3, { delay: 0.25 }) },
  hero_enchantress_medley: ({ caster, foes }) => { on(caster, song); pages(caster, 'arcane', 0.15); foes.forEach((t, i) => on(t, drowsy, 0.2 + i * 0.05)) },
  resurrect: ({ came, key }) => came.forEach(t => on(t, risen(key === 'player1' ? 'holy' : 'dark'))),
  siphon: ({ caster, rival }) => siphon(rival, caster, 'blood', { n: 5, ms: 480, size: 76 }),
  call: ({ came, dark }) => came.forEach(t => on(t, dark ? risen('dark') : banner('gold'), 0.15)),
  charge: ({ own }) => own.forEach((t, i) => on(t, march('metal'), i * 0.05)),
}
export function powerMagic(powerId, field) {
  const power = POWERS[powerId] || POWERS[String(powerId).replace(/^p\d_/, '')]
  power?.({ ...field, dark: String(powerId).startsWith('p2_') })
  return !!power
}

/* ── What they are made of ── */

/** Five lines across the air, drawn from left to right, and what is written on them. wide: half of it. */
const staves = (at, wide, ramp) => (t, s) => {
  for (let i = 0; i < 5; i++) slit(t.x - wide * s, t.y + (i - 2) * 13 * s, t.x + wide * s, t.y + (i - 2) * 13 * s, s, { ramp, width: 3.6, drawTime: 0.3, life: 1, delay: i * 0.03, bend: 18 })
  for (let i = 0; i < 9 + extra(6); i++) vfx.emit('top', { x: t.x + (-0.9 + i * 0.13) * wide * s, y: t.y + rand(-26, 26) * s, sprite: 'star', ramp: i % 2 ? 'gold' : ramp, size: rand(13, 22) * s, vy: -rand(14, 44) * s, delay: 0.05 + i * 0.04, life: rand(0.6, 1), u0: 0, u1: 0.4, fade: 0.5 })
}
/** The strings have been plucked: it goes round whoever plays, and out. */
const song = (t, s, y) => { staves(t, 110, 'arcane')(t, s, y); for (const delay of [0, 0.14, 0.28]) ring(t.x, t.y, s, delay ? 'arcane' : 'gold', { from: 30, to: 260, life: 0.6, delay, alpha: 0.7 }) }
/** It hears it, and its arms weigh more. */
const drowsy = (t, s) => { for (let i = 0; i < 3; i++) vfx.emit('top', { x: t.x + (i - 1) * 16 * s, y: t.y - 30 * s, vx: 16 * s, vy: -rand(40, 80) * s, turb: 14 * s, sprite: 'wisp', ramp: 'arcane', size: (18 + i * 5) * s, delay: i * 0.12, life: 0.9, alpha: 0.8, u0: 0.05, u1: 0.5 }); ring(t.x, t.y, s, 'arcane', { from: 110, to: 40, life: 0.4, alpha: 0.7 }) }
/** Candles round the altar, one after the other. */
const candles = (t, s, y) => { for (let i = 0; i < 7; i++) { const a = Math.PI * (i / 6), x = t.x - Math.cos(a) * 78 * s, at = y + Math.sin(a) * 20 * s; vfx.emit('top', { x, y: at - 22 * s, sprite: 'flame', ramp: 'fire', size: 22 * s, end: 15 * s, rot: 0, delay: i * 0.07, life: 1.1, u0: 0, u1: 0.35, fade: 0.6 }); mark(x, at, s, { sprite: 'glow', ramp: 'holy', add: 1, size: 54, squash: 0.42, life: 1.2, alpha: 0.7 }) } }
/** Ears of wheat, and the scythe that passes through them. */
const harvest = (t, s, y) => { for (let i = 0; i < 9; i++) slit(t.x + (i - 4) * 17 * s, y, t.x + (i - 4) * 19 * s, y - rand(64, 92) * s, s, { ramp: 'gold', width: 8, drawTime: 0.18, life: 0.75, delay: i * 0.02, bend: 9 }); later(0.28, () => vfx.about(t.x, t.y, () => { arc(t.x, y - 30 * s, s, 0.1, { ramp: 'metal', radius: 92, width: 20, life: 0.35 }); for (let i = 0; i < 12 + extra(8); i++) vfx.emit('top', { x: t.x + rand(-76, 76) * s, y: y - rand(30, 80) * s, vx: rand(-90, 90) * s, vy: -rand(80, 220) * s, g: 320 * s, sprite: 'leaf', ramp: 'gold', size: rand(9, 16) * s, spin: rand(-7, 7), life: rand(0.6, 1) }) })) }
/** A pair of scales as tall as the hall, and the heavier plate goes down. */
const scales = (t, s, y) => above(t, () => {
  const top = t.y - 120 * s, beamAt = (k) => top + k * 26 * s
  slit(t.x, y, t.x, top, s, { ramp: 'gold', width: 11, drawTime: 0.15, life: 1.2 })
  slit(t.x - 140 * s, beamAt(-1), t.x + 140 * s, beamAt(1), s, { ramp: 'gold', width: 10, drawTime: 0.15, life: 1.15, delay: 0.08 })
  for (const k of [-1, 1]) { for (const dx of [-26, 26]) slit(t.x + k * 140 * s, beamAt(k), t.x + (k * 140 + dx) * s, beamAt(k) + 62 * s, s, { ramp: 'holy', width: 3.5, drawTime: 0.12, life: 1, delay: 0.16 }); ring(t.x + k * 140 * s, beamAt(k) + 62 * s, s, k > 0 ? 'crimson' : 'holy', { from: 20, to: 78, squash: 0.3, life: 1, delay: 0.2 }) }
})

/** Leaves of a book fly up from whoever draws. */
function pages(t, ramp, delay = 0) {
  on(t, (at, s) => {
    for (let i = 0; i < 5 + extra(7); i++) vfx.emit('top', { x: at.x + rand(-20, 20) * s, y: at.y + rand(0, 30) * s, sprite: 'plate', ramp: ramp === 'crimson' ? 'bone' : 'holy', vx: rand(-90, 90) * s, vy: -rand(90, 230) * s, drag: 1.6, turb: 18 * s, size: rand(12, 20) * s, aspect: 0.7, spin: rand(-5, 5), delay: i * 0.03, life: rand(0.7, 1.2), add: 0.15, u0: 0, u1: 0.5, fade: 0.1 })
    ring(at.x, at.y, s, ramp, { sprite: 'rune', from: 40, to: 130, life: 0.6, rot: 0.6 })
  }, delay)
}
/** A horn is blown: the sound is seen going out over the floor. */
function horn(t, ramp) { on(t, (at, s, y) => { for (const delay of [0, 0.12, 0.24]) ring(at.x, y, s, ramp, { from: 40, to: 330, squash: 0.36, life: 0.6, delay, alpha: 0.6 }); smoke(at.x, y, s, { n: 6, ramp: 'dust', flat: 0.35, speed: [80, 220], alpha: 0.32 }) }) }
const banner = (ramp) => (t, s, y) => { slit(t.x - 26 * s, y, t.x - 26 * s, t.y - 70 * s, s, { ramp: 'wood', width: 6, drawTime: 0.16, life: 0.95, add: 0.1, hot: false }); slit(t.x - 24 * s, t.y - 58 * s, t.x + 20 * s, t.y - 52 * s, s, { ramp, width: 30, drawTime: 0.2, life: 0.9, delay: 0.12, bend: 9, add: 0.4, hot: false }); ring(t.x, y, s, ramp, { from: 30, to: 140, squash: 0.36, life: 0.4 }); smoke(t.x, y, s, { n: 4, ramp: 'dust', flat: 0.35, speed: [40, 130], alpha: 0.36 }) }
/** They surge forward: dust behind, and the light runs under their feet. */
const march = (ramp) => (t, s, y) => { for (const dx of [-18, 0, 18]) slit(t.x + dx * s, y + 34 * s, t.x + dx * s, y - 44 * s, s, { ramp, width: 9, drawTime: 0.16, life: 0.45, delay: Math.abs(dx) * 0.003, flat: true }); smoke(t.x, y + 12 * s, s, { n: 5, ramp: 'dust', flat: 0.35, speed: [40, 150], alpha: 0.4 }) }
/** Faith is a wall: columns of light, shoulder to shoulder. */
const wall = (t, s, y) => { for (const dx of [-34, 0, 34]) pillar(t.x + dx * s, y, s, { ramp: 'holy', width: 26, height: 122, life: 1, alpha: 0.6, delay: Math.abs(dx) * 0.002 }); quake(t, s * 0.7, { chips: 4 }) }
const holyWater = (t, s, y) => {
  above(t, () => { for (let i = 0; i < 6 + extra(8); i++) { const x = t.x + rand(-36, 36) * s, delay = rand(0, 0.35), life = rand(0.24, 0.32); vfx.emit('top', { x, y: t.y - 200 * s, sprite: 'drop', ramp: 'winter', vy: (200 * s + t.h * 0.4) / life, size: rand(8, 13) * s, stretch: 1.5, delay, life, u0: 0, u1: 0.3, fade: 0 }) } })
  for (let i = 0; i < 4; i++) ring(t.x + rand(-34, 34) * s, y + rand(-5, 8) * s, s, 'winter', { from: 4, to: 52, squash: 0.36, life: 0.5, delay: 0.25 + i * 0.09, alpha: 0.7 })
  embers(t.x, y, s, { n: 10, ramp: 'holy', rise: [40, 110], delay: [0.25, 0.6] })
}
/** Somebody comes back: in light, or through the floor. */
const risen = (how) => (t, s, y) => {
  if (how === 'holy') { beam(t, { width: 74, life: 1.1 }); feathers(t, s, { n: 8 }); ring(t.x, y, s, 'holy', { from: 30, to: 180, squash: 0.36, life: 0.5 }); embers(t.x, y, s, { n: 18, ramp: 'holy', rise: [70, 190] }); return }
  combatFX.play('hands', t.x, t.y + t.h * 0.5, { at: 0.94, size: t.h })
  quake(t, s, { chips: 10, size: 110, ramp: how === 'bone' ? 'bone' : 'stone' })
  for (let i = 0; i < 7; i++) vfx.emit('top', { x: t.x + rand(-28, 28) * s, y, sprite: 'wisp', ramp: how === 'bone' ? 'poison' : 'shadow', vy: -rand(90, 190) * s, turb: 14 * s, size: rand(24, 38) * s, end: 8 * s, rot: -Math.PI / 2, delay: rand(0, 0.35), life: rand(0.6, 1), alpha: 0.75, u0: 0.05, u1: 0.55, fade: 0.2 })
}
const bloodSeal = (t, s, y) => { mark(t.x, y, s, { sprite: 'sigil', ramp: 'crimson', add: 1, size: 170, squash: 0.42, alpha: 0.95, life: 1.3, spin: -1, rot: 0, u: [0.1, 0.5] }); sparks(t.x, t.y, s, { n: 14, ramp: 'blood', speed: [60, 220], floor: y, size: [7, 12] }); embers(t.x, y, s, { n: 14, ramp: 'crimson', rise: [40, 130] }) }
/** A disc of light, or of none, over a side. */
const sunDisc = (t, ramp, big) => {
  const s = scaleOf(t.h), y = t.y - 190 * s
  above(t, () => {
    if (ramp === 'dark') {
      vfx.emit('top', { x: t.x, y, sprite: 'glow', ramp: 'winter', size: 200 * big * s, end: 260 * big * s, life: 1.5, alpha: 0.6, rot: 0, u0: 0.2, u1: 0.6, fade: 0.2 })
      vfx.emit('top', { x: t.x, y, sprite: 'core', ramp: 'dark', size: 190 * big * s, end: 200 * big * s, life: 1.5, alpha: 1, add: 0, rot: 0, u0: 0.95, u1: 1, fade: 0.2 })
      ring(t.x, y, s, 'winter', { sprite: 'ring', from: 120 * big, to: 135 * big, life: 1.5, alpha: 0.95, u: 0 })
      return
    }
    flash(t.x, y, s, ramp, { size: big })
    vfx.emit('top', { x: t.x, y, sprite: 'glow', ramp, size: 110 * big * s, end: 250 * big * s, life: 1.2, alpha: 0.7, rot: 0, u0: 0.05, u1: 0.6, fade: 0.15 })
    shafts(t.x, y, s, { ramp, n: 15, length: 230 * big, width: 26, life: 1.2, alpha: 0.4 })
  })
}
const sunOver = (box, ramp) => on(middleOf(box), (t) => sunDisc(t, ramp, 1.25))
/** The wind of the crypt over a whole side. */
const gale = (box) => on(middleOf(box), (t, s) => { for (let i = 0; i < 10 + extra(14); i++) vfx.emit('mid', { x: box.x - box.w * rand(0.3, 0.6), y: box.y + rand(-0.5, 0.5) * box.h, sprite: pick(['smoke', 'smoke3', 'flake']), ramp: 'ice', vx: rand(420, 900) * s, vy: rand(20, 120) * s, turb: 12 * s, size: rand(16, 60) * s, stretch: 1.2, delay: rand(0, 0.5), life: rand(0.5, 0.9), alpha: 0.28, add: 0.25, u0: 0.1, u1: 0.6, fade: 0.2 }) })
/** An eye opens over them and looks at one. */
function evilEye(t, at) {
  on(t, (o, s) => {
    const y = o.y - 120 * s
    above(o, () => {
      for (const k of [-1, 1]) slit(o.x - 80 * s, y, o.x + 80 * s, y, s, { ramp: 'crimson', width: 9, drawTime: 0.14, life: 1, bend: 40 * k })
      vfx.emit('top', { x: o.x, y, sprite: 'core', ramp: 'crimson', size: 20 * s, end: 66 * s, life: 0.95, u0: 0.1, u1: 0.5, delay: 0.1, fade: 0.15 })
      vfx.emit('top', { x: o.x, y, sprite: 'glow', ramp: 'dark', size: 40 * s, aspect: 0.3, rot: Math.PI / 2, life: 0.85, add: 0, u0: 0.9, u1: 1, delay: 0.15, fade: 0.1 })
      if (at) slit(o.x, y, at.x, at.y, s, { ramp: 'crimson', width: 12, drawTime: 0.1, life: 0.45, delay: 0.28 })
    })
  })
  on(at, (o) => combatFX.play('curse', o.x, o.y, { size: o.h }), 0.36)
}
const hoard = (t, s, y) => { above(t, () => { for (let i = 0; i < 12 + extra(16); i++) { const life = rand(0.32, 0.5); vfx.emit('mid', { x: t.x + rand(-54, 54) * s, y: t.y - 220 * s, sprite: 'core', ramp: 'gold', vy: (220 * s + t.h * 0.42) / life, size: rand(9, 15) * s, aspect: 0.6, spin: rand(-12, 12), delay: rand(0, 0.5), life, add: 0.5, u0: 0.05, u1: 0.35, fade: 0 }) } }); sparks(t.x, y, s, { n: 20, ramp: 'gold', speed: [80, 300], dir: -Math.PI / 2, spread: 1.2, delay: 0.35, floor: y + 3 }); ring(t.x, y, s, 'gold', { from: 30, to: 170, squash: 0.36, life: 0.5, delay: 0.3 }) }
const pounce = (t, s) => { for (const a of [0.5, 2.6]) arc(t.x, t.y, s, a, { ramp: 'bone', radius: 58, width: 14, life: 0.35, delay: a * 0.05 }); smoke(t.x, footOf(t), s, { n: 6, ramp: 'dust', flat: 0.35, speed: [60, 180], alpha: 0.42 }) }
const canopy = (t, s, y) => { ring(t.x, y, s, 'leaf', { from: 30, to: 150, squash: 0.36, life: 0.5 }); above(t, () => { for (let i = 0; i < 10; i++) vfx.emit('top', { x: t.x + rand(-44, 44) * s, y: t.y - rand(60, 130) * s, sprite: 'leaf', ramp: 'leaf', vy: rand(50, 110) * s, turb: 16 * s, size: rand(11, 18) * s, spin: rand(-4, 4), delay: rand(0, 0.3), life: rand(0.7, 1.1), add: 0.2, u0: 0.05, u1: 0.6 }) }) }

/* ── What a unit is ── */

/** ramp: its colour; strike: how it hurts from afar; veil: what hides it; school: of the death it gives. */
export const THEMES = {
  steel: { ramp: 'gold', strike: 'cleave', school: null },
  arrows: { ramp: 'metal', strike: 'arrows', school: null },
  thunder: { ramp: 'bolt', strike: 'thunder', school: 'lightning' },
  fire: { ramp: 'fire', strike: 'firerain', school: 'fire' },
  holy: { ramp: 'holy', strike: 'lance', school: 'holy' },
  death: { ramp: 'shadow', strike: 'hands', school: 'shadow' },
  bone: { ramp: 'bone', strike: 'hands', school: 'shadow' },
  blood: { ramp: 'crimson', strike: 'bloodletting', school: null },
  poison: { ramp: 'poison', strike: 'venom', school: 'poison' },
  web: { ramp: 'bone', strike: 'web', school: null },
  arcane: { ramp: 'arcane', strike: 'starfall', school: null },
  beast: { ramp: 'dust', strike: 'maul', school: null },
  rock: { ramp: 'stone', strike: 'steelfall', school: null },
}
const VOICES = {
  dragon: 'fire', fire: 'fire', thunder: 'thunder', choir: 'holy', undead: 'death', bones: 'bone', slime: 'poison', goblin: 'poison', bug: 'web', magic: 'arcane',
  beast: 'beast', troll: 'rock', rock: 'rock', bird: 'holy', orc: 'steel', iron: 'steel', horn: 'steel', horse: 'steel',
}
/* Those whose voice does not say it all */
const OWN = {
  p1_025: 'fire', p1_022: 'blood', p1_038: 'blood', p1_011: 'blood', p1_028: 'arrows', p1_023: 'fire', p1_014: 'fire', p1_020: 'thunder', p1_017: 'arcane', p1_015: 'holy', p1_037: 'holy',
  p2_008: 'blood', p2_022: 'blood', p2_055: 'blood', p2_011: 'blood', p2_021: 'blood', p2_012: 'poison', p2_015: 'poison', p2_020: 'arcane', p2_025: 'poison', p2_026: 'death', p2_007: 'death', p2_017: 'fire',
  p1_078: 'arrows', p1_077: 'holy', p2_068: 'blood', p2_076: 'arcane', p2_079: 'arcane', p2_081: 'fire',
  p2_028: 'death', p2_030: 'fire', p2_037: 'poison', p2_054: 'death', p2_034: 'beast', p2_024: 'rock',
}
export function themeOf(unit) {
  const id = String(unit?.id || '').slice(0, 6), light = id.startsWith('p1_')
  return OWN[id] || VOICES[unit?.voice] || (unit?.type?.name === 'Clérigo' ? (light ? 'holy' : 'death') : unit?.type?.lane === 'ranged' ? 'arrows' : 'steel')
}
export const isGrand = (unit) => (unit?.mana || 0) >= 8

/* ── The signs of the great ones: what is seen of each as it lands ── */
const wings = (t, s, ramp, sprite) => { for (const k of [-1, 1]) for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + k * (0.45 + i * 0.17), far = (70 + i * 9) * s; vfx.emit('top', { x: t.x, y: t.y - 14 * s, sprite, ramp, vx: Math.cos(a) * far * 3.2, vy: Math.sin(a) * far * 3.2, drag: 3, size: (30 + i * 4) * s, end: 20 * s, rot: a, delay: i * 0.02, life: 0.95, add: sprite === 'feather' && ramp === 'dark' ? 0.1 : 0.7, u0: 0, u1: 0.6, fade: 0.1 }) } }
const column = (t, s, y, ramp, width = 110) => { pillar(t.x, y, s, { ramp, width, height: 230, life: 1, alpha: 0.7 }); embers(t.x, y, s, { n: 26, ramp: ramp === 'fire' ? 'ember' : ramp, rise: [90, 260], side: 40 }) }
const SIGNS = {
  blood: (t, s, y) => { column(t, s, y, 'crimson', 90); for (const a of [0.4, 2.7]) arc(t.x, t.y, s, a, { ramp: 'crimson', radius: 96, width: 24, life: 0.5, delay: a * 0.06 }); mark(t.x, y, s, { sprite: 'splat', ramp: 'blood', size: 180, life: 1.8, alpha: 0.8 }) },
  hoard: (t, s, y) => { hoard(t, s * 1.2, y); column(t, s, y, 'fire', 70) },
  oracle: (t, s, y) => { ring(t.x, t.y - 20 * s, s, 'winter', { sprite: 'rune', from: 60, to: 230, life: 0.9, rot: 0.8 }); ring(t.x, t.y - 20 * s, s, 'arcane', { sprite: 'rune2', from: 230, to: 90, life: 0.9, rot: -0.8 }); column(t, s, y, 'winter', 60); evilEye({ ...t, y: t.y - 20 * s }, null) },
  colossus: (t, s, y) => { quake(t, s * 1.4, { chips: 26, size: 190 }); sparks(t.x, y, s, { n: 34, speed: [220, 720], floor: y + 3, dir: -Math.PI / 2, spread: 1.5 }); for (const delay of [0, 0.14]) ring(t.x, y, s, 'gold', { from: 40, to: 340, squash: 0.36, life: 0.6, delay }) },
  phoenix: (t, s, y) => { column(t, s, y, 'fire'); wings(t, s * 1.25, 'fire', 'flame'); feathers(t, s, { n: 16, ramp: 'fire' }) },
  angel: (t, s) => { beam(t, { width: 130, life: 1.3 }); wings(t, s * 1.2, 'holy', 'feather'); feathers(t, s, { n: 20 }) },
  king: (t, s, y) => { wonder('crown', t, 0.2); for (const k of [-1, 1]) banner('gold')({ ...t, x: t.x + k * 62 * s }, s, y); column(t, s, y, 'gold', 80) },
  storm: (t, s, y) => { if (!rich()) return; for (let i = 0; i < 9; i++) falls(off(t, rand(-0.9, 0.9), rand(0.2, 0.6)), 0.3 + i * 0.05, 'arrow', null, { slant: 0.2, size: t.h * 0.8 }); ring(t.x, y, s, 'metal', { from: 40, to: 260, squash: 0.36, life: 0.5 }) },
  altar: (t, s, y) => { for (const dx of [-72, 0, 72]) pillar(t.x + dx * s, y, s, { ramp: 'holy', width: dx ? 34 : 90, height: 230, life: 1.2, delay: Math.abs(dx) * 0.002 }); mark(t.x, y, s, { sprite: 'sigil', ramp: 'holy', add: 1, size: 260, squash: 0.42, life: 1.6, spin: 0.5, rot: 0, u: [0.1, 0.5] }) },
  moon: (t, s, y) => { above(t, () => { vfx.emit('top', { x: t.x, y: t.y - 130 * s, sprite: 'core', ramp: 'crimson', size: 90 * s, end: 170 * s, life: 1.2, alpha: 0.8, u0: 0.35, u1: 0.6, rot: 0, fade: 0.2 }) }); for (const a of [0.3, 1.6, 2.9]) arc(t.x, t.y, s, a, { ramp: 'crimson', radius: 88, width: 18, life: 0.4, delay: a * 0.07 }); smoke(t.x, y, s, { n: 8, ramp: 'dark', flat: 0.35, speed: [60, 180] }) },
  sun: (t, s, y) => { sunDisc(t, 'solar', 1.1); column(t, s, y, 'solar', 90) },
  order: (t, s, y) => { for (const [i, k] of [-2, -1, 1, 2].entries()) { const x = t.x + k * 38 * s; above(t, () => slit(x, t.y - 300 * s, x, y, s, { ramp: 'steel', width: 13, drawTime: 0.1, life: 1, delay: i * 0.07 })); later(0.1 + i * 0.07, () => vfx.about(t.x, t.y, () => sparks(x, y, s, { n: 9, floor: y + 3, dir: -Math.PI / 2, spread: 1 }))) } column(t, s, y, 'gold', 80); quake(t, s) },
  paladin: (t) => wonder('oath', t, 0.16),
  bats: (t, s, y) => { for (let i = 0; i < 10 + extra(14); i++) { const a = rand(0, TAU); vfx.emit('top', { x: t.x, y: t.y, sprite: 'fang', ramp: 'dark', vx: Math.cos(a) * rand(120, 340) * s, vy: Math.sin(a) * rand(80, 240) * s - 60 * s, turb: 26 * s, freq: 0.06, size: rand(14, 24) * s, spin: rand(-7, 7), delay: rand(0, 0.15), life: rand(0.6, 1.1), add: 0.05, u0: 0.2, u1: 0.7 }) } SIGNS.blood(t, s * 0.85, y) },
  dragon: (t, s, y) => { wings(t, s * 1.2, 'ember', 'flame2'); column(t, s, y, 'fire'); quake(t, s) },
  omen: (t, s, y) => { evilEye(t, null); column(t, s, y, 'shade', 60) },
  ruin: (t, s, y) => { for (let i = 0; i < 6; i++) falls(off(t, rand(-0.9, 0.9), rand(0.1, 0.5)), 0.24 + i * 0.07, 'stone', null, { slant: 0.05, size: t.h }); quake(t, s * 1.5, { chips: 30, size: 200 }); later(0.35, () => vfx.about(t.x, t.y, () => quake(t, s, { chips: 14 }))); smoke(t.x, y, s, { n: 12, ramp: 'dust', flat: 0.35, speed: [120, 320], alpha: 0.5 }) },
  hydra: (t, s, y) => { for (const [i, k] of [-1, 0, 1].entries()) slit(t.x + k * 14 * s, y, t.x + k * 66 * s, t.y - (74 - Math.abs(k) * 22) * s, s, { ramp: 'poison', width: 24, drawTime: 0.22, life: 0.8, delay: i * 0.08, bend: 26 * (k || 0.6), add: 0.5, hot: false }); mark(t.x, y, s, { sprite: 'splat', ramp: 'poison', size: 190, life: 1.7, add: 0.3 }); smoke(t.x, y, s, { n: 10, ramp: 'poison', flat: 0.4, speed: [50, 170], alpha: 0.42 }) },
  fallen: (t, s, y) => { above(t, () => slit(t.x + 60 * s, t.y - 400 * s, t.x, y, s, { ramp: 'shadow', width: 40, drawTime: 0.1, life: 0.7 })); wings(t, s * 1.25, 'dark', 'feather'); feathers(t, s, { n: 22, ramp: 'dark' }); quake(t, s * 1.2, { chips: 20 }) },
  boneking: (t, s, y) => { for (const k of [-1, 1]) risen('bone')({ ...t, x: t.x + k * 58 * s }, s, y); for (let i = 0; i < 9; i++) { const a = -Math.PI + (i / 8) * Math.PI; slit(t.x + Math.cos(a) * 40 * s, y, t.x + Math.cos(a) * 88 * s, y + Math.sin(a) * 70 * s, s, { ramp: 'bone', width: 11, drawTime: 0.18, life: 0.9, delay: i * 0.02, add: 0.3, hot: false }) } },
  reaper: (t, s) => { arc(t.x, t.y, s, -0.4, { ramp: 'shadow', radius: 124, width: 34, sweep: 4.4, sweepTime: 0.2, life: 0.8, echo: true }); smoke(t.x, footOf(t), s, { n: 14, ramp: 'dark', flat: 0.4, speed: [50, 190], alpha: 0.6, life: [0.9, 1.6] }); inflow(t.x, t.y, s, { n: 20, ramp: 'ice', sprite: 'wisp', dur: 0.6, reach: [90, 170], size: [14, 26] }) },
  darkfire: (t, s, y) => { column(t, s, y, 'fire', 90); column(t, s, y, 'shade', 130); ring(t.x, y, s, 'crimson', { from: 40, to: 300, squash: 0.36, life: 0.7 }) },
  inferno: (t) => { for (const k of [-0.62, 0, 0.62]) wonder('eruption', off(t, k), 0.16, { delay: Math.abs(k) * 0.2, power: 0.7 }) },
  wyvern: (t, s, y) => { wings(t, s * 1.35, 'dust', 'smoke2'); for (const dy of [0, -26, -52]) slit(t.x - 150 * s, y + dy * s - 30 * s, t.x + 150 * s, y + dy * s, s, { ramp: 'steel', width: 7, drawTime: 0.12, life: 0.4, delay: -dy * 0.002 }); SIGNS.dragon(t, s * 0.8, y) },
  void: (t, s, y) => { vfx.emit('top', { x: t.x, y: t.y - 10 * s, sprite: 'glow', ramp: 'dark', size: 60 * s, end: 210 * s, life: 1.1, add: 0, alpha: 0.95, u0: 0.85, u1: 1, rot: 0, fade: 0.15 }); inflow(t.x, t.y - 10 * s, s, { n: 34, ramp: 'arcane', sprite: 'star', dur: 0.8, reach: [110, 210], size: [8, 18], swirl: 4 }); ring(t.x, t.y - 10 * s, s, 'shade', { sprite: 'ring', from: 230, to: 70, life: 0.9, alpha: 0.95 }); for (let i = 0; i < 4; i++) lightning(t.x + rand(-90, 90) * s, t.y - rand(30, 110) * s, t.x, t.y, s, { ramp: 'arcane', width: 3, life: 0.14, delay: i * 0.14, branches: 1 }); ring(t.x, y, s, 'arcane', { sprite: 'rune', from: 60, to: 260, squash: 0.4, life: 1 }) },
  // 1 January 2027
  standard: (t, s, y) => { for (const k of [-2, -1, 0, 1, 2]) banner(k % 2 ? 'metal' : 'gold')({ ...t, x: t.x + k * 44 * s }, s * (k ? 0.85 : 1.2), y); horn(t, 'gold') },
  maestro: (t, s, y) => { staves(t, 190, 'bolt')(t, s, y); if (!rich()) return; for (const k of [-1, 0, 1]) later(0.15 + 0.1 * (k + 1), () => vfx.about(t.x, t.y, () => lightning(t.x + k * 90 * s, t.y - 300 * s, t.x + k * 120 * s, y, s, { width: 6, life: 0.2, branches: 3 }))) },
  corpses: (t, s, y) => { for (const k of [-1.1, -0.4, 0.4, 1.1]) later(Math.abs(k) * 0.12, () => combatFX.play('hands', t.x + k * 70 * s, y, { at: 0.94, size: t.h * 0.6 })); quake(t, s * 1.4, { chips: 24, size: 200, ramp: 'bone' }); smoke(t.x, y, s, { n: 12, ramp: 'dark', flat: 0.35, speed: [60, 200], alpha: 0.5 }) },
  siren: (t, s, y) => { for (const delay of [0, 0.12, 0.24, 0.36]) ring(t.x, t.y - 10 * s, s, delay % 0.24 ? 'winter' : 'arcane', { from: 30, to: 320, squash: 0.5, life: 0.7, delay }); for (let i = 0; i < 16 + extra(12); i++) vfx.emit('top', { x: t.x + rand(-90, 90) * s, y, sprite: 'bubble', ramp: 'ice', vy: -rand(90, 240) * s, turb: 20 * s, size: rand(10, 24) * s, delay: rand(0, 0.4), life: rand(0.7, 1.2), alpha: 0.8, u0: 0.05, u1: 0.5 }) },
  pendulum: (t, s, y) => { above(t, () => { for (const [i, k] of [-1, 1, -0.6, 0.6, 0].entries()) { slit(t.x, t.y - 230 * s, t.x + k * 90 * s, t.y - 60 * s, s, { ramp: 'gold', width: 5, drawTime: 0.05, life: 0.3, delay: i * 0.2 }); vfx.emit('top', { x: t.x + k * 90 * s, y: t.y - 56 * s, sprite: 'core', ramp: 'arcane', size: 54 * s, end: 40 * s, delay: i * 0.2, life: 0.32, u0: 0.1, u1: 0.5, rot: 0 }) } }); ring(t.x, t.y, s, 'arcane', { sprite: 'rune2', from: 240, to: 60, life: 1, rot: -0.9 }); column(t, s, y, 'arcane', 60) },
  tyrant: (t, s, y) => { quake(t, s * 1.6, { chips: 32, size: 230 }); for (let i = 0; i < 7; i++) { const a = -Math.PI + (i / 6) * Math.PI; slit(t.x + Math.cos(a) * 46 * s, y, t.x + Math.cos(a) * 128 * s, y + Math.sin(a) * 104 * s, s, { ramp: 'fire', width: 15, drawTime: 0.14, life: 0.9, delay: i * 0.03 }) } column(t, s, y, 'crimson', 120) },
}
export const SIGN_OF = {
  p1_079: 'standard', p1_081: 'maestro', p2_078: 'corpses', p2_079: 'siren', p2_080: 'pendulum', p2_081: 'tyrant',
  p1_022: 'blood', p1_023: 'hoard', p1_029: 'oracle', p1_024: 'colossus', p1_025: 'phoenix', p1_026: 'angel', p1_027: 'king', p1_028: 'storm', p1_030: 'altar', p1_038: 'moon', p1_039: 'sun', p1_040: 'order', p1_055: 'paladin',
  p2_022: 'bats', p2_023: 'dragon', p2_029: 'omen', p2_024: 'ruin', p2_025: 'hydra', p2_026: 'fallen', p2_027: 'boneking', p2_028: 'reaper', p2_030: 'darkfire', p2_038: 'inferno', p2_039: 'wyvern', p2_040: 'void', p2_055: 'bats',
}

/* ── What it does as it arrives, one drawing for each effect ── */

/** The dragons breathe on them; everybody else strikes as what they are. */
function assail(theme, unit, from, list, d, o) {
  if (unit.voice === 'dragon' && !still()) { list.forEach((t, i) => { later((o.delay || 0) + i * 0.05, () => combatFX.projectile(from, t, 'fireball', 0, null, { flight: d * 1000, school: 'fire', size: t.h, over: 12 })); wonder('eruption', t, d, { delay: (o.delay || 0) + i * 0.05, power: 0.55 }) }); return }
  each(THEMES[theme].strike, list, d, { from, ...o })
}

/** Its hour has come: a hand goes round a dial on the floor. */
const hourly = (ramp) => (t, s, y) => { mark(t.x, y, s, { sprite: 'rune2', ramp, add: 1, size: 130, squash: 0.42, life: 1, spin: 1.6, rot: 0, u: [0.1, 0.5] }); ring(t.x, y, s, ramp, { from: 30, to: 140, squash: 0.36, life: 0.5 }); embers(t.x, y, s, { n: 12, ramp, rise: [50, 140] }) }

export const ARRIVALS = {
  TAUNT: ({ t, at, ramp }) => on(t, (o, s, y) => { combatFX.play('shield', o.x, o.y, { size: o.h }); ring(o.x, y, s, ramp, { from: 170, to: 60, squash: 0.36, life: 0.4 }); quake(o, s * 0.8, { chips: 6, size: 90 }) }, at),
  CHARGE: ({ t, at, theme }) => on(t, (o, s, y) => { march(THEMES[theme].ramp)(o, s, y); if (theme === 'beast') pounce(o, s); else glare(o.x, o.y, s, -Math.PI / 2, { ramp: 'metal', length: 200 }) }, at),
  LIFESTEAL: ({ t, at }) => on(t, (o, s) => { inflow(o.x, o.y, s, { n: 16, ramp: 'crimson', sprite: 'drop', dur: 0.45, reach: [60, 120], size: [9, 16] }); ring(o.x, o.y, s, 'crimson', { from: 130, to: 40, life: 0.4 }) }, at),
  IMMUNE_FIRST_TURN: ({ t, at, theme, light: bright }) => { if (bright && theme !== 'arcane') combatFX.play('ward', t.x, t.y, { delay: at, size: t.h }); else on(t, (o, s, y) => { smoke(o.x, o.y, s, { n: 10, ramp: bright ? 'ice' : 'dark', size: [40, 64], speed: [14, 60], alpha: 0.5, life: [0.8, 1.3] }); ring(o.x, y, s, THEMES[theme].ramp, { from: 40, to: 150, squash: 0.36, life: 0.6 }) }, at) },
  // What it will do as it dies is already on it
  DEATH_REBORN: ({ t, at, ramp }) => on(t, (o, s, y) => { ring(o.x, y, s, ramp, { from: 40, to: 130, squash: 0.36, life: 0.9, alpha: 0.8 }); embers(o.x, y, s, { n: 18, ramp: ramp === 'fire' ? 'ember' : ramp, rise: [50, 150], life: [0.9, 1.5] })
    // Its soul leaves it, turns round and comes back
    coil(o.x, y, s, { ramp: ramp === 'bone' ? 'ice' : ramp, radius: 38, height: 130, turns: 2, width: 9, rise: 0.7, life: 1.1 })
    inflow(o.x, o.y, s, { n: 12, ramp: ramp === 'bone' ? 'ice' : ramp, sprite: 'wisp', dur: 0.5, reach: [70, 130], size: [14, 24] })
  }, at + 0.1),
  DEATH_SUMMON: ({ t, at, ramp, theme }) => on(t, (o, s, y) => { for (const k of [-1, 1]) { mark(o.x + k * 34 * s, y, s, { sprite: 'crack', ramp, add: 0.7, size: 60, squash: 0.42, life: 1.1, alpha: 0.8 }); smoke(o.x + k * 34 * s, y, s, { n: 3, ramp: 'dark', alpha: 0.4 }) } if (theme !== 'steel') combatFX.play('hands', o.x, y, { at: 0.94, size: o.h * 0.55 }); else sparks(o.x, y, s, { n: 16, speed: [100, 320], floor: y + 3 }) }, at + 0.1),
  DEATH_DAMAGE_ALL: ({ t, at }) => on(t, (o, s, y) => { mark(o.x, y, s, { sprite: 'crack', ramp: 'ember', add: 1, size: 130, squash: 0.42, life: 1.4, alpha: 0.9, u: [0.1, 0.7] }); embers(o.x, y, s, { n: 14, rise: [30, 110] }) }, at + 0.1),
  DAMAGE_TARGET_ENEMY: ({ t, at }) => on(t, (o, s) => { for (let i = 0; i < 4; i++) vfx.emit('top', { x: o.x + rand(-26, 26) * s, y: o.y + 20 * s, sprite: 'wisp', ramp: 'shadow', vy: -rand(60, 130) * s, turb: 12 * s, size: rand(22, 32) * s, end: 8 * s, rot: -Math.PI / 2, delay: i * 0.08, life: 0.9, alpha: 0.7, u0: 0.05, u1: 0.55 }) }, at + 0.1),
  DEATH_HEAL: ({ t, at }) => on(t, (o, s, y) => { ring(o.x, o.y - 40 * s, s, 'holy', { from: 20, to: 120, life: 0.5 }); embers(o.x, y, s, { n: 14, ramp: 'heal', rise: [40, 120] }) }, at + 0.1),
  DEATH_BUFF: ({ t, at }) => on(t, (o, s, y) => { mark(o.x, y, s, { sprite: 'sigil', ramp: 'crimson', add: 1, size: 130, squash: 0.42, life: 1.2, spin: -1, rot: 0, u: [0.1, 0.5] }); embers(o.x, y, s, { n: 12, ramp: 'crimson', rise: [40, 120] }) }, at + 0.1),
  // What it goes on doing while it stands: shown as it comes, and again each time (triggerMagic)
  ...Object.fromEntries(['VERSE_GROW', 'VERSE_STRIKE', 'VERSE_DAMAGE_ALL'].map(effect => [effect, ({ t, at }) => on(t, song, at + 0.1)])),
  ...Object.fromEntries(['TURN_HEAL_ALL', 'TURN_STRIKE', 'TURN_GROW', 'TURN_DRAW'].map(effect => [effect, ({ t, at, ramp }) => on(t, hourly(ramp), at + 0.1)])),
  AVENGE: ({ t, at }) => on(t, (o, s, y) => { for (const k of [-1, 1]) mark(o.x + k * 40 * s, y, s, { sprite: 'glow', ramp: 'crimson', add: 1, size: 60, squash: 0.42, life: 1, alpha: 0.9 }); inflow(o.x, o.y, s, { n: 14, ramp: 'ice', sprite: 'wisp', dur: 0.6, reach: [70, 130], size: [14, 22] }) }, at + 0.1),
  HEAL_SPARK: ({ t, at }) => on(t, (o, s, y) => { ring(o.x, o.y, s, 'holy', { from: 40, to: 130, life: 0.5 }); sparks(o.x, o.y, s, { n: 16, ramp: 'gold', speed: [90, 300], floor: y + 3 }) }, at + 0.1),
  THORNS: ({ t, at }) => on(t, (o, s, y) => { for (let i = 0; i < 9; i++) { const a = -Math.PI + (i / 8) * Math.PI; slit(o.x + Math.cos(a) * 40 * s, y - 8 * s, o.x + Math.cos(a) * 74 * s, y + Math.sin(a) * 60 * s, s, { ramp: 'metal', width: 9, drawTime: 0.1, life: 0.6, delay: i * 0.012 }) } }, at),
  TRAMPLE: ({ t, at }) => on(t, (o, s) => { glare(o.x, o.y, s, -Math.PI / 2, { ramp: 'metal', length: 240 }); for (const delay of [0, 0.09]) slit(o.x, o.y + 20 * s, o.x, o.y - 150 * s, s, { ramp: 'metal', width: 12, drawTime: 0.1, life: 0.4, delay }) }, at),
  CLEAVE: ({ t, at, ramp }) => on(t, (o, s) => arc(o.x, o.y, s, -Math.PI / 2, { ramp: ramp === 'gold' ? 'metal' : ramp, radius: 104, width: 26, sweep: 3.4, sweepTime: 0.16, life: 0.5, echo: true }), at),
  POISON: ({ t, at }) => on(t, (o, s, y) => { for (let i = 0; i < 9; i++) vfx.emit('top', { x: o.x + rand(-34, 34) * s, y, sprite: 'bubble', ramp: 'poison', vy: -rand(50, 130) * s, turb: 12 * s, size: rand(8, 18) * s, delay: rand(0, 0.3), life: 0.9, alpha: 0.9, u0: 0.05, u1: 0.5 }); mark(o.x, y, s, { sprite: 'splat', ramp: 'poison', size: 110, life: 1.3, alpha: 0.8 }) }, at),
  // What it does now, once, if it came from the hand
  LEGION: ({ t, at, own }) => { own.forEach((a, i) => later(at + i * 0.05, () => siphon(a, t, 'holy', { n: 2, ms: 380, size: 54 }))); on(t, banner('gold'), at + 0.35) },
  AVENGER: ({ t, at }) => on(t, (o, s) => inflow(o.x, o.y, s, { n: 30, ramp: 'ice', sprite: 'wisp', dur: 0.7, reach: [110, 220], size: [16, 28], swirl: 3 }), at),
  SIPHON_STRONGEST: ({ t, at, strongest: to }) => { if (to) { wonder('bloodbond', to, 0.24, { delay: at }); later(at + 0.24, () => siphon(to, t, 'blood', { n: 5, ms: 460, size: 70 })) } },
  BOUNCE_STRONGEST: ({ t, at, strongest: to }) => { on(t, song, at); if (to) wonder('farewell', to, 0.24, { delay: at }) },
  SILENCE_STRONGEST: ({ at, strongest: to }) => { if (to) wonder('hush', to, 0.24, { delay: at }) },
  STRIKE_STRONGEST: ({ t, at, theme, unit, strongest: to, d }) => { if (to) assail(theme, unit, t, [to], d, { delay: at }) },
  DAMAGE_ALL_ENEMIES: ({ t, at, theme, unit, foes, d }) => assail(theme, unit, t, foes, d, { delay: at }),
  DESTROY_STRONGEST: ({ at, theme, strongest: to, d }) => { if (to) { later(at, () => dim(to, 0.6, 1100)); wonder(theme === 'holy' ? 'wrath' : 'reap', to, d, { delay: at }) } },
  FREEZE_ALL_ENEMIES: ({ at, foes, foeBox, d }) => { later(at, () => gale(foeBox)); each('frost', foes, d, { delay: at }) },
  FREEZE_STRONGEST: ({ t, at, theme, strongest: to, d }) => { if (to) { wonder(theme === 'web' ? 'web' : theme === 'holy' ? 'bind' : 'frost', to, d, { delay: at, from: t }); if (theme === 'holy') wonder('frost', to, d, { delay: at + 0.1, power: 0.6 }) } },
  DAMAGE_ENEMY_HERO: ({ t, at, theme, unit, rival, d }) => { if (!rival) return; if (SIGN_OF[String(unit.id).slice(0, 6)] === 'omen') later(at, () => evilEye(off(rival, 0, 0.4), rival)); else assail(theme === 'steel' ? 'blood' : theme, unit, t, [rival], d, { delay: at }) },
  DRAIN_ENEMY_HERO: ({ at, rival, caster }) => later(at, () => siphon(rival, caster, 'blood', { n: 6, ms: 460, size: 84 })),
  GAIN_ARMOR: ({ at, caster }) => wonder('oath', caster, 0.2, { delay: at }),
  HEAL_TARGET: ({ t, at, healed, light: bright }) => {
    // Whom it cures may still be to be chosen: the light is in its hands already
    on(t, (o, s, y) => { beam(o, { ramp: bright ? 'holy' : 'poison', width: 44, life: 0.8, alpha: 0.5 }); ring(o.x, y, s, bright ? 'heal' : 'poison', { from: 30, to: 150, squash: 0.36, life: 0.6 }); embers(o.x, y, s, { n: 16, ramp: bright ? 'heal' : 'poison', rise: [50, 140], side: 30 }) }, at)
    healed.forEach(a => wonder(bright ? 'cure' : 'gravecure', a, 0.24, { delay: at }))
  },
  HEAL_ALL_ALLIES: ({ t, at, caster, own }) => { on(t, (o, s, y) => { for (const delay of [0, 0.14, 0.28]) ring(o.x, y, s, 'heal', { from: 40, to: 380, squash: 0.36, life: 0.7, delay }) }, at); [caster, ...own].forEach((a, i) => wonder('cure', a, 0.24, { delay: at + 0.08 + i * 0.04, power: 0.6 })) },
  BUFF_ALL_ALLIES: ({ t, at, theme, own }) => { const { ramp } = THEMES[theme]; later(at, () => horn(t, ramp)); own.forEach((a, i) => on(a, banner(ramp), at + 0.12 + i * 0.05)) },
  WEAKEN_ENEMIES: ({ t, at, theme, foes }) => { later(at, () => horn(t, theme === 'poison' ? 'poison' : 'shadow')); if (theme === 'poison') each('plague', foes, 0.2, { delay: at }); else each('maul', foes, 0.16, { delay: at }) },
  SUMMON_ALLIES: ({ at, came, light: bright }) => came.forEach((a, i) => on(a, bright ? banner('gold') : risen('dark'), at + i * 0.1)),
  RAISE_FALLEN: ({ at, came, light: bright }) => came.forEach((a, i) => on(a, risen(bright ? 'holy' : 'dark'), at + i * 0.16)),
  SHIELD_ALLIES: ({ t, at, own }) => { on(t, (o, s, y) => ring(o.x, y, s, 'holy', { from: 40, to: 380, squash: 0.36, life: 0.7 }), at); own.forEach((a, i) => on(a, wall, at + 0.1 + i * 0.05)) },
  DRAW_CARD: ({ at, theme, caster }) => pages(caster, theme === 'blood' || theme === 'death' || theme === 'bone' ? 'crimson' : THEMES[theme].ramp, at + 0.05),
}
/** What a unit carries, whoever brought it to the field; the rest it does only as it is played. */
const CARRIED = new Set(['TAUNT', 'CHARGE', 'LIFESTEAL', 'IMMUNE_FIRST_TURN', 'DEATH_REBORN', 'DEATH_SUMMON', 'DEATH_DAMAGE_ALL', 'DAMAGE_TARGET_ENEMY',
  'DEATH_HEAL', 'DEATH_BUFF', 'VERSE_GROW', 'VERSE_STRIKE', 'VERSE_DAMAGE_ALL', 'TURN_HEAL_ALL', 'TURN_STRIKE', 'TURN_GROW', 'TURN_DRAW', 'AVENGE', 'HEAL_SPARK', 'THORNS', 'TRAMPLE', 'CLEAVE', 'POISON'])

/** What a unit does each time it is its moment: a spell of its side ('VERSE'), or the start of its turn ('TURN'). */
export function triggerMagic(unit, t, kind) {
  const does = unit.effects?.find(e => e?.type === kind)
  if (does && t) on(t, kind === 'VERSE' ? song : hourly(THEMES[themeOf(unit)].ramp))
}
/** The effects of a card on arrival that hurt somebody: their wounds wait for it to land. */
export const HARMS = ['STRIKE_STRONGEST', 'DAMAGE_ALL_ENEMIES', 'DESTROY_STRONGEST', 'DAMAGE_ENEMY_HERO', 'DRAIN_ENEMY_HERO']
/** Seconds what it does takes to land, once it begins: it begins as the unit is about to touch the floor. */
const REACH = 0.24, BEGINS = -0.12
const LANDING = paramOf('entry.land', 'landing') / 1000

/* ── When each thing reaches whom it strikes, in seconds: their wounds and their falls wait for it ── */
const SHAPES = { SPELL_DAMAGE_RANGED: 'ranged', SPELL_DAMAGE_MELEE: 'melee', SPELL_DAMAGE_EVERYONE: 'everyone', SPELL_DAMAGE_ALL: 'all' }
/** An area spell, by its effect. */
export const AREA_LANDS = { ...Object.fromEntries(Object.entries(SHAPES).map(([effect, shape]) => [effect, cueOf(`spell.area-${shape}`).impactMs / 1000])), SPELL_RECKON: cueOf('spell.area-all').impactMs / 1000, SPELL_DESTROY_ALL: 0.2, SPELL_JUDGE: 0.2 }
/** A power that strikes a side (the sneeze has its own time: heroMotion.js). */
export const POWER_LANDS = 0.24
/** What a unit does as it comes in. */
export const ENTRY_LANDS = LANDING + BEGINS + REACH
export const harms = (unit) => !!unit?.effects?.some(e => HARMS.includes(e.effect))
/** Which of those that came in was played: the one that was in the hand. unknown: online, the rival's hand is not seen, so whoever raises others, else the first. */
export const playedOf = (entered, hand, unknown) => entered.find(unit => hand.has(unit.id))
  || (unknown && (entered.find(unit => unit.effects?.some(e => e.effect === 'RAISE_FALLEN')) || entered[0])) || null

/**
 * A unit sets foot on the field in `at` seconds. played: it came from the hand, and does what it does then.
 * field: foes, own (the others), came (with it), healed: places; strongest: the place of the enemy it hits; caster, rival: the heroes; foeBox.
 */
export function arrivalMagic(unit, t, at, played, field) {
  const theme = themeOf(unit), { ramp } = THEMES[theme], id = String(unit.id).slice(0, 6), grand = isGrand(unit)
  const does = [...new Set((unit.effects || []).map(e => e?.effect))].filter(effect => ARRIVALS[effect] && (played || CARRIED.has(effect)))
  if (grand && played) {
    later(Math.max(0, at - 0.1), () => dim(t, 0.6, 1500))
    on(t, (o, s, y) => {
      mark(o.x, y, s, { sprite: 'sigil', ramp, add: 1, size: 230, squash: 0.42, alpha: 0.9, life: 1.7, spin: 0.6, rot: 0, u: [0.1, 0.5] })
      quake(o, s * 1.15, { chips: 16, size: 160 })
      light(o.x, o.y, o.h * 3, { fire: 'fire', crimson: 'blood', poison: 'poison', shadow: 'shadow', arcane: 'arcane', bolt: 'lightning' }[ramp] || 'holy', { life: 1 })
      SIGNS[SIGN_OF[id]]?.(o, s * 1.1, y)
    }, at)
    later(at, () => combatFX.shake(13, Math.PI / 2))
  }
  if (!does.length) return
  const ctx = { ...field, t, unit, theme, ramp, light: id.startsWith('p1_'), d: REACH }
  // One after the other, or they would be one blur: what it carries, and then what it does
  let wait = at + (grand && played ? 0.12 : 0)
  for (const effect of does.sort((a, b) => CARRIED.has(b) - CARRIED.has(a))) {
    ARRIVALS[effect]({ ...ctx, at: HARMS.includes(effect) ? Math.max(0, at + BEGINS) : wait })
    if (CARRIED.has(effect)) wait += 0.09
  }
}
