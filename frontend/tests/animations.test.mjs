import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'

/** Every @keyframes of a style sheet, with what its steps set. */
const keyframes = (css) =>
  [...css.matchAll(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g)].map(([, name, body]) => ({ name, body }))

// What an animation changes is painted again on every frame, but opacity and transform, which the GPU
// moves. A blurred box-shadow is the dearest to paint: none breathes by itself (docs/perf-animacoes.md)
test('no animation moves a box-shadow', () => {
  const folder = new URL('../src/styles/', import.meta.url)
  const all = readdirSync(folder).filter(name => name.endsWith('.css'))
  assert.ok(all.length > 20, String(all.length))
  for (const name of all) {
    const found = keyframes(readFileSync(new URL(name, folder), 'utf8'))
    for (const { name: steps, body } of found) assert.ok(!/box-shadow\s*:/.test(body), `${name}: @keyframes ${steps}`)
  }
})

test('the rim of the hero portrait breathes by opacity alone', () => {
  const css = readFileSync(new URL('../src/styles/cosmetic-fx.css', import.meta.url), 'utf8')
  const steps = keyframes(css).filter(k => k.name.startsWith('fx-rim-') && k.name !== 'fx-rim-turn')
  assert.deepEqual(steps.map(k => k.name), ['fx-rim-dim', 'fx-rim-light'])
  for (const { name, body } of steps) assert.deepEqual([...new Set([...body.matchAll(/([\w-]+)\s*:/g)].map(m => m[1]))], ['opacity'], name)
})
