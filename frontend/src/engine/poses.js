/*
 * What a figure does in the fight, moment by moment: the blow struck in person, what it lets go, the
 * answer, the wound, the landing, each way of dying. Only numbers, with no scene and no page (they are
 * checked in tests/engineActs.test.mjs): each one takes the ms since it began and fills `b`, the whole
 * body, and `p`, its joints (holograms/body.js); actors.js puts them on the figure. They are the gestures
 * of the figures over the cards (holograms/stage.js), with their weight: it gathers, it touches at the very
 * instant the match counts the blow, it holds there, and it goes through.
 */
import { running, striking } from '../holograms/body.js'

const { sin, PI, max, min, floor } = Math
export const clamp = (v, a, b) => max(a, min(b, v))
export const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))
const out = (t) => 1 - (1 - clamp(t, 0, 1)) ** 3
const lerp = (a, b, t) => a + (b - a) * t

/* In ms: the weapon coming down, what is left of the blow, the way home and turning back there; what follows a shot (a unit's, a hero's) */
const SWING = 70, THROUGH = 200, HOME = 380, SETTLE = 180, TAIL = 300, HERO_TAIL = 650
const TOUCH = 0.8 // how far the weapon has gone when it touches
const SPRING = 48 // ms it takes to go from one shape to another (gathered, let go, on the floor): quick, and not in one frame
export const WOUND = 380
export const FALL_MS = 260 // from above, down to its base (cues/board.js, entry.land)
const GIVE = 340 // and how long its weight takes to settle
const SLUMP = 380 // how long a body takes to give way

/**
 * The whole body: how far it is on its way to where it strikes from (way), how high off the floor (hop, in
 * its own height), what it turns to ('stand', 'target' or 'home') and how much, how it bends, twists and
 * squashes; push: thrown along the blow; tip: falling over, in radians; shake: aside, in its own height.
 */
export const body = () => ({ way: 0, hop: 0, to: null, turn: 0, yaw: 0, bend: 0, twist: 0, sx: 1, sy: 1, step: 0, charge: 0, flash: 0, push: 0, tip: 0, shake: 0, jolt: 0, x: 0 })
/** What death does to its colours: how much of a stone of that tint, how much is gone, from the top or all over. */
export const look = () => ({ stone: 0, tint: null, reveal: 1, dissolve: 0, gone: false })

/* ── A blow struck in person ── */

/** How long the pose holds as the blow lands: the harder, the longer. */
const holdOf = (damage) => clamp(52 + damage * 9, 70, 130)
/** A blow struck in person that lands D ms from now: it sets off, runs up to its target and brakes with the weapon already up. */
export const blowOf = (D, damage) => ({ style: 'melee', D, leaves: min(90, D * 0.14), lands: D - 150, hold: holdOf(damage), stay: 0 })
/** When it starts for home, and when it is there. */
const leavesFor = (a) => a.D + a.hold + THROUGH + a.stay
export const homeAt = (a) => leavesFor(a) + HOME

/** How far a run has got, `k` (0 to 1) of its time gone: it gathers speed, keeps it and brakes at the end. */
const START = 0.24, BRAKE = 0.16, PACE = 1 / (1 - (START + BRAKE) / 2)
export const ran = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k < START ? (PACE * k * k) / (2 * START) : k < 1 - BRAKE ? PACE * (k - START / 2) : 1 - (PACE * (1 - k) ** 2) / (2 * BRAKE))

