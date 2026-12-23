import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { load } from './bundle.mjs'

const m = await load(`
  export * from './utils/talents.js'
  export { cardCost } from './utils/helpers.js'
  export { gameText } from './utils/gameText.js'
  export { HEROES, HERO_POWER_OPTIONS } from './utils/constants.js'
  export { CARD_OPTIONS } from './utils/cards.js'
  export { reducer } from './context/GameContext.jsx'
`)
const heroes = Object.keys(m.TREES)

test('three paths of five rows, three talents a row, and sixteen points are a path and three rows of another', () => {
  assert.equal(m.TALENT_POINTS, 16)
  for (const hero of heroes) {
    const { paths, nodes } = m.TREES[hero]
    assert.equal(paths.length, 3)
    for (const path of paths) for (let tier = 1; tier <= m.TIERS; tier++) {
      const row = nodes.filter(n => n.path === path.id && n.tier === tier)
      assert.equal(row.length, 3, `${hero} ${path.id} row ${tier}`)
      for (const n of row) assert.equal(n.max * n.cost, m.TIER_GATE, n.id)
    }
    assert.equal(new Set(nodes.map(n => n.id)).size, nodes.length)
    assert.equal(m.fullTreePoints(hero), 3 * m.PATH_POINTS)
    assert.equal(m.TALENT_POINTS, m.PATH_POINTS + 3 * m.TIER_GATE)
  }
})

// What each path is about, from its first talent to its last
const ABOUT = {
  magic: ['powerDamage', 'powerBurn', 'spellDamage', 'spellBurn', 'effectDamage', 'powerDiscount', 'spellDiscount', 'openingCards', 'healBonus', 'altPower', 'special'],
  army: ['meleeAtk', 'meleeHp', 'rangedAtk', 'smallAtk', 'smallHp', 'bigAtk', 'bigHp', 'tauntHp', 'healBonus', 'altPower', 'special'],
  mana: ['startMana', 'openingCards', 'powerDiscount', 'spellDiscount', 'smallDiscount', 'midDiscount', 'bigDiscount', 'unitHp', 'tauntHp', 'special'],
}
// The rows of the hero's life and armor, in every path
const GUARD = ['heroHp', 'armor', 'turnArmor', 'spellArmor', 'spellHeal', 'powerHeal', 'altPower']

test('the second and the fourth rows guard the hero, and no path offers the same thing twice', () => {
  for (const hero of heroes) for (const path of m.TREES[hero].paths) {
    const nodes = m.TREES[hero].nodes.filter(n => n.path === path.id && n.tier <= m.TIERS)
    const kinds = nodes.flatMap(n => Object.keys(n.gives))
    assert.equal(kinds.length, 15, `${hero} ${path.id}: one thing a talent`)
    assert.equal(new Set(kinds).size, 15, `${hero} ${path.id}: ${kinds}`)
    for (const n of nodes) assert.equal(GUARD.includes(Object.keys(n.gives)[0]), n.tier % 2 === 0, n.id)
  }
})

test('every talent of a path gives what the path is about', () => {
  for (const hero of heroes) for (const path of m.TREES[hero].paths) {
    const nodes = m.TREES[hero].nodes.filter(n => n.path === path.id)
    for (const n of nodes) for (const kind of Object.keys(n.gives)) assert.ok(ABOUT[path.id].includes(kind) || GUARD.includes(kind), `${n.id}: ${kind} in ${path.id}`)
    assert.ok(path.about && path.tone, path.id)
  }
})

test('the most a whole path can add stays within bounds', () => {
  for (const hero of heroes) {
    const most = (kind) => Array.from({ length: m.TIERS }, (_, i) => Math.max(0, ...m.TREES[hero].nodes.filter(n => n.tier === i + 1).map(n => (n.gives[kind] || 0) * n.max))).reduce((a, b) => a + b, 0)
    for (const kind of ['powerDamage', 'spellDamage', 'effectDamage', 'powerBurn', 'spellBurn', 'startMana', 'meleeAtk', 'smallAtk', 'rangedAtk', 'bigAtk']) assert.ok(most(kind) <= 1, `${hero} ${kind}`)
    assert.ok(most('powerDiscount') <= 2 && most('spellDiscount') <= 2 && most('heroHp') <= 4 && most('armor') <= 4, hero)
  }
})

