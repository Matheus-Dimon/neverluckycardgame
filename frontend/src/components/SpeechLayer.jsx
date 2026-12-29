import React, { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { voices } from '../audio/voices.js'
import { places } from '../choreography/places.js'
import { heroSpot } from '../utils/combatAnimation.js'

/*
 * The speech balloon: what a hero says, beside it, for as long as it says it. It goes
 * above whoever speaks, else below, else to a side: wherever it covers neither the mana, the life
 * nor the end-turn button (on a phone those are close to everything), and inside the safe area.
 * Placed again when the screen turns or changes size. One at a time, as the voices.
 * The words of the end come when the end screen already covers the board: they are read at its top,
 * with the name of who says them.
 */
const HUD = '.end-turn, .stat-hp, .hero-mana, .hero-power-badge, .hand'
const GAP = 6
const ENDS = ['death', 'victory']

const elementOf = (at) => {
  if (!at) return null
  return heroSpot(at.replace('hero:', ''))
}
const overlaps = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top

/** Where the balloon goes, given the speaker's box and the balloon's size. */
function place(box, width, height) {
  const safe = {
    left: 8, top: 8 + (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-top')) || 0),
    right: window.innerWidth - 8, bottom: window.innerHeight - 8,
  }
  const hud = [...document.querySelectorAll(HUD)].map(el => el.getBoundingClientRect()).filter(r => r.width && r.height)
  const middle = box.left + box.width / 2
  const spots = [
    { left: middle - width / 2, top: box.top - height - GAP, tail: 'down' },
    { left: middle - width / 2, top: box.bottom + GAP, tail: 'up' },
    { left: box.right + GAP, top: box.top + box.height / 2 - height / 2, tail: 'left' },
    { left: box.left - width - GAP, top: box.top + box.height / 2 - height / 2, tail: 'right' },
  ].map(spot => {
    const left = Math.max(safe.left, Math.min(safe.right - width, spot.left))
    const top = Math.max(safe.top, Math.min(safe.bottom - height, spot.top))
    // (near an edge the balloon is pushed inside, and its tail still points at who speaks)
    return { ...spot, left, top, toward: Math.max(14, Math.min(width - 14, middle - left)), rect: { left, top, right: left + width, bottom: top + height } }
  })
  return spots.find(spot => !hud.some(r => overlaps(spot.rect, r))) || spots[0]
}

/** The last words, over the end screen. */
function LastWords({ line, name, onGone }) {
  const gone = React.useRef(onGone)
  gone.current = onGone
  useEffect(() => {
    const timer = setTimeout(() => gone.current(), line.ms)
    return () => clearTimeout(timer)
  }, [line])
  return (
    <div className="speech-balloon is-last" role="status" style={{ '--speech-ms': `${line.ms}ms` }}>
      {name && <b>{name}</b>}{line.text}
    </div>
  )
}

function Balloon({ line, onGone }) {
  const [spot, setSpot] = useState(null)
  const ref = React.useRef(null)
  const gone = React.useRef(onGone)
  gone.current = onGone
  useEffect(() => {
    const measure = () => {
      const el = elementOf(line.at), me = ref.current
      if (!el || !me) { setSpot(null); return }
      const box = places.rect(el)
      setSpot(place(box, me.offsetWidth, me.offsetHeight))
    }
    measure()
    window.addEventListener('resize', measure)
    window.addEventListener('orientationchange', measure)
    const timer = setTimeout(() => gone.current(), line.ms)
    return () => { clearTimeout(timer); window.removeEventListener('resize', measure); window.removeEventListener('orientationchange', measure) }
  }, [line])
  return (
    <div ref={ref} className={`speech-balloon tail-${spot?.tail || 'down'}`} role="status"
      style={{ left: spot?.left ?? -9999, top: spot?.top ?? -9999, '--tail-x': spot ? `${Math.round(spot.toward)}px` : '50%', '--speech-ms': `${line.ms}ms` }}>
      {line.text}
    </div>
  )
}

/** names: { player1, player2 }, as the board shows them. */
export default function SpeechLayer({ names = {} }) {
  const [line, setLine] = useState(null)
  useEffect(() => {
    let n = 0
    return voices.onLine(next => setLine(next && { ...next, id: ++n }))
  }, [])
  const last = ENDS.includes(line?.trigger)
  const gone = () => setLine(now => (now?.id === line.id ? null : now))
  return (
    <>
      <div className="speech-layer" aria-live="polite">
        {line && !last && <Balloon key={line.id} line={line} onGone={gone} />}
      </div>
      {last && createPortal( // out of the board, as the end screen is
        <div className="speech-layer over-end">
          <LastWords key={line.id} line={line} name={names[line.at?.replace('hero:', '')]} onGone={gone} />
        </div>,
        document.body,
      )}
    </>
  )
}
