// The paid frames: all of them pulse, only with what the browser moves without repainting, and stop for who asks
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const css = readFileSync(new URL('../src/styles/cosmetic-fx.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n')
const FRAMES = ['bronze', 'ferro_velho', 'obsidiana', 'lanterna', 'cinzas', 'coroa_cinzas', 'solar', 'fundador', 'inverno', 'astral', 'esmeralda', 'rosas', 'baile', 'mares', 'aurora']
const section = css.slice(css.indexOf('MOLDURAS DAS CARTAS'), css.indexOf('A LOJA — cada item'))
const rules = [...section.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({ selector, body }))
const animationOf = (selector) => rules.filter(r => r.selector.trim().endsWith(selector)).map(r => /(?:animation|--pulse): (fx-[\w-]+)/.exec(r.body)?.[1]).find(Boolean)

test('every frame has a glow and an ornament that move, each with its own rhythm', () => {
  const glows = FRAMES.map(f => animationOf(`[data-frame="frame_${f}"] .nlc-frame > .fx-glow`))
  const ornaments = FRAMES.map(f => animationOf(`[data-frame="frame_${f}"] .nlc-frame::after`))
  for (const list of [glows, ornaments]) {
    assert.ok(list.every(Boolean), String(list))
    assert.equal(new Set(list).size, FRAMES.length)
  }
})

test('the frames animate only transform and opacity, and every animation exists', () => {
  const frames = [...section.matchAll(/@keyframes ([\w-]+) \{((?:[^{}]*\{[^{}]*\})*)\s*\}/g)]
  assert.ok(frames.length > 20)
  for (const [, name, body] of frames) {
    if (name === 'fx-frame-sweep') continue // the shop's, not a frame's
    for (const [, prop] of body.matchAll(/[{;]\s*([\w-]+):/g)) assert.match(prop, /^(transform|opacity)$/, `${name}: ${prop}`)
  }
  for (const [, name] of section.matchAll(/(?:animation:|--pulse:|var\(--pulse\),) (fx-[\w-]+)/g)) assert.ok(css.includes(`@keyframes ${name} `), name)
})

test('whoever asked for less motion sees the frames still', () => {
  const still = css.slice(css.lastIndexOf('@media (prefers-reduced-motion: reduce)'))
  for (const layer of ['.nlc-frame-fx', '.nlc-frame::after', '.fx-rim > i', '.fx-rim::after', '.fx-glow']) assert.ok(still.includes(layer), layer)
})

test('entering and attacking play over the pulse, never in its place (the class stays for the whole turn)', () => {
  for (const { selector, body } of rules) {
    if (!/unit-(summoned|attacked)|:hover/.test(selector) || !body.includes('animation:')) continue
    if (selector.includes('frame_obsidiana')) continue // its veins have no rest of their own
    assert.match(body, /animation: var\(--pulse\), fx-/, selector)
  }
})
