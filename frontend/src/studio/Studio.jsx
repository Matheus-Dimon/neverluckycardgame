import React, { useEffect, useMemo, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { GSDevTools } from 'gsap/GSDevTools'
import { CUES } from '../choreography/cues/index.js'
import { director } from '../choreography/director.js'
import { problemsOf } from '../choreography/schema.js'
import { quality } from '../utils/quality.js'
import { buildStudioScene, CAUSES, SCHOOLS } from './scenes.js'

/*
 * The animation studio: pick a score, who acts, on whom, how hard, of which school and, for a
 * death, of what; play it, repeat it, pause, step a frame and slow it down (GSDevTools), change its
 * numbers live, switch the quality and the size of the screen, and copy the score as JSON.
 * It plays over the measured board (?perf) and never touches the match: no result is applied.
 */
gsap.registerPlugin(GSDevTools)

const SIZES = [[360, 640], [390, 844], [844, 390], [768, 1024], [1366, 768], [1920, 1080]]
const panel = {
  position: 'fixed', top: 8, right: 8, width: 360, maxHeight: 'calc(100vh - 80px)', overflow: 'auto', zIndex: 5000,
  background: 'rgba(14,12,11,0.94)', color: '#e8dcc4', font: '12px/1.4 monospace', padding: 10, border: '1px solid #5a4a36', borderRadius: 6,
}
const row = { display: 'flex', gap: 6, alignItems: 'center', margin: '4px 0', flexWrap: 'wrap' }
const input = { background: '#221d18', color: '#e8dcc4', border: '1px solid #5a4a36', padding: '2px 4px', font: 'inherit' }
const button = { ...input, cursor: 'pointer' }

const board = () => window.__nlPerf?.state?.()
const unitsOf = (player) => [...(player?.field?.melee || []), ...(player?.field?.ranged || [])]

/** Every number of a score, as [path, value], to edit them one by one. */
function numbersOf(value, path = []) {
  if (typeof value === 'number') return [[path, value]]
  if (value && typeof value === 'object') return Object.entries(value).flatMap(([k, v]) => numbersOf(v, [...path, k]))
  return []
}
function setAt(object, path, value) {
  const copy = structuredClone(object)
  let at = copy
  path.slice(0, -1).forEach(k => { at = at[k] })
  at[path.at(-1)] = value
  return copy
}

export default function Studio() {
  const [ready, setReady] = useState(false)
  const [cueId, setCueId] = useState('attack.melee')
  const [edited, setEdited] = useState(() => structuredClone(CUES['attack.melee']))
  const [attacker, setAttacker] = useState('')
  const [target, setTarget] = useState('hero:player2')
  const [damage, setDamage] = useState(4)
  const [school, setSchool] = useState('fire')
  const [cause, setCause] = useState('strike')
  const [level, setLevel] = useState(quality.level)
  const [loop, setLoop] = useState(false)
  const [note, setNote] = useState('')
  const tools = useRef(null)
  const lastRun = useRef(null)

  // The measured board: full on both sides
  useEffect(() => {
    const wait = setInterval(() => {
      if (!window.__nlPerf) return
      clearInterval(wait)
      window.__nlPerf.fill()
      setTimeout(() => setReady(true), 600)
    }, 200)
    return () => clearInterval(wait)
  }, [])

  const state = ready ? board() : null
  const mine = useMemo(() => unitsOf(state?.player1), [state])
  const theirs = useMemo(() => unitsOf(state?.player2), [state])
  useEffect(() => { if (!attacker && mine[0]) setAttacker(mine[0].id) }, [mine, attacker])

  const choose = (id) => { setCueId(id); setEdited(structuredClone(CUES[id])) }
  const problems = problemsOf(edited)

  const play = () => {
    if (problems.length) { setNote(problems.join('\n')); return }
    const built = buildStudioScene(edited, { state: board(), attacker, target, damage: Number(damage), school, cause })
    if (!built) { setNote('Nothing to play this on: choose another attacker or target.'); return }
    setNote('')
    const run = director.play(edited, built.scene, {
      onDone: () => { built.restore?.(); if (loop) setTimeout(play, 400) },
    })
    lastRun.current = run
    tools.current?.kill()
    if (run.timeline) tools.current = GSDevTools.create({ animation: run.timeline, globalSync: false, persist: false, id: 'nl-studio', css: 'z-index: 5001' })
  }

  const copy = () => navigator.clipboard?.writeText(JSON.stringify(edited, null, 2)).then(() => setNote('Score copied.'), () => setNote('The clipboard refused.'))
  const resize = ([w, h]) => window.open(window.location.href, `studio-${w}x${h}`, `width=${w},height=${h}`)
  const slow = (k) => { const run = lastRun.current; if (run?.timeline) run.timeline.timeScale(run.speed * k) }

  return (
    <div style={panel}>
      <strong>NeverLucky · estúdio de animação</strong>
      {!ready && <div>Montando o tabuleiro…</div>}
      <div style={row}>
        <select style={input} value={cueId} onChange={e => choose(e.target.value)}>
          {Object.keys(CUES).sort().map(id => <option key={id} value={id}>{id}</option>)}
        </select>
      </div>
      <div style={row}>
        atacante <select style={input} value={attacker} onChange={e => setAttacker(e.target.value)}>
          {mine.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
      </div>
      <div style={row}>
        alvo <select style={input} value={target} onChange={e => setTarget(e.target.value)}>
          <option value="hero:player2">herói rival</option>
          {theirs.map(u => <option key={u.id} value={`card:${u.id}`}>{u.name}</option>)}
        </select>
      </div>
      <div style={row}>
        dano <input style={{ ...input, width: 44 }} type="number" min="0" max="20" value={damage} onChange={e => setDamage(e.target.value)} />
        escola <select style={input} value={school} onChange={e => setSchool(e.target.value)}>{SCHOOLS.map(s => <option key={s}>{s}</option>)}</select>
        morte por <select style={input} value={cause} onChange={e => setCause(e.target.value)}>{CAUSES.map(s => <option key={s}>{s}</option>)}</select>
      </div>
      <div style={row}>
        <button style={button} onClick={play}>tocar</button>
        <label><input type="checkbox" checked={loop} onChange={e => setLoop(e.target.checked)} /> repetir</label>
        <button style={button} onClick={() => slow(0.25)}>0,25×</button>
        <button style={button} onClick={() => slow(1)}>1×</button>
        <button style={button} onClick={copy}>copiar JSON</button>
      </div>
      <div style={row}>
        qualidade {['alto', 'médio', 'baixo'].map((name, i) => (
          <button key={name} style={{ ...button, outline: level === i ? '1px solid #e8b04a' : 'none' }} onClick={() => { quality.level = i; quality.forced = i; setLevel(i) }}>{name}</button>
        ))}
      </div>
      <div style={row}>
        tela {SIZES.map(size => <button key={size.join()} style={button} onClick={() => resize(size)}>{size.join('×')}</button>)}
      </div>
      {note && <pre style={{ whiteSpace: 'pre-wrap', color: '#e8b04a' }}>{note}</pre>}
      <div style={{ marginTop: 6 }}>
        {numbersOf(edited).map(([path, value]) => (
          <div key={path.join('.')} style={row}>
            <span style={{ flex: 1, opacity: 0.8 }}>{path.join('.')}</span>
            <input style={{ ...input, width: 70 }} type="number" step="any" value={value}
              onChange={e => setEdited(setAt(edited, path, Number(e.target.value)))} />
          </div>
        ))}
        {numbersOf(edited).length === 0 && <div>Esta partitura não tem números editáveis.</div>}
        <details>
          <summary>curvas e textos</summary>
          {Object.entries(edited.tracks || {}).flatMap(([track, entries]) => entries.map((entry, i) => (
            <div key={`${track}${i}`} style={row}>
              <span style={{ flex: 1 }}>{track}[{i}] {entry.op}</span>
              <input style={{ ...input, width: 110 }} value={entry.ease || ''} placeholder="ease"
                onChange={e => setEdited(setAt(edited, ['tracks', track, i, 'ease'], e.target.value || undefined))} />
            </div>
          )))}
        </details>
      </div>
    </div>
  )
}
