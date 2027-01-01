/*
 * What a skin changes in the figure itself, besides its light (themes.js): the paint of its picture, the
 * things it wears over it (model/regalia.js), its own weapon and its shield. Only looks: no rule reads any
 * of it. Plain data, for the field (engine/), the holograms and the shop.
 *
 * The figures are sculpted from the pixel art of their portrait. A skin that shares the portrait of its hero
 * is that picture painted again, class by class: `dye` gives the colours, from dark to light, that take the
 * place of its greys (metal), its reds and violets (cloth), its greens (cloth too) and its golds and leathers.
 * keep: the parts that stay as they were drawn (the face); also: other colours
 * for some of the parts; burn: how much of the dark of it is open embers.
 * off: the parts of the sculpted figure that `wears` takes the place of (the numbers of model/sculpt.js).
 */

const POT = [25, 26] // Sir Godofredo's pot, and its handle
const FACE = { guerreiro: [19, 20, 21, 22, 23, 24], mago: [13, 16, 17], arqueiro: [11, 12] }

export const DRESS = {
  skin_guerreiro_inverno: {
    of: 'guerreiro', off: POT, wears: ['frozenPot', 'frostMantle'], shield: 'winter', sword: { blade: 'frost', guard: 'silver', grip: 'blue', glow: true }, fist: 'silver',
    dye: { keep: FACE.guerreiro, metal: ['#0c1622', '#24405a', '#4f7f9e', '#9cc9dc', '#eefaff'], cloth: ['#070d1c', '#10264a', '#1d4580', '#3a74b4', '#8cc0e6'], gold: ['#141b28', '#3a4b60', '#7f96ab', '#c3d5e2', '#ffffff'] },
  },
  skin_guerreiro_solar: { of: 'guerreiro', off: POT, wears: ['sunHelm'], shield: 'solar', sword: { blade: 'gold', guard: 'silver' }, fist: 'gold' },
  skin_guerreiro_cinzas: {
    of: 'guerreiro', off: POT, wears: ['castIron', 'coalMantle'], shield: 'cinder', sword: { blade: 'fire', guard: 'soot', grip: 'soot', glow: true }, fist: 'soot',
    dye: { keep: FACE.guerreiro, burn: 0.5, metal: ['#050406', '#120e10', '#231b1c', '#3b2e2c', '#6a5248'], cloth: ['#120403', '#3a0c06', '#7c2009', '#c9480f', '#ff9a34'], gold: ['#2a0a04', '#7a220a', '#d0560f', '#ff9c2c', '#ffe69a'] },
  },
  skin_mago_cinzas: {
    of: 'mago', off: [14, 18], wears: ['fireBeard', 'cinderCrown'], staff: { wood: 'soot', head: 'brazier', glow: 'fire' },
    dye: { keep: FACE.mago, burn: 0.55, metal: ['#0b0808', '#231a19', '#463532', '#7d6358', '#c9ab94'], cloth: ['#060405', '#150e10', '#2a1d1d', '#463230', '#70544a'], gold: ['#2a0a04', '#86270a', '#db5f12', '#ffa234', '#ffeaa4'] },
  },
  // (these two have a portrait of their own; the one of the shadows is made darker still, and its face is not there)
  skin_mago_sombra: {
    of: 'mago', off: [14, 18], wears: ['shadeCowl', 'shadeBeard', 'shadeVeil'], staff: { wood: 'shade', head: 'eclipse', glow: 'glowViolet' },
    dye: {
      metal: ['#0c0714', '#2a1b42', '#4d3a78', '#8a74ba', '#d6c6f6'], cloth: ['#010103', '#070510', '#110b20', '#21153c', '#4a2f80'], gold: ['#05040a', '#150f22', '#2c2146', '#574585', '#a08ad8'],
      also: { parts: FACE.mago, metal: ['#000000', '#030206', '#07050c', '#0c0914', '#15101f'], cloth: ['#000000', '#030206', '#07050c', '#0c0914', '#15101f'], gold: ['#000000', '#030206', '#07050c', '#0c0914', '#15101f'] },
    },
  },
  skin_mago_astral: { of: 'mago', wears: ['moonCrown', 'starMantle'], staff: { wood: 'gold', head: 'orrery', glow: 'frost' } },
  skin_arqueiro_cinzas: {
    of: 'arqueiro', wears: ['burningQuiver', 'flameCrest'], bow: { look: 'ember', len: 1 }, arrow: { fletch: 'fire', head: 'fire' },
    dye: { keep: FACE.arqueiro, burn: 0.4, metal: ['#0a0607', '#221416', '#43282a', '#7a4a44', '#c98a70'], cloth: ['#0c0304', '#2a080a', '#5a1210', '#9a2413', '#e0581e'], gold: ['#070506', '#161011', '#2c2020', '#4a3632', '#785a4c'] },
  },
  skin_arqueiro_ouro: {
    of: 'arqueiro', wears: ['laurel', 'goldPlate'], bow: { look: 'gilded', len: 1 }, arrow: { fletch: 'white', head: 'gold' },
    dye: {
      keep: FACE.arqueiro, metal: ['#1a0d03', '#4e2e06', '#9c6a0e', '#e8b92c', '#fff6b8'], cloth: ['#120602', '#3e1e04', '#8a5206', '#dc9a10', '#ffe070'], gold: ['#10060a', '#2e1118', '#571e26', '#8a3436', '#c8694e'],
      also: { parts: [0, 1, 10, 20, 22], metal: ['#0c0308', '#280814', '#4e0f20', '#7c1b2b', '#b8443f'], cloth: ['#12040a', '#340b18', '#661627', '#9c2a35', '#d8644e'], gold: ['#2a1206', '#6b3d0e', '#b57a1c', '#e9b83c', '#fff0b0'] },
    },
  },
  // (this one too has a portrait of its own)
  skin_arqueiro_esmeralda: { of: 'arqueiro', wears: ['stagCrown', 'leafMantle', 'lightQuiver'], bow: { look: 'grove', len: 1.1 }, arrow: { fletch: 'glowGreen', head: 'glowGreen', len: 0.52 } },
}

/** What that skin changes on that hero: { id, ...of DRESS }; null: only its light, or it is of another hero. */
export function dressOf(card, skin) {
  const dress = DRESS[skin]
  return dress && dress.of === String(card?.portrait || '').split('-')[0] ? { id: skin, ...dress } : null
}
