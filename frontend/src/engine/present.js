/*
 * The engine shows the fight: it takes the place of the figures and of the effects over the cards
 * (choreography/presenter.js, vfx/target.js) for as long as it is on the screen, and answers for them in
 * the page's pixels. The scores, the recipes of the effects, the sounds and the times are the ones of
 * always; here is only what a figure of the scene does its own way: how it dies, and what no card does.
 *
 *   const leave = present(engine)   // and leave(), or engine.dispose(), gives the fight back
 */
import { deathOf } from '../choreography/causes.js'
import { presenter } from '../choreography/presenter.js'
import { combatSettings } from '../choreography/settings.js'
import { spellFX } from '../components/SpellFX.js'
import { voices } from '../audio/voices.js'
import { reducedMotion } from '../utils/heroMotion.js'
import { combatFX } from '../vfx/combat.js'
import { debris, embers, flash, mark, ring, scaleOf, smoke, sparks } from '../vfx/kit.js'
import { vfx } from '../vfx/target.js'
import { cardById } from '../holograms/figures.js'
import { BOUNCE, BUCKLE, DROP } from './poses.js'
import { swings } from './trail.js'
import { plotOf } from './plots.js'
import { BASE, LEAN, LIFT, SLOTS, heroOfSide, rowCentre, rowsCentre, slotOf } from './layout.js'

const SIDE = { player1: 'mine', player2: 'theirs' }
const ROOM = 1.25 // how much of its slot across what goes round a unit may take: it leaves its neighbours in sight
const PIECES = { stone: 44, ice: 26, legendary: 40 } // how many a figure breaks into; the other deaths leave none
/* What the sparks of a dance are drawn with (holograms/dances.js): the colours of the effects */
const SPARKS = { smoke: 'dust', void: 'shadow', shard: 'crimson', star: 'gold', coin: 'gold', flame: 'fire', leaf: 'leaf', snow: 'ice', spark: 'metal', ember: 'ember', ray: 'holy' }

const GRUNT = 90 // ms after the blow lands: the breath leaves them once it has been felt

