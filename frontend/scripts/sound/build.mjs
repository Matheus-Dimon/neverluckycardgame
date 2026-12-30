/*
 * Builds public/sfx: every recording the game uses, cut, evened out and written as .ogg (and .mp3,
 * for the browsers without Vorbis), with manifest.json, LICENSES.md and the licences of the packs.
 *
 *   node scripts/sound/build.mjs <folder with the packs> <ffmpeg>
 *   node scripts/sound/build.mjs --events
 *
 * Only the packs below may be used, all CC0 1.0, each unzipped in a folder with its key as name.
 * They are not in the repository. How the recordings are put together is in src/utils/sfxRecipes.js.
 *
 * The grunts of the units that fall are made by scripts/sound/cries.py, which says in cries.json where
 * each one comes from: here they only enter the manifest and the licences. After a change of the recipes,
 * of the grunts or of the figures no packs are needed: --events writes the manifest again, the licences
 * of the grunts and the throat of each figure (throats.mjs).
 */
import { execFile } from 'node:child_process'
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ROSTER } from '../../src/holograms/model/roster.js'
import { CONTEXTS, RECIPES } from '../../src/utils/sfxRecipes.js'
import { writeThroats } from './throats.mjs'

const out = fileURLToPath(new URL('../../public/sfx/', import.meta.url))
const cries = JSON.parse(readFileSync(new URL('cries.json', import.meta.url), 'utf8'))
/** Their families: never loaded all together, only those of who is on the field (sfx.loadEvents). */
const criesFamilies = () => {
  const families = {}
  for (const { name } of cries) (families[name.replace(/-\d+$/, '')] ||= { group: 'cry', files: [] }).files.push(name)
  return families
}
const CRIES_TITLE = '## Grunhidos das unidades que caem'
const criesLicences = () => `${CRIES_TITLE}

Também só gravações **CC0 1.0**, conferidas na página de cada pacote. Feitos por \`scripts/sound/cries.py\`, que diz aqui o que foi feito a cada uma. Nenhuma voz foi gerada por modelo e ninguém é imitado.

| Arquivo final | Pacote | Autor | Página | Licença | Arquivo original | O que foi feito |
| --- | --- | --- | --- | --- | --- | --- |
${cries.map(({ name, pack, author, page, original, done }) => `| ${name} | ${pack} | ${author} | ${page} | CC0 1.0 | ${original} | ${done} |`).join('\n')}
`

/** Which families each event may use. */
const eventsOf = (families) => {
  const events = {}
  for (const [event, recipe] of Object.entries(RECIPES)) {
    events[event] = [...new Set(CONTEXTS.flatMap(about => recipe(about).map(layer => layer.take)))]
    for (const take of events[event]) if (!families[take]) throw new Error(`${event}: no family ${take}`)
  }
  return events
}

const [, , packs, ffmpeg] = process.argv
if (packs === '--events') {
  const others = Object.entries(JSON.parse(readFileSync(`${out}manifest.json`, 'utf8')).families).filter(([, { group }]) => group !== 'cry')
  const families = { ...Object.fromEntries(others), ...criesFamilies() }
  writeFileSync(`${out}manifest.json`, JSON.stringify({ families, events: eventsOf(families) }, null, 1) + '\n')
  const licences = readFileSync(`${out}LICENSES.md`, 'utf8').replace(/\r\n/g, '\n').split(`\n${CRIES_TITLE}`)[0].trimEnd()
  writeFileSync(`${out}LICENSES.md`, `${licences}\n\n${criesLicences()}`)
  writeThroats(ROSTER)
  process.exit(0)
}
if (!packs || !ffmpeg) throw new Error('usage: node scripts/sound/build.mjs <packs> <ffmpeg>, or --events')
const RATE = 44100
const PEAK = 0.85 // a little under -1 dBFS: the encoders overshoot

