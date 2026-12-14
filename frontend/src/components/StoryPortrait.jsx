import React from 'react'

/* The characters of the Story, drawn from the same pieces: head, hair, clothes and what is theirs. */

const LINE = '#1b1220'

const Hair = {
  // Messy teenager hair, with a lock that never stays in place
  messy: (c) => (
    <path d="M50 96C40 50 66 26 100 26c36 0 60 22 50 70-5-14-9-22-16-28 1 8 0 12-2 16-8-12-18-18-28-20 2 6 2 10 0 14-10-10-22-14-32-12-8 6-14 14-22 30zM96 30C92 14 104 8 112 6c-4 8 0 14 4 22z" fill={c} />
  ),
  short: (c) => <path d="M50 94C42 52 66 30 100 30s58 22 50 64c-4-16-10-26-18-30-20 6-44 6-64 0-8 6-14 14-18 30z" fill={c} />,
  balding: (c) => <path d="M48 104c-6-18-4-34 6-44 0 12 2 18 4 24zM152 104c6-18 4-34-6-44 0 12-2 18-4 24zM84 38c8-8 24-8 32 0-10-3-22-3-32 0z" fill={c} />,
  long: (c) => <path d="M46 168C32 112 34 34 100 30c66 4 68 82 54 138-8 2-14 0-18-4 8-28 8-58-2-86-22 2-46-2-62-14-8 24-14 62-8 100-4 4-10 6-18 4z" fill={c} />,
  curly: (c) => (
    <g fill={c}>
      {[[54, 78, 20], [62, 54, 20], [82, 40, 20], [106, 36, 20], [130, 46, 20], [144, 66, 20], [150, 88, 16], [48, 98, 16]]
        .map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />)}
    </g>
  ),
  bun: (c) => <path d="M48 100C40 54 64 34 100 34s60 20 52 66c-8-18-18-28-30-32-18 8-38 8-52 0-10 6-18 18-22 32zM78 30a22 20 0 1 1 44 0z" fill={c} />,
  gelled: (c) => <path d="M50 94C44 60 58 40 84 36c10-14 44-18 60 4 12 14 10 38 6 54-4-14-8-22-14-28-24 6-50 6-70-4-8 8-12 18-16 32z" fill={c} />,
  wild: (c) => <path d="M46 112L30 96l14-6-18-18 20-2-12-24 22 6 0-24 20 14 14-24 12 20 18-18 4 24 24-10-8 24 24 2-16 18 18 12-18 8c-2-16-8-30-18-38-20 8-46 8-66 0-8 8-14 24-18 40z" fill={c} />,
}

const Extra = {
  bandaid: (
    <g transform="rotate(-18 134 118)">
      <rect x="120" y="112" width="28" height="11" rx="5" fill="#f3d3a2" stroke="#b98a52" strokeWidth="1.5" />
      <rect x="129" y="112" width="10" height="11" fill="#e0b57d" />
    </g>
  ),
  mustache: <path d="M100 133c-8-9-26-8-32 5 10 5 24 4 32-2 8 6 22 7 32 2-6-13-24-14-32-5z" fill="#4a2f1e" />,
  curledMustache: <path d="M100 132c-8-7-20-6-27 1-6 6-15 4-15-4-6 12 4 20 16 16 10-1 20-3 26-9 6 6 16 8 26 9 12 4 22-4 16-16 0 8-9 10-15 4-7-7-19-8-27-1z" fill="#2a2230" />,
  glasses: (
    <g fill="rgba(200,230,255,.25)" stroke="#222" strokeWidth="3.5">
      <circle cx="78" cy="103" r="16" /><circle cx="122" cy="103" r="16" /><path d="M94 101h12" />
    </g>
  ),
  monocle: <g fill="rgba(255,240,190,.25)" stroke="#d9a520" strokeWidth="3.5"><circle cx="122" cy="103" r="16" /><path d="M134 114c8 18 4 30-2 42" fill="none" strokeWidth="2" /></g>,
  topHat: <g><path d="M62 52V2h76v50z" fill="#16121c" /><path d="M62 36h76v12H62z" fill="#8b1e2b" /><ellipse cx="100" cy="54" rx="62" ry="10" fill="#16121c" /></g>,
  turban: <g><path d="M44 78C36 34 68 12 100 12s64 22 56 66c-18-18-92-18-112 0z" fill="#6d28d9" /><path d="M48 64C70 34 110 26 148 46M56 42c26-10 62 2 96 30" stroke="#c4b5fd" strokeWidth="4" fill="none" /><circle cx="100" cy="50" r="10" fill="#fbbf24" stroke="#92400e" strokeWidth="2" /></g>,
  cap: <g><path d="M48 76C46 42 70 26 100 26s54 16 52 50z" fill="#dc2626" /><path d="M96 70c30-8 66-4 80 10-24 2-52 2-80-2z" fill="#991b1b" /></g>,
  visor: <path d="M46 78c16-18 92-18 108 0l14 14c-30-12-106-12-136 0z" fill="rgba(34,197,94,.75)" stroke="#14532d" strokeWidth="2" />,
  earrings: <g fill="#fbbf24"><circle cx="48" cy="128" r="7" /><circle cx="152" cy="128" r="7" /></g>,
  clip: <g fill="#f472b6"><circle cx="138" cy="58" r="8" /><circle cx="138" cy="58" r="3" fill="#fff" /></g>,
  laurel: <g fill="#fbbf24">{[52, 64, 78, 122, 136, 148].map((x, i) => <ellipse key={x} cx={x} cy={[64, 50, 40, 40, 50, 64][i]} rx="10" ry="5" transform={`rotate(${[-60, -45, -25, 25, 45, 60][i]} ${x} ${[64, 50, 40, 40, 50, 64][i]})`} />)}</g>,
  halo: <ellipse cx="100" cy="14" rx="46" ry="9" fill="none" stroke="#fde68a" strokeWidth="5" />,
  clover: <text x="100" y="48" fontSize="34" textAnchor="middle">🍀</text>,
  beard: <path d="M54 118c2 46 24 66 46 66s44-20 46-66c-8 14-20 18-30 16-10-5-22-5-32 0-10 2-22-2-30-16z" fill="#e5e7eb" />,
}

