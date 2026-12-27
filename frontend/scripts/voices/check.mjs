// Before every build: each recording of public/voices must be a line of src/audio/voiceManifest.js
// with a licence it may have, and each must be in its index.json. Otherwise the build stops.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { load } from '../../tests/bundle.mjs'

const root = new URL('../../public/voices/', import.meta.url)
const { VOICE_MANIFEST, LICENSES } = await load(`export { VOICE_MANIFEST, LICENSES } from './audio/voiceManifest.js'`)
const problems = []
const lines = new Map(VOICE_MANIFEST.map(line => [`${line.lang}:${line.id}`, line]))
for (const lang of existsSync(root) ? readdirSync(root) : []) {
  const folder = new URL(`${lang}/`, root)
  const index = existsSync(new URL('index.json', folder)) ? JSON.parse(readFileSync(new URL('index.json', folder), 'utf8')) : {}
  const listed = new Set(Object.values(index))
  for (const file of readdirSync(folder).filter(name => name.endsWith('.mp3'))) {
    const id = file.replace(/\.[0-9a-f]{8}\.mp3$/, '')
    const line = lines.get(`${lang}:${id}`)
    if (!line) problems.push(`${lang}/${file}: not a line of the manifest`)
    else if (!LICENSES.includes(line.license)) problems.push(`${lang}/${file}: licence ${line.license || 'none'} is not allowed`)
    if (!listed.has(file)) problems.push(`${lang}/${file}: not in index.json`)
  }
  for (const [id, file] of Object.entries(index)) if (!existsSync(new URL(file, folder))) problems.push(`${lang}/index.json: ${id} names ${file}, which is missing`)
}
if (problems.length) {
  console.error(`Voices without a licence or out of the manifest:\n  ${problems.join('\n  ')}`)
  process.exit(1)
}
console.log('voices: every recording has its line and licence')
