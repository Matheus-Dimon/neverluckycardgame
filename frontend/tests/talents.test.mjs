import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { load } from './bundle.mjs'

const m = await load(`
  export * from './utils/talents.js'
  export { gameText } from './utils/gameText.js'
  export { HEROES, HERO_POWER_OPTIONS } from './utils/constants.js'
  export { CARD_OPTIONS } from './utils/cards.js'
  export { reducer } from './context/GameContext.jsx'
`)
const heroes = Object.keys(m.TREES)

test('three paths, a crossroads from the second row on, and points for less than half of the tree', () => {
  for (const hero of heroes) {
    const { paths, nodes } = m.TREES[hero]
    assert.equal(paths.length, 3)
    for (const n of nodes) assert.ok(paths.some(p => p.id === n.path), n.id)
    for (let tier = 2; tier <= m.TIERS; tier++) {
      const ways = nodes.filter(n => n.tier === tier && n.fork)
      assert.deepEqual(ways.map(n => n.path), paths.map(p => p.id), `${hero} row ${tier}`)
    }
    const all = nodes.reduce((sum, n) => sum + n.max, 0)
    assert.ok(m.TALENT_POINTS * 2 < all + 1, `${hero}: ${all}`)
    assert.ok(m.fullTreePoints(hero) > m.TALENT_POINTS)
  }
})

// What each path is about, from its first talent to its last
const ABOUT = {
  heroLife: ['heroHp', 'armor', 'turnArmor', 'powerHeal', 'spellArmor', 'spellHeal'],
  unitLife: ['unitHp', 'meleeHp', 'smallHp', 'bigHp', 'tauntHp', 'healBonus'],
  attack: ['unitAtk', 'meleeAtk', 'rangedAtk', 'smallAtk', 'bigAtk'],
  magic: ['powerDamage', 'powerBurn', 'powerDiscount', 'spellDamage', 'spellBurn'],
}
const PATHS = {
  guard: ['heroLife'], fury: ['attack', 'magic'], host: ['unitLife'], fire: ['attack', 'magic'], arcane: ['magic'], ward: ['heroLife'],
  marks: ['attack'], hunt: ['magic'], wild: ['heroLife'],
}

test('every talent of a path gives what the path is about, and a path has more than one way of giving it', () => {
  for (const hero of heroes) for (const path of m.TREES[hero].paths) {
    const allowed = [...PATHS[path.id].flatMap(about => ABOUT[about]), 'altPower']
    const nodes = m.TREES[hero].nodes.filter(n => n.path === path.id)
    for (const n of nodes) for (const kind of Object.keys(n.gives)) assert.ok(allowed.includes(kind), `${n.id}: ${kind} in ${path.id}`)
    assert.ok(new Set(nodes.flatMap(n => Object.keys(n.gives))).size >= 4, path.id)
    assert.ok(path.about && path.tone, path.id)
  }
})

test('no tree raises the damage of the powers by more than two, nor burns more than three at a time', () => {
  for (const hero of heroes) {
    const sum = (kind) => m.TREES[hero].nodes.reduce((all, n) => all + (n.gives[kind] || 0) * n.max, 0)
    assert.ok(sum('powerDamage') <= 2 && sum('powerBurn') <= 3 && sum('spellBurn') <= 2 && sum('powerDiscount') <= 1, hero)
  }
})

test('the usual build follows the rules, and so do the builds saved before the paths', () => {
  for (const hero of heroes) {
    const build = m.defaultBuild(hero)
    assert.ok(m.validBuild(hero, build), hero)
    assert.equal(m.spent(hero, build), m.TALENT_POINTS)
  }
  assert.ok(m.validBuild('WARRIOR', { w_hide: 3, w_arm: 1, w_edge: 1, w_drill: 1, w_bulwark: 2, w_wrath: 1, w_cry: 1 }))
  assert.ok(m.validBuild('MAGE', { m_mind: 1, m_ward: 2, m_burn: 1, m_grace: 2, m_deep: 1, m_stone: 2, m_frost: 1 }))
  assert.ok(m.validBuild('ARCHER', { a_eye: 2, a_light: 1, a_barb: 1, a_balm: 1, a_watch: 1, a_true: 1, a_survivor: 2, a_pierce: 1 }))
})

test('at a crossroads one way shuts the others, and the last row asks for its own path', () => {
  const start = { w_hide: 3, w_tower: 1 }
  assert.equal(m.validBuild('WARRIOR', { ...start, w_hunt: 1 }), false)
  assert.deepEqual(m.changeRank('WARRIOR', start, 'w_hunt', 1), { w_hide: 3, w_hunt: 1 })
  // Twelve points, three of them in the Guard: its last talent stays shut, the Host's opens
  const host = { ...m.defaultBuild('WARRIOR') }
  delete host.w_warlord
  assert.equal(m.changeRank('WARRIOR', host, 'w_colossus', 1), null)
  assert.ok(m.changeRank('WARRIOR', host, 'w_warlord', 1))
})

test('everything the tree says is said in English too', () => {
  const missing = []
  for (const hero of heroes) {
    const { paths, nodes } = m.TREES[hero]
    for (const text of [...paths.flatMap(p => [p.name, p.about]), ...nodes.flatMap(n => [n.name, ...m.describeTalent(n, hero)])]) {
      if (!text) missing.push(hero)
      else if (text !== 'Fervor' && m.gameText('en', text) === text) missing.push(text)
    }
  }
  assert.deepEqual(missing, [])
})

test('the server has the same tree', () => {
  const java = readFileSync(new URL('../../backend/src/main/java/com/neverlucky/login/service/TalentTree.java', import.meta.url), 'utf8')
  const snake = (kind) => kind.replace(/[A-Z]/g, c => '_' + c).toUpperCase()
  const ours = heroes.flatMap(hero => m.TREES[hero].nodes.map(n =>
    `t("${n.id}", ${n.tier}, "${n.path}", Map.of(${Object.entries(n.gives).map(([k, v]) => `Kind.${snake(k)}, ${v}`).join(', ')}), ${n.max}, ${n.fork ? `"${n.fork}"` : 'null'})`))
  const theirs = java.match(/t\("\w+", \d, .*(?=\)[,)]).\)?|t\("\w+", \d, .*?(?:null|"\w")\)/g).map(line => line.replace(/\)+$/, ')'))
  assert.deepEqual(theirs, ours)
  for (const hero of heroes) assert.ok(java.includes(`Hero.${hero}, List.of(${m.encodeBuild(m.defaultBuild(hero)).map(e => `"${e}"`).join(', ')})`), hero)
  for (const key of ['TALENT_POINTS', 'TIER_GATE', 'PATH_GATE', 'TIERS']) assert.ok(java.includes(`${key} = ${m[key]};`), key)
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

test('the powers cost less', () => {
  const power = m.HERO_POWER_OPTIONS.P1.find(p => p.cost > 0 && m.DAMAGING_POWERS.includes(p.effect))
  const cheap = m.boostPower(power, { powerDiscount: 1, powerDamage: 1 })
  assert.equal(cheap.cost, power.cost - 1)
  assert.equal(cheap.amount, power.amount + 1)
  assert.equal(m.boostPower(power, {}), power)
})
