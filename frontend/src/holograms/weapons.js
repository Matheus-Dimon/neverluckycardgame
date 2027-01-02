/*
 * What the heroes have in their hands: their own weapon and, over it, the giant one they may be wearing
 * from the shop (HERO_WEAPON:<hero>, server: CosmeticCatalog). Only looks: no rule reads any of it. Plain
 * data, with no scene and no page, for the field (engine/), the holograms and the shop.
 *
 * The solids are in model/arsenal.js. Here is what everybody else has to know of each weapon: how it is
 * held (kind: engine/stances.js), its colours, what lives round it (air: engine/plotScene.js; particles:
 * holograms/themes.js), the paint of its trail (ramp: vfx/textures.js) and where it is: `way`, the
 * direction it points to from the hand that holds it, as it is made, and how far along it begins and ends
 * (from, to; a figure is about 1.27 high). hub: how far along the thing that glows most is. suits: the look of its
 * hero it was made to go with (null: the hero as they were made); every look has one (suitsOf).
 */

import { dressOf } from './dress.js'

/** The first word of a portrait: the hero, whatever they wear ('guerreiro-solar' → 'guerreiro'). */
export const familyOf = (card) => String(card?.portrait || '').split('-')[0]

const SLANT = [0.16, 1, 0.3] // square to the forearm, as a closed hand holds it, and a little away from the face
const STAFF = [0.12, 1, -0.02], GUITAR = [0.82, 0.57, 0]
export const WEAPONS = {
  weapon_guerreiro_lava: { of: 'guerreiro', kind: 'greatsword', color: '#ff7a1a', core: '#ffb347', air: 'ember', particles: 'embers', ramp: 'cinder', side: 1, way: SLANT, from: 0.12, to: 0.82, hub: 0.44, shield: 'lava', suits: 'skin_guerreiro_cinzas' },
  weapon_guerreiro_juizo: { of: 'guerreiro', kind: 'greatsword', color: '#ff8c2e', core: '#ffd27a', air: 'ember', particles: 'embers', ramp: 'fire', side: 1, way: SLANT, from: 0.46, to: 0.76, hub: 0.59, heavy: true, shield: 'judgement', suits: null },
  weapon_guerreiro_amanhecer: { of: 'guerreiro', kind: 'greatsword', color: '#ffd76a', core: '#fff3c4', air: 'spark', particles: 'rays', ramp: 'solar', side: 1, way: SLANT, from: 0.12, to: 0.86, hub: 0.1, rays: true, shield: 'dawn', suits: 'skin_guerreiro_solar' },
  weapon_guerreiro_frigideira: { of: 'guerreiro', kind: 'greatsword', color: '#ffb25a', core: '#fff0c0', air: 'kitchen', particles: 'smoke', ramp: 'fire', side: 1, way: SLANT, from: 0.34, to: 0.82, hub: 0.58, heavy: true, shield: 'lid', suits: null },
  weapon_guerreiro_geada: { of: 'guerreiro', kind: 'greatsword', color: '#8fd8ff', core: '#f0fbff', air: 'snow', particles: 'snow', ramp: 'winter', side: 1, way: SLANT, from: 0.36, to: 0.92, hub: 0.58, shield: 'glacier', suits: 'skin_guerreiro_inverno' },
  weapon_guerreiro_mangual: { of: 'guerreiro', kind: 'greatsword', color: '#ff6a1a', core: '#ffd070', air: 'pyre', particles: 'flames', ramp: 'cinder', side: 1, way: SLANT, from: 0.44, to: 0.89, hub: 0.65, heavy: true, shield: 'comet', suits: 'skin_guerreiro_cinzas' },
  weapon_mago_abismo: { of: 'mago', kind: 'staff', color: '#b26bff', core: '#e3b8ff', air: 'mote', particles: 'void', ramp: 'shade', side: 1, way: STAFF, from: 0.72, to: 1.2, hub: 0.95, suits: 'skin_mago_sombra' },
  weapon_mago_alma: { of: 'mago', kind: 'staff', color: '#7dffb0', core: '#d8ffe6', air: 'soul', particles: 'smoke', ramp: 'emerald', side: 1, way: STAFF, from: 0.76, to: 1.24, hub: 0.95, suits: 'skin_mago_sombra' },
  weapon_mago_tempestade: { of: 'mago', kind: 'staff', color: '#6fd8ff', core: '#e6fbff', air: 'storm', particles: 'stars', ramp: 'bolt', side: 1, way: STAFF, from: 0.74, to: 1.16, hub: 0.95, bolts: true, suits: null },
  weapon_mago_torre: { of: 'mago', kind: 'staff', color: '#b26bff', core: '#ffd9a0', air: 'mote', particles: 'smoke', ramp: 'arcane', side: 1, way: STAFF, from: 0.6, to: 1.3, hub: 0.95, heavy: true, suits: null },
  weapon_mago_braseiro: { of: 'mago', kind: 'staff', color: '#ff7a1a', core: '#ffd070', air: 'pyre', particles: 'embers', ramp: 'cindermage', side: 1, way: STAFF, from: 0.64, to: 1.2, hub: 0.9, suits: 'skin_mago_cinzas' },
  weapon_mago_planetario: { of: 'mago', kind: 'staff', color: '#7ab8ff', core: '#ffe6a0', air: 'orbit', particles: 'stars', ramp: 'astral', side: 1, way: STAFF, from: 0.64, to: 1.24, hub: 0.92, suits: 'skin_mago_astral' },
  weapon_arqueiro_chifre: { of: 'arqueiro', kind: 'bow', color: '#ff7a1a', core: '#ffc46b', air: 'horn', particles: 'embers', ramp: 'cinderbow', side: -1, way: [0, 1, 0], from: -0.66, to: 0.66, hub: 0, suits: 'skin_arqueiro_cinzas' },
  weapon_arqueiro_muralhas: { of: 'arqueiro', kind: 'bow', color: '#ffb35c', core: '#ffe1ae', air: 'siege', particles: 'embers', ramp: 'fire', side: -1, way: [0, 0.03, 1], from: -0.1, to: 0.7, hub: 0.6, heavy: true, suits: null },
  weapon_arqueiro_aurora: { of: 'arqueiro', kind: 'bow', color: '#8fe8ff', core: '#eaffff', air: 'boreal', particles: 'snow', ramp: 'winter', side: -1, way: [0, 1, 0], from: -0.68, to: 0.68, hub: 0, aurora: true, suits: null },
  weapon_arqueiro_taverna: { of: 'arqueiro', kind: 'bow', color: '#ffb24a', core: '#fff0c0', air: 'kitchen', particles: 'embers', ramp: 'goldbow', side: -1, way: [0, 1, 0], from: -0.62, to: 0.64, hub: 0, suits: null },
  weapon_arqueiro_galhada: { of: 'arqueiro', kind: 'bow', color: '#6ade86', core: '#e6ffb0', air: 'grove', particles: 'leaves', ramp: 'emerald', side: -1, way: [0, 1, 0], from: -0.66, to: 0.66, hub: 0, suits: 'skin_arqueiro_esmeralda' },
  weapon_arqueiro_dragoes: { of: 'arqueiro', kind: 'bow', color: '#ffd25a', core: '#ffb0a0', air: 'spark', particles: 'coins', ramp: 'goldbow', side: -1, way: [0, 1, 0], from: -0.62, to: 0.62, hub: 0, suits: 'skin_arqueiro_ouro' },
  // Sister Serafina leans on hers, and Lira Semitom plays hers (strings: stances.js)
  weapon_sacerdotisa_sino: { of: 'sacerdotisa', kind: 'staff', color: '#ffd25a', core: '#fff6c8', air: 'spark', particles: 'rays', ramp: 'holy', side: 1, way: STAFF, from: 0.34, to: 0.96, hub: 0.62, heavy: true, suits: null },
  weapon_sacerdotisa_rosas: { of: 'sacerdotisa', kind: 'staff', color: '#ff6a86', core: '#ffd0d8', air: 'bloom', particles: 'leaves', ramp: 'rose', side: 1, way: STAFF, from: 0.1, to: 0.98, hub: 0.82, suits: 'skin_sacerdotisa_rosas' },
  weapon_sacerdotisa_turibulo: { of: 'sacerdotisa', kind: 'staff', color: '#ff7a2a', core: '#ffd470', air: 'censer', particles: 'smoke', ramp: 'cindermage', side: 1, way: STAFF, from: 0.34, to: 0.94, hub: 0.52, suits: 'skin_sacerdotisa_cinzas' },
  weapon_sacerdotisa_lua: { of: 'sacerdotisa', kind: 'staff', color: '#a8c8ff', core: '#f4f8ff', air: 'orbit', particles: 'stars', ramp: 'winter', side: 1, way: STAFF, from: 0.5, to: 1.04, hub: 0.79, suits: null },
  weapon_sacerdotisa_mares: { of: 'sacerdotisa', kind: 'staff', color: '#4ae0e0', core: '#dcfffa', air: 'tide', particles: 'snow', ramp: 'tide', side: 1, way: STAFF, from: 0.44, to: 1.14, hub: 0.64, suits: 'skin_sacerdotisa_mares' },
  weapon_sacerdotisa_serafim: { of: 'sacerdotisa', kind: 'staff', color: '#ffe08a', core: '#ffffff', air: 'grace', particles: 'rays', ramp: 'holy', side: 1, way: STAFF, from: 0.5, to: 1.26, hub: 0.8, rays: true, suits: null },
  weapon_encantadora_alaude: { of: 'encantadora', kind: 'guitar', color: '#ff8ad8', core: '#ffe6f6', air: 'song', particles: 'stars', ramp: 'song', side: 1, way: GUITAR, from: -0.66, to: 0.42, hub: 0.3, suits: null },
  weapon_encantadora_violino: { of: 'encantadora', kind: 'fiddle', color: '#4ae8c8', core: '#fff2b0', air: 'song', particles: 'leaves', ramp: 'tide', side: 1, way: STAFF, from: -0.6, to: 0.34, hub: 0.2, suits: 'skin_encantadora_baile' },
  weapon_encantadora_lira: { of: 'encantadora', kind: 'strings', color: '#ff7a2a', core: '#ffd470', air: 'ballad', particles: 'embers', ramp: 'cinder', side: 1, way: STAFF, from: 0.3, to: 1.26, hub: 0.72, suits: 'skin_encantadora_cinzas' },
  weapon_encantadora_bandolim: { of: 'encantadora', kind: 'guitar', color: '#c07aff', core: '#dff2ff', air: 'serenade', particles: 'stars', ramp: 'astral', side: 1, way: GUITAR, from: -0.7, to: 0.52, hub: 0.44, suits: null },
  weapon_encantadora_harpa: { of: 'encantadora', kind: 'strings', color: '#6affc0', core: '#eafff4', air: 'hymn', particles: 'snow', ramp: 'winter', side: 1, way: STAFF, from: -0.4, to: 0.98, hub: 0.3, aurora: true, suits: 'skin_encantadora_aurora' },
  weapon_encantadora_violoncelo: { of: 'encantadora', kind: 'strings', color: '#6fb8ff', core: '#f0f8ff', air: 'thunder', particles: 'stars', ramp: 'bolt', side: 1, way: STAFF, from: -0.3, to: 1.04, hub: 0.5, bolts: true, heavy: true, suits: null },
}
export const WEAPON_IDS = Object.keys(WEAPONS)

