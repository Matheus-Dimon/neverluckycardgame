/*
 * What covers what on the battlefield of a phone: opens the board of ?perf, full on both sides, at each size
 * and in each state, asks the page where every number, button, card and panel is, and lists the ones that lie
 * over each other, leave the screen, are cut by their own panel or are too small for a finger.
 *
 *   npm run build && node scripts/campo/overlaps.mjs                       # every size, every state
 *   node scripts/campo/overlaps.mjs 390x844 844x390 --dist=dist-antes --out=<dir for the pictures>
 *
 * --states=repouso,escolhida,mira,rival: only some of them. --engine=0: the field of cards, without the engine.
 * --looks=skin_mago_sombra,skin_mago_astral: what my hero and the rival's wear (a tall one takes more room).
 * --port=<n>: to run several at once (it takes that port and the one 100 above it). It ends with 1 if a life
 * or a number of the hand is covered or cut, a button cannot be touched whole, or the aim does not open.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { session, sleep, until, viewOf } from '../perf/browser.mjs'

const root = fileURLToPath(new URL('../..', import.meta.url))
const args = process.argv.slice(2), option = (name, or) => args.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const SIZES = args.filter(a => /^\d+x\d+$/.test(a))
const VIEWS = SIZES.length ? SIZES : ['360x560', '360x640', '390x844', '412x915', '568x320', '640x360', '844x390', '915x412', '768x1024', '1366x768']
const PORT = Number(option('port', 4183)), OUT = option('out', null) && resolve(root, option('out'))
const STATES = (option('states', 'repouso,escolhida,mira,rival')).split(',')
const LOOKS = option('looks', null)?.split(','), HERO = { guerreiro: 'WARRIOR', mago: 'MAGE', arqueiro: 'ARCHER', sacerdotisa: 'PRIESTESS', encantadora: 'ENCHANTRESS' }
if (OUT) mkdirSync(OUT, { recursive: true })

/* With --looks: the page asks what each one wears, and is answered here as the server would */
const heroIn = (skin) => HERO[skin.split('_')[1]], worn = (skin) => ({ [`HERO_SKIN:${heroIn(skin)}`]: skin }), RIVAL = 'Rival de Teste'
const ANSWERS = LOOKS && `localStorage.setItem('authToken', 'perf'); { const real = window.fetch, said = ${JSON.stringify({ '/api/cosmetics/me': { owned: [], trials: [], equipped: worn(LOOKS[0]) }, '/api/cosmetics/equipped': { [RIVAL]: worn(LOOKS[1]) }, '/api/cosmetics/catalog': { items: [], purchasesEnabled: false } })}
  window.fetch = (url, how) => { const at = Object.keys(said).find(path => String(url.url || url).includes(path)); return at ? Promise.resolve(new Response(JSON.stringify(said[at]), { headers: { 'content-type': 'application/json' } })) : real(url, how) } }`
const FILLED = LOOKS ? `window.__nlPerf.fill({ more: { isMultiplayer: true, gameId: 2, opponentName: '${RIVAL}' } })` : 'window.__nlPerf.fill()'
const DRESSED = LOOKS && `{ const { player1, player2 } = window.__nlPerf.state()
  window.__nlPerf.act({ type: 'PERF_SCENARIO', payload: { player1: { ...player1, hero: '${heroIn(LOOKS[0])}' }, player2: { ...player2, hero: '${heroIn(LOOKS[1])}' } } }) }`

