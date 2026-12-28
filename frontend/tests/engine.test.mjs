// The engine of the battlefield (src/engine): where everything stands on each screen, what it reads of the match, and who may load it.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { load } from './bundle.mjs'

const { layout: L, budget: B, Rig, Vector3, fieldOf, numbersOf, ENGINE } = await load(`
export * as layout from './engine/layout.js'
export * as budget from './engine/budget.js'
export { Rig } from './engine/camera.js'
export { Vector3 } from 'three'
export { fieldOf, numbersOf } from './engine/field.js'
export { ENGINE } from './engine/flag.js'
`)
const src = fileURLToPath(new URL('../src', import.meta.url))

// The canvas and the part of it that no panel covers, as measured on the board (CSS px)
const SCREENS = {
  '1366x768': { width: 1185, height: 565, area: { x: 258, y: 13, width: 808, height: 544 } },
  '1366x768, panel of the draws closed': { width: 1185, height: 565, area: { x: 258, y: 13, width: 907, height: 544 } },
  '1920x1080': { width: 1177, height: 822, area: { x: 264, y: 14, width: 888, height: 799 } },
  '768x1024': { width: 733, height: 797, area: { x: 152, y: 17, width: 561, height: 769 } },
  '844x390': { width: 832, height: 283, area: { x: 151, y: 8, width: 557, height: 268 } },
  '390x844': { width: 358, height: 565, area: { x: 10, y: 60, width: 338, height: 435 } },
  '360x640': { width: 332, height: 401, area: { x: 7, y: 65, width: 317, height: 274 } },
}

/** Every number of a full field, as boxes on the canvas, with the head of its unit. */
function fullField(view) {
  const a = L.arrangement(view.area.width, view.area.height), camera = L.fitCamera(a, view)
  const at = (point) => L.project(camera, point, view.width, view.height)
  const rows = L.ROWS.map(row => Array.from({ length: L.SLOTS }, (_, i) => {
    const slot = L.slotOf(a, row, i, L.SLOTS)
    const height = L.plateHeight(L.pixelsPerUnit(camera, slot, view.width, view.height)), width = L.plateWidth(height)
    const box = (which) => { const p = at(L.plateAt(a, slot, which)); return { left: p.x - width / 2, right: p.x + width / 2, top: p.y - height / 2, bottom: p.y + height / 2 } }
    return { slot, attack: box('left'), life: box('right'), head: at(L.headOf(a, slot)), foot: at({ ...slot, y: 0 }) }
  }))
  return { a, camera, at, rows }
}

for (const [name, view] of Object.entries(SCREENS)) {
  test(`the whole field fits in the free area: ${name}`, () => {
    const { rows, a, at } = fullField(view), { area } = view
    for (const unit of rows.flat()) for (const box of [unit.attack, unit.life]) {
      assert.ok(box.left >= area.x - 1 && box.right <= area.x + area.width + 1, `a number at ${box.left.toFixed(0)}..${box.right.toFixed(0)} leaves the area across`)
      assert.ok(box.top >= area.y && box.bottom <= area.y + area.height + 6, `a number at ${box.top.toFixed(0)}..${box.bottom.toFixed(0)} leaves the area`)
    }
    for (const side of ['theirs', 'mine']) {
      const hero = L.heroOfSide(a, side), head = at(L.heroHeadOf(a, hero)), front = at({ ...hero, z: hero.z + L.ALTAR.radius })
      assert.ok(head.y >= area.y - 2 && front.y <= area.y + area.height, `the hero of ${side} leaves the area`)
    }
  })

  test(`no number lies on another, and no row on the numbers behind it: ${name}`, () => {
    const { rows } = fullField(view)
    for (const row of rows) row.forEach((unit, i) => {
      assert.ok(unit.attack.right <= unit.life.left + 1, 'the two numbers of a unit overlap')
      if (row[i + 1]) assert.ok(unit.life.right <= row[i + 1].attack.left + 0.5, 'the numbers of two units overlap')
      assert.ok(unit.attack.bottom - unit.attack.top >= 17.99, 'too small to read at 1×')
    })
    // The head of a near unit may touch the numbers behind it (they are drawn over it), not hide behind them
    for (let r = 1; r < rows.length; r++) {
      const over = rows[r - 1][3].life.bottom - rows[r][3].head.y, tall = rows[r][3].foot.y - rows[r][3].head.y
      assert.ok(over <= Math.max(6, tall * 0.18), `${over.toFixed(0)} px of a figure of ${tall.toFixed(0)} under the numbers of the row behind`)
    }
  })
}

