import test, { beforeEach } from 'node:test'
import assert from 'node:assert/strict'

const store = new Map()
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) }
const { load } = await import('./bundle.mjs')
const { localChallenge, recordChallenge, restartChallenge, loadChallenge } = await load(`export * from './utils/progress.js'`)

// The account's side of the Challenge, as ProgressService keeps it. refuse: the status of every result
let server
globalThis.fetch = async (url, { method = 'GET', body } = {}) => {
  const path = url.split('/api/progress/challenge')[1]
  server.calls.push(`${method} ${path}`)
  const answer = (status, data) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } })
  if (path === '/result') {
    if (server.refuse) return answer(server.refuse, { detail: 'refused' })
    const { level, won } = JSON.parse(body)
    if (won) { server.level = Math.max(server.level, level + 1); server.best = Math.max(server.best, level + 1) }
  }
  if (path === '/restart') server.level = 1
  return answer(200, { saved: server.best > 1, level: server.level, best: server.best })
}
const WIN = { level: 18, won: true, life: 10, rounds: 6 }

beforeEach(async () => {
  store.clear()
  server = { level: 18, best: 18, calls: [] }
  await loadChallenge()
})

test('starting over goes back to level 1 here and in the account', async () => {
  const mine = await restartChallenge()
  assert.deepEqual([mine.level, mine.best, server.level], [1, 18, 1])
  assert.deepEqual(localChallenge(), { level: 1, best: 18 })
})

test('a win the account does not take yet keeps nobody from starting over', async () => {
  server.refuse = 429
  await assert.rejects(recordChallenge(WIN), { status: 429 })
  await assert.rejects(restartChallenge(), { status: 429 })
  assert.deepEqual(localChallenge(), { level: 1, best: 19 })

  // When the account takes it, the points count and the player stays at level 1
  server.refuse = null
  server.calls = []
  await loadChallenge()
  assert.deepEqual(server.calls, ['GET ', 'POST /result', 'POST /restart'])
  assert.deepEqual([server.level, server.best], [1, 19])
  assert.deepEqual(localChallenge(), { level: 1, best: 19 })
  assert.equal(store.get('neverlucky.challenge.pending.guest'), '[]')
})

test('what is won after starting over counts from there', async () => {
  server.refuse = 429
  await assert.rejects(recordChallenge(WIN))
  await assert.rejects(restartChallenge())
  await assert.rejects(recordChallenge({ ...WIN, level: 1 }))
  assert.equal(localChallenge().level, 2)
  server.refuse = null
  await loadChallenge()
  assert.equal(server.level, 2)
})
