/*
 * How a hero waits for the fight: on guard, facing the enemy, and busy with what they are. The warrior
 * lifts the shield, swings the sword, puts it away and draws it again; the archer hops on their toes,
 * takes aim and lowers the bow; the mage tries small bolts and orbs. Only numbers, with no scene and no
 * page (checked in tests/engineStances.test.mjs): miniature.js puts them on the figure, and whatever the
 * hero has to do in the match (actors.js) begins from here and comes back here.
 *
 * Each stance is a loop of moments: [seconds, what changes there]. Between two moments every joint goes
 * smoothly from one to the other. l, r: the whole angle of each arm, [forward, out, elbow] in radians
 * (what it holds turns with it, upright when forward + elbow are what gear.js makes it with);
 * bend, twist: the trunk; dip: how far the knees give; split: how far apart the feet are; nod: the head;
 * hop: off the floor, in its own height; orb, bolt: how much magic is in the free hand and on the staff;
 * drawn: 1 with the sword in the hand, 0 with it on the back (it changes at once, at that moment).
 *
 * spent: how that guard is when they can hardly keep it up. How far down it has come, breath.js says.
 */

import { familyOf, weaponOf } from '../holograms/weapons.js'
export { armsOf, familyOf } from '../holograms/weapons.js'

const { sin, PI, max } = Math
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))
const mix = (a, b, k) => a + (b - a) * k

const PARTS = ['bend', 'twist', 'dip', 'split', 'nod', 'orb', 'bolt']
const REST = { bend: 0, twist: 0, dip: 0, split: 0, nod: 0, orb: 0, bolt: 0, drawn: 1 }

/* ── The loops. The first moment is the guard: how they stand when nothing moves ── */