/** a: see blowOf. stride: the phase of its steps. Returns whether it is still at it. */
export function blow(a, e, b, p, joints, stride) {
  const { D, leaves, lands } = a, home = leavesFor(a)
  b.turn = 1
  if (e < leaves) { // it leans into its run
    const k = ease(e / leaves)
    b.to = 'stand'; b.turn = k
    b.sy = 1 - 0.07 * k; b.sx = 1 + 0.05 * k; b.bend = 0.16 * k; b.twist = -0.2 * k
    p.dip += 0.04 * k
  } else if (e < lands) { // it runs, and its weapon goes up as it gets there
    const k = (e - leaves) / (lands - leaves), low = 1 - ease((e - leaves) / SPRING), late = ease(k * 2 - 1), full = min(1, k * 6)
    b.to = 'stand'; b.way = ran(k); b.step = 1
    b.sy = 1 - 0.07 * low; b.sx = 1 + 0.05 * low
    b.bend = lerp(lerp(0.16, 0.34, full), 0.2, late); b.twist = lerp(-0.2 + 0.12 * full * sin(stride), -0.6, late)
    running(stride, p)
    striking('melee', { drawn: late }, p, joints)
  } else if (e < home) { // it coils, the weapon comes down and touches at D; it holds, goes through and stands there
    b.to = 'target'; b.way = 1
    const k = ease((e - lands) / max(1, D - SWING - lands)), after = e - D - a.hold
    const thrown = e < D ? TOUCH * clamp((e - D + SWING) / SWING, 0, 1) ** 2 : lerp(TOUCH, 1, out(after / 80)), gone = 0.6 * ease((after - 70) / (THROUGH - 70))
    b.bend = lerp(lerp(0.2, -0.38, k), 0.5, thrown) * (1 - gone); b.twist = lerp(lerp(-0.6, -0.95, k), 0.75, thrown) * (1 - gone)
    const stretch = thrown * (1 - ease(after / THROUGH)), give = ease((e - lands) / SPRING) * (1 - k)
    b.sy = 1 - 0.1 * give + 0.08 * stretch; b.sx = 1 + 0.07 * give - 0.05 * stretch
    striking('melee', { drawn: 1, thrown, gone }, p, joints)
  } else if (e < home + HOME) { // it runs back
    const k = (e - home) / HOME, off = min(1, k * 6), left = 1 - ease(k * 3 - 2)
    b.to = 'home'; b.way = 1 - ran(k); b.step = 1; b.bend = lerp(0.2, 0.28, off) * left; b.twist = lerp(0.3, 0.12 * sin(stride), off) * left
    running(stride, p)
  } else {
    const k = (e - home - HOME) / SETTLE
    b.to = 'home'; b.turn = 1 - ease(k)
    b.sy = 1 - 0.06 * sin(clamp(k * 1.6, 0, 1) * PI)
    return k < 1
  }
  return true
}

/* ── What it lets go ── */

/* How tall and how wide it is with all of it gathered, before it lets go */
const HELD = { bow: [0.95, 1], slam: [1.1, 0.94], cast: [1.06, 0.96], floats: [0.9, 1.08] }

/** What it lets go lands D ms from now, after `flight` ms in the air. floats: it stands on nothing; heavy: what lets it go kicks. */
export const shotOf = (style, D, flight, { hero = false, floats = false, heavy = false } = {}) => ({ style, D, release: D - flight, ends: D + (hero ? HERO_TAIL : TAIL), hero, floats, heavy })

/** The bow is drawn, or the spell gathered; it goes, and the body answers. a: see shotOf. */
export function shot(a, e, b, p, joints) {
  const { style, release, ends, hero, floats, heavy } = a, [tall, wide] = HELD[floats ? 'floats' : style] || HELD.cast
  b.to = 'target'
  if (e < release) {
    const k = ease(e / max(1, release))
    b.turn = min(1, k * 2)
    if (style === 'bow') { b.twist = -0.5 * k; b.bend = -0.14 * k; if (hero) b.charge = 0.6 * k }
    else if (style === 'slam') { b.bend = -0.44 * k; b.hop = 0.2 * k; b.charge = k; b.twist = -0.25 * k }
    else { b.bend = -0.32 * k; b.hop = 0.14 * k; b.charge = k }
    if (floats) b.bend = -0.4 * k
    b.sy = lerp(1, tall, k); b.sx = lerp(1, wide, k)
    striking(style, { drawn: k }, p, joints)
    return true
  }
  const k = (e - release) / (ends - release), snap = out(k * 4), left = 1 - ease(k)
  b.turn = 1 - ease(k * 1.4 - 0.4)
  if (style === 'bow') { b.twist = lerp(-0.5, 0.18, snap) * left; b.bend = lerp(-0.14, -0.26, snap) * left }
  else if (style === 'slam') { // down with the whole body, and the ground answers
    const down = sin(min(1, k * 2.4) * PI)
    b.bend = lerp(-0.44, 0.42, snap) * left; b.twist = lerp(-0.25, 0.3, snap) * left; b.hop = 0.2 * (1 - snap); b.charge = left
    b.sy = 1 - 0.16 * down; b.sx = 1 + 0.1 * down
  } else { b.bend = lerp(-0.32, 0.38, snap) * left; b.hop = 0.14 * left; b.charge = 1 - snap; b.sy = 1 + 0.12 * (1 - snap) }
  if (heavy) { // it kicks: they are thrown back over their heels, sink under it and take it
    const kick = snap * (1 - ease(k * 1.5)), sunk = sin(min(1, k * 2.2) * PI)
    b.bend -= 0.36 * kick; b.twist += 0.3 * kick; b.hop += 0.05 * sin(min(1, k * 5) * PI)
    b.sy = 1 - 0.1 * sunk; b.sx = 1 + 0.07 * sunk
  }
  if (floats) { b.bend = lerp(-0.4, 0.45, snap) * left; b.sx = 1 - 0.08 * (1 - snap); b.sy = 1 + 0.12 * (1 - snap) }
  const free = ease((e - release) / SPRING)
  b.sy = lerp(tall, b.sy, free); b.sx = lerp(wide, b.sx, free)
  striking(style, { drawn: 1, thrown: snap, gone: ease(k) }, p, joints)
  return k < 1
}

