/*
 * The magic, each one as what it is: thunder and meteors fall from the sky, the dead come out of the
 * floor, a touch closes on whom it touches, stolen life goes from the victim to the thief, and a cure
 * comes down as light. Nothing here is thrown by a hand, except what somebody would throw.
 *
 *   comes(t, d, o)   the d seconds before it lands: where it comes from
 *   lands(t, o)      the instant it lands, and what it leaves
 *
 * t: { x, y (the middle), h } of whom it is about, in the page's px; o: { power: 1 for one alone, less for
 * each of many; from: the same as t, of who casts it }. ramp: its palette, for the still glow that stands
 * for it with reduced motion. Who uses which: choreography/cues/wonders.js. Only pictures: no rule, no
 * sound and no time of the match is here.
 */
import { arc, debris, embers, extra, flash, inflow, light, lightning, mark, outline, pick, pillar, rand, rich, ring, scaleOf, shafts, slit, smoke, sparks, TAU } from './kit.js'
import { curse, drain, element, heal, heater, shield, strike } from './effects.js'
import { combatFX } from './combat.js'
import { vfx } from './target.js'

const SKY = 430 // px over whom it falls on, for s = 1: out of the picture for most of the field
const later = (seconds, what) => setTimeout(what, seconds * 1000)
const footOf = (t) => t.y + t.h * 0.42
const many = (o) => (o?.power ?? 1) < 0.8
/** What hangs in the air over somebody, however high, is as far away as they are. */
const above = (t, draw) => combatFX.over(t.x, t.y, draw)
/** The same place, `dx` and `dy` heights away. */
const off = (t, dx, dy = 0) => ({ ...t, x: t.x + dx * t.h, y: t.y + dy * t.h })
/** A piece of drawing that falls on the place and is there d seconds from now. */
const drops = (t, d, piece, { from = SKY, slant = 0, delay = 0 } = {}) => {
  const s = scaleOf(t.h), life = Math.max(0.08, d - delay), high = from * s
  above(t, () => vfx.emit('top', { x: t.x - slant * high, y: t.y - high, vx: (slant * high) / life, vy: high / life, delay, life, fade: 0, u0: 0, u1: 0.3, ...piece }))
}
/** Something with a body and a trail falls from the sky on the place. */
const falls = (t, d, kind, school, { slant = 0.28, from = SKY, size = t.h } = {}) => {
  const s = scaleOf(t.h)
  combatFX.projectile({ x: t.x - slant * from * s, y: t.y - from * s }, { x: t.x, y: t.y }, kind, 0, null, { flight: Math.max(150, d * 1000), school, size, plain: true })
}
/** Where it will land glows on the floor, more and more. */
const omen = (t, d, ramp, { size = 110, add = 1, alpha = 0.7 } = {}) => {
  const s = scaleOf(t.h)
  vfx.emit('ground', { x: t.x, y: footOf(t), sprite: 'glow', ramp, size: size * 0.3 * s, end: size * s, aspect: -0.42, rot: 0, life: d + 0.12, alpha, add, u0: 0.5, u1: 0.12, fade: 0.7 })
}
/** The sky closes over the place. */
const clouds = (t, d, { ramp = 'smoke', crackles = 0 } = {}) => {
  const s = scaleOf(t.h), y = t.y - 250 * s
  above(t, () => {
    for (const dx of [-62, -20, 24, 66]) smoke(t.x + dx * s, y + rand(-14, 14) * s, s, { n: 2, ramp, size: [54, 84], grow: 1.35, speed: [6, 26], rise: 0, life: [d + 0.35, d + 0.75], alpha: 0.72, delay: [0, d * 0.4] })
    for (let i = 0; i < crackles; i++) lightning(t.x + rand(-70, 70) * s, y + rand(-10, 20) * s, t.x + rand(-70, 70) * s, y + rand(-10, 24) * s, s, { width: 2.4, life: 0.09, delay: d * (0.25 + i * 0.28), branches: 1, rough: 12 })
  })
}
/** A beam of light from the top of the hall down to the floor. */
const beam = (t, { ramp = 'holy', width = 70, life = 0.8, alpha = 0.75, delay = 0, high = SKY } = {}) => above(t, () => pillar(t.x, footOf(t), scaleOf(t.h), { ramp, width, height: high, life, alpha, delay }))
/** Life (or gold, or cards) that leaves one and goes to another, in a thread over the heads. */
export function siphon(from, to, school = 'blood', { n = 4, ms = 420, size = 60 } = {}) {
  if (!from || !to) return
  for (let i = 0; i < n; i++) later(i * 0.075, () => combatFX.projectile(off(from, rand(-0.16, 0.16), rand(-0.2, 0.2)), to, 'spark', 0, null, { flight: ms, school, size, over: 34 + i * 16 }))
}
const quake = (t, s, { chips = 14, size = 120, ramp = 'stone' } = {}) => {
  const y = footOf(t)
  mark(t.x, y, s, { sprite: 'crack', ramp: 'soot', size, squash: 0.42, alpha: 0.8, life: 1.8 })
  debris(t.x, y - t.h * 0.06, s, { n: chips, ramp, floor: y + 2, up: [120, 380], speed: 230 })
  smoke(t.x, y, s, { n: chips * 0.6, ramp: 'dust', flat: 0.35, speed: [60, 200], rise: 10, alpha: 0.46 })
}
/** Feathers that rock their way down. */
const feathers = (t, s, { n = 10, ramp = 'bone', wide = 70, from = 170 } = {}) => above(t, () => {
  for (let i = 0; i < extra(n); i++) vfx.emit('top', { x: t.x + rand(-wide, wide) * s, y: t.y - rand(from * 0.4, from) * s, sprite: 'feather', ramp, vx: rand(-24, 24) * s, vy: rand(48, 96) * s, turb: 20 * s, freq: 0.03, size: rand(13, 21) * s, spin: rand(-2.4, 2.4), delay: rand(0, 0.4), life: rand(1, 1.7), add: ramp === 'dark' ? 0.1 : 0.5, u0: 0.05, u1: 0.6, fade: 0.15 })
})