/** The giant weapons made to go with that look of that hero (skin null: as they were made). */
export const suitsOf = (portrait, skin = null) => WEAPON_IDS.filter(id => WEAPONS[id].of === portrait && WEAPONS[id].suits === (skin || null))

/** The weapon that hero has on, { id, ...of WEAPONS }: null without one, or with one made for another hero. */
export function weaponOf(card, id) {
  const weapon = WEAPONS[id]
  return weapon && weapon.of === familyOf(card) ? { id, ...weapon } : null
}

/*
 * Their own weapon, where their picture shows it on their back or by their side: carried, the parts of the
 * sculpted figure it takes the place of (model/sculpt.js). sheathes: that one, a sword, is seen again on
 * the back while the hand has let go of it.
 */
const SWORD_ART = { sheathes: true, carried: [4, 5] }
const ARMS = {
  guerreiro: { ...SWORD_ART, right: { item: 'sword', len: 0.6, wide: 0.075, guard: 'bone', dir: [0.16, 1, 0.3], held: 'steel' }, left: { item: 'bulwark', look: 'plain' } },
  'guerreiro-solar': { ...SWORD_ART, right: { item: 'sword', len: 0.6, wide: 0.075, blade: 'gold', guard: 'silver', dir: [0.16, 1, 0.3], held: 'gold' }, left: { item: 'bulwark', look: 'solar' } },
  vitor: { sheathes: true, right: { item: 'sword', len: 0.6, wide: 0.075, guard: 'brass' }, left: { item: 'shield', kind: 'kite', face: 'blue', rim: 'gold', emblem: 'cross', size: 1.1 }, back: { item: 'swordBack', guard: 'brass' } },
  arqueiro: { carried: [4, 5], left: { item: 'bow', len: 1, look: 'war' }, right: { item: 'arrow', fletch: 'moss' } },
  'arqueiro-esmeralda': { carried: [4, 5], left: { item: 'bow', len: 1, look: 'war' }, right: { item: 'arrow', fletch: 'emerald', head: 'gold' } },
  mago: { carried: [4, 5, 6, 7, 8, 9, 10], right: { item: 'staff', wood: 'leather', head: 'orb', glow: 'glowViolet' } },
  'mago-astral': { carried: [4, 5, 6, 7, 8, 9, 10], right: { item: 'staff', wood: 'gold', head: 'ice', glow: 'frost' } },
  'mago-sombra': { carried: [4, 5, 6, 7, 8, 9, 10], right: { item: 'staff', wood: 'night', head: 'orb', glow: 'glowViolet' } },
  sacerdotisa: { carried: [], right: { item: 'crozier', look: 'bell' } },
  'sacerdotisa-rosas': { carried: [], right: { item: 'crozier', look: 'rose' } },
  'sacerdotisa-mares': { carried: [], right: { item: 'crozier', look: 'tide' } },
  'sacerdotisa-cinzas': { carried: [], right: { item: 'crozier', look: 'censer' } },
  encantadora: { carried: [], right: { item: 'harp', look: 'gilded' } },
  'encantadora-baile': { carried: [], right: { item: 'harp', look: 'violin' } },
  'encantadora-aurora': { carried: [], right: { item: 'harp', look: 'ice' } },
  'encantadora-cinzas': { carried: [], right: { item: 'harp', look: 'lyre' } },
  necromante: { carried: [4, 10, 11], right: { item: 'staff', wood: 'brown', head: 'skull', glow: 'glowGreen' } },
  esqueleto: { carried: [3, 9, 10], right: { item: 'spear' }, left: { item: 'shield', kind: 'round', face: 'brown', rim: 'iron', size: 1.2 } },
}

