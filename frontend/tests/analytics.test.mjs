// Run with: npm test (node --test, no extra dependency)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createAnalytics, internalProvider, posthogProvider } from '../src/utils/analyticsCore.js'

const memoryStorage = () => {
  const data = new Map()
  return { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)), data }
}
const recorder = () => {
  const sent = []
  return { sent, send: (event) => { sent.push(event); return Promise.resolve() } }
}
const at = (iso) => () => new Date(iso)
let ids = 0
const newId = () => `id-${++ids}`

test('without a provider nothing is sent and nothing is stored', () => {
  const storage = memoryStorage()
  const analytics = createAnalytics({ provider: null, storage, newId })
  assert.equal(analytics.enabled, false)
  assert.equal(analytics.track('login'), false)
  analytics.visit()
  analytics.matchCompleted('solo', true)
  assert.equal(storage.data.size, 0)
})

test('an event carries only its own properties, with known values', () => {
  const provider = recorder()
  const analytics = createAnalytics({ provider, storage: memoryStorage(), newId, now: at('2026-12-15T10:00:00Z') })
  analytics.track('match_completed', { mode: 'ranked', result: 'win', username: 'ana', email: 'a@b.c' })
  analytics.track('match_completed', { mode: 'hacked', result: 'win' })
  assert.deepEqual(provider.sent[0].props, { mode: 'ranked', result: 'win' })
  assert.deepEqual(provider.sent[1].props, { result: 'win' })
  assert.equal(provider.sent[0].day, '2026-12-15')
})

test('unknown events are dropped', () => {
  const provider = recorder()
  const analytics = createAnalytics({ provider, storage: memoryStorage(), newId })
  assert.equal(analytics.track('password_typed', { value: 'x' }), false)
  assert.equal(provider.sent.length, 0)
})

test('the browser keeps one random id', () => {
  const provider = recorder()
  const analytics = createAnalytics({ provider, storage: memoryStorage(), newId })
  analytics.track('login')
  analytics.track('signup')
  assert.equal(provider.sent[0].anonId, provider.sent[1].anonId)
})

test('first and second match are counted once each', () => {
  const provider = recorder()
  const analytics = createAnalytics({ provider, storage: memoryStorage(), newId })
  for (const won of [true, false, true]) analytics.matchCompleted('story', won)
  const names = provider.sent.map(e => e.name)
  assert.deepEqual(names, ['match_completed', 'first_match', 'match_completed', 'second_match', 'match_completed'])
  assert.deepEqual(provider.sent[2].props, { mode: 'story', result: 'loss' })
})

test('coming back another day is told once, with how long it took', () => {
  const provider = recorder()
  const storage = memoryStorage()
  createAnalytics({ provider, storage, newId, now: at('2026-12-01T22:00:00Z') }).visit()
  createAnalytics({ provider, storage, newId, now: at('2026-12-01T23:00:00Z') }).visit()
  assert.equal(provider.sent.length, 0, 'same day is not a return')
  createAnalytics({ provider, storage, newId, now: at('2026-12-05T09:00:00Z') }).visit()
  assert.equal(provider.sent.length, 1)
  assert.deepEqual(provider.sent[0].props, { daysAway: '2-7' })
})

test('an arrival says only a known network and post', () => {
  const provider = recorder()
  const analytics = createAnalytics({ provider, storage: memoryStorage(), newId })
  analytics.arrival('?utm_source=instagram&utm_medium=social&utm_campaign=beta&utm_content=p03')
  analytics.arrival('?utm_source=discord&utm_content=ana@mail.com')
  analytics.arrival('?utm_source=someone')
  analytics.arrival('')
  assert.deepEqual(provider.sent.map(e => [e.name, e.props]),
    [['campaign_arrival', { source: 'instagram', post: 'p03' }], ['campaign_arrival', { source: 'discord' }]])
})

test('a failing provider never breaks the game', () => {
  const throwing = createAnalytics({ provider: { send: () => { throw new Error('down') } }, storage: memoryStorage(), newId })
  const rejecting = createAnalytics({ provider: { send: () => Promise.reject(new Error('down')) }, storage: memoryStorage(), newId })
  assert.equal(throwing.track('login'), true)
  assert.equal(rejecting.track('login'), true)
  const broken = { getItem: () => { throw new Error('blocked') }, setItem: () => { throw new Error('blocked') } }
  assert.equal(createAnalytics({ provider: recorder(), storage: broken, newId }).track('login'), true)
})

test('providers send where they should, without personal data', async () => {
  const calls = []
  const fetchImpl = (url, init) => { calls.push({ url, body: JSON.parse(init.body) }); return Promise.resolve() }
  const event = { name: 'login', props: {}, anonId: 'abc', day: '2026-12-15' }
  await internalProvider('https://api.example', fetchImpl).send(event)
  await posthogProvider('https://eu.i.posthog.com/', 'phc_key', fetchImpl).send(event)
  assert.equal(calls[0].url, 'https://api.example/api/analytics/events')
  assert.deepEqual(calls[0].body, event)
  assert.equal(calls[1].url, 'https://eu.i.posthog.com/capture/')
  assert.equal(calls[1].body.distinct_id, 'abc')
  assert.equal(calls[1].body.properties.$ip, null)
})
