import React, { useEffect, useState } from 'react'
import { voices } from '../audio/voices.js'
import { places } from '../choreography/places.js'
import { heroSpot } from '../utils/combatAnimation.js'

/*
 * The speech balloons: what a character says, beside it, for as long as it says it. A balloon goes
 * above whoever speaks, else below, else to a side: wherever it covers neither the mana, the life
 * nor the end-turn button (on a phone those are close to everything), and inside the safe area.
 * Placed again when the screen turns or changes size. Two at most, as the voices.
 */
const HUD = '.end-turn, .stat-hp, .hero-mana, .hero-power-badge, .hand'
const GAP = 6

const elementOf = (at) => {
  if (!at) return null
  const [kind, id] = at.split(':')
  if (kind === 'hero') return heroSpot(id)
  return document.querySelector(`.lane-cards [data-card-id="${CSS.escape(id)}"]`)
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
    return { ...spot, left, top, rect: { left, top, right: left + width, bottom: top + height } }
  })
  return spots.find(spot => !hud.some(r => overlaps(spot.rect, r))) || spots[0]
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
      style={{ left: spot?.left ?? -9999, top: spot?.top ?? -9999, '--speech-ms': `${line.ms}ms` }}>
      {line.text}
    </div>
  )
}

export default function SpeechLayer() {
  const [lines, setLines] = useState([])
  useEffect(() => voices.onLine((line) => {
    const id = `${performance.now()}-${Math.random()}`
    setLines(all => [...all.filter(l => l.at !== line.at), { ...line, id }].slice(-2))
  }), [])
  return (
    <div className="speech-layer" aria-live="polite">
      {lines.map(line => <Balloon key={line.id} line={line} onGone={() => setLines(all => all.filter(l => l.id !== line.id))} />)}
    </div>
  )
}
