/*
 * The emblems of the emotes: small pixel drawings (16 x 16) of the same skull, each one with its own
 * eyes, mouth and something in hand. Letters are colours (INK); a dot is nothing. No emoji characters.
 */
const INK = {
  k: '#0b0908', b: '#d8c9a6', s: '#a08c66', d: '#5a4a34', w: '#fffbe8', g: '#d6a53c', y: '#ffe08a',
  r: '#b3261c', o: '#ff7a2a', i: '#8fd0ff', v: '#9a5cff', m: '#8a8378',
}
const SKULL = [
  '................',
  '.....kkkkkk.....',
  '...kkbbbbbbkk...',
  '..kbbbbbbbbbbk..',
  '..kbbbbbbbbbbk..',
  '.kbbbbbbbbbbbbk.',
  '.kbbbbbbbbbbbbk.',
  '.kbbbbbbbbbbbbk.',
  '.ksbbbbbbbbbbsk.',
  '.ksbbbbkkbbbbsk.',
  '..ksbbbbbbbbsk..',
  '..kksbbbbbbskk..',
  '...ksbbbbbbsk...',
  '...kksssssskk...',
  '....kkkkkkkk....',
  '................',
]
// Two eyes of 3 x 3, at x 3 and x 10, y 6; a mouth of 6 x 2 at x 5, y 11
const EYES = {
  open: ['kkk', 'kok', 'kkk'], closed: ['bbb', 'kkk', 'bbb'], glad: ['bkb', 'kbk', 'bbb'], hard: ['kbb', 'kkb', 'kok'],
  ice: ['kkk', 'kik', 'kkk'], moon: ['kvk', 'vwv', 'kvk'], gold: ['kkk', 'kyk', 'kkk'], dizzy: ['kbk', 'bkb', 'kbk'],
}
const MOUTHS = {
  teeth: ['kbkbkb', 'bkbkbk'], grin: ['kbbbbk', 'bkkkkb'], flat: ['bbbbbb', 'bkkkkb'], laugh: ['kkkkkk', 'bkrrkb'], bite: ['kwkwkw', 'wkwkwk'], o: ['bbkkbb', 'bbkkbb'],
}
/* What each one has besides the skull: [x, y, rows] */
const HAND = ['b.b.b', 'bkbkb', 'bbbbb', 'kbbbk', 'kkkkk']
const FLAME = ['...o...', '..oo.o.', '.ooyoo.', 'ooyyyoo', 'oyywyyo']
const COIN = ['.kkk.', 'kgygk', 'kygyk', 'kgygk', '.kkk.']
const CROWN = ['y...y...y', 'gy.gyg.yg', 'ggggggggg', 'krgkrkgrk']
const FLAKE = ['i.i.i', '.iwi.', 'iwwwi', '.iwi.', 'i.i.i']
const MOON = ['.kvvv', 'kvv..', 'kvw..', 'kvv..', '.kvvv']
const GUST = ['.iiii..', 'i....i.', '.ii..i.', '...ii.i', 'iii..i.']
const SWORD = ['....w', '...wm', 'g.wm.', '.gm..', 'd.g..']
const NOTE = ['.yyyy', '.y..y', '.y..y', 'yy.yy', 'yy.yy']
const STEEL = ['mmmmmmmm', 'kwmmmmwk']
const CLAP = ['y.y.y', '.....', 'kbbbk', 'kbbbk', '.kkk.']
const TEAR = ['i', 'i']

const FACES = {
  emote_aceno: ['glad', 'grin', [[11, 0, HAND]]],
  emote_aplauso: ['closed', 'grin', [[0, 10, CLAP], [11, 10, CLAP]]],
  emote_reverencia: ['closed', 'flat', [[4, 0, STEEL]]],
  emote_marcha: ['hard', 'teeth', [[11, 0, SWORD], [0, 11, SWORD]]],
  emote_gargalhada: ['glad', 'laugh', [[2, 9, TEAR], [13, 9, TEAR]]],
  emote_provocacao: ['hard', 'bite', [[0, 10, HAND], [11, 10, HAND]]],
  emote_moedas: ['gold', 'grin', [[0, 0, COIN], [11, 1, COIN], [11, 11, COIN]]],
  emote_ossos: ['dizzy', 'teeth', [[0, 0, NOTE], [11, 0, NOTE]]],
  emote_fogo: ['open', 'bite', [[5, 0, FLAME], [0, 1, FLAME.slice(0, 4)], [9, 1, FLAME.slice(0, 4)]]],
  emote_redemoinho: ['dizzy', 'o', [[0, 0, GUST], [9, 10, GUST]]],
  emote_gelo: ['ice', 'flat', [[0, 0, FLAKE], [11, 1, FLAKE], [11, 11, FLAKE]]],
  emote_ritual: ['moon', 'flat', [[0, 0, MOON], [5, 1, ['.vwwv.', '..vv..']]]],
  emote_campeao: ['gold', 'teeth', [[3, 0, CROWN]]],
}

export const hasEmblem = (id) => id in FACES

/** The pixels of an emblem: [{ x, y, color }]. */
export function emblemPixels(id) {
  const face = FACES[id]
  if (!face) return []
  const grid = SKULL.map(row => [...row])
  const lay = (x, y, rows) => rows.forEach((row, dy) => [...row].forEach((c, dx) => { if (c !== '.' && grid[y + dy]?.[x + dx] !== undefined) grid[y + dy][x + dx] = c }))
  const [eyes, mouth, held] = face
  lay(3, 6, EYES[eyes]); lay(10, 6, EYES[eyes].map(row => [...row].reverse().join(''))); lay(5, 11, MOUTHS[mouth])
  for (const thing of held) lay(...thing)
  return grid.flatMap((row, y) => row.flatMap((c, x) => (INK[c] ? [{ x, y, color: INK[c] }] : [])))
}
