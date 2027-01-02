/*
 * What each event of the game sounds like: the recordings it is made of and how they are laid over
 * one another. No audio here (that is sfx.js) and no synthesis: every layer is a family of takes of
 * public/sfx (scripts/sound/build.mjs), all CC0. The game's rules never read any of this.
 *
 * A recipe gets what is known of the event (power: 0 graze, 1, 2 heavy, 3 the last blow; material
 * and weight: soundContext.js; time: how long a flight lasts) and gives a list of layers:
 * take (the family), at (s), gain, rate (above 1: higher and shorter), cut (s, how long at most).
 *
 * public/sfx/manifest.json lists the families of each event: run npm run sounds after a change.
 */
const L = (take, at = 0, gain = 1, rate = 1, cut) => ({ take, at, gain, rate, cut })
const several = (count, layer) => Array.from({ length: count }, (_, i) => layer(i))

/* ── What a blow lands on, and what falls from it ── */
const SURFACE = {
  armor: (g, r) => [L('hit-metal', 0, 0.6 * g, 0.85 * r), L('melee-hit', 0, 0.5 * g, r)],
  stone: (g, r) => [L('hit-stone', 0, 0.85 * g, r)],
  bone: (g, r) => [L('hit-bone', 0, 0.8 * g, 0.9 * r), L('hit-bone', 0.035, 0.4 * g, 1.2 * r)],
  slime: (g, r) => [L('hit-slime', 0, 0.85 * g, 0.9 * r), L('melee-hit', 0, 0.3 * g, r)],
  spirit: (g, r) => [L('hit-crystal', 0, 0.7 * g, 0.85 * r), L('melee-hit', 0, 0.3 * g, r)],
  hide: (g, r) => [L('hit-leather', 0, 0.85 * g, 0.85 * r), L('melee-hit', 0, 0.45 * g, 0.9 * r)],
  flesh: (g, r) => [L('melee-hit', 0, 0.85 * g, r), L('hit-leather', 0.006, 0.4 * g, 1.1 * r)],
}
const DEBRIS = {
  armor: (at) => [L('armor-move', at, 0.45, 0.85)],
  stone: (at) => [L('stone-break', at, 0.5)],
  bone: (at) => several(3, i => L('hit-bone', at + i * 0.06, 0.35 - i * 0.08, 1.3 + i * 0.1)),
  slime: (at) => [L('ooze', at, 0.45, 0.85)],
  spirit: (at) => several(3, i => L('sparkle', at + i * 0.065, 0.35, 1.3 - i * 0.2)),
  hide: (at) => [L('hit-leather', at, 0.4, 0.65)],
  flesh: (at) => [L('cloth-move', at, 0.5, 0.8)],
}

/** A blow: the surface; with strength, a body under it; a heavy one, the low slam and the debris. */
function blow({ material, power = 1, weight = 1 }, level = 1) {
  const rate = weight ** -0.6 * (power >= 2 ? 0.93 : 1)
  // The last blow on a plate is a dull one: it would ring on over whoever falls with it
  const surface = (...how) => (SURFACE[material] || SURFACE.flesh)(...how).map(layer => (power >= 3 && layer.take === 'hit-metal' ? { ...layer, cut: 0.12 } : layer))
  if (power === 0) return surface(0.6 * level, 1.12 * rate).slice(0, 1).map(layer => ({ ...layer, cut: 0.13 }))
  return [
    ...surface(level, rate),
    L('impact-deep', 0, (power === 1 ? 0.3 : 0.75) * level, rate),
    ...(power >= 2 ? [L('impact-heavy', 0, 0.7 * level, rate), ...(DEBRIS[material] || DEBRIS.flesh)(0.09)] : []),
    ...(power >= 3 ? [L('impact-heavy', 0.05, 0.4 * level, 0.72 * rate)] : []),
  ]
}
/** The bigger the spell, the longer it takes to settle. */
const tail = ({ power = 1 }) => (power >= 2 ? [L('impact-heavy', 0, 0.55, 0.85), L('rumble', 0.04, 0.5)] : [])
const gallop = (at, beats, gain) => several(beats, i => L('step', at + i * 0.085 + (i % 3 === 2 ? 0.05 : 0), gain * (i % 3 ? 0.7 : 1), 1.25))
const bones = (at, gain) => several(5, i => L('hit-bone', at + i * 0.06, gain * (1 - i * 0.14), 1.05 + (i % 3) * 0.14))
const glitter = (at, gain, count = 3) => several(count, i => L('sparkle', at + i * 0.075, gain, 1 + i * 0.14))

/*
 * What falls when a unit does: its body reaching the floor and settling, by what it is made of. Dull and
 * short, for it is heard under the grunt of who falls (GRUNTS): nothing here creaks, tolls or rings.
 */
const FALLS = {
  armor: (r) => [L('hit-leather', 0, 0.45, 0.7 * r), L('armor-move', 0.05, 0.35, 0.8 * r, 0.3)],
  stone: (r) => [L('hit-stone', 0, 0.5, 0.7 * r), L('stone-break', 0.05, 0.55, 0.75 * r)],
  bone: (r) => several(4, i => L('hit-bone', 0.02 + i * 0.075, 0.4 - i * 0.08, (0.85 + (i % 3) * 0.12) * r)),
  slime: (r) => [L('ooze', 0, 0.55, 0.75 * r)],
  spirit: (r) => [L('cloth-move', 0, 0.6, 0.75 * r)],
  hide: (r) => [L('hit-leather', 0, 0.6, 0.6 * r)],
  flesh: (r) => [L('hit-leather', 0, 0.4, 0.75 * r), L('cloth-move', 0.03, 0.5, 0.8 * r)],
}
/** The body, the little it bounces, and the pieces of the card that go with it. */
function fall({ material, weight = 1 }, level = 1) {
  const r = weight ** -0.6
  return [
    L('impact-deep', 0, 0.8 * level, 0.85 * r), ...(FALLS[material] || FALLS.flesh)(r).map(layer => ({ ...layer, gain: layer.gain * level })),
    L('impact-deep', 0.12, 0.3 * level, 1.05 * r), L('stone-break', 0.16, 0.16 * level, 1.1),
  ]
}

