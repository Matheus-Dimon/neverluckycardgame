import React, { useCallback, useEffect, useState } from 'react'
import { MATCH_ENGINE } from '../engine/flag.js'
import { hologramSettings } from '../holograms/index.js'

/*
 * The field of a match drawn by the battlefield engine, seen from the board. The engine is a download of
 * its own, asked for only here and only while it is on (engine/flag.js). Whatever goes wrong with it, at
 * any moment of the match, the board puts the field of the cards back and the match goes on.
 */

/**
 * Whether the engine draws the field of this match, and what to call when it cannot: { on, fail(reason) }.
 * Who turned the 3D figures off keeps the cards. Once it has failed, the cards stay until the page is opened again.
 */
let failed = null
const told = new Set() // everybody who asked: the board, and the screen that opens the canvas of the effects
export function useEngineField() {
  const [, redraw] = useState(0)
  useEffect(() => {
    const again = () => redraw(n => n + 1), leave = hologramSettings.subscribe(again)
    told.add(again)
    return () => { leave(); told.delete(again) }
  }, [])
  const fail = useCallback((reason) => {
    if (!failed) console.warn('Battlefield engine: the cards are back,', reason)
    failed = reason || 'unknown'
    told.forEach(again => again())
  }, [])
  return { on: MATCH_ENGINE && !failed && hologramSettings.mode !== 'off', fail }
}

/** What breaks while the page draws it does not take the match with it. */
class Guard extends React.Component {
  state = { broken: false }
  static getDerivedStateFromError() { return { broken: true } }
  componentDidCatch(error) { this.props.onFail(error?.message || String(error)) }
  render() { return this.state.broken ? null : this.props.children }
}

const download = () => import('../engine/Battlefield.jsx')

/*
 * Ahead of the match. While it is being set up the engine is downloaded; on the screens right before it one is
 * made (whole: engine/ahead.js), which the board takes as it opens. Whoever goes anywhere else lets go of it.
 * If any of it fails, the match asks for everything again.
 */
let expected = false
export const readyEngine = (whole = false) => {
  expected = whole
  download().then(({ makeAhead }) => { if (expected) makeAhead(window.matchMedia('(prefers-reduced-motion: reduce)').matches) }).catch(() => {})
}
export const dismissEngine = () => {
  if (!expected) return
  expected = false
  download().then(({ dropAhead }) => { if (!expected) dropAhead() }).catch(() => {})
}

/** The props are those of engine/Battlefield.jsx. */
export default function EngineField(props) {
  const { onFail } = props
  const [Field, setField] = useState(null)
  useEffect(() => {
    let gone = false
    download().then(
      (module) => { if (!gone) setField(() => module.default) },
      (error) => { if (!gone) onFail(`not downloaded: ${error?.message || error}`) })
    return () => { gone = true }
  }, [])
  return Field && <Guard onFail={onFail}><Field {...props} /></Guard>
}

/**
 * A row of the field with nothing to see in it: it keeps the room the engine measures, and one empty
 * mark for each unit, by which the moves, the sounds and the tutorial find who is on the field.
 */
export function StandInLane({ cards = [], laneType, playerKey }) {
  return (
    <div className={`lane lane-${laneType}`} data-lane={laneType} data-player={playerKey}>
      <div className="lane-cards">{cards.map(card => <div key={card.id} data-card-id={card.id} />)}</div>
    </div>
  )
}
