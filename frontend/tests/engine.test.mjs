// The engine of the battlefield (src/engine): where everything stands on each screen, what it reads of the match, and who may load it.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { load } from './bundle.mjs'

const { layout: L, measure, budget: B, Rig, Vector3, fieldOf, numbersOf, signsOf, aimOf, Pointer, actsOn, cursorOf, BOARDS, LIFE, RELICS, ROOM, relicAt, spotsOf, TILES, scenes, COSMETICS, ENGINE, MATCH_ENGINE, keptAs } = await load(`
export * as layout from './engine/layout.js'
export { measure } from './engine/area.js'
export * as budget from './engine/budget.js'
export { Rig } from './engine/camera.js'
export { Vector3 } from 'three'
export { fieldOf, numbersOf, signsOf } from './engine/field.js'
export { aimOf } from './utils/aim.js'
export { Pointer, actsOn, cursorOf } from './engine/pointer.js'
export { BOARDS } from './engine/boards.js'
export { LIFE } from './engine/boardLife.js'
export { RELICS, ROOM, relicAt, spotsOf } from './engine/relics.js'
export { TILES } from './engine/stone.js'
export * as scenes from './studio/engineScenes.js'
export { PALETTES as COSMETICS } from './utils/cosmeticLook.js'
export { ENGINE, MATCH_ENGINE, keptAs } from './engine/flag.js'
`)
const src = fileURLToPath(new URL('../src', import.meta.url))

// The canvas and the part of it that no panel covers, as measured on the board (CSS px)
const SCREENS = {
  '1366x768': { width: 1185, height: 565, area: { x: 258, y: 13, width: 808, height: 544 } },
  '1366x768, panel of the draws closed': { width: 1185, height: 565, area: { x: 258, y: 13, width: 907, height: 544 } },
  '1920x1080': { width: 1177, height: 822, area: { x: 264, y: 14, width: 888, height: 799 } },
  '768x1024': { width: 733, height: 773, area: { x: 153, y: 17, width: 561, height: 747 } },
  // Phones, with the panels as board-phone.css has them (as printed by scripts/campo/overlaps.mjs)
  '844x390': { width: 832, height: 293, area: { x: 168, y: 5, width: 562, height: 288 } },
  '915x412': { width: 903, height: 311, area: { x: 181, y: 5, width: 620, height: 306 } },
  '640x360': { width: 628, height: 268, area: { x: 158, y: 5, width: 368, height: 263 } },
  '568x320': { width: 556, height: 241, area: { x: 158, y: 5, width: 296, height: 236 } },
  '412x915': { width: 391, height: 631, area: { x: 11, y: 69, width: 369, height: 500 } },
  '390x844': { width: 369, height: 573, area: { x: 10, y: 68, width: 349, height: 443 } },
  '360x640': { width: 339, height: 485, area: { x: 8, y: 66, width: 324, height: 357 } },
  '360x560': { width: 339, height: 415, area: { x: 7, y: 65, width: 326, height: 289 } },
}
const PHONES = ['844x390', '915x412', '640x360', '568x320', '412x915', '390x844', '360x640', '360x560']

test('the hall ends where the hand begins, so that it never hides the mana of a card', () => {
  const at = (left, top, right, bottom) => ({ getBoundingClientRect: () => ({ left, top, right, bottom, width: right - left, height: bottom - top }) })
  const table = (handTop) => ({
    ...at(0, 0, 568, 320), clientLeft: 3, clientTop: 3, clientWidth: 562, classList: { contains: () => false },
    querySelectorAll: (what) => what === '.board-section' ? [at(5, 6, 470, 124), at(5, 124, 470, 247)] : [at(160, 6, 470, 124), at(160, 124, 470, 247)],
    querySelector: (what) => what === '.hand' && handTop !== null ? at(5, handTop, 470, handTop + 62) : null,
  })
  const before = globalThis.document
  globalThis.document = { querySelector: () => null }
  try {
    const down = (handTop) => { const { page, height } = measure(table(handTop)); return page.top + height }
    assert.equal(down(247), 247) // a phone: the hand is right under the rows
    assert.equal(down(249), 249)
    assert.equal(down(260), 251) // with room between them, the hall goes a little past the rows, as it always did
    assert.equal(down(null), 251)
  } finally { globalThis.document = before }
})

