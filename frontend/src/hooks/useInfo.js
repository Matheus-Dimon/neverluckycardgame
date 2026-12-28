import { useCallback, useEffect, useRef, useState } from 'react'

export const HOLD_MS = 350
export const TAP_MS = 3000

/**
 * When to describe a card, a power or a passive: while the mouse is over it or, on a touch
 * screen, while it is held. A tap on something `inert` (that would do nothing) describes it too,
 * for a while or until the next touch.
 *
 * Returns the element to describe (for FloatingInfo), or null, and the handlers for that element.
 */
export default function useInfo({ inert = false } = {}) {
  const [anchor, setAnchor] = useState(null)
  const timer = useRef(null)
  const held = useRef(false) // the click that ends a long press must not play the card
  const touched = useRef(false)

  const hide = useCallback(() => {
    clearTimeout(timer.current)
    setAnchor(null)
  }, [])

  useEffect(() => () => clearTimeout(timer.current), [])

  // Any other touch takes the description away
  useEffect(() => {
    if (!anchor) return
    const onTouch = (e) => { if (e.pointerType !== 'mouse') hide() }
    window.addEventListener('pointerdown', onTouch, true)
    return () => window.removeEventListener('pointerdown', onTouch, true)
  }, [anchor, hide])

  const handlers = {
    onPointerEnter: (e) => { if (e.pointerType === 'mouse') setAnchor(e.currentTarget) },
    onPointerLeave: hide,
    onPointerCancel: hide,
    onPointerDown: (e) => {
      touched.current = e.pointerType !== 'mouse'
      held.current = false
      if (!touched.current) return
      const el = e.currentTarget
      clearTimeout(timer.current)
      timer.current = setTimeout(() => {
        held.current = true
        setAnchor(el)
      }, HOLD_MS)
    },
    onPointerUp: () => { if (touched.current) hide() },
    onClickCapture: (e) => {
      if (held.current) {
        held.current = false
        e.stopPropagation()
      } else if (!inert) {
        // With the mouse it stays while the pointer is there (a spell being aimed keeps its text);
        // a touch that plays the card takes it away
        if (touched.current) hide()
      } else if (touched.current) {
        setAnchor(e.currentTarget)
        timer.current = setTimeout(hide, TAP_MS)
      }
    },
    onContextMenu: (e) => { if (touched.current) e.preventDefault() },
  }

  return [anchor, handlers]
}
