import React, { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const MARGIN = 6

/** A short description above its anchor (below if there is no room), always inside the screen. */
export default function FloatingInfo({ anchor, children }) {
  const ref = useRef(null)
  const [position, setPosition] = useState({ visibility: 'hidden' })

  useLayoutEffect(() => {
    const target = anchor.getBoundingClientRect()
    const { offsetWidth: width, offsetHeight: height } = ref.current
    const above = target.top - height - MARGIN
    const top = above >= MARGIN ? above : Math.min(target.bottom + MARGIN, window.innerHeight - height - MARGIN)
    const left = target.left + target.width / 2 - width / 2
    setPosition({
      top: Math.max(MARGIN, top),
      left: Math.max(MARGIN, Math.min(left, window.innerWidth - width - MARGIN)),
    })
  }, [anchor])

  return createPortal(
    <div ref={ref} className="floating-info" role="tooltip" style={position}>{children}</div>,
    document.body
  )
}
