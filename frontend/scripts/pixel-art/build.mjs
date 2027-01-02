/*
 * Draws every pixel art image of the game. Run "npm run pixel-art" after changing a drawing.
 * The images are in the repository: the site's build does not need this. They are lossless WebP
 * (webp.mjs), but for the icons, which stay PNG. "npm run pixel-art -- mago p1_068 icones": only those
 * portraits and cards, and the sheet of icons.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { DENSITY as D, png, sheet } from './engine.mjs'
import { later, writeAll } from './webp.mjs'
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
const save = (name, images, w, h, dir = out) => later(`${dir}${name}.webp`, sheet(images, w, h), w * images.length, h)

const wanted = process.argv.slice(2)
const asked = (who) => !wanted.length || wanted.includes(who)

// Portraits: one file per character, with the moods side by side
const moods = {}
for (const [who, [draw, faces]] of Object.entries({ ...CAST, ...HEROES })) {
  moods[who] = faces
  if (asked(who)) save(`retrato-${who}`, faces.map(mood => draw(mood).render()), W * D, H * D)
}
for (const [who, draw] of Object.entries(MONSTERS)) {
  moods[who] = ['calm']
  if (asked(who)) save(`retrato-${who}`, [draw().render()], W * D, H * D)
}
writeFileSync(`${out}pixel.json`, JSON.stringify({ moods, icons: ICONS }, null, 2) + '\n')
if (!wanted.length) for (const [place, draw] of Object.entries(SCENES)) save(`cena-${place}`, [draw().render({ outline: false })], SCENE_W * D, SCENE_H * D)
if (asked('icones')) writeFileSync(`${out}icones.png`, png(sheet(ICONS.map(icon), SIZE * D, SIZE * D), SIZE * D * ICONS.length, SIZE * D))

// Cards: one file for each, named after its id
const cards = fileURLToPath(new URL('../../src/images/cards/', import.meta.url))
mkdirSync(cards, { recursive: true })
for (const [side, deck] of [['p1', LIGHT], ['p2', DARK]]) {
  for (const [n, draw] of Object.entries(deck)) {
    const id = `${side}_${n.padStart(3, '0')}`
    if (asked(id)) save(id, [draw()], CARD_W * D, CARD_H * D, cards)
  }
}
if (wanted.length) {
  await writeAll()
  process.exit()
}

// The board's animations: one film per file, and how to show them
const fx = fileURLToPath(new URL('../../src/images/fx/', import.meta.url))
mkdirSync(fx, { recursive: true })
const films = {}
for (const [name, { w, h, fps, frames }] of Object.entries(FX)) {
  const pictures = frames()
  films[name] = { w, h, n: pictures.length, fps }
  save(name, pictures, w * D, h * D, fx)
}
for (const [kind, tones] of Object.entries(NUMBER_TONES)) save(`numeros-${kind}`, [...NUMBERS.glyphs].map((_, i) => number(i, tones)), NUMBERS.w * D, NUMBERS.h * D, fx)
for (const [state, colors] of Object.entries(MISTS)) save(`nevoa-${state}`, Array.from({ length: MIST.frames }, (_, i) => mist(colors, i)), MIST.w * D, MIST.h * D, fx)
writeFileSync(`${fx}fx.json`, JSON.stringify({ density: D, films, numbers: NUMBERS }, null, 2) + '\n')
await writeAll()
