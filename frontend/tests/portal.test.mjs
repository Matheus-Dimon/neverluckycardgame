// The portal (screens/portal): its texts, its links and what it promises not to do.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { load } from './bundle.mjs'

const { PORTAL_TEXTS, COMMUNITY_LINKS, DOWNLOAD_LINKS, PLANNED_HANDLE, systemOf, HERO_FACES, HEROES } = await load(`
  export { HERO_FACES } from './screens/portal/heroes.js'
  export { HEROES } from './utils/constants.js'
  export { PORTAL_TEXTS } from './utils/translationsPortal.js'
  export { COMMUNITY_LINKS, DOWNLOAD_LINKS, PLANNED_HANDLE } from './config/links.js'
  export { systemOf } from './screens/portal/system.js'
`)
const src = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8')

/** Every path of leaves of a text tree, with arrays counted by their length and their items' keys. */
function shape(value, at = '') {
  if (Array.isArray(value)) return [`${at}[${value.length}]`, ...value.flatMap((item, n) => shape(item, `${at}[${n}]`))]
  if (value && typeof value === 'object') return Object.keys(value).sort().flatMap(key => shape(value[key], at ? `${at}.${key}` : key))
  return [at]
}

test('the portal says the same things in Portuguese and in English', () => {
  assert.deepEqual(shape(PORTAL_TEXTS.en), shape(PORTAL_TEXTS.pt))
  const empty = (tree, at = '') => Object.entries(tree).flatMap(([key, value]) => (typeof value === 'string' ? (value.trim() ? [] : [`${at}${key}`]) : empty(value, `${at}${key}.`)))
  assert.deepEqual(empty(PORTAL_TEXTS.pt), [])
  assert.deepEqual(empty(PORTAL_TEXTS.en), [])
})

test('the roadmap has its three phases and no date, and no text counts players or downloads', () => {
  for (const language of ['pt', 'en']) {
    const { phases } = PORTAL_TEXTS[language].portal.roadmap
    assert.equal(phases.length, 3)
    const all = JSON.stringify(PORTAL_TEXTS[language])
    assert.doesNotMatch(all, /\b20\d\d\b|\b(janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro|january|february|march|april|june|july|august|september|october|november|december)\b/i)
    assert.doesNotMatch(all, /\d[\d.,]*\s*(mil|k)?\s*(jogadores|players|downloads|avaliações|reviews|estrelas|stars)/i)
  }
})

test('the downloads are the real ones, and a store or network without a page is never made up', () => {
  assert.equal(DOWNLOAD_LINKS.windows, 'https://github.com/Matheus-Dimon/neverluckycardgame/releases/latest/download/NeverLucky-Setup.exe')
  assert.equal(DOWNLOAD_LINKS.apk, 'https://github.com/Matheus-Dimon/neverluckycardgame/raw/apk/NeverLucky.apk')
  assert.ok('steam' in COMMUNITY_LINKS)
  assert.equal(PLANNED_HANDLE, 'neverluckycardgame')
  // The portal writes no address of its own: every link it opens comes from config/links.js
  for (const file of ['screens/portal/PortalPage.jsx', 'screens/portal/PortalBar.jsx', 'screens/portal/PortalLive.jsx']) {
    assert.doesNotMatch(src(file), /https?:\/\//, file)
  }
})

test('the portal\'s heroes are the game\'s, word for word', () => {
  const told = (heroes) => Object.fromEntries(heroes.map(({ id, portrait, name, story, quote }) => [id, { portrait, name, story, quote }]))
  assert.deepEqual(told(HERO_FACES), told(HEROES))
  // The two heroines in the second and the fourth places, as in the menu
  assert.deepEqual(HERO_FACES.map(hero => hero.id), ['WARRIOR', 'PRIESTESS', 'MAGE', 'ENCHANTRESS', 'ARCHER'])
})

test('the visitor\'s system is told from the browser', () => {
  assert.equal(systemOf('Mozilla/5.0 (Windows NT 10.0; Win64; x64)'), 'windows')
  assert.equal(systemOf('Mozilla/5.0 (Linux; Android 14; Pixel 8)'), 'android')
  assert.equal(systemOf('Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0)'), 'other')
  assert.equal(systemOf(''), 'other')
})

test('the portal and the login pages do not bring the game with them', () => {
  const app = src('App.jsx')
  assert.match(app, /lazy\(loadGame\)/)
  assert.match(app, /import\('\.\/screens\/GameRoot'\)/)
  for (const heavy of ['AppScreen', 'GameContext', 'WebSocketContext', 'Board', 'holograms', 'choreography']) {
    assert.doesNotMatch(app, new RegExp(`from '[^']*${heavy}`), heavy)
  }
  assert.doesNotMatch(src('main.jsx'), /choreography|holograms/)
  for (const file of ['screens/portal/PortalPage.jsx', 'screens/portal/PortalBar.jsx', 'screens/portal/PortalLive.jsx', 'screens/portal/heroes.js']) {
    assert.doesNotMatch(src(file), /(from|import\() ?'[^']*(holograms|choreography|pixi|components\/Board|GameContext|audio\/)/i, file)
  }
})

test('the portal has its own addresses, and an installed app never shows it', () => {
  const app = src('App.jsx')
  for (const path of ['/portal', '/news', '/roadmap', '/download']) assert.ok(app.includes(`'${path}'`), path)
  assert.match(app, /PORTAL\.has\(screen\) && isInstalled\(\)/)
})

test('the portal counts only what the server accepts, with the same values on both sides', async () => {
  const { EVENTS } = await load(`export { EVENTS } from './utils/analyticsCore.js'`)
  const java = readFileSync(new URL('../../backend/src/main/java/com/neverlucky/login/service/AnalyticsService.java', import.meta.url), 'utf8')
  for (const name of ['portal_arrival', 'portal_play', 'portal_download', 'portal_vote', 'portal_social']) {
    assert.ok(EVENTS[name], name)
    const entry = java.match(new RegExp(`Map\\.entry\\("${name}", List\\.of\\(([^)]*)\\)\\)`))
    assert.ok(entry, `${name} on the server`)
    assert.deepEqual(entry[1].split(',').map(key => key.trim().replace(/"/g, '')).filter(Boolean), EVENTS[name])
  }
  const events = src('screens/portal/events.js')
  assert.doesNotMatch(events, /username|email|userId|token/i)
})

test('every address of the portal has its own title and description', () => {
  for (const language of ['pt', 'en']) {
    const seo = PORTAL_TEXTS[language].portal.seo
    for (const route of ['portal', 'news', 'roadmap', 'download']) {
      assert.ok(seo[route].title.length >= 10 && seo[route].title.length <= 70, `${language} ${route} title`)
      assert.ok(seo[route].description.length >= 50 && seo[route].description.length <= 200, `${language} ${route} description`)
    }
  }
  const config = readFileSync(new URL('../vite.config.js', import.meta.url), 'utf8')
  for (const path of ['/portal', '/news', '/roadmap', '/download']) assert.ok(config.includes(`'${path}'`), `sitemap ${path}`)
})