const PACKS = {
  ken: { name: 'RPG Audio', author: 'Kenney', page: 'https://kenney.nl/assets/rpg-audio', from: 'https://opengameart.org/content/50-rpg-sound-effects', licence: 'license.txt' },
  int: { name: 'Interface Sounds', author: 'Kenney', page: 'https://kenney.nl/assets/interface-sounds', from: 'https://opengameart.org/content/interface-sounds', licence: 'License.txt' },
  ui: { name: 'UI Audio', author: 'Kenney', page: 'https://kenney.nl/assets/ui-audio', from: 'https://opengameart.org/content/51-ui-sound-effects-buttons-switches-and-clicks', licence: 'readme.txt' },
  art: { name: 'RPG Sound Pack', author: 'artisticdude', page: 'https://opengameart.org/content/rpg-sound-pack', from: 'https://opengameart.org/content/rpg-sound-pack' },
  rub: { name: '80 CC0 RPG SFX', author: 'rubberduck', page: 'https://opengameart.org/content/80-cc0-rpg-sfx', from: 'https://opengameart.org/content/80-cc0-rpg-sfx' },
}

/*
 * family: [group, loudness, takes, options]. The group is when it is loaded (sfx.js).
 * Options: max (s), rate (below 1: lower and longer), low (Hz, keeps what is below), drive (denser),
 * hit (starts right at the blow, not at the rustle before it), stereo (kept, where it really is).
 */
