// The headers the site is served with (vercel.json). Vercel reads the vercel.json of the folder set as
// "Root Directory" in the project: the repository's root or frontend/. Both must say the same.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'))
const root = read('../../vercel.json')
const front = read('../vercel.json')

const headersOf = (config, source) => {
  const rule = (config.headers || []).find(h => h.source === source)
  return Object.fromEntries((rule?.headers || []).map(({ key, value }) => [key.toLowerCase(), value]))
}
const directives = (policy) => Object.fromEntries((policy || '').split(';').map(d => d.trim()).filter(Boolean)
  .map(d => { const [name, ...values] = d.split(/\s+/); return [name, values] }))

// The server the screens call when VITE_API_URL is not set (src/config/api.js)
const api = readFileSync(new URL('../src/config/api.js', import.meta.url), 'utf8').match(/'(https:\/\/[^']+)'/)[1]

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