/** How each school takes the body of the hero who casts it. e: ms. */
export function possess(school, e, b) {
  if (school === 'lightning') b.charge *= sin(e / 21) < 0 ? 0.1 : 1
  else if (school === 'ice') b.shake += sin(e / 13) * b.charge * 0.012
  else if (school === 'shadow') { b.sx *= 1 - 0.1 * b.charge; b.sy *= 1 + 0.05 * b.charge }
  else if (school === 'holy') b.hop += 0.08 * b.charge
  else if (school === 'fire') b.sy *= 1 + 0.025 * sin(e / 34) * b.charge
}

/* ── The answer, the wound, the landing ── */

const ANSWERED = 60, ANSWER_ENDS = 340
/** It strikes back, from its base, whoever has just struck it: the weapon touches D ms after it began. Returns whether it is still at it. */
export function answer({ D }, e, b, p, joints) {
  const after = e - D - ANSWERED, k = ease(e / max(1, D - SWING))
  const thrown = e < D ? TOUCH * clamp((e - D + SWING) / SWING, 0, 1) ** 2 : lerp(TOUCH, 1, out(after / 80)), gone = ease((after - 60) / (ANSWER_ENDS - 60)), left = 1 - gone
  b.to = 'target'
  b.turn = min(1, k * 1.6) * left
  b.way = thrown * left
  b.bend += lerp(-0.3 * k, 0.42, thrown) * left; b.twist += lerp(-0.8 * k, 0.65, thrown) * left
  b.sy *= 1 + 0.06 * thrown * left
  striking('melee', { drawn: k, thrown, gone }, p, joints)
  return after < ANSWER_ENDS
}

/** A blow it takes, or a cure, `k` (0 to 1) of the way through. force: how hard; front: 1 from the front, -1 from behind; aside: from its side; big: a hero, whose light would blind. */
export function wound({ heal = false, force = 1, front = 1, aside = 0, big = false }, k, b, p) {
  const left = 1 - k
  if (heal) {
    b.charge = max(b.charge, left)
    b.sy *= 1 + 0.05 * left
    return
  }
  const f = left * force, back = sin(min(1, k * 2.2) * PI) * f
  b.flash = (k < 0.18 ? 0.85 : left * 0.4) * (big ? 0.62 : 1)
  b.push += (k < 0.14 ? k / 0.14 : 1 - ease((k - 0.14) / 0.66)) * force * 0.2
  b.shake += sin(k * 46) * f * 0.03
  b.bend -= 0.45 * back * front; b.twist += 0.35 * back * aside
  b.sy *= 1 - 0.12 * f; b.sx *= 1 + 0.08 * f
  b.jolt = left
  for (const arm of [p.left, p.right]) { arm[0] -= 0.7 * left; arm[1] += 0.35 * left }
  p.dip += 0.05 * left; p.nod -= 0.25 * left
}

/* ── A hero beaten down ── */

/*
 * A hero takes each blow worse than the last: the first throws them off balance, the second down on a knee,
 * the third off their feet. The body goes in its own time: it folds, the knees give, it falls back and
 * bounces, the arms come down after it. They lie there until their own turn begins, and then get up little by little.
 */
export const REELS = { 1: 720, 2: 1350 } // ms each one lasts
export const BUCKLE = 430 // ms on their feet after the blow, until the knees give
export const DROP = 1000 // ms until their back strikes the floor
const TRY = 1000 // ms on the floor before they try to get up, and cannot
export const LYING = 3000 // ms until they lie still
export const RISE = 2600 // ms to stand again
export const BOUNCE = 240 // ms the first bounce lasts
const LAID = 1.5 // radians: how far over they lie