const HIT = { hit: true, max: 0.5 }
const FAMILIES = {
  // Interface: stone and wood, quiet
  'ui-hover': ['ui', 0.16, 'ui/rollover2 ui/rollover5 ui/click2', { max: 0.08 }],
  'ui-click': ['ui', 0.42, 'int/drop_002 int/drop_003 int/drop_004 rub/wood_03', { max: 0.16 }],
  'ui-error': ['ui', 0.5, 'int/error_005 int/error_006 int/error_008', { max: 0.2 }],
  'ui-confirm': ['ui', 0.45, 'rub/item_gem_02 rub/item_gem_03 art/metal-small1 art/coin3', { max: 0.3 }],

  // Cards: paper and book
  'card-slide': ['ui', 0.45, 'ken/bookFlip1 ken/bookFlip2 ken/bookFlip3 rub/book_01', { hit: true, max: 0.4 }],
  'card-place': ['battle', 0.7, 'ken/bookPlace1 ken/bookPlace2 ken/bookPlace3 ken/bookClose', HIT],
  'deck-shuffle': ['battle', 0.5, 'rub/book_02 rub/book_03 rub/book_04', { max: 1 }],

  // Weapons in the air
  'blade-draw': ['battle', 0.45, 'art/sword-unsheathe art/sword-unsheathe2 art/sword-unsheathe3 art/sword-unsheathe4 art/sword-unsheathe5'],
  'blade-swoosh': ['battle', 0.5, 'ken/knifeSlice ken/knifeSlice2 rub/blade_01 rub/blade_02 rub/blade_03', { max: 0.36 }],
  'weapon-swing': ['battle', 0.7, 'art/swing art/swing2 art/swing3', { rate: 0.8 }],
  'arrow-draw': ['battle', 0.35, 'ken/creak3 ken/clothBelt2 ken/handleSmallLeather2', { max: 0.22 }],
  'arrow-release': ['battle', 0.6, 'ken/beltHandle1 ken/beltHandle2 rub/item_misc_04', { hit: true, max: 0.2, rate: 0.75 }],
  'arrow-flight': ['battle', 0.35, 'ken/knifeSlice ken/knifeSlice2 rub/blade_03', { rate: 1.35, max: 0.3 }],

  // What a blow lands on
  'melee-hit': ['battle', 1, 'ken/footstep00 ken/footstep01 ken/footstep03 ken/footstep08 ken/chop', { ...HIT, rate: 0.82, drive: 1.6 }],
  'hit-metal': ['battle', 0.75, 'rub/metal_01 rub/metal_02 rub/metal_03 art/metal-ringing ken/metalPot2', HIT],
  'hit-stone': ['battle', 0.85, 'rub/item_stone_01 rub/stones_01 rub/stones_04 rub/stones_03', { ...HIT, rate: 0.85, drive: 1.3 }],
  'hit-wood': ['battle', 0.85, 'rub/wood_03 rub/wood_05 rub/item_wood_01 rub/item_wood_03 art/wood-small', { ...HIT, rate: 0.85, drive: 1.3 }],
  'hit-bone': ['battle', 0.7, 'rub/wood_01 rub/wood_02 rub/wood_04 rub/item_wood_02', HIT],
  'hit-leather': ['battle', 0.8, 'ken/dropLeather art/cloth-heavy art/armor-light ken/footstep06', { ...HIT, rate: 0.85 }],
  'hit-slime': ['battle', 0.7, 'art/slime2 art/slime5 art/slime6 art/slime7 art/slime10', { max: 0.4 }],
  'hit-crystal': ['battle', 0.6, 'int/glass_001 int/glass_004 rub/item_gem_01 rub/item_gem_03', { max: 0.5 }],
  // The weight below the big ones: doors and steps, far lower
  'impact-heavy': ['battle', 1, 'ken/doorClose_4 ken/doorClose_3 ken/doorClose_1 art/door', { hit: true, max: 0.6, rate: 0.68, low: 2200, drive: 2 }],
  'impact-deep': ['battle', 1, 'ken/footstep03 ken/footstep04 ken/footstep09 ken/bookPlace1', { hit: true, max: 0.6, rate: 0.5, low: 420, drive: 2 }],
  'stone-break': ['battle', 0.7, 'rub/stones_01 rub/stones_02 rub/stones_03', { rate: 0.8, max: 0.8 }],
  'wood-break': ['battle', 0.65, 'rub/item_wood_01 rub/item_wood_03 ken/creak1', { rate: 0.8, max: 0.6 }],
  'armor-move': ['battle', 0.55, 'rub/chain_01 rub/chain_02 art/chainmail1 art/chainmail2', { max: 0.5 }],
  'metal-lock': ['battle', 0.55, 'ken/metalLatch rub/lock_01 rub/lock_03', { max: 0.35 }],
  'cloth-move': ['battle', 0.4, 'ken/cloth1 ken/cloth2 art/cloth ken/clothBelt', { max: 0.4 }],
  step: ['battle', 0.6, 'ken/footstep01 ken/footstep02 ken/footstep05 ken/footstep07 ken/footstep08', { hit: true, max: 0.25 }],
  creak: ['battle', 0.5, 'ken/creak1 ken/creak2 ken/doorOpen_1', { max: 0.9 }],

  // Healing and the glitter that rewards
  'heal-magic': ['battle', 0.5, 'rub/spell_02 art/magic1 rub/spell_01', { rate: 0.9, max: 0.7 }],
  sparkle: ['battle', 0.45, 'rub/item_gem_01 rub/item_gem_02 rub/item_gem_03 rub/item_gem_04', { max: 0.5 }],
  chime: ['battle', 0.5, 'art/metal-ringing ken/metalPot1 ken/metalPot3', { hit: true, max: 0.9, rate: 1.25 }],
  // A kettle, an octave and more below, is a bell
  toll: ['battle', 0.75, 'ken/metalPot1 ken/metalPot3 ken/metalPot2', { hit: true, max: 1.9, rate: 0.42, low: 3200 }],

  // Magic
  'fire-cast': ['magic', 0.6, 'rub/spell_fire_06 rub/spell_fire_07 rub/spell_fire_02', { max: 0.75 }],
  'fire-burst': ['magic', 0.85, 'rub/spell_fire_01 rub/spell_fire_03 rub/spell_fire_05', { max: 1.1, rate: 0.85, drive: 1.5, stereo: true }],
  'ice-crack': ['magic', 0.55, 'int/glass_002 int/glass_003 int/glass_005 int/glass_006', { max: 0.15 }],
  'arcane-cast': ['magic', 0.6, 'rub/spell_01 rub/spell_02 art/magic1', { max: 0.7 }],
  'arcane-swell': ['magic', 0.65, 'art/spell', { max: 2, stereo: true }],
  'dark-cast': ['magic', 0.65, 'rub/creature_monster_03 rub/creature_monster_04 art/shade9', { rate: 0.7, low: 2600, max: 1 }],
  'dark-voice': ['magic', 0.45, 'art/shade8 art/shade12 art/shade6', { rate: 0.75, low: 1800, max: 1.2 }],
  wind: ['magic', 0.5, 'rub/spell_fire_04 rub/spell_fire_05 rub/spell_fire_03', { rate: 0.75, low: 1500, max: 1.4 }],
  rumble: ['magic', 0.95, 'rub/spell_fire_03 rub/spell_fire_05 rub/spell_fire_01', { rate: 0.42, low: 480, max: 1.6, drive: 2 }],
  crackle: ['magic', 0.5, 'rub/item_misc_01 rub/item_misc_02 rub/item_stone_03', { rate: 1.3, max: 0.25 }],
  bubble: ['magic', 0.55, 'art/bubble art/bubble2 art/bubble3', { max: 0.6 }],
  bottle: ['magic', 0.55, 'art/bottle', { max: 0.4 }],

  // Creatures
  beast: ['creature', 0.6, 'art/mnstr1 art/mnstr7 art/mnstr10 art/mnstr13 art/wolfman'],
  roar: ['creature', 0.85, 'rub/creature_roar_01 rub/creature_roar_02 rub/creature_roar_03'],
  ogre: ['creature', 0.65, 'art/ogre1 art/ogre2 art/ogre3 art/ogre4'],
  giant: ['creature', 0.7, 'art/giant1 art/giant2 art/giant4 art/giant5'],
  shade: ['creature', 0.55, 'art/shade1 art/shade3 art/shade5 art/shade14'],
  ooze: ['creature', 0.55, 'art/slime8 art/slime9 rub/creature_slime_01 rub/creature_slime_02', { max: 0.6 }],
  insect: ['creature', 0.45, 'art/bite-small art/bite-small2 art/bite-small3'],
  goblin: ['creature', 0.5, 'rub/creature_misc_03 rub/creature_misc_04 rub/creature_misc_05'],
  bird: ['creature', 0.4, 'rub/creature_misc_06 rub/creature_misc_07 rub/creature_misc_08'],

  // What pays the player
  coin: ['reward', 0.6, 'rub/item_coins_01 rub/item_coins_02 rub/item_coins_03 art/coin', { max: 0.6 }],
  'coin-pour': ['reward', 0.65, 'rub/item_coins_04 ken/handleCoins art/coin2', { max: 1.5, stereo: true }],
  door: ['reward', 0.75, 'ken/doorOpen_1 ken/doorOpen_2', { max: 1.2, rate: 0.85 }],
}