/** Every number of a full field, as boxes on the canvas, with the head of its unit. */
function fullField(view) {
  const a = L.arrangement(view.area.width, view.area.height), camera = L.fitCamera(a, view)
  const at = (point) => L.project(camera, point, view.width, view.height)
  const rows = L.ROWS.map(row => Array.from({ length: L.SLOTS }, (_, i) => {
    const slot = L.slotOf(a, row, i, L.SLOTS)
    const plates = L.platesOf(a, L.pixelsPerUnit(camera, slot, view.width, view.height)), front = at({ x: slot.x, y: 0.04, z: slot.z + a.front })
    const box = ({ x, width, height }) => ({ left: front.x + x - width / 2, right: front.x + x + width / 2, top: front.y - height / 2, bottom: front.y + height / 2 })
    return { slot, attack: box(plates.attack), life: box(plates.life), head: at(L.headOf(a, slot)), foot: at({ ...slot, y: 0 }) }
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
      const hero = L.heroOfSide(a, side), head = at(L.heroHeadOf(a, hero)), front = at({ ...hero, z: hero.z + L.PLOT.radius })
      assert.ok(head.y >= area.y - 2 && front.y <= area.y + area.height, `the hero of ${side} leaves the area`)
    }
  })

  test(`no number lies on another, and no row on the numbers behind it: ${name}`, () => {
    const { rows } = fullField(view)
    for (const row of rows) row.forEach((unit, i) => {
      assert.ok(unit.attack.right <= unit.life.left + 1, 'the two numbers of a unit overlap')
      if (row[i + 1]) assert.ok(unit.life.right <= row[i + 1].attack.left + 0.5, 'the numbers of two units overlap')
      const tall = ({ top, bottom }) => bottom - top + 0.01
      assert.ok(tall(unit.attack) >= 17 && tall(unit.life) >= (PHONES.includes(name) ? 20 : 18), 'too small to read at 1×')
    })
    // The head of a near unit may touch the numbers behind it (they are drawn over it), not hide behind them
    for (let r = 1; r < rows.length; r++) {
      const over = rows[r - 1][3].life.bottom - rows[r][3].head.y, tall = rows[r][3].foot.y - rows[r][3].head.y
      assert.ok(over <= Math.max(6, tall * 0.18), `${over.toFixed(0)} px of a figure of ${tall.toFixed(0)} under the numbers of the row behind`)
    }
  })
}

test('on a phone the life of each hero is at their feet, and on nobody\'s numbers', () => {
  for (const [name, view] of Object.entries(SCREENS)) {
    const { a, at, rows } = fullField(view)
    assert.equal(!!a.phone, PHONES.includes(name), name)
    if (!a.phone) continue
    for (const side of ['theirs', 'mine']) {
      const p = at(L.lifeAt(side, L.heroOfSide(a, side))), life = { left: p.x - 12.5, right: p.x + 12.5, top: p.y - 12, bottom: p.y + 12 }
      assert.ok(life.left >= view.area.x && life.right <= view.area.x + view.area.width, `${name}: the life of ${side} leaves the area`)
      for (const box of rows.flat().flatMap(unit => [unit.attack, unit.life])) assert.ok(box.left >= life.right || box.right <= life.left || box.top >= life.bottom || box.bottom <= life.top, `${name}: the life of ${side} is on a number`)
    }
  }
})

test('only a phone changes the numbers: on a desktop they stay as far apart as the arrangement says, and of one size', () => {
  for (const [name, view] of Object.entries(SCREENS)) {
    if (PHONES.includes(name)) continue
    const { a, camera } = fullField(view)
    for (const row of L.ROWS) {
      const per = L.pixelsPerUnit(camera, L.slotOf(a, row, 3, L.SLOTS), view.width, view.height), { attack, life } = L.platesOf(a, per)
      assert.ok(Math.abs(life.x - attack.x - 2 * a.plates * per) < 1e-9, name)
      assert.deepEqual([life.width, life.height], [attack.width, attack.height])
    }
  }
})

/* ── A lord behind their guard, and mine across from them ── */
/** A hero as they are seen: where they stand, their head, their feet and how much of the canvas is theirs across. */
const standing = ({ a, camera, at }, view, side) => {
  const spot = L.heroOfSide(a, side), head = at(L.heroHeadOf(a, spot)), foot = at({ ...spot, y: 0 }), half = (L.pixelsPerUnit(camera, spot, view.width, view.height) * a.heroColumn) / 2
  return { ...spot, head, foot, tall: foot.y - head.y, left: foot.x - half, right: foot.x + half }
}
for (const [name, view] of Object.entries(SCREENS)) {
  test(`the rival's hero at the right, further back and smaller, and mine at the left, both whole: ${name}`, () => {
    const field = fullField(view), { a } = field, { area } = view, lord = standing(field, view, 'theirs'), mine = standing(field, view, 'mine')
    assert.ok(lord.x > 0 && Math.abs(lord.x + mine.x) < 1e-9, 'they do not stand across from each other')
    assert.ok(a.middle - lord.z > (mine.z - a.middle) * 1.25, 'no further back than mine')
    assert.ok(lord.z > a.z['theirs.ranged'] && lord.z < a.z['theirs.melee'], 'out of their own rows')
    assert.ok(lord.scale < mine.scale && lord.tall < mine.tall * 0.9, `${lord.tall.toFixed(0)} px, and mine ${mine.tall.toFixed(0)}`)
    for (const hero of [lord, mine]) assert.ok(hero.left >= area.x - 1 && hero.right <= area.x + area.width + 1 && hero.head.y >= area.y, 'cut by the edge of the free area')
  })

  test(`with 28 on the field nobody is on a hero, and their guard leaves their lord in sight: ${name}`, () => {
    const field = fullField(view), { a, rows } = field, lord = standing(field, view, 'theirs'), [far, front] = rows
    for (const side of ['theirs', 'mine']) for (const { slot } of rows.flat()) {
      const hero = L.heroOfSide(a, side), apart = Math.hypot(slot.x - hero.x, slot.z - hero.z)
      assert.ok(apart >= L.PLOT.radius + 0.35, `a unit at ${apart.toFixed(2)} of the hero of ${side}`)
    }
    assert.ok(far.at(-1).life.right <= lord.left, 'the hero is on the numbers beside them')
    const under = lord.foot.y - Math.min(...front.map(one => one.head.y))
    assert.ok(under <= lord.tall / 6, `${under.toFixed(0)} px of the ${lord.tall.toFixed(0)} of the hero behind the heads of their guard`)
  })
}

