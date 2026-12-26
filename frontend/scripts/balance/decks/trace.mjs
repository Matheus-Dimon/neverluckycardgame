// One match with a saved deck, turn by turn: node scripts/balance/decks/trace.mjs story 1 3 (mode, level, seed)
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { SOURCE, savedSetupOf } from '../match.mjs'
globalThis.setTimeout = (run) => setImmediate(run)
const { load } = await import('../../../tests/bundle.mjs')
await load(SOURCE)
const m = await import(pathToFileURL(fileURLToPath(new URL('../../../node_modules/.cache/tests/', import.meta.url)) + createHash('sha1').update(SOURCE).digest('hex').slice(0, 12) + '.mjs').href)
const log = console.log; console.log = console.error = () => {}
const [mode, level, seed] = [process.argv[2], Number(process.argv[3]), Number(process.argv[4])]
const saved = JSON.parse(readFileSync(new URL('./admin.json', import.meta.url)))
const setup = savedSetupOf(m, saved, seed)
m.saveBuild(setup.hero, setup.build)
let state = m.reducer(m.reducer(undefined, { type: '@@simulation' }), { type: 'APPLY_PRESET', payload: { hero: setup.hero, passiveSkills: setup.passives, deckCards: setup.deck, heroPowers: setup.powers } })
state = m.reducer(state, { type: 'START_CHALLENGE', payload: { level, story: mode === 'story' } })
state = m.reducer(state, { type: 'CHOOSE_TURN', payload: { playsFirst: setup.first } })
state = m.reducer(state, { type: 'START_FIRST_TURN' })
const field = (p) => [...p.field.melee, ...p.field.ranged].map(c => `${c.name} ${c.attack}/${c.defense}`).join(', ')
while (!state.gameOver && state.turnCount < 40) {
  const side = state.turn === 1 ? 'player1' : 'player2'
  const plan = await m.planTurn(state, m.reducer, side === 'player1' ? 3 : m.rivalIn(state.challenge).skill, side)
  log(`-- turn ${state.turnCount} ${side} mana ${state[side].mana}/${state[side].maxMana}`)
  for (const move of plan) {
    const before = state.player2.hp
    state = { ...m.reducer(state, move), gameLog: [] }
    const name = move.payload?.card?.name || move.payload?.power?.name || move.payload?.attacker?.name || ''
    log(`   ${move.type} ${name}  rival hp ${before} -> ${state.player2.hp}  you ${state.player1.hp}`)
    if (state.gameOver) break
  }
  log(`   you: ${field(state.player1)} | rival: ${field(state.player2)}`)
  if (!state.gameOver) state = m.reducer(state, { type: 'END_TURN' })
}
log('winner', state.winner)