// hair: [style, color]
const LOOKS = {
  john: { skin: '#f0c8a0', hair: ['messy', '#5b3a21'], clothes: '#3b6ea5', hoodie: true, extras: ['bandaid'] },
  james: { skin: '#e8bd94', hair: ['balding', '#5b3a21'], clothes: '#6b7d4a', collar: '#e8e2cf', extras: ['mustache'] },
  bia: { skin: '#a86f48', hair: ['curly', '#2b1a14'], clothes: '#db2777', extras: ['clip'] },
  teo: { skin: '#f3cfa8', hair: ['short', '#c2843c'], clothes: '#ca8a04', extras: [] },
  duda: { skin: '#c98d62', hair: ['long', '#1f2937'], clothes: '#0e7490', hoodie: true, extras: ['cap'] },
  rafa: { skin: '#8a5a3a', hair: ['short', '#171012'], clothes: '#9333ea', collar: '#fde68a', extras: ['visor'] },
  sonia: { skin: '#efc6a6', hair: ['bun', '#dc2626'], clothes: '#be185d', collar: '#fbbf24', extras: ['earrings'] },
  acaso: { skin: '#eac3a0', hair: ['wild', '#9ca3af'], clothes: '#3f5d3a', collar: '#ffffff', extras: ['glasses'] },
  fortuna: { skin: '#b9815a', hair: ['long', '#312e81'], clothes: '#581c87', collar: '#fbbf24', extras: ['turban', 'earrings'] },
  barao: { skin: '#f0d0b4', hair: ['short', '#2a2230'], clothes: '#1f2937', collar: '#ffffff', extras: ['topHat', 'monocle', 'curledMustache'] },
  trevo: { skin: '#f5d3b3', hair: ['curly', '#ea580c'], clothes: '#15803d', collar: '#dcfce7', extras: ['clover'] },
  vitor: { skin: '#f3cda6', hair: ['gelled', '#eab308'], clothes: '#f8fafc', collar: '#fbbf24', extras: ['laurel'] },
  fortunato: { skin: '#ecc9a8', hair: ['balding', '#e5e7eb'], clothes: '#1e1b4b', collar: '#fbbf24', extras: ['beard', 'halo'] },
}

const eyes = (shape) => shape.map((d, i) => <path key={i} d={d} fill="none" stroke={LINE} strokeWidth="4.5" strokeLinecap="round" />)
const ROUND = <g fill={LINE}><ellipse cx="78" cy="103" rx="5.5" ry="7.5" /><ellipse cx="122" cy="103" rx="5.5" ry="7.5" /><circle cx="80" cy="100" r="2" fill="#fff" /><circle cx="124" cy="100" r="2" fill="#fff" /></g>

