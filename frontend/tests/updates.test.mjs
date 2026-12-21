// The Android app updating itself from the site (src/native/liveUpdate.js)
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { compareVersions, manifestOf, triesLeft, worthDownloading } from '../src/native/updateRules.js'

const latest = { commit: 'b', builtAt: '2026-12-22T00:00:00Z', minApp: '2.2.0', files: [['index.html', 'aa']] }
const now = { commit: 'a', builtAt: '2026-12-21T00:00:00Z', native: '2.2.0' }

test('a newer build is taken; the same one, an older one or one that needs a newer app is not', () => {
  assert.equal(worthDownloading({ latest, ...now }), true)
  assert.equal(worthDownloading({ latest, ...now, commit: 'b' }), false)
  assert.equal(worthDownloading({ latest, ...now, builtAt: '2026-12-23T00:00:00Z' }), false)
  assert.equal(worthDownloading({ latest: { ...latest, minApp: '2.10.0' }, ...now, native: '2.9.0' }), false)
})

test('a build that does not start is tried three times, and the next one starts from zero', () => {
  assert.equal(triesLeft(null, 'b'), true)
  assert.equal(triesLeft({ commit: 'b', times: 2 }, 'b'), true)
  assert.equal(triesLeft({ commit: 'b', times: 3 }, 'b'), false)
  assert.equal(triesLeft({ commit: 'b', times: 3 }, 'c'), true)
})

test('an answer that is not the manifest (the site gives its page for unknown addresses) changes nothing', () => {
  for (const bad of [null, '<!doctype html>', {}, { ...latest, files: [] }]) assert.equal(worthDownloading({ latest: bad, ...now }), false)
})

test('versions compare by number, and names with accents and spaces become valid addresses', () => {
  assert.ok(compareVersions('2.10.0', '2.9.3') > 0)
  assert.equal(compareVersions('2.2.0', '2.2'), 0)
  assert.deepEqual(manifestOf({ files: [['assets/herói p1.jpg', 'ff']] }, 'https://x'),
    [{ file_name: 'assets/herói p1.jpg', file_hash: 'ff', download_url: 'https://x/assets/her%C3%B3i%20p1.jpg' }])
})

test('the app tells no one but the site, and only the game says when to change builds', () => {
  const { CapacitorUpdater: config } = JSON.parse(readFileSync(new URL('../capacitor.config.json', import.meta.url), 'utf8')).plugins
  assert.deepEqual([config.autoUpdate, config.statsUrl, config.channelUrl, config.updateUrl], [false, '', '', ''])
})