/**
 * What a hero has in their hands. A weapon from the shop takes the place of their own, wherever that was:
 * nothing of it is left on the back or in the hand, and the other hand keeps what goes with it (the arrow is the
 * new bow's own; the shield is made of the same as the weapon). A skin (dress.js) changes their own weapon and
 * shield too, and what they wear. wears: the id of the weapon; key: of all of it, for who keeps figures already made.
 */
export function armsOf(card, id = null, skin = null) {
  const own = ARMS[card?.portrait] || ARMS[familyOf(card)] || null, weapon = weaponOf(card, id), dress = dressOf(card, skin)
  if (!weapon && !dress) return own
  const over = dress ? wornOf(dress) : {}, { left, right } = own, hand = dress?.fist || right?.held
  const shield = left?.item === 'bulwark' ? { ...left, look: weapon?.shield || dress?.shield || left.look } : left
  const key = [weapon?.id, dress?.id].join('|')
  if (!weapon) {
    return { ...own, ...over, key, right: { ...right, ...(dress.sword || dress.staff || dress.arrow), ...(hand && { held: hand }) }, left: dress.bow ? { ...left, ...dress.bow } : shield }
  }
  const held = { item: id, ...(hand && { held: hand }) }
  return weapon.side > 0
    ? { ...over, key, wears: id, carried: own.carried, right: held, left: shield }
    : { ...over, key, wears: id, carried: own.carried, left: held, right: weapon.heavy ? undefined : { ...right, item: `${id}_arrow` } }
}

