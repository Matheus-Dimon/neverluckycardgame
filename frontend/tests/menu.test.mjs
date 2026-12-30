// The main menu: every mode is there, its walls are painted by code, its news are real, and its announcer speaks once.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { load } from './bundle.mjs'

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const listeners = new Map()
globalThis.window = {
  addEventListener: (name, fn) => listeners.set(fn, name), removeEventListener: (name, fn) => listeners.delete(fn),
  matchMedia: () => ({ matches: false, addEventListener() {} }), location: { search: '' }, setTimeout, clearTimeout,
}
const stored = new Map()
globalThis.sessionStorage = { getItem: key => stored.get(key) ?? null, setItem: (key, value) => stored.set(key, value), removeItem: key => stored.delete(key) }
globalThis.fetch = async (url) => ({ ok: true, json: async () => ({ 'NARRATOR.welcome.1': `${url.includes('/en/') ? 'en' : 'pt'}.mp3` }) })

const { painting, courses, MENU_NEWS, translations, welcome, forgetWelcome, sfx, authAPI, HEROES, STORY, castOf, VOICE_MANIFEST, LONGEST, GLYPHS } = await load(`
  export { painting, courses } from './menu/stonework.js'
  export { MENU_NEWS } from './config/menuNews.js'
  export { default as translations } from './utils/translations.js'
  export { welcome, forgetWelcome } from './audio/welcome.js'
  export { sfx } from './utils/sfx.js'
  export { authAPI } from './utils/api.js'
  export { HEROES, STORY, castOf } from './audio/casting.js'
  export { VOICE_MANIFEST, LONGEST } from './audio/voiceManifest.js'
  export { GLYPHS } from './components/icons.jsx'
`)
const text = (lang, key) => key.split('.').reduce((at, part) => at?.[part], translations[lang])

/* ── The screen ── */

const MENU = read('src/screens/StartMenu.jsx')

test('every mode has its way in from the menu, and the two great ones are Ranked and Story', () => {
  const reducer = read('src/context/GameContext.jsx')
  const all = [...MENU.matchAll(/action: '(\w+)', icon: '(\w+)', label: '([\w.]+)'/g)].map(([, action, icon, label]) => ({ action, icon, label }))
  assert.deepEqual(all.map(m => m.action).sort(), ['GO_TO_CHALLENGE', 'GO_TO_FRIENDS', 'GO_TO_PASSIVE_SKILLS', 'GO_TO_PRESETS', 'GO_TO_RANKED', 'GO_TO_RANKING', 'GO_TO_ROGUE', 'GO_TO_SEASON', 'GO_TO_SHOP', 'GO_TO_STORY'])
  for (const { action, icon, label } of all) {
    assert.ok(reducer.includes(`'${action}'`), action)
    assert.ok(GLYPHS[icon], icon)
    for (const lang of ['pt', 'en']) assert.equal(typeof text(lang, label), 'string', `${lang} ${label}`)
  }
  const great = MENU.slice(MENU.indexOf('const GREAT'), MENU.indexOf('const OTHERS'))
  assert.deepEqual([...great.matchAll(/action: '(\w+)'/g)].map(m => m[1]), ['GO_TO_RANKED', 'GO_TO_STORY'])
  for (const said of ['GO_TO_ACCOUNT', 'START_TUTORIAL_GUIDE', 'onLogout()', 'switchLanguage(', 'onPortal &&', 'seasonRunning ?']) assert.ok(MENU.includes(said), said)
})

test('the slogan is the new one, and every text of the menu is in both languages', () => {
  assert.equal(translations.pt.menu.tagline, 'Nunca sorte, apenas poder')
  assert.equal(translations.en.menu.tagline, 'Never luck, only power')
  const keys = (at, path = '') => Object.entries(at).flatMap(([key, value]) => (typeof value === 'object' ? keys(value, `${path}${key}.`) : [path + key]))
  assert.deepEqual(keys(translations.pt.menu).sort(), keys(translations.en.menu).sort())
})

test('the news say the same in both languages, fit their place and promise no date', () => {
  assert.ok(MENU_NEWS.some(({ kind }) => kind === 'soon') && MENU_NEWS.some(({ kind }) => kind === 'notice'))
  for (const slide of MENU_NEWS) {
    assert.ok(GLYPHS[slide.icon], slide.icon)
    for (const lang of ['pt', 'en']) {
      assert.ok(slide[lang].title.length <= 26 && slide[lang].text.length <= 100, slide[lang].title)
      assert.doesNotMatch(`${slide[lang].title} ${slide[lang].text}`, /\d/)
    }
  }
})

/* ── The walls ── */

const paint = (scene) => { const out = new Uint8ClampedArray(scene.width * scene.height * 4); let rows = 0; for (const _ of painting(scene, out)) rows++; return { out, rows } }
const WALL = { width: 260, height: 150, seed: 3, torches: [{ x: 20, y: 60 }] }
const HALL = { width: 200, height: 190, seed: 8, torches: [], arch: { x: 100, top: 14, half: 80, spring: 70 }, floor: 130 }

