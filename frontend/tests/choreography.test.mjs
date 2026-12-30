import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { load } from './bundle.mjs'

const { CUES, problemsOf, problemsOfAll, resolveMove, deathCueOf, reducer, VOICE_MANIFEST, LICENSES, LANGUAGES, HERO_LINES, STORY_LINES, longestFor } = await load(`
  export { CUES } from './choreography/cues/index.js'
  export { problemsOf, problemsOfAll } from './choreography/schema.js'
  export { resolveMove } from './choreography/resolver.js'
  export { deathCueOf } from './choreography/causes.js'
  export { reducer } from './context/GameContext.jsx'
  export { VOICE_MANIFEST, LICENSES, LANGUAGES, longestFor } from './audio/voiceManifest.js'
  export { HERO_LINES } from './audio/lines/heroes.js'
  export { STORY_LINES } from './audio/lines/story.js'
`)

const source = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8')

test('every score is sound', () => {
  assert.ok(Object.keys(CUES).length > 10)
  assert.deepEqual(problemsOfAll(CUES), [])
})

test('the schema refuses a broken score', () => {
  assert.ok(problemsOf({ id: 'attack.x', impactMs: 500, totalMs: 300, tracks: {} }).length > 0)
  assert.ok(problemsOf({ id: 'attack.x', impactMs: 100, totalMs: 300, tracks: { card: [{ at: 250, dur: 100, op: 'lunge' }] } }).length > 0)
  assert.ok(problemsOf({ id: 'attack.x', impactMs: 100, totalMs: 300, tracks: { screen: [] } }).length > 0)
  assert.deepEqual(problemsOf({ id: 'attack.x', impactMs: 100, totalMs: 300, tracks: { card: [{ at: 0, dur: 300, op: 'lunge' }] } }), [])
})

test('each move finds its score, and the plain one when nothing more specific exists', () => {
  assert.equal(resolveMove({}), 'attack.melee')
  assert.equal(resolveMove({ holo: { kind: 'melee' } }), 'attack.melee-holo')
  assert.equal(resolveMove({ projectile: 'arrow' }), 'attack.shot-arrow')
  assert.equal(resolveMove({ projectile: 'nothing-like-it' }), 'attack.shot-spark')
  assert.equal(resolveMove({ projectile: 'healglow' }), 'heal.unit')
  assert.equal(resolveMove({ heroPowerEffect: 'strike' }), 'power.headbutt')
  assert.equal(resolveMove({ heroPowerEffect: 'double_shot' }), 'power.bow')
  assert.equal(resolveMove({ heroPowerEffect: 'damage', heroCast: { school: 'fire' } }), 'power.holo')
})

test('the cards of cost 1 strike in their own way, and the magic by its school', () => {
  assert.equal(resolveMove({ attackerId: 'p1_001_a' }), 'attack.crush')
  assert.equal(resolveMove({ attackerId: 'p2_001_a' }), 'attack.slash')
  assert.equal(resolveMove({ attackerId: 'p2_031_a' }), 'attack.thrust')
  assert.equal(resolveMove({ attackerId: 'p2_001_a', holo: { kind: 'melee', attackerId: 'p2_001_a' } }), 'attack.slash-holo')
  assert.equal(resolveMove({ attackerId: 'p1_002_a', projectile: 'stone' }), 'attack.shot-sling')
  assert.equal(resolveMove({ attackerId: 'p2_002_a', projectile: 'spark' }), 'attack.shot-venom')
  assert.equal(resolveMove({ attackerId: 'p1_031_a', holo: { kind: 'ranged', attackerId: 'p1_031_a' } }), 'attack.shot-mist')
  // Every unit has its archetype: by its voice, else its weapon; and the blow that kills is shown so
  assert.equal(resolveMove({ attackerId: 'p2_034_a' }), 'attack.claw') // Lobisomem Uivante
  assert.equal(resolveMove({ attackerId: 'p2_019_a' }), 'attack.shadow') // General da Lápide
  assert.equal(resolveMove({ attackerId: 'p1_013_a', damage: 3 }), 'attack.slash')
  assert.equal(resolveMove({ attackerId: 'p2_001_a', lethal: true }), 'attack.slash-lethal')
  assert.equal(resolveMove({ attackerId: 'p2_034_a', holo: { kind: 'melee', attackerId: 'p2_034_a' } }), 'attack.claw-holo')
  // Spells: short up to 3 mana, normal above
  assert.equal(resolveMove({ heroPowerEffect: 'damage', spellCardId: 'p1_045_x' }), 'spell.card-p1-045') // (a spell with a target has a score of its own)
  assert.equal(resolveMove({ heroPowerEffect: 'damage', spellCardId: 'p2_046_x' }), 'spell.ice.normal')
  // The powers by school; the headbutt and the bow keep their own
  assert.equal(resolveMove({ heroPowerEffect: 'damage', powerId: 'hero_mage_frost' }), 'power.ice')
  assert.equal(resolveMove({ heroPowerEffect: 'damage', powerId: 'hero_mage_meteor' }), 'power.fire')
  assert.equal(resolveMove({ heroPowerEffect: 'strike', powerId: 'hero_warrior' }), 'power.headbutt')
  assert.equal(resolveMove({ heroPowerEffect: 'double_shot', powerId: 'hero_archer' }), 'power.bow')
})