/** What a skin puts on the figure itself, with nothing in its hands: { off, adds, dye, key }; null: nothing. */
export function wornBy(card, skin) {
  const dress = dressOf(card, skin)
  return dress && { ...wornOf(dress), key: `|${dress.id}` }
}
const wornOf = ({ id, off, wears, dye }) => ({ off, adds: wears, dye: dye ? id : null })

/** What gives light in the hand of that hero: the giant weapon they wear or else the bow of their skin (as WEAPONS); null: nothing does. */
export function lightOf(card, id = null, skin = null) {
  const bow = BOW_AIR[dressOf(card, skin)?.bow?.look]
  return weaponOf(card, id) || (bow ? { kind: 'bow', side: -1, way: [0, 1, 0], from: -0.5, to: 0.5, hub: 0, ...bow } : null)
}
const BOW_AIR = { // by the look of it (model/bows.js)
  ember: { color: '#ff7a1a', core: '#ffc46b', air: 'ember' }, gilded: { color: '#ffd25a', core: '#fff6c8', air: 'spark' }, grove: { color: '#6ade86', core: '#e6ffb0', air: 'grove', from: -0.56, to: 0.56 },
}

/** What their shield is made of, for the air round it: { color, core, air }; null: it is only wood and iron. */
export function shieldOf(card, id = null, skin = null) {
  const left = armsOf(card, id, skin)?.left
  return left?.item === 'bulwark' ? SHIELD_AIR[left.look] || null : null
}
const SHIELD_AIR = {
  lava: { color: '#ff7a1a', core: '#ffb347', air: 'ember' }, comet: { color: '#ff6a1a', core: '#ffd070', air: 'ember' }, glacier: { color: '#8fd8ff', core: '#f0fbff', air: 'snow' }, judgement: { color: '#ff8c2e', core: '#ffd27a', air: 'ember' }, dawn: { color: '#ffd76a', core: '#fff3c4', air: 'spark' },
  lid: { color: '#ffb25a', core: '#fff0c0', air: 'spark' }, winter: { color: '#8fd8ff', core: '#f0fbff', air: 'snow' }, cinder: { color: '#ff7a1a', core: '#ffc46b', air: 'ember' }, solar: { color: '#ffd25a', core: '#fff6c8', air: 'spark' },
}