test('the fewer the rival has, the nearer to their hero they gather, in their order; mine stay in the middle of their rows', () => {
  for (const { area } of Object.values(SCREENS)) {
    const a = L.arrangement(area.width, area.height), lord = L.heroOfSide(a, 'theirs')
    for (const row of ['theirs.ranged', 'theirs.melee']) {
      const xsOf = (n) => Array.from({ length: n }, (_, i) => L.slotOf(a, row, i, n).x), full = xsOf(L.SLOTS), middle = (xs) => (xs[0] + xs.at(-1)) / 2
      let before = -Infinity
      for (let n = L.SLOTS; n >= 1; n--) {
        const xs = xsOf(n)
        xs.slice(1).forEach((x, i) => assert.ok(Math.abs(x - xs[i] - a.spacing) < 1e-9, 'not a slot apart'))
        assert.ok(xs.at(-1) <= full.at(-1) + 1e-9, `${n} in ${row}: past the end of the row, where their hero stands`)
        assert.ok(middle(xs) >= before - 1e-9 && middle(xs) < lord.x, `${n} in ${row}: further from their hero than when they were more`)
        before = middle(xs)
      }
      assert.ok(middle(xsOf(1)) > middle(full) + a.spacing, 'the last one left guards nobody')
    }
  }
})

test('whoever goes to a hero stops on the side of the middle; a hero crosses the rows between two of who is there, never through them', () => {
  for (const [name, { area }] of Object.entries(SCREENS)) {
    const a = L.arrangement(area.width, area.height), [lord, mine] = ['theirs', 'mine'].map(side => L.heroOfSide(a, side))
    const row = (id, n = L.SLOTS) => Array.from({ length: n }, (_, i) => L.slotOf(a, id, i, n))
    for (const [hero, from] of [[lord, mine], [mine, lord]]) {
      const at = L.strikeFrom(a, from, hero, { plot: true, hero: true })
      assert.ok(Math.abs(at.x) < Math.abs(hero.x) && Math.sign(at.x) === Math.sign(hero.x), `${name}: outside the hall`)
      assert.ok(Math.hypot(at.x - hero.x, at.z - hero.z) >= L.PLOT.radius, 'on their ground')
    }
    // From each hero to the other, and to each one behind the front row of the rival, with both front rows full, half full or with one left
    for (const n of [7, 4, 1]) {
      const fronts = ['theirs.melee', 'mine.melee'].map(id => ({ z: a.z[id], xs: row(id, n).map(slot => slot.x) }))
      const goals = [[mine, lord, true], [lord, mine, true], ...row('theirs.ranged').map(slot => [mine, slot, false]), ...row('mine.ranged').map(slot => [lord, slot, false])]
      for (const [from, target, plot] of goals) {
        const to = L.strikeFrom(a, from, target, { plot, hero: true }), way = L.runBetween(a, from, to, { plot, through: fronts })
        assert.ok(Math.hypot(way(0).x - from.x, way(0).z - from.z) < 1e-9 && Math.hypot(way(1).x - to.x, way(1).z - to.z) < 1e-9, 'it does not go from the one to the other')
        for (const { z, xs } of fronts) for (let k = 0; k < 1; k += 0.004) {
          const one = way(k), next = way(k + 0.004)
          if ((one.z - z) * (next.z - z) > 0) continue
          const apart = Math.min(...xs.map(x => Math.abs(x - one.x)))
          assert.ok(apart > a.spacing * 0.44, `${name}: ${n} in front, a hero goes through one of them, at ${apart.toFixed(2)}`)
        }
      }
    }
  }
})

test('with no room beside the rows, the tab of the next draws lies where nobody ever stands', () => {
  for (const name of ['768x1024', '412x915', '390x844', '360x640', '360x560']) {
    const TAB = { width: PHONES.includes(name) ? 44 : 52, height: 54 } // folded, as engine.css and board-phone.css have it on a tight field
    const view = SCREENS[name], a = L.arrangement(view.area.width, view.area.height), camera = L.fitCamera(a, view), { x, y } = L.nookOf(view)
    const tab = { left: x, right: x + TAB.width, top: y - TAB.height / 2, bottom: y + TAB.height / 2 }
    for (let n = 1; n <= L.SLOTS; n++) {
      const units = L.ROWS.flatMap(row => Array.from({ length: n }, (_, index) => ({ id: `${row}.${index}`, row, index, count: n })))
      for (const { id, figure, numbers } of L.boxesOf(a, camera, view, { units, heroes: ['theirs', 'mine'].map(side => ({ id: side, side })) })) for (const box of [figure, numbers].filter(Boolean)) {
        assert.ok(box.left >= tab.right || box.right <= tab.left || box.top >= tab.bottom || box.bottom <= tab.top, `${name}, ${n} in each row: on ${id}`)
      }
    }
  }
})

test('the figures are bigger than the cards had them, and the heroes bigger than the units', () => {
  const today = { '1366x768': 92, '390x844': 58 } // from the pictures of docs/arte/baseline/engine/antes-*
  for (const [name, before] of Object.entries(today)) {
    const { rows, a, at } = fullField(SCREENS[name])
    for (const row of rows) assert.ok(row[3].foot.y - row[3].head.y > before, `${name}: ${(row[3].foot.y - row[3].head.y).toFixed(0)} px`)
    const hero = L.heroOfSide(a, 'mine')
    assert.ok(at({ ...hero, y: 0 }).y - at(L.heroHeadOf(a, hero)).y > (rows[3][3].foot.y - rows[3][3].head.y) * 1.25)
  }
})

