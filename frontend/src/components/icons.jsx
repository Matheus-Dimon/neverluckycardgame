import React from 'react'

/**
 * Crisp line-style SVG iconography for the card system.
 * All icons inherit `currentColor` so colour is driven by CSS.
 */

function Svg({ children, size = 24, className = '', strokeWidth = 1.6, fill = 'none' }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={fill}
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

/* ── Unit-class sigils (top-right of card) ───────────────────── */

export function SigilWarrior(props) {
  // Upright sword
  return (
    <Svg {...props} fill="currentColor" stroke="none">
      <path d="M12 2l2.1 3.2v7.1l-1.1 1.1v5.1h1.3v1.9H9.7v-1.9H11v-5.1l-1.1-1.1V5.2z" />
      <path d="M8 13.4h8v1.3H8z" fill="currentColor" />
    </Svg>
  )
}

export function SigilArcher(props) {
  // Bow and arrow
  return (
    <Svg {...props}>
      <path d="M7 3c4.8 2.6 4.8 15.4 0 18" />
      <path d="M6.6 3.2 9 4M6.6 20.8 9 20" />
      <path d="M3.5 12H19" />
      <path d="M19 12l-3-2.6M19 12l-3 2.6" />
    </Svg>
  )
}

export function SigilCleric(props) {
  // Radiant cross
  return (
    <Svg {...props} fill="currentColor" stroke="none">
      <path d="M10.6 3h2.8v5.6H19v2.8h-5.6V21h-2.8v-9.6H5V8.6h5.6z" />
    </Svg>
  )
}

export function UnitSigil({ type, ...props }) {
  const name = type?.name || type
  if (name === 'Arqueiro') return <SigilArcher {...props} />
  if (name === 'Clérigo') return <SigilCleric {...props} />
  return <SigilWarrior {...props} />
}

/* ── Effect-keyword glyphs ───────────────────────────────────── */

const Shield = (p) => (
  <Svg {...p}><path d="M12 2.5l7.5 2.8v5.4c0 4.8-3.8 8.3-7.5 10.3-3.7-2-7.5-5.5-7.5-10.3V5.3z" /></Svg>
)
const Bolt = (p) => (
  <Svg {...p} fill="currentColor" stroke="none"><path d="M13.5 2 5 13.2h4.6L8.5 22 17 10.4h-4.6z" /></Svg>
)
const Droplet = (p) => (
  <Svg {...p} fill="currentColor" stroke="none"><path d="M12 2.8c3.9 4.8 6 7.8 6 10.7a6 6 0 1 1-12 0c0-2.9 2.1-5.9 6-10.7z" /></Svg>
)
const Sparkle = (p) => (
  <Svg {...p} fill="currentColor" stroke="none"><path d="M12 2.5l1.9 5.8 5.8 1.9-5.8 1.9L12 18l-1.9-5.9L4.3 10.2l5.8-1.9z" /></Svg>
)
const Burst = (p) => (
  <Svg {...p} fill="currentColor" stroke="none"><path d="M12 2l2 4.6 4.6-1.6-1.6 4.6L22 12l-4.6 2 1.6 4.6L14 17l-2 5-2-5-4.6 1.6L7 14 2 12l5-2-1.6-4.6L10 7z" /></Svg>
)
const Plus = (p) => (
  <Svg {...p} fill="currentColor" stroke="none"><path d="M10.5 3.5h3v6h6v3h-6v6h-3v-6h-6v-3h6z" /></Svg>
)
const Book = (p) => (
  <Svg {...p}><path d="M12 6c-1.8-1.3-4-1.6-6-1.4v12c2-.2 4.2.1 6 1.4 1.8-1.3 4-1.6 6-1.4v-12c-2-.2-4.2.1-6 1.4zM12 6v12" /></Svg>
)
const Chevrons = (p) => (
  <Svg {...p}><path d="M6 12.5l6-5.5 6 5.5M6 18l6-5.5L18 18" /></Svg>
)
const Die = (p) => (
  <Svg {...p}><rect x="4" y="4" width="16" height="16" rx="3.5" /><circle cx="9" cy="9" r="1.1" fill="currentColor" stroke="none" /><circle cx="15" cy="15" r="1.1" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none" /></Svg>
)
const Skull = (p) => (
  <Svg {...p}><path d="M12 3a8 8 0 0 0-8 8c0 2.7 1.4 4.4 2.7 5.6V20h2.1v-1.8h2.3V20h1.8v-1.8h2.3V20H19v-3.4C20.3 15.4 20 13.2 20 11a8 8 0 0 0-8-8z" /><circle cx="9" cy="11" r="1.6" fill="currentColor" stroke="none" /><circle cx="15" cy="11" r="1.6" fill="currentColor" stroke="none" /></Svg>
)

const EFFECT_ICON = {
  TAUNT: Shield,
  CHARGE: Bolt,
  LIFESTEAL: Droplet,
  IMMUNE_FIRST_TURN: Sparkle,
  DAMAGE_ALL_ENEMIES: Burst,
  HEAL_HERO: Plus,
  HEAL_TARGET: Plus,
  DRAW_CARD: Book,
  BUFF_ALL_ALLIES: Chevrons,
  DAMAGE_RANDOM_ENEMY: Die,
  DAMAGE_TARGET_ENEMY: Skull,
}

// offensive / defensive / holy / utility → drives chip colour via data-kind
const EFFECT_KIND = {
  TAUNT: 'defense',
  CHARGE: 'offense',
  LIFESTEAL: 'holy',
  IMMUNE_FIRST_TURN: 'utility',
  DAMAGE_ALL_ENEMIES: 'offense',
  HEAL_HERO: 'holy',
  HEAL_TARGET: 'holy',
  DRAW_CARD: 'utility',
  BUFF_ALL_ALLIES: 'defense',
  DAMAGE_RANDOM_ENEMY: 'offense',
  DAMAGE_TARGET_ENEMY: 'offense',
}

export function EffectIcon({ effect, ...props }) {
  const Comp = EFFECT_ICON[effect] || Sparkle
  return <Comp {...props} />
}

export function effectKind(effect) {
  return EFFECT_KIND[effect] || 'utility'
}
