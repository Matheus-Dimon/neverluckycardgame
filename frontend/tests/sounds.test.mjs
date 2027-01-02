// The sounds of the match, on an AudioContext made of cardboard: it counts what is asked of it and
// refuses what a real one would (a value that is not a number, a ramp to zero).
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { load } from './bundle.mjs'

const started = []
const number = (...values) => { for (const v of values) if (!Number.isFinite(v)) throw new TypeError(`not a number: ${v}`) }
const param = () => {
  let value = 0
  return {
    get value() { return value },
    set value(v) { number(v); value = v },
    setValueAtTime(v, t) { number(v, t); value = v },
    linearRampToValueAtTime(v, t) { number(v, t) },
    exponentialRampToValueAtTime(v, t) { number(v, t); if (v <= 0) throw new RangeError('ramp to zero') },
    setTargetAtTime(v, t, c) { number(v, t, c) },
  }
}
const node = () => ({
  gain: param(), frequency: param(), Q: param(), pan: param(), threshold: param(), ratio: param(), playbackRate: param(),
  knee: param(), attack: param(), release: param(),
  connect() {}, disconnect() {},
  start(at = 0, from = 0, time = 1) { number(at, from, time); if (at < 0 || from < 0 || time <= 0) throw new RangeError('start'); started.push(at) },
  stop(at) { number(at) },
})
let context
class Context {
  constructor() { context = this }
  state = 'running'; currentTime = 0; sampleRate = 8000; destination = {}
  createGain = node; createBiquadFilter = node; createOscillator = node; createBufferSource = node
  createStereoPanner = node; createConvolver = node; createDynamicsCompressor = node; createWaveShaper = node
  createBuffer(channels, length, sampleRate) {
    const data = Array.from({ length: channels }, () => new Float32Array(length))
    return { sampleRate, getChannelData: (i) => data[i] }
  }
  async decodeAudioData() { return { ...this.createBuffer(1, 8000, 8000), duration: 1 } }
}

const listeners = {}
globalThis.window = Object.assign(globalThis.window || {}, { AudioContext: Context, addEventListener: (name, fn) => { listeners[name] = fn }, innerWidth: 1000, innerHeight: 800 })
globalThis.document ||= { addEventListener() {}, querySelector: () => null }
const folder = new URL('../public/sfx/', import.meta.url)
const manifest = JSON.parse(readFileSync(new URL('manifest.json', folder), 'utf8'))
const fetched = []
globalThis.fetch = async (url) => {
  fetched.push(url)
  return { ok: existsSync(new URL(url.replace('/sfx/', ''), folder)), json: async () => manifest, arrayBuffer: async () => new ArrayBuffer(8) }
}
const errors = []
const { error } = console
console.error = (...args) => { errors.push(args.map(String).join(' ')); error(...args) }

const game = await load(`
  export { sfx, playSfx, installInterfaceSounds } from './utils/sfx.js'
  export { RECIPES, CONTEXTS } from './utils/sfxRecipes.js'
  export { strikeSounds } from './hooks/useMatchSounds.js'
  export * from './utils/soundContext.js'
  export { duckLevel } from './utils/sfxMix.js'
  export * as cards from './utils/cards.js'
`)
game.installInterfaceSounds()
assert.equal(fetched.length, 0) // nothing before the first touch
listeners.pointerdown()
const settled = () => new Promise(done => setTimeout(done, 50)) // the files are "decoded"
await settled()
const first = [...fetched]
game.sfx.load('magic', 'creature', 'reward')
await settled()

// Each one in a moment of its own, as if the others had long ended
let clock = 0
const alone = (play) => {
  const real = performance.now.bind(performance)
  performance.now = () => real() + (clock += 10000)
  context.currentTime += 60
  try { play() } finally { performance.now = real }
}