test('the usual builds follow the rules', () => {
  for (const hero of heroes) for (const style of ['tempo', 'value']) {
    const build = m.defaultBuild(hero, style)
    assert.ok(m.validBuild(hero, build), `${hero} ${style}`)
    assert.equal(m.spent(hero, build), m.TALENT_POINTS)
  }
})

test('one talent a row, and a row opens by the points of its own path', () => {
  assert.equal(m.validBuild('WARRIOR', { w_u1a: 1, w_u1b: 1 }), false)
  assert.equal(m.validBuild('WARRIOR', { w_u1a: 1, w_m2a: 1 }), false)
  assert.equal(m.validBuild('WARRIOR', { w_u2a: 1 }), false)
  assert.deepEqual(m.changeRank('WARRIOR', { w_u1a: 1 }, 'w_u1b', 1), { w_u1b: 1 })
  assert.equal(m.changeRank('WARRIOR', {}, 'w_u2a', 1), null)
  assert.equal(m.validBuild('WARRIOR', { w_hide: 3 }), false) // a build from before the three paths
})

test('everything the tree says is said in English too', () => {
  const missing = []
  for (const hero of heroes) {
    const { paths, nodes } = m.TREES[hero]
    for (const text of [...paths.flatMap(p => [p.name, p.about]), ...nodes.flatMap(n => [n.name, ...m.describeTalent(n, hero)])]) {
      if (!text) missing.push(hero)
      else if (!['Fervor', 'Conclave', 'Behemoths'].includes(text) && m.gameText('en', text) === text) missing.push(text)
    }
  }
  assert.deepEqual(missing, [])
})

test('the server has the same tree', () => {
  const java = readFileSync(new URL('../../backend/src/main/java/com/neverlucky/login/service/TalentTree.java', import.meta.url), 'utf8')
  const snake = (kind) => kind.replace(/[A-Z]/g, c => '_' + c).toUpperCase()
  const ours = heroes.flatMap(hero => m.TREES[hero].nodes.map(n =>
    `t("${n.id}", ${n.tier}, "${n.path}", Map.of(${Object.entries(n.gives).map(([k, v]) => `Kind.${snake(k)}, ${v}`).join(', ')}), ${n.max})`))
  assert.deepEqual(java.match(/t\("\w+", \d, "\w+", Map\.of\([^)]*\), \d\)/g), ours)
  const list = (build) => `List.of(${m.encodeBuild(build).map(e => `"${e}"`).join(', ')})`
  for (const hero of heroes) for (const style of ['tempo', 'value']) assert.ok(java.includes(list(m.defaultBuild(hero, style))), `${hero} ${style}`)
  for (const key of ['TALENT_POINTS', 'PATH_POINTS', 'TIER_GATE', 'TIERS']) assert.ok(java.includes(`${key} = ${m[key]};`), key)
})

/* ── In a match ── */
const start = m.reducer(undefined, { type: '@@test' })
const side = (talents = {}, over = {}) => ({
  ...start.player1, hp: 20, armor: 0, mana: 10, maxMana: 10, hero: null, heroPowers: [], usedHeroPowers: [], passiveSkills: [], graveyard: [],
  deck: [], field: { melee: [], ranged: [] }, hand: [], talents, ...over,
})
const match = (mine, theirs = side()) => ({ ...start, gamePhase: 'PLAYING', turn: 1, turnCount: 5, player1: mine, player2: theirs })
const card = (id) => ({ ...m.CARD_OPTIONS.P1.find(c => c.id === id), id: `${id}_x` })

