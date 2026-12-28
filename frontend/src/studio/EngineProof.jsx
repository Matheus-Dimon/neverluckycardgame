import React, { useEffect, useRef, useState } from 'react'
import { hologramSettings, holograms } from '../holograms/index.js'
import { heroOf } from '../utils/constants.js'
import { skinPortrait } from '../utils/cosmeticLook.js'
import { fieldOf } from '../engine/field.js'

/*
 * The proof scene of the battlefield engine (?studio&engine): the measured board (?perf), full on both
 * sides, drawn by src/engine in the place of today's field, behind the same panels and over the same
 * hand. It only looks at the state: the match, its cards and its rules are not touched, and the field
 * of today comes back with one button. The tools that take the pictures talk to window.__nlEngine.
 */
const LEVELS = [['high', 'alto'], ['medium', 'médio'], ['low', 'baixo']]
const HOLO_KEY = 'neverlucky.holograms'
const HIDE = `
.board-root .field-row, .board-root .board-divider { visibility: hidden !important; }
.board-root .field-row *, .board-root .board-divider * { visibility: hidden !important; pointer-events: none !important; }
.board-root .board-section { background: none !important; border-color: transparent !important; box-shadow: none !important; }
.board-root .hero-area { position: relative; z-index: 2; }
.ambient-fx, .holo-canvas { display: none !important; }
.nl-engine { position: absolute; z-index: 1; overflow: hidden; pointer-events: none; }
.nl-engine canvas { display: block; width: 100%; height: 100%; }
.nl-engine::after { content: ''; position: absolute; inset: 0; box-shadow: inset 0 0 14px 2px rgba(6, 5, 5, 0.85); }`

const box = (el) => el?.getBoundingClientRect()
const around = (list) => {
  const boxes = list.map(box).filter(b => b?.width)
  const x = Math.min(...boxes.map(b => b.left)), y = Math.min(...boxes.map(b => b.top))
  return { x, y, width: Math.max(...boxes.map(b => b.right)) - x, height: Math.max(...boxes.map(b => b.bottom)) - y }
}

/** Where the engine draws, on the page, and the part of it that no panel covers. */
function measure() {
  // The hall reaches the stone frame of the table; the hand keeps its own place under it
  const root = document.querySelector('.board-root'), frame = box(root), rows = around([...document.querySelectorAll('.board-root .board-section')])
  const all = { x: frame.left + root.clientLeft, y: frame.top + root.clientTop, width: root.clientWidth }
  all.height = rows.y + rows.height + 4 - all.y
  const free = around([...document.querySelectorAll('.board-root .field-row')])
  // The panel of the next draws lies over the right end of the field on some screens: where there is room to spare, the rows stay clear of it
  const draws = box(document.querySelector('.next-draws'))
  const clear = draws ? draws.left - 6 - free.x : 0
  if (clear > free.height * 1.2 && clear < free.width) free.width = clear
  return { view: { width: Math.round(all.width), height: Math.round(all.height), area: { x: free.x - all.x, y: free.y - all.y, width: free.width, height: free.height } } }
}

/** The panels slide into place when the match opens: resolves when the room they leave has stopped changing. */
async function settled() {
  let last = '', same = 0
  for (let i = 0; i < 60 && same < 4; i++) {
    await new Promise(done => requestAnimationFrame(() => setTimeout(done, 120)))
    const now = JSON.stringify(measure())
    same = now === last ? same + 1 : 0
    last = now
  }
}

/** Some of each army having struck already, and one just arrived, to see the states side by side. */
function afterSomeBlows(state) {
  const spend = (unit) => ({ ...unit, canAttack: false, hasAttacked: true })
  const fresh = (unit) => ({ ...unit, canAttack: false, hasAttacked: false, turnPlayed: state.turnCount })
  const field = (f, struck, came) => ({
    melee: f.melee.map((u, i) => (struck.includes(i) ? spend(u) : u)),
    ranged: f.ranged.map((u, i) => (struck.includes(i + 7) ? spend(u) : i === came ? fresh(u) : u)),
  })
  return { ...state, player1: { ...state.player1, field: field(state.player1.field, [1, 4, 9, 12], 6) }, player2: { ...state.player2, field: field(state.player2.field, [0, 3, 5, 8, 11], -1) } }
}

const portraits = (state, looks) => ({
  mine: skinPortrait(looks?.mine?.skin, heroOf(state.player1.hero)?.portrait || 'guerreiro'),
  theirs: skinPortrait(looks?.theirs?.skin, heroOf(state.player2.hero)?.portrait || 'necromante'),
})