export const WONDERS = {
  /* ── From the sky ── */
  thunder: { // the clouds close, and it strikes twice where it has struck
    ramp: 'bolt',
    comes: (t, d, o) => { clouds(t, d, { crackles: many(o) ? 0 : 3 }); omen(t, d, 'bolt', { size: 80 }); sparks(t.x, t.y, scaleOf(t.h), { n: 6, ramp: 'bolt', speed: [40, 130], g: -200, life: [0.1, Math.max(0.12, d)], size: [4, 7] }) },
    lands(t, o) {
      const s = scaleOf(t.h), top = t.y - SKY * s
      above(t, () => {
        lightning(t.x + rand(-60, 60) * s, top, t.x, t.y, s, { width: many(o) ? 7 : 11, life: 0.36, branches: many(o) ? 2 : 5, rough: 44 })
        if (!many(o)) lightning(t.x + rand(-110, 110) * s, top, t.x + rand(-8, 8) * s, t.y, s, { width: 6, life: 0.24, delay: 0.15, branches: 3, rough: 40 })
      })
      element('lightning', t.x, t.y, t.h, o)
    },
  },
  judgement: { // a thread of gold weighs them first; then the sky answers
    ramp: 'holy',
    comes: (t, d, o) => { clouds(t, d, { ramp: 'smoke', crackles: 3 }); beam(t, { width: 16, life: d + 0.1, alpha: 0.9 }); mark(t.x, footOf(t), scaleOf(t.h), { sprite: 'sigil', ramp: 'holy', add: 1, size: 120, squash: 0.42, life: d + 0.5, alpha: 0.85, spin: 0.7, rot: 0, u: [0.1, 0.5] }) },
    lands(t, o) { WONDERS.thunder.lands(t, o); beam(t, { width: 52, life: 0.5, alpha: 0.6 }); quake(t, scaleOf(t.h), { chips: 9, size: 130 }) },
  },
  meteor: { // a burning rock, seen from afar, and the crater it leaves
    ramp: 'fire',
    comes: (t, d, o) => { omen(t, d, 'ember', { size: 130 }); falls(t, d, 'fireball', 'meteor', { size: many(o) ? t.h : Math.max(130, t.h * 1.3) }) },
    lands(t, o) { const s = scaleOf(t.h); element('fire', t.x, t.y + t.h * 0.12, t.h, o); quake(t, s, { chips: many(o) ? 7 : 18, size: many(o) ? 90 : 150 }); ring(t.x, footOf(t), s, 'fire', { from: 30, to: many(o) ? 150 : 250, squash: 0.36, life: 0.45, alpha: 0.7 }) },
  },
  firerain: { // small and many, one behind the other
    ramp: 'fire',
    comes(t, d, o) { omen(t, d, 'ember', { size: 90 }); for (let i = 0; i < (many(o) ? 2 : 4); i++) falls(off(t, rand(-0.3, 0.3), rand(0, 0.2)), d * (0.7 + i * 0.22), 'fireball', 'fire', { size: t.h * 0.6, slant: 0.16 }) },
    lands: (t, o) => { element('fire', t.x, t.y, t.h, { ...o, power: (o.power ?? 1) * 0.75 }); embers(t.x, t.y, scaleOf(t.h), { n: extra(10), rise: [-40, 40] }) },
  },
  hail: { // the crypt's blizzard: ice driven aslant, and the frost that holds
    ramp: 'ice',
    comes(t, d, o) {
      const s = scaleOf(t.h)
      for (let i = 0; i < (many(o) ? 4 : 8); i++) drops(off(t, rand(-0.35, 0.35), rand(-0.1, 0.4)), d + rand(-0.05, 0.12), { sprite: 'crystal', ramp: 'ice', size: rand(16, 28) * s, stretch: 1.6, add: 0.6 }, { slant: 0.42, delay: rand(0, d * 0.35) })
      above(t, () => smoke(t.x - 40 * s, t.y - 90 * s, s, { n: 4, ramp: 'ice', dir: 0.9, spread: 0.2, speed: [220, 380], size: [30, 52], rise: 0, alpha: 0.24, add: 0.2, life: [0.4, 0.8] }))
    },
    lands: (t, o) => element('ice', t.x, t.y, t.h, o),
  },
  lance: { // an arrow the priest has blessed, let go by nobody: it comes straight down
    ramp: 'holy',
    comes: (t, d) => { beam(t, { width: 22, life: d + 0.15, alpha: 0.6 }); falls(t, d, 'arrow', null, { slant: 0.1 }); falls(t, d, 'healglow', 'holy', { slant: 0.1, size: t.h * 0.8 }) },
    lands: (t, o) => { strike(t.x, t.y, t.h, { kind: 'arrow', angle: 1.45, damage: 4 }); element('holy', t.x, t.y, t.h, { power: (o.power ?? 1) * 0.7 }) },
  },
  sunray: { // the sun finds a crack in the vault
    ramp: 'solar',
    comes: (t, d) => { omen(t, d, 'solar', { size: 130 }); beam(t, { ramp: 'solar', width: 26, life: d + 0.2, alpha: 0.65 }); above(t, () => vfx.emit('top', { x: t.x, y: t.y - 250 * scaleOf(t.h), sprite: 'star', ramp: 'solar', size: 30 * scaleOf(t.h), end: 170 * scaleOf(t.h), life: d + 0.3, spin: 0.8, u0: 0, u1: 0.3, fade: 0.5 })) },
    lands(t, o) {
      const s = scaleOf(t.h)
      beam(t, { ramp: 'solar', width: many(o) ? 72 : 120, life: 0.85 }); beam(t, { ramp: 'white', width: many(o) ? 22 : 40, life: 0.4 })
      element('holy', t.x, t.y, t.h, o)
      mark(t.x, footOf(t), s, { ramp: 'ember', add: 1, size: 120, alpha: 0.8, life: 1.3, erode: 0.9 })
      embers(t.x, footOf(t), s, { n: extra(22) * (o.power ?? 1), ramp: 'solar', rise: [60, 190], side: 26 })
    },
  },
  wrath: { // the heavens open over one alone
    ramp: 'holy',
    comes(t, d) {
      clouds(t, d, { ramp: 'smoke' }); omen(t, d, 'holy', { size: 160 })
      for (const [dx, w] of [[-0.28, 20], [0.3, 18], [0, 30]]) beam(off(t, dx), { width: w, life: d + 0.15, alpha: 0.55 })
      inflow(t.x, footOf(t), scaleOf(t.h), { n: 14, ramp: 'holy', sprite: 'star', dur: d, reach: [70, 130] })
    },
    lands(t) {
      const s = scaleOf(t.h)
      beam(t, { width: 150, life: 1 }); beam(t, { ramp: 'white', width: 56, life: 0.5 })
      element('holy', t.x, t.y, t.h, { power: 1.25 }); quake(t, s, { chips: 18, size: 160 }); feathers(t, s)
      ring(t.x, footOf(t), s, 'holy', { from: 40, to: 300, squash: 0.36, life: 0.6 })
      combatFX.screenFlash(0xfdedb0, 0.11, 0.35)
    },
  },
  arrows: { // let go high, by a whole company
    ramp: 'metal',
    comes(t, d, o) { for (let i = 0; i < (many(o) ? 2 : 4); i++) { const at = off(t, rand(-0.26, 0.26), rand(-0.16, 0.2)); later(i * 0.035, () => falls(at, d - i * 0.02, 'arrow', null, { slant: 0.3 })) } },
    lands: (t, o) => strike(t.x, t.y, t.h, { kind: 'arrow', angle: 1.25, damage: many(o) ? 2 : 5 }),
  },
  fate: { // a star lights up over them, and it is an arrow
    ramp: 'gold',
    comes(t, d) { const s = scaleOf(t.h); above(t, () => { vfx.emit('top', { x: t.x, y: t.y - 270 * s, sprite: 'star', ramp: 'gold', size: 20 * s, end: 150 * s, life: d, spin: 2, u0: 0, u1: 0.2, fade: 0.6 }) }); omen(t, d, 'gold'); later(d * 0.55, () => falls(t, d * 0.45, 'arrow', null, { slant: 0, from: 270 })) },
    lands(t) { const s = scaleOf(t.h); above(t, () => slit(t.x, t.y - 300 * s, t.x, footOf(t), s, { ramp: 'gold', width: 20, drawTime: 0.04, life: 0.5 })); strike(t.x, t.y, t.h, { kind: 'arrow', angle: Math.PI / 2, damage: 9 }); element('holy', t.x, t.y, t.h); quake(t, s, { chips: 10 }) },
  },
  axe: { // the headsman's: it is up there one moment too long
    ramp: 'steel',
    comes(t, d) { const s = scaleOf(t.h); omen(t, d, 'soot', { add: 0, size: 130 }); above(t, () => { vfx.emit('top', { x: t.x + 34 * s, y: t.y - 150 * s, sprite: 'plate', ramp: 'steel', size: 40 * s, end: 92 * s, rot: -0.7, spin: 0.5, life: d, alpha: 0.95, u0: 0, u1: 0.5, fade: 0.25 }); vfx.emit('top', { x: t.x + 34 * s, y: t.y - 150 * s, delay: d * 0.6, sprite: 'star', ramp: 'white', size: 20 * s, end: 90 * s, life: d * 0.4, u0: 0, u1: 0.2 }) }) },
    lands(t) { const s = scaleOf(t.h); arc(t.x, t.y, s, Math.PI / 2, { ramp: 'steel', radius: 92, width: 30, sweep: 2.9, sweepTime: 0.06, life: 0.4, echo: true }); strike(t.x, t.y, t.h, { kind: 'heavy', angle: Math.PI / 2, damage: 9 }); sparks(t.x, t.y, s, { n: 22, ramp: 'blood', speed: [160, 520], floor: footOf(t) }); quake(t, s) },
  },
  steelfall: { // blades and stones that somebody pushed off the wall
    ramp: 'steel',
    comes(t, d, o) { const s = scaleOf(t.h); omen(t, d, 'soot', { add: 0 }); falls(t, d, 'stone', null, { slant: 0.2 }); for (let i = 0; i < (many(o) ? 3 : 6); i++) drops(off(t, rand(-0.4, 0.4), rand(-0.1, 0.35)), d + rand(-0.04, 0.12), { sprite: pick(['shard', 'shard2', 'plate']), ramp: 'steel', size: rand(14, 26) * s, stretch: 1.4, spin: rand(-9, 9), add: 0.2 }, { slant: 0.2 }) },
    lands: (t, o) => { strike(t.x, t.y, t.h, { kind: 'stone', angle: 1.3, damage: 5 }); quake(t, scaleOf(t.h), { chips: many(o) ? 7 : 14, ramp: 'steel', size: 100 }) },
  },
  starfall: { // the void lets go of its stars
    ramp: 'arcane',
    comes(t, d, o) { omen(t, d, 'arcane', { size: 120 }); for (let i = 0; i < (many(o) ? 1 : 3); i++) falls(off(t, (i - 1) * 0.12), d * (1 - i * 0.12), 'spark', 'arcane', { slant: -0.24 + i * 0.24 }); ring(t.x, footOf(t), scaleOf(t.h), 'arcane', { sprite: 'rune', from: 170, to: 60, squash: 0.4, life: d, alpha: 0.7 }) },
    lands: (t, o) => { element('arcane', t.x, t.y, t.h, o); quake(t, scaleOf(t.h), { chips: 6, size: 90 }) },
  },
  /* ── Out of the floor ── */
  hallowed: { // the ground itself turns holy under their feet
    ramp: 'holy',
    comes: (t, d) => { mark(t.x, footOf(t), scaleOf(t.h), { sprite: 'sigil', ramp: 'holy', add: 1, size: 130, squash: 0.42, life: d + 1, alpha: 0.9, spin: 0.6, rot: 0, u: [0.1, 0.5] }) },
    lands(t, o) { const s = scaleOf(t.h), y = footOf(t); for (const dx of [-30, 0, 30]) pillar(t.x + dx * s, y, s, { ramp: 'holy', width: dx ? 22 : 46, height: dx ? 110 : 170, life: 0.7, delay: Math.abs(dx) * 0.002 }); embers(t.x, y, s, { n: 26 * (o.power ?? 1), ramp: 'holy', rise: [90, 260], side: 18, life: [0.6, 1.2] }); ring(t.x, y, s, 'holy', { from: 24, to: 170, squash: 0.36, life: 0.45 }); light(t.x, t.y, t.h * 1.8, 'holy', { life: 0.6 }) },
  },
  eruption: { // hell under the flagstones
    ramp: 'fire',
    comes: (t, d) => { mark(t.x, footOf(t), scaleOf(t.h), { sprite: 'crack', ramp: 'ember', add: 1, size: 130, squash: 0.42, life: d + 0.9, alpha: 0.95, u: [0.05, 0.7] }); embers(t.x, footOf(t), scaleOf(t.h), { n: 8, rise: [30, 100], delay: [0, d] }) },
    lands(t, o) { const s = scaleOf(t.h), y = footOf(t); pillar(t.x, y, s, { ramp: 'fire', width: 74, height: 210, life: 0.7 }); for (let i = 0; i < 16 * (o.power ?? 1); i++) vfx.emit('mid', { x: t.x + rand(-26, 26) * s, y, sprite: pick(['flame', 'flame2']), ramp: 'fire', vx: rand(-34, 34) * s, vy: -rand(180, 460) * s, drag: 1.6, size: rand(26, 44) * s, end: rand(40, 70) * s, spin: rand(-2, 2), delay: rand(0, 0.2), life: rand(0.35, 0.65), add: 0.8, erode: 1, u0: 0.05, u1: 0.85, fade: 0 }); element('fire', t.x, t.y, t.h, { power: (o.power ?? 1) * 0.6 }); debris(t.x, y, s, { n: 9, ramp: 'stone', floor: y + 2, up: [160, 420] }) },
  },
  hands: { // they want company
    ramp: 'dark',
    comes: (t, d) => { omen(t, d, 'dark', { add: 0, size: 150, alpha: 0.85 }); combatFX.play('hands', t.x, t.y + t.h * 0.5, { at: 0.94, size: t.h }) },
    lands(t) { const s = scaleOf(t.h), y = footOf(t); quake(t, s, { chips: 9, size: 110 }); for (const dx of [-26, -9, 10, 27]) slit(t.x + dx * s, y, t.x + dx * 0.35 * s, t.y - rand(0, 20) * s, s, { ramp: 'shadow', width: 9, drawTime: 0.1, life: 0.5, bend: dx * 0.4, hot: false, add: 0.4 }); inflow(t.x, y, s, { n: 12, ramp: 'dark', sprite: 'wisp', dur: 0.4, reach: [50, 90], size: [12, 20] }) },
  },
  /* ── A touch ── */
  frost: { // it begins at the feet, and climbs
    ramp: 'ice',
    comes(t, d) {
      const s = scaleOf(t.h), y = footOf(t)
      mark(t.x, y, s, { sprite: 'frost', ramp: 'ice', add: 1, size: 130, squash: 0.42, life: d + 0.9, alpha: 0.7, u: [0.05, 0.4] })
      for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, wait = (i % 3) * d * 0.24; vfx.emit('mid', { x: t.x + Math.cos(a) * 34 * s, y: y - (i % 3) * 30 * s + Math.sin(a) * 9 * s, delay: wait, sprite: 'crystal', ramp: 'ice', size: 5 * s, end: 38 * s, life: Math.max(0.1, d - wait + 0.06), rot: -Math.PI / 2 + Math.cos(a) * 0.5, add: 0.4, u0: 0.05, u1: 0.3, fade: 0.02 }) }
      smoke(t.x, y, s, { n: 5, ramp: 'ice', flat: 0.3, speed: [20, 70], alpha: 0.26, add: 0.15, life: [d, d + 0.5], rise: 2 })
    },
    lands: (t, o) => element('ice', t.x, t.y, t.h, o),
  },
  bind: { // chains of light, or a web, that keep them where they are
    ramp: 'holy',
    comes(t, d, { ramp = 'holy' } = {}) { const s = scaleOf(t.h); for (const [a, b] of [[-1, 0.42], [1, 0.42], [-0.9, -0.5], [0.9, -0.5]]) slit(t.x + a * t.h, t.y + b * t.h, t.x - a * t.h * 0.16, t.y + b * t.h * 0.2, s, { ramp, width: 7, drawTime: d, life: d + 0.5, bend: 14 * a, add: 0.8 }) },
    lands(t, { ramp = 'holy' } = {}) { const s = scaleOf(t.h); for (const dy of [-0.2, 0.04, 0.26]) outline(Array.from({ length: 20 }, (_, i) => { const a = (i / 19) * TAU; return [t.x + Math.cos(a) * 40 * s, t.y + dy * t.h + Math.sin(a) * 11 * s] }), s, { ramp, width: 5, life: 0.9, drawTime: 0.14, delay: (dy + 0.2) * 0.2 }); flash(t.x, t.y, s, ramp, { size: 0.6 }) },
  },
  death: { // five fingers close from above; what they take goes up
    ramp: 'shadow',
    comes(t, d) {
      const s = scaleOf(t.h)
      omen(t, d, 'dark', { add: 0, size: 170, alpha: 0.9 }); clouds(t, d, { ramp: 'dark' })
      above(t, () => { for (const [i, dx] of [-58, -30, 0, 30, 58].entries()) slit(t.x + dx * 1.5 * s, t.y - 260 * s, t.x + dx * 0.55 * s, t.y - (42 - Math.abs(dx) * 0.3) * s, s, { ramp: 'shadow', width: 15, drawTime: d * 0.9, life: d + 0.3, bend: dx * 0.5, delay: i * 0.02, add: 0.35, hot: false }) })
    },
    lands(t, o) { const s = scaleOf(t.h); element('shadow', t.x, t.y, t.h, { power: 1.2 }); above(t, () => { for (let i = 0; i < 5; i++) vfx.emit('top', { x: t.x + rand(-16, 16) * s, y: t.y - 10 * s, sprite: 'wisp', ramp: i % 2 ? 'ice' : 'shadow', vy: -rand(110, 210) * s, turb: 14 * s, freq: 0.05, size: rand(34, 56) * s, end: 12 * s, rot: -Math.PI / 2, delay: i * 0.07, life: rand(0.9, 1.3), alpha: 0.75, u0: 0.05, u1: 0.55, fade: 0.2 }) }) },
  },
  reap: { // one stroke, the width of the row
    ramp: 'shadow',
    comes: (t, d) => { omen(t, d, 'dark', { add: 0, size: 170, alpha: 0.9 }); inflow(t.x, t.y, scaleOf(t.h), { n: 16, ramp: 'dark', sprite: 'wisp', dur: d, reach: [80, 150], size: [14, 24] }) },
    lands(t) { const s = scaleOf(t.h); arc(t.x, t.y, s, 0.5, { ramp: 'shadow', radius: 120, width: 38, sweep: 3.3, sweepTime: 0.11, life: 0.6, echo: true }); arc(t.x, t.y, s, 0.5, { ramp: 'white', radius: 124, width: 9, sweep: 3.1, sweepTime: 0.1, life: 0.3 }); WONDERS.death.lands(t, {}) },
  },
  whisper: { // a word goes round their head, and the abyss they came from takes them back
    ramp: 'shadow',
    comes(t, d) { const s = scaleOf(t.h); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; vfx.emit('top', { x: t.x + Math.cos(a) * 44 * s, y: t.y - 34 * s + Math.sin(a) * 14 * s, sprite: 'wisp', ramp: 'shadow', vx: -Math.sin(a) * 130 * s, vy: Math.cos(a) * 42 * s, swirl: 3, size: rand(18, 28) * s, stretch: 1.5, delay: rand(0, d * 0.4), life: d * 0.8, u0: 0.1, u1: 0.6, fade: 0.3 }) } mark(t.x, footOf(t), s, { sprite: 'sigil', ramp: 'shadow', add: 1, size: 40, grow: 3.6, squash: 0.42, life: d + 0.8, spin: -2.4, rot: 0, u: [0.05, 0.5] }) },
    lands(t) { const s = scaleOf(t.h), y = footOf(t); vfx.emit('ground', { x: t.x, y, sprite: 'glow', ramp: 'dark', size: 60 * s, end: 170 * s, aspect: -0.42, rot: 0, life: 0.8, alpha: 1, add: 0, u0: 0.7, u1: 1, fade: 0.05 }); inflow(t.x, y, s, { n: 24, ramp: 'shadow', sprite: 'wisp', dur: 0.5, reach: [70, 150], size: [12, 22], swirl: 5 }); ring(t.x, y, s, 'shadow', { from: 200, to: 20, squash: 0.4, life: 0.5, alpha: 0.9 }); curse(t.x, t.y, t.h) },
  },
  gag: { // bandages of the grave
    ramp: 'bone',
    comes: (t, d) => WONDERS.bind.comes(t, d, { ramp: 'bone' }),
    lands: (t) => { WONDERS.bind.lands(t, { ramp: 'bone' }); curse(t.x, t.y, t.h); debris(t.x, t.y, scaleOf(t.h), { n: 10, ramp: 'bone', sprites: ['splinter'], floor: footOf(t) }) },
  },
  anathema: { // their blessing is taken off them, and broken
    ramp: 'holy',
    comes(t, d) { const s = scaleOf(t.h); above(t, () => vfx.emit('top', { x: t.x, y: t.y - 74 * s, sprite: 'sigil', ramp: 'holy', size: 30 * s, end: 92 * s, life: d + 0.02, spin: 1.2, u0: 0, u1: 0.3, fade: 0.2 })); embers(t.x, t.y, s, { n: 12, ramp: 'holy', rise: [70, 170], delay: [0, d * 0.7] }) },
    lands(t, o) { const s = scaleOf(t.h), y = t.y - 74 * s; above(t, () => { flash(t.x, y, s, 'holy'); debris(t.x, y, s, { n: 18, ramp: 'gold', floor: footOf(t), speed: 260, up: [40, 240] }); for (const k of [-1, 1]) slit(t.x - 44 * s, y - 44 * k * s, t.x + 44 * s, y + 44 * k * s, s, { ramp: 'crimson', width: 14, life: 0.5, drawTime: 0.07, delay: k > 0 ? 0.08 : 0 }) }); smoke(t.x, y, s, { n: 6, ramp: 'soot', alpha: 0.5 }); strike(t.x, t.y, t.h, { kind: 'blunt', angle: Math.PI / 2, damage: 6 }); ring(t.x, t.y, s, 'holy', { from: 40, to: 210, life: 0.5 }) },
  },
  strings: { // from up there, somebody moves them now
    ramp: 'arcane',
    comes(t, d) { const s = scaleOf(t.h); above(t, () => { for (const [i, [dx, dy]] of [[-34, -8], [-18, -40], [0, -52], [18, -40], [34, -8]].entries()) slit(t.x + dx * 0.4 * s, t.y - 380 * s, t.x + dx * s, t.y + dy * s, s, { ramp: 'arcane', width: 4.5, drawTime: d * 0.8, life: d + 0.9, delay: i * 0.03, bend: dx * 0.6 }) }); mark(t.x, footOf(t), s, { sprite: 'sigil', ramp: 'arcane', add: 1, size: 130, squash: 0.42, life: d + 0.8, spin: -1.4, rot: 0, u: [0.1, 0.5] }) },
    lands(t) { const s = scaleOf(t.h); element('arcane', t.x, t.y, t.h, { power: 0.9 }); curse(t.x, t.y, t.h); ring(t.x, t.y, s, 'crimson', { from: 180, to: 40, life: 0.4, alpha: 0.8 }) },
  },
  venom: { ramp: 'poison', comes: (t, d, { from } = {}) => { if (from) combatFX.projectile(from, t, 'spark', 0, null, { flight: d * 1000, school: 'poison', size: t.h * 0.7, over: 20 }) }, lands: (t, o) => element('poison', t.x, t.y, t.h, o) },
  plague: { // it is in the air already
    ramp: 'poison',
    comes: (t, d) => smoke(t.x, t.y, scaleOf(t.h), { n: 7, ramp: 'poison', size: [40, 66], speed: [10, 40], rise: -6, alpha: 0.5, add: 0.12, life: [d + 0.4, d + 1] }),
    lands(t, o) { const s = scaleOf(t.h); element('poison', t.x, t.y, t.h, o); smoke(t.x, t.y, s, { n: 6, ramp: 'dark', alpha: 0.5, rise: 34 }) },
  },
  web: { ramp: 'bone', comes: (t, d, { from } = {}) => { if (from) combatFX.projectile(from, t, 'spark', 0, null, { flight: d * 1000, school: 'web', size: t.h * 0.8, over: 30 }) }, lands: (t, o) => element('web', t.x, t.y, t.h, o) },
  maul: { ramp: 'blood', comes: (t, d) => omen(t, d, 'soot', { add: 0 }), lands: (t) => { strike(t.x, t.y, t.h, { kind: 'claw', angle: 0.6, damage: 6 }); later(0.1, () => strike(t.x, t.y, t.h, { kind: 'claw', angle: 2.4, damage: 6 })) } },
  cleave: { ramp: 'metal', comes: () => {}, lands: (t) => strike(t.x, t.y, t.h, { kind: 'slash', angle: 0.4, damage: 6 }) },
  bloodletting: { // their own blood leaves them
    ramp: 'crimson',
    comes: (t, d) => { omen(t, d, 'crimson', { size: 120 }); inflow(t.x, t.y, scaleOf(t.h), { n: 10, ramp: 'crimson', dur: d }) },
    lands(t, { from } = {}) { const s = scaleOf(t.h); sparks(t.x, t.y, s, { n: 26, ramp: 'blood', speed: [160, 520], floor: footOf(t), size: [7, 13] }); arc(t.x, t.y, s, 0.7, { ramp: 'crimson', radius: 74, width: 20, life: 0.4 }); mark(t.x, footOf(t), s, { sprite: 'splat', ramp: 'blood', size: 100, life: 1.5, alpha: 0.8 }); siphon(t, from, 'blood', { size: 70 }) },
  },
  prism: { // three rays of one light meet in them
    ramp: 'arcane',
    comes(t, d) { const s = scaleOf(t.h); above(t, () => { for (const [i, ramp] of ['crimson', 'holy', 'winter'].entries()) { const a = -Math.PI / 2 + (i - 1) * 0.85, x = t.x + Math.cos(a) * 190 * s, y = t.y + Math.sin(a) * 190 * s; vfx.emit('top', { x, y, sprite: 'crystal', ramp, size: 14 * s, end: 46 * s, life: d + 0.2, spin: 2, u0: 0, u1: 0.3, fade: 0.2 }); slit(x, y, t.x, t.y, s, { ramp, width: 10, drawTime: 0.1, life: 0.42, delay: Math.max(0, d - 0.1) }) } }) },
    lands: (t, o) => element('arcane', t.x, t.y, t.h, o),
  },
  humble: { // the ceiling is suddenly much lower
    ramp: 'holy',
    comes(t, d) { const s = scaleOf(t.h); omen(t, d, 'holy', { size: 150 }); above(t, () => vfx.emit('top', { x: t.x, y: t.y - 190 * s, vy: (120 * s) / d, sprite: 'sigil', ramp: 'holy', size: 150 * s, end: 96 * s, aspect: 0.4, rot: 0, life: d + 0.06, u0: 0.1, u1: 0.3, fade: 0.1 })); beam(t, { width: 90, life: d + 0.4, alpha: 0.5 }) },
    lands(t) { const s = scaleOf(t.h), y = footOf(t); for (const k of [-1, 0, 1]) above(t, () => slit(t.x + k * 30 * s, t.y - 150 * s, t.x + k * 26 * s, y, s, { ramp: 'holy', width: 20, drawTime: 0.08, life: 0.5 })); for (const delay of [0, 0.1]) ring(t.x, y, s, 'gold', { from: 190, to: 30, squash: 0.3, life: 0.4, delay }); curse(t.x, t.y, t.h); quake(t, s, { chips: 12, ramp: 'gold' }) },
  },
  sacrifice: { // one cut, and it is everybody's problem
    ramp: 'crimson',
    comes(t, d) { const s = scaleOf(t.h); mark(t.x, footOf(t), s, { sprite: 'sigil', ramp: 'crimson', add: 1, size: 150, squash: 0.42, life: d + 1, spin: -1.3, rot: 0, u: [0.1, 0.5] }); drops(t, d, { sprite: 'fang', ramp: 'metal', size: 64 * s, rot: Math.PI }, { from: 170 }) },
    lands(t) { const s = scaleOf(t.h), y = footOf(t); slit(t.x, t.y - 90 * s, t.x, y, s, { ramp: 'crimson', width: 22, drawTime: 0.06, life: 0.5 }); sparks(t.x, t.y, s, { n: 40, ramp: 'blood', speed: [240, 820], floor: y, size: [8, 15] }); for (const delay of [0, 0.1, 0.2]) ring(t.x, y, s, 'crimson', { from: 40, to: 420, squash: 0.36, life: 0.6, delay }); mark(t.x, y, s, { sprite: 'splat', ramp: 'blood', size: 170, life: 1.8, alpha: 0.9 }) },
  },
  chain: { // it holds this one, and then it finds the neighbours
    ramp: 'shade',
    comes(t, d) { const s = scaleOf(t.h); for (const k of [-1, 1]) for (let i = 0; i < 6; i++) vfx.emit('mid', { x: t.x + k * (150 - i * 24) * s, y: t.y + Math.sin(i * 1.3) * 12 * s, sprite: 'ring', ramp: 'metal', size: 24 * s, end: 20 * s, aspect: i % 2 ? 0.5 : 0.9, rot: i % 2 ? 0 : 0.5, delay: d * 0.14 * i, life: d * (1 - 0.14 * i) + 0.35, u0: 0.1, u1: 0.5, fade: 0.1 }) },
    lands(t) { const s = scaleOf(t.h); ring(t.x, t.y, s, 'shade', { from: 150, to: 30, life: 0.25 }); for (const k of [-1, 1]) { lightning(t.x, t.y, t.x + k * 170 * s, t.y + rand(-20, 20) * s, s, { width: 5, life: 0.22, branches: 2 }); slit(t.x, t.y, t.x + k * 150 * s, t.y, s, { ramp: 'shadow', width: 15, drawTime: 0.1, life: 0.5 }) } debris(t.x, t.y, s, { n: 14, ramp: 'metal', floor: footOf(t), speed: 260 }); element('shadow', t.x, t.y, t.h, { power: 0.8 }) },
  },
  serenade: { // five lines and a tune go round them, and they forget what they were angry about
    ramp: 'arcane',
    comes(t, d, { from } = {}) { const s = scaleOf(t.h); if (from) siphon(from, t, 'arcane', { ms: Math.max(200, d * 800), n: 3, size: 54 }); for (let i = 0; i < 5; i++) ring(t.x, t.y + (i - 2) * 15 * s, s, i % 2 ? 'arcane' : 'gold', { from: 170, to: 76, squash: 0.3, life: d + 0.3, delay: i * 0.03, alpha: 0.7 }) },
    lands(t, { from } = {}) { const s = scaleOf(t.h); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; vfx.emit('top', { x: t.x + Math.cos(a) * 52 * s, y: t.y - 30 * s + Math.sin(a) * 18 * s, vx: -Math.sin(a) * 110 * s, vy: Math.cos(a) * 34 * s - 30 * s, swirl: 3, sprite: 'star', ramp: i % 2 ? 'gold' : 'arcane', size: rand(12, 20) * s, delay: i * 0.03, life: 0.9, u0: 0, u1: 0.4, fade: 0.5 }) } curse(t.x, t.y, t.h); siphon(t, from, 'arcane', { n: 3, ms: 420, size: 54 }) },
  },
  shriek: { // the note only dogs and glasses hear
    ramp: 'winter',
    comes(t, d) { const s = scaleOf(t.h); for (let i = 0; i < 4; i++) ring(t.x, t.y, s, i % 2 ? 'arcane' : 'winter', { from: 230 - i * 30, to: 24, life: d * 0.6, delay: d * 0.12 * i, alpha: 0.9 }) },
    lands(t) { const s = scaleOf(t.h); flash(t.x, t.y, s, 'winter'); debris(t.x, t.y, s, { n: 26, ramp: 'ice', sprites: ['shard', 'crystal'], floor: footOf(t), speed: 420 }); for (const delay of [0, 0.07, 0.14]) ring(t.x, t.y, s, 'arcane', { from: 20, to: 260, life: 0.35, delay }); element('arcane', t.x, t.y, t.h, { power: 0.8 }) },
  },
  hush: { // a rest, in the middle of their best phrase
    ramp: 'dark',
    comes(t, d) { const s = scaleOf(t.h); for (const [i, dy] of [-26, -13, 0, 13, 26].entries()) slit(t.x - 88 * s, t.y + dy * s, t.x + 88 * s, t.y + dy * s, s, { ramp: 'gold', width: 4, drawTime: d * 0.6, life: d + 0.25, delay: i * 0.02 }) },
    lands(t) { const s = scaleOf(t.h); for (const k of [-1, 1]) slit(t.x + k * 11 * s, t.y - 52 * s, t.x + k * 11 * s, t.y + 40 * s, s, { ramp: 'arcane', width: 20, drawTime: 0.06, life: 0.7 }); ring(t.x, t.y, s, 'dark', { from: 190, to: 40, life: 0.4, add: 0 }); curse(t.x, t.y, t.h) },
  },
  farewell: { // the last verse walks them to the door
    ramp: 'arcane',
    comes(t, d) { const s = scaleOf(t.h); mark(t.x, footOf(t), s, { sprite: 'rune2', ramp: 'arcane', add: 1, size: 130, squash: 0.42, life: d + 0.6, spin: 2, rot: 0, u: [0.1, 0.5] }); embers(t.x, footOf(t), s, { n: 14, ramp: 'arcane', rise: [60, 170], delay: [0, d * 0.7] }) },
    lands(t) { const s = scaleOf(t.h), y = footOf(t); for (const ramp of ['arcane', 'gold']) for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + (ramp === 'gold' ? 0.35 : 0); vfx.emit('top', { x: t.x + Math.cos(a) * 44 * s, y: y - i * 9 * s, vx: -Math.sin(a) * 190 * s, vy: -rand(190, 320) * s, swirl: 5, sprite: 'streak', ramp, size: 30 * s, end: 8 * s, delay: i * 0.025, life: 0.6, u0: 0, u1: 0.45, fade: 0.4 }) } ring(t.x, y, s, 'arcane', { from: 30, to: 170, squash: 0.36, life: 0.5 }) },
  },
  /* ── Help ── */
  cure: { // light that comes down on them, and settles
    ramp: 'heal',
    comes(t, d) { const s = scaleOf(t.h); omen(t, d, 'heal', { size: 130 }); beam(t, { ramp: 'heal', width: 34, life: d + 0.5, alpha: 0.4 }); for (let i = 0; i < 9; i++) drops(off(t, rand(-0.3, 0.3), rand(-0.2, 0.3)), d + 0.05, { sprite: i % 3 ? 'glow' : 'star', ramp: i % 3 ? 'heal' : 'holy', size: rand(9, 18) * s, turb: 9 * s }, { from: rand(120, 230), delay: rand(0, d * 0.4) }) },
    lands: (t, o) => heal(t.x, t.y, t.h, o),
  },
  gravecure: { // the dead mend their own: it rises from under them, cold
    ramp: 'shade',
    comes(t, d) { const s = scaleOf(t.h), y = footOf(t); mark(t.x, y, s, { sprite: 'sigil', ramp: 'poison', add: 1, size: 120, squash: 0.42, life: d + 0.8, spin: -1, rot: 0, u: [0.1, 0.5] }); for (let i = 0; i < 9; i++) vfx.emit('top', { x: t.x + rand(-34, 34) * s, y: y + rand(-4, 10) * s, sprite: 'wisp', ramp: i % 2 ? 'poison' : 'ice', vy: -rand(70, 150) * s, turb: 14 * s, freq: 0.05, size: rand(20, 32) * s, end: 8 * s, rot: -Math.PI / 2, delay: rand(0, d * 0.6), life: rand(0.5, 0.9), alpha: 0.7, u0: 0.05, u1: 0.55, fade: 0.2 }) },
    lands: (t, o) => { heal(t.x, t.y, t.h, { power: (o.power ?? 1) * 0.8 }); ring(t.x, footOf(t), scaleOf(t.h), 'shadow', { from: 40, to: 150, squash: 0.36, life: 0.5 }) },
  },
  anvil: { // three blows of the hammer, and the last one holds
    ramp: 'metal',
    comes(t, d) { const s = scaleOf(t.h); for (const k of [0.3, 0.65]) later(d * k, () => vfx.about(t.x, t.y, () => { sparks(t.x, t.y, s, { n: 14, speed: [160, 460], floor: footOf(t), dir: -Math.PI / 2, spread: 1.4 }); flash(t.x, t.y, s, 'metal', { size: 0.6 }); ring(t.x, t.y, s, 'steel', { from: 14, to: 80, life: 0.18 }) })) },
    lands(t) { const s = scaleOf(t.h); sparks(t.x, t.y, s, { n: 30, speed: [220, 680], floor: footOf(t), dir: -Math.PI / 2, spread: 1.5 }); flash(t.x, t.y, s, 'metal'); mark(t.x, footOf(t), s, { ramp: 'ember', add: 1, size: 100, life: 1, alpha: 0.7 }) },
  },
  oath: { // a shield closes round them, smaller and smaller, until it is theirs
    ramp: 'armor',
    comes(t, d) { const s = scaleOf(t.h); omen(t, d, 'gold'); for (const [k, delay] of [[1.7, 0], [1.3, d * 0.4]]) outline(heater(t.x, t.y, s * k), s, { ramp: 'gold', width: 5, drawTime: d * 0.5, life: d * 0.6 + 0.15, delay, alpha: 0.7 }) },
    lands(t) { const s = scaleOf(t.h); shield(t.x, t.y, t.h); quake(t, s, { chips: 8, size: 110 }); ring(t.x, footOf(t), s, 'gold', { from: 30, to: 170, squash: 0.36, life: 0.45 }) },
  },
  bloodbond: { // what is spilt comes back to whoever spilt it
    ramp: 'crimson',
    comes: (t, d, { from } = {}) => { if (from) siphon(from, t, 'blood', { ms: Math.max(200, d * 800), n: 3 }); mark(t.x, footOf(t), scaleOf(t.h), { sprite: 'sigil', ramp: 'crimson', add: 1, size: 120, squash: 0.42, life: d + 0.8, spin: -1.1, rot: 0, u: [0.1, 0.5] }) },
    lands(t) { const s = scaleOf(t.h); drain(t.x, t.y, t.h); ring(t.x, footOf(t), s, 'crimson', { from: 40, to: 160, squash: 0.36, life: 0.5 }); pillar(t.x, footOf(t), s, { ramp: 'crimson', width: 48, height: 130, life: 0.8, alpha: 0.5 }) },
  },
  double: { // a mirror passes, and there are two of them
    ramp: 'arcane',
    comes(t, d) { const s = scaleOf(t.h); for (const k of [-1, 1]) slit(t.x + 60 * k * s, t.y - 62 * s, t.x + 60 * k * s, t.y + 56 * s, s, { ramp: 'winter', width: 8, drawTime: d * 0.6, life: d + 0.3 }); inflow(t.x, t.y, s, { n: 14, ramp: 'arcane', sprite: 'rune', dur: d, reach: [60, 110] }) },
    lands(t) { const s = scaleOf(t.h); for (const k of [-1, 1]) { flash(t.x + 46 * k * s, t.y, s, 'arcane', { size: 0.8 }); ring(t.x + 46 * k * s, t.y, s, 'winter', { from: 20, to: 130, life: 0.35 }) } debris(t.x, t.y, s, { n: 16, ramp: 'ice', sprites: ['shard', 'crystal'], floor: footOf(t), speed: 280 }) },
  },
  crown: { // it comes down slowly: it is heavy
    ramp: 'gold',
    comes(t, d) { const s = scaleOf(t.h); beam(t, { ramp: 'gold', width: 60, life: d + 0.7, alpha: 0.45 }); drops(off(t, 0, -0.42), d, { sprite: 'ring', ramp: 'gold', size: 84 * s, end: 54 * s, aspect: 0.36, rot: 0 }, { from: 190 }); for (const k of [-1, 0, 1]) drops(off(t, k * 0.17, -0.5), d, { sprite: 'star', ramp: 'gold', size: 22 * s }, { from: 190 }) },
    lands(t) { const s = scaleOf(t.h); above(t, () => { shafts(t.x, t.y - 42 * s, s, { ramp: 'gold', n: 13, length: 170, width: 24, life: 1.1 }); outline(Array.from({ length: 20 }, (_, i) => { const a = (i / 19) * TAU; return [t.x + Math.cos(a) * 24 * s, t.y - 46 * s + Math.sin(a) * 7 * s] }), s, { ramp: 'gold', width: 7, life: 1.2, drawTime: 0.1 }) }); embers(t.x, t.y - 40 * s, s, { n: extra(20), ramp: 'gold', sprite: 'star', size: [8, 15], rise: [-30, 60] }) },
  },
  lionheart: { // it beats twice, and then it has a mane
    ramp: 'gold',
    comes(t, d) { const s = scaleOf(t.h); omen(t, d, 'gold'); for (const k of [0.25, 0.6]) later(d * k, () => vfx.about(t.x, t.y, () => { ring(t.x, t.y, s, 'crimson', { from: 16, to: 90, life: 0.3 }); flash(t.x, t.y, s, 'crimson', { size: 0.6 }) })) },
    lands(t) { const s = scaleOf(t.h), y = footOf(t); above(t, () => shafts(t.x, t.y - 20 * s, s, { ramp: 'gold', n: 17, length: 150, width: 26, life: 0.9 })); flash(t.x, t.y, s, 'gold'); ring(t.x, y, s, 'gold', { from: 30, to: 190, squash: 0.36, life: 0.5 }); sparks(t.x, t.y, s, { n: 26, speed: [180, 560], floor: y }) },
  },
  grace: { // strength that comes down, as if deserved
    ramp: 'gold',
    comes: (t, d) => { beam(t, { ramp: 'gold', width: 34, life: d + 0.4, alpha: 0.5 }); omen(t, d, 'gold') },
    lands: (t) => { beam(t, { ramp: 'gold', width: 70, life: 0.6 }); ring(t.x, footOf(t), scaleOf(t.h), 'gold', { from: 30, to: 150, squash: 0.36, life: 0.45 }) }, // (the board shows the strength it leaves)
  },
}

/** A wonder, over somebody: comes, and d seconds later lands. delay: seconds before it begins. */
export function wonder(name, t, d, { delay = 0, ...o } = {}) {
  const one = WONDERS[name]
  if (!one || !t || !combatFX.ready) return
  const run = () => {
    combatFX.wonder(one, t, () => one.comes(t, d, { power: 1, ...o }), true)
    later(d, () => combatFX.wonder(one, t, () => one.lands(t, { power: 1, ...o })))
  }
  delay ? later(delay, run) : run()
}
export { above, beam, clouds, falls, feathers, footOf, later, off, omen, quake, rich }