const BACK = [2.55, 0.3, 2.25] // the hand over the shoulder, on the hilt
const SWORD = {
  lead: -1, // the left foot in front, behind the shield
  loop: 13,
  spent: { l: [0.3, 0.16, 0.5], r: [0.1, 0.24, 0.12], bend: 0.36, twist: 0.06, dip: 0.09, split: 0.6, nod: 0.24 }, // the shield hangs, and the point of the sword goes down
  keys: [
    [0, { l: [0.6, 0.08, 0.8], r: [0.3, 0.34, 0.95], bend: 0.1, twist: 0.1, dip: 0.05, split: 0.55, nod: 0.04, drawn: 1 }],
    [2.2, {}],
    [2.9, { l: [1.12, -0.06, 0.42], r: [0.05, 0.5, 0.95], bend: 0.16, twist: 0.3, dip: 0.1, nod: 0.12 }], // the shield goes up
    [3.9, {}],
    [4.5, { l: [0.5, 0.35, 0.8], r: [2.35, 0.3, 0.5], bend: -0.1, twist: -0.25, dip: 0.02, nod: -0.06 }], // and the sword
    [4.72, { r: [0.45, -0.1, 0.05], bend: 0.28, twist: 0.4, dip: 0.1 }], // it comes down
    [5.2, {}],
    [5.55, { r: [1.15, 1.15, 0.1], bend: 0.06, twist: -0.4, dip: 0.05 }], // and across
    [6.2, { r: [0.85, 0.02, 0.95], twist: 0, bend: 0, split: 0.35, dip: 0.02 }], // held up before the face
    [7.1, {}],
    [7.7, { l: [0.3, 0.18, 1], r: BACK, bend: -0.05, twist: 0.12, split: 0.25 }],
    [7.9, { drawn: 0 }], // put away
    [8.5, { r: [0.12, 0.24, 0.5], twist: 0.05, split: 0.2, nod: 0 }],
    [10.1, { nod: 0.05 }],
    [10.5, { r: BACK, twist: 0.2, bend: 0.06, split: 0.4 }],
    [10.6, { drawn: 1 }], // and out again
    [10.95, { l: [0.6, 0.3, 0.8], r: [1.5, 0.95, 0.12], twist: -0.35, bend: 0.1, dip: 0.08, split: 0.55 }],
    [11.5, {}],
  ],
}
/* One too big for any back: between two swings it rests on the shoulder, and never leaves the hand */
const SHOULDER = [0.5, 0.34, 2.05]
const GREATSWORD = {
  lead: -1,
  loop: 13,
  spent: { l: [0.3, 0.16, 0.5], r: [0.2, 0.3, 0.3], bend: 0.34, twist: 0.06, dip: 0.09, split: 0.6, nod: 0.24 },
  keys: [
    [0, { l: [0.6, 0.08, 0.8], r: [0.3, 0.34, 0.95], bend: 0.08, twist: 0.1, dip: 0.05, split: 0.55, nod: 0.04, drawn: 1 }],
    [2.4, {}],
    [3.2, { l: [1.12, -0.06, 0.42], r: [0.15, 0.4, 1.1], bend: 0.14, twist: 0.3, dip: 0.1, nod: 0.12 }], // the shield goes up
    [4.1, {}],
    [4.9, { l: [0.5, 0.35, 0.8], r: [1.9, 0.34, 0.6], bend: -0.12, twist: -0.25, dip: 0.02, nod: -0.06 }], // it is heavy: it goes up slowly
    [5.2, { r: [0.7, 0.05, 0.25], bend: 0.26, twist: 0.36, dip: 0.12 }], // and comes down by itself
    [5.9, {}],
    [6.7, { l: [0.3, 0.18, 1], r: SHOULDER, bend: -0.06, twist: 0.05, dip: 0.02, split: 0.3, nod: -0.03 }], // on the shoulder
    [9.4, { nod: 0.04 }],
    [10.2, { l: [0.6, 0.3, 0.8], r: [1.1, 0.8, 0.3], twist: -0.3, bend: 0.1, dip: 0.08, split: 0.55 }], // out again, across
    [11.2, {}],
  ],
}
/* The shoulder of the bow goes first, and the other hand comes back to the cheek */
const AIM = { l: [1.5, 0.3, 0.02], r: [0.3, 1.25, 1.75], bend: -0.05, twist: 0.45, dip: 0.03, split: 0.5, nod: 0.02 }
const BOW = {
  lead: -1,
  loop: 11,
  spent: { l: [0.3, 0.2, 0.4], r: [0.3, 0.12, 0.75], bend: 0.34, twist: 0.08, dip: 0.08, split: 0.42, nod: 0.24 },
  keys: [
    [0, { l: [0.62, 0.2, 0.75], r: [0.2, 0.3, 0.9], bend: 0.08, twist: 0.12, dip: 0.03, split: 0.34, nod: 0.03 }],
    [2.7, {}],
    [3.4, AIM],
    [5.1, {}],
    [5.7, { l: [0.62, 0.2, 0.75], r: [0.2, 0.3, 0.9], bend: 0.08, twist: 0.12, dip: 0.03, split: 0.34, nod: 0.03 }],
    [7.3, {}],
    [7.9, { ...AIM, l: [1.74, 0.3, 0.02], r: [0.45, 1.25, 1.75], bend: -0.16, nod: -0.12 }], // the second time, high
    [9.4, {}],
    [10.1, { l: [0.62, 0.2, 0.75], r: [0.2, 0.3, 0.9], bend: 0.08, twist: 0.12, dip: 0.03, split: 0.34, nod: 0.03 }],
  ],
  hops: [[0.2, 2.6, 0.6], [5.9, 7.1, 0.6], [10.2, 10.8, 0.6]], // from, to, how long each one lasts
  aims: [[3.4, 5.1], [7.9, 9.4]], // the arrow looks for its mark
}
const STAFF = {
  lead: -1,
  loop: 11,
  spent: { l: [0.22, 0.2, 0.4], r: [0.72, 0.2, 0.46], bend: 0.34, twist: -0.06, dip: 0.06, split: 0.42, nod: 0.26, orb: 0.12 }, // all of their weight on the staff, which stays upright
  keys: [
    [0, { l: [0.95, 0.3, 0.95], r: [0.42, 0.34, 0.62], bend: 0.08, twist: -0.1, dip: 0.03, split: 0.5, nod: 0.03, orb: 0.55 }],
    [1.2, { l: [0.7, 0.35, 1.55], orb: 0.8 }], // an orb grows over the palm
    [2.4, { l: [1, 0.3, 1.5], bend: 0, orb: 1, nod: -0.05 }],
    [2.8, { l: [0.45, 0.4, 1.7], twist: -0.3, orb: 1 }],
    [3.05, { l: [1.5, 0.05, 0.08], twist: 0.25, bend: 0.2, orb: 0.15, bolt: 0.2 }], // and is thrown at nobody
    [3.7, { orb: 0 }],
    [4.6, { l: [0.8, 0.95, 0.6], r: [1.05, 0.42, 0.12], bend: -0.12, twist: 0, dip: 0, bolt: 1, nod: -0.14 }], // the staff goes up, and crackles
    [6, {}],
    [6.35, { r: [0.35, 0.34, 0.7], bend: 0.18, dip: 0.07, bolt: 0.35, nod: 0.1 }], // it strikes the floor
    [6.9, { bolt: 0 }],
    [7.8, { l: [0.75, 0.05, 1.6], bend: 0.05, dip: 0.03, orb: 0.7, nod: 0.12 }],
    [8.8, { l: [0.75, 0.75, 1.35], orb: 0.9 }], // from one side to the other
    [9.8, { l: [0.8, 0.1, 1.5], orb: 0.8 }],
  ],
}
/* One hand holds the instrument up, by its neck or its column, and the other plays it: what comes out of it is magic */
const STRINGS = {
  lead: 1,
  loop: 12,
  spent: { l: [0.24, 0.12, 0.45], r: [0.7, 0.22, 0.48], bend: 0.32, twist: 0.05, dip: 0.06, split: 0.4, nod: 0.26, orb: 0.1 },
  keys: [
    [0, { l: [0.86, -0.34, 1.02], r: [0.34, 0.3, 0.78], bend: 0.05, twist: 0.1, dip: 0.02, split: 0.4, nod: 0.06, orb: 0.3 }],
    [0.7, { l: [0.96, -0.2, 0.86] }], // over the strings, and back
    [1.3, { l: [0.84, -0.36, 1.12], nod: 0.1 }],
    [2, { l: [1.02, -0.16, 0.8], twist: 0.16, orb: 0.5 }],
    [2.7, { l: [0.84, -0.38, 1.1], twist: 0.06, orb: 0.4 }],
    [3.3, { l: [1.1, 0.5, 0.7], bend: -0.05, twist: -0.12, nod: -0.08, orb: 0.9 }], // the hand opens with the last note in it
    [4.6, {}],
    [5.2, { l: [0.84, -0.36, 1.08], bend: 0.07, twist: 0.1, nod: 0.12, orb: 0.2 }],
    [5.7, { l: [0.98, -0.18, 0.84] }],
    [6.1, { l: [0.84, -0.36, 1.1] }],
    [6.5, { l: [0.98, -0.18, 0.84], orb: 0.4 }],
    [6.9, { l: [0.82, -0.38, 1.14], bend: 0.12, nod: 0.16 }], // low, before it goes up
    [7.5, { l: [1.5, 0.35, 0.3], r: [0.62, 0.36, 0.5], bend: -0.1, twist: -0.06, dip: 0, nod: -0.14, orb: 0.8, bolt: 1 }], // the high one: everybody hears it
    [9, {}],
    [9.6, { l: [0.6, 0.55, 0.9], r: [0.34, 0.3, 0.78], bend: 0.22, dip: 0.07, nod: 0.22, orb: 0.2, bolt: 0 }], // and she bows
    [10.6, {}],
  ],
}
/* Magic in both hands, with no staff */
const CAST = {
  lead: -1,
  loop: 10,
  spent: { l: [0.36, 0.24, 0.55], r: [0.28, 0.24, 0.6], bend: 0.32, twist: 0.04, dip: 0.08, split: 0.45, nod: 0.24, orb: 0.12 },
  keys: [
    [0, { l: [0.95, 0.15, 0.9], r: [0.45, 0.35, 1.35], bend: 0.09, twist: 0.12, dip: 0.04, split: 0.45, nod: 0.04, orb: 0.55 }],
    [1.6, { l: [0.7, 0, 1.35], r: [0.7, 0, 1.35], twist: 0, orb: 0.9 }], // gathered between the hands
    [2.9, { l: [0.85, 0.12, 1.3], r: [0.85, 0.12, 1.3], bend: -0.02, orb: 1 }],
    [3.2, { l: [1.4, 0.1, 0.15], r: [1.3, 0.2, 0.3], bend: 0.2, orb: 0.2, bolt: 0.6 }],
    [4, { orb: 0, bolt: 0 }],
    [5, { l: [0.7, 1, 0.75], r: [0.7, 1, 0.75], bend: -0.1, bolt: 0.8, nod: -0.12 }], // the arms open, and it runs between them
    [6.3, {}],
    [7.2, { l: [0.5, 0.35, 1.3], r: [0.95, 0.15, 0.9], bend: 0.09, twist: -0.12, bolt: 0, orb: 0.6, nod: 0.04 }],
    [8.6, {}],
  ],
}
const SPEAR = {
  lead: -1,
  loop: 9,
  spent: { l: [0.26, 0.16, 0.45], r: [0.62, 0.22, 0.38], bend: 0.34, twist: 0.06, dip: 0.07, split: 0.5, nod: 0.24 },
  keys: [
    [0, { l: [0.6, 0.08, 0.8], r: [0.4, 0.3, 0.4], bend: 0.12, twist: 0.1, dip: 0.06, split: 0.55, nod: 0.04 }],
    [2, {}],
    [2.7, { l: [1.1, -0.05, 0.42], bend: 0.18, dip: 0.12 }],
    [3.7, {}],
    [4.2, { l: [0.5, 0.3, 0.8], r: [-0.25, 0.35, 0.85], twist: -0.35, bend: 0 }],
    [4.45, { r: [0.8, 0.1, 0], twist: 0.4, bend: 0.26 }], // a thrust
    [5, {}],
    [6, { l: [0.6, 0.08, 0.8], r: [0.4, 0.3, 0.4], bend: 0.12, twist: 0.1, dip: 0.06 }],
  ],
}
const FISTS = {
  lead: -1,
  loop: 9,
  spent: { l: [0.42, 0.16, 0.42], r: [0.38, 0.18, 0.46], bend: 0.4, twist: 0.05, dip: 0.1, split: 0.5, nod: 0.18 }, // the hands look for the knees
  keys: [
    [0, { l: [0.95, 0.02, 1.35], r: [0.6, 0.12, 1.75], bend: 0.14, twist: 0.18, dip: 0.05, split: 0.5, nod: 0.08 }],
    [2.6, {}],
    [2.8, { l: [1.45, -0.05, 0.1], twist: -0.2 }], // two quick ones at the air
    [3.05, { l: [0.95, 0.02, 1.35], twist: 0.18 }],
    [3.2, { r: [1.45, -0.1, 0.1], twist: 0.6, bend: 0.22 }],
    [3.6, { r: [0.6, 0.12, 1.75], twist: 0.18, bend: 0.14 }],
    [5.6, {}],
    [6.3, { l: [0.75, 0.5, 1.2], r: [0.75, 0.5, 1.2], bend: -0.08, dip: 0, twist: 0, nod: -0.1 }], // the shoulders loosen
    [7.2, {}],
  ],
  hops: [[0.3, 2.5, 0.55], [3.9, 5.5, 0.55]],
}
/* A creature crouches, sways and threatens with the whole of it */
const BEAST = {
  lead: -1,
  loop: 8,
  spent: { l: [0.3, 0.3, 0.45], r: [0.3, 0.3, 0.45], bend: 0.32, dip: 0.09, split: 0.35, nod: 0.16 },
  keys: [
    [0, { l: [0.55, 0.4, 0.75], r: [0.55, 0.4, 0.75], bend: 0.1, twist: 0, dip: 0.04, split: 0.35 }],
    [1.8, { twist: 0.16 }],
    [3.4, { twist: -0.16 }],
    [4.2, { l: [1.5, 0.75, 0.7], r: [1.5, 0.75, 0.7], twist: 0, bend: -0.14, dip: 0, nod: -0.12 }], // up on its legs
    [4.6, { l: [0.95, 0.15, 0.35], r: [0.95, 0.15, 0.35], bend: 0.26, dip: 0.08, nod: 0.08 }], // and down with its claws
    [5.6, { l: [0.55, 0.4, 0.75], r: [0.55, 0.4, 0.75], bend: 0.1, dip: 0.04, nod: 0 }],
  ],
}

