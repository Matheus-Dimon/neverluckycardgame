import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { LanguageProvider } from '../context/LanguageContext.jsx'
import { GameContext } from '../context/GameContext.jsx'
import Battlefield from '../engine/Battlefield.jsx'
import { BOARDS } from '../engine/boards.js'
import { laneCard } from '../choreography/places.js'
import { presenter } from '../choreography/presenter.js'
import { hologramSettings, holograms } from '../holograms/index.js'
import { heroOf } from '../utils/constants.js'
import { skinPortrait } from '../utils/cosmeticLook.js'
import { quality } from '../utils/quality.js'
import { WEAPONS } from '../holograms/weapons.js'
import { afterSomeBlows, choosing, withStates } from './engineScenes.js'

/*
 * The proof scene of the battlefield engine (?studio&engine): the measured board (?perf), full on both
 * sides, drawn by src/engine in the place of today's field, behind the same panels and over the same
 * hand. It is a match against the game itself: today's board is under this one, unseen, and goes on
 * making the moves; who is picked here is clicked there, and the engine shows what comes of it. The field
 * of today comes back with one button, in the middle of the match. The tools that take the pictures talk
 * to window.__nlEngine, and set the scene there (set) or by the address:
 *   &q=0|1|2 the level · &boards=mine,theirs the halls (board_solar,board_astral)
 *   &weapons=mine,theirs the giant weapons (weapon_mago_abismo, or - for none): each brings its hero; mago, the hero with the weapon of always
 * and these, which show a copy of the match that takes no move:
 *   &spent some have struck · &states guarded, frozen and just come · &aim=attack|heal|spell somebody is
 *   choosing a target
 */
const LEVELS = [[null, 'automático'], [0, 'alto'], [1, 'médio'], [2, 'baixo']]
const AIMS = [['', 'nada'], ['attack', 'ataque'], ['heal', 'cura'], ['spell', 'magia']]
const HOLO_KEY = 'neverlucky.holograms'
const asked = new URLSearchParams(window.location.search)

/** Who is picked here is clicked on the board of the match. */
const HEROES = { guerreiro: 'guerreiro', mago: 'mago', arqueiro: 'arqueiro', sacerdotisa: 'sacerdotisa', encantadora: 'encantadora' }
const press = ({ card, hero }) => (hero ? document.querySelector(`[data-hero-stage="${hero}"]`) : laneCard(card.id)?.querySelector('[data-card-id]'))?.click()

/** The room the match's own page leaves the proof: the board, once it is there and full. */
async function boardOfPerf(gone) {
  const wait = (ms) => new Promise(done => setTimeout(done, ms))
  // The board is a chunk of its own and puts on the player's looks when it mounts: the scenario's go on after that
  while (!gone() && (!window.__nlPerf?.state()?.player1 || !document.querySelector('.board-root .field-row'))) await wait(200)
  if (gone()) return null
  // Once: turning the engine off and on again keeps the match as it is
  if (!window.__nlFilled) {
    window.__nlFilled = true
    await wait(300)
    window.__nlPerf.fill()
    while (window.__nlPerf.state().player1.field.melee.length < 7) await wait(50)
  }
  return document.querySelector('.board-root')
}

