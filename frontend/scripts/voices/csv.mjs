// The list of every line (src/audio/voiceManifest.js) as lines.csv, to be read and checked by a
// person, and as .cache/lines.json, which generate.py reads. Run: node scripts/voices/csv.mjs
import { mkdirSync, writeFileSync } from 'node:fs'
import { load } from '../../tests/bundle.mjs'

const here = new URL('./', import.meta.url)
const { VOICE_MANIFEST, longestFor } = await load(`export { VOICE_MANIFEST, longestFor } from './audio/voiceManifest.js'`)
const COLUMNS = ['id', 'speaker', 'name', 'trigger', 'variation', 'lang', 'text', 'phonemes', 'emotion', 'direction', 'file', 'voice', 'pitch', 'speed', 'echo', 'drive', 'hall', 'second', 'secondPitch', 'longestMs', 'origin', 'license']
const quote = (value) => { const text = String(value ?? ''); return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text }
const rows = VOICE_MANIFEST.map(line => ({ ...line, longestMs: longestFor(line.speaker, line.trigger) }))
writeFileSync(new URL('lines.csv', here), [COLUMNS.join(','), ...rows.map(row => COLUMNS.map(column => quote(row[column])).join(','))].join('\n') + '\n')
mkdirSync(new URL('.cache/', here), { recursive: true })
writeFileSync(new URL('.cache/lines.json', here), JSON.stringify(rows, null, 1))
console.log(`${rows.length} lines (${new Set(rows.map(row => row.speaker)).size} speakers)`)
