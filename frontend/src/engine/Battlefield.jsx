/*
 * The field of a match drawn by the engine, on the page. It goes inside .board-root, behind the panels
 * and over the hand's edge, and is the frontier between the two: the state of the match goes in, who the
 * player picks comes out, and no rule is on either side of it. A move is never held here: whoever gets
 * onPick decides what it does, as with a click on a card.
 *
 * looks: { mine: { skin, frame, board, weapon }, theirs }; portraits: { mine, theirs }, the hero of each side.
 * onPick({ card, owner } | { hero }): owner and hero are 'player1' or 'player2'.
 * onReady(engine, follow): the field is on screen, and from now on the engine shows the fight too
 * (present.js). The board above this one draws what follows from a change in its own layout effect, and
 * this one, which is inside it, has told the engine by then; follow(state) is for whoever is not above it.
 * onFail(reason): it cannot be drawn, now or any more; the caller puts the field of the cards back in the
 * place of this one, and the fight goes on over them.
 */
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import CardTooltip from '../components/CardTooltip.jsx'
import { holograms } from '../holograms/index.js'
import { takeAhead } from './ahead.js'
import { measure, settled } from './area.js'
import { fieldOf } from './field.js'
import { Engine } from './index.js'
import { nookOf } from './layout.js'
import { Pointer, actsOn, cursorOf } from './pointer.js'
import { present } from './present.js'
import '../styles/engine.css'

export { dropAhead, makeAhead } from './ahead.js'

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
  const link = useRef({ engine: null, field: null, state: null, worn: null, refresh: null })
  const [told, setTold] = useState(null) // the unit being described: { id, anchor }

  /** The match now, as the engine reads it: it takes it at once, whatever it is still showing. */
  const worn = JSON.stringify([looks, portraits])
  const follow = (now) => {
    const own = link.current
    if (own.state === now && own.worn === worn) return
    Object.assign(own, { state: now, worn, field: fieldOf(now, { looks, portraits, before: own.field }) })
    own.engine?.setField(own.field).then(() => own.refresh?.())
  }
  props.current = { state, onPick, onReady, onFail, follow }
  useLayoutEffect(() => follow(state), [state, worn])

  useEffect(() => {
    const own = link.current, el = host.current, root = el.parentElement
    let canvas = null
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    let gone = false, framed = ''
    const close = [] // what is undone when it leaves, the last first
    const leave = () => { while (close.length) close.pop()() }
    const fail = (reason) => { if (gone) return; gone = true; leave(); props.current.onFail?.(reason) }
    close.push(() => { canvas?.remove(); el.classList.remove('is-lit'); root.classList.remove('field-tight'); for (const side of ['x', 'y']) root.style.removeProperty(`--nook-${side}`) })

    /** The place of the canvas on the page, and the view for the engine when it is another. */
    const frame = () => {
      const view = measure(root)
      if (!view) return null
      own.engine?.stay(view.page) // (scrolled or pushed: that is not another view)
      // Once the match is over its panels leave: the field stays as it was behind the result
      const now = own.engine?.view
      if (own.state.gameOver && now?.width === view.width && now.height === view.height) return null
      const key = JSON.stringify([{ ...view, page: null }, window.devicePixelRatio])
      if (key === framed) return null
      framed = key
      Object.assign(el.style, { width: `${view.width}px`, height: `${view.height}px` })
      root.classList.toggle('field-tight', view.tight)
      if (view.tight) {
        const nook = nookOf(view)
        root.style.setProperty('--nook-x', `${Math.round(view.page.left + nook.x)}px`)
        root.style.setProperty('--nook-y', `${Math.round(view.page.top + nook.y)}px`)
      }
      return view
    }

    const open = async () => {
      await settled(root, () => gone)
      if (gone) return
      const view = frame()
      if (!view) throw new Error('there is no room for the field')
      // The one that has been getting ready since the dice, or one made now (ahead.js)
      const ahead = takeAhead(), seen = { view, calm: calm.matches, onRest: () => own.refresh?.(), onFail: fail }
      canvas = ahead?.canvas || document.createElement('canvas')
      el.appendChild(canvas)
      const engine = ahead || new Engine({ canvas, ...seen })
      close.push(() => { own.engine = null; engine.dispose() })
      ahead?.adopt(seen)

      const pointer = new Pointer({
        at: (x, y) => engine.at(x, y),
        acts: (id) => actsOn(own.field, id),
        onHover: (id) => { engine.hover(id); canvas.style.cursor = cursorOf(own.field, id) },
        onDescribe: (id) => {
          const seen = () => {
            const { page } = engine, r = engine.rectOf(id) || { left: 0, right: 0, top: 0, bottom: 0 }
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
      const point = (e) => ({ x: e.clientX - engine.page.left, y: e.clientY - engine.page.top, mouse: e.pointerType === 'mouse', time: e.timeStamp })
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
      on(window, 'scroll', reframe, { passive: true, capture: true })
      close.push(() => { clearTimeout(later); clearInterval(watch); size.disconnect() })

      own.engine = engine
      await engine.setField(own.field)
      if (gone) return
      el.classList.add('is-lit') // (the hall comes out of the dark)
      present(engine) // (it leaves with the engine)
      holograms.prefetch(own.state.player1.hand.map(card => card.id)) // (the board asks for the next ones as they come)
      props.current.onReady?.(engine, (now) => props.current.follow(now))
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
