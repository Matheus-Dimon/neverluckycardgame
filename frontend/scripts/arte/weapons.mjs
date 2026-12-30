/*
 * Makes the moving pictures of the giant weapons and of the heroes' skins for the shop and the decks:
 * public/holo/weapons/<id>.webp and public/holo/skins/<id>.webp, 16 frames of 176x208 side by side, a loop of
 * 1.6 s (src/studio/weaponStrips.js draws them, with the engine of the field). skin_guerreiro, skin_mago and
 * skin_arqueiro are the heroes as they were made.
 *
 *   npm run studio && node scripts/arte/weapons.mjs                 # all of them
 *   node scripts/arte/weapons.mjs weapon_mago_alma --out=<dir>      # one, somewhere else
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { session, until, viewOf } from '../perf/browser.mjs'
import { SKIN_THEME } from '../../src/holograms/themes.js'
import { WEAPON_IDS } from '../../src/holograms/weapons.js'

const root = fileURLToPath(new URL('../..', import.meta.url)), args = process.argv.slice(2)
const other = args.find(a => a.startsWith('--out='))?.slice(6)
const folderOf = (id) => resolve(root, other || `public/holo/${id.startsWith('skin_') ? 'skins' : 'weapons'}`)
const ALL = [...WEAPON_IDS, 'skin_guerreiro', 'skin_mago', 'skin_arqueiro', ...Object.keys(SKIN_THEME)]
const only = args.filter(a => !a.startsWith('--')), PORT = 4183
const harness = session({ port: PORT, debug: 9337, prefix: 'nl-weapons-' })
try {
  await harness.preview(root, 'dist-studio')
  const cdp = await harness.launch(viewOf('desktop'))
  await cdp.send('Page.navigate', { url: `http://localhost:${PORT}/?studio&strips` })
  await until(() => cdp.evaluate('typeof window.__nlStrip === "function"'), 60000, 'the studio')
  for (const id of only.length ? only : ALL) {
    const file = Buffer.from(await cdp.evaluate(`window.__nlStrip('${id}')`), 'base64')
    mkdirSync(folderOf(id), { recursive: true })
    writeFileSync(join(folderOf(id), `${id}.webp`), file)
    console.log(`  ${id}.webp ${(file.length / 1024).toFixed(0)} KB`)
  }
  if (cdp.errors.length) console.log(cdp.errors.slice(0, 5).join('\n'))
} finally { harness.cleanup() }
process.exit(0)
