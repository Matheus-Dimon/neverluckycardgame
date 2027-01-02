/*
 * How a hero breathes while they wait. The chest fills; the shoulders answer it, then the head, then the
 * arms and, last of all, what the hands hold: each of them is the same breath a little later than the one
 * before, and that delay is what makes one body of them. The feet never leave the ground, and the weight
 * goes slowly from one to the other. Only numbers, with no scene and no page (they are checked in
 * tests/engineBreath.test.mjs): miniature.js puts them on the figure, under the guard of stances.js, and
 * whatever the hero has to do in the match (actors.js) takes from here the joints it needs.
 *
 * Nothing is drawn by lot: where each one is in their breath comes from who they are, and how hard they
 * breathe from what the match says of them: the life they have left, the blows since they last stood up
 * and what they have just done, which wears off by itself.
 */
import { familyOf } from './stances.js'

const { PI, sin, exp, floor, max, min } = Math
const clamp = (v) => max(0, min(1, v))
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))
const mix = (a, b, k) => a + (b - a) * k
const toward = (now, then, seconds, tau) => now + (then - now) * (1 - exp(-seconds / tau))

/** How much later than the chest each one moves, in parts of a breath. */
export const LATE = { chest: 0, shoulders: 0.085, head: 0.16, arms: 0.21, hands: 0.27 }
/*
 * How far a whole breath takes each one, from empty to full: up, in the units of a figure; how much the chest
 * fills, of its own depth; and in radians, how much the trunk straightens, the head comes up and the arms open.
 */
const FAR = { chest: 0.044, shoulders: 0.058, head: 0.048, fills: 0.16, knees: 0.016, bend: 0.06, nod: 0.09, forward: 0.07, out: 0.08, elbow: 0.2 }
const EASY = 0.45 // how much of that they take with nothing to tire them
const HOLDS = 0.04 // full, before it goes out: parts of a breath
const WEIGHT = { shift: 0.026, knees: 0.006, tilt: 0.045, arms: 0.03 }
const CALMS = 1.8 // seconds: how soon what they have just done wears off (most of it in five)
const WORN = 0.3 // from there on, they only get their breath back

/*
 * Each one in their own way. rate, fast: breaths a second, at ease and worn out; deep: how much of a breath
 * they take; takes, rests: what parts of it go in filling and, at ease, empty before the next; stoop, worn:
 * how far their guard is down, and how tired they are, before anything happens; shows: how much of what
 * tires them is seen; sways: how fast their weight changes foot, in radians a second; mist: it can be seen
 * leaving the mouth (not that of who is dead, or of stone).
 */
const PLAIN = { rate: 0.28, fast: 0.95, deep: 1, takes: 0.42, rests: 0.12, stoop: 0, worn: 0, shows: 1, sways: 0.55, mist: true }
const OLD = { rate: 0.3, fast: 1.05, deep: 0.8, takes: 0.36, rests: 0.06, stoop: 0.12, worn: 0.1 }
const SLIGHT = { rate: 0.3, deep: 0.86 }
const DEAD = { rate: 0.17, fast: 0.55, deep: 0.62, rests: 0.24, sways: 0.4, mist: false }
const WAYS = {
  guerreiro: { rate: 0.23, fast: 0.8, deep: 1.2, takes: 0.44, rests: 0.16, sways: 0.42 }, // heavy and slow: all of the iron goes up with it
  mago: { rate: 0.3, fast: 1.1, deep: 0.76, takes: 0.34, rests: 0.04, stoop: 0.2, worn: 0.18 }, // short ones, and tired before anything happens
  arqueiro: { rate: 0.26, fast: 0.9, deep: 0.84, takes: 0.5, rests: 0.1, shows: 0.8 }, // even and held back, as who has to aim
  sacerdotisa: { rate: 0.21, fast: 0.72, deep: 0.9, takes: 0.46, rests: 0.14, shows: 0.7, sways: 0.4 }, // as in prayer: hardly seen
  encantadora: { rate: 0.25, fast: 0.95, deep: 1.05, takes: 0.3, rests: 0.05, sways: 0.8 }, // in quick, out long, as who sings
  vitor: { rate: 0.24, fast: 0.85, deep: 1.1, rests: 0.14, shows: 0.85, sways: 0.45 },
  barao: { rate: 0.3, deep: 1.2, worn: 0.08, sways: 0.45 },
  orc: { rate: 0.24, fast: 0.85, deep: 1.35, sways: 0.45 },
  dragao: { rate: 0.17, fast: 0.55, deep: 1.3, sways: 0.36 },
  hidra: { rate: 0.2, fast: 0.6, sways: 0.4, mist: false },
  golem: { rate: 0.14, fast: 0.36, deep: 0.8, rests: 0.26, sways: 0.3, mist: false },
  aranha: { rate: 0.5, fast: 1.2, deep: 0.5, rests: 0, mist: false },
  trevo: { rate: 0.2, fast: 0.7, deep: 0.8, mist: false },
  necromante: OLD, fortunato: OLD, james: OLD, sonia: OLD,
  bia: SLIGHT, duda: SLIGHT, fortuna: SLIGHT,
  vampiro: DEAD, lich: DEAD, zumbis: { ...DEAD, deep: 0.9, stoop: 0.24 }, esqueleto: { ...DEAD, rate: 0.32, fast: 0.9, rests: 0.1 },
}
/** How somebody breathes, whatever they wear. */
export const wayOf = (card) => ({ ...PLAIN, ...WAYS[familyOf(card)] })

