import React from 'react'

// Cells of a 3x3 grid, counted from 1
const PIPS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] }

// How to turn the cube so that each face looks at the player (see .die-face-N)
const TURNS = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] }

/** A die that rolls when it appears and stops at `value`. */
export default function Die({ value }) {
  const [x, y] = TURNS[value]
  return (
    <div className="die" role="img" aria-label={String(value)}>
      <div className="die-cube" style={{ '--x': `${x}deg`, '--y': `${y}deg` }}>
        {Object.entries(PIPS).map(([face, pips]) => (
          <div key={face} className={`die-face die-face-${face}`}>
            {pips.map(cell => (
              <i key={cell} style={{ gridArea: `${Math.ceil(cell / 3)} / ${(cell - 1) % 3 + 1}` }} />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