function Proof() {
  const [root, setRoot] = useState(null)
  const [game, setGame] = useState(null)
  const [shown, setShown] = useState(true)
  const [level, setLevel] = useState(quality.forced)
  const [blows, setBlows] = useState(asked.has('spent'))
  const [states, setStates] = useState(asked.has('states'))
  const [aim, setAim] = useState({ kind: asked.get('aim') || '', from: null })
  const [boards, setBoards] = useState(() => { const [mine = '', theirs = ''] = (asked.get('boards') || '').split(','); return { mine, theirs } })
  const [weapons, setWeapons] = useState(() => { const [mine = '', theirs = ''] = (asked.get('weapons') || '').split(','); return { mine, theirs } })
  const [note, setNote] = useState('montando o campo…')
  const engine = useRef(null)
  const copy = blows || states || !!aim.kind // of the match, with some of its units changed
  const now = useRef({}) // what the callbacks below read as it is now: { copy, read, release }
  now.current.copy = copy

  useEffect(() => {
    let gone = false, timer = 0
    window.__nlEngine = {
      ready: false, boards: Object.keys(BOARDS), engine: () => engine.current,
      diagnostics: () => engine.current?.diagnostics() ?? null, boxOf: (...which) => engine.current?.boxOf(...which) ?? null,
      /** The same as the buttons: { spent, states, aim, boards: { mine, theirs }, weapons: { mine, theirs } }, what is not said stays as it is. */
      set({ spent, states, aim, boards, weapons }) {
        if (spent !== undefined) setBlows(spent)
        if (states !== undefined) setStates(states)
        if (aim !== undefined) setAim({ kind: aim, from: null })
        if (boards !== undefined) setBoards(boards)
        if (weapons !== undefined) setWeapons(weapons)
      },
    }
    boardOfPerf(() => gone).then(found => {
      if (gone) return
      setRoot(found)
      // Who is chosen, who is aimed at: what the board asks nothing about (see follows)
      const read = now.current.read = () => {
        setGame(window.__nlPerf.state())
        if (!found.isConnected) { setNote('a partida saiu da tela: recarregue a página'); setShown(false) }
      }
      read()
      timer = setInterval(read, 60)
    }).catch(error => setNote(`não montou: ${error?.message || error}`))
    return () => { gone = true; clearInterval(timer) }
  }, [])

  // One canvas at a time: the holograms leave while the engine draws. The player's own choice stays as it was
  useEffect(() => {
    if (!root) return
    const kept = (() => { try { return localStorage.getItem(HOLO_KEY) } catch { return null } })()
    hologramSettings.set(!shown)
    try { kept === null ? localStorage.removeItem(HOLO_KEY) : localStorage.setItem(HOLO_KEY, kept) } catch { /* private mode */ }
    if (shown) root.dataset.field = 'engine'
    else { delete root.dataset.field; engine.current = null; window.__nlEngine.ready = false }
    return () => now.current.release?.()
  }, [root, shown])

  /**
   * The board of the match draws what follows from a move as soon as it is made, before this page is drawn
   * again: whatever it asks of the engine, the engine is told the match first.
   */
  const follows = (follow) => {
    const { current } = presenter
    const told = (part) => Object.fromEntries(Object.entries(part).map(([name, answer]) => [name, (...asked) => {
      if (!now.current.copy) follow(window.__nlPerf.state())
      return answer(...asked)
    }]))
    now.current.release = presenter.take({ ...current, places: told(current.places), figures: told(current.figures) })
  }

  useEffect(() => { quality.forced = level; engine.current?.wake() }, [level])

  const state = useMemo(() => {
    if (!game?.player1) return null
    let seen = game
    if (blows) seen = afterSomeBlows(seen)
    if (states) seen = withStates(seen)
    return aim.kind ? choosing(seen, aim.kind, aim.from) : seen
  }, [game, blows, states, aim])
  const looks = useMemo(() => {
    const own = holograms.looks() || {}
    return { mine: { ...own.mine, board: boards.mine || null, weapon: weapons.mine || null }, theirs: { ...own.theirs, board: boards.theirs || null, weapon: weapons.theirs || null } }
  }, [boards, weapons, game])
  const portraits = state && {
    mine: WEAPONS[weapons.mine]?.of || HEROES[weapons.mine] || skinPortrait(looks.mine.skin, heroOf(state.player1.hero)?.portrait || 'guerreiro'),
    theirs: WEAPONS[weapons.theirs]?.of || HEROES[weapons.theirs] || skinPortrait(looks.theirs.skin, heroOf(state.player2.hero)?.portrait || 'necromante'),
  }

  const pick = (who) => {
    if (!copy) { press(who); setTimeout(() => now.current.read(), 0); return }
    // On a copy a click chooses who acts; on a target it only lets go, since no move is made
    const { card, owner } = who
    if (aim.kind || !card || owner !== 'player1' || !card.canAttack) setAim({ kind: '', from: null })
    else setAim({ kind: card.healValue ? 'heal' : 'attack', from: card.id })
  }

  // What it spends, once a second
  const [spent, setSpent] = useState(null)
  useEffect(() => {
    let last = 0, at = performance.now()
    const timer = setInterval(() => {
      const d = window.__nlEngine?.ready ? window.__nlEngine.diagnostics() : null, now = performance.now()
      if (d) setSpent({ ...d, fps: Math.round((d.frames - last) / ((now - at) / 1000)) })
      last = d?.frames ?? 0; at = now
    }, 1000)
    return () => clearInterval(timer)
  }, [])
  const lose = () => {
    const ext = engine.current?.renderer.getContext().getExtension('WEBGL_lose_context')
    ext?.loseContext()
    setTimeout(() => ext?.restoreContext(), 1200)
  }

  const panel = {
    position: 'fixed', left: '50%', bottom: 6, transform: 'translateX(-50%)', zIndex: 5000, display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', justifyContent: 'center', maxWidth: '96vw',
    background: 'rgba(14,12,11,0.94)', color: '#e8dcc4', font: '12px/1.4 monospace', padding: '5px 8px', border: '1px solid #5a4a36', borderRadius: 6,
  }
  const button = (on) => ({ background: on ? '#5d4519' : '#221d18', color: '#e8dcc4', border: '1px solid #5a4a36', padding: '3px 7px', font: 'inherit', cursor: 'pointer' })
  const choice = (label, value, set, options) => (
    <label style={{ whiteSpace: 'nowrap' }}>{label}{' '}
      <select value={value} onChange={(e) => set(e.target.value)} style={button(!!value)}>{options.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select>
    </label>
  )
  const halls = [['', 'padrão'], ...Object.keys(BOARDS).map(id => [id, id.replace('board_', '').replace('_', ' ')])]
  const arms = [['', 'a do herói'], ...Object.keys(WEAPONS).map(id => [id, id.replace('weapon_', '').replace('_', ' ')])]
  return (
    <GameContext.Provider value={{ state }}>
      {root && shown && state && createPortal(
        <Battlefield state={state} looks={looks} portraits={portraits} onPick={pick}
          onReady={(made, follow) => { engine.current = made; follows(follow); window.__nlEngine.ready = true; setNote('') }}
          onFail={(reason) => { setNote(`a engine desistiu: ${reason}`); setShown(false) }} />, root)}
      <div style={panel} data-nl-shot-hide>
        <strong>prova da engine</strong>
        <button style={button(shown)} onClick={() => { setNote('montando o campo…'); setShown(true) }}>engine</button>
        <button style={button(!shown)} onClick={() => { setNote(''); setShown(false) }}>campo de hoje</button>
        {shown && <>
          <button style={button(false)} onClick={() => window.__nlPerf.fill({ fresh: true })}>encher o campo</button>
          <button style={button(false)} onClick={() => window.__nlPerf.deal()}>outras magias na mão</button>
          {LEVELS.map(([id, name]) => <button key={name} style={button(level === id)} onClick={() => setLevel(id)}>{name}</button>)}
          <button style={button(blows)} onClick={() => setBlows(!blows)}>alguns já atacaram</button>
          <button style={button(states)} onClick={() => setStates(!states)}>imune, escudo e gelo</button>
          {choice('mirando', aim.kind, (kind) => setAim({ kind, from: null }), AIMS)}
          {choice('meu tabuleiro', boards.mine, (mine) => setBoards({ ...boards, mine }), halls)}
          {choice('do rival', boards.theirs, (theirs) => setBoards({ ...boards, theirs }), halls)}
          {choice('minha arma', weapons.mine, (mine) => setWeapons({ ...weapons, mine }), arms)}
          {choice('arma do rival', weapons.theirs, (theirs) => setWeapons({ ...weapons, theirs }), arms)}
          <button style={button(false)} onClick={lose}>derrubar o contexto</button>
        </>}
        {note ? <span>{note}</span> : shown && spent && <span style={{ opacity: 0.75 }}>{spent.level} · {spent.fps} quadros/s · {spent.calls} chamadas · {spent.canvas}{spent.lost ? ' · contexto perdido' : ''}</span>}
      </div>
    </GameContext.Provider>
  )
}

export default function EngineProof() {
  return <LanguageProvider><Proof /></LanguageProvider>
}