// Eyes, eyebrows and mouth of each mood
const MOODS = {
  calm: { eyes: ROUND, brows: 'M66 86q12-6 22 0M112 86q12-6 22 0', mouth: 'M86 146q14 6 28 0' },
  happy: { eyes: eyes(['M70 105q8-11 16 0', 'M114 105q8-11 16 0']), brows: 'M66 84q12-8 22-1M112 83q12-7 22 1', mouth: 'M80 141q20 26 40 0z', open: '#7f1d1d' },
  sad: { eyes: ROUND, brows: 'M66 90l20-9M134 90l-20-9', mouth: 'M86 153q14-12 28 0' },
  angry: { eyes: ROUND, brows: 'M66 80l23 10M134 80l-23 10', mouth: 'M85 149q15-7 30 0' },
  surprised: { eyes: <g>{[78, 122].map(x => <g key={x}><circle cx={x} cy="103" r="10" fill="#fff" stroke={LINE} strokeWidth="2.5" /><circle cx={x} cy="103" r="4" fill={LINE} /></g>)}</g>, brows: 'M64 80q12-10 24-2M112 78q12-8 24 2', mouth: 'M92 150a8 10 0 1 0 16 0a8 10 0 1 0-16 0z', open: '#7f1d1d' },
  smug: { eyes: eyes(['M70 104h16', 'M114 104h16']), brows: 'M66 88q12-4 22 2M112 80q12-8 22 0', mouth: 'M84 148q18 8 34-8' },
}

function Person({ look, mood }) {
  const { skin, hair: [style, color], clothes, collar, hoodie, extras } = look
  const { eyes: eyeShapes, brows, mouth, open } = MOODS[mood] || MOODS.calm
  return (
    <g>
      {style === 'long' && Hair.long(color)}
      <path d="M22 240c2-40 30-56 62-60h32c32 4 60 20 62 60z" fill={clothes} stroke={LINE} strokeWidth="3" />
      {hoodie && <path d="M64 188c10 22 62 22 72 0l8 8c-14 28-74 28-88 0zM88 208v26M112 208v26" fill="rgba(0,0,0,.22)" stroke="rgba(255,255,255,.7)" strokeWidth="3" strokeLinecap="round" />}
      <path d="M84 160h32v24c-8 12-24 12-32 0z" fill={skin} />
      <path d="M84 168c10 8 22 8 32 0v6c-10 10-22 10-32 0z" fill="rgba(0,0,0,.18)" />
      {collar && <path d="M82 180l18 22-20 14-12-32zM118 180l-18 22 20 14 12-32z" fill={collar} stroke={LINE} strokeWidth="2.5" />}
      <ellipse cx="48" cy="110" rx="9" ry="13" fill={skin} stroke={LINE} strokeWidth="2.5" />
      <ellipse cx="152" cy="110" rx="9" ry="13" fill={skin} stroke={LINE} strokeWidth="2.5" />
      <path d="M50 92c0-36 22-52 50-52s50 16 50 52c0 46-22 80-50 80S50 138 50 92z" fill={skin} stroke={LINE} strokeWidth="3" />
      <g fill="#e2725b" opacity=".28"><circle cx="68" cy="128" r="9" /><circle cx="132" cy="128" r="9" /></g>
      {extras.includes('beard') && Extra.beard}
      {eyeShapes}
      <path d={brows} fill="none" stroke={color === '#e5e7eb' ? '#9ca3af' : color} strokeWidth="5" strokeLinecap="round" />
      <path d="M100 112q-7 12 3 14" fill="none" stroke="rgba(60,20,10,.5)" strokeWidth="3" strokeLinecap="round" />
      <path d={mouth} fill={open || 'none'} stroke={LINE} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      {style === 'long' ? <path d="M52 90c2-30 20-46 48-46s46 16 48 46c-12-12-22-18-30-20-14 8-40 8-50 2-6 4-12 10-16 18z" fill={color} /> : Hair[style](color)}
      {extras.filter(name => name !== 'beard').map(name => <React.Fragment key={name}>{Extra[name]}</React.Fragment>)}
    </g>
  )
}

/** who: a key of CAST in storyScenes.js; mood: calm, happy, sad, angry, surprised or smug. */
export default function StoryPortrait({ who, mood = 'calm', className = '' }) {
  const look = LOOKS[who]
  return (
    <svg className={`story-portrait ${className}`} viewBox="0 0 200 240" aria-hidden="true">
      {who === 'trevo' ? (
        <>
          <g transform="translate(62 28) scale(.82)"><Person look={{ ...look, clothes: '#166534' }} mood={mood} /></g>
          <g transform="translate(-22 44) scale(.82)"><Person look={look} mood={mood} /></g>
        </>
      ) : <Person look={look} mood={mood} />}
    </svg>
  )
}
