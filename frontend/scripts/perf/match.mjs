/*
 * A match played on the field of the engine, in the game as it is published (not in the studio):
 *   npm run build && node scripts/perf/match.mjs [desktop|phone]
 * ?perf in a hidden browser (browser.mjs), driven by the mouse or by a finger over the hall: choosing,
 * changing one's mind, striking once however many times it is clicked, a spell with a target, the hero, the
 * rival's turn, the modes that have rules of their own, and the field of the cards coming back in the middle
 * of the match when the engine is lost. Then the way back (?engine=0): nothing of the engine is
 * downloaded. The matches online send the same moves to the server, which is not here: they are not covered.
 * One line per check; it leaves with 1 if any of them fail.
 */
import { fileURLToPath } from 'node:url'
import { fillBoard, session, sleep, until, viewOf } from './browser.mjs'

const root = fileURLToPath(new URL('../..', import.meta.url)), profile = process.argv[2] || 'desktop'
const VIEW = viewOf(profile), PORT = 4181 + (VIEW.mobile ? 1 : 0), from = Date.now()
const harness = session({ port: PORT, debug: PORT + 5200 })
let failed = 0
const check = (what, ok, more = '') => { if (!ok) failed++; console.log(`${ok ? 'ok     ' : 'FAILED '} ${String(Math.round((Date.now() - from) / 1000)).padStart(3)} s  ${what}${more ? ` (${more})` : ''}`) }

const HELP = `(() => {
  const s = () => window.__nlPerf.state(), units = (p) => [...p.field.melee, ...p.field.ranged]
  window.__nl = {
    life: () => units(s().player2).reduce((a, c) => a + c.defense, 0),
    see: () => ({ field: window.__nlPerf.field(), turn: s().turn, chosen: s().selectedCardId, aiming: !!s().targeting.active, busy: !!s().animation?.active, over: s().gameOver, life: __nl.life(), hero: s().player2.hp, log: s().gameLog?.length,
      marks: document.querySelectorAll('.lane-cards > [data-card-id]').length, cards: document.querySelectorAll('.card.card-field').length, told: document.querySelector('.floating-info strong')?.textContent ?? null, notice: document.querySelector('.online-notice')?.textContent ?? null }),
    pick: (key, lane, i) => { const c = s()[key].field[lane][i]; return c && { id: c.id, name: c.name, defense: c.defense, ...window.__nlPerf.spot('card:' + c.id) } },
    unit: (id) => { const c = [...units(s().player1), ...units(s().player2)].find(u => u.id === id); return c ? { defense: c.defense, canAttack: c.canAttack } : null },
    hand: (effect) => { const i = s().player1.hand.findIndex(c => c.effects?.some(e => e.effect === effect)); if (i < 0) return null; const el = document.querySelector('.hand [data-card-id="' + s().player1.hand[i].id + '"]'), r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + Math.min(r.height / 2, innerHeight - r.top - 6) } },
  }
})()`

