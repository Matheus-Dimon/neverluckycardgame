// A page left open across a deploy: the file it asks for is gone, and it reloads by itself, once.
import test from 'node:test'
import assert from 'node:assert/strict'
import { RETRY_AFTER_MS, reloadStaleBuild, watchStaleBuild } from '../src/utils/staleBuild.js'

const memory = () => {
  const kept = new Map()
  return { getItem: key => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, value) }
}

test('a missing file reloads the page once, and again only a minute later', () => {
  let reloads = 0
  const page = { storage: memory(), online: true, reload: () => reloads++ }

  assert.equal(reloadStaleBuild({ ...page, now: 1_000_000 }), true)
  assert.equal(reloadStaleBuild({ ...page, now: 1_000_000 + RETRY_AFTER_MS - 1 }), false)
  assert.equal(reloadStaleBuild({ ...page, now: 1_000_000 + RETRY_AFTER_MS }), true)
  assert.equal(reloads, 2)
})

test('offline, or with nowhere to remember it, the page stays', () => {
  const reload = () => assert.fail('must not reload')
  const broken = { getItem: () => { throw new Error('blocked') }, setItem: () => {} }

  assert.equal(reloadStaleBuild({ storage: memory(), online: false, reload }), false)
  assert.equal(reloadStaleBuild({ storage: broken, online: true, reload }), false)
})

test('it listens for what Vite raises', () => {
  let reloads = 0
  const listeners = {}
  watchStaleBuild({
    addEventListener: (type, listener) => { listeners[type] = listener },
    sessionStorage: memory(),
    navigator: { onLine: true },
    location: { reload: () => reloads++ },
  })

  listeners['vite:preloadError']()
  assert.equal(reloads, 1)
})
