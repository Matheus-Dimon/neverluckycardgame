import React, { useId } from 'react'

/*
 * The arms of NeverLucky: a great die of black stone, broken in two and eaten by lava, on a shield. Luck,
 * destroyed. One drawing for every size: `small` (up to some 48 px: a tab, a corner) keeps the shield, the two
 * halves with their pips and the lava, larger, and leaves out what would be noise. Nothing is written on it.
 * The lava breathes slowly (styles/menu.css), and is still with reduced motion.
 */
const SHIELD = 'M100 4 186 25V98C186 150 150 183 100 202 50 183 14 150 14 98V25Z'
const FIELD = 'M100 15 176 34V98C176 143 144 172 100 189 56 172 24 143 24 98V34Z'
const LAVA = 'M101 30 111 50 98 66 113 84 99 101 113 121 101 140 109 160 94 170 85 149 95 129 83 109 94 90 82 70 92 48Z'
const CORE = 'M101 46 105 60 95 74 106 90 97 106 106 124 97 144 91 132 98 114 90 100 97 84 89 70 96 54Z'
/* The halves: their top, their side, and its pips */
const LEFT = { top: '95,41 38,73 88,105 100,86 86,68', side: '38,73 88,105 101,126 91,146 95,168 38,136' }
const RIGHT = { top: '105,41 162,73 112,105 100,86 114,68', side: '162,73 162,136 105,168 101,146 111,126 112,105' }