test('the walls are the same at every visit, whole, and a row at a time', () => {
  for (const scene of [WALL, HALL]) {
    const { out, rows } = paint(scene)
    assert.equal(rows, scene.height)
    assert.deepEqual(out, paint(scene).out)
    for (let i = 3; i < out.length; i += 4) assert.equal(out[i], 255)
  }
})

test('no course of the wall is like the one under it, and the fire lights the stone near it', () => {
  const rows = courses(960, 540, 3)
  assert.ok(new Set(rows.map(row => row.tall)).size > 5)
  assert.equal(new Set(rows.map(row => row.blocks.map(block => block.wide).join())).size, rows.length)
  const { out } = paint(WALL)
  const light = (from) => { let sum = 0; for (let y = 40; y < 110; y++) for (let x = from; x < from + 50; x++) sum += out[(y * WALL.width + x) * 4]; return sum }
  assert.ok(light(0) > light(200) * 1.3)
})

/* ── The announcer ── */

const said = []
sfx.line = async (url, options) => { const one = { url, options, stopped: false }; said.push(one); return { duration: 1, stop() { one.stopped = true } } }
let ready = false
Object.defineProperty(sfx, 'ready', { get: () => ready })
const sleep = (ms) => new Promise(done => setTimeout(done, ms))
const until = async (fn) => { for (let i = 0; i < 200 && !fn(); i++) await sleep(25) } // (a busy machine is slow to say it)
const touch = () => { for (const fn of [...listeners.keys()]) fn() }

test('the announcer speaks once for each login, in the language of the game, and under the heroes', async () => {
  ready = true
  const leave = welcome('pt')
  await until(() => said.length)
  assert.deepEqual(said.map(({ url }) => url), ['/voices/pt/pt.mp3'])
  assert.ok(said[0].options.volume < 1)
  leave()
  assert.ok(said[0].stopped, 'it goes on in another screen')
  welcome('pt')()
  const back = welcome('pt')
  await sleep(850)
  assert.equal(said.length, 1, 'it speaks again on the way back')
  back()
  forgetWelcome() // logged out, and in again
  const again = welcome('en')
  await until(() => said.length > 1)
  assert.equal(said[1].url, '/voices/en/en.mp3')
  again()
})

test('who logs in again is greeted again whatever their way out was, and a token that only changes says nothing', async () => {
  const { localStorage: kept, fetch: asked } = globalThis, device = new Map()
  globalThis.localStorage = { getItem: key => device.get(key) ?? null, setItem: (key, value) => device.set(key, value), removeItem: key => device.delete(key) }
  const login = async (token) => {
    globalThis.fetch = async () => new Response(JSON.stringify({ token, id: 1, username: 'x' }), { status: 200, headers: { 'content-type': 'application/json' } })
    try { await authAPI.login('x', 'y') } finally { globalThis.fetch = asked }
  }
  const visit = async (more) => { const before = said.length, leave = welcome('pt'); if (more) await until(() => said.length > before); else await sleep(850); leave(); assert.equal(said.length - before, more) }
  try {
    said.length = 0
    ready = true
    await login('one')
    await visit(1)
    await visit(0)
    device.set('authToken', 'one, renewed')
    await visit(0)
    device.clear() // out by the portal, or by a session that expired: nobody told the announcer
    await login('two')
    await visit(1)
  } finally { globalThis.localStorage = kept }
})

test('with no sound before the first touch it waits for it, and lets go if the touch leaves the menu', async () => {
  said.length = 0
  forgetWelcome()
  ready = false
  let leave = welcome('pt')
  await until(() => listeners.size)
  assert.equal(said.length, 0)
  ready = true
  touch()
  await until(() => said.length)
  assert.equal(said.length, 1)
  leave()

  forgetWelcome()
  ready = false
  leave = welcome('pt')
  await until(() => listeners.size)
  ready = true
  touch()
  leave() // that touch opened a mode
  await sleep(500)
  leave = welcome('pt')
  await sleep(850)
  assert.equal(said.length, 1, 'said late, or on the way back')
  leave()
  assert.equal(listeners.size, 0)
})

test('the announcer has one line in each language, slower than any hero and with a voice of its own', () => {
  const lines = VOICE_MANIFEST.filter(line => line.speaker === 'NARRATOR')
  assert.deepEqual(lines.map(({ id, lang, text }) => [id, lang, text]), [['NARRATOR.welcome.1', 'pt', 'NeverLucky. Nunca sorte, apenas poder.'], ['NARRATOR.welcome.1', 'en', 'NeverLucky. Only power.']])
  const own = castOf('NARRATOR')
  for (const who of Object.keys(HEROES)) assert.ok(own.pitch < castOf(who).pitch && own.speed < castOf(who).speed, who)
  assert.ok(![...Object.keys(HEROES), ...Object.keys(STORY)].some(who => castOf(who).pt === own.pt && castOf(who).pitch === own.pitch))
  assert.ok(LONGEST.welcome > LONGEST.start)
})
