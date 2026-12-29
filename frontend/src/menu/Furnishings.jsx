import React from 'react'
import Crest from '../components/Crest'

/* What hangs and burns in the hall of the menu. All of it is decoration, moved by the compositor alone (styles/menu.css). */
const side = (right) => (right ? 'is-right' : 'is-left')
const LINKS = Array.from({ length: 9 }, (_, i) => i)
const FLAME = 'M20 2c1 10 13 14 13 28a13 13 0 0 1-26 0c0-8 5-10 6-17 2 2 4 5 4 8 3-6 4-11 3-19z'

/** A lantern of iron at the end of its chain, swinging slowly. */
export const Lantern = ({ right = false }) => (
  <svg className={`menu-lantern ${side(right)}`} viewBox="0 0 44 178" aria-hidden="true">
    <g fill="none" stroke="#120d0b" strokeWidth="5">{LINKS.map(i => <ellipse key={i} cx="22" cy={6 + i * 12} rx={i % 2 ? 1 : 4.5} ry="7" />)}</g>
    <g fill="none" stroke="#7a665a" strokeWidth="2.2">{LINKS.map(i => <ellipse key={i} cx="22" cy={6 + i * 12} rx={i % 2 ? 1 : 4.5} ry="7" />)}</g>
    <path d="M10 124h24l-3 46H13z" fill="#7c2108" />
    <g className="menu-glow"><path d="M13 128h18l-2 40H15z" fill="#e8651c" /><path d="M22 132c6 9 6 16 5 24H17c-1-8-1-15 5-24z" fill="#ffc15c" /><path d="M22 142c3 5 3 9 2 14h-4c-1-5-1-9 2-14z" fill="#fff0c8" /></g>
    <path d="M22 108 38 122H6zM8 122h28v4H8zM10 168h24v5H10zM15 173h14l-7 5z" fill="#241c18" stroke="#6b584c" strokeWidth="1" />
    <path d="M12 126l2 42M22 126v42M32 126l-2 42M11 146h22" fill="none" stroke="#1b1411" strokeWidth="2.4" />
  </svg>
)

/** The red banner, with the arms. */
export const Banner = ({ right = false }) => (
  <div className={`menu-banner ${side(right)}`} aria-hidden="true">
    <i /><Crest size={44} small />
  </div>
)

export const Cobweb = ({ right = false }) => (
  <svg className={`menu-cobweb ${side(right)}`} viewBox="0 0 120 120" fill="none" stroke="#e9ddc9" strokeWidth=".9" aria-hidden="true">
    <path d="M0 0 118 24M0 0 92 62M0 0 58 96M0 0 22 118M26 5Q24 14 20 14 18 20 13 22 11 25 5 26M52 11Q46 26 41 28 36 38 25 42 20 50 10 52M80 16Q70 40 62 42 54 56 37 62 28 74 15 78M104 21Q92 54 82 55 70 74 48 80 36 98 18 100" />
  </svg>
)

/** A brazier of iron, with its fire. */
export const Brazier = ({ right = false }) => (
  <div className={`menu-brazier ${side(right)}`} aria-hidden="true">
    <i className="menu-firelight" />
    <svg viewBox="0 0 60 150">
      <g className="menu-fire" transform="translate(10 0)">
        <path d={FLAME} fill="#a8320f" transform="translate(-6 -2) scale(1.3 1.25)" />
        <path d={FLAME} fill="#ef6a1e" transform="translate(-.5 8)" />
        <path d={FLAME} fill="#ffb84d" transform="translate(6 21) scale(.68)" />
        <path d={FLAME} fill="#fff0c4" transform="translate(12 34) scale(.38)" />
      </g>
      <path d="M6 50h48l-8 20H14z" fill="#1d1613" stroke="#6b584c" strokeWidth="1.4" />
      <path d="M3 46h54v6H3zM18 54l3 14M30 54v14M42 54l-3 14" fill="#2a211c" stroke="#5a4a40" strokeWidth="1.2" />
      <path d="M27 70h6v52h-6zM22 92h16v5H22z" fill="#241c18" stroke="#4e4038" />
      <path d="M30 118 12 146M30 118 48 146M30 118V148" stroke="#2a211c" strokeWidth="5" />
      <path d="M29 118 11 146M31 118 49 146" stroke="#5a4a40" strokeWidth="1" />
    </svg>
  </div>
)
