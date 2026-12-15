/*
 * Draws every pixel art image of the game. Run "npm run pixel-art" after changing a drawing.
 * The images are in the repository: the site's build does not need this.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { png, sheet } from './engine.mjs'
import { CAST, H, W } from './cast.mjs'
import { HEROES } from './heroes.mjs'
import { MONSTERS } from './monsters.mjs'
import { SCENES, W as SCENE_W, H as SCENE_H } from './scenes.mjs'
import { ICONS, SIZE, icon } from './icons.mjs'
import { H as CARD_H, W as CARD_W } from './card-kit.mjs'
import { LIGHT } from './cards-light.mjs'
import { DARK } from './cards-dark.mjs'
import { MIST, MISTS, mist } from './mist.mjs'
import { FX, NUMBERS, NUMBER_TONES, number } from './fx.mjs'

const out = fileURLToPath(new URL('../../src/images/pixel/', import.meta.url))
mkdirSync(out, { recursive: true })
const save = (name, images, w, h, dir = out) => writeFileSync(`${dir}${name}.png`, png(sheet(images, w, h), w * images.length, h))

// Portraits: one file per character, with the moods side by side
const moods = {}
for (const [who, [draw, faces]] of Object.entries({ ...CAST, ...HEROES })) {
  moods[who] = faces
  save(`retrato-${who}`, faces.map(mood => draw(mood).render()), W, H)
}
for (const [who, draw] of Object.entries(MONSTERS)) {
  moods[who] = ['calm']
  save(`retrato-${who}`, [draw().render()], W, H)
}
for (const [place, draw] of Object.entries(SCENES)) save(`cena-${place}`, [draw().render({ outline: false })], SCENE_W, SCENE_H)
save('icones', ICONS.map(icon), SIZE, SIZE)
writeFileSync(`${out}pixel.json`, JSON.stringify({ moods, icons: ICONS }, null, 2) + '\n')

// Cards: one file for each, named after its id
const cards = fileURLToPath(new URL('../../src/images/cards/', import.meta.url))
mkdirSync(cards, { recursive: true })
for (const [side, deck] of [['p1', LIGHT], ['p2', DARK]]) {
  for (const [n, draw] of Object.entries(deck)) save(`${side}_${n.padStart(3, '0')}`, [draw()], CARD_W, CARD_H, cards)
}

// The board's animations: one film per file, and how to show them
const fx = fileURLToPath(new URL('../../src/images/fx/', import.meta.url))
mkdirSync(fx, { recursive: true })
const films = {}
for (const [name, { w, h, fps, frames }] of Object.entries(FX)) {
  const pictures = frames()
  films[name] = { w, h, n: pictures.length, fps }
  save(name, pictures, w, h, fx)
}
for (const [kind, tones] of Object.entries(NUMBER_TONES)) save(`numeros-${kind}`, [...NUMBERS.glyphs].map((_, i) => number(i, tones)), NUMBERS.w, NUMBERS.h, fx)
for (const [state, colors] of Object.entries(MISTS)) save(`nevoa-${state}`, Array.from({ length: MIST.frames }, (_, i) => mist(colors, i)), MIST.w, MIST.h, fx)
writeFileSync(`${fx}fx.json`, JSON.stringify({ films, numbers: NUMBERS }, null, 2) + '\n')