/*
 * What each unit falls with (audio/cries.js says whose is which): recordings of throats, one at a time and
 * as they are. What has no throat only gives way.
 */
const GRUNTS = [
  'warrior', 'warrior.woman', 'archer', 'archer.woman', 'cleric', 'cleric.woman', 'mage', 'mage.woman', 'undead', 'undead.woman',
  'brute', 'beast', 'beast.shrill', 'goblin', 'kid',
]
const CREAKS = ['iron', 'stone']

/*
 * What each creature is heard as when it enters: people by what they wear and carry, for their voice is
 * kept for when they fall.
 */
const VOICES = {
  old: [L('cloth-move', 0, 0.8, 0.85), L('hit-wood', 0.12, 0.35, 0.8)],
  kid: [L('cloth-move', 0, 0.7, 1.25), L('step', 0.06, 0.4, 1.4), L('step', 0.16, 0.35, 1.45)],
  man: [L('armor-move', 0, 0.6), L('step', 0.05, 0.5, 0.95)],
  woman: [L('cloth-move', 0, 0.7, 1.1), L('armor-move', 0.05, 0.35, 1.15)],
  horn: [L('metal-lock', 0, 0.5, 0.8), L('armor-move', 0.06, 0.6, 0.9), ...several(3, i => L('step', 0.12 + i * 0.13, 0.5, 0.85))],
  fire: [L('fire-cast', 0, 0.85)],
  horse: [...gallop(0, 6, 0.65), L('armor-move', 0.1, 0.35, 1.1)],
  magic: [L('arcane-cast', 0, 0.7), L('sparkle', 0.12, 0.45, 1.1)],
  iron: [L('armor-move', 0, 0.8, 0.8), L('hit-metal', 0.05, 0.35, 0.75)],
  thunder: [L('crackle', 0, 0.6), L('rumble', 0.04, 0.7, 1.1)],
  choir: [L('heal-magic', 0, 0.5, 0.85), L('chime', 0.06, 0.45, 0.8)],
  dragon: [L('roar', 0, 1, 0.8), L('impact-deep', 0, 0.5, 0.8)],
  bird: [L('cloth-move', 0, 0.6, 1.3), L('bird', 0.07, 0.8)],
  bones: bones(0, 0.75),
  goblin: [L('goblin', 0, 0.9)],
  undead: [L('shade', 0, 0.9, 0.8)],
  bug: [L('insect', 0, 0.9), L('insect', 0.13, 0.5, 1.15)],
  orc: [L('ogre', 0, 0.95, 0.9)],
  slime: [L('ooze', 0, 0.9)],
  beast: [L('beast', 0, 0.95)],
  troll: [L('giant', 0, 0.95, 0.9)],
  rock: [L('stone-break', 0, 0.9, 0.8), L('impact-deep', 0, 0.5, 0.9)],
}
/* The short cry of who strikes or is struck; those without a throat say nothing more */
const CRIES = {
  dragon: ['roar', 1], goblin: ['goblin', 1.1], undead: ['shade', 1], bug: ['insect', 1.1], orc: ['ogre', 1], slime: ['ooze', 1.2],
  beast: ['beast', 1], troll: ['giant', 1], bones: ['hit-bone', 1.2], rock: ['hit-stone', 0.8], iron: ['armor-move', 1],
}