test('a death is of what killed it, a legendary keeps its own', () => {
  assert.equal(deathCueOf({ id: 'p1_010' }, { school: 'ice' }), 'death.ice')
  assert.equal(deathCueOf({ id: 'p1_010' }, { school: 'fire' }), 'death.fire')
  assert.equal(deathCueOf({ id: 'p1_010' }, { heavy: true }), 'death.thrown')
  assert.equal(deathCueOf({ id: 'p1_024' }, { school: 'ice' }), 'death.ice')
  assert.equal(deathCueOf({ id: 'p1_024' }, {}), 'death.machine')
  assert.equal(deathCueOf({ id: 'p1_040', rarity: 'Legendary' }, { school: 'ice' }), 'death.legendary')
  assert.equal(deathCueOf({ id: 'p1_010' }, { school: 'shadow' }), 'death.melt')
  assert.equal(deathCueOf({ id: 'p1_010' }, {}), 'death.stone')
  assert.equal(deathCueOf({ id: 'p2_010', voice: 'undead' }, {}), 'death.melt')
})

test('every op a score names is drawn by some track', () => {
  const ops = ['card', 'legacy', 'fx', 'camera', 'sound', 'death'].map(name => source(`choreography/ops/${name}.js`)).join('\n')
  const missing = new Set()
  for (const cue of Object.values(CUES)) {
    for (const entries of Object.values(cue.tracks)) {
      for (const { op } of entries) {
        const school = op.match(/^spell\.([a-z]+)\.(gather|climax|residue)$/)
        if (school) { if (!new RegExp(`\\b${school[1]}: \\{`).test(ops)) missing.add(op); continue }
        if (!ops.includes(`'${op}'`) && !new RegExp(`\\b${op.replace('legacy.', '')}\\b\\s*[,:}]`).test(ops)) missing.add(op)
      }
    }
  }
  assert.deepEqual([...missing], [])
})

test('every line has its Portuguese and its English, of 2 to 7 words, and a license', () => {
  const groups = [...Object.values(HERO_LINES), ...Object.values(STORY_LINES)].flatMap(Object.values)
  for (const takes of groups) for (const take of takes) {
    assert.equal(take.length, 2, JSON.stringify(take))
    for (const text of take) {
      const words = text.split(/\s+/).filter(word => /\p{L}/u.test(word)).length
      assert.ok(words >= 2 && words <= 7, text)
    }
  }
  // The announcer belongs to the menu (audio/welcome.js): one line, and none for a moment of the match
  const [announcer, inMatch] = [true, false].map(yes => VOICE_MANIFEST.filter(line => (line.speaker === 'NARRATOR') === yes))
  assert.ok(inMatch.every(line => HERO_LINES[line.speaker] || STORY_LINES[line.speaker]), 'only the heroes and the people of the Story speak')
  assert.deepEqual([...new Set(announcer.map(line => line.trigger))], ['welcome'])
  // The heroes speak at five moments and at no other; the turns, heard the most, have more to say
  for (const [speaker, lines] of Object.entries(HERO_LINES)) {
    assert.deepEqual(Object.keys(lines).sort(), ['death', 'pass', 'start', 'turn', 'victory'], speaker)
    for (const [moment, takes] of Object.entries(lines)) assert.equal(takes.length, moment === 'turn' || moment === 'pass' ? 5 : 3, `${speaker} ${moment}`)
  }
  assert.ok(Object.values(CUES).every(cue => !cue.tracks.voice), 'nobody speaks in a move')
  assert.deepEqual(LANGUAGES, ['pt', 'en'])
  const ids = new Set(VOICE_MANIFEST.map(line => `${line.lang}:${line.id}`))
  for (const line of VOICE_MANIFEST) {
    assert.ok(LICENSES.includes(line.license), `${line.id}: no license`)
    assert.ok(ids.has(`${line.lang === 'pt' ? 'en' : 'pt'}:${line.id}`), `${line.id}: only in ${line.lang}`)
    assert.ok(longestFor(line.speaker, line.trigger) > 0, line.id)
  }
})

