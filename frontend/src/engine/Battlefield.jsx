/*
 * The field of a match drawn by the engine, on the page. It goes inside .board-root, behind the panels
 * and over the hand's edge, and is the frontier between the two: the state of the match goes in, who the
 * player picks comes out, and no rule is on either side of it. A move is never held here: whoever gets
 * onPick decides what it does, as with a click on a card.
 *
 * looks: { mine: { skin, frame, board }, theirs }; portraits: { mine, theirs }, the hero of each side.
 * onPick({ card, owner } | { hero }): owner and hero are 'player1' or 'player2'.
 * onReady(engine): the field is on screen. onFail(reason): it cannot be drawn, now or any more; the
 * caller puts the field of the cards back in the place of this one.
 */
import React, { useEffect, useRef, useState } from 'react'
import CardTooltip from '../components/CardTooltip.jsx'
import { measure, settled } from './area.js'
import { fieldOf } from './field.js'
import { Pointer, actsOn, cursorOf } from './pointer.js'
import '../styles/engine.css'

const PLAYERS = ['player1', 'player2']
const HERO = 'hero:' // before the player's key, in the id of a hero (field.js)

/** The card of a unit on the field, as the match has it now, and whose it is. */
function unitOf(state, id) {
  for (const owner of PLAYERS) for (const lane of Object.values(state?.[owner]?.field || {})) {
    const card = lane.find(c => c.id === id)
    if (card) return { card, owner }
  }
  return null
}

export default function Battlefield({ state, looks, portraits, onPick, onReady, onFail }) {
  const host = useRef(null)
  const props = useRef(null)
  props.current = { state, onPick, onReady, onFail }
  const link = useRef({ engine: null, pointer: null, field: null })
  const [told, setTold] = useState(null) // the unit being described: { id, anchor }

  // The match, as the engine reads it
  const worn = JSON.stringify([looks, portraits])
  useEffect(() => {
    const own = link.current
    own.field = fieldOf(state, { looks, portraits, before: own.field })
    own.engine?.setField(own.field).then(() => own.refresh?.())
  }, [state, worn])

  useEffect(() => {
    const own = link.current, el = host.current, root = el.parentElement
    const canvas = document.createElement('canvas')
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    let gone = false, framed = ''
    const close = [] // what is undone when it leaves, the last first
    const leave = () => { while (close.length) close.pop()() }
    const fail = (reason) => { if (gone) return; gone = true; leave(); props.current.onFail?.(reason) }
    el.appendChild(canvas)
    close.push(() => { canvas.remove(); root.classList.remove('field-tight'); root.style.removeProperty('--field-top') })

    /** The place of the canvas on the page, and the view for the engine when it is another. */
    const frame = () => {
      const view = measure(root), key = view && JSON.stringify([view, window.devicePixelRatio])
      if (!view || key === framed) return null
      framed = key
      Object.assign(el.style, { width: `${view.width}px`, height: `${view.height}px` })
      root.classList.toggle('field-tight', view.tight)
      root.style.setProperty('--field-top', `${view.top}px`)
      return view
    }

    const open = async () => {
      const [{ Engine }] = await Promise.all([import('./index.js'), settled(root, () => gone)])
      if (gone) return
      const view = frame()
      if (!view) throw new Error('there is no room for the field')
      const engine = new Engine({ canvas, view, calm: calm.matches, onRest: () => own.refresh?.(), onFail: fail })
      close.push(() => { own.engine = null; engine.dispose() })

      const pointer = new Pointer({
        at: (x, y) => engine.at(x, y),
        acts: (id) => actsOn(own.field, id),
        onHover: (id) => { engine.hover(id); canvas.style.cursor = cursorOf(own.field, id) },
        onDescribe: (id) => {
          const seen = () => {
            const page = canvas.getBoundingClientRect(), r = engine.rectOf(id) || { left: 0, right: 0, top: 0, bottom: 0 }
            return { left: page.left + r.left, right: page.left + r.right, top: page.top + r.top, bottom: page.top + r.bottom, width: r.right - r.left, height: r.bottom - r.top }
          }
          setTold(id === null || id.startsWith(HERO) ? null : { id, anchor: { getBoundingClientRect: seen } })
        },
        onPick: (id) => {
          const target = id.startsWith(HERO) ? { hero: id.slice(HERO.length) } : unitOf(props.current.state, id)
          if (target) props.current.onPick?.(target)
        },
      })
      own.refresh = () => {
        pointer.refresh((id) => !!unitOf(props.current.state, id))
        canvas.style.cursor = cursorOf(own.field, pointer.over)
      }
      close.push(() => { own.refresh = null; pointer.dispose(); setTold(null) })

      const on = (target, name, what, options) => { target.addEventListener(name, what, options); close.push(() => target.removeEventListener(name, what, options)) }
      const point = (e) => { const page = canvas.getBoundingClientRect(); return { x: e.clientX - page.left, y: e.clientY - page.top, mouse: e.pointerType === 'mouse', time: e.timeStamp } }
      on(canvas, 'pointermove', (e) => pointer.move(point(e)))
      on(canvas, 'pointerdown', (e) => pointer.down(point(e)))
      on(canvas, 'pointerup', (e) => pointer.up(e.timeStamp))
      on(canvas, 'pointercancel', () => pointer.leave())
      on(canvas, 'pointerleave', () => pointer.leave())
      on(canvas, 'click', (e) => pointer.click(point(e)))
      on(canvas, 'contextmenu', (e) => { if (pointer.touched) e.preventDefault() })
      // A touch anywhere else takes the description away
      on(window, 'pointerdown', (e) => { if (e.pointerType !== 'mouse' && e.target !== canvas) pointer.describe(null) }, true)
      // The camera follows the mouse a little, all over the page; a finger does not move it
      on(window, 'pointermove', (e) => { if (e.pointerType === 'mouse') engine.look((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1) }, { passive: true })
      on(document.documentElement, 'pointerleave', () => engine.look())
      on(calm, 'change', () => engine.setCalm(calm.matches))

      // Another window size, or a panel that opened, closed or was dragged: framed again
      const reframe = () => { if (gone || document.hidden) return; const next = frame(); if (next) engine.setView(next) }
      let later = 0
      const size = new ResizeObserver(() => { clearTimeout(later); later = setTimeout(reframe, 120) })
      size.observe(root)
      const watch = setInterval(reframe, 500)
      close.push(() => { clearTimeout(later); clearInterval(watch); size.disconnect() })

      own.engine = engine
      await engine.setField(own.field)
      if (!gone) props.current.onReady?.(engine)
    }
    open().catch((error) => { console.error('Battlefield:', error); fail(error?.message || String(error)) })
    return () => { gone = true; leave() }
  }, [])

  const unit = told && unitOf(state, told.id)
  return (
    <div ref={host} className="battlefield">
      {unit && <CardTooltip card={unit.card} anchor={told.anchor} onVictim={(id) => link.current.engine?.mark(id)} />}
    </div>
  )
}
