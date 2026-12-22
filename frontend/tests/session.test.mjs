// The session kept on the device when the game opens (authAPI.verifySession): only the server's "no" ends it
import test, { beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { load } from './bundle.mjs'

const store = new Map()
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) }
let answer // what the pretend server does with /api/auth/me
globalThis.fetch = async (url, options = {}) => answer(url, options)
const { authAPI } = await load(`export { authAPI } from './utils/api.js'`)

const quick = { retryDelay: 0 } // the same tries as for a server waking up, without the waits

beforeEach(() => {
  store.clear()
  store.set('authToken', 'kept-token')
  store.set('userId', '7')
  store.set('username', 'Ana')
})

test('a session the server knows comes back with its account', async () => {
  answer = (url, { headers }) => {
    assert.ok(url.endsWith('/api/auth/me'))
    assert.equal(headers.Authorization, 'Bearer kept-token')
    return new Response(JSON.stringify({ id: 7, username: 'ana', nickname: 'Ana' }), { headers: { 'content-type': 'application/json' } })
  }
  assert.deepEqual(await authAPI.verifySession(quick), { id: 7, username: 'ana', nickname: 'Ana' })
  assert.equal(store.get('authToken'), 'kept-token')
})

test('only the server saying no (401) ends the session', async () => {
  answer = () => new Response('', { status: 401 })
  assert.equal(await authAPI.verifySession(quick), null)
  assert.equal(store.get('authToken'), undefined)
  assert.equal(store.get('userId'), undefined)
  assert.equal(store.get('username'), undefined)
})

test('a server asleep, down or out of reach keeps the session for another try', async () => {
  const failures = {
    'no network': () => { throw new TypeError('Failed to fetch') },
    'still waking (Render)': () => new Response('', { status: 503 }),
    'an error of the server': () => new Response('', { status: 500 }),
    'too many requests': () => new Response('', { status: 429 }),
  }
  for (const [what, fail] of Object.entries(failures)) {
    answer = fail
    await assert.rejects(authAPI.verifySession(quick), what)
    assert.equal(store.get('authToken'), 'kept-token', what)
    assert.equal(store.get('username'), 'Ana', what)
  }
})

test('without a kept session nothing is asked', async () => {
  store.clear()
  answer = () => { throw new Error('asked the server') }
  assert.equal(await authAPI.verifySession(quick), null)
})