test('every sound plays, with and without context, and asks only for recordings that exist', () => {
  for (const name of game.sfx.names) {
    for (const options of [{}, ...['armor', 'stone', 'bone', 'slime', 'spirit', 'hide', 'flesh'].flatMap(material => [0, 1, 2, 3].map(power => ({ material, power, weight: 1.3, pan: -1, panTo: 1, far: 1, time: 0.8 })))]) {
      alone(() => game.sfx.play(name, options))
    }
  }
  assert.deepEqual(errors, [])
  assert.ok(started.length > game.sfx.names.length)
})

test('every voice of the cards has a material and a weight, and every spell a school with its three sounds', () => {
  const source = readFileSync(new URL('../src/utils/cards.js', import.meta.url), 'utf8')
  const voices = new Set([...source.matchAll(/^\s*(?:\[.*\], |)'([a-z]+)', '[^']+', '[^']+'\],?\s*$/gm)].map(m => m[1]))
  assert.ok(voices.size > 10, `found ${voices.size} voices`)
  for (const voice of voices) assert.ok(game.MATERIAL[voice] && game.WEIGHT[voice] && game.sfx.has(`voice.${voice}`), voice)
  for (const school of ['fire', 'ice', 'lightning', 'holy', 'shadow', 'arcane', 'nature']) {
    for (const part of ['cast', 'fly', 'hit']) assert.ok(game.sfx.has(`${part}.${school}`), `${part}.${school}`)
  }
})

test('the bands of a blow: graze, blow, heavy, the last one', () => {
  assert.deepEqual([game.band(1), game.band(4), game.band(7), game.band(2, 2), game.band(4, 9)], [0, 1, 2, 3, 1])
})

test('a place off the screen or unknown never gives a pan that is not a number', () => {
  assert.deepEqual(game.heardAt(undefined, 3, 100, 100), {})
  const { pan, far } = game.heardAt(5000, -20, 1000, 800)
  assert.ok(pan <= 1 && far <= 1)
})

test('a strike sounds without a board, without a target and without a duration', () => {
  const rect = { left: 10, top: 10, width: 50, height: 70 }
  errors.length = 0
  for (const animation of [
    { startRect: rect, endRect: rect },
    { startRect: rect, endRect: rect, projectile: 'spark', damage: 3, targets: ['card:x'], attackerId: 'y' },
    { startRect: rect, endRect: rect, projectile: 'healglow', damage: -3, targets: [null] },
    { startRect: rect, endRect: rect, secondRect: rect, projectile: 'arrow', heroPowerEffect: 'double_shot', powerId: 'hero_archer', caster: 'player1', damage: 3, targets: ['card:x', 'hero:player2'] },
    { startRect: rect, endRect: rect, projectile: 'spark', heroPowerEffect: 'spell_curse', spellCardId: 'p2_044_1_2', caster: 'player1', targets: ['card:x'] },
  ]) alone(() => { game.strikeSounds.launch(animation); game.strikeSounds.impact(animation) })
  assert.deepEqual(errors, [])
})

test('the first touch brings only the interface and the heart of the battle, the rest when asked, each once', () => {
  const groupOf = (url) => manifest.families[url.slice(5).replace(/-\d+\.\w+$/, '')]?.group
  assert.deepEqual([...new Set(first.filter(url => !url.endsWith('.json')).map(groupOf))].sort(), ['battle', 'ui'])
  assert.equal(new Set(fetched).size, fetched.length)
})

test('the manifest is the one of the recipes: every event covered, the frequent ones with at least three takes', () => {
  assert.deepEqual(Object.keys(manifest.events), Object.keys(game.RECIPES), 'run npm run sounds')
  for (const [event, recipe] of Object.entries(game.RECIPES)) {
    const layers = new Set(game.CONTEXTS.flatMap(about => recipe(about).map(({ take }) => take)))
    assert.deepEqual([...layers].sort(), [...manifest.events[event]].sort(), event)
    for (const take of layers) assert.ok(manifest.families[take], `${event}: ${take}`)
  }
  for (const [name, { files }] of Object.entries(manifest.families)) {
    if (!['bottle', 'arcane-swell', 'door'].includes(name)) assert.ok(files.length >= 3, name)
  }
})

