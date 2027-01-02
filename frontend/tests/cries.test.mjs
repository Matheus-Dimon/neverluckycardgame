// What is heard when units fall (audio/cries.js, hooks/useMatchSounds.js): who each one is, never a pan, and never a choir.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { load } from './bundle.mjs'
import { throatsOf } from '../scripts/sound/throats.mjs'

globalThis.window = Object.assign(globalThis.window || {}, { innerWidth: 1000, innerHeight: 800 })
globalThis.document ||= { querySelector: () => null, addEventListener() {} }
globalThis.CSS ||= { escape: String }
globalThis.fetch = async () => ({ ok: false })
const {
  CARD_OPTIONS, EVERY_CARD, TOKENS, ROSTER, THROATS, RECIPES, CONTEXTS, CUES, KINDS, TAKES, MOST, APART, cryOf, criesOf, voices, sfx, soundChange, deathOf, noteArea,
} = await load(`
  export { CARD_OPTIONS, EVERY_CARD, TOKENS } from './utils/cards.js'
  export { ROSTER } from './holograms/model/roster.js'
  export { THROATS } from './audio/throats.js'
  export * from './audio/cries.js'
  export { voices } from './audio/voices.js'
  export { sfx } from './utils/sfx.js'
  export { RECIPES, CONTEXTS } from './utils/sfxRecipes.js'
  export { soundChange } from './hooks/useMatchSounds.js'
  export { deathOf, noteArea } from './choreography/causes.js'
  export { CUES } from './choreography/cues/index.js'
`)
const UNITS = [...EVERY_CARD, TOKENS.P1, TOKENS.P2].filter(card => card.kind !== 'spell')
const folder = new URL('../public/sfx/', import.meta.url)
const manifest = JSON.parse(readFileSync(new URL('manifest.json', folder), 'utf8'))
let copies = 0
const unit = (id, more = {}) => ({ ...UNITS.find(card => card.id === id), id: `${id}_${++copies}`, turnPlayed: 0, ...more })

/** The match before and after: these units, of either side, are gone from the field. */
const side = (units = []) => ({ hp: 30, armor: 0, hand: [], usedHeroPowers: [], field: { melee: units, ranged: [] } })
const table = (units) => ({ player1: side(units.filter(one => one.id.startsWith('p1'))), player2: side(units.filter(one => one.id.startsWith('p2'))), turn: 1, gameId: 'g' })
/** What is asked of the sound when they fall together: [{ name, delay (ms), … }]. */
let later = 0 // each fall in a moment of its own, as if the ones before had long ended
function fallOf(...units) {
  const played = [], { play } = sfx, real = performance.now.bind(performance)
  performance.now = () => real() + (later += 20000)
  const now = performance.now()
  performance.now = () => now
  sfx.play = (name, options = {}) => { played.push({ name, ...options, delay: (options.delay || 0) * 1000 }); return true }
  try { soundChange(table(units), table([])) } finally { sfx.play = play; performance.now = real }
  return played
}
const grunts = (played) => played.filter(({ name }) => name.startsWith('grunt.'))

test('every unit of the game falls with something of its own kind: nobody is left out, and no recording is spare', () => {
  assert.deepEqual(THROATS, throatsOf(ROSTER), 'run npm run sounds -- --events')
  const used = new Set()
  for (const card of UNITS) {
    assert.ok(THROATS[card.id], `${card.name}: no figure says who it is`)
    // A new class would be heard as a warrior: it needs a grunt of its own (audio/cries.js)
    assert.ok(['Guerreiro', 'Arqueiro', 'Clérigo'].includes(card.type?.name), `${card.name}: ${card.type?.name}`)
    const { kind, name } = cryOf(card)
    assert.ok(KINDS.includes(kind) && RECIPES[name], `${card.name}: ${kind}, ${name}`)
    used.add(name)
    const [family, ...others] = manifest.events[name]
    assert.equal(others.length, 0, name)
    const { files, group } = manifest.families[family]
    assert.equal(group, 'cry') // (never brought all together: sfx.loadEvents)
    assert.equal(files.length, TAKES, family)
    for (const file of files) for (const kind of ['ogg', 'mp3']) assert.ok(existsSync(new URL(`${file}.${kind}`, folder)), file)
  }
  assert.deepEqual([...used].sort(), Object.keys(RECIPES).filter(name => /^(grunt|creak)\./.test(name)).sort())
  // One the game does not know (an older build) still falls with a grunt that exists
  for (const card of [{ id: 'p1_999' }, { id: 'x', voice: 'rock' }, { id: 'y', voice: 'dragon', type: { name: '?' } }, {}]) assert.ok(RECIPES[cryOf(card).name], JSON.stringify(card))
})

