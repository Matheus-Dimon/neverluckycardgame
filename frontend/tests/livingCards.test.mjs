import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { load } from './bundle.mjs'

// What goes on while a unit stands, the spells of 1 January 2027, the priestess and the enchantress. The
// server plays the very same scenes, from the same file, with the same endings: LivingCardsTest.
globalThis.__glob = () => new Proxy({}, { get: (_, path) => String(path) })
const { reducer, CARD_OPTIONS, EVERY_CARD, CARD_EFFECTS, HERO_POWER_OPTIONS, UNIT_TYPES, TOKENS, HEROES, signaturePower, decodeBuild } = await load(`
  export { reducer } from './context/GameContext.jsx'
  export { CARD_OPTIONS, EVERY_CARD, CARD_EFFECTS, HERO_POWER_OPTIONS, UNIT_TYPES, HEROES } from './utils/constants.js'
  export { TOKENS } from './utils/cards.js'
  export { signaturePower, decodeBuild } from './utils/talents.js'
`)
const scenes = JSON.parse(readFileSync(new URL('../../backend/src/test/resources/living-cards.json', import.meta.url), 'utf8'))
const ALL = [...EVERY_CARD, TOKENS.P1, TOKENS.P2]
let n = 0
const dealt = (id) => ({ ...structuredClone(ALL.find(c => c.id === id)), id: `${id}_${++n}` })
function unit(line) {
  const [name, lane, body, effects] = line.split(':')
  if (!lane) return { ...dealt(name), canAttack: true }
  const [power, defense] = body.split('/').map(Number)
  const type = UNIT_TYPES[{ melee: 'WARRIOR', ranged: 'ARCHER', cleric: 'CLERIC' }[lane]]
  return { id: name, name, mana: 1, type, defense, canAttack: true, effects: (effects ? effects.split(',') : []).map(key => CARD_EFFECTS[key]),
    ...(lane === 'cleric' ? { attack: 0, healValue: power } : { attack: power }) }
}
const field = (units) => ({ melee: units.filter(u => u.type.lane === 'melee'), ranged: units.filter(u => u.type.lane === 'ranged') })
const nameOf = (c) => /^p[12]_/.test(c.id) ? c.id.slice(0, 6) : c.id.replace(/_\d.*$|_[a-z0-9]{5,}$/, '')
const all = (p) => [...p.field.melee, ...p.field.ranged]
const told = (p, nameless) => all(p).map(c => `${nameless ? '' : `${nameOf(c)}:`}${c.healValue || c.attack}/${c.defense}`)

for (const scene of scenes) {
  test(scene.title, () => {
    const start = reducer(undefined, { type: '@@test' })
    const bare = { hp: 30, armor: 0, mana: 10, maxMana: 10, hand: [], deck: [], graveyard: [], heroPowers: [], usedHeroPowers: [], passiveSkills: [], talents: {}, hero: null }
    let state = { ...start, gamePhase: 'PLAYING', turn: 1, turnCount: 5, challenge: { level: 5 },
      player1: { ...start.player1, ...bare, hero: scene.hero || null, field: field((scene.me || []).map(unit)),
        hand: (scene.hand || []).map(dealt), deck: (scene.deck || []).map(dealt), graveyard: (scene.graveyard || []).map(dealt) },
      player2: { ...start.player2, ...bare, field: field((scene.enemy || []).map(unit)) } }
    for (const [kind, what, at] of scene.moves) {
      const payload = { playerKey: 'player1', targetCardId: at && at !== 'HERO' ? at : null, targetIsHero: at === 'HERO' }
      if (kind === 'end') { state = reducer(state, { type: 'END_TURN' }); continue }
      if (kind === 'play') {
        const card = dealt(what)
        state = { ...state, player1: { ...state.player1, mana: 10, hand: [...state.player1.hand, card] } }
        state = reducer(state, { type: 'PLAY_CARD', payload: { ...payload, cardId: card.id } })
      } else if (kind === 'power') {
        const hero = HEROES.find(h => h.id === scene.hero)
        const power = signaturePower(hero.id, decodeBuild(scene.talents))
        assert.equal(power.id, what)
        state = reducer(state, { type: 'APPLY_HERO_POWER_WITH_TARGET', payload: { ...payload, power } })
      } else {
        const actor = all(state.player1).find(c => c.id === what)
        state = reducer(state, { type: 'APPLY_ATTACK_DAMAGE', payload: { playerKey: 'player1', attackerId: what, targetId: payload.targetCardId, targetIsHero: payload.targetIsHero, damage: actor.attack } })
      }
    }
    const { me, enemy, myHp, enemyHp, myArmor, hand, enemyHand, mute } = scene.expect
    const { player1, player2 } = state
    if (me) assert.deepEqual(told(player1, scene.nameless), me)
    if (enemy) assert.deepEqual(told(player2, scene.nameless), enemy)
    for (const [wanted, got] of [[myHp, player1.hp], [enemyHp, player2.hp], [myArmor, player1.armor], [hand, player1.hand.length], [enemyHand, player2.hand.length]]) {
      if (wanted !== undefined) assert.equal(got, wanted)
    }
    for (const name of mute || []) assert.deepEqual([...all(player1), ...all(player2)].find(c => nameOf(c) === name).effects, [])
  })
}

test('the thirty and the heart of a lion are shared: players and rivals can all put any of them in a deck, and the older cards stay on their side', () => {
  const late = EVERY_CARD.filter(c => Number(c.id.slice(3)) >= 68).map(c => c.id).sort()
  assert.equal(late.length, 31)
  for (const side of ['P1', 'P2']) {
    const ids = CARD_OPTIONS[side].map(c => c.id)
    assert.equal(new Set(ids).size, ids.length, side)
    assert.deepEqual(ids.filter(id => Number(id.slice(3)) >= 68).sort(), late, side)
    assert.ok(ids.every(id => Number(id.slice(3)) >= 68 || id.startsWith(side.toLowerCase())), side)
  }
})

test('each of the thirty has a power no card had before, and the two sides share every cost', () => {
  const fresh = (side) => EVERY_CARD.filter(c => c.id.startsWith(side.toLowerCase()) && Number(c.id.slice(3)) >= 68 && Number(c.id.slice(3)) <= 82)
  const before = new Set([...EVERY_CARD].filter(c => Number(c.id.slice(3)) < 68).flatMap(c => c.effects.map(e => e.effect)))
  assert.equal(fresh('P1').length, 15)
  assert.equal(fresh('P2').length, 15)
  for (const c of [...fresh('P1'), ...fresh('P2')]) assert.ok(c.effects.some(e => !before.has(e.effect)), `${c.name} does nothing new`)
  for (let mana = 1; mana <= 10; mana++) assert.equal([...fresh('P1'), ...fresh('P2')].filter(c => c.mana === mana).length, 3, `cost ${mana}`)
  for (const side of ['P1', 'P2']) {
    const count = (name) => fresh(side).filter(c => c.type.name === name).length
    assert.deepEqual(['Guerreiro', 'Arqueiro', 'Clérigo', 'Magia'].map(count), [4, 4, 3, 4], side)
  }
})
