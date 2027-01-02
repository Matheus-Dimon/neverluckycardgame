/*
 * The ground each hero fights from: no pedestal, but a piece of the hall that has become theirs. Swords
 * and shields stand in the earth round a warrior, arrows full of magic round an archer, a mist of magic
 * and a circle cut in the stone round a mage; the rivals have bones, rocks or gold. What the player wears
 * (holograms/themes.js) says its colours and what lies over it: snow, embers, gold, stars, leaves.
 *
 * What each one has is worked out here in plain numbers (plotOf: tests/enginePlots.test.mjs) and drawn by
 * plotScene.js. Nothing is left to chance: the same hero in the same look has always the same ground.
 */
import { themeOf } from '../holograms/themes.js'
import { familyOf } from './stances.js'

/** How far a plot reaches from its hero, across and along (its own units: the hero's scale). */
export const REACH = { x: 0.56, z: 0.62 }

/* The earth of each kind: its dark, middle and light tones, and what is in it: a circle of runes, tufts of grass, clods */
const EARTH = {
  arms: { soil: ['#2a1f18', '#4a382a', '#6b5440'], runes: 0, grass: 0.12 },
  arrows: { soil: ['#1c2417', '#33402a', '#55633a'], runes: 0, grass: 1 },
  mist: { soil: ['#191522', '#2c2638', '#474058'], runes: 1, grass: 0 },
  bones: { soil: ['#1d1a1c', '#36302e', '#564c44'], runes: 0.7, grass: 0 },
  rocks: { soil: ['#221d1a', '#3e362f', '#5f5548'], runes: 0, grass: 0.1 },
  gold: { soil: ['#241a14', '#43301f', '#6a4d2c'], runes: 0, grass: 0 },
}
export const KINDS = Object.keys(EARTH)

const OF = {
  guerreiro: 'arms', vitor: 'arms', john: 'arms', orc: 'arms', arqueiro: 'arrows', trevo: 'arrows',
  barao: 'gold', acaso: 'gold', fortunato: 'gold', golem: 'rocks', dragao: 'rocks', hidra: 'rocks',
  zumbis: 'bones', esqueleto: 'bones', lich: 'bones', necromante: 'bones', duda: 'bones', aranha: 'bones',
}

/*
 * What a look lays over the earth, by what floats round it (themes.js): cover, a colour and how much of the
 * ground it takes; cracks, how much light comes up through it; specks, bright grains; rays, cut round the
 * hero; air, what goes up or comes down there; ramp, the colours
 * (vfx/textures.js) of what a fall shakes out of it.
 */
const OVER = {
  snow: { cover: ['#c3d6e2', 0.62], cracks: 0, specks: 0.35, rays: 0, air: 'fall', ramp: 'ice' },
  void: { cover: ['#150d20', 0.45], cracks: 0.75, specks: 0.1, rays: 0, air: 'orbit', ramp: 'shadow' },
  coins: { cover: ['#8a6424', 0.2], cracks: 0, specks: 1, rays: 0, air: 'glint', ramp: 'gold' },
  embers: { cover: ['#241d1b', 0.5], cracks: 0.9, specks: 0.2, rays: 0, air: 'rise', ramp: 'ember' },
  smoke: { cover: ['#4a444c', 0.5], cracks: 0.35, specks: 0.1, rays: 0, air: 'rise', ramp: 'dust' },
  flames: { cover: ['#1f1412', 0.5], cracks: 1, specks: 0.2, rays: 0, air: 'rise', ramp: 'fire' },
  rays: { cover: ['#7a5c2a', 0.25], cracks: 0, specks: 0.4, rays: 1, air: 'glint', ramp: 'holy' },
  stars: { cover: ['#141b36', 0.6], cracks: 0, specks: 0.9, rays: 0, air: 'orbit', ramp: 'arcane' },
  leaves: { cover: ['#2f5a34', 0.4], cracks: 0, specks: 0.3, rays: 0, air: 'fall', ramp: 'leaf' },
}
const PLAIN = { cover: ['#000000', 0], cracks: 0, specks: 0.08, rays: 0, air: 'rise' }

/*
 * What stands in the earth: [what, across, along, how big, which way it leans, how much]. Across and along
 * go from -1 to 1 of the plot. In front of the hero it stays low: the feet are seen, and the rows beside.
 */
