// The headers the site is served with (vercel.json). Vercel reads the vercel.json of the folder set as
// "Root Directory" in the project: the repository's root or frontend/. Both must say the same.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'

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
})

test('what runs as a script is enforced: an injected one does not run, so it cannot read the login', () => {
  // The session token is in localStorage: any script of somebody else's on the page could take it
  const page = headersOf(root, '/(.*)')
  const enforced = directives(page['content-security-policy'])
  const reported = directives(page['content-security-policy-report-only'])

  assert.deepEqual(Object.keys(enforced).sort(),
    ['base-uri', 'form-action', 'frame-ancestors', 'object-src', 'script-src', 'worker-src'])
  assert.ok(enforced['script-src'].includes("'self'"))
  for (const loose of ["'unsafe-inline'", "'unsafe-eval'", "'unsafe-hashes'", 'data:', 'blob:', '*', 'https:']) {
    assert.ok(!enforced['script-src'].includes(loose), `script-src ${loose}`)
  }
  assert.deepEqual(enforced['object-src'], ["'none'"])
  assert.deepEqual(enforced['base-uri'], ["'self'"])
  assert.deepEqual(enforced['form-action'], ["'self'"])
  assert.deepEqual(enforced['frame-ancestors'], ["'none'"])
  // Workers of the page's own code (Pixi and STOMP make theirs from a blob:), never from another site
  assert.deepEqual(enforced['worker-src'], ["'self'", 'blob:'])
  // The same scripts as the whole policy that is still only reported: turning it on later changes no script
  assert.deepEqual(enforced['script-src'], reported['script-src'])
  assert.deepEqual(enforced['worker-src'], reported['worker-src'])
})

test('the page has no inline script for the policy to block', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
  const scripts = html.match(/<script\b[^>]*>/gi) || []

  assert.ok(scripts.length > 0)
  // The one inline block allowed is data for search engines (application/ld+json): a browser never
  // runs it, so the policy has nothing to block there. It must be plain JSON, nothing else.
  for (const tag of scripts) if (!/type="application\/ld\+json"/.test(tag)) assert.match(tag, /\ssrc=/, tag)
  for (const [, data] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    assert.doesNotThrow(() => JSON.parse(data.replaceAll('%SITE_URL%', 'https://example.test')))
  }
  assert.doesNotMatch(html, /\son[a-z]+\s*=/i) // onclick=, onload=...
  assert.doesNotMatch(html, /javascript:/i)
})

test('Pixi runs without eval, which the policy does not allow', () => {
  const sourceOf = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')
  const combat = sourceOf('../src/components/CombatFX.jsx')

  // Without it, Pixi writes its shader code with new Function and refuses to start
  const patch = combat.indexOf("import 'pixi.js/unsafe-eval'")
  assert.ok(patch >= 0)
  assert.ok(patch < combat.indexOf("from 'pixi.js'"))
  // The only renderer of the game is made there, so the patch is in place before any of them
  const files = readdirSync(new URL('../src/', import.meta.url), { recursive: true })
    .filter(file => /\.(m?jsx?)$/.test(file)).map(file => file.replaceAll('\\', '/'))
  const makers = files.filter(file => /new Application\(|autoDetectRenderer\(/.test(sourceOf(`../src/${file}`)))
  assert.deepEqual(makers, ['components/CombatFX.jsx'])
  // Nor does the game's own code
  for (const file of files) {
    assert.doesNotMatch(sourceOf(`../src/${file}`), /\bnew Function\s*\(|(^|[^.\w])eval\s*\(/, file)
  }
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
  for (const path of ['/assets/index-mvcA_qIH.js', '/assets/index-Bq3xY9_z.css', '/assets/p1_001-3fA9c1Zk.webp']) {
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
  for (const path of ['/holo/hero-acaso.webp', '/sfx/arcane-cast-01.mp3', '/sfx/licenses/kenney-ui-audio.txt']) {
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