/* In the page: every box that matters, and what is wrong between them */
const PAGE = `(() => {
  const seen = (el) => { const s = getComputedStyle(el), r = el.getBoundingClientRect(); return s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.05 && r.width > 1 && r.height > 1 }
  const box = (el) => { const { left, right, top, bottom } = el.getBoundingClientRect(); return { left, right, top, bottom } }
  const all = (name, selector, kind) => [...document.querySelectorAll(selector)].filter(seen).map((el, i, list) => ({ name: list.length > 1 ? name + ' ' + (i + 1) : name, kind, el, ...box(el) }))
  const items = [
    ...all('vida do rival', '.board-top .stat-hp', 'life'), ...all('minha vida', '.board-bottom .stat-hp', 'life'),
    ...all('armadura', '.stat-armor', 'text'), ...all('mana', '.hero-mana', 'text'), ...all('nome', '.hero-name', 'text'), ...all('pilha', '.stat-pile', 'text'),
    ...all('título', '.hero-title', 'text'),
    ...all('passiva', '.passive-skill-item', 'text'),
    ...all('poder do rival', '.board-top .hero-power', 'text'), ...all('meu poder', '.board-bottom .hero-power', 'button'),
    ...all('encerrar turno', '.end-turn', 'button'), ...all('ferramenta', '.board-tools .btn', 'button'), ...all('próximas compras', '.next-draws-head', 'button'),
    ...all('lista de compras', '.next-draws-list', 'panel'), ...all('relógio', '.turn-timer', 'text'),
    ...all('cancelar', '.targeting-message .btn', 'button'), ...all('recado da mira', '.targeting-message', 'panel'),
    ...all('carta da mão', '.hand .card', 'card'),
  ]
  const drawn = window.__nlPerf.drawn() || { plates: [], figures: [] }
  const who = (p) => p.lane === undefined ? (p.side === 'mine' ? 'do meu herói' : 'do herói rival') : (p.side === 'mine' ? 'meu' : 'rival') + ' ' + (p.lane === 'melee' ? 'corpo' : 'distância') + ' ' + (p.index + 1)
  // (the stone of each number, without the dark line round it, 2 px, that two of them may share)
  const plates = drawn.plates.map(p => ({ ...p, left: p.left + 2, right: p.right - 2, top: p.top + 2, bottom: p.bottom - 2, name: ({ life: 'vida ', attack: 'ataque ', sign: 'sinal ' })[p.kind] + who(p), unit: p.id, plate: true }))
  const across = (a, b) => { const w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); return w > 1.5 && h > 1.5 ? Math.round(w * h) : 0 }
  const nested = (a, b) => a.el && b.el && (a.el.contains(b.el) || b.el.contains(a.el))
  const over = [], add = (a, b) => { const px = across(a, b); if (px) over.push({ a: a.name, b: b.name, px, life: a.kind === 'life' || b.kind === 'life' }) }
  items.forEach((a, i) => items.slice(i + 1).forEach(b => {
    if (nested(a, b)) return
    // (the message of the aim lies over the hand on purpose: no card is played meanwhile. The mana is a gem on the corner of the portrait)
    const pair = [a, b].map(x => x.name.replace(/ \\d+$/, ''))
    if (pair.includes('recado da mira') && pair.includes('carta da mão') || pair.includes('cancelar') && pair.includes('carta da mão')) return
    add(a, b)
  }))
  // The numbers of the field: with each other, and under anything of the interface
  plates.forEach((a, i) => plates.slice(i + 1).forEach(b => { if (a.unit !== b.unit && (a.kind !== 'sign' || b.kind !== 'sign') || a.kind !== 'sign' && b.kind !== 'sign') add(a, b) }))
  const walls = [...items, ...all('painel do herói', '.hero', 'panel'), ...all('mão', '.hand', 'panel'), ...all('comandos', '.controls', 'panel')]
  for (const plate of plates) { let worst = null; for (const w of walls) { const px = across(plate, w); if (px && (!worst || px > worst.px)) worst = { px, w } } if (worst) add(plate, worst.w) }
  // Out of the screen, or cut by a panel that hides what does not fit
  const W = innerWidth, H = innerHeight, out = []
  for (const it of [...items, ...plates]) {
    let clip = { left: 0, top: 0, right: W, bottom: H }
    for (let up = it.el?.parentElement; up; up = up.parentElement) { const s = getComputedStyle(up); if (s.overflow !== 'visible' && up !== document.body && up !== document.documentElement) { const b = box(up); clip = { left: Math.max(clip.left, b.left), top: Math.max(clip.top, b.top), right: Math.min(clip.right, b.right), bottom: Math.min(clip.bottom, b.bottom) } } if (s.position === 'fixed') break }
    const by = Math.max(clip.left - it.left, clip.top - it.top, it.right - clip.right, it.bottom - clip.bottom)
    if (by > 1.5) out.push({ name: it.name, px: Math.round(by), life: it.kind === 'life' })
  }
  const cut = items.filter(i => i.kind === 'text' && i.el.scrollWidth > i.el.clientWidth + 1 && getComputedStyle(i.el).overflow !== 'visible').map(i => i.name + ' (' + i.el.clientWidth + '/' + i.el.scrollWidth + ')')
  // What a touch in the middle of it reaches
  const under = items.filter(i => i.kind === 'button' || i.kind === 'life').filter(i => { const at = document.elementFromPoint((i.left + i.right) / 2, (i.top + i.bottom) / 2); return !(at && (i.el.contains(at) || at.contains(i.el))) }).map(i => i.name)
  // The numbers of the cards in the hand, whole: the message of the aim is the only thing that lies over them
  const lost = new Set()
  if (!document.querySelector('.targeting-message')) for (const n of document.querySelectorAll('.hand .nlc-mana, .hand .nlc-stat')) {
    const b = n.getBoundingClientRect(), x = (b.left + b.right) / 2, card = n.closest('.card')
    if ([b.top + 1, b.bottom - 1].some(y => !card.contains(document.elementFromPoint(x, y)))) lost.add(n.className.includes('mana') ? 'mana das cartas da mão' : 'números das cartas da mão')
  }
  under.push(...lost)
  // The mana on the corner of the portrait, and what a skin has floating before it (no touch reaches that: asked of the styles)
  for (const front of document.querySelectorAll('.skin-fx-front')) {
    const mana = front.closest('.hero')?.querySelector('.hero-resources'), z = (el) => Number(getComputedStyle(el).zIndex) || 0
    if (mana && getComputedStyle(mana).position === 'absolute' && z(mana) <= z(front)) under.push('mana sob as partículas da skin')
  }
  const small = items.filter(i => i.kind === 'button').map(i => ({ name: i.name, w: Math.round(i.right - i.left), h: Math.round(i.bottom - i.top) })).filter(i => Math.min(i.w, i.h) < 40)
  const size = (list) => list.length ? Math.round(Math.min(...list.map(p => p.bottom - p.top))) : null
  return { view: drawn.view, field: window.__nlPerf.field(), plates: plates.length, over, out, cut, under, small,
    lives: { campo: size(plates.filter(p => p.kind === 'life')), herois: [...document.querySelectorAll('.stat-hp strong')].map(e => Math.round(parseFloat(getComputedStyle(e).fontSize))) },
    finger: matchMedia('(pointer: coarse)').matches, hand: Math.round(document.querySelector('.hand .card')?.getBoundingClientRect().height || 0) }
})()`