test('the figures are bigger than the cards had them, and the heroes bigger than the units', () => {
  const today = { '1366x768': 92, '390x844': 58 } // from the pictures of docs/arte/baseline/engine/antes-*
  for (const [name, before] of Object.entries(today)) {
    const { rows, a, at } = fullField(SCREENS[name])
    for (const row of rows) assert.ok(row[3].foot.y - row[3].head.y > before, `${name}: ${(row[3].foot.y - row[3].head.y).toFixed(0)} px`)
    const hero = L.heroOfSide(a, 'mine')
    assert.ok(at({ ...hero, y: L.ALTAR.height }).y - at(L.heroHeadOf(a, hero)).y > (rows[3][3].foot.y - rows[3][3].head.y) * 1.25)
  }
})

test('the camera slides with the pointer: a few px, the far row one way and the near one the other, both level, and back to rest', () => {
  for (const [name, view] of Object.entries(SCREENS)) {
    const { a, camera, at, rows } = fullField(view), rig = new Rig(camera)
    rig.settle(new Vector3(0, 0, 0))
    assert.equal(rig.update(0.1), false, 'without a pointer nothing moves')
    const seen = () => rows.map(row => row.map(({ slot }) => [at(L.plateAt(a, slot, 'left')), at(L.plateAt(a, slot, 'right'))]).flat())
    const rest = seen()
    for (const [x, y] of [[1, 1], [-1, -1], [5, -5]]) {
      rig.look(x, y)
      for (let i = 0; i < 90; i++) rig.update(1 / 60)
      assert.equal(rig.moving, false, 'it gets there')
      const now = seen(), across = now.map((row, r) => row[7].x - rest[r][7].x)
      assert.ok(across[0] * across[3] < 0, `${name}: the far row and the near one slide the same way`)
      for (const row of now) assert.ok(Math.abs(row[0].y - row.at(-1).y) < 0.01, `${name}: a row is no longer level`)
      now.forEach((row, r) => row.forEach((p, i) => {
        assert.ok(Math.hypot(p.x - rest[r][i].x, p.y - rest[r][i].y) < 14, `${name}: a number moved ${Math.hypot(p.x - rest[r][i].x, p.y - rest[r][i].y).toFixed(1)} px`)
        assert.ok(p.x > 8 && p.x < view.width - 8 && p.y > 8 && p.y < view.height - 4, `${name}: a number left the canvas`)
      }))
    }
    // Reduced motion, or the low level: at once where the layout put it
    assert.equal(rig.update(0.016, true), true)
    seen().flat().forEach((p, i) => assert.ok(Math.hypot(p.x - rest.flat()[i].x, p.y - rest.flat()[i].y) < 0.01))
    assert.equal(rig.update(0.016, true), false)
  }
})

test('fewer units stay centred in their row, in the order of the lane', () => {
  const a = L.arrangement(808, 544)
  for (let n = 1; n <= L.SLOTS; n++) {
    const xs = Array.from({ length: n }, (_, i) => L.slotOf(a, 'mine.melee', i, n).x)
    assert.ok(Math.abs((xs[0] + xs.at(-1)) / 2 - L.rowsCentre(a)) < 1e-9)
    assert.deepEqual(xs, [...xs].sort((p, q) => p - q))
  }
})

/* ── What it reads of the match ── */
const unit = (id, more = {}) => ({ id, attack: 3, defense: 4, effects: [], canAttack: true, hasAttacked: false, turnPlayed: 1, ...more })
const match = (mine, theirs = []) => ({
  turn: 1, turnCount: 5,
  player1: { hp: 30, field: { melee: mine, ranged: [] } }, player2: { hp: 30, field: { melee: theirs, ranged: [] } },
})

