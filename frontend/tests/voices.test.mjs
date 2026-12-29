// The heroes speak one at a time, and only at the five moments of a match (audio/voices.js, hooks/useMatchVoices.js).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { load } from './bundle.mjs'

globalThis.fetch = async () => ({ ok: true, json: async () => new Proxy({}, { get: (_, id) => (typeof id === 'string' && /\./.test(id) ? `${id}.mp3` : undefined) }) })
const { voices, sfx, BREATH, speakersOf, seedOf, STORY_LINES, HERO_LINES, HERO_MOMENTS, HEROES, STORY, castOf, VOICE_MANIFEST, CHAPTERS } = await load(`
  export { voices, BREATH } from './audio/voices.js'
  export { sfx } from './utils/sfx.js'
  export { speakersOf, seedOf } from './audio/speakers.js'
  export { STORY_LINES } from './audio/lines/story.js'
  export { HERO_LINES, HERO_MOMENTS } from './audio/lines/heroes.js'
  export { HEROES, STORY, castOf } from './audio/casting.js'
  export { VOICE_MANIFEST } from './audio/voiceManifest.js'
  export { CHAPTERS } from './utils/story.js'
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

test('who is thrown to the floor grunts, with no balloon, never over a line, and a line waits for the grunt', async () => {
  fresh()
  voices.seat({ player1: 'MAGE', player2: null })
  voices.grunt('player2') // a rival with no voice
  await voices.grunt('player1')
  assert.deepEqual(heard.map(h => h.what), ['MAGE.fall'])
  assert.equal(shown.length, 0)
  fresh()
  const grunt = voices.grunt('player1')
  voices.say({ speaker: 'MAGE', trigger: 'turn', at: 'hero:player1', seed: '7' })
  await grunt
  await quiet(2)
  assert.deepEqual(heard.map(h => h.what), ['MAGE.fall', 'MAGE.turn'])
  assert.ok(heard[1].from >= heard[0].to - 2, 'the line begins over the grunt')
  await voices.grunt('player1') // the turn is being said
  assert.equal(heard.length, 2)
  await sleep(1400)
  voices.seat({})
  await voices.grunt('player1')
  assert.equal(heard.length, 2)
})

test('in the Story John and the rival of the chapter speak, and elsewhere the heroes', () => {
  const sides = { player1: { hero: 'MAGE' }, player2: { hero: null } }
  const met = []
  for (let level = 1; level <= CHAPTERS; level++) {
    const { player1, player2 } = speakersOf({ ...sides, challenge: { level, story: true } })
    assert.equal(player1, 'JOHN', 'whoever lent him the power')
    met.push(player2)
  }
  assert.deepEqual(['JOHN', ...met].sort(), Object.keys(STORY_LINES).sort(), 'one with lines in each chapter, and none left over')
  assert.deepEqual(speakersOf({ ...sides, challenge: { level: 3, story: false } }), { player1: 'MAGE', player2: null })
  assert.deepEqual(speakersOf({ player1: { hero: 'MAGE' }, player2: { hero: 'ARCHER' }, challenge: null }), { player1: 'MAGE', player2: 'ARCHER' })
})

test('John does not open, or end, every chapter with the same words', () => {
  for (const [moment, turnCount] of [['start', 1], ['death', 9], ['victory', 9]]) {
    const said = new Set()
    for (let level = 1; level <= CHAPTERS; level++) said.add(voices.chooseTake('JOHN', moment, 'pt', seedOf({ turnCount, challenge: { level, story: true } }, moment)).n)
    assert.ok(said.size >= 2, `${moment}: ${[...said]}`)
  }
  assert.equal(seedOf({ turnCount: 4, challenge: null }, 'turn'), '4|turn', 'online both players choose the same')
})

test('everyone of the Story has the five moments, words of their own and a voice of their own', () => {
  for (const [who, lines] of Object.entries(STORY_LINES)) {
    assert.deepEqual(Object.keys(lines).sort(), [...HERO_MOMENTS].sort(), who)
    // Never fewer than two takes, or the same one would come twice in a row
    for (const [moment, takes] of Object.entries(lines)) assert.ok(takes.length >= (moment === 'turn' || moment === 'pass' ? 4 : 2), `${who} ${moment}`)
  }
  const everyone = { ...HERO_LINES, ...STORY_LINES }
  for (const lang of [0, 1]) {
    const texts = Object.values(everyone).flatMap(Object.values).flat().map(take => take[lang])
    assert.equal(new Set(texts).size, texts.length, `said twice: ${texts.filter((text, i) => texts.indexOf(text) !== i)}`)
  }
  assert.deepEqual(Object.keys(STORY).sort(), Object.keys(STORY_LINES).sort())
  for (const lang of ['pt', 'en']) {
    const sounds = [...Object.keys(HEROES), ...Object.keys(STORY)].map(who => { const cast = castOf(who); return `${cast[lang]}|${cast.pitch}|${cast.echo}` })
    assert.equal(new Set(sounds).size, sounds.length, `two with the same voice in ${lang}`)
  }
})

test('every line has its recording, in both languages', () => {
  const recorded = Object.fromEntries(['pt', 'en'].map(lang => [lang, JSON.parse(readFileSync(new URL(`../public/voices/${lang}/index.json`, import.meta.url), 'utf8'))]))
  assert.deepEqual(VOICE_MANIFEST.filter(line => !recorded[line.lang][line.id]).map(line => `${line.lang}:${line.id}`), [])
})