export default function EngineProof() {
  const [shown, setShown] = useState(true)
  const [level, setLevel] = useState(() => LEVELS[Number(new URLSearchParams(window.location.search).get('q')) || 0][0])
  const [blows, setBlows] = useState(() => new URLSearchParams(window.location.search).has('spent'))
  const [still, setStill] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [note, setNote] = useState('montando o campo…')
  const engine = useRef(null)
  const wants = useRef({})
  wants.current = { level, blows, still }

  const field = () => {
    const state = window.__nlPerf.state(), looks = window.__nlLooks
    return fieldOf(wants.current.blows ? afterSomeBlows(state) : state, { looks, portraits: portraits(state, looks) })
  }

  // The board filled, then the engine in the place of the field
  useEffect(() => {
    let gone = false, host = null, style = null, made = null, timer = 0, watch = 0
    const kept = (() => { try { return localStorage.getItem(HOLO_KEY) } catch { return null } })()
    const holo = (on) => {
      hologramSettings.set(on)
      // The player's own choice stays as it was: this is only for the proof
      try { kept === null ? localStorage.removeItem(HOLO_KEY) : localStorage.setItem(HOLO_KEY, kept) } catch { /* private mode */ }
    }
    const api = (window.__nlEngine = { ready: false, diagnostics: () => made?.diagnostics() ?? null, boxOf: (...which) => made?.boxOf(...which) ?? null, engine: () => made })
    const open = async () => {
      // The board is a chunk of its own and puts on the player's looks when it mounts: the scenario's go on after that
      if (!window.__nlPerf?.state()?.player1 || !document.querySelector('.board-root .field-row')) { timer = setTimeout(start, 200); return }
      // The board of ?perf, once: turning the engine off and on again keeps the match as it is
      if (!window.__nlFilled) {
        window.__nlFilled = true
        await new Promise(done => setTimeout(done, 300))
        window.__nlPerf.fill()
        while (window.__nlPerf.state().player1.field.melee.length < 7) await new Promise(done => setTimeout(done, 50))
        if (gone) return
      }
      window.__nlLooks = holograms.looks() || {}
      if (!shown) { holo(true); return }
      holo(false)
      style = document.createElement('style')
      style.textContent = HIDE
      document.head.appendChild(style)
      await settled()
      const { Engine } = await import('../engine/index.js')
      if (gone) return
      const root = document.querySelector('.board-root')
      host = document.createElement('div')
      host.className = 'nl-engine'
      const canvas = document.createElement('canvas')
      host.appendChild(canvas)
      root.appendChild(host)
      let framed = ''
      const put = () => {
        const { view } = measure()
        framed = JSON.stringify(view)
        Object.assign(host.style, { left: 0, top: 0, width: `${view.width}px`, height: `${view.height}px` })
        return view
      }
      made = new Engine({ canvas, view: put(), level: wants.current.level, still: wants.current.still, onLost: () => setNote('contexto WebGL perdido'), onBack: () => setNote('') })
      engine.current = made
      await made.setField(field())
      if (gone) return
      api.ready = true
      // Another window size, or a panel that opened or closed: framed again
      watch = setInterval(() => { if (JSON.stringify(measure().view) !== framed) made.setView(put()) }, 500)
      setNote('')
    }
    const start = () => open().catch((error) => { console.error('Engine proof:', error); if (!gone) setNote(`não montou: ${error?.message || error}`) })
    start()
    return () => {
      gone = true
      clearTimeout(timer)
      clearInterval(watch)
      engine.current = null
      api.ready = false
      made?.dispose()
      host?.remove()
      style?.remove()
    }
  }, [shown])

  useEffect(() => { engine.current?.setLevel(level) }, [level])
  useEffect(() => { if (engine.current) { engine.current.asksStill = still; engine.current.dirty = true } }, [still])
  useEffect(() => { if (engine.current && window.__nlEngine.ready) engine.current.setField(field()) }, [blows])

  // The camera follows the mouse a little; a finger does not move it
  useEffect(() => {
    const move = (e) => { if (e.pointerType === 'mouse') engine.current?.look((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1) }
    const leave = () => engine.current?.look()
    window.addEventListener('pointermove', move)
    document.documentElement.addEventListener('pointerleave', leave)
    return () => { window.removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', leave) }
  }, [])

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

  const panel = {
    position: 'fixed', left: '50%', bottom: 6, transform: 'translateX(-50%)', zIndex: 5000, display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', justifyContent: 'center', maxWidth: '96vw',
    background: 'rgba(14,12,11,0.94)', color: '#e8dcc4', font: '12px/1.4 monospace', padding: '5px 8px', border: '1px solid #5a4a36', borderRadius: 6,
  }
  const button = (on) => ({ background: on ? '#5d4519' : '#221d18', color: '#e8dcc4', border: '1px solid #5a4a36', padding: '3px 7px', font: 'inherit', cursor: 'pointer' })
  return (
    <div style={panel} data-nl-shot-hide>
      <strong>prova da engine</strong>
      <button style={button(shown)} onClick={() => { setNote('montando o campo…'); setShown(true) }}>engine</button>
      <button style={button(!shown)} onClick={() => { setNote(''); setShown(false) }}>campo de hoje</button>
      {shown && LEVELS.map(([id, name]) => <button key={id} style={button(level === id)} onClick={() => setLevel(id)}>{name}</button>)}
      {shown && <button style={button(blows)} onClick={() => setBlows(!blows)}>alguns já atacaram</button>}
      {shown && <button style={button(still)} onClick={() => setStill(!still)}>sem movimento</button>}
      {note ? <span>{note}</span> : shown && spent && <span style={{ opacity: 0.75 }}>{spent.fps} quadros/s · {spent.calls} chamadas · {spent.canvas}</span>}
    </div>
  )
}