/* ── Each spell by name: one gesture of its own over the sound of its school ── */
const SPELLS = {
  p1_041: [L('card-slide', 0, 0.8), L('card-slide', 0.16, 0.7, 0.9), L('sparkle', 0.28, 0.35)], // Leitura Matinal
  p1_042: [L('arrow-release', 0.05, 0.8), L('arrow-flight', 0.08, 0.7), L('chime', 0.05, 0.3, 1.2)], // Seta Abençoada
  p1_043: several(3, i => L('hit-metal', i * 0.17, 0.55 + i * 0.1, 0.9 + i * 0.05)), // Bênção do Ferreiro: três marteladas
  p1_044: [L('blade-draw', 0, 0.5, 0.85), L('hit-metal', 0.16, 0.7, 0.65), L('impact-deep', 0.16, 0.5)], // Juramento do Escudo
  p1_045: [L('hit-wood', 0, 0.8, 0.75), L('hit-wood', 0.18, 0.95, 0.7), L('crackle', 0.3, 0.6)], // Julgamento: o martelo do juiz
  p1_046: [L('toll', 0, 0.5, 1.5), L('heal-magic', 0.05, 0.5, 0.75)], // Consagração
  p1_047: [L('metal-lock', 0, 0.5), L('hit-metal', 0.06, 0.5, 1.25), ...gallop(0.12, 6, 0.6)], // Reforços da Milícia
  p1_048: [L('toll', 0, 0.75, 0.85), L('rumble', 0.15, 0.7)], // Ira Divina
  p1_056: several(5, i => L('arrow-release', i * 0.05, 0.75 - i * 0.07, 0.95 + i * 0.05)), // Chuva de Flechas
  p1_057: [L('arcane-swell', 0, 0.7, 1.2), L('toll', 0.05, 0.45, 1.25), L('fire-cast', 0.2, 0.5, 0.8)], // Sol do Juízo
  p1_058: [L('bottle', 0, 0.8, 1.1), L('bubble', 0.16, 0.45, 1.3), L('heal-magic', 0.24, 0.55, 1.1)], // Água Benta
  p1_059: [L('toll', 0, 0.3, 1.8), ...several(4, i => L('step', 0.08 + i * 0.17, 0.75, 0.9)), L('blade-draw', 0.76, 0.55)], // Marcha Real
  p1_060: [...several(3, i => L('hit-stone', i * 0.11, 0.55 + i * 0.15, 0.95 - i * 0.1)), L('hit-metal', 0.36, 0.7, 0.7), L('chime', 0.4, 0.35, 0.9)], // Muralha de Fé: três pedras e um escudo
  p1_061: [L('creak', 0, 0.5, 0.9, 0.4), L('door', 0.32, 0.75, 0.9), L('toll', 0.36, 0.6, 0.62)], // Excomunhão: a porta da igreja se fecha
  p1_062: [L('cloth-move', 0, 0.8), L('cloth-move', 0.15, 0.7, 1.25), L('sparkle', 0.28, 0.45), L('sparkle', 0.38, 0.45, 1.33)], // Dublê do Rei
  p1_063: [L('coin', 0, 0.6, 0.8), L('metal-lock', 0.12, 0.5, 1.2), L('toll', 0.2, 0.45, 1.35), ...glitter(0.2, 0.45)], // Coroação
  p1_064: [...gallop(0, 8, 0.7), L('blade-draw', 0.3, 0.7, 0.85), L('toll', 0.55, 0.45, 1.5)], // Cruzada
  p1_065: [L('toll', 0, 0.55, 0.9), L('arcane-swell', 0.1, 0.5, 0.75), L('toll', 0.42, 0.45, 1.05), L('armor-move', 0.5, 0.45, 0.8)], // Chamado dos Mártires
  p1_066: [L('arcane-swell', 0, 0.7, 1.35), L('heal-magic', 0.15, 0.7), L('chime', 0.25, 0.5, 0.75), ...glitter(0.35, 0.5, 5)], // Milagre
  p1_067: [L('toll', 0, 0.8, 0.65), L('rumble', 0.2, 0.9), L('crackle', 0.35, 0.7, 0.8), L('impact-heavy', 0.45, 1, 0.75), L('stone-break', 0.5, 0.7, 0.7)], // Juízo Final
  p1_072: [...several(4, i => L('cloth-move', i * 0.12, 0.7 - i * 0.06, 1.3 + i * 0.1)), L('coin-pour', 0.3, 0.4, 0.8), L('hit-wood', 0.5, 0.5, 0.8)], // Colheita Farta: a foice, o grão e a porta do celeiro
  p1_073: [L('toll', 0, 0.5, 0.75), L('armor-move', 0.2, 0.7, 0.8), L('impact-deep', 0.38, 0.8, 0.8), L('chime', 0.46, 0.4, 0.7)], // Lição de Humildade: um gigante de joelhos
  p1_080: [L('metal-lock', 0, 0.6, 0.8), L('coin', 0.14, 0.6, 0.7), L('coin', 0.28, 0.6, 0.9), L('creak', 0.1, 0.5, 1.1, 0.4), L('hit-metal', 0.5, 0.9, 0.6), L('crackle', 0.55, 0.6)], // Balança da Justiça: dois pratos, e um desce
  p1_082: [...several(4, i => L('chime', i * 0.15, 0.55, [0.75, 0.95, 1.12, 1.5][i])), L('heal-magic', 0.1, 0.7, 0.8), L('arcane-swell', 0.35, 0.6, 1.1), ...gallop(0.6, 4, 0.5)], // Hino dos Imortais
  p1_083: [L('impact-deep', 0, 0.55, 0.7), L('impact-deep', 0.14, 0.7, 0.8), L('rumble', 0.22, 0.7, 1.2), L('toll', 0.36, 0.4, 1.3)], // Coração de Leão: bate duas vezes, e ruge
  p2_041: [L('card-slide', 0, 0.7, 0.8), L('dark-voice', 0.06, 0.8)], // Pacto Sombrio
  p2_042: [L('cloth-move', 0, 0.4), L('ice-crack', 0.08, 0.8, 0.8), L('ice-crack', 0.16, 0.7, 1.1)], // Toque Gélido
  p2_043: [L('hit-slime', 0, 0.6, 0.7), L('bubble', 0.1, 0.7, 0.8)], // Drenar Vida
  p2_044: [L('dark-voice', 0, 0.9, 1.15), L('wind', 0.05, 0.4)], // Sussurro do Abismo
  p2_045: [L('armor-move', 0, 0.6, 0.7), L('dark-voice', 0.05, 0.6, 0.8), L('metal-lock', 0.24, 0.6, 0.7)], // Vínculo Profano
  p2_046: [L('wind', 0, 0.9), ...several(3, i => L('ice-crack', 0.12 + i * 0.1, 0.5, 1 + i * 0.15))], // Nevasca da Cripta
  p2_047: [L('stone-break', 0, 0.75, 0.8), ...bones(0.14, 0.6)], // Erguer os Mortos
  p2_048: [L('toll', 0, 0.6, 0.7), L('dark-voice', 0.1, 0.6, 0.7)], // Toque da Morte
  p2_056: [L('bottle', 0, 0.8, 0.9), L('bubble', 0.12, 0.8), L('bubble', 0.3, 0.6, 1.2)], // Névoa Ácida
  p2_057: [L('stone-break', 0, 0.7, 0.75), L('shade', 0.15, 0.5, 0.65), L('hit-wood', 0.2, 0.5, 0.7)], // Mãos da Cripta
  p2_058: [L('dark-voice', 0, 0.5, 1.5), L('hit-crystal', 0.12, 0.5, 0.7)], // Mau-Olhado
  p2_059: [L('blade-swoosh', 0, 0.6, 0.8), L('hit-slime', 0.14, 0.6, 0.8), L('dark-voice', 0.2, 0.55, 0.7)], // Oferenda Sombria
  p2_060: [L('stone-break', 0, 0.45, 1.2), L('cloth-move', 0.1, 0.8, 0.6), L('metal-lock', 0.28, 0.6, 0.6)], // Mordaça Tumular
  p2_061: [L('coin', 0, 0.45, 0.75), L('bubble', 0.1, 0.6, 0.6), L('hit-slime', 0.26, 0.5, 1.1), L('card-slide', 0.4, 0.7, 0.85)], // Dízimo de Sangue
  p2_062: [...bones(0, 0.7), L('dark-cast', 0.2, 0.6, 0.9), L('toll', 0.42, 0.4, 0.75)], // Ritual dos Ossos
  p2_063: [L('wind', 0, 0.6, 0.7), L('bubble', 0.1, 0.6, 0.6), L('insect', 0.2, 0.5, 0.8), L('bubble', 0.34, 0.6, 0.85), L('shade', 0.42, 0.4, 0.55)], // Peste Negra
  p2_064: [L('arcane-swell', 0, 0.7, 0.6), L('wind', 0.15, 0.6, 0.6), ...several(3, i => L('ice-crack', 0.35 + i * 0.12, 0.5, 0.8 + i * 0.1)), L('impact-deep', 0.7, 0.7, 0.7)], // Eclipse
  p2_065: [L('arcane-cast', 0, 0.7, 0.75), L('armor-move', 0.18, 0.6, 0.65), L('dark-voice', 0.3, 0.6, 1.25)], // Dominação: a vontade presa
  p2_066: [L('shade', 0, 0.6, 0.7), ...several(6, i => L('step', 0.15 + i * 0.13, 0.65 - i * 0.05, 0.75)), L('dark-voice', 0.5, 0.5, 0.65)], // Exército das Sombras
  p2_070: [L('blade-draw', 0, 0.8, 1.2), L('blade-swoosh', 0.2, 0.7, 0.9), L('hit-slime', 0.32, 0.8, 0.7), L('dark-voice', 0.36, 0.7, 0.9)], // Faca Ritual
  p2_073: [...several(5, i => L('metal-lock', i * 0.08, 0.5 + i * 0.05, 0.85 + i * 0.08)), L('shade', 0.3, 0.6, 0.9), L('crackle', 0.4, 0.5, 0.8)], // Corrente de Almas: elo por elo
  p2_077: [L('chime', 0, 0.5, 0.7), L('dark-voice', 0.08, 0.7, 0.7), L('door', 0.3, 0.9, 0.7), L('impact-deep', 0.34, 0.7, 0.7)], // Maldição do Silêncio: uma nota, e a tampa
  p2_082: [...several(3, i => L('toll', i * 0.28, 0.65 - i * 0.08, 0.6)), L('shade', 0.2, 0.5, 0.6), ...bones(0.5, 0.5), L('dark-voice', 0.6, 0.6, 0.6)], // Réquiem dos Caídos
  p2_067: [L('roar', 0, 0.9, 0.7), L('rumble', 0.25, 1), L('fire-burst', 0.4, 0.85, 0.8), L('impact-heavy', 0.55, 1, 0.7), L('stone-break', 0.55, 0.7, 0.65)], // Apocalipse
}