// The pictures never decide anything: a match with them and one without end the same
test('a match with and without its animations ends in the same state', () => {
  const unit = (id, lane, attack, defense) => ({ id, name: id, attack, defense, effects: [], canAttack: true, mana: 1, type: { lane, name: lane === 'melee' ? 'Guerreiro' : 'Arqueiro' } })
  const field = (list) => ({ melee: list.filter(u => u.type.lane === 'melee'), ranged: list.filter(u => u.type.lane === 'ranged') })
  const start = reducer(undefined, { type: '@@test' })
  const side = (list) => ({ hp: 30, armor: 0, mana: 10, maxMana: 10, hand: [], field: field(list), graveyard: [], heroPowers: [], passiveSkills: [] })
  const begin = { ...start, gamePhase: 'PLAYING', turn: 1, turnCount: 5, challenge: { level: 5 },
    player1: { ...start.player1, ...side([unit('p1_001_a', 'melee', 3, 4), unit('p1_002_a', 'ranged', 2, 2), unit('p2_031_c', 'melee', 4, 3)]) },
    player2: { ...start.player2, ...side([unit('p2_001_b', 'melee', 2, 3), unit('p2_002_b', 'ranged', 1, 2)]) } }
  const moves = [
    { type: 'APPLY_ATTACK_DAMAGE', payload: { attackerId: 'p1_001_a', targetId: 'p2_001_b', targetIsHero: false, damage: 3, playerKey: 'player1' } },
    { type: 'APPLY_ATTACK_DAMAGE', payload: { attackerId: 'p2_031_c', targetId: 'p2_002_b', targetIsHero: false, damage: 4, playerKey: 'player1' } },
    { type: 'APPLY_ATTACK_DAMAGE', payload: { attackerId: 'p1_002_a', targetId: null, targetIsHero: true, damage: 2, playerKey: 'player1' } },
  ]
  const plain = moves.reduce(reducer, begin)
  const shown = moves.reduce((state, move) => {
    const going = reducer(state, { type: 'INITIATE_ANIMATION', payload: { cue: resolveMove({ attackerId: move.payload.attackerId }), duration: 300, callbackAction: move } })
    return reducer(reducer(going, { type: 'END_ANIMATION' }), move)
  }, begin)
  // (when each entry of the log was written is of the clock, not of the match)
  const rules = (state) => ({ ...state, animation: null, gameLog: (state.gameLog || []).map(({ id, timestamp, time, ...entry }) => entry) })
  assert.deepEqual(rules(shown), rules(plain))
  assert.notDeepEqual(rules(plain).player2, begin.player2) // the moves did something
})

// The durations of a fight are written in the scores only (choreography/cues)
test('the moves take their durations from the scores', () => {
  const moves = source('utils/combatAnimation.js')
  const builders = moves.slice(moves.indexOf('export function attackAnimation'), moves.indexOf('export function opponentAnimation'))
  assert.ok(builders.length > 500 && !/duration:\s*\d/.test(builders), 'a move with a written duration')
  assert.match(moves, /duration: paramOf\('entry\.land', 'settle'\)/)
  for (const name of ['LAUNCH', 'CAST_MS', 'duration: 300', 'duration: 720', 'duration: 800', 'duration: 1000']) assert.ok(!moves.includes(name), name)
  const layer = source('components/AnimationLayer.jsx')
  assert.ok(!/setTimeout|\b\d{3,}\b/.test(layer), 'AnimationLayer keeps a time of its own')
  const board = source('hooks/useBoardFX.js')
  for (const name of ['CRUMBLE_AT = 0', 'LANDING = 0', 'SPELL_DAMAGE_RANGED: 0.']) assert.ok(!board.includes(name), name)
})

test('the studio is only in its own build', () => {
  assert.match(source('studio/flag.js'), /import\.meta\.env\.MODE === 'studio'/)
  assert.match(source('main.jsx'), /if \(STUDIO\) import\('\.\/studio\/mount\.jsx'\)/)
})

test('the device is judged by what it says of itself, apart from the holograms', async () => {
  const { judge } = await load(`export { judge } from './choreography/device.js'`)
  const wide = { innerWidth: 1600, innerHeight: 900, matchMedia: () => ({ matches: false }) }
  const phone = { innerWidth: 390, innerHeight: 844, matchMedia: () => ({ matches: true }) }
  assert.equal(judge({ deviceMemory: 8, hardwareConcurrency: 8 }, wide), 0)
  assert.equal(judge({ deviceMemory: 4, hardwareConcurrency: 8 }, wide), 1)
  assert.equal(judge({ deviceMemory: 8, hardwareConcurrency: 8 }, phone), 1)
  assert.equal(judge({ deviceMemory: 2, hardwareConcurrency: 8 }, wide), 2)
})
