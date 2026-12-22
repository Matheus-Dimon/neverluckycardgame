// The headers the site is served with (vercel.json). Vercel reads the vercel.json of the folder set as
// "Root Directory" in the project: the repository's root or frontend/. Both must say the same.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'))
const root = read('../../vercel.json')
const front = read('../vercel.json')

const headersOf = (config, source) => {
  const rule = (config.headers || []).find(h => h.source === source)
  return Object.fromEntries((rule?.headers || []).map(({ key, value }) => [key.toLowerCase(), value]))
}
const directives = (policy) => Object.fromEntries((policy || '').split(';').map(d => d.trim()).filter(Boolean)
  .map(d => { const [name, ...values] = d.split(/\s+/); return [name, values] }))

// Which rules reach an address. Vercel reads each source as a path-to-regexp pattern; the ones here are plain regexes.
const reaches = (source, path) => new RegExp(`^${source}$`).test(path)
const cacheOf = (config, path) => (config.headers || []).filter(h => reaches(h.source, path)).flatMap(h => h.headers)
  .filter(({ key }) => key.toLowerCase() === 'cache-control').map(({ value }) => value).pop()
const shownAsThePage = (config, path) => (config.rewrites || []).some(r => r.destination === '/index.html' && reaches(r.source, path))

// The server the screens call when VITE_API_URL is not set (src/config/api.js)
const api = readFileSync(new URL('../src/config/api.js', import.meta.url), 'utf8').match(/'(https:\/\/[^']+)'/)[1]
// The screens with an address of their own (PATHS in src/App.jsx)
const screens = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8').match(/const PATHS = \{([^}]*)\}/)[1]
  .match(/'\/[^']*'/g).map(path => path.slice(1, -1))

test('both vercel.json give the same headers and the same rewrite', () => {
  assert.deepEqual(root.headers, front.headers)
  assert.deepEqual(root.rewrites, front.rewrites)
})

test('every page has the basic protections', () => {
  const page = headersOf(root, '/(.*)')
  assert.equal(page['x-content-type-options'], 'nosniff')
  assert.equal(page['referrer-policy'], 'strict-origin-when-cross-origin')
  assert.equal(page['x-frame-options'], 'DENY')
  // Only this much is enforced now; the whole policy is only reported until it is turned on
  assert.deepEqual(directives(page['content-security-policy']), { 'frame-ancestors': ["'none'"] })
})

test('the reported policy lets in every origin the game uses', () => {
  const policy = directives(headersOf(root, '/(.*)')['content-security-policy-report-only'])
  const allows = (directive, origin) => assert.ok(policy[directive]?.includes(origin), `${directive} ${origin}`)

  allows('default-src', "'self'")
  allows('connect-src', api)                               // the HTTP calls
  allows('connect-src', api.replace('https://', 'wss://')) // the WebSocket (SockJS)
  allows('connect-src', 'https://us.i.posthog.com')        // analytics, both PostHog clouds
  allows('connect-src', 'https://eu.i.posthog.com')
  allows('style-src', 'https://fonts.googleapis.com')
  allows('style-src', "'unsafe-inline'")                   // React's style={...}
  allows('font-src', 'https://fonts.gstatic.com')
  allows('script-src', 'https://pagead2.googlesyndication.com')
  allows('frame-src', 'https://*.googlesyndication.com')
  allows('img-src', 'data:')                               // the Pix QR code and the inlined images
  allows('frame-ancestors', "'none'")
  allows('object-src', "'none'")
  assert.ok(!policy['script-src'].includes("'unsafe-eval'"))
  assert.ok(!policy['script-src'].includes("'unsafe-inline'"))
})

test('the files named after their content are kept for a year', () => {
  // Vite puts a hash of the content in every name it writes under /assets/: a new build means new names
  for (const path of ['/assets/index-mvcA_qIH.js', '/assets/index-Bq3xY9_z.css', '/assets/hero-knight-3fA9c1Zk.png']) {
    assert.equal(cacheOf(root, path), 'public, max-age=31536000, immutable', path)
  }
  // public/ is copied with the names it has: nothing there may land under /assets/
  assert.ok(!existsSync(new URL('../public/assets', import.meta.url)))
})

test('the files that keep their name from one deploy to the next are asked for again', () => {
  // The page, the build number and the app's list of files change on every deploy under the same name:
  // they keep Vercel's own answer (public, max-age=0, must-revalidate)
  for (const path of ['/', '/index.html', '/version.json', '/app/latest.json', ...screens]) {
    assert.equal(cacheOf(root, path), undefined, path)
  }
  // The holograms and the sounds have no hash in the name either: a short while, so a deploy shows within the hour
  for (const path of ['/holo/hero-acaso.png', '/sfx/arcane-cast-01.mp3', '/sfx/licenses/kenney-ui-audio.txt']) {
    const value = cacheOf(root, path) || ''
    const seconds = Number(/max-age=(\d+)/.exec(value)?.[1])
    assert.ok(seconds > 0 && seconds <= 3600 && !value.includes('immutable'), `${path}: ${value}`)
  }
})

test('a file missing from /assets/ is a 404, not the page kept for a year under a script name', () => {
  // A tab still open on the previous build asks for pieces this one does not have
  assert.ok(!shownAsThePage(root, '/assets/index-OLDBUILD.js'))
  for (const path of ['/', ...screens]) assert.ok(shownAsThePage(root, path), path)
})