try {
  await harness.preview(root)
  const cdp = await harness.launch(VIEW), run = cdp.evaluate, see = () => run('__nl.see()')
  const go = async (query) => { await cdp.send('Page.navigate', { url: `http://localhost:${PORT}/?perf${query}` }); await fillBoard(cdp); await run(HELP) }
  const press = async ({ x, y }) => {
    // (both at once: with the page slow, waiting for the first to be answered would make it a finger held down)
    if (VIEW.mobile) { await Promise.all([cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }), cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })]); return }
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y })
    for (const type of ['mousePressed', 'mouseReleased']) await cdp.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 })
  }
  // (a new match takes the engine a moment: until its figures stand, nobody has a place)
  const pick = async (key, lane, i) => { let it = null; await until(async () => (it = await run(`__nl.pick('${key}', '${lane}', ${i})`))?.x !== undefined, 15000, `${key} ${lane} ${i} to stand`); return it }
  // A touch becomes a click when the browser says so: a busy machine takes its time
  const soon = (what) => until(async () => what(await see()), 2500, 'it').then(() => true, () => false)
  // A card of the hand once it has been still for a second: just dealt, it waits for its turn and then flies there
  const inHand = async (effect) => {
    let at = await run(`__nl.hand('${effect}')`)
    for (let i = 0, still = 0; at && i < 60; i++) { await sleep(200); const now = await run(`__nl.hand('${effect}')`); if (now && Math.hypot(now.x - at.x, now.y - at.y) < 1) { if (++still === 5) return now } else still = 0; at = now }
    return at
  }
  const calm = async () => { await until(async () => !(await see()).busy, 8000, 'the move to end'); await sleep(1500) }

  await go('') // nobody has to ask for it
  await until(async () => (await see()).field === 'engine', 60000, 'the engine')
  await sleep(1200)
  let now = await see()
  check('the engine draws the field, and no card is under it', now.field === 'engine' && now.marks === 28 && now.cards === 0, `${now.marks} marks, ${now.cards} cards`)

  if (!VIEW.mobile) {
    const it = await pick('player2', 'melee', 2)
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: it.x, y: it.y }); await sleep(300)
    check('the mouse on a unit describes it', !!(await see()).told, (await see()).told)
  }
  const mine = await pick('player1', 'melee', 2)
  await press(mine);
  check('one of mine is chosen', await soon(s => s.chosen === mine.id))
  await sleep(350)
  await press(await pick('player1', 'melee', 2));
  check('and let go with another click', await soon(s => s.chosen === null))
  await sleep(350)

  await press(mine); await soon(s => s.chosen === mine.id)
  const foe = await pick('player2', 'melee', 5), before = await see()
  await press(foe); await press(foe); await press(foe)
  check('the blow is on its way at once', await soon(s => s.busy || s.life < before.life))
  await calm()
  const struck = await run(`__nl.unit('${foe.id}')`), who = await run(`__nl.unit('${mine.id}')`)
  now = await see()
  check('clicked three times, it lands once', before.life - now.life === Math.min(foe.defense, 4) && (struck?.defense ?? 0) === foe.defense - 4, `${foe.name}: ${foe.defense} to ${struck?.defense ?? 'gone'}`)
  check('who has struck cannot strike again', !who || !who.canAttack)

  let card = await inHand('SPELL_DAMAGE')
  for (let i = 0; !card && i < 8; i++) { await run('window.__nlPerf.deal()'); await sleep(900); card = await inHand('SPELL_DAMAGE') }
  if (card) {
    await press(card)
    const asks = await soon(s => s.aiming)
    check('a spell from the hand asks for its target', asks, asks ? '' : JSON.stringify({ ...await see(), touched: await run(`(() => { const e = document.elementFromPoint(${card.x}, ${card.y}); return e?.closest('[data-card-id]')?.dataset.cardId ?? e?.className })()`) }))
    await run(`document.querySelector('.targeting-message .btn-danger').click()`); await sleep(300)
    check('and can be taken back', !(await see()).aiming)
    await sleep(400); await press(await inHand('SPELL_DAMAGE')); await soon(s => s.aiming)
    const was = await see()
    await press(await pick('player2', 'ranged', 3)); await calm()
    check('aimed at a unit, it strikes it', (await see()).life < was.life, `${was.life} to ${(await see()).life}`)
  } else check('a spell from the hand asks for its target', false, 'none came')

  /* With rules of their own: a challenge (taunt, immunity), the Story and the tutorial, each as another match; and nobody in the way of the hero */
  const mode = async (name, more) => {
    await run(`window.__nlPerf.fill({ fresh: true, more: ${more} })`); await sleep(1600)
    const at = await see(), a = await pick('player1', 'melee', 1)
    await press(a)
    const chose = await soon(s => s.chosen === a.id)
    await press(await pick('player2', 'melee', 3)); await calm()
    const then = await see()
    check(`${name}: the same field, and a blow lands`, at.field === 'engine' && at.cards === 0 && chose && then.life < at.life, `${at.life} to ${then.life}`)
  }
  await mode('a challenge', `{ challenge: { level: 3 } }`)
  await mode('the tutorial', `{ tutorialMode: true, tutorialStep: 4 }`)
  await run(`window.__nlPerf.fill({ fresh: true }); 0`); await sleep(500)
  await run(`(() => { const s = window.__nlPerf.state(); window.__nlPerf.fill({ fresh: true, more: { player2: { ...s.player2, field: { melee: [], ranged: [] } } } }) })()`); await sleep(1600)
  now = await see()
  await press(await pick('player1', 'melee', 4)); await sleep(350)
  await press(await run(`window.__nlPerf.spot('hero:player2')`)); await calm()
  check('with nobody in the way, the hero is struck', (await see()).hero < now.hero, `${now.hero} to ${(await see()).hero}`)

  await run(`window.__nlPerf.fill({ fresh: true })`); await sleep(1500)
  await run(`document.querySelector('.end-turn').click()`); await sleep(600)
  check("the rival's turn comes", (await see()).turn !== 1)
  await until(async () => { const s = await see(); return s.over || (s.turn === 1 && !s.busy) }, 60000, 'my turn again')
  check('it plays on the field and gives the turn back', (await see()).field === 'engine' && !(await see()).over)
  await run(`window.__nlPerf.fill({ fresh: true })`); await sleep(1500)
  const contexts = await run(`[...document.querySelectorAll('canvas')].filter(c => c.width * c.height > 4096 && (c.getContext('webgl2') || c.getContext('webgl'))).map(c => c.className || c.parentElement.className)`)
  check('one WebGL context, of the engine', contexts.length === 1 && /battlefield/.test(contexts[0]), contexts.join(', '))

  const asked = () => run(`performance.getEntriesByType('resource').map(e => new URL(e.name).pathname).filter(p => /(CombatFX|WebGLRenderer|browserAll)-/.test(p))`)
  check('nothing of the canvas of the cards (PixiJS) was downloaded', !(await asked()).length, (await asked()).join(', '))
  const moving = await run(`[...new Set(document.getAnimations().filter(a => a.effect.getTiming().iterations === Infinity && document.querySelector('.board-root')?.contains(a.effect.target) && a.effect.target.closest('.ambient-fx, .board-fx, .lane, .field-row')).map(a => a.animationName))]`)
  check('no endless animation of the page on the field', !moving.length, moving.join(', '))

  /* The engine is lost for good, with a unit chosen: the cards are back in the same match */
  const last = await pick('player1', 'melee', 3)
  await press(last); await sleep(300)
  for (let i = 0; i < 5 && (await see()).field === 'engine'; i++) {
    await run(`(() => { const gl = document.querySelector('.battlefield canvas')?.getContext('webgl2'), x = gl?.getExtension('WEBGL_lose_context'); if (x) { x.loseContext(); setTimeout(() => x.restoreContext(), 400) } })()`)
    await sleep(2600)
  }
  await sleep(1500)
  now = await see()
  check('the engine lost, the cards are back in the same match', now.field === 'cards' && now.cards === 28 && now.chosen === last.id, `${now.cards} cards`)
  check('and so is the canvas their effects are drawn on', await until(() => run('window.__nlPerf.pixiCount() !== null'), 60000, 'it').then(() => true, () => false))
  await run(`document.querySelectorAll('.board-top .lane-melee .card.card-field')[1].click()`); await calm()
  check('and the blow that was being aimed lands from them', (await see()).life < now.life, `${now.life} to ${(await see()).life}`)

  await go('&engine=0')
  await sleep(2500)
  await until(async () => (await see()).cards === 28, 60000, 'the cards').catch(() => {})
  const got = await run(`performance.getEntriesByType('resource').map(e => new URL(e.name).pathname).filter(p => /Battlefield-/.test(p))`)
  now = await see()
  check('told not to, the game is the one of the cards and downloads nothing of the engine', now.field === 'cards' && now.cards === 28 && !got.length, got.join(', '))
  await go('')
  check('and so it stays', (await see()).field === 'cards')
  await go('&engine')
  check('until it is asked for again', await until(async () => (await see()).field === 'engine', 60000, 'the engine').then(() => true, () => false))
  const said = [...new Set(cdp.errors)].filter(e => !/context (was )?lost/i.test(e))
  check('the page had no error', !said.length, said.slice(0, 5).join(' | '))
  await cdp.send('Browser.close').catch(() => {})
  cdp.close()
} catch (error) { failed++; console.log(`FAILED  ${error.stack}`) } finally { harness.cleanup() }
console.log(failed ? `${failed} failed` : 'all of them passed')
setTimeout(() => process.exit(failed ? 1 : 0), 300)