export default function Crest({ size = 200, small = size <= 48, className = '', title = 'NeverLucky' }) {
  const id = `crest-${useId().replace(/:/g, '')}`, at = (name) => `url(#${id}${name})`
  const edge = small ? 5 : 2
  return (
    <svg className={`crest ${className}`} width={size} height={size * 1.04} viewBox="0 0 200 208" role="img" aria-label={title}>
      <defs>
        <linearGradient id={`${id}stone`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#4b413c" /><stop offset=".45" stopColor="#241e1b" /><stop offset="1" stopColor="#0d0a09" /></linearGradient>
        <radialGradient id={`${id}field`} cx=".5" cy=".55" r=".62"><stop offset="0" stopColor="#7a2410" /><stop offset=".55" stopColor="#32100a" /><stop offset="1" stopColor="#120908" /></radialGradient>
        <linearGradient id={`${id}top`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#716259" /><stop offset="1" stopColor="#3a302b" /></linearGradient>
        <linearGradient id={`${id}dark`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#332a26" /><stop offset=".7" stopColor="#171210" /><stop offset="1" stopColor="#5e2411" /></linearGradient>
        <linearGradient id={`${id}lit`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#7a2c12" /><stop offset=".35" stopColor="#2e221d" /><stop offset="1" stopColor="#201917" /></linearGradient>
        <linearGradient id={`${id}lava`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffd77a" /><stop offset=".4" stopColor="#ff8a2a" /><stop offset="1" stopColor="#d1330f" /></linearGradient>
        <radialGradient id={`${id}heat`}><stop offset="0" stopColor="#ff7a24" stopOpacity=".75" /><stop offset=".5" stopColor="#e0430f" stopOpacity=".28" /><stop offset="1" stopColor="#c22e15" stopOpacity="0" /></radialGradient>
      </defs>

      <path d={SHIELD} fill={at('stone')} stroke="#060404" strokeWidth={edge} />
      <path d={FIELD} fill={at('field')} stroke="#a98548" strokeOpacity={small ? 0.8 : 0.6} strokeWidth={small ? 4 : 1.6} />
      {!small && (
        <>
          <path d="M100 7 183 27V98C183 148 148 180 100 199" fill="none" stroke="#e9ddc9" strokeOpacity=".14" strokeWidth="1.4" />
          <g fill="none" stroke="#0a0504" strokeOpacity=".7" strokeWidth="1.6"><path d="M28 118 40 111 47 120 58 116M172 58 160 66 163 78 152 84M37 44 46 54 43 62" /></g>
          <g fill="none" stroke="#ff5a1f" strokeOpacity=".5" strokeWidth="1"><path d="M28 119 40 112 47 121 58 117M172 59 160 67 163 79 152 85" /></g>
          <g fill="#b08d4f" stroke="#1a100a" strokeWidth=".8"><circle cx="100" cy="22" r="2.4" /><circle cx="32" cy="40" r="2.1" /><circle cx="168" cy="40" r="2.1" /><circle cx="100" cy="181" r="2.4" /></g>
        </>
      )}
      <ellipse className="crest-heat" cx="100" cy="106" rx="70" ry="82" fill={at('heat')} />

      {/* The lava in the wound is behind the halves; what runs over them, before */}
      <path className="crest-lava" d={LAVA} fill={at('lava')} stroke="#ff6a1c" strokeWidth={small ? 9 : 4} strokeLinejoin="round" />
      {[[LEFT, 'translate(-7 4) rotate(-5 66 105)', 'dark'], [RIGHT, 'translate(7 -1) rotate(5 134 105)', 'lit']].map(([half, move, tone]) => (
        <g key={tone} transform={move} stroke="#070403" strokeWidth={small ? 4 : 1.8} strokeLinejoin="round">
          <polygon points={half.top} fill={at('top')} />
          <polygon points={half.side} fill={at(tone)} />
        </g>
      ))}
      {!small && (
        <>
          {/* The light on the edges, and the chisel's marks */}
          <g fill="none" stroke="#f1dcb8" strokeLinecap="round">
            <g transform="translate(-7 4) rotate(-5 66 105)"><path d="M39 73 94 42" strokeOpacity=".5" strokeWidth="1.5" /><path d="M39 75V134" strokeOpacity=".2" strokeWidth="1.2" /><path d="M39 74 87 104" strokeOpacity=".28" /><path d="M46 124l9 5M44 86l8 4M70 152l8 4" strokeOpacity=".14" /></g>
            <g transform="translate(7 -1) rotate(5 134 105)"><path d="M106 42 161 73" strokeOpacity=".5" strokeWidth="1.5" /><path d="M161 75V134" strokeOpacity=".16" strokeWidth="1.2" /><path d="M161 74 113 104" strokeOpacity=".28" /><path d="M150 130l-9 5M154 86l-7 4" strokeOpacity=".14" /></g>
          </g>
        </>
      )}
      {/* The pips, sunk in the stone */}
      <g fill="#ecdfc8" stroke="#0a0605" strokeWidth={small ? 0 : 1.4}>
        <g transform="translate(-7 4) rotate(-5 66 105)">
          {small ? <ellipse cx="68" cy="73" rx="10" ry="7" /> : <><ellipse cx="62" cy="73" rx="6.2" ry="4.1" /><ellipse cx="81" cy="62" rx="6.2" ry="4.1" /></>}
          {(small ? [[52, 100, 9], [74, 134, 9]] : [[51, 95], [74, 110], [51, 119], [74, 135]]).map(([x, y, r = 5.4]) => <ellipse key={`${x}${y}`} cx={x} cy={y} rx={r} ry={r * 1.16} transform={`rotate(24 ${x} ${y})`} />)}
        </g>
        <g transform="translate(7 -1) rotate(5 134 105)">
          {small ? <ellipse cx="132" cy="73" rx="10" ry="7" /> : <ellipse cx="131" cy="68" rx="6.2" ry="4.1" />}
          {(small ? [[137, 118, 10]] : [[149, 94], [137, 116], [124, 138]]).map(([x, y, r = 5.4]) => <ellipse key={`${x}${y}`} cx={x} cy={y} rx={r} ry={r * 1.16} transform={`rotate(-24 ${x} ${y})`} />)}
        </g>
      </g>
      {!small && (
        <>
          {/* Fire that branches over the faces, from the wound */}
          <g className="crest-veins" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <g stroke="#c22e15" strokeWidth="3.4" strokeOpacity=".55"><path d="M82 112 66 104 56 111 44 106M84 140 68 146 60 158M80 76 66 84 52 80M118 100 133 104 143 96 157 100M116 136 131 146 146 141M120 74 134 82" /></g>
            <g stroke="#ff9a3c" strokeWidth="1.3"><path d="M82 112 66 104 56 111 44 106M84 140 68 146 60 158M80 76 66 84 52 80M118 100 133 104 143 96 157 100M116 136 131 146 146 141M120 74 134 82M66 104 64 94M68 146 60 141M133 104 131 114M131 146 133 155" /></g>
          </g>
          {/* What flew off it */}
          <g className="crest-shards" fill="#332a26" stroke="#0a0605" strokeWidth="1.2" strokeLinejoin="round">
            <path d="M66 34 77 29 81 38 71 43ZM126 24 137 29 131 39 121 34ZM30 62 38 57 42 67 34 71ZM166 104 175 110 168 119 160 112ZM28 146 37 143 40 152 31 155ZM158 142 167 146 160 155 153 149Z" />
            <path d="M71 43 81 38M121 34 131 39M34 71 42 67M160 112 168 119" stroke="#ff6a1c" strokeWidth="1.4" />
          </g>
        </>
      )}
      <path className="crest-lava" d={LAVA} fill={at('lava')} />
      <path className="crest-lava" d={CORE} fill="#fff0c4" opacity=".9" />
      {!small && <path className="crest-lava" d="M101 34C94 23 98 17 100 8 105 17 111 22 106 35Z" fill="#ffb347" />}
      {/* It runs down and gathers under the die */}
      <ellipse cx="100" cy="173" rx={small ? 46 : 42} ry={small ? 11 : 7.5} fill="#c2300f" />
      <ellipse className="crest-lava" cx="100" cy="172" rx={small ? 34 : 32} ry={small ? 7 : 4.8} fill="#ff8a2a" />
      <ellipse className="crest-lava" cx="100" cy="171" rx="17" ry={small ? 3.6 : 2.4} fill="#fff0c4" />
      {!small && (
        <>
          <path d="M78 176c-1 6 0 9 2.500 10.500 2.500-1.500 3-5 2-10.500ZM118 177c-.8 4 .2 6.500 2.200 7.500 2-1.200 2.500-4 1.600-7.500Z" fill="#e8501a" />
          <g className="crest-sparks" fill="#ffb347"><circle cx="58" cy="52" r="1.700" /><circle cx="146" cy="50" r="2" /><circle cx="88" cy="24" r="1.600" /><circle cx="114" cy="17" r="1.400" /><circle cx="46" cy="164" r="1.300" /></g>
        </>
      )}
    </svg>
  )
}