const STANDS = {
  arms: [
    ['sword', -0.78, -0.62, 1.05, 0.5, 0.16], ['kite', -0.98, 0.12, 1, 0.7, 0.3], ['sword', 0.86, -0.72, 0.95, -0.6, 0.22], ['round', 0.98, 0.02, 1, -0.5, 0.36],
    ['sword', -0.7, 0.78, 0.8, 0.9, 0.3], ['shard', 0.72, 0.8, 0.8, -0.8, 0.4], ['sword', 0.1, -1, 0.9, 0.2, 0.12], ['pebble', -0.3, 0.9, 1, 0, 0], ['pebble', 0.42, 0.62, 0.7, 0, 0],
  ],
  arrows: [
    ['arrow', -0.85, -0.45, 1, 0.6, 0.24], ['arrow', -0.72, -0.72, 0.92, 0.2, 0.14], ['arrow', -1, 0.18, 0.95, 1, 0.32], ['arrow', -0.78, 0.66, 0.86, 0.8, 0.26], ['arrow', -0.3, 0.98, 0.8, 0.5, 0.36],
    ['arrow', 0.34, 0.94, 0.78, -0.5, 0.3], ['arrow', 0.8, 0.64, 0.88, -0.8, 0.22], ['arrow', 1, 0.08, 0.96, -1, 0.3], ['arrow', 0.84, -0.5, 1, -0.5, 0.18], ['arrow', 0.5, -0.92, 0.94, -0.2, 0.2], ['arrow', -0.24, -1, 0.96, 0.1, 0.16],
    ['tuft', -0.55, 0.86, 1, 0, 0], ['tuft', 0.62, 0.84, 0.9, 1, 0], ['tuft', -0.96, -0.12, 1.1, 2, 0], ['tuft', 0.94, -0.24, 1, 3, 0], ['tuft', 0.04, 1.02, 0.8, 4, 0],
  ],
  mist: [
    ['crystal', -0.9, -0.5, 1, 0.5, 0.2], ['crystal', -1, 0.34, 0.72, 0.9, 0.3], ['crystal', 0.92, -0.42, 0.9, -0.6, 0.24], ['crystal', 0.98, 0.42, 0.62, -0.9, 0.3], ['crystal', 0.2, -1, 0.8, 0.1, 0.1], ['crystal', -0.46, 0.94, 0.44, 0.4, 0.3],
  ],
  bones: [
    ['skull', -0.84, 0.5, 1, 0.5, 0], ['skull', 0.86, 0.56, 0.86, -0.6, 0], ['bone', -0.94, -0.2, 1, 0.6, 0.3], ['bone', 0.94, -0.3, 1.1, -0.5, 0.24], ['bone', -0.5, -0.9, 1, 0.2, 0.2], ['skull', 0.5, -0.92, 0.9, 0.2, 0], ['crystal', -0.96, 0.02, 0.6, 0.6, 0.3], ['crystal', 0.98, 0.1, 0.56, -0.6, 0.3],
  ],
  rocks: [
    ['rock', -0.92, -0.3, 1.2, 0.3, 0.1], ['rock', 0.92, -0.42, 1.3, 1.2, 0.1], ['rock', -0.82, 0.62, 0.8, 2, 0.1], ['rock', 0.86, 0.6, 0.7, 2.6, 0.1], ['rock', 0.1, -1, 1, 3, 0.1], ['pebble', -0.3, 0.94, 1, 0, 0], ['pebble', 0.4, 0.9, 0.8, 0, 0],
  ],
  gold: [
    ['coins', -0.88, 0.34, 1, 0, 0], ['coins', 0.9, 0.42, 1.2, 0, 0], ['coins', -0.6, 0.84, 0.7, 0, 0], ['coins', 0.56, 0.86, 0.6, 0, 0], ['coins', -0.86, -0.5, 1.2, 0, 0], ['coins', 0.9, -0.4, 1, 0, 0], ['coins', 0.1, -1, 0.9, 0, 0],
  ],
}

/* How much mist lies there: a mage's is what they stand in */
const MIST = { mist: 1, bones: 0.7, arms: 0.16, arrows: 0.26, rocks: 0.2, gold: 0.12 }

/* What a fall shakes out of a ground that no look has changed */
const RAMP = { arms: 'dust', arrows: 'leaf', mist: 'arcane', bones: 'poison', rocks: 'stone', gold: 'gold' }

/* The magic of who stands in the mist, when it is not a mage's */
const MAGIC = { sacerdotisa: '#ecc86a', encantadora: '#f08ad0' }

/** The ground of a hero (field.js): its kind, its colours, what lies over it, what stands in it and what is in its air. */
export function plotOf(hero) {
  const kind = OF[familyOf(hero.card)] || 'mist', theme = themeOf(hero), over = OVER[theme.particles] || PLAIN, earth = EARTH[kind]
  // With no look, a mage's magic is violet and an archer's green, whoever they fight for
  const own = theme.particles ? theme.tint : MAGIC[familyOf(hero.card)] || (kind === 'mist' ? '#a884e0' : kind === 'arrows' ? '#9ccf72' : kind === 'bones' ? '#7fbf9a' : theme.tint)
  return { kind, magic: own, glow: theme.particles ? theme.glow : own, ramp: RAMP[kind], ...earth, ...over, stands: STANDS[kind], mist: MIST[kind] }
}