// Every file of the packs, by pack and name
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? (e.name === '__MACOSX' ? [] : walk(join(dir, e.name))) : [join(dir, e.name)])
const index = {}
for (const pack of Object.keys(PACKS)) {
  index[pack] = {}
  for (const file of walk(join(packs, pack))) {
    const name = file.replace(/\\/g, '/').split('/').pop()
    if (/\.(ogg|wav)$/i.test(name)) index[pack][name.replace(/\.\w+$/, '')] = file
  }
}

const run = (args, input) => new Promise((done, fail) => {
  const child = execFile(ffmpeg, ['-v', 'error', ...args], { encoding: 'buffer', maxBuffer: 1 << 28 }, (error, out) => (error ? fail(error) : done(out)))
  if (input) child.stdin.end(input)
})
const floats = (raw) => new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + (raw.length & ~3)))

async function decode(file, { rate = 1, low }) {
  // Resampled first: every pack has its own rate, and the speed is set from a known one
  const filters = [`aresample=${RATE}`, ...(rate !== 1 ? [`asetrate=${Math.round(RATE * rate)}`, `aresample=${RATE}`] : []), ...(low ? [`lowpass=f=${low}`] : [])]
  const both = floats(await run(['-i', file, '-af', filters.join(','), '-ac', '2', '-f', 'f32le', '-']))
  return [0, 1].map(c => Float32Array.from({ length: both.length >> 1 }, (_, i) => both[i * 2 + c]))
}

