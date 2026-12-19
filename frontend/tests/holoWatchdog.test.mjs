import test from 'node:test'
import assert from 'node:assert/strict'
import { FLOOR, Losses, RECOVER, WINDOW, Watchdog } from '../src/holograms/watchdog.js'

// Feeds frames: `ms` apart, each costing `cpu`, for `windows` windows
function run(dog, { from = 1000, ms = 16, cpu = 2, busy = true, windows = 1 }) {
  let now = from, changes = []
  const end = from + windows * (WINDOW + ms) + 1
  for (; now < end; now += ms) { const level = dog.frame(now, cpu, busy); if (level !== null) changes.push(level) }
  return { now, changes }
}

test('good frames keep the level', () => {
  const dog = new Watchdog(0)
  assert.deepEqual(run(dog, { windows: 20 }).changes, [])
  assert.equal(dog.level, 0)
})

test('two slow windows raise it, one at a time, and never past the floor', () => {
  const dog = new Watchdog(0)
  const { changes } = run(dog, { cpu: 12, windows: 20 })
  assert.deepEqual(changes, [1, 2])
  assert.equal(dog.level, FLOOR, 'still drawn, only still: nothing makes the figures vanish')
  assert.match(dog.reasons.at(-1).why, /cpu/)
})

test('a single slow window is forgiven', () => {
  const dog = new Watchdog(0)
  let { now } = run(dog, { cpu: 12, windows: 1 })
  ;({ now } = run(dog, { from: now, windows: 1 }))
  run(dog, { from: now, cpu: 12, windows: 1 })
  assert.equal(dog.level, 0)
})

test('a page that stutters at rest counts, but a loop that stopped does not', () => {
  const dog = new Watchdog(0)
  run(dog, { ms: 80, cpu: 0, busy: false, windows: 3 })
  assert.equal(dog.level, 1)

  const calm = new Watchdog(0)
  let now = 1000
  for (let i = 0; i < 30; i++) { calm.frame(now, 1, false); calm.pause(); now += 400 }
  assert.equal(calm.level, 0)
})

test('it comes back down after good frames, never below where the device started', () => {
  const dog = new Watchdog(1)
  let { now } = run(dog, { cpu: 12, windows: 3 })
  assert.equal(dog.level, 2)
  ;({ now } = run(dog, { from: now, windows: RECOVER + 1 }))
  assert.equal(dog.level, 1)
  run(dog, { from: now, windows: RECOVER * 3 })
  assert.equal(dog.level, 1)
})

test('another match starts again from the device level', () => {
  const dog = new Watchdog(0)
  run(dog, { cpu: 12, windows: 6 })
  dog.reset()
  assert.equal(dog.level, 0)
})

test('a lost context now and then is survived; three in two minutes are not', () => {
  const losses = new Losses()
  assert.equal(losses.add(0), false)
  assert.equal(losses.add(200000), false, 'the first one is long forgotten')
  assert.equal(losses.add(210000), false)
  assert.equal(losses.add(220000), true)
})