export function present(engine) {
  const { fight, fx } = engine

  /* ── Where things are on the page ── */

  /** What stands in a place of the hall, resting: { x, y (its middle), h (what the effects over it are measured by) }. */
  const standing = ({ x, z }, tall, ground, room = Infinity) => {
    const { lens } = fx, feet = lens.see({ x, y: ground, z }), head = lens.see({ x, y: ground + tall * Math.cos(LEAN), z: z - tall * Math.sin(LEAN) })
    const h = (feet.y - head.y) * 1.09
    return { x: feet.x, y: feet.y - h * 0.46, h: Math.min(h, room / (lens.per * feet.depth)) }
  }
  const places = {
    /** Where a unit rests, or will when it gets there: the match as it was last told, before it is on the screen. */
    unit(id) {
      const { arrangement: a } = engine, one = a && fight.seen?.units.find(u => u.id === id)
      if (!one) return null
      const tall = (engine.minis.get(id)?.shared.body.height ?? 1.3) * a.unitScale
      return standing(slotOf(a, one.row, one.index, one.count), tall, LIFT, a.spacing * ROOM)
    },
    hero(key) {
      const { arrangement: a } = engine
      if (!a) return null
      const spot = heroOfSide(a, SIDE[key])
      return standing(spot, (engine.minis.get(`hero:${key}`)?.shared.body.height ?? 1.4) * spot.scale, 0)
    },
    /** What a row takes, or both rows of a side: the whole of it, with who stands there. */
    lane(key, lane) {
      const { arrangement: a } = engine
      if (!a) return null
      const { lens } = fx, half = (SLOTS * a.spacing) / 2, tall = 1.25 * a.unitScale
      const names = (lane ? [lane] : ['melee', 'ranged']).map(name => `${SIDE[key]}.${name}`), rows = names.map(row => a.z[row]), middles = names.map(row => rowCentre(a, row))
      const near = Math.max(...rows), far = Math.min(...rows), middle = (Math.min(...middles) + Math.max(...middles)) / 2
      const left = lens.see({ x: Math.min(...middles) - half, y: 0, z: near }), right = lens.see({ x: Math.max(...middles) + half, y: 0, z: near })
      const top = lens.see({ x: middle, y: LIFT + tall * Math.cos(LEAN), z: far - tall * Math.sin(LEAN) }).y, bottom = lens.see({ x: middle, y: 0, z: near + BASE.radius }).y
      return { x: (left.x + right.x) / 2, y: (top + bottom) / 2, w: right.x - left.x, h: bottom - top }
    },
    middle() {
      const { arrangement: a } = engine
      if (!a) return null
      const { x, y } = fx.lens.see({ x: rowsCentre(a), y: 0, z: a.middle })
      return { x, y, h: 0 }
    },
    /** The place of what an element of the board stands for. */
    rect(el) {
      const id = el?.closest?.('[data-card-id]')?.dataset.cardId, key = el?.closest?.('[data-hero]')?.dataset.hero || el?.closest?.('[data-hero-stage]')?.dataset.heroStage
      const at = id ? places.unit(id) : key ? places.hero(key) : null
      if (!at) return null
      const width = at.h * 0.72
      return { left: at.x - width / 2, top: at.y - at.h / 2, right: at.x + width / 2, bottom: at.y + at.h / 2, width, height: at.h }
    },
  }

  /* ── The figures ── */

  const drawn = () => !engine.gone && !engine.lost && !!engine.field
  const bodyOf = (key) => engine.bodies.find(b => b.key === key) || null
  const figures = {
    active: drawn,
    has: (id) => drawn() && id != null && !!fight.who(id),
    act: (move) => (drawn() ? fight.act(move) : false),
    cueOf: (id) => fight.cueOf(id),
    weaponOf: (key) => (drawn() && fight.who(`hero:${key}`)?.weapon) || null,
    bodyOf(key) {
      const body = key && drawn() ? bodyOf(key) : null
      return body && { x: body.x, y: body.y }
    },
    stir() {}, // (who must kneel or rise reads it in the field)
    cast({ flies, drawn: seen, ...spell }) {
      if (!drawn()) return null
      const weapon = figures.weaponOf(spell.key), sizeOf = (to) => Math.min(150, to?.h || 110)
      // One that no effect of the board draws on its way: a bolt of its school to each row it falls on
      const throws = flies ? ({ from, to, flight }) => to && combatFX.projectile(from, to, 'spark', flight, null, { flight, over: 0, school: spell.school, size: sizeOf(to), weapon })
        // One that comes from the sky or out of the floor: what is seen to leave a giant weapon is its own light
        : weapon && !seen ? ({ from, to, flight }) => combatFX.streak(from, to, weapon, { flight, size: sizeOf(to) }) : null
      return fight.cast({ ...spell, throws })
    },
    dance: (key, id) => drawn() && fight.dance(key, id, ({ x, y }, look) => {
      if (!look || !vfx.ready) return
      const s = scaleOf(120), ramp = SPARKS[look.sprite] || 'gold'
      if (look.sprite === 'smoke') smoke(x, y, s, { n: 3, ramp: 'dust', alpha: 0.4, rise: 14 })
      else embers(x, y, s, { n: 8, ramp, spread: 14, rise: [30, 90], life: [0.4, 0.9] })
    }),
    fall: (key) => { if (drawn()) fight.fall(key) },
    diagnostics: () => engine.diagnostics(),
    drawn: () => (drawn() ? engine.drawn : null),
    hurt: (key, heal) => { if (drawn()) fight.flinch(`hero:${key}`, heal, 4) },
    /** The figures of cards that may come soon are made ahead, one at a time, while the page has nothing to do. */
    prefetch(cardIds) {
      const cards = cardIds.map(cardById).filter(Boolean)
      const next = () => {
        const card = cards.shift()
        if (!card || engine.gone || !engine.figures) return
        engine.figures.picture(engine.figures.of(card))
        idle(next)
      }
      idle(next)
    },
  }

  /* ── What the figures do their own way ── */

  const dies = (kind) => (entry, scene, run) => { fight.dies(scene.id, kind, { ...entry.params, dur: entry.dur }, { speed: run.speed, angle: scene.angle }) }
  const nothing = () => {}
  const ops = {
    // No card goes anywhere: it is the figure that acts (figures.act and cast)
    lunge: nothing, rise: nothing, windUp: nothing, castPose: nothing, headbutt: nothing, drawBow: nothing,
    'die.stone': dies('stone'), 'die.freeze': dies('ice'), 'die.silhouette': dies('lightning'), 'die.melt': dies('melt'), 'die.ascend': dies('holy'),
    'die.burn': dies('fire'), 'die.thrown': dies('thrown'), 'die.fail': dies('machine'), 'die.legend': dies('legendary'),
    /** It breaks: its own pieces fall as the figure goes (breaks), and here the dust rises and the floor gives a little. */
    'die.crumble'(entry, { place }) {
      combatFX.death(place.x, place.y, { size: place.h * 0.6 })
      combatFX.play('puff', place.x, place.y + place.h * 0.34, { size: place.h })
      if (!reducedMotion() && combatSettings.shake) combatFX.shake(5, Math.PI / 2)
    },
    /** The hall goes dark round where a great spell lands, and the numbers do not. */
    'camera.dim'({ params: p = {}, dur }, scene, run) {
      const at = scene.to || scene.from || places.middle()
      if (at) fx.gloom(at, p.depth ?? 0.6, dur / (run?.speed || 1))
    },
  }

  /** The figure comes apart: pieces of its own colours, or of what it turned into, fall on the floor and roll. */
  const breaks = (mini, kind) => {
    const most = PIECES[kind] || (mini.hero ? PIECES.stone : 0)
    if (!most || reducedMotion()) return
    const cold = kind === 'ice', gold = kind === 'legendary', body = bodyOf(mini.hero ? mini.key : `card:${mini.key}`)
    fx.shatter(fight.piecesOf(mini, Math.round(most * fx.budget.chunks / 640) + 8), {
      size: mini.scale * 0.075, from: body && { x: body.x, y: body.y }, tint: cold ? [0.72, 0.9, 1.1] : gold ? [1.1, 0.86, 0.42] : [0.62, 0.58, 0.52], keeps: cold || gold ? 0.25 : 0.4, glow: gold ? 0.55 : cold ? 0.12 : 0, up: cold || gold ? 1.5 : 1,
    })
    if (mini.hero) spellFX.dust(body.x, body.y + body.h * 0.4, body.h * 0.9, { n: 14, delay: 0 })
  }

  const awayFor = (id) => fight.awayFor(id)
  const soon = (ms, what) => setTimeout(() => { if (drawn() && !document.hidden) what() }, ms)

  /**
   * A hero takes a blow, `ms` from now: the first draws sparks off their armour, the second drives them to
   * the ground, and the third throws them on it: the hall goes dark round them, they
   * grunt, the knees raise the dust, and where the back strikes the ground of theirs (plots.js) flies up.
   */
  const reels = ({ id, side }, level, ms) => {
    const key = id.slice(5), own = side === 'mine'
    const hall = () => (fight.who(id)?.actor?.away && bodyOf(id)) || places.hero(key) // (who went to strike is hurt where they are)
    soon(ms, () => {
      const at = hall()
      if (!at) return
      const s = scaleOf(at.h) * (0.8 + level * 0.2), foot = at.y + at.h * 0.44
      vfx.about(at.x, at.y, () => {
        flash(at.x, at.y, s, 'metal', { size: 0.6 + level * 0.25 })
        sparks(at.x, at.y, s, { n: 8 + level * 9, ramp: 'metal', speed: [200, 380 + level * 160], floor: foot })
        ring(at.x, at.y, s, 'crimson', { from: 24, to: 90 + level * 55, life: 0.3 + level * 0.06, alpha: 0.4 + level * 0.1 })
        if (level > 1) smoke(at.x, foot, s, { n: 5 + level * 2, ramp: 'dust', flat: 0.4, speed: [50, 150], alpha: 0.4 })
      })
      combatFX.shake(level * 4.5, side === 'mine' ? Math.PI / 2 : -Math.PI / 2)
      // The red at the edge of one's sight, more of it each time: only for the player's own hero
      if (own) combatFX.screenFlash(0x6a0a10, 0.08 + level * 0.07, 0.35 + level * 0.15)
      if (level === 3) fx.gloom(at, 0.62, 1500)
    })
    if (level < 2) return
    if (level === 3) {
      const earth = () => { const hero = fight.seen?.heroes.find(h => h.id === id); return hero ? plotOf(hero).ramp : 'dust' }
      soon(ms + GRUNT, () => voices.grunt(key))
      for (const [when, much, wide] of [[BUCKLE, 0.6, 0.7], [DROP + BOUNCE, 0.45, 1]]) { // the knees, and the back again after it bounces
        soon(ms + when, () => {
          const at = hall()
          if (!at) return
          const s = scaleOf(at.h), foot = at.y + at.h * 0.44
          vfx.about(at.x, at.y, () => {
            smoke(at.x, foot, s, { n: 6, ramp: 'dust', flat: 0.35, speed: [40, 150 * wide], rise: 8, alpha: much * 0.8, life: [0.4, 0.9] })
            debris(at.x, foot - at.h * 0.04, s, { n: 5, ramp: 'stone', floor: foot, up: [60, 190 * much], speed: 130 * wide })
          })
          combatFX.shake(3, Math.PI / 2)
        })
      }
      soon(ms + DROP, () => {
        const at = hall()
        if (!at) return
        const s = scaleOf(at.h), foot = at.y + at.h * 0.44
        vfx.about(at.x, at.y, () => embers(at.x, foot - at.h * 0.05, s, { n: 22, ramp: earth(), spread: 56, rise: [90, 260], life: [0.6, 1.4] }))
      })
    }
    soon(ms + (level === 3 ? DROP : 330), () => { // where the knee, or all of them, strikes the stone
      const at = hall()
      if (!at) return
      const s = scaleOf(at.h) * (level === 3 ? 1.35 : 0.85), foot = at.y + at.h * 0.44
      vfx.about(at.x, at.y, () => {
        mark(at.x, foot, s, { sprite: 'crack', ramp: 'soot', size: level === 3 ? 150 : 84, squash: 0.42, alpha: 0.8, life: level === 3 ? 2.6 : 1.3 })
        debris(at.x, foot - at.h * 0.08, s, { n: level === 3 ? 20 : 8, ramp: 'stone', floor: foot, up: [110, level === 3 ? 380 : 220], speed: 220 })
        smoke(at.x, foot, s, { n: level === 3 ? 14 : 6, ramp: 'dust', flat: 0.35, speed: [70, 220], rise: 12, alpha: 0.5, life: [0.6, 1.3] })
        if (level === 3) ring(at.x, foot, s, 'dust', { from: 30, to: 230, squash: 0.36, life: 0.45, alpha: 0.6 })
      })
      if (level === 3) combatFX.shake(14, Math.PI / 2)
    })
  }
  /** And gets up, in `long` ms: the dust runs off them, and their own fire comes back. */
  const rises = ({ id, side }, long, ms) => {
    const ramp = side === 'mine' ? 'gold' : 'crimson'
    for (const [k, much] of [[0.04, 6], [0.32, 8], [0.62, 12], [0.82, 18]]) {
      soon(ms + long * k, () => {
        const at = places.hero(id.slice(5))
        if (!at) return
        const s = scaleOf(at.h), foot = at.y + at.h * 0.44
        vfx.about(at.x, at.y, () => {
          smoke(at.x, foot, s, { n: 3, ramp: 'dust', flat: 0.4, speed: [20, 80], alpha: 0.32 })
          embers(at.x, foot - at.h * 0.1, s, { n: much, ramp, spread: 30, rise: [40, 130], life: [0.7, 1.3] })
          if (k > 0.8) ring(at.x, foot, s, ramp, { from: 30, to: 170, squash: 0.36, life: 0.5, alpha: 0.6 })
        })
      })
    }
  }

  fight.scores = {
    reels,
    rises,
    stays: (id) => (id.startsWith('hero:') ? 1400 : deathOf(id, awayFor(id)).stays),
    lands: ({ id, side, card }, ms) => {
      const place = places.unit(id)
      if (place) combatFX.arrive(place, { mana: card?.mana || 0, legendary: card?.rarity === 'Legendary', faction: side === 'mine' || id.startsWith('p1_') ? 'luz' : 'trevas', delay: ms / 1000 })
    },
    breaks,
    swings: (mini, act, target) => { if (!reducedMotion()) swings(engine, mini, act, target) },
    answered: (id, value, ms) => {
      const place = places.unit(id)
      if (place) combatFX.floatNumber(place.x, place.y, value, 'damage', { key: `card:${id}`, delay: ms / 1000 })
    },
  }
  fight.seen = fight.told // (the last match told, which may still be on its way to the screen)
  fx.take()
  const leave = presenter.take({ figures, places, ops, awayFor, answerIn: (id) => fight.answerIn(id), mark: (id) => { if (!engine.gone) engine.mark(id) }, settle: () => { if (!engine.gone) engine.settle() } })
  return engine.leave = () => {
    leave()
    fx.leave?.()
    fight.scores = null
    engine.leave = null
  }
}

const idle = (what) => (window.requestIdleCallback ? window.requestIdleCallback(what, { timeout: 2000 }) : setTimeout(what, 60))