test('the camera slides with the pointer: a few px, the far row one way and the near one the other, both level, and back to rest', () => {
  for (const [name, view] of Object.entries(SCREENS)) {
    const { a, camera, at, rows } = fullField(view), rig = new Rig(camera)
    rig.settle(new Vector3(0, 0, 0))
    assert.equal(rig.update(0.1), false, 'without a pointer nothing moves')
    const seen = () => rows.map(row => row.map(({ slot }) => [at({ x: slot.x, y: 0.04, z: slot.z + a.front }), at({ x: slot.x + a.plates, y: 0.04, z: slot.z + a.front })]).flat())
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

test('fewer of mine stay centred in their row, in the order of the lane', () => {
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

test('a fallen hero leaves the field, and an unknown unit still gets a figure', () => {
  const state = match([unit('rogue_boss_77')])
  assert.equal(fieldOf(state).heroes.length, 2)
  assert.equal(fieldOf({ ...state, player2: { ...state.player2, hp: 0 } }).heroes.length, 1)
  assert.ok(fieldOf(state).units[0].card.id)
})

test('the levels go down together, and none draws fewer pixels than the screen has', () => {
  const [high, medium, low] = B.LEVELS.map(B.budgetOf)
  for (const key of ['ratio', 'texels', 'torches', 'fog', 'motes']) assert.ok(high[key] >= medium[key] && medium[key] >= low[key], key)
  assert.equal(B.budgetOf(0), high)
  assert.equal(B.budgetOf(2), low)
  for (const level of B.LEVELS) for (const device of [1, 1.5, 2, 3]) assert.ok(B.pixelRatio(level, device) >= 1)
})

/* ── What each one is to whoever is choosing ── */
const TAUNT = { effects: [{ effect: 'TAUNT' }] }, IMMUNE = { immuneFirstTurn: true, turnPlayed: 5, effects: [{ effect: 'IMMUNE_FIRST_TURN' }] }
const melee = { type: { name: 'Guerreiro', lane: 'melee' } }, ranged = { type: { name: 'Arqueiro', lane: 'ranged' } }
/** mine and theirs: { melee, ranged }. */
const duel = (mine, theirs, more = {}) => {
  const side = (lanes) => ({ melee: (lanes.melee || []).map(u => ({ ...melee, ...u })), ranged: (lanes.ranged || []).map(u => ({ ...ranged, ...u })) })
  return { turn: 1, turnCount: 5, player1: { hp: 30, hand: [], field: side(mine) }, player2: { hp: 30, hand: [], field: side(theirs) }, ...more }
}
const seen = (state) => { const field = fieldOf(state); return Object.fromEntries([...field.units, ...field.heroes].map(u => [u.id, u.aim])) }

test('an attack: who can be struck is a target, who the rules refuse is barred, my own side is nothing', () => {
  const mine = { melee: [unit('p1_001_a')], ranged: [unit('p1_003_b')] }, theirs = { melee: [unit('p2_001_c')], ranged: [unit('p2_003_d')] }
  const none = duel(mine, theirs)
  assert.equal(aimOf(none), null)
  assert.ok(Object.values(seen(none)).every(aim => aim === null))
  assert.deepEqual(seen({ ...none, selectedCardId: 'p1_001_a' }), { p1_001_a: null, p1_003_b: null, p2_001_c: 'target', p2_003_d: 'barred', 'hero:player1': null, 'hero:player2': 'barred' }, 'the melee row stands in the way')
  assert.deepEqual(seen({ ...none, selectedCardId: 'p1_003_b' }), { p1_001_a: null, p1_003_b: null, p2_001_c: 'target', p2_003_d: 'target', 'hero:player1': null, 'hero:player2': 'target' })
  const guarded = duel(mine, { melee: [unit('p2_001_c', TAUNT), unit('p2_004_e')], ranged: [unit('p2_003_d', IMMUNE)] }, { isMultiplayer: true, selectedCardId: 'p1_003_b' })
  assert.deepEqual(seen(guarded), { p1_001_a: null, p1_003_b: null, p2_001_c: 'target', p2_004_e: 'barred', p2_003_d: 'barred', 'hero:player1': null, 'hero:player2': 'barred' })
  const field = fieldOf(guarded)
  assert.deepEqual([field.aiming, field.units.filter(u => u.selected).map(u => u.id)], ['attack', ['p1_003_b']])
  assert.equal(aimOf({ ...guarded, turn: 2 }), null, 'nobody aims in the turn of the other')
  assert.equal(aimOf({ ...guarded, selectedCardId: 'p2_001_c' }), null, 'nor with a unit that is not theirs')
})

test('a heal, a power and a spell each aim at who they allow', () => {
  const mine = { melee: [unit('p1_001_a')], ranged: [unit('p1_003_b', { healValue: 3 })] }, theirs = { melee: [unit('p2_001_c', IMMUNE)], ranged: [unit('p2_003_d')] }
  const aiming = (targeting, more = {}) => duel(mine, theirs, { isMultiplayer: true, targeting: { playerUsing: 'player1', ...targeting }, ...more })
  const heal = aiming({ healingActive: true, healerId: 'p1_003_b' })
  assert.deepEqual(seen(heal), { p1_001_a: 'target', p1_003_b: 'target', p2_001_c: null, p2_003_d: null, 'hero:player1': 'target', 'hero:player2': null })
  assert.deepEqual(fieldOf(heal).units.filter(u => u.selected).map(u => u.id), ['p1_003_b'])
  const fire = aiming({ active: true, power: { effect: 'damage' } })
  assert.deepEqual(seen(fire), { p1_001_a: null, p1_003_b: null, p2_001_c: 'barred', p2_003_d: 'target', 'hero:player1': null, 'hero:player2': 'target' })
  assert.equal(fieldOf(fire).heroes.find(h => h.side === 'mine').selected, true, 'the hero is the one acting')
  assert.equal(seen(aiming({ active: true, power: { effect: 'damage', unitsOnly: true } }))['hero:player2'], 'barred')
  const blessing = { id: 'spell', kind: 'spell', effects: [{ effect: 'SPELL_BUFF', target: 'allyUnit' }] }
  const spell = aiming({ active: true, power: { spellCardId: 'spell', aim: 'allyUnit' } })
  spell.player1.hand = [blessing]
  assert.deepEqual(seen(spell), { p1_001_a: 'target', p1_003_b: 'target', p2_001_c: null, p2_003_d: null, 'hero:player1': 'barred', 'hero:player2': null })
  const second = aiming({ active: true, power: { effect: 'double_shot' }, firstTarget: { cardId: 'p2_003_d' } })
  assert.deepEqual(fieldOf(second).units.filter(u => u.picked).map(u => u.id), ['p2_003_d'])
  assert.deepEqual(fieldOf(aiming({ active: true, power: { effect: 'double_shot' }, firstTarget: { isHero: true, heroKey: 'player2' } })).heroes.map(h => h.picked), [false, true])
})

test('a choice is over as soon as its move is on its way, and only that one', () => {
  const mine = { melee: [unit('p1_001_a')], ranged: [unit('p1_003_b', { healValue: 3 })] }, theirs = { melee: [unit('p2_001_c')] }
  const aiming = (targeting, animation, more = {}) => fieldOf(duel(mine, theirs, { targeting: { playerUsing: 'player1', ...targeting }, animation: { active: true, ...animation }, ...more })).aiming
  const heal = { healingActive: true, healerId: 'p1_003_b' }, fire = { active: true, power: { id: 'hero_mage_1', effect: 'damage' } }
  assert.equal(aiming(heal, { actorId: 'p1_003_b' }), null)
  assert.equal(aiming(fire, { powerId: 'hero_mage_1' }), null)
  assert.equal(aiming(heal, { attackerId: 'p1_001_a' }), 'heal', 'another blow is landing: the next choice shows already')
  assert.equal(aiming(fire, { attackerId: 'p1_001_a' }), 'power')
  assert.equal(aiming({}, { attackerId: 'p1_003_b' }, { selectedCardId: 'p1_001_a' }), 'attack')
  assert.equal(aiming(heal, { active: false, actorId: 'p1_003_b' }), 'heal')
})

test('the signs: first who draws the blows, then what guards or holds; an immunity that is over guards nobody', () => {
  const effects = ['CHARGE', 'IMMUNE_FIRST_TURN', 'SHIELDED', 'TAUNT', 'FROZEN', 'CHARGE'].map(effect => ({ effect }))
  assert.deepEqual(signsOf({ effects }, true), ['TAUNT', 'FROZEN', 'SHIELDED', 'IMMUNE_FIRST_TURN', 'CHARGE'])
  assert.deepEqual(signsOf({ effects }, false), ['TAUNT', 'FROZEN', 'SHIELDED', 'CHARGE'])
  const field = fieldOf(match([unit('p1_001_a', IMMUNE), unit('p1_004_b', { effects: [{ effect: 'SHIELDED' }] }), unit('p1_006_c', { effects: [{ effect: 'FROZEN' }], canAttack: false })]))
  assert.deepEqual(field.units.map(u => [u.immune, u.shielded, u.frozen]), [[true, false, false], [false, true, false], [false, false, true]])
})

test('the scenes of the proof show every state, and change nothing of the match they copy', () => {
  const freeze = (o) => { Object.values(o).forEach(v => v && typeof v === 'object' && freeze(v)); return Object.freeze(o) }
  const row = (side, from) => Array.from({ length: 7 }, (_, i) => unit(`${side}_00${1 + (i % 8)}_${from}${i}`))
  const state = freeze(duel({ melee: row('p1', 'm'), ranged: row('p1', 'r').map((u, i) => (i === 1 ? { ...u, healValue: 3 } : u)) }, { melee: row('p2', 'm'), ranged: row('p2', 'r') }))
  const field = fieldOf(scenes.choosing(scenes.withStates(scenes.afterSomeBlows(state)), 'attack'))
  for (const key of ['immune', 'shielded', 'frozen', 'selected', 'kneels']) assert.ok(field.units.some(u => u[key]), key)
  for (const aim of ['target', 'barred']) assert.ok(field.units.some(u => u.aim === aim), aim)
  for (const act of ['ready', 'attacked', 'summoned']) assert.ok(field.units.some(u => u.act === act), act)
  assert.equal(fieldOf(scenes.choosing(state, 'heal')).aiming, 'heal')
})

/* ── Who is under the pointer ── */
for (const [name, view] of Object.entries(SCREENS)) {
  test(`every unit is found by its body and by its numbers, on a full field: ${name}`, () => {
    const a = L.arrangement(view.area.width, view.area.height), camera = L.fitCamera(a, view)
    const units = L.ROWS.flatMap(row => Array.from({ length: L.SLOTS }, (_, index) => ({ id: `${row}.${index}`, row, index, count: L.SLOTS })))
    const heroes = ['theirs', 'mine'].map(side => ({ id: `hero.${side}`, side }))
    const boxes = L.boxesOf(a, camera, view, { units, heroes })
    assert.equal(boxes.length, 30)
    for (const { id, figure, numbers } of boxes) {
      const x = (figure.left + figure.right) / 2
      if (numbers) for (const at of [numbers.left + 3, numbers.right - 3]) assert.equal(L.pickAt(boxes, at, (numbers.top + numbers.bottom) / 2), id, `the numbers of ${id}`)
      assert.equal(L.pickAt(boxes, x, figure.top + ((numbers?.top ?? figure.bottom) - figure.top) * 0.45), id, `the body of ${id}`)
    }
    assert.equal(L.pickAt(boxes, 1, 1), null)
  })
}

test('one that has moved is found where it is now', () => {
  const view = SCREENS['1366x768'], a = L.arrangement(view.area.width, view.area.height), camera = L.fitCamera(a, view)
  const units = [{ id: 'one', row: 'mine.melee', index: 0, count: 1 }], from = L.slotOf(a, 'mine.melee', 0, 1)
  const at = (boxes) => { const f = boxes[0].figure; return [(f.left + f.right) / 2, f.top + 20] }
  const still = L.boxesOf(a, camera, view, { units, heroes: [] }), away = L.boxesOf(a, camera, view, { units, heroes: [] }, () => ({ ...from, x: from.x + 2, y: 0.2 }))
  assert.equal(L.pickAt(still, ...at(still)), 'one')
  assert.equal(L.pickAt(away, ...at(still)), null)
  assert.equal(L.pickAt(away, ...at(away)), 'one')
})

/** A field where everybody's name is their x: 'a' from 0 to 9, 'b' from 10 to 19, nobody after 20. */
function pointing(t, acts = () => true) {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const said = []
  const pointer = new Pointer({
    at: (x) => (x < 10 ? 'a' : x < 20 ? 'b' : null), acts,
    onHover: (id) => said.push(`over ${id}`), onDescribe: (id) => said.push(`tell ${id}`), onPick: (id) => said.push(`pick ${id}`),
  })
  return { pointer, heard: () => said.splice(0) }
}
const mouse = (x) => ({ x, y: 0, mouse: true }), finger = (x) => ({ x, y: 0, mouse: false })

test('the mouse: who it is on stands out and is described, and a click chooses them', (t) => {
  const { pointer, heard } = pointing(t)
  pointer.move(mouse(5)); pointer.move(mouse(6))
  assert.deepEqual(heard(), ['over a', 'tell a'])
  pointer.down(mouse(6)); pointer.up(); pointer.click(mouse(6))
  assert.deepEqual(heard(), ['tell null', 'pick a'], 'what comes next is not behind its description')
  pointer.move(mouse(7)); pointer.refresh()
  assert.deepEqual(heard(), [], 'nor while the mouse is still on it')
  pointer.move(mouse(15))
  assert.deepEqual(heard(), ['over b', 'tell b'])
  pointer.move(mouse(5))
  assert.deepEqual(heard(), ['over a', 'tell a'], 'it is read again when the mouse comes back')
  pointer.move(mouse(15)); heard()
  pointer.click(mouse(25))
  pointer.leave()
  assert.deepEqual(heard(), ['over null', 'tell null'])
})

test('a finger: held it describes and chooses nobody; a tap chooses; whoever a tap does nothing to is described for a while', (t) => {
  const { pointer, heard } = pointing(t, (id) => id === 'a')
  pointer.down(finger(5)); t.mock.timers.tick(349)
  assert.deepEqual(heard(), [])
  t.mock.timers.tick(1)
  assert.deepEqual(heard(), ['tell a'])
  pointer.up(); pointer.click(finger(5))
  assert.deepEqual(heard(), ['tell null'])
  pointer.down(finger(5)); pointer.up(); pointer.click(finger(5))
  assert.deepEqual(heard(), ['pick a'])
  pointer.down(finger(15)); pointer.up(); pointer.click(finger(15))
  assert.deepEqual(heard(), ['tell b'])
  t.mock.timers.tick(3000)
  assert.deepEqual(heard(), ['tell null'])
  pointer.down(finger(5)); pointer.move(finger(40)); t.mock.timers.tick(1000)
  assert.deepEqual(heard(), [], 'a finger that drags holds nobody')
})

test('a tap the page was too busy to see in time is still a tap', (t) => {
  const { pointer, heard } = pointing(t)
  pointer.down({ ...finger(5), time: 1000 }); t.mock.timers.tick(500)
  assert.deepEqual(heard(), ['tell a'], 'the page only knows that time has gone by')
  pointer.up(1080); pointer.click(finger(5))
  assert.deepEqual(heard(), ['tell null', 'pick a'])
  pointer.down({ ...finger(5), time: 2000 }); t.mock.timers.tick(500)
  pointer.up(2500); pointer.click(finger(5))
  assert.deepEqual(heard(), ['tell a', 'tell null'], 'and a long press chooses nobody')
})

test('when somebody moves, who is under a still mouse is another', () => {
  let from = 0
  const said = []
  const pointer = new Pointer({ at: (x) => (x >= from && x < from + 10 ? 'a' : null), acts: () => false, onHover: (id) => said.push(id), onDescribe: () => {}, onPick: () => {} })
  pointer.move(mouse(5))
  from = 50
  pointer.refresh()
  assert.deepEqual(said, ['a', null])
})

test('when whoever a tap described leaves the field, the description leaves too', (t) => {
  const { pointer, heard } = pointing(t, () => false)
  pointer.down(finger(5)); pointer.up(); pointer.click(finger(5))
  assert.deepEqual(heard(), ['tell a'])
  pointer.refresh(() => true)
  assert.deepEqual(heard(), [])
  pointer.refresh(() => false)
  assert.deepEqual(heard(), ['tell null'])
})

test('a click does something on who may act and on who is being aimed at, as with the cards', () => {
  const state = duel({ melee: [unit('p1_001_a'), unit('p1_004_b', { canAttack: false, hasAttacked: true })] }, { melee: [unit('p2_001_c')], ranged: [unit('p2_003_d')] })
  const rest = fieldOf(state), aimed = fieldOf({ ...state, selectedCardId: 'p1_001_a' }), healing = fieldOf({ ...state, targeting: { playerUsing: 'player1', healingActive: true, healerId: 'p1_001_a' } })
  assert.deepEqual(['p1_001_a', 'p1_004_b', 'p2_001_c', 'hero:player2', null].map(id => actsOn(rest, id)), [true, false, false, false, false])
  assert.deepEqual(['p1_001_a', 'p1_004_b', 'p2_001_c', 'p2_003_d', 'hero:player2'].map(id => actsOn(aimed, id)), [true, false, true, true, true], 'a refusal says why')
  assert.deepEqual(['p1_004_b', 'p2_001_c'].map(id => actsOn(healing, id)), [true, true])
  assert.deepEqual(['p1_001_a', 'p1_004_b', 'p2_001_c', 'p2_003_d', null].map(id => cursorOf(aimed, id)), ['pointer', 'default', 'crosshair', 'not-allowed', 'default'])
})

/* ── What each one wears ── */
test('every board on sale has its hall: a floor that exists, four flames, a light no stronger than the plain one', () => {
  const server = readFileSync(join(src, '../../backend/src/main/java/com/neverlucky/login/cosmetics/CosmeticCatalog.java'), 'utf8')
  const sold = [...new Set([...server.matchAll(/"(board_[a-z_]+)"/g)].map(m => m[1]))].sort()
  assert.ok(sold.length >= 9)
  assert.deepEqual(Object.keys(BOARDS).sort(), sold)
  for (const [id, board] of Object.entries(BOARDS)) {
    assert.ok(TILES.includes(board.tile), `${id}: ${board.tile}`)
    assert.equal(board.flame.length, 4, id)
    assert.equal(Math.max(...board.light), 1, id)
    assert.ok(board.tint.every(v => v >= 0.55 && v <= 1.35), `${id}: a stone, not a light`)
  }
  assert.deepEqual(fieldOf(match([]), { looks: { mine: { board: 'board_solar' }, theirs: {} } }).boards, { mine: 'board_solar', theirs: null })
})

test('every board is alive: its floor and its wall, in words the graphics card does not keep for itself, its air and its picture in the shop', () => {
  assert.deepEqual(Object.keys(LIFE).sort(), Object.keys(BOARDS).sort())
  const kept = 'long|short|double|half|fixed|unsigned|input|output|active|common|partition|filter|sample|flat|smooth|cast|using|sizeof|volatile|public|static|extern|external|interface|noinline|inline|goto|switch|default|template|this|packed|resource|patch|enum|union|class|asm|layout|invariant|centroid|superp|namespace'
  for (const [id, parts] of Object.entries(LIFE)) {
    for (const part of ['floor', 'wall']) {
      assert.match(parts[part], /^vec4 life\(vec2 p\) \{/, `${id} ${part}`)
      const code = parts[part].replace(/\/\/.*|\/\*[\s\S]*?\*\//g, ''), named = code.match(new RegExp(`\\b(?:${kept})\\b`))
      assert.equal(named, null, `${id} ${part}: ${named}`)
      assert.equal((code.match(/[({[]/g) || []).length, (code.match(/[)}\]]/g) || []).length, `${id} ${part}: closed`)
      assert.ok(/\bT\b/.test(code), `${id} ${part} moves`)
    }
    const many = BOARDS[id].air.reduce((sum, [, n]) => sum + n, 0)
    assert.ok(BOARDS[id].air.length >= 3 && many >= 40 && many <= 64, `${id}: ${many} in the air`)
    const strip = statSync(join(src, `../public/holo/boards/${id}.webp`)).size
    assert.ok(strip > 20e3 && strip < 200 * 1024, `${id}: ${strip}`)
  }
})

test('what stands on the boards fits in its room, and stands where nobody does and before nobody, on any screen', () => {
  assert.deepEqual(Object.keys(RELICS).sort(), Object.keys(BOARDS).sort())
  for (const [id, both] of Object.entries(RELICS)) for (const which of ['great', 'small']) {
    const { geometry } = relicAt(both[which]), { position: p, aLive, aGlow } = geometry.attributes
    assert.ok(p.count / 3 < 3000, `${id} ${which}: ${p.count / 3}`)
    let wide = 0, tall = 0, lit = 0
    for (let i = 0; i < p.count; i++) { wide = Math.max(wide, Math.hypot(p.getX(i), p.getZ(i))); tall = Math.max(tall, p.getY(i) + aLive.getW(i)); lit = Math.max(lit, aGlow.getX(i)) }
    assert.ok(wide <= ROOM[which].radius && tall <= ROOM[which].height, `${id} ${which}: ${wide} ${tall}`)
    assert.ok(lit > 0 || both[which].fires, `${id} ${which} gives no light`)
  }
  for (const [screen, view] of Object.entries(SCREENS)) {
    const { width, height } = view, a = L.arrangement(view.area.width, view.area.height), camera = L.fitCamera(a, view), heroes = ['mine', 'theirs'].map(side => ({ id: side, side }))
    const units = L.ROWS.flatMap(row => Array.from({ length: L.SLOTS }, (_, index) => ({ id: `${row}${index}`, row, index, count: L.SLOTS })))
    const boxes = L.boxesOf(a, camera, { width, height }, { units, heroes })
    const bad = []
    for (const s of spotsOf(a, a.z['theirs.ranged'] - 1.15)) {
      const room = ROOM[s.which], r = room.radius * s.size, name = `${screen}: ${s.side} ${s.which} ${s.x.toFixed(1)},${s.z.toFixed(1)}`
      for (const u of units) { const at = L.slotOf(a, u.row, u.index, u.count); assert.ok(Math.hypot(at.x - s.x, at.z - s.z) > r + L.BASE.radius * 0.95, `${name} on ${u.id}`) }
      for (const { side } of heroes) { const at = L.heroOfSide(a, side); assert.ok(Math.hypot(at.x - s.x, at.z - s.z) > r + L.PLOT.radius * 0.9, `${name} on the ground of ${side}`) }
      // On the canvas, whoever stands behind it is not covered
      const foot = L.project(camera, { x: s.x, y: 0, z: s.z + r }, width, height), head = L.project(camera, { x: s.x, y: room.height * s.size, z: s.z }, width, height), half = r * L.pixelsPerUnit(camera, { ...s, y: 0 }, width, height)
      for (const box of boxes) if (box.z < s.z) {
        const body = box.numbers || box.figure, across = Math.min(head.x + half, body.right) - Math.max(head.x - half, body.left), down = Math.min(foot.y, body.bottom) - Math.max(head.y, body.top)
        if (!(across <= 2 || down <= 2)) bad.push(`${name} before ${box.id}: ${across.toFixed(0)}x${down.toFixed(0)}`)
      }
    }
    assert.deepEqual(bad, [])
  }
})

/* ── Who may load it ── */
const files = (dir) => readdirSync(dir).flatMap(name => { const path = join(dir, name); return statSync(path).isDirectory() ? files(path) : /\.jsx?$/.test(name) ? [path] : [] })

test('the engine draws the matches unless it is told not to, the answer holds, and only the studio, the match and the heroes of the menu load it', () => {
  assert.equal(ENGINE, false)
  assert.equal(MATCH_ENGINE, false)
  const kept = new Map(), store = { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) }
  assert.deepEqual([null, '', null, '0', null].map(word => keptAs(word, store)), [true, true, true, false, false])
  assert.equal(keptAs('', store), true)
  const shut = { getItem() { throw new Error('private') }, setItem() { throw new Error('private') } }
  assert.deepEqual([null, '', '0'].map(word => keptAs(word, shut)), [true, true, false])
  const users = []
  for (const file of files(src)) {
    const from = relative(src, file).replaceAll('\\', '/')
    if (from.startsWith('engine/')) continue
    for (const [, path] of readFileSync(file, 'utf8').matchAll(/(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]/g)) {
      const to = relative(src, resolve(dirname(file), path)).replaceAll('\\', '/')
      if (to.startsWith('engine/')) users.push(from)
    }
  }
  assert.deepEqual([...new Set(users)].sort(), ['components/EngineField.jsx', 'menu/MenuHeroes.jsx', 'studio/EngineProof.jsx', 'studio/boardViews.js', 'studio/mount.jsx', 'studio/weaponStrips.js'])
  // The menu takes only its three heroes, and once it is on screen: never with itself
  const hall = readFileSync(join(src, 'menu/MenuHeroes.jsx'), 'utf8')
  assert.ok(/import\('\.\.\/engine\/menuStage\.js'\)/.test(hall) && !/from '\.\.\/engine\//.test(hall))
  // The match downloads it only while it is on: never with the board, and never with the portal
  const edge = readFileSync(join(src, 'components/EngineField.jsx'), 'utf8')
  assert.ok(/import\('\.\.\/engine\/Battlefield\.jsx'\)/.test(edge) && !/from '\.\.\/engine\/(?!flag)/.test(edge))
  // And while it is on, nothing asks for the canvas of the cards' effects (PixiJS)
  const screen = readFileSync(join(src, 'screens/AppScreen.jsx'), 'utf8')
  assert.ok(/key === 'SHOP' \|\| \(toMatch && !engine\.on\)\) && <Suspense fallback=\{null\}><CombatFXCanvas/.test(screen))
  const pixi = files(src).filter(file => /CombatFX(\.jsx)?['"]/.test(readFileSync(file, 'utf8'))).map(file => relative(src, file).replaceAll('\\', '/'))
  assert.deepEqual(pixi.sort(), ['components/SkinPeek.jsx', 'screens/AppScreen.jsx'])
})
