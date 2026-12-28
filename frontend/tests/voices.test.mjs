// The heroes speak one at a time, and only at the five moments of a match (audio/voices.js, hooks/useMatchVoices.js).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { load } from './bundle.mjs'

globalThis.fetch = async () => ({ ok: true, json: async () => new Proxy({}, { get: (_, id) => (typeof id === 'string' && /\./.test(id) ? `${id}.mp3` : undefined) }) })
const { voices, sfx, BREATH } = await load(`
  export { voices, BREATH } from './audio/voices.js'
  export { sfx } from './utils/sfx.js'
`)
const LASTS = 60 // ms of each recording
const heard = [] // { what, from, to, cut }
sfx.line = async (url) => {
  const one = { what: url.match(/([A-Z]+\.\w+)\.\d/)[1], from: performance.now(), to: performance.now() + LASTS }
  heard.push(one)
  return { duration: LASTS / 1000, stop() { one.cut = true; one.to = Math.min(one.to, performance.now()) } }
}
const shown = []
voices.onLine(line => shown.push({ line, at: performance.now() }))
const sleep = (ms) => new Promise(done => setTimeout(done, ms))
const quiet = async (n) => { for (let i = 0; i < 200 && heard.length < n; i++) await sleep(25) }
const fresh = () => { heard.length = 0; shown.length = 0 }

test('two heroes who speak at once are heard one after the other, with a breath between', async () => {
  fresh()
  voices.say({ speaker: 'MAGE', trigger: 'pass', at: 'hero:player1', seed: '1' })
  voices.say({ speaker: 'WARRIOR', trigger: 'turn', at: 'hero:player2', seed: '1' })
  await quiet(2)
  assert.deepEqual(heard.map(h => h.what), ['MAGE.pass', 'WARRIOR.turn'])
  assert.ok(heard[1].from - heard[0].to >= BREATH, `${heard[1].from - heard[0].to} ms`)
  // and the first balloon has gone by its own time when the second comes
  assert.ok(shown[1].at - shown[0].at >= shown[0].line.ms)
  await sleep(1300)
})

test('what a turn could not say in its time is not said, and never piles up', async () => {
  fresh()
  voices.say({ speaker: 'MAGE', trigger: 'pass', at: 'hero:player1', seed: '2', fresh: 6000 })
  voices.say({ speaker: 'ARCHER', trigger: 'turn', at: 'hero:player2', seed: '2', fresh: 6000 })
  voices.forgetTurns() // the turn is over already
  voices.say({ speaker: 'ARCHER', trigger: 'pass', at: 'hero:player2', seed: '3', fresh: 10 }) // too late when its place comes
  voices.say({ speaker: 'MAGE', trigger: 'turn', at: 'hero:player1', seed: '3', fresh: 6000 })
  await quiet(2)
  assert.deepEqual(heard.map(h => h.what), ['MAGE.pass', 'MAGE.turn'])
  await sleep(1300)
})

test('the end of the match lets go of who was speaking, and its own lines follow in order', async () => {
  fresh()
  voices.say({ speaker: 'MAGE', trigger: 'turn', at: 'hero:player1', seed: '4' })
  await quiet(1)
  voices.say({ speaker: 'ARCHER', trigger: 'pass', at: 'hero:player2', seed: '4' })
  voices.hush()
  voices.say({ speaker: 'ARCHER', trigger: 'death', at: 'hero:player2', seed: '5' })
  voices.say({ speaker: 'MAGE', trigger: 'victory', at: 'hero:player1', seed: '5' })
  await quiet(3)
  assert.deepEqual(heard.map(h => h.what), ['MAGE.turn', 'ARCHER.death', 'MAGE.victory'])
  assert.ok(heard[0].cut && heard[1].from >= heard[0].to)
  assert.equal(shown[1].line, null, 'the balloon of who was let go goes with the voice')
  await sleep(1300)
})

test('a card, or a moment that is not one of the five, says nothing', async () => {
  fresh()
  voices.say({ speaker: 'p1_001', trigger: 'turn', at: 'card:p1_001' })
  voices.say({ speaker: 'MAGE', trigger: 'power', at: 'hero:player1' })
  voices.say({ speaker: null, trigger: 'turn' })
  await sleep(80)
  assert.equal(heard.length + shown.length, 0)
  const hook = readFileSync(new URL('../src/hooks/useMatchVoices.js', import.meta.url), 'utf8')
  const moments = new Set([...hook.matchAll(/say\([^,()]+, '(\w+)'/g)].map(m => m[1]))
  assert.deepEqual([...moments].sort(), ['death', 'pass', 'start', 'turn', 'victory'])
})