/* The neck in one hand and the body at the belly: the other hand goes down the strings and up again */
const GUITAR = {
  lead: 1,
  loop: 12,
  spent: { l: [0.3, 0.05, 0.3], r: [0.5, 0.35, 1.35], bend: 0.28, twist: 0.05, dip: 0.06, split: 0.4, nod: 0.3, orb: 0.1 },
  keys: [
    [0, { l: [1.05, -0.42, 0.15], r: [0.6, 0.45, 1.6], bend: 0.04, twist: 0.08, dip: 0.02, split: 0.4, nod: 0.1, orb: 0.3 }],
    [0.4, { l: [0.84, -0.38, 0.1] }], // down
    [0.8, { l: [1.08, -0.44, 0.15], dip: 0.03 }], // and up
    [1.2, { l: [0.84, -0.38, 0.1], r: [0.62, 0.42, 1.66] }],
    [1.6, { l: [1.08, -0.44, 0.15], dip: 0.02, orb: 0.5 }],
    [2, { l: [0.84, -0.38, 0.1], twist: 0.02 }],
    [2.4, { l: [1.08, -0.44, 0.15], r: [0.58, 0.48, 1.56], dip: 0.03 }],
    [2.8, { l: [0.82, -0.36, 0.1], orb: 0.4 }],
    [3.4, { l: [1.2, 0.3, 0.5], bend: -0.04, twist: -0.08, nod: -0.08, orb: 0.9 }], // the hand opens with the last note in it
    [4.7, {}],
    [5.2, { l: [1.06, -0.43, 0.15], r: [0.6, 0.45, 1.6], bend: 0.05, twist: 0.08, nod: 0.14, orb: 0.2 }],
    [5.5, { l: [0.84, -0.38, 0.1] }],
    [5.8, { l: [1.08, -0.44, 0.15] }],
    [6.1, { l: [0.84, -0.38, 0.1], orb: 0.4 }],
    [6.6, { l: [1.5, -0.1, 0.5], r: [0.66, 0.45, 1.66], bend: -0.06, nod: -0.1 }], // the arm goes all the way up
    [7.1, { l: [2.2, 0.3, 0.3], orb: 0.6 }],
    [7.5, { l: [0.84, -0.38, 0.1], r: [0.72, 0.45, 1.7], bend: -0.1, twist: -0.04, dip: 0.05, nod: 0.14, orb: 0.8, bolt: 1 }], // and comes down on all of them
    [9, {}],
    [9.5, { l: [1.05, -0.42, 0.15], r: [0.6, 0.45, 1.6], bend: 0.04, twist: 0.08, dip: 0.02, nod: 0.1, orb: 0.3, bolt: 0 }],
    [10, { l: [0.84, -0.38, 0.1] }],
    [10.5, { l: [1.08, -0.44, 0.15] }],
    [11, { l: [0.84, -0.38, 0.1] }],
  ],
}
/* What is too tall to lie across anybody: it stands on the floor, the neck in one hand, and the other goes to and fro */
const FIDDLE = { ...STRINGS, spent: { ...STRINGS.spent, r: GUITAR.spent.r }, keys: STRINGS.keys.map(([time, change]) => [time, change.r ? { ...change, r: GUITAR.keys[0][1].r } : change]) }