test('a unit shows the numbers its card shows: healing in the place of the attack', () => {
  assert.deepEqual(numbersOf(unit('p1_001')), { left: { kind: 'attack', value: 3 }, life: 4 })
  assert.deepEqual(numbersOf(unit('p1_003', { attack: 0, healValue: 5 })), { left: { kind: 'heal', value: 5 }, life: 4 })
  assert.deepEqual(numbersOf({ id: 'p1_001', attack: 0, currentAttack: 2, defense: 1 }), { left: { kind: 'attack', value: 2 }, life: 1 })
})

test('who may act, who waits and who is done, as the auras of the board say it', () => {
  const field = fieldOf(match([
    unit('p1_001_a'),
    unit('p1_004_b', { canAttack: false, hasAttacked: true }),
    unit('p1_006_c', { canAttack: false, turnPlayed: 5 }),
  ], [unit('p2_001_d')]))
  const by = Object.fromEntries(field.units.map(u => [u.id, u]))
  assert.deepEqual([by.p1_001_a.act, by.p1_001_a.kneels], ['ready', false])
  assert.deepEqual([by.p1_004_b.act, by.p1_004_b.kneels], ['attacked', true])
  assert.deepEqual([by.p1_006_c.act, by.p1_006_c.kneels], ['summoned', true])
  assert.equal(by.p2_001_d.act, null, 'the rival cannot act in my turn')
  assert.equal(field.turn, 'mine')
  assert.deepEqual(field.units.filter(u => u.side === 'mine').map(u => [u.index, u.count]), [[0, 3], [1, 3], [2, 3]])
})

test('it only reads the match: the same state gives the same field, and stays as it was', () => {
  const freeze = (o) => { Object.values(o).forEach(v => v && typeof v === 'object' && freeze(v)); return Object.freeze(o) }
  const state = freeze(match([unit('p1_001_a')], [unit('p2_004_b', { effects: [{ effect: 'TAUNT' }] })]))
  assert.deepEqual(fieldOf(state), fieldOf(state))
  assert.deepEqual(fieldOf(state).units.find(u => u.side === 'theirs').signs, ['TAUNT'])
})

test('a fallen hero leaves the altar, and an unknown unit still gets a figure', () => {
  const state = match([unit('rogue_boss_77')])
  assert.equal(fieldOf(state).heroes.length, 2)
  assert.equal(fieldOf({ ...state, player2: { ...state.player2, hp: 0 } }).heroes.length, 1)
  assert.ok(fieldOf(state).units[0].card.id)
})

test('the levels go down together, and none draws fewer pixels than the screen has', () => {
  const [high, medium, low] = B.LEVELS.map(B.budgetOf)
  for (const key of ['ratio', 'texels', 'torches', 'fog']) assert.ok(high[key] >= medium[key] && medium[key] >= low[key], key)
  assert.equal(B.budgetOf(0), high)
  assert.equal(B.budgetOf(2), low)
  for (const level of B.LEVELS) for (const device of [1, 1.5, 2, 3]) assert.ok(B.pixelRatio(level, device) >= 1)
})

/* ── Who may load it ── */
const files = (dir) => readdirSync(dir).flatMap(name => { const path = join(dir, name); return statSync(path).isDirectory() ? files(path) : /\.jsx?$/.test(name) ? [path] : [] })

test('the engine is off unless the address asks for it, and only the studio loads it', () => {
  assert.equal(ENGINE, false)
  const users = []
  for (const file of files(src)) {
    const from = relative(src, file).replaceAll('\\', '/')
    if (from.startsWith('engine/')) continue
    for (const [, path] of readFileSync(file, 'utf8').matchAll(/(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]/g)) {
      const to = relative(src, resolve(dirname(file), path)).replaceAll('\\', '/')
      if (to.startsWith('engine/')) users.push(from)
    }
  }
  assert.deepEqual([...new Set(users)].sort(), ['studio/EngineProof.jsx', 'studio/mount.jsx'])
})