/** How full the lungs are, `at` breaths since the first one, 0 to 1: they fill, hold it, empty and rest, with nothing sudden. */
export function lungs(at, takes, rests) {
  const k = at - floor(at), out = takes + HOLDS, empty = 1 - rests
  return k < takes ? ease(k / takes) : k < out ? 1 : k < empty ? 1 - ease((k - out) / (empty - out)) : 0
}

/** From 0 to 1, by who it is: two names that hardly differ are far apart. */
const seedOf = (id) => { let h = 7; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) % 9973; return (h * 0.618034) % 1 }

/*
 * The units breathe too, each less than any hero and at their own moment, so that a row is never a choir. Nothing
 * tires them: it all comes from the hour, with nothing kept from one frame to the next. [breaths a second, how much of
 * a unit's breath], by the voice of the card; what is made of stone or iron hardly stirs.
 */
const UNIT = 0.32 // of a hero's whole breath
const BREATHS = {
  rock: [0.11, 0.3], iron: [0.12, 0.3], undead: [0.17, 0.55], bones: [0.2, 0.4], bug: [0.48, 0.45], slime: [0.2, 0.7],
  beast: [0.34, 0.9], dragon: [0.18, 1], orc: [0.23, 1], troll: [0.22, 1], goblin: [0.42, 0.8], kid: [0.36, 0.7],
}
const OTHERS = [0.27, 0.8]
/** What a unit is doing with its breath at that time: { at (breaths), much }. seed: its own number. */
export function unitBreath(card, seed, t) {
  const [rate, much] = BREATHS[card?.voice] || OTHERS
  return { at: t * rate * (0.88 + 0.24 * ((seed * 3.7) % 1)) + ((seed * 0.618034) % 1), much: much * UNIT }
}
/** That breath on its body: `chest` as in rise(); returns how far the arms and the head follow it, each one later. */
export function unitRise({ at, much }, chest) {
  const full = (late) => lungs(at - late, 0.42, 0.12)
  chest.set(FAR.chest * much * full(LATE.chest), FAR.shoulders * much * full(LATE.shoulders), FAR.head * much * full(LATE.head), FAR.fills * much * full(LATE.chest))
  return { arms: full(LATE.arms) * 2 - 1, nod: -FAR.nod * much * (full(LATE.head) - 0.4), bend: -FAR.bend * much * (full(LATE.chest) - 0.4) }
}

export class Breath {
  constructor(card, id) {
    this.way = wayOf(card)
    const seed = seedOf(id)
    this.at = seed // breaths since the first one
    this.swing = ((seed * 7.3) % 1) * PI * 2 // where the weight is on its way between the feet
    this.health = 1 // the life they have left, 0 to 1 of the most they had
    this.much = 0 // how far they breathe now, of what they would (step)
    this.free = 1 // how much of the body is not taken by something they are doing
    this.exhales = false // the air has just begun to leave
    this.fresh()
    this.fill()
  }

  /** Another match: nothing has happened to them yet. */
  fresh() {
    this.beaten = 0 // the blows they have taken since they last stood up (fight.js): 0 to 3
    this.spent = 0 // what they have just done or taken, 0 to 1
    this.tired = false // too much so to do anything but breathe
    this.pant = this.way.worn // how hard they breathe, 0 to 1
    this.sag = this.way.stoop // how far their guard has come down, 0 to 1 (stances.js, tire)
  }

