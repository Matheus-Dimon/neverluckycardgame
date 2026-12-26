import { useCallback, useEffect, useRef, useState } from 'react'

/*
 * A panel the player moves around the screen by its head (the next draws, the match history).
 * Where it was left is kept on this device, per panel; it never leaves the screen, also when the
 * window shrinks. A press that does not move is still a click (the head of the next draws folds it),
 * and a double click on the head puts the panel back where it starts.
 */
const MOVES = 5 // pixels before a press becomes a drag
const EDGE = 4  // what is always left between the panel and the edge of the screen

const read = (key) => {
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    return Number.isFinite(saved?.x) && Number.isFinite(saved?.y) ? saved : null
  } catch {
    return null
  }
}
const write = (key, at) => {
  try {
    if (at) localStorage.setItem(key, JSON.stringify(at))
    else localStorage.removeItem(key)
  } catch {} // private mode: it lasts until the page closes
}

/** Inside the screen, for a panel of this size. */
const inside = (at, panel) => {
  const width = panel?.offsetWidth || 0, height = panel?.offsetHeight || 0
  return {
    x: Math.min(Math.max(EDGE, at.x), Math.max(EDGE, window.innerWidth - width - EDGE)),
    y: Math.min(Math.max(EDGE, at.y), Math.max(EDGE, window.innerHeight - height - EDGE)),
  }
}

/**
 * name: which panel, for where it is kept. Gives the ref and the style of the panel, and the handlers
 * of its head. `onClickCapture` on the head swallows the click that ends a drag.
 */
export default function useDraggable(name) {
  const key = `nl.panel.${name}`
  const panel = useRef(null)
  const drag = useRef(null)
  const dragged = useRef(false)
  const [at, setAt] = useState(() => read(key))

  // When the window or the panel changes size, it comes back inside
  useEffect(() => {
    if (!at) return undefined
    const fit = () => setAt(was => {
      if (!was) return was
      const now = inside(was, panel.current)
      return now.x === was.x && now.y === was.y ? was : now
    })
    fit()
    window.addEventListener('resize', fit)
    const watch = typeof ResizeObserver === 'function' && panel.current ? new ResizeObserver(fit) : null
    if (watch) watch.observe(panel.current)
    return () => { window.removeEventListener('resize', fit); watch?.disconnect() }
  }, [!!at]) // eslint-disable-line react-hooks/exhaustive-deps

  const onPointerDown = useCallback((e) => {
    if (e.button !== 0 || !panel.current) return
    const box = panel.current.getBoundingClientRect()
    drag.current = { id: e.pointerId, startX: e.clientX, startY: e.clientY, x: box.left, y: box.top, moving: false }
    dragged.current = false
  }, [])

  const onPointerMove = useCallback((e) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    const dx = e.clientX - d.startX, dy = e.clientY - d.startY
    if (!d.moving) {
      if (Math.hypot(dx, dy) < MOVES) return
      d.moving = true
      e.currentTarget.setPointerCapture?.(e.pointerId)
    }
    e.preventDefault()
    setAt(inside({ x: d.x + dx, y: d.y + dy }, panel.current))
  }, [])

  const onPointerUp = useCallback((e) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    drag.current = null
    if (!d.moving) return
    dragged.current = true
    e.currentTarget.releasePointerCapture?.(e.pointerId)
    setAt(was => { write(key, was); return was })
  }, [key])

  const onClickCapture = useCallback((e) => {
    if (!dragged.current) return
    dragged.current = false
    e.preventDefault()
    e.stopPropagation()
  }, [])

  const onDoubleClick = useCallback(() => {
    write(key, null)
    setAt(null)
  }, [key])

  return {
    ref: panel,
    moved: !!at,
    // Placed by its corner, without the centring of the stylesheet
    style: at ? { left: at.x, top: at.y, right: 'auto', bottom: 'auto', transform: 'none' } : undefined,
    handle: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp, onClickCapture, onDoubleClick },
  }
}