const STANCES = { sword: SWORD, greatsword: GREATSWORD, bow: BOW, staff: STAFF, strings: STRINGS, guitar: GUITAR, fiddle: FIDDLE, cast: CAST, spear: SPEAR, fists: FISTS, beast: BEAST }
export const KINDS = Object.keys(STANCES)
/** Those whose right hand has something long in it, a staff or the neck of an instrument, that magic comes out of. */
export const UPRIGHT = new Set(['staff', 'strings', 'guitar', 'fiddle'])

/* What each loop is made of, worked out once: every moment with all of its parts */
for (const stance of Object.values(STANCES)) {
  let last = { ...REST }
  stance.at = stance.keys.map(([time, change]) => ({ time, ...(last = { ...last, ...change }) }))
  stance.at.push({ ...stance.at[0], time: stance.loop })
  stance.spent = { ...REST, ...stance.spent }
}

/* Who fights how; the others gather magic between their hands */
const OF = { guerreiro: 'sword', vitor: 'sword', arqueiro: 'bow', mago: 'staff', sacerdotisa: 'staff', encantadora: 'strings', necromante: 'staff', esqueleto: 'spear', orc: 'fists', john: 'fists', barao: 'fists', zumbis: 'beast', golem: 'beast', aranha: 'beast', hidra: 'beast', dragao: 'beast' }
/** How a hero stands: one of KINDS. A giant weapon from the shop (holograms/weapons.js) may ask for a stance of its own. */
export const stanceOf = (card, weapon = null) => weaponOf(card, weapon)?.kind || OF[familyOf(card)] || 'cast'

