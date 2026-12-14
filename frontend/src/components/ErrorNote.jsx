import React, { useEffect } from 'react'
import { sfx } from '../utils/sfx'

/** Says, and sounds, that something went wrong. Shows nothing without a message. */
export default function ErrorNote({ children, action }) {
  useEffect(() => {
    if (children) sfx.play('error')
  }, [children])

  if (!children) return null
  return <div className="note is-error" role="alert"><span>{children}</span>{action}</div>
}
