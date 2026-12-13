// Uso típico: 2 usuários (REST + STOMP/WebSocket) jogando partidas seguidas.
// node load.mjs <base> <segundos> [pausa ms entre ações]
const [base, secs, pause = '1000'] = process.argv.slice(2)
const sleep = ms => new Promise(r => setTimeout(r, ms))
const st = { req: 0, err: 0, games: 0, ws: 0, relogins: 0, slow: 0, codes: {} }
const lat = []
async function call(m, p, tok, body, ok4xx) {
  const t = Date.now(); st.req++
  try {
    const r = await fetch(base + p, { method: m, signal: AbortSignal.timeout(60000),
      headers: { 'Content-Type': 'application/json', ...(tok && { Authorization: 'Bearer ' + tok }) },
      body: body && JSON.stringify(body) })
    const x = await r.text(); lat.push(Date.now() - t)
    if (!r.ok) { st.codes[r.status + ' ' + p.replace(/\d+/g, 'N')] = (st.codes[r.status + ' ' + p.replace(/\d+/g, 'N')] || 0) + 1; if (r.status >= 500 || !ok4xx) { st.err++; console.log('ERR', m, p, r.status, x.slice(0, 200)) } return null }
    return x ? JSON.parse(x) : {}
  } catch (e) { st.err++; console.log('ERR', m, p, e.message); return null }
}
const run = Date.now().toString(36)
const mk = async n => {
  const c = { username: `t_${n}_${run}`, password: 'senha-de-teste-123' }
  await call('POST', '/api/auth/register', null, c)
  const l = await call('POST', '/api/auth/login', null, c)
  if (!l) throw new Error('login falhou')
  return { ...c, ...l }
}
function ws(u) {
  return new Promise(res => {
    const s = new WebSocket(base.replace('http', 'ws') + '/ws/websocket')
    s.onopen = () => s.send(`CONNECT\naccept-version:1.2\nheart-beat:0,0\nAuthorization:Bearer ${u.token}\n\n\0`)
    s.onmessage = e => {
      const d = String(e.data)
      if (d.startsWith('CONNECTED')) { s.send('SUBSCRIBE\nid:0\ndestination:/user/queue/notifications\n\n\0'); res(s) }
      if (d.startsWith('MESSAGE')) st.ws++
    }
    s.onerror = e => { console.log('WS erro', e.message); res(null) }
  })
}
const deck = p => Array.from({ length: 15 }, (_, i) => `${p}_${String(i + 1).padStart(3, '0')}`)
const end = Date.now() + secs * 1000
const A = await mk('a'), B = await mk('b')
while (Date.now() < end) {
  const sa = await ws(A), sb = await ws(B)
  await call('DELETE', '/api/game/queue/leave', A.token)
  await call('POST', '/api/game/queue/join', A.token)
  const q = await call('POST', '/api/game/queue/join', B.token)
  const id = q?.gameId
  if (!id) { console.log('sem partida', q); await sleep(3000); continue }
  const g = `/api/game/${id}`, P = { player1: A, player2: B }
  for (const [step, sel] of [['passive-skills', p => ['passive_hp_boost', 'passive_atk_boost', 'passive_card_draw']],
    ['deck', deck], ['hero-powers', p => [p + '_fireblast', p + '_armor']]])
    for (const [u, p] of [[A, 'p1'], [B, 'p2']]) { await call('POST', `${g}/${step}`, u.token, { selection: sel(p) }); await sleep(+pause) }
  for (let t = 0; t < 40 && Date.now() < end; t++) {
    const k = t % 2 ? 'player2' : 'player1', o = t % 2 ? 'player1' : 'player2', u = P[k]
    let s = await call('GET', g, u.token); if (!s || s.gameOver) break
    const me = () => s[k + 'State'], opp = () => s[o + 'State']
    for (const c of [...me().hand].sort((a, b) => a.mana - b.mana)) {
      if (c.mana > me().mana) break
      s = await call('POST', `${g}/play-card`, u.token, { cardId: c.uniqueId, targetIsHero: true }, true) || s; await sleep(+pause)
    }
    for (const c of [...me().meleeField, ...me().rangedField].filter(c => c.canAttack)) {
      if (s.gameOver) break
      const f = [...opp().meleeField, ...opp().rangedField], x = f.find(e => e.effects?.includes('TAUNT'))
      s = await call('POST', `${g}/attack`, u.token, { attackerId: c.uniqueId, targetIsHero: !x, targetId: x?.uniqueId }, true) || s; await sleep(+pause)
    }
    if (s.gameOver) break
    await call('POST', `${g}/end-turn`, u.token); await sleep(+pause)
  }
  const f = await call('GET', g, A.token); if (f && !f.gameOver) await call('POST', `${g}/surrender`, A.token)
  st.games++; sa?.close(); sb?.close()
  for (const u of [A, B]) { if (Date.now() - (u.at || 0) < 30000) continue; u.at = Date.now(); const l = await call('POST', '/api/auth/login', null, u); if (l) { u.token = l.token; st.relogins++ } await call('GET', '/api/friends/list', u.token); await call('GET', '/api/game/active', u.token) }
}
lat.sort((a, b) => a - b)
console.log('RESULT ' + JSON.stringify({ ...st, p50: lat[lat.length >> 1], p95: lat[Math.floor(lat.length * .95)], max: lat.at(-1) }))
process.exit(0)
