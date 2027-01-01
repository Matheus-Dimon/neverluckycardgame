// The Android app updating itself from the site (src/native/liveUpdate.js)
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { load } from './bundle.mjs'
import { compareVersions, manifestOf, mayGoOn, triesLeft, updateNeeded, worthDownloading } from '../src/native/updateRules.js'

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

test('the app asks for the newest build, for a newer app, or for installing it again when the build never starts', () => {
  assert.equal(updateNeeded({ latest, ...now }), 'build')
  assert.equal(updateNeeded({ latest, ...now, tried: { commit: 'b', times: 3 } }), 'reinstall')
  assert.equal(updateNeeded({ latest: { ...latest, minApp: '2.10.0' }, ...now }), 'install')
  assert.equal(updateNeeded({ latest, ...now, commit: 'b' }), null)
  assert.equal(updateNeeded({ latest, ...now, builtAt: '2026-12-23T00:00:00Z' }), null, 'an APK newer than the site')
})

test('the Windows program asks to load the page again, then for its own newest version', () => {
  const site = { commit: 'b', builtAt: latest.builtAt, desktop: '1.0.10' }
  const page = { commit: 'a', builtAt: now.builtAt }
  assert.equal(updateNeeded({ latest: site, ...page, shell: '1.0.9' }), 'reload')
  assert.equal(updateNeeded({ latest: site, ...page, commit: 'b', shell: '1.0.9' }), 'shell')
  assert.equal(updateNeeded({ latest: site, ...page, commit: 'b', shell: '1.0.10' }), null)
  assert.equal(updateNeeded({ latest: { ...site, desktop: undefined }, ...page, commit: 'b', shell: '1.0.9' }), null)
})

test('no answer, or one that is not the manifest, asks for nothing', () => {
  for (const bad of [null, undefined, '<!doctype html>', {}, { ...latest, files: [] }]) assert.equal(updateNeeded({ latest: bad, ...now }), null)
  for (const bad of [null, '<!doctype html>', {}]) assert.equal(updateNeeded({ latest: bad, commit: 'a', builtAt: now.builtAt, shell: '1.0.3' }), null)
})

test('an older version of the game is never let through; only an update that failed by itself is', () => {
  for (const kind of ['build', 'install', 'reload']) assert.ok(!mayGoOn(kind, true), kind)
  for (const kind of ['shell', 'reinstall']) assert.ok(mayGoOn(kind, true) && !mayGoOn(kind, false), kind)
})

test('the page and the Windows program agree on the address that asks for the update, and on the installer', async () => {
  const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')
  const program = read('../../desktop/links.js'), page = read('../src/native/updateCheck.js')
  const { DOWNLOAD_LINKS, PUBLIC_SITE_URL, shellVersion } = await load(`
    export { DOWNLOAD_LINKS } from './config/links.js'
    export { PUBLIC_SITE_URL } from './native/platform.js'
    export { shellVersion } from './native/updateCheck.js'
  `)
  assert.ok(program.includes(`'${PUBLIC_SITE_URL}'`) && program.includes('${SITE}/desktop/update') && page.includes('${PUBLIC_SITE_URL}/desktop/update'))
  assert.ok(program.includes(DOWNLOAD_LINKS.windows))
  assert.equal(shellVersion('Mozilla/5.0 Chrome/140 NeverLuckyDesktop/1.0.4'), '1.0.4')
  assert.equal(shellVersion('Mozilla/5.0 Chrome/140'), null)
})