/** What a stance says of a moment, to be filled by `wait`. */
export const waiting = () => ({ l: [0, 0, 0], r: [0, 0, 0], ...REST, hop: 0 })

/** The stance `t` seconds into its loop, written into `w`; t = 0 is the guard. */
export function wait(kind, t, w = waiting()) {
  const { at, loop, hops = [], aims = [] } = STANCES[kind], now = ((t % loop) + loop) % loop
  let i = at.length - 2
  while (i > 0 && at[i].time > now) i--
  const a = at[i], b = at[i + 1], k = ease((now - a.time) / (b.time - a.time))
  for (const part of PARTS) w[part] = mix(a[part], b[part], k)
  for (let j = 0; j < 3; j++) { w.l[j] = mix(a.l[j], b.l[j], k); w.r[j] = mix(a.r[j], b.r[j], k) }
  w.drawn = a.drawn
  w.hop = 0
  for (const [from, to, long] of hops) {
    if (now < from || now > to) continue
    const beat = ((now - from) / long) % 1, up = max(0, sin(beat * PI * 2 - 0.6)) // on the floor for half of it
    w.hop = 0.042 * up
    w.dip += 0.035 * max(0, -sin(beat * PI * 2 - 0.6))
  }
  for (const [from, to] of aims) {
    if (now < from || now > to) continue
    const much = ease((now - from) / 0.3) * ease((to - now) / 0.3)
    w.twist += 0.05 * sin((now - from) * 3.1) * much
    w.l[0] += 0.035 * sin((now - from) * 4.3) * much
  }
  return w
}
/** That moment, as who can hardly stand makes it: `much` (0 to 1) of the way to their arms hanging and their trunk over their knees. */
export function tire(kind, w, much) {
  const { spent } = STANCES[kind]
  for (const part of PARTS) w[part] = mix(w[part], spent[part], much)
  for (let j = 0; j < 3; j++) { w.l[j] = mix(w.l[j], spent.l[j], much); w.r[j] = mix(w.r[j], spent.r[j], much) }
  w.hop *= 1 - much
  return w
}
/** How long a stance's loop is, in seconds. */
export const loopOf = (kind) => STANCES[kind].loop
/** The foot in front: -1 the left one, 1 the right one, 0 neither. */
export const leadOf = (kind) => STANCES[kind].lead

