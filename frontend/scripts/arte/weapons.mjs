/*
 * Makes the moving pictures of the giant weapons for the shop: public/holo/weapons/<id>.webp, 16 frames of
 * 176x208 side by side, a loop of 1.6 s (src/studio/weaponStrips.js draws them, with the engine of the field).
 *
 *   npm run studio && node scripts/arte/weapons.mjs                 # all nine
 *   node scripts/arte/weapons.mjs weapon_mago_alma --out=<dir>      # one, somewhere else
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { session, until, viewOf } from '../perf/browser.mjs'
import { WEAPON_IDS } from '../../src/holograms/weapons.js'

const root = fileURLToPath(new URL('../..', import.meta.url)), args = process.argv.slice(2)
const out = resolve(root, args.find(a => a.startsWith('--out='))?.slice(6) || 'public/holo/weapons')
const only = args.filter(a => !a.startsWith('--')), PORT = 4183
mkdirSync(out, { recursive: true })
const harness = session({ port: PORT, debug: 9337, prefix: 'nl-weapons-' })
try {
  await harness.preview(root, 'dist-studio')
  const cdp = await harness.launch(viewOf('desktop'))
  await cdp.send('Page.navigate', { url: `http://localhost:${PORT}/?studio&strips` })
  await until(() => cdp.evaluate('typeof window.__nlStrip === "function"'), 60000, 'the studio')
  for (const id of only.length ? only : WEAPON_IDS) {
    const file = Buffer.from(await cdp.evaluate(`window.__nlStrip('${id}')`), 'base64')
    writeFileSync(join(out, `${id}.webp`), file)
    console.log(`  ${id}.webp ${(file.length / 1024).toFixed(0)} KB`)
  }
  if (cdp.errors.length) console.log(cdp.errors.slice(0, 5).join('\n'))
} finally { harness.cleanup() }
process.exit(0)
