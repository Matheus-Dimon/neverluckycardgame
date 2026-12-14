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

const out = fileURLToPath(new URL('../../src/images/pixel/', import.meta.url))
mkdirSync(out, { recursive: true })
const save = (name, images, w, h) => writeFileSync(`${out}${name}.png`, png(sheet(images, w, h), w * images.length, h))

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