/** Nearer to that moment, `k` of the way: nothing jumps, whatever interrupted the loop. */
export function draw(now, target, k) {
  for (const arm of ['l', 'r']) for (let j = 0; j < 3; j++) now[arm][j] += (target[arm][j] - now[arm][j]) * k
  for (const part of [...PARTS, 'hop']) now[part] += (target[part] - now[part]) * k
  now.drawn = target.drawn
  return now
}

/* How the arm with the staff is when it is made (gear.js, HOLD): upright; and how high it ends */
export const STAFF_MADE = { arm: [0.18, 0.22, 0.95], top: 1.39 }
const NECK_MADE = [0.6, 0.45, 1.6]
/** How the right arm is when what goes with that stance is made, if it is one of UPRIGHT. */
export const madeAt = (kind) => (kind === 'guitar' || kind === 'fiddle' ? NECK_MADE : STAFF_MADE.arm)

const about = ([x, y, z], pitch) => [x, y * Math.cos(pitch) + z * sin(pitch), z * Math.cos(pitch) - y * sin(pitch)]
const aside = ([x, y, z], roll) => [x * Math.cos(roll) - y * sin(roll), x * sin(roll) + y * Math.cos(roll), z]
/** How the forearm carries what points that way, `v`, when it is made with the arm at `made` (as the shader turns it, material.js). */
export function carried(v, side, arm, made) {
  const hung = about(aside(about(v, -made[0]), -side * made[1]), -made[2])
  return about(aside(about(hung, arm[2]), side * arm[1]), arm[0])
}

/**
 * Where a hand is on the figure as it is made (before its trunk bends), side -1 the left one, 1 the right
 * one: shoulder: what the figure says of its arms ([across, height, elbow across, elbow height], build.js).
 */
export function handAt([sx, sy, ex, ey], side, [forward, out, elbow]) {
  const upper = [side * (ex - sx), ey - sy, 0], fore = (sy - ey) * 0.98
  // The forearm turns at the elbow, then the whole arm at the shoulder: aside, then forward (material.js)
  const [, down, ahead] = about([0, -fore, 0], elbow), [x, y, z] = about(aside([upper[0], upper[1] + down, ahead], side * out), forward)
  return [side * sx + x, sy + y, z]
}
