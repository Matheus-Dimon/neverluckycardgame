import React from 'react'

const FLAME = 'M20 4c1 9 11 13 11 25a11 11 0 0 1-22 0c0-7 4-9 5-15 2 2 3 4 3 7 3-5 4-10 3-17z'

const Torch = ({ side }) => (
  <div className={`dungeon-torch ${side}`}>
    <i className="dungeon-light" />
    <svg viewBox="0 0 40 110">
      <g className="dungeon-flame">
        <path d={FLAME} fill="#b5481a" />
        <path d={FLAME} fill="#e89a3c" transform="translate(6.5 14.5) scale(.67)" />
        <path d={FLAME} fill="#f6dc96" transform="translate(12 25) scale(.4)" />
      </g>
      {/* Cesto, cabo e o suporte de ferro na pedra */}
      <path d="M9 37h22l-4 15H13z" fill="#17120e" stroke="#4b4138" strokeWidth="1.4" />
      <path d="M11 42h18M16 37l2 15M24 37l-2 15" stroke="#4b4138" strokeWidth="1.2" />
      <path d="M16 52h8l-2 46h-4z" fill="#2b1d12" stroke="#0b0705" />
      <path d="M8 66h24v6H8zM12 84h16v5H12z" fill="#221e1b" stroke="#544b42" strokeWidth="1.2" />
    </svg>
  </div>
)

/** The dungeon behind every screen: the old hall, columns, an arch, chains and two torches. */
export default function Dungeon() {
  return (
    <div className="dungeon" aria-hidden="true">
      <div className="dungeon-hall" />
      <svg className="dungeon-arch" viewBox="0 0 1200 320" preserveAspectRatio="none">
        <path d="M0 0h1200v320h-52C1120 150 900 74 600 74S80 150 52 320H0z" fill="#12100e" />
        <g fill="none" stroke="#000" strokeWidth="5">
          <path d="M52 320C80 150 300 74 600 74s520 76 548 246" stroke="#2f2a25" strokeWidth="9" />
          <path d="M0 252C60 96 290 22 600 22s540 74 600 230" />
          <path d="M66 254 8 196M126 190 74 122M214 142l-40-82M322 108 296 26M444 84 432 2M564 75V22M676 76l6-54M792 89l20-84M906 114l34-78M1008 154l52-72M1092 208l64-58M1140 270l58-28" strokeWidth="4" />
        </g>
      </svg>
      <div className="dungeon-grain" />
      <i className="dungeon-column left" />
      <i className="dungeon-column right" />
      <i className="dungeon-chain" style={{ left: '13.5%', height: '31%' }} />
      <i className="dungeon-chain far" style={{ left: '16.5%', height: '17%' }} />
      <i className="dungeon-chain" style={{ right: '12%', height: '22%' }} />
      <div className="dungeon-vignette" />
      <Torch side="left" />
      <Torch side="right" />
    </div>
  )
}