const peakOf = (channels) => channels.reduce((top, data) => data.reduce((a, v) => Math.max(a, Math.abs(v)), top), 0)

/** Without the silence around it, not longer than `max`, as loud as its family. One array a channel. */
function cut(channels, loudness, { max = 1.2, hit, drive, stereo }) {
  const [left, right] = channels
  let apart = 0, all = 0
  for (let i = 0; i < left.length; i++) { apart += (left[i] - right[i]) ** 2; all += left[i] ** 2 + right[i] ** 2 }
  channels = stereo && apart > all * 0.01 ? [left, right] : [left.map((v, i) => (v + right[i]) / 2)]
  const size = left.length
  const level = (i) => Math.max(...channels.map(data => Math.abs(data[i])))
  const peak = peakOf(channels)
  let start = 0, end = size - 1
  while (start < end && level(start) < peak * (hit ? 0.4 : 0.05)) start++
  while (end > start && level(end) < peak * 0.012) end--
  start = Math.max(0, start - Math.floor(RATE * 0.004))
  const whole = Math.min(size, end + Math.floor(RATE * 0.02)) - start
  const length = Math.min(whole, Math.floor(max * RATE))
  let out = channels.map(data => data.slice(start, start + length))
  if (drive) {
    const top = peakOf(out)
    out = out.map(data => data.map(v => Math.tanh(v / top * drive)))
  }
  const top = peakOf(out)
  const window = Math.min(length, Math.floor(RATE * 0.05))
  let best = 0
  for (let i = 0; i + window <= length; i += window >> 1) {
    let sum = 0
    for (const data of out) for (let k = i; k < i + window; k++) sum += data[k] ** 2
    best = Math.max(best, Math.sqrt(sum / window / out.length))
  }
  const gain = Math.min(PEAK / top, 0.34 * loudness / best)
  // A cut tail goes out slowly; a whole one only must not click
  const fade = Math.floor(length < whole ? length * 0.35 : Math.min(length / 4, RATE * 0.02))
  return out.map(data => data.map((v, i) => v * gain * Math.min(1, i / 40, (length - i) / fade)))
}

// Everything made here is made again; the grunts stay as cries.py left them
const kept = new Set(cries.flatMap(({ name }) => [`${name}.ogg`, `${name}.mp3`]))
mkdirSync(out, { recursive: true })
for (const file of readdirSync(out)) if (!kept.has(file)) rmSync(join(out, file), { recursive: true })
mkdirSync(`${out}licenses`, { recursive: true })

const jobs = []
for (const [family, [group, loudness, takes, options = {}]] of Object.entries(FAMILIES)) {
  takes.split(' ').forEach((path, i) => {
    const [pack, name] = path.split('/')
    if (!index[pack][name]) throw new Error(`not found: ${path}`)
    jobs.push({ family, group, loudness, options, pack, source: index[pack][name], name: `${family}-${String(i + 1).padStart(2, '0')}` })
  })
}
let next = 0
await Promise.all(Array.from({ length: 6 }, async () => {
  while (next < jobs.length) {
    const job = jobs[next++]
    const channels = cut(await decode(job.source, job.options), job.loudness, job.options)
    const count = channels.length
    const data = new Float32Array(channels[0].length * count)
    channels.forEach((samples, c) => samples.forEach((v, i) => { data[i * count + c] = v }))
    const input = ['-f', 'f32le', '-ar', String(RATE), '-ac', String(count), '-i', '-', '-map_metadata', '-1']
    const wav = Buffer.from(data.buffer)
    await run([...input, '-c:a', 'libvorbis', '-q:a', '5', `${out}${job.name}.ogg`], wav)
    await run([...input, '-c:a', 'libmp3lame', '-q:a', '4', `${out}${job.name}.mp3`], wav)
    job.seconds = channels[0].length / RATE
    job.stereo = count === 2
    // What really came out, after the encoder
    const back = floats(await run(['-i', `${out}${job.name}.ogg`, '-f', 'f32le', '-']))
    const top = peakOf([back])
    job.peak = 20 * Math.log10(top)
    job.attack = Math.floor(back.findIndex(v => Math.abs(v) > top * 0.4) / count) / RATE * 1000
  }
}))