test('stone and bronze have no voice: they only creak, and nobody else does', () => {
  const golems = UNITS.filter(card => cryOf(card).kind === 'construct')
  assert.deepEqual(golems.map(card => card.id).sort(), ['p1_024', 'p2_021', 'p2_024'])
  for (const card of UNITS) {
    const { voice, name } = cryOf(card), golem = golems.includes(card)
    assert.equal(voice, !golem, card.name)
    assert.match(name, golem ? /^creak\./ : /^grunt\./)
    assert.equal(!!ROSTER[card.id].beast && /golem/.test(ROSTER[card.id].beast) || ROSTER[card.id].skin === 'stone', golem, card.name)
  }
  const [heard] = fallOf(unit('p1_024'))
  assert.equal(heard.name, 'creak.iron')
})

test('who is a woman on the card falls with the voice of one', () => {
  // These are one word for a man and a woman: only the figure tells
  const either = /^(Sentinela|Guarda|Lâmina|Recruta|Escriba|Druida|Abominação|Corista|Vidente|Vigia|Flautista|Hipnotista)/
  for (const card of UNITS) {
    const throat = THROATS[card.id]
    if (!/man$/.test(throat) || either.test(card.name)) continue
    const woman = /^\S*[aã](?=\s|$)|^(Madre|Alta)\s/.test(card.name)
    assert.equal(/woman$/.test(throat), woman, `${card.name}: the figure is a ${throat} (she: true in roster.js says so when its build does not)`)
  }
  assert.equal(cryOf(UNITS.find(card => card.id === 'p1_033')).name, 'grunt.cleric.woman') // Corista da Capela
  assert.equal(cryOf(UNITS.find(card => card.id === 'p1_051')).name, 'grunt.warrior') // Guarda do Portão
})

test('the sound of the material is only a body falling: nothing in it creaks, tolls or rings', () => {
  const RINGS = ['creak', 'toll', 'chime', 'hit-metal', 'wood-break', 'metal-lock', 'coin', 'sparkle', 'hit-crystal']
  for (const event of ['death', 'deathLegendary']) {
    for (const about of [...CONTEXTS, ...UNITS.map(({ voice }) => ({ material: voice }))]) {
      for (const { take } of RECIPES[event](about)) assert.ok(!RINGS.includes(take), `${event}: ${take}`)
    }
  }
  // Nor does the last blow on a plate ring on under it
  for (const { take, cut } of RECIPES.meleeHit({ material: 'armor', power: 3 })) if (take === 'hit-metal') assert.ok(cut <= 0.15)
  for (const card of UNITS) for (const { name } of fallOf(unit(card.id))) assert.ok(!/^(fall|comic\.(clatter|squeak))/.test(name) && !['powerDestroy', 'powerRevive'].includes(name), `${card.name}: ${name}`)
})

test('the grunt and the body follow the death that is seen, and change nothing of it', () => {
  for (const id of ['p1_010', 'p1_053', 'p2_009', 'p2_027', 'p1_024']) {
    const one = unit(id), played = fallOf(one)
    const { cue, wait, stays, down } = deathOf(one.id)
    assert.equal(stays, wait + CUES[cue].totalMs, id) // the card stays what its score lasts, as ever
    const cry = played.find(({ name }) => /^(grunt|creak)\./.test(name)), body = played.find(({ name }) => /^death/.test(name))
    assert.ok(cry.delay >= wait && cry.delay <= wait + 150, `${id}: ${cry.delay} ms`)
    assert.ok(Math.abs(body.delay - wait - down) < 1 && body.delay <= stays, `${id}: ${body.delay} ms`)
  }
  // One that an area spell kills falls when the spell lands, not when the board changes
  noteArea('ice', 700)
  const one = unit('p1_001')
  const { wait } = deathOf(one.id)
  assert.ok(wait > 600)
  assert.ok(fallOf(one).length)
})