test('every file has its two formats and its origin in LICENSES.md, from the allowed packs, within 3.5 MB', () => {
  const licences = readFileSync(new URL('LICENSES.md', folder), 'utf8')
  const rows = [...licences.matchAll(/^\| ([a-z-]+-\d\d) \| ([^|]+) \| ([^|]+) \| (\S+) \| CC0 1\.0 \| ([^|]+) \|(?: [^|]+ \|)?$/gm)] // (those of who falls also say what was done to them)
  const listed = new Set(rows.map(row => row[1]))
  const files = readdirSync(folder).filter(file => /\.(ogg|mp3)$/.test(file))
  assert.deepEqual(new Set(files.map(file => file.slice(0, -4))), listed)
  assert.equal(files.length, listed.size * 2)
  assert.deepEqual(new Set(Object.values(manifest.families).flatMap(family => family.files)), listed)
  // Each page was opened and says CC0: another pack is added here only after that
  const CRIES = ['death-sounds-0', 'pain-sounds-by-emopreben', 'female-hurt-grunts-groans', '80-cc0-creature-sfx', '80-cc0-creture-sfx-2', 'man-hurt-sounds', 'female-rpg-voice-starter-pack', 'voice-clip-pack-male-adventurer-rpg', 'undead-moans', 'zombies-sound-pack', 'big-scary-troll-sounds', 'goblins-sound-pack', '100-cc0-metal-and-wood-sfx', '75-cc0-breaking-falling-hit-sfx'].map(name => `https://opengameart.org/content/${name}`)
  for (const row of rows) if (/^(grunt|creak-(iron|stone))-/.test(row[1])) assert.ok(CRIES.includes(row[4]), row[4]); else assert.match(row[4], /^https:\/\/(kenney\.nl\/assets\/(rpg-audio|impact-sounds|interface-sounds|ui-audio)|opengameart\.org\/content\/(rpg-sound-pack|80-cc0-rpg-sfx))$/)
  const size = files.reduce((sum, file) => sum + statSync(new URL(file, folder)).size, 0)
  assert.ok(size <= 3.5e6, `${size} bytes`) // (half a MB of it, the grunts: each match only fetches those of its own units)
})

test('every named spell has a sound of its own, unlike any other', () => {
  // The rows of the two catalogs, in the order they are written: twenty-five spells in the light one, twenty-four in the other
  const source = readFileSync(new URL('../src/utils/cards.js', import.meta.url), 'utf8')
  const numbers = [...source.matchAll(/^ *\[(\d+), 'SPELL'/gm)].map(m => m[1].padStart(3, '0'))
  const spells = new Set(numbers.map((n, i) => `p${i < numbers.length / 2 ? 1 : 2}_${n}`))
  assert.equal(spells.size, 49)
  const seen = new Set()
  for (const id of spells) {
    const recipe = game.RECIPES[`spell.${id}`]
    assert.ok(recipe, id)
    seen.add(JSON.stringify(recipe({})))
  }
  assert.equal(seen.size, 49)
})

test('the same event told twice at once is heard once', () => {
  const real = performance.now.bind(performance)
  const now = real() + 1e9
  context.currentTime += 600
  performance.now = () => now
  try {
    started.length = 0
    game.playSfx('heal')
    const once = started.length
    game.playSfx('heal')
    assert.ok(once > 0)
    assert.equal(started.length, once)
  } finally { performance.now = real }
})

test('the music steps back quickly and returns slowly, and a short duck never cuts a long one', () => {
  const long = { at: 0, ms: 3000, level: 0.25 }, short = { at: 0.1, ms: 200, level: 0.5 }
  assert.equal(game.duckLevel([long], 0), 1)
  assert.ok(Math.abs(game.duckLevel([long], 1) - 0.25) < 1e-9)
  assert.ok(Math.abs(game.duckLevel([long, short], 2) - 0.25) < 1e-9)
  assert.ok(game.duckLevel([long], 3.35) > 0.25 && game.duckLevel([long], 3.35) < 1)
  assert.equal(game.duckLevel([long, short], 5), 1)
})