const fixed = (...layers) => () => layers

/* Level of an event against the rest, in dB, where the recordings alone leave it too low or high */
export const TRIM = {
  endTurn: 5, draw: 4, cryDraw: 2, powerDraw: 2, bowShot: 3, stoneThrow: 3, meleeSwing: 2, healCast: 3,
  hover: 2, stone: 1, areaSun: -2.5, victory: -1, 'sign.warrior': -1,
}

export const RECIPES = {
  /* Interface */
  hover: fixed(L('ui-hover')),
  stone: fixed(L('card-slide', 0, 0.95)), // any button: a page of the book is turned
  back: fixed(L('card-slide', 0, 0.85, 0.82)), // a page turned back: slower and lower
  error: fixed(L('ui-error')),
  select: fixed(L('card-slide', 0, 0.9, 1.08)),
  deselect: fixed(L('card-slide', 0, 0.7, 0.85)),
  page: fixed(L('card-slide', 0, 1, 0.92)),
  aim: fixed(L('blade-draw', 0, 0.5)), // an attacker, or who receives a power, is being chosen
  invite: fixed(L('hit-wood', 0, 0.7, 0.8), L('hit-wood', 0.16, 0.8, 0.8), L('chime', 0.34, 0.6)), // someone knocks
  matched: fixed(L('creak', 0, 0.7, 0.9), L('impact-heavy', 0.45, 0.8), L('toll', 0.45, 0.7)),

  /* What pays the player */
  equip: fixed(L('armor-move', 0, 0.8), L('metal-lock', 0.12, 0.7), L('ui-confirm', 0.2, 0.6)),
  reward: fixed(L('metal-lock', 0, 0.7), L('creak', 0.04, 0.3, 1.2, 0.3), L('coin', 0.24, 0.9), L('sparkle', 0.36, 0.7), L('sparkle', 0.46, 0.6, 1.2), L('chime', 0.5, 0.45)),
  purchase: fixed(L('coin', 0, 0.8), L('coin-pour', 0.1, 0.9), L('impact-heavy', 0.34, 0.5), L('toll', 0.34, 0.4, 1.6), ...glitter(0.42, 0.6, 4)),

  /* Who plays first, and a rival's luck: no pack has dice, so they are small pieces of wood and stone */
  dice: fixed(...several(9, i => L(i % 2 ? 'hit-bone' : 'ui-click', i * 0.115, 0.45 + (i % 3) * 0.1, 1.05 + (i % 4) * 0.08)), ...several(4, i => L('hit-bone', 1.08 + i * 0.09 + i * i * 0.01, 0.75 - i * 0.14, 1 + i * 0.06))),
  dicePlain: fixed(L('hit-bone', 0, 0.8), L('hit-bone', 0.08, 0.5, 1.1), L('ui-confirm', 0.16, 0.5, 0.85)),
  diceWon: fixed(L('hit-bone', 0, 0.8), L('coin', 0.12, 0.7), L('sparkle', 0.24, 0.5)),
  diceLost: fixed(L('hit-bone', 0, 0.8), L('toll', 0.1, 0.6, 0.85)),
  luck: fixed(L('coin-pour', 0, 0.7), ...several(3, i => L('hit-bone', 0.9 + i * 0.08, 0.6 - i * 0.12)), L('chime', 1.15, 0.6, 0.7)),

  /* Cards */
  draw: fixed(L('card-slide', 0, 0.9, 1.05)),
  deal: fixed(L('deck-shuffle', 0, 0.9), ...several(3, i => L('card-slide', 0.85 + i * 0.14, 0.75))),
  playWarrior: fixed(L('card-place', 0, 0.9), L('step', 0.04, 0.5, 0.85), L('armor-move', 0.06, 0.4)),
  playArcher: fixed(L('card-place', 0, 0.9), L('arrow-draw', 0.06, 0.7)),
  playCleric: fixed(L('card-place', 0, 0.9), L('cloth-move', 0.03, 0.6), L('sparkle', 0.09, 0.3, 0.9)),
  legendary: fixed(L('blade-draw', 0, 0.8, 0.8), L('impact-heavy', 0.1, 0.8, 0.85), L('toll', 0.1, 0.6), ...glitter(0.2, 0.5)),
  cryDamage: fixed(L('fire-burst', 0, 0.75), L('impact-heavy', 0, 0.6), L('stone-break', 0.06, 0.45)),
  cryHeal: fixed(L('heal-magic', 0, 0.8), ...glitter(0.14, 0.4)),
  cryDraw: fixed(L('card-slide', 0, 0.9), L('card-slide', 0.13, 0.85, 1.06)),
  cryBuff: fixed(L('blade-draw', 0, 0.6, 0.9), L('armor-move', 0.05, 0.7), L('impact-deep', 0.12, 0.5), L('sparkle', 0.18, 0.4, 0.8)),
  charge: fixed(...gallop(0, 5, 0.65), L('blade-swoosh', 0.2, 0.4, 0.8)),
  taunt: fixed(L('hit-metal', 0, 0.7, 0.65), L('impact-deep', 0, 0.6)),

  /* Combat: leaving, in the air and landing */
  meleeSwing: ({ strike = 0 }) => [L('armor-move', 0, 0.25, 1.15), L('weapon-swing', strike, 0.6), L('blade-swoosh', strike + 0.03, 0.75)],
  meleeHit: (about) => (about.material ? blow(about) : [L('melee-hit', 0, 0.9), L('hit-metal', 0, 0.35), L('impact-deep', 0, 0.4)]),
  counter: fixed(L('hit-metal', 0, 0.65), L('blade-swoosh', 0.02, 0.35, 1.2)),
  bowShot: ({ release = 0.12 }) => [L('arrow-draw', Math.max(0, release - 0.3), 0.8), L('arrow-release', release, 1), L('weapon-swing', release, 0.35, 1.3), L('arrow-flight', release + 0.03, 0.8)],
  arrowHit: (about) => [L('hit-wood', 0, about.material ? 0.6 : 0.85, 1.15), ...(about.material ? blow(about, 0.6) : [L('impact-deep', 0, 0.35, 1.2)])],
  stoneThrow: ({ release = 0 }) => [L('cloth-move', 0, 0.3), L('weapon-swing', release, 0.7, 0.85)],
  stoneHit: (about) => [L('hit-stone', 0, about.material ? 0.65 : 0.9), ...(about.material ? blow(about, 0.55) : [L('impact-deep', 0, 0.45)])],
  healCast: fixed(L('heal-magic', 0, 0.45, 1.1)),
  heal: fixed(L('heal-magic', 0, 0.8, 0.95), L('sparkle', 0.1, 0.55), L('sparkle', 0.2, 0.45, 1.22)),
  heroHit: ({ power = 1 }) => [
    L('melee-hit', 0, power ? 0.8 : 0.5, 0.9), L('impact-deep', 0, 0.35 + power * 0.2, 0.95),
    ...(power ? [L('impact-heavy', 0, 0.4 + power * 0.15, 1 - power * 0.06)] : []),
    ...(power >= 2 ? [L('stone-break', 0.09, 0.5, 0.85)] : []),
  ],
  armorHit: fixed(L('hit-metal', 0, 0.8, 0.75), L('melee-hit', 0, 0.4), L('armor-move', 0.05, 0.4)),
  lifesteal: fixed(L('hit-slime', 0, 0.6, 0.8), L('bubble', 0.06, 0.6), L('bubble', 0.2, 0.5, 1.25), L('sparkle', 0.34, 0.35)),
  immune: fixed(L('hit-crystal', 0, 0.8, 1.1), L('hit-metal', 0, 0.35, 1.3)),
  death: (about) => fall(about), // (as the body reaches the floor: useMatchSounds)
  // The music steps back, and the floor takes the whole weight of it
  deathLegendary: (about) => [L('impact-heavy', 0, 0.9, 0.72), ...fall(about, 1.2), L('rumble', 0.04, 0.45, 0.85), L('stone-break', 0.3, 0.4, 0.7)],

  /* Weight, the end of a hero and the little jokes of the dungeon (useMatchSounds) */
  thud: fixed(L('impact-deep', 0, 0.8, 0.85), L('hit-stone', 0.01, 0.3, 0.7)),
  heroFall: fixed(L('impact-heavy', 0, 1, 0.75), L('impact-deep', 0, 0.9, 0.7), L('stone-break', 0.25, 0.8, 0.65), L('armor-move', 0.3, 0.5, 0.7), L('rumble', 0.25, 0.5)),
  'comic.rattle': fixed(...several(6, i => L('hit-bone', i * 0.075, 0.45 - i * 0.05, 1.7 - i * 0.16, 0.1))),
  deathrattle: fixed(...bones(0, 0.65), L('dark-voice', 0.12, 0.6, 0.85)),
  reborn: fixed(L('stone-break', 0, 0.5, 0.9), L('dark-voice', 0.1, 0.6), L('sparkle', 0.3, 0.3, 0.8)),

  /* Hero powers that hit no one in particular */
  powerArmor: fixed(L('armor-move', 0, 0.8), L('hit-metal', 0.14, 0.6, 0.7), L('metal-lock', 0.28, 0.6)),
  powerDraw: fixed(L('card-slide', 0, 0.9, 0.9), L('card-slide', 0.12, 0.85, 1.05)),
  powerCharge: fixed(L('blade-draw', 0, 0.8, 0.9), ...gallop(0.14, 7, 0.65)),
  powerStorm: fixed(L('crackle', 0, 0.8), L('rumble', 0.03, 0.9, 1.15), L('impact-heavy', 0.16, 0.6, 0.85)),
  powerMana: fixed(...several(4, i => L('hit-crystal', i * 0.08, 0.5, 0.9 + i * 0.12))),
  powerRevive: fixed(L('creak', 0, 0.7, 0.8), L('stone-break', 0.2, 0.6), L('dark-voice', 0.3, 0.7)),
  powerSummon: fixed(L('stone-break', 0, 0.7), L('impact-heavy', 0.28, 0.7), ...several(3, i => L('step', 0.4 + i * 0.12, 0.5, 0.9))),
  powerDestroy: fixed(L('toll', 0, 0.8, 0.7), L('impact-heavy', 0.2, 0.7, 0.8), L('stone-break', 0.26, 0.8, 0.75)),
  freeze: fixed(...[0, 0.1, 0.18, 0.24, 0.28].map((at, i) => L('ice-crack', at, 0.45 + i * 0.08, 0.85 + i * 0.14)), L('hit-crystal', 0.33, 0.6, 1.15)),
  bounce: fixed(L('wind', 0, 0.6, 1.5, 0.4), L('weapon-swing', 0.3, 0.6, 0.9), L('card-slide', 0.36, 0.9, 1.15)),

  /* Over a whole field */
  areaArrows: fixed(L('arrow-flight', 0, 0.7), L('arrow-flight', 0.08, 0.6, 1.15), ...several(6, i => L('hit-wood', 0.24 + i * 0.058, 0.75 - i * 0.07, 1.02 + (i % 3) * 0.1)), L('impact-deep', 0.26, 0.5)),
  areaHands: fixed(L('stone-break', 0, 0.8, 0.8), L('impact-heavy', 0.04, 0.6, 0.85), ...bones(0.14, 0.6), L('shade', 0.2, 0.5, 0.6)),
  areaSun: ({ power = 1 }) => [L('arcane-swell', 0, 0.7, 1.15), L('fire-burst', 0.3, 0.7, 1.05), L('impact-heavy', 0.3, 0.7), L('toll', 0.3, power >= 2 ? 0.7 : 0.45, 1.2)],
  areaBlizzard: fixed(L('wind', 0, 1), L('wind', 0.22, 0.7, 1.25), ...several(6, i => L('ice-crack', 0.22 + i * 0.085, 0.45, 0.95 + (i % 3) * 0.2))),
  areaMist: fixed(L('wind', 0, 0.45, 1.3), L('bubble', 0.06, 0.7, 0.8), L('hit-slime', 0.2, 0.5, 0.8), L('bubble', 0.36, 0.6, 1.1)),

  /* Schools of magic: the gathering, the flight and the landing */
  'cast.fire': fixed(L('fire-cast', 0, 0.9), L('crackle', 0.06, 0.4)),
  'cast.ice': fixed(L('wind', 0, 0.4, 1.5, 0.5), L('ice-crack', 0.05, 0.6, 1.1), L('sparkle', 0.14, 0.4, 1.3)),
  'cast.lightning': fixed(...several(4, i => L('crackle', i * 0.07, 0.35 + i * 0.1, 1 + i * 0.1))),
  'cast.holy': fixed(L('heal-magic', 0, 0.6, 0.85), L('chime', 0.06, 0.45)),
  'cast.shadow': fixed(L('dark-cast', 0, 0.9), L('dark-voice', 0.08, 0.35)),
  'cast.arcane': fixed(L('arcane-cast', 0, 0.85), L('hit-crystal', 0.08, 0.35, 1.1)),
  'cast.nature': fixed(L('cloth-move', 0, 0.6, 1.15), L('creak', 0.03, 0.4, 1.2, 0.35)),
  'fly.fire': ({ time = 0.6 }) => [L('fire-cast', 0, 0.55, 1.1, time)],
  'fly.ice': ({ time = 0.6 }) => [L('arrow-flight', time * 0.2, 0.5, 1.15), L('ice-crack', time * 0.55, 0.3, 1.3)],
  'fly.lightning': ({ time = 0.6 }) => several(3, i => L('crackle', time * (0.3 + i * 0.2), 0.4, 1.1 + i * 0.12)),
  'fly.holy': ({ time = 0.6 }) => several(3, i => L('sparkle', time * (0.2 + i * 0.24), 0.3, 1.1 + i * 0.1)),
  'fly.shadow': ({ time = 0.6 }) => [L('wind', 0, 0.55, 0.9, time)],
  'fly.arcane': ({ time = 0.6 }) => [L('arrow-flight', time * 0.15, 0.5, 0.8), L('sparkle', time * 0.5, 0.25, 1.2)],
  'fly.nature': ({ time = 0.6 }) => [L('arrow-flight', time * 0.2, 0.55, 0.9), L('cloth-move', time * 0.1, 0.35, 1.3)],
  'hit.fire': (about) => [L('fire-burst', 0, 0.9), L('impact-heavy', 0, 0.6), L('crackle', 0.08, 0.5), ...tail(about)],
  'hit.ice': (about) => [L('hit-crystal', 0, 0.85, 0.9), L('melee-hit', 0, 0.5, 1.1), L('ice-crack', 0.05, 0.6), L('ice-crack', 0.12, 0.45, 1.25), ...tail(about)],
  'hit.lightning': (about) => [L('crackle', 0, 1, 0.9), L('hit-wood', 0, 0.6, 0.9), L('rumble', 0.02, 0.8, 1.2), ...tail(about)],
  'hit.holy': (about) => [L('chime', 0, 0.7, 0.8), L('impact-heavy', 0, 0.55), L('sparkle', 0.1, 0.45), ...tail(about)],
  'hit.shadow': (about) => [L('impact-heavy', 0, 0.8, 0.8), L('dark-cast', 0.02, 0.7), L('shade', 0.08, 0.3, 0.6), ...tail(about)],
  'hit.arcane': (about) => [L('arcane-cast', 0, 0.6, 1.1), L('hit-crystal', 0, 0.7), L('melee-hit', 0, 0.55), ...tail(about)],
  'hit.nature': (about) => [L('hit-wood', 0, 0.8, 0.85), L('hit-slime', 0.02, 0.45), L('impact-deep', 0, 0.5), ...tail(about)],

  /* The hero's own mark on their power */
  'sign.warrior': fixed(L('hit-wood', 0, 0.8, 0.7), L('hit-metal', 0.012, 0.6, 0.7), L('impact-heavy', 0, 0.7, 0.9)), // a head against a pan
  'sign.mage': fixed(L('arcane-cast', 0, 0.7), L('weapon-swing', 0.16, 0.9, 1.35), L('wind', 0.16, 0.6, 1.8, 0.22), L('sparkle', 0.24, 0.5, 1.1)), // it gathers, and sneezes
  'sign.archer': fixed(L('arrow-draw', 0, 0.5), L('arrow-release', 0.08, 1), L('arrow-flight', 0.1, 0.6), L('arrow-release', 0.2, 1, 1.12), L('arrow-flight', 0.22, 0.6, 1.1)),
  // A legendary look adds an ornament over it, quieter than the mark itself
  'sign.priestess': fixed(L('chime', 0, 0.55, 0.6), L('chime', 0.02, 0.35, 0.9), L('heal-magic', 0.06, 0.7, 0.9), L('chime', 0.34, 0.4, 0.75)), // the bell, and what it is for
  'sign.enchantress': fixed(...several(5, i => L('chime', i * 0.065, 0.5 - i * 0.05, [0.8, 1, 1.2, 1.5, 1.6][i])), L('arcane-swell', 0.1, 0.35, 1.3)), // a hand down the strings
  'trim.warrior': fixed(L('chime', 0, 0.3, 1.2)),
  'trim.mage': fixed(...glitter(0, 0.2)),
  'trim.priestess': fixed(L('chime', 0, 0.26, 0.8), L('chime', 0.14, 0.18, 1.5)),
  'trim.enchantress': fixed(...glitter(0, 0.16), L('chime', 0.1, 0.2, 1.34)),
  'trim.archer': fixed(L('cloth-move', 0, 0.3, 1.4), L('bird', 0.08, 0.2)),

  /* Emotes: the dances of holograms/dances.js, beat by beat */
  'emote.aceno': fixed(L('cloth-move', 0.1, 0.7), L('cloth-move', 0.6, 0.45, 1.15), L('cloth-move', 1.1, 0.4, 1.1)),
  'emote.aplauso': fixed(...several(4, i => L('hit-leather', 0.25 + i * 0.5, 0.7, 1.25))),
  'emote.reverencia': fixed(L('cloth-move', 0.1, 0.7, 0.85), L('armor-move', 0.35, 0.6, 0.9)),
  'emote.marcha': fixed(...several(8, i => L('impact-deep', 0.38 + i * 0.4, i % 2 ? 0.45 : 0.7, i % 2 ? 1.15 : 0.95)), ...several(8, i => L('step', 0.38 + i * 0.4, 0.5, 0.85))),
  'emote.gargalhada': fixed(L('dark-voice', 0.1, 0.8, 1.1), L('goblin', 0.5, 0.6, 0.7), L('goblin', 1.1, 0.6, 0.65), L('goblin', 1.7, 0.6, 0.6)),
  'emote.provocacao': fixed(L('roar', 0.1, 0.45, 1.2), ...several(4, i => L('hit-leather', 1.9 + i * 0.3, 0.75, 0.8)), ...several(4, i => L('impact-deep', 1.9 + i * 0.3, 0.45))),
  'emote.moedas': fixed(L('coin', 0.6, 0.7), L('coin-pour', 0.76, 0.9), ...several(5, i => L('coin', 1.2 + i * 0.22, 0.7 - i * 0.09, 1 + i * 0.06))),
  'emote.ossos': fixed(...several(15, i => L('hit-bone', 0.14 + i * 0.275, 0.4 + (i % 4 ? 0 : 0.25), 0.9 + (i % 3) * 0.16))),
  'emote.fogo': fixed(L('fire-cast', 0.1, 0.7), ...several(9, i => L('step', 0.62 + i * 0.36, 0.55)), ...several(5, i => L('fire-burst', 0.62 + i * 0.72, 0.3, 1.3))),
  'emote.redemoinho': fixed(L('wind', 0.2, 1), L('wind', 0.9, 0.8, 1.3), L('weapon-swing', 0.5, 0.5), L('weapon-swing', 1.1, 0.6, 1.1), L('weapon-swing', 1.7, 0.5)),
  'emote.gelo': fixed(...several(4, i => L('ice-crack', 0.4 + i, 0.35, 1.1 + (i % 2) * 0.2)), L('wind', 0, 0.35, 1.3), ...glitter(3.1, 0.5, 5)),
  'emote.ritual': fixed(L('arcane-swell', 0.1, 0.7, 0.8), L('dark-voice', 0.9, 0.5, 0.75), L('toll', 1.1, 0.5, 0.8), L('toll', 2.9, 0.4, 0.8), ...glitter(1.2, 0.35, 5)),
  'emote.campeao': fixed(...gallop(0.1, 11, 0.6), L('weapon-swing', 1.5, 0.7), L('impact-heavy', 2.25, 1, 0.85), L('stone-break', 2.28, 0.7), L('blade-draw', 3.05, 0.6), L('toll', 3.3, 0.6, 1.2), ...glitter(3.35, 0.6, 5)),

  /* Match */
  endTurn: fixed(L('hit-stone', 0, 0.6, 0.8), L('impact-deep', 0.02, 0.4)),
  myTurn: fixed(L('blade-draw', 0, 0.7, 0.85), L('impact-deep', 0.12, 0.6), L('toll', 0.14, 0.4, 1.15)),
  surrender: fixed(L('hit-metal', 0, 0.6, 0.85), L('hit-leather', 0.16, 0.7, 0.8), L('hit-metal', 0.3, 0.3, 0.75)),
  victory: fixed(
    L('impact-heavy', 0, 1, 0.85), L('toll', 0, 0.8, 1.2), L('blade-draw', 0.14, 0.6), L('arcane-swell', 0.2, 0.6, 1.1),
    L('coin-pour', 0.6, 0.9), L('chime', 0.62, 0.6, 0.8), L('chime', 0.84, 0.6), L('chime', 1.06, 0.65, 1.2), ...glitter(1.2, 0.6, 5),
  ),
  defeat: fixed(L('toll', 0, 0.9, 0.75), L('impact-deep', 0, 0.7, 0.8), L('stone-break', 0.35, 0.5, 0.7), L('toll', 0.95, 0.75, 0.6), L('door', 1.7, 0.6, 0.75),
    L('hit-metal', 2.5, 0.22, 0.9, 0.16), L('hit-metal', 2.72, 0.15, 1, 0.14), L('hit-metal', 2.86, 0.09, 1.1, 0.12)), // and somebody's helmet
}

for (const [name, layers] of Object.entries(VOICES)) RECIPES[`voice.${name}`] = () => layers
for (const who of GRUNTS) RECIPES[`grunt.${who}`] = fixed(L(`grunt-${who.replace('.', '-')}`))
for (const what of CREAKS) RECIPES[`creak.${what}`] = fixed(L(`creak-${what}`))
for (const [name, [take, rate]] of Object.entries(CRIES)) {
  RECIPES[`effort.${name}`] = fixed(L(take, 0, 0.45, rate * 0.95, 0.26))
  RECIPES[`hurt.${name}`] = fixed(L(take, 0, 0.4, rate * 1.12, 0.2))
}
for (const [id, layers] of Object.entries(SPELLS)) RECIPES[`spell.${id}`] = () => layers

/** Every situation a recipe tells apart: for whoever needs all the layers an event may have. */
export const CONTEXTS = [{}, ...[...Object.keys(SURFACE), undefined].flatMap(material => [0, 1, 2, 3].map(power => ({ material, power, weight: 1.3, time: 0.8 })))]