const families = {}
for (const { family, group, name } of jobs) (families[family] ||= { group, files: [] }).files.push(name)
Object.assign(families, criesFamilies())
const events = eventsOf(families)
const used = new Set(Object.values(events).flat())
for (const family of Object.keys(families)) if (!used.has(family)) throw new Error(`nobody uses ${family}`)
writeFileSync(`${out}manifest.json`, JSON.stringify({ families, events }, null, 1) + '\n')

for (const [key, { name, licence }] of Object.entries(PACKS)) {
  if (licence) copyFileSync(walk(join(packs, key)).find(file => file.endsWith(licence)), `${out}licenses/kenney-${name.toLowerCase().replace(/ /g, '-')}.txt`)
}
writeFileSync(`${out}LICENSES.md`, `# Licenças dos efeitos sonoros

Todos os arquivos desta pasta vêm de pacotes **CC0 1.0** (domínio público, https://creativecommons.org/publicdomain/zero/1.0/): uso, modificação e redistribuição livres, sem atribuição obrigatória. Cada um existe em \`.ogg\` e em \`.mp3\`. Foram recortados, nivelados e, em alguns casos, tocados mais devagar ou filtrados por \`scripts/sound/build.mjs\`.

Esta lista é gerada pelo mesmo script: não edite à mão.

## Pacotes

| Pacote | Autor | Página oficial | Baixado de | Licença |
| --- | --- | --- | --- | --- |
${Object.values(PACKS).map(p => `| ${p.name} | ${p.author} | ${p.page} | ${p.from} | CC0 1.0 |`).join('\n')}

Os textos de licença que acompanham os pacotes da Kenney estão em \`licenses/\`.

## Arquivos

| Arquivo final | Pacote | Autor | Página | Licença | Arquivo original |
| --- | --- | --- | --- | --- | --- |
${jobs.map(({ name, pack, source }) => `| ${name} | ${PACKS[pack].name} | ${PACKS[pack].author} | ${PACKS[pack].page} | CC0 1.0 | ${source.replace(/\\/g, '/').split('/').pop()} |`).join('\n')}

${criesLicences()}`)

const size = (ext) => readdirSync(out).filter(f => f.endsWith(ext)).reduce((sum, f) => sum + statSync(out + f).size, 0)
console.log(`${jobs.length} recordings, ${Object.keys(families).length} families, ${Object.keys(events).length} events`)
console.log(`ogg ${(size('.ogg') / 1024).toFixed(0)} kB, mp3 ${(size('.mp3') / 1024).toFixed(0)} kB; stereo: ${jobs.filter(j => j.stereo).map(j => j.name).join(' ') || 'none'}`)
console.log('highest peak', Math.max(...jobs.map(j => j.peak)).toFixed(2), 'dBFS; slowest blow', Math.max(...jobs.filter(j => j.options.hit).map(j => j.attack)).toFixed(1), 'ms')
if (process.env.VERBOSE) for (const j of jobs) console.log(j.name, `${j.seconds.toFixed(2)}s`, `${j.peak.toFixed(1)}dB`, `${j.attack.toFixed(0)}ms`)
