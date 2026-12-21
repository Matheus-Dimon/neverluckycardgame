// The talent trees kept in the account: src/utils/talentSync.js against a pretend server
import test, { beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { load } from './bundle.mjs'

const store = new Map()
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) }
const accounts = {} // by token, as the server knows them
let offline = false
globalThis.fetch = async (url, { method = 'GET', body, headers } = {}) => {
  if (offline) return new Response('{}', { status: 500 })
  const trees = accounts[headers.Authorization.replace('Bearer ', '')] ||= {}
  if (method === 'PUT') trees[url.split('/').pop()] = JSON.parse(body).talents
  return new Response(JSON.stringify(trees), { headers: { 'content-type': 'application/json' } })
}
const m = await load(`
  export * from './utils/talentSync.js'
  export { loadBuild, saveBuild } from './utils/talents.js'
`)
const enter = (user) => { store.set('authToken', user); store.set('userId', user) }
const sent = () => new Promise(resolve => setTimeout(resolve, 650))

beforeEach(() => { store.clear(); offline = false; for (const k of Object.keys(accounts)) delete accounts[k] })

test('what was only on the device goes to the account, and another device receives it', async () => {
  m.saveBuild('WARRIOR', { w_ranks: 2 })
  enter('ana')
  await m.syncTalents()
  assert.deepEqual(accounts.ana, { WARRIOR: ['w_ranks:2'] })

  store.clear() // another device
  enter('ana')
  await m.syncTalents()
  assert.deepEqual(m.loadBuild('WARRIOR'), { w_ranks: 2 })
})

test('a change goes up on its own, and one made without connection goes up later', async () => {
  enter('ana')
  await m.syncTalents()
  m.keepTalents('MAGE', { m_mind: 1 })
  await sent()
  assert.deepEqual(accounts.ana.MAGE, ['m_mind:1'])

  offline = true
  m.keepTalents('MAGE', {})
  await sent()
  assert.deepEqual(accounts.ana.MAGE, ['m_mind:1'])
  offline = false
  await m.syncTalents() // the older tree of the account does not undo it
  assert.deepEqual(accounts.ana.MAGE, [])
  assert.deepEqual(m.loadBuild('MAGE'), {})
})

test('two accounts on the same device never mix their trees', async () => {
  enter('ana')
  await m.syncTalents()
  m.keepTalents('ARCHER', { a_eye: 2 })
  await sent()
  enter('bia')
  await m.syncTalents()
  assert.deepEqual(m.loadBuild('ARCHER'), {})
  assert.deepEqual(accounts.bia, {})
  enter('ana')
  await m.syncTalents()
  assert.deepEqual(m.loadBuild('ARCHER'), { a_eye: 2 })
})
