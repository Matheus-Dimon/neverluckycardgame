import React from 'react'

/**
 * A slab that can be chosen, by pointer or by keyboard.
 * sound: what a click sounds like, when it is not simply choosing it or giving it up.
 */
export default function Tile({ className = '', selected = false, disabled = false, sound, onClick, children }) {
  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      aria-disabled={disabled}
      data-sfx={sound || (disabled ? 'error' : selected ? 'deselect' : 'select')}
      className={`tile ${className} ${selected ? 'selected' : ''} ${disabled ? 'disabled' : ''}`}
      onClick={() => { if (!disabled) onClick() }}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return
        event.preventDefault()
        event.currentTarget.click()
      }}
    >
      {children}
    </div>
  )
}