/** level 1 or 2, e ms after the blow; what it adds to the wound itself (wound). Returns whether it is still at it. */
export function reel(level, e, b, p) {
  const k = clamp(e / REELS[level], 0, 1)
  if (e < 0 || k >= 1) return e < 0
  if (level === 1) { // two steps back, the arms thrown out, and it finds its feet again
    const off = sin(min(1, k * 1.5) * PI) * (1 - k * 0.4)
    b.push += 0.2 * off; b.bend -= 0.34 * off; b.twist += 0.4 * sin(k * PI * 3) * (1 - k); b.shake += sin(e / 26) * 0.02 * (1 - k)
    for (const [arm, side] of [[p.left, 1], [p.right, -1]]) { arm[0] -= 0.8 * off; arm[2] += 0.5 * off * side }
    p.nod -= 0.3 * off
    return true
  }
  const thrown = clamp(e / 260, 0, 1), knee = ease((e - 200) / 180) * (1 - ease((e - 820) / (REELS[2] - 820)))
  b.push += 0.42 * out(thrown) * (1 - ease((e - 760) / (REELS[2] - 760)))
  b.hop += 0.2 * sin(thrown * PI)
  b.bend += -0.6 * sin(thrown * PI) + 0.52 * knee; b.sy *= 1 - 0.1 * knee
  b.shake += sin(e / 19) * 0.014 * knee // and it breathes hard there
  p.dip += 0.24 * knee; p.nod += 0.5 * knee
  for (const arm of [p.left, p.right]) arm[0] += -1.2 * sin(thrown * PI) + 0.5 * knee
  return true
}

/**
 * The third blow: e ms since it, up ms since they began to rise (null: not yet). b.tip: over on their back.
 * Returns how much of them is down (1 to 0); 0 once they stand.
 */
export function floored(e, up, b, p) {
  if (e < 0) return 0
  let down = 1
  const [near, far] = [p.left, p.right], fling = (k) => { near[0] += 0.9 * k; near[1] += 0.9 * k; far[0] += 0.5 * k; far[1] += 1.1 * k }
  if (e < BUCKLE) { // it drives them back, folded over the wound; the legs try to hold, and give
    const k = e / BUCKLE, hit = sin(min(1, k * 2) * PI), give = ease((k - 0.35) / 0.65)
    down = 0.04 * give
    b.push += 0.24 * out(k * 1.6); b.shake += sin(e / 21) * 0.016 * (1 - k)
    b.bend += 0.5 * out(k * 2.4) - 0.2 * give; b.twist += 0.45 * hit - 0.25 * give
    p.dip += 0.05 * hit + 0.3 * give; p.nod += 0.55 * out(k * 2) - 0.2 * give
    near[0] += 0.5 * out(k * 2); near[2] += 0.7 * out(k * 2) // a hand to where it hurts
    far[0] -= 0.7 * hit; far[1] += 0.5 * give
  } else if (e < DROP) { // on their knees for a moment; then over, slowly at first
    const k = (e - BUCKLE) / (DROP - BUCKLE), goes = clamp((k - 0.16) / 0.84, 0, 1) ** 2.3
    down = 0.04 + 0.96 * goes
    b.push += 0.24 * (1 - goes); b.hop += 0.05 * sin(clamp((k - 0.5) * 2, 0, 1) * PI)
    b.bend += lerp(0.3, -0.28, ease(k * 1.4)) * (1 - goes * 0.6); b.twist += lerp(-0.25, 0.12, k)
    p.dip += 0.3 * (1 - ease(k * 1.2)); p.nod += lerp(0.35, -0.45, ease(k * 1.3)) * (1 - goes * 0.5)
    const held = 1 - ease(k * 2)
    near[0] += 0.5 * held; near[2] += 0.7 * held; far[1] += 0.5 * held
    fling(ease((k - 0.25) * 1.5)) // the arms look for something to hold
    p.legs[0] += 0.55 * goes; p.legs[1] += 0.3 * goes
  } else { // the back strikes the floor, twice; the arms come down after it, then a knee; and they lie there
    const after = e - DROP, first = after / BOUNCE, second = (after - BOUNCE) / (BOUNCE * 0.6)
    if (first < 1) { b.hop += 0.085 * sin(first * PI); b.sy *= 1 - 0.09 * (1 - first); b.twist += 0.2 * sin(first * PI) }
    else if (second < 1) b.hop += 0.022 * sin(second * PI)
    fling((1 - 0.62 * ease((after - 60) / 320)) * (up === null ? 1 : 1 - ease((up / RISE) * 1.5)))
    p.nod += 0.32 * (1 - ease(first)) - 0.05
    const knee = 1 - ease((after - 620) / 480) // it slides down until the leg is straight
    p.legs[0] += 0.55 * knee; p.legs[1] += 0.3 * (1 - ease((after - 140) / 260))
    if (up === null) { // the head and a shoulder come up, shake, and fall back: not yet
      const try_ = clamp((after - TRY) / (LYING - DROP - TRY), 0, 1), lift = try_ < 0.62 ? ease(try_ / 0.62) : 1 - ease((try_ - 0.62) / 0.2)
      down -= 0.05 * lift
      b.bend += 0.62 * lift; p.nod += 0.5 * lift; b.shake += sin(e / 25) * 0.006 * lift
      far[0] -= 0.4 * lift; far[2] += 0.7 * lift
    }
  }
  if (up !== null) {
    const k = clamp(up / RISE, 0, 1)
    // The shoulders come up and give; then a knee; then, slowly, all of it
    const tries = 0.24 * sin(clamp(k / 0.3, 0, 1) * PI), kneels = ease((k - 0.3) / 0.32), stands = ease((k - 0.68) / 0.32)
    down = 1 - max(tries, kneels)
    const knee = kneels * (1 - stands)
    b.shake += sin(up / 23) * 0.016 * (1 - stands) * min(1, k * 8)
    b.bend += 0.62 * knee; p.dip += 0.26 * knee; p.nod += 0.55 * knee
    b.sy *= 1 + 0.05 * sin(clamp((k - 0.8) / 0.2, 0, 1) * PI) // and the chest out
    b.charge = max(b.charge, 0.5 * sin(clamp((k - 0.62) / 0.38, 0, 1) * PI))
    // They push the floor away with one arm, then lean on the knee with it; the other hangs until they stand
    const push = sin(clamp(k / 0.5, 0, 1) * PI)
    far[0] -= 0.9 * push; far[1] += 0.3 * push; far[2] += 0.5 * push
    far[0] += 0.75 * knee; far[2] += 0.5 * knee; near[0] += 0.2 * knee
    p.legs[0] += 0.7 * ease((k - 0.2) / 0.25) * (1 - stands)
    p.nod += 0.12 * sin(up / 90) * sin(clamp((k - 0.66) / 0.2, 0, 1) * PI) // the head clears
    if (k >= 1) return 0
  }
  b.tip = LAID * down
  return max(0.001, down)
}

