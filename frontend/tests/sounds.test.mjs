// The sounds of the match, on an AudioContext made of cardboard: it counts what is asked of it and
// refuses what a real one would (a value that is not a number, a ramp to zero).
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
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
  async decodeAudioData() { return this.createBuffer(1, 8000, 8000) }
}

const listeners = {}
globalThis.window = Object.assign(globalThis.window || {}, { AudioContext: Context, addEventListener: (name, fn) => { listeners[name] = fn }, innerWidth: 1000, innerHeight: 800 })
globalThis.document ||= { addEventListener() {}, querySelector: () => null }
globalThis.fetch = async () => ({ arrayBuffer: async () => new ArrayBuffer(8) })
const errors = []
const { error } = console
console.error = (...args) => { errors.push(args.map(String).join(' ')); error(...args) }

const game = await load(`
  export { sfx, installInterfaceSounds } from './utils/sfx.js'
  export { strikeSounds } from './hooks/useMatchSounds.js'
  export * from './utils/soundContext.js'
  export * as cards from './utils/cards.js'
`)
game.installInterfaceSounds()
listeners.pointerdown()
await new Promise(done => setTimeout(done, 20)) // the file is "decoded"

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
