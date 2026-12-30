import React from 'react'
import Icon from '../components/icons'

/*
 * A button of the menu: a slab of black basalt, carved, with fire in its cracks (styles/menu.css). At rest
 * the fire is nearly out; the pointer, the keyboard or a press blows on it. grand: the two great modes,
 * larger and always alight. Each one cracks in its own way (n).
 */
const CRACKS = [
  ['M-5 66 28 60 52 66 88 52 121 61 160 47 196 58 236 45 262 52 305 40', 'M52 66 60 82M121 61 112 78M160 47 170 31M236 45 244 28 238 14'],
  ['M-5 24 22 34 44 28 71 45 104 40 128 58 171 54 203 70 248 61 305 74', 'M44 28 52 10M104 40 118 24 114 8M171 54 180 38M203 70 196 84'],
  ['M-5 74 34 63 60 70 97 60 119 66 158 74 199 61 231 67 262 48 288 30 292 -4', 'M97 60 104 42M199 61 188 46M262 48 280 56 305 52'],
  ['M66 -4 58 16 74 34 62 52 80 68 72 86', 'M74 34 104 40 128 32 159 44M80 68 122 72 160 64 206 74 251 66 305 72'],
  ['M-5 58 40 66 84 54 131 68 168 60 214 70 258 52 305 60', 'M84 54 78 36M168 60 176 44 170 30M258 52 270 34'],
]
export function Cracks({ n = 0 }) {
  const [through, off] = CRACKS[n % CRACKS.length]
  return (
    <svg className="slab-cracks" viewBox="0 0 300 80" preserveAspectRatio="none" aria-hidden="true">
      <path className="is-heat" d={through} />
      <path className="is-cut" d={through + off} />
      <path className="is-fire" d={through + off} />
      <path className="is-core" d={through} />
    </svg>
  )
}

export default function Slab({ icon, title, text = null, n = 0, grand = false, className = '', children = null, ...button }) {
  return (
    <button type="button" className={`slab ${grand ? 'is-grand' : ''} ${className}`} title={title} {...button}>
      <span className="slab-stone" aria-hidden="true"><Cracks n={n} /></span>
      <span className="slab-socket" aria-hidden="true">
        {grand && <i className="slab-flame" />}
        <Icon name={icon} />
      </span>
      <span className="slab-words">
        <strong>{title}</strong>
        {text && <small>{text}</small>}
        {children}
      </span>
    </button>
  )
}
