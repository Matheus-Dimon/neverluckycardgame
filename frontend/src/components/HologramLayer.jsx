import React, { useState, useEffect, useRef } from 'react'
import { director } from '../utils/AnimationDirector.js'

/* ───────────────────────────────────────────────────────────
   Faction colours + shapes
─────────────────────────────────────────────────────────── */
const FACTION_PALETTE = {
  luz:    { primary: '#c8a84b', secondary: '#fff9e0', glow: 'rgba(200,168,75,0.6)'  },
  trevas: { primary: '#7b2d8b', secondary: '#e8c5ff', glow: 'rgba(123,45,139,0.6)' },
}

const UNIT_SHAPES = {
  Guerreiro:  'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)',   // hexagon
  Arqueiro:   'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)',                      // diamond
  Clérigo:    'polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)',    // wide-hex
}

/* ───────────────────────────────────────────────────────────
   VFX config per animation type
─────────────────────────────────────────────────────────── */
const VFX = {
  ATTACK: (faction) => ({
    label:       '⚔',
    color:       FACTION_PALETTE[faction]?.primary ?? '#fff',
    glow:        FACTION_PALETTE[faction]?.glow    ?? 'rgba(255,255,255,0.5)',
    particleCount: 8,
  }),
  HEAL: (faction) => ({
    label:       '✚',
    color:       '#4ade80',
    glow:        'rgba(74,222,128,0.5)',
    particleCount: 6,
  }),
  BATTLECRY: (faction) => ({
    label:       '✦',
    color:       FACTION_PALETTE[faction]?.secondary ?? '#fff',
    glow:        FACTION_PALETTE[faction]?.glow      ?? 'rgba(255,255,255,0.5)',
    particleCount: 12,
  }),
  HERO_POWER: (faction) => ({
    label:       '◈',
    color:       faction === 'luz' ? '#fde68a' : '#d8b4fe',
    glow:        faction === 'luz' ? 'rgba(253,230,138,0.6)' : 'rgba(216,180,254,0.6)',
    particleCount: 10,
  }),
  DEATHRATTLE: () => ({
    label:       '☠',
    color:       '#f87171',
    glow:        'rgba(248,113,113,0.5)',
    particleCount: 14,
  }),
  PASSIVE_TRIGGER: (faction) => ({
    label:       '◉',
    color:       FACTION_PALETTE[faction]?.primary ?? '#a78bfa',
    glow:        'rgba(167,139,250,0.4)',
    particleCount: 4,
  }),
  PLAY_CARD: (faction) => ({
    label:       '◆',
    color:       FACTION_PALETTE[faction]?.primary ?? '#fff',
    glow:        FACTION_PALETTE[faction]?.glow    ?? 'rgba(255,255,255,0.3)',
    particleCount: 6,
  }),
}

/* ───────────────────────────────────────────────────────────
   Particle helper
─────────────────────────────────────────────────────────── */
function Particles({ count, color, glow }) {
  const particles = Array.from({ length: count }, (_, i) => {
    const angle    = (i / count) * 2 * Math.PI
    const dist     = 40 + (i % 3) * 20
    const tx       = Math.cos(angle) * dist
    const ty       = Math.sin(angle) * dist
    const dur      = 600 + (i % 4) * 100
    return { tx, ty, dur, i }
  })

  return (
    <>
      {particles.map(({ tx, ty, dur, i }) => (
        <div
          key={i}
          style={{
            position:         'absolute',
            top:              '50%',
            left:             '50%',
            width:            6,
            height:           6,
            borderRadius:     '50%',
            background:       color,
            boxShadow:        `0 0 8px ${glow}`,
            transform:        'translate(-50%, -50%)',
            animation:        `holoPart_${i % 4} ${dur}ms ease-out forwards`,
            '--tx':           `${tx}px`,
            '--ty':           `${ty}px`,
            pointerEvents:    'none',
          }}
        />
      ))}
    </>
  )
}

/* ───────────────────────────────────────────────────────────
   Single hologram sprite
─────────────────────────────────────────────────────────── */
function HologramSprite({ event, phase }) {
  const faction  = event.faction ?? (event.playerKey === 'player1' ? 'luz' : 'trevas')
  const unitName = event.attackerCard?.type?.name ?? event.unitType ?? 'Guerreiro'
  const vfxFn    = VFX[event.type] ?? VFX.ATTACK
  const vfx      = vfxFn(faction)
  const shape    = UNIT_SHAPES[unitName] ?? UNIT_SHAPES.Guerreiro
  const palette  = FACTION_PALETTE[faction] ?? FACTION_PALETTE.luz
  const entering = phase === 'START'

  return (
    <div
      className={`hologram-sprite hologram-${event.type?.toLowerCase() ?? 'attack'} ${entering ? 'hologram-enter' : 'hologram-exit'}`}
      style={{ '--holo-color': palette.primary, '--holo-glow': palette.glow }}
    >
      {/* Central icon */}
      <div
        style={{
          position:    'relative',
          width:       80,
          height:      80,
          clipPath:    shape,
          background:  `linear-gradient(135deg, ${palette.primary}33, ${palette.secondary}22)`,
          border:      `2px solid ${palette.primary}`,
          boxShadow:   `0 0 24px ${palette.glow}, inset 0 0 12px ${palette.glow}`,
          display:     'flex',
          alignItems:  'center',
          justifyContent: 'center',
          fontSize:    30,
          filter:      `drop-shadow(0 0 8px ${palette.glow})`,
        }}
      >
        {vfx.label}
      </div>

      {/* Rune ring */}
      <div className="holo-ring" style={{ borderColor: palette.primary, boxShadow: `0 0 12px ${palette.glow}` }} />

      {/* Scan lines */}
      <div className="holo-scanlines" />

      {/* Particles */}
      <Particles count={vfx.particleCount} color={vfx.color} glow={vfx.glow} />
    </div>
  )
}

/* ───────────────────────────────────────────────────────────
   Main overlay component — subscribe to director events
─────────────────────────────────────────────────────────── */
export function HologramLayer() {
  const [active, setActive] = useState(null)   // { event, phase }
  const timerRef            = useRef(null)

  useEffect(() => {
    const unsub = director.subscribe((ev) => {
      if (ev.phase === 'START') {
        clearTimeout(timerRef.current)
        setActive({ event: ev, phase: 'START' })
      } else {
        // Keep END phase briefly for exit animation
        setActive(prev => prev ? { ...prev, phase: 'END' } : null)
        timerRef.current = setTimeout(() => setActive(null), 400)
      }
    })
    return () => { unsub(); clearTimeout(timerRef.current) }
  }, [])

  if (!active) return null

  return (
    <div
      className="hologram-layer"
      style={{
        position:       'fixed',
        inset:          0,
        display:        'flex',
        alignItems:     'center',
        justifyContent: 'center',
        pointerEvents:  'none',
        zIndex:         200,
      }}
    >
      <HologramSprite event={active.event} phase={active.phase} />
    </div>
  )
}