// Everybody wears a title: it hangs over the panel of the hero
const ARMED = `window.__nlPerf.crowd(); document.querySelectorAll('.hero-info').forEach(el => { if (!el.querySelector('.hero-title')) el.insertAdjacentHTML('beforeend', '<div class="hero-title" data-title="title_sem_sorte"><span class="title-plate">Sem Sorte Nenhuma</span></div>') })`
const WAYS = {
  repouso: ARMED,
  escolhida: `window.__nlPerf.act({ type: 'SELECT_ATTACKER', payload: { cardId: window.__nlPerf.state().player1.field.melee[3].id } })`,
  // (one power at a time: those with no target are spent at once, and the next would undo the aim before it shows)
  mira: `(async () => { for (const b of document.querySelectorAll('.board-bottom .hero-power')) { if (document.querySelector('.targeting-message')) break; b.click(); await new Promise(r => setTimeout(r, 150)) } })()`,
  rival: `window.__nlPerf.act({ type: 'CANCEL_TARGETING' }); window.__nlPerf.fill({ more: { turn: 2, isMultiplayer: true, gameId: 1, opponentName: 'Zebedelfo da Silva', turnEndsAt: Date.now() + 70000, turnSeconds: 75 } })`,
}

const harness = session({ port: PORT, debug: PORT + 100, prefix: 'nl-campo-' })
let bad = 0
try {
  await harness.preview(root, option('dist', 'dist'))
  for (const size of VIEWS) {
    const view = viewOf(size)
    const cdp = await harness.launch({ ...view, deviceScaleFactor: 1.5 })
    if (LOOKS) await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: ANSWERS })
    await cdp.send('Page.navigate', { url: `http://localhost:${PORT}/?perf&engine=${option('engine', 1)}&q=0` })
    await until(() => cdp.evaluate('!!window.__nlPerf && !!document.querySelector(".board-root .field-row") && window.__nlPerf.state().turn === 1'), 120000, 'the board')
    await sleep(500)
    await cdp.evaluate(FILLED)
    if (LOOKS) { await sleep(500); await cdp.evaluate(DRESSED); await sleep(2500) } // (the figures of the looks are made)
    await until(() => cdp.evaluate('(window.__nlPerf.drawn()?.plates || []).filter(p => p.kind === "life").length >= 28'), 60000, 'the full field').catch(async e => console.log(`  ${e.message}: ${await cdp.evaluate('window.__nlPerf.field() + " " + (window.__nlPerf.drawn()?.plates.length)')}`))
    for (const state of STATES) {
      await cdp.evaluate(WAYS[state])
      if (state === 'rival') { await sleep(1200); await cdp.evaluate(ARMED) }
      await sleep(state === 'rival' ? 2800 : 1600)
      // (the cards of the hand before leave it at their own pace)
      await until(() => cdp.evaluate("document.querySelectorAll('.hand .card').length === window.__nlPerf.state().player1.hand.length"), 20000, 'the hand').catch(() => {})
      await sleep(500)
      const r = await cdp.evaluate(PAGE)
      const missed = state === 'mira' && !await cdp.evaluate("!!document.querySelector('.targeting-message')")
      if (missed) console.log(`${size} mira: o recado da mira não abriu, nada foi medido nela`)
      const lives = r.over.filter(o => o.life).length + r.out.filter(o => o.life).length + r.under.length + missed
      bad += lives
      console.log(`${size} ${state} [${r.field}] sobreposições ${r.over.length} (com vida ${r.over.filter(o => o.life).length}), fora/cortados ${r.out.length}, encobertos ${r.under.length}, alvos < 40px ${r.small.length}; vida no campo ${r.lives.campo}px, dos heróis ${r.lives.herois.join('/')}px, carta da mão ${r.hand}px${r.finger ? '' : ' (mouse)'}`)
      if (state === STATES[0] && r.view) console.log(`    { width: ${r.view.width}, height: ${r.view.height}, area: { x: ${Math.round(r.view.area.x)}, y: ${Math.round(r.view.area.y)}, width: ${Math.round(r.view.area.width)}, height: ${Math.round(r.view.area.height)} } }`)
      const top = [...r.over].sort((a, b) => b.life - a.life || b.px - a.px)
      if (top.length) console.log(`    sobre: ${top.slice(0, 14).map(o => `${o.a} × ${o.b} ${o.px}px²`).join('; ')}${top.length > 14 ? `; +${top.length - 14}` : ''}`)
      if (r.out.length) console.log(`    fora: ${r.out.slice(0, 10).map(o => `${o.name} ${o.px}px`).join('; ')}`)
      if (r.under.length) console.log(`    encobertos: ${r.under.join('; ')}`)
      if (r.cut.length) console.log(`    texto cortado: ${r.cut.join('; ')}`)
      if (r.small.length && state === STATES[0]) console.log(`    pequenos: ${r.small.map(o => `${o.name} ${o.w}x${o.h}`).join('; ')}`)
      if (OUT) {
        const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 88 })
        writeFileSync(join(OUT, `${size}-${state}.jpg`), Buffer.from(data, 'base64'))
      }
    }
    if (cdp.errors.length) console.log(`  erros da página: ${[...new Set(cdp.errors)].slice(0, 4).join(' | ')}`)
    await cdp.send('Browser.close').catch(() => {})
    cdp.close()
  }
} finally { harness.cleanup() }
setTimeout(() => process.exit(bad ? 1 : 0), 300)