/** It comes down on its base and gives under its own weight (0 to 1). Before its turn it is not seen. Returns whether it is still at it. */
export function landing({ weight = 0.6 }, e, b, p, l) {
  if (e < 0) { l.gone = true; return true }
  if (e < FALL_MS) {
    const k = e / FALL_MS
    b.hop = 1.2 * (1 - k * k); b.sy = 1 + 0.1 * k; b.sx = 1 - 0.06 * k
    l.dissolve = clamp(1 - k * 3, 0, 1)
    return true
  }
  const k = (e - FALL_MS) / GIVE, give = weight * sin(min(1, k * 1.5) * PI) * (1 - 0.5 * k), long = 1 - ease((e - FALL_MS) / SPRING)
  b.sy = 1 - 0.24 * give + 0.1 * long; b.sx = 1 + 0.14 * give - 0.06 * long
  p.dip += 0.08 * give; p.nod += 0.2 * give
  return k < 1
}

/* ── Dying ── */

/*
 * Each kind goes its own way, told apart without colour. tint: the stone it turns to; slump: how far it
 * gives way (under 0 it straightens up); shake and freq: the shudder's size and period (ms); sink, rise:
 * how much it loses or gains of its height; jerk: in steps.
 */
const DYING = {
  stone: { tint: [0.95, 0.9, 0.82], slump: 1, shake: 0.025, freq: 12 },
  ice: { tint: [0.78, 1.02, 1.32], slump: 0.12, shake: 0.012, freq: 5 },
  lightning: { tint: [0.05, 0.05, 0.08], slump: 0.6, shake: 0.05, freq: 4 },
  melt: { tint: [0.5, 0.42, 0.55], slump: 0.9, shake: 0.006, freq: 20, sink: 0.4 },
  holy: { tint: [1.2, 1.08, 0.78], slump: -0.3, shake: 0, freq: 12, rise: 0.1 },
  fire: { tint: [1.15, 0.6, 0.32], slump: 0.8, shake: 0.03, freq: 7 },
  thrown: { tint: [0.9, 0.86, 0.8], slump: 0.5, shake: 0, freq: 10 },
  machine: { tint: [0.72, 0.74, 0.78], slump: 0.9, shake: 0.04, freq: 30, jerk: true },
  legendary: { tint: [1.2, 1, 0.6], slump: 0.1, shake: 0.03, freq: 9, rise: 0.04 },
}
const ASH = [0.17, 0.12, 0.1], DARK = [0.2, 0.21, 0.25]
const part = (e, from, ms) => clamp((e - from) / max(1, ms), 0, 1)

