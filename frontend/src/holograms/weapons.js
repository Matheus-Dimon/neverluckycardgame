/*
 * What the heroes have in their hands: their own weapon and, over it, the giant one they may be wearing
 * from the shop (HERO_WEAPON:<hero>, server: CosmeticCatalog). Only looks: no rule reads any of it. Plain
 * data, with no scene and no page, for the field (engine/), the holograms and the shop.
 *
 * The solids are in model/arsenal.js. Here is what everybody else has to know of each weapon: how it is
 * held (kind: engine/stances.js), its colours, what lives round it (air: engine/plotScene.js; particles:
 * holograms/themes.js), the paint of its trail (ramp: vfx/textures.js) and where it is: `way`, the
 * direction it points to from the hand that holds it, as it is made, and how far along it begins and ends
 * (from, to; a figure is about 1.27 high). hub: how far along the thing that glows most is.
 */

/** The first word of a portrait: the hero, whatever they wear ('guerreiro-solar' → 'guerreiro'). */
export const familyOf = (card) => String(card?.portrait || '').split('-')[0]

const SLANT = [0.72, 1, -0.06] // out from the shoulder, so that it covers neither the face nor the shield
const STAFF = [0.12, 1, -0.02]
export const WEAPONS = {
  weapon_guerreiro_lava: { of: 'guerreiro', kind: 'greatsword', color: '#ff7a1a', core: '#ffb347', air: 'ember', particles: 'embers', ramp: 'cinder', side: 1, way: SLANT, from: 0.18, to: 1.3, hub: 0.66 },
  weapon_guerreiro_juizo: { of: 'guerreiro', kind: 'greatsword', color: '#ff8c2e', core: '#ffd27a', air: 'ember', particles: 'embers', ramp: 'fire', side: 1, way: SLANT, from: 0.7, to: 1.14, hub: 0.93, heavy: true },
  weapon_guerreiro_amanhecer: { of: 'guerreiro', kind: 'greatsword', color: '#ffd76a', core: '#fff3c4', air: 'spark', particles: 'rays', ramp: 'solar', side: 1, way: SLANT, from: 0.16, to: 1.36, hub: 0.15, rays: true },
  weapon_mago_abismo: { of: 'mago', kind: 'staff', color: '#b26bff', core: '#e3b8ff', air: 'mote', particles: 'void', ramp: 'shade', side: 1, way: STAFF, from: 0.72, to: 1.2, hub: 0.95 },
  weapon_mago_alma: { of: 'mago', kind: 'staff', color: '#7dffb0', core: '#d8ffe6', air: 'soul', particles: 'smoke', ramp: 'emerald', side: 1, way: STAFF, from: 0.76, to: 1.24, hub: 0.95 },
  weapon_mago_tempestade: { of: 'mago', kind: 'staff', color: '#6fd8ff', core: '#e6fbff', air: 'storm', particles: 'stars', ramp: 'bolt', side: 1, way: STAFF, from: 0.74, to: 1.16, hub: 0.95, bolts: true },
  weapon_arqueiro_chifre: { of: 'arqueiro', kind: 'bow', color: '#ff7a1a', core: '#ffc46b', air: 'ember', particles: 'embers', ramp: 'cinderbow', side: -1, way: [0, 1, 0], from: -0.66, to: 0.66, hub: 0 },
  weapon_arqueiro_muralhas: { of: 'arqueiro', kind: 'bow', color: '#ffb35c', core: '#ffe1ae', air: 'ember', particles: 'embers', ramp: 'fire', side: -1, way: [0, 0.03, 1], from: -0.1, to: 0.7, hub: 0.6, heavy: true },
  weapon_arqueiro_aurora: { of: 'arqueiro', kind: 'bow', color: '#8fe8ff', core: '#eaffff', air: 'snow', particles: 'snow', ramp: 'winter', side: -1, way: [0, 1, 0], from: -0.68, to: 0.68, hub: 0, aurora: true },
}
export const WEAPON_IDS = Object.keys(WEAPONS)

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
  guerreiro: { ...SWORD_ART, right: { item: 'sword', len: 0.6, wide: 0.075, guard: 'bone' }, left: { item: 'shield', kind: 'heater', face: 'blood', rim: 'silver', emblem: 'cross', size: 1.2 } },
  'guerreiro-solar': { ...SWORD_ART, right: { item: 'sword', len: 0.6, wide: 0.075, blade: 'gold', guard: 'silver' }, left: { item: 'shield', kind: 'heater', face: 'white', rim: 'gold', emblem: 'sun', size: 1.2 } },
  vitor: { sheathes: true, right: { item: 'sword', len: 0.6, wide: 0.075, guard: 'brass' }, left: { item: 'shield', kind: 'kite', face: 'blue', rim: 'gold', emblem: 'cross', size: 1.1 }, back: { item: 'swordBack', guard: 'brass' } },
  arqueiro: { carried: [4, 5], left: { item: 'bow', len: 0.86 }, right: { item: 'arrow', fletch: 'moss' } },
  'arqueiro-esmeralda': { carried: [4, 5], left: { item: 'bow', len: 0.86, wood: 'gold' }, right: { item: 'arrow', fletch: 'emerald', head: 'gold' } },
  mago: { carried: [4, 5, 6, 7, 8, 9, 10], right: { item: 'staff', wood: 'leather', head: 'orb', glow: 'glowViolet' } },
  'mago-astral': { carried: [4, 5, 6, 7, 8, 9, 10], right: { item: 'staff', wood: 'gold', head: 'ice', glow: 'frost' } },
  necromante: { carried: [4, 10, 11], right: { item: 'staff', wood: 'brown', head: 'skull', glow: 'glowGreen' } },
  esqueleto: { carried: [3, 9, 10], right: { item: 'spear' }, left: { item: 'shield', kind: 'round', face: 'brown', rim: 'iron', size: 1.2 } },
}

/**
 * What a hero has in their hands. A weapon from the shop takes the place of their own, wherever that was:
 * nothing of it is left on the back or in the hand, and the other hand keeps what goes with it (the shield;
 * the arrow is the new bow's own). wears: its id, for who keeps figures already made.
 */
export function armsOf(card, id = null) {
  const own = ARMS[card?.portrait] || ARMS[familyOf(card)] || null, weapon = weaponOf(card, id)
  if (!weapon) return own
  const { left, right } = own, held = { item: id }
  return weapon.side > 0
    ? { wears: id, carried: own.carried, right: held, left }
    : { wears: id, carried: own.carried, left: held, right: weapon.heavy ? undefined : { ...right, item: `${id}_arrow` } }
}