test('many who fall at once are not a choir', () => {
  const all = ['p1_010', 'p1_053', 'p1_050', 'p1_051', 'p1_017', 'p1_t01', 'p2_006', 'p2_027', 'p2_052', 'p2_031'].map(id => unit(id))
  const heard = criesOf(all.map(unit => ({ unit, wait: 0, far: 0 })), 1e6)
  assert.equal(heard.length, MOST)
  assert.ok(Math.abs(heard[0].wait - heard[1].wait) >= APART)
  assert.equal(heard[0].unit.id, all[7].id) // the legendary king before anybody
  // While they are heard nobody else is, whatever falls next; once they are over, yes
  assert.equal(criesOf([{ unit: unit('p1_001') }], 1e6 + 100).length, 0)
  assert.equal(criesOf([{ unit: unit('p1_001') }], 1e6 + 5000).length, 1)
  // As strong, the nearest
  const near = unit('p1_010'), far = unit('p1_010')
  assert.equal(criesOf([{ unit: far, far: 0.6 }, { unit: near, far: 0.1 }], 2e6)[0].unit.id, near.id)
  // In the match: one or two grunts, and the others only fall
  const played = fallOf(...all.slice(0, 6))
  assert.equal(grunts(played).length, MOST)
  const bodies = played.filter(({ name }) => name === 'death').map(({ delay }) => delay)
  assert.equal(bodies.length, 4)
  bodies.sort((a, b) => a - b).forEach((at, i) => assert.ok(!i || at - bodies[i - 1] >= 89, `${bodies}`))
})

test('never the same recording twice at once, and nothing of it left to chance', () => {
  for (let i = 0; i < 40; i++) {
    const heard = criesOf([{ unit: unit('p1_010') }, { unit: unit('p1_001') }], 3e6 + i * 5000)
    assert.equal(heard.length, 2)
    assert.equal(heard[0].name, heard[1].name)
    assert.notEqual(heard[0].take, heard[1].take)
    for (const { take, pitch } of heard) assert.ok(take >= 0 && take < TAKES && pitch >= 0.96 && pitch <= 1.04)
  }
  // The same unit is as high each time, and two of a kind are not two of the same
  const pitchOf = (id, at) => criesOf([{ unit: { ...UNITS[0], id } }], at)[0].pitch
  assert.equal(pitchOf('p1_001_a', 4e6), pitchOf('p1_001_a', 4.1e6))
  assert.notEqual(pitchOf('p1_001_a', 4.2e6), pitchOf('p1_001_b', 4.3e6))
  const { random } = Math
  Math.random = () => { throw new Error('chance') }
  try { criesOf([{ unit: unit('p1_010') }], 5e6); cryOf(unit('p1_010')) } finally { Math.random = random }
})

test('nobody cries out over a hero who is speaking; what has no throat still creaks, and the bodies still fall', () => {
  const { speaking } = voices
  voices.speaking = () => true
  try {
    const played = fallOf(unit('p1_010'), unit('p2_024'))
    assert.deepEqual(grunts(played), [])
    assert.ok(played.some(({ name }) => name === 'creak.stone'))
    assert.equal(played.filter(({ name }) => /^death(Legendary)?$/.test(name)).length, 2, played.map(({ name }) => name).join())
  } finally { voices.speaking = speaking }
  assert.equal(grunts(fallOf(unit('p1_010'))).length, 1)
})

test('the match can ask for the grunts of who is on the field, and no name of the sound is written twice', () => {
  // (a second `ready`, from another branch, once took the place of the one that fetches them, and the match did not open)
  assert.doesNotThrow(() => sfx.loadEvents('grunt.warrior', 'creak.stone', 'nobody'))
  const source = readFileSync(new URL('../src/utils/sfx.js', import.meta.url), 'utf8').split('export const sfx = {')[1]
  const names = [...source.matchAll(/^  (?:async |get )?(\w+)(?:\(|:|,$)/gm)].map(m => m[1])
  assert.ok(names.length > 8)
  assert.deepEqual(names.filter((name, i) => names.indexOf(name) !== i), [])
})