/* When each one is gone and how, with the times of its score (choreography/cues/deaths.js): q is the entry's params, and dur */
const GOES = {
  stone(e, q, b, l) { l.stone = ease(part(e, q.stoneAt, q.stoneMs)); l.gone = e >= q.crumbleAt },
  ice(e, q, b, l) { l.stone = ease(part(e, 0, q.veilMs)); l.gone = e >= q.shatterAt },
  lightning(e, q, b, l) {
    const beat = floor(e / (q.dissolveAt / (q.flickers * 2)))
    l.stone = 1
    if (e < q.dissolveAt && beat % 2) b.flash = 0.92
    l.dissolve = part(e, q.dissolveAt, q.dissolveMs); l.gone = l.dissolve >= 1
  },
  melt(e, q, b, l) { l.stone = ease(part(e, 0, q.veilMs)); l.reveal = 1 - part(e, q.meltAt, q.meltMs); l.gone = l.reveal <= 0 },
  holy(e, q, b, l) {
    const up = part(e, q.brightMs, q.riseMs)
    b.flash = 0.42 * ease(part(e, 0, q.brightMs)); b.charge = 1; b.hop += 0.42 * up * up
    l.dissolve = up ** 1.4; l.gone = up >= 1
  },
  fire(e, q, b, l) {
    const ash = part(e, q.ashAt, q.ashMs)
    l.stone = ease(part(e, 0, q.ashAt)); l.tint = DYING.fire.tint.map((v, i) => lerp(v, ASH[i], min(1, ash * 2.5)))
    l.dissolve = ash; l.gone = ash >= 1
  },
  thrown(e, q, b, l) {
    const k = part(e, 0, q.flyMs)
    b.push += q.reach * out(k); b.hop += sin(k * PI) * 0.5; b.tip = 1.42 * ease(k * 1.15)
    l.stone = 0.5 * k; l.dissolve = part(e, q.flyMs + 90, q.dur - q.flyMs - 120); l.gone = l.dissolve >= 1
  },
  machine(e, q, b, l) {
    const step = floor(e / (q.offAt / q.jerks)), into = (e / (q.offAt / q.jerks)) % 1
    if (e < q.offAt) { b.shake += (step % 2 ? -1 : 1) * (0.015 + step * 0.007); b.twist += (step % 2 ? 0.2 : -0.16); b.flash = into < 0.25 ? 0.4 : 0; l.stone = 0.4 }
    else { l.stone = 1; l.tint = DARK }
    l.dissolve = floor(part(e, q.offAt + 120, q.dur - q.offAt - 160) * 4) / 4; l.gone = l.dissolve >= 1
  },
  legendary(e, q, b, l) {
    const k = ease(part(e, q.holdMs, q.glowMs))
    b.charge = k; b.flash = 0.5 * k; l.stone = 0.6 * k; l.gone = e >= q.breakAt
  },
}
/** The kinds of death a figure knows. */
export const KINDS = Object.keys(GOES)

/** It dies: `kind` says how (stone, if it knows no such death), q with which times. calm: it only fades, at the end. */
export function dying({ kind, q, calm = false }, e, b, p, l) {
  if (calm) {
    l.dissolve = part(e, q.dur - 320, 260); l.gone = l.dissolve >= 1
    return
  }
  const { tint, slump, shake, freq, sink = 0, rise = 0, jerk = false } = DYING[kind], limp = clamp(slump, 0, 1)
  let k = ease(e / SLUMP)
  if (jerk) k = floor(k * 5) / 5
  l.tint = tint
  b.shake += sin(e / freq) * shake * (1 - k)
  b.bend += 0.34 * k * slump; b.sy *= 1 - (0.1 * limp + sink) * k; b.sx *= 1 + 0.04 * k; b.hop += rise * k
  p.nod += 0.3 * k * limp; p.dip += 0.1 * k * limp
  for (const arm of [p.left, p.right]) { arm[0] *= 1 - 0.7 * k * limp; arm[1] *= 1 - 0.7 * k * limp }
  GOES[kind](e, q, b, l)
}