  /** It takes something out of them: a blow given or taken, a spell, getting up. much: 0 to 1. */
  spends(much) { this.spent = min(1, this.spent + much) }

  /**
   * `seconds` later. much: how far a breath may go (budget.js), 0 with nothing moving at all: then they just
   * stand as tired as they are; busy: they are doing something, or something is being done to them; over: they die.
   */
  step(seconds, much, busy = false, over = false) {
    const { way } = this, dt = min(0.1, seconds), still = !(much > 0)
    this.spent = still ? 0 : busy ? this.spent : this.spent * exp(-dt / CALMS)
    const low = ease((0.7 - this.health) / 0.6), effort = low * 0.75 + this.beaten * 0.13 + this.spent
    const pant = clamp(way.worn + effort * way.shows), sag = clamp(way.stoop + (low * 0.6 + this.beaten * 0.16 + this.spent * 0.35) * way.shows)
    this.tired = effort > WORN
    if (still) {
      this.pant = pant; this.sag = sag; this.free = 1; this.much = 0; this.exhales = false
      this.fill()
      return
    }
    // They lose their breath at once, and get it back little by little; and what they do takes the joints it needs quicker than it gives them back
    this.pant = toward(this.pant, pant, dt, pant > this.pant ? 0.25 : 0.8)
    this.sag = toward(this.sag, sag, dt, sag > this.sag ? 0.35 : 0.9)
    this.free = toward(this.free, busy ? 0 : 1, dt, busy ? 0.06 : 0.45)
    this.much = toward(this.much, over ? 0 : much, dt, 0.3)
    const out = way.takes + HOLDS, before = floor(this.at - out)
    this.at += mix(way.rate, way.fast, this.pant) * dt
    this.swing = (this.swing + way.sways * dt) % (PI * 2)
    this.exhales = !over && floor(this.at - out) !== before
    this.fill()
  }

  /** Where the breath has got to in each one, and the weight. */
  fill() {
    const { way, at, much } = this, rests = way.rests * (1 - this.pant), slow = sin(this.swing)
    this.deep = way.deep * mix(EASY, 1, this.pant) * much
    this.chest = lungs(at - LATE.chest, way.takes, rests)
    this.shoulders = lungs(at - LATE.shoulders, way.takes, rests)
    this.head = lungs(at - LATE.head, way.takes, rests)
    this.arms = lungs(at - LATE.arms, way.takes, rests)
    this.hands = lungs(at - LATE.hands, way.takes, rests)
    this.weight = slow * (1.5 - 0.5 * slow * slow) * min(1, much) // it stays a while on each foot
  }

  /** What no action asks for, and goes on under all of them: `chest` takes how far up the chest, the shoulders and the head are, and how much the chest has filled ({ x, y, z, w }). */
  rise(chest) {
    const { deep } = this
    chest.set(FAR.chest * deep * this.chest, FAR.shoulders * deep * this.shoulders, FAR.head * deep * this.head, FAR.fills * deep * this.chest)
  }

  /** How far the trunk leans back as it fills, in radians (under 0: forward it is over it). */
  get bend() { return -FAR.bend * this.deep * this.free * (this.chest - 0.4) }

  /** How they stand, on both feet, written into `p` (holograms/body.js). Whoever is busy gives it up. */
  stand(p) {
    const { free, weight } = this, d = this.deep * free, w = weight * free
    const forward = FAR.forward * d * (this.arms - 0.4), out = FAR.out * d * this.arms, elbow = FAR.elbow * d * (this.hands - 0.4)
    p.shift = WEIGHT.shift * w
    p.dip = FAR.knees * d * (1 - this.shoulders) + WEIGHT.knees * free * min(1, this.much) * (1 - weight * weight)
    p.legs[0] = p.legs[1] = 0
    p.tilt = -WEIGHT.tilt * sin(this.swing - 0.8) * free * min(1, this.much) // the head stays over the feet, late
    p.nod = -FAR.nod * d * (this.head - 0.4)
    p.left[0] = forward * 0.8; p.left[1] = out - WEIGHT.arms * w; p.left[2] = elbow * 0.7
    p.right[0] = forward; p.right[1] = out + WEIGHT.arms * w; p.right[2] = elbow
    return p
  }
}