test('a spell gives its armor and its life, and a new turn its armor', () => {
  const spell = m.CARD_OPTIONS.P1.find(c => c.kind === 'spell' && c.effects.some(e => e.effect === 'SPELL_DAMAGE_ALL'))
  const state = match(side({ spellArmor: 2, spellHeal: 1 }, { hand: [card(spell.id)] }))
  const after = m.reducer(state, { type: 'PLAY_CARD', payload: { playerKey: 'player1', cardId: `${spell.id}_x`, card: state.player1.hand[0] } })
  assert.equal(after.player1.hand.length, 0)
  assert.equal(after.player1.armor, 2)
  assert.equal(after.player1.hp, 21)

  const turn = m.reducer(match(side(), side({ turnArmor: 2 })), { type: 'END_TURN' })
  assert.equal(turn.player2.armor, 2)
})

test('a spell burns the enemy hero, and the first power of a turn does, and only the first', () => {
  const spell = m.CARD_OPTIONS.P1.find(c => c.id === 'p1_041') // it draws and gives armor: no damage of its own
  const state = match(side({ spellBurn: 2 }, { hand: [card(spell.id)] }), side({}, { armor: 1 }))
  const after = m.reducer(state, { type: 'PLAY_CARD', payload: { playerKey: 'player1', cardId: `${spell.id}_x`, card: state.player1.hand[0] } })
  assert.equal(after.player2.hp, 19)
  assert.equal(after.player2.armor, 0)
  const fatal = m.reducer({ ...state, player2: { ...state.player2, hp: 1, armor: 0 } }, { type: 'PLAY_CARD', payload: { playerKey: 'player1', cardId: `${spell.id}_x`, card: state.player1.hand[0] } })
  assert.equal(fatal.gameOver, true)
  assert.equal(fatal.winner, 'player1')

  const heroPowers = m.HERO_POWER_OPTIONS.P1.filter(p => ['armor', 'mana_boost'].includes(p.effect))
  const use = (s, power) => m.reducer(s, { type: 'HERO_POWER_CLICK', payload: { player: 'player1', powerId: power.id } })
  const first = use(match(side({ powerBurn: 3 }, { heroPowers })), heroPowers[0])
  assert.equal(first.player2.hp, 17)
  assert.equal(use(first, heroPowers[1]).player1.usedHeroPowers.length, 2)
  assert.equal(use(first, heroPowers[1]).player2.hp, 17)
})

test('the mana path lowers the costs, never under one, and the effects of the cards hit harder', () => {
  const unit = (id) => m.CARD_OPTIONS.P1.find(c => c.id === id)
  const player = side({ spellDiscount: 1, smallDiscount: 1, midDiscount: 1, bigDiscount: 2 })
  assert.equal(m.cardCost(player, unit('p1_048')), 5) // a spell of 6
  assert.equal(m.cardCost(player, unit('p1_041')), 1) // a spell of 1
  assert.equal(m.cardCost(player, unit('p1_004')), 1) // a unit of 2
  assert.equal(m.cardCost(player, unit('p1_016')), 5) // a unit of 6
  assert.equal(m.cardCost(player, unit('p1_024')), 7) // a unit of 9

  const theirs = side({}, { field: { melee: [{ ...card('p1_024'), id: 'wall' }], ranged: [] } })
  const state = match(side({ effectDamage: 2 }, { hand: [card('p1_002')] }), theirs)
  const after = m.reducer(state, { type: 'PLAY_CARD', payload: { playerKey: 'player1', cardId: 'p1_002_x' } })
  assert.equal(after.player2.field.melee[0].defense, unit('p1_024').defense - 4) // it strikes for 2, and 2 more from the path
})

test('the powers cost less', () => {
  const power = m.HERO_POWER_OPTIONS.P1.find(p => p.cost > 0 && m.DAMAGING_POWERS.includes(p.effect))
  const cheap = m.boostPower(power, { powerDiscount: 1, powerDamage: 1 })
  assert.equal(cheap.cost, power.cost - 1)
  assert.equal(cheap.amount, power.amount + 1)
  assert.equal(m.boostPower(power, {}), power)
})
