import React, { useMemo } from 'react'
import '../styles/cosmetic-fx.css'

/*
 * The light and particles of what is sold: hero looks, boards and the shop's own frames.
 * Only spans moved by CSS (transform and opacity), no canvas: every item can be drawn many times
 * on the same screen (the shop grid, the board, the preview beside the item). The colours come
 * from the item's rule in styles/cosmetic-fx.css (--fx-a, --fx-b); here only what moves and how many.
 * With less motion asked for, the CSS hides the particles and stops the rest.
 */

// The same scatter on every visit: a fixed pseudo-random number per particle and per use
const rnd = (i, k) => {
  const x = Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453
  return x - Math.floor(x)
}

// How long one particle of each kind lives, in seconds (each one varies around it)
const LIFE = {
  rise: 3.4, spark: 1.3, fall: 5.2, ash: 6.5, twinkle: 2.2, orbit: 6, wisp: 5.5, firefly: 6.5, leaf: 6,
  // In 3D (18 December 2026): they move in depth too, in a box with perspective
  helix: 3.6, coin: 4.8, halo: 4.2, comet: 1.6, shard: 5, swirl: 7,
  // Of the two mages: smoke that pours from the hood, letters that light and go out, planets, shooting stars
  pour: 4.6, glyph: 9, planet: 8, meteor: 4.4,
}
// The kinds that spread evenly along their path, as the orbit does
const EVEN = ['orbit', 'helix', 'vine', 'swirl', 'pour', 'glyph', 'planet']

/** A cloud of one kind of particle over the box it is put in. */
export function Particles({ kind, count, pace = 1 }) {
  const dots = useMemo(() => Array.from({ length: count }, (_, i) => {
    const life = (LIFE[kind] || 4) * pace * (0.7 + rnd(i, 4) * 0.6)
    // Orbits spread evenly round the circle; the rest start anywhere in their life
    const start = EVEN.includes(kind) ? (i / count) * life : rnd(i, 3) * life
    return {
      '--x': `${(((i + rnd(i, 1)) / count) * 100).toFixed(1)}%`,
      '--y': `${(rnd(i, 2) * 100).toFixed(1)}%`,
      '--s': (0.55 + rnd(i, 5) * 0.9).toFixed(2),
      '--dx': ((rnd(i, 6) - 0.5) * 2).toFixed(2),
      '--turn': `${(rnd(i, 8) * 360).toFixed(0)}deg`,
      '--h': rnd(i, 7) < 0.55 ? 'var(--fx-a)' : 'var(--fx-b)',
      animationDuration: `${life.toFixed(2)}s`,
      animationDelay: `${(-start).toFixed(2)}s`,
    }
  }), [kind, count, pace])
  return (
    <span className={`fx-p fx-p--${kind}`} aria-hidden="true">
      {dots.map((style, i) => <i key={i} style={style} />)}
    </span>
  )
}

/*
 * Hero looks. back: the light behind the portrait (rays, rings, glow); sparks: the particles around
 * it; flare: the star that flashes on the frame now and then (legendary only); disc: what turns behind the
 * hood, a mouth of the night or a galaxy with its orbits.
 */
/*
 * Since 18 December 2026 the looks that were alike (the three of ash, the two of gold) each move in
 * their own way, in 3D: a whirlwind of embers, rings of smoke, burning arrows coming from afar, coins.
 */
const SKIN_FX = {
  skin_guerreiro_inverno: { back: 'frost', sparks: [['fall', 12], ['shard', 7], ['twinkle', 6]] },
  skin_mago_sombra: { back: 'void', disc: true, sparks: [['pour', 10], ['helix', 14], ['glyph', 6], ['twinkle', 4]] },
  skin_arqueiro_ouro: { back: 'glint', sparks: [['coin', 9], ['twinkle', 10]] },
  skin_guerreiro_cinzas: { back: 'ember', sparks: [['helix', 16], ['ash', 6]] },
  skin_mago_cinzas: { back: 'smoke', sparks: [['halo', 5], ['wisp', 6], ['twinkle', 5]] },
  skin_arqueiro_cinzas: { back: 'ember', sparks: [['comet', 9], ['spark', 6]] },
  skin_guerreiro_solar: { back: 'sun', sparks: [['rise', 16], ['twinkle', 10], ['spark', 6]], flare: true },
  skin_mago_astral: { back: 'astral', disc: true, sparks: [['planet', 3], ['meteor', 3], ['swirl', 9], ['twinkle', 12]], flare: true },
  skin_arqueiro_esmeralda: { back: 'leaf', disc: true, sparks: [['vine', 16], ['firefly', 10], ['leaf', 8], ['twinkle', 6]], flare: true },
  skin_sacerdotisa_rosas: { back: 'rose', disc: true, sparks: [['leaf', 14], ['rise', 8], ['twinkle', 5]] },
  skin_sacerdotisa_mares: { back: 'tide', disc: true, sparks: [['swirl', 12], ['rise', 14], ['halo', 3], ['twinkle', 6]], flare: true },
  skin_sacerdotisa_cinzas: { back: 'smoke', sparks: [['wisp', 8], ['rise', 12], ['ash', 8]] },
  skin_encantadora_baile: { back: 'glint', disc: true, sparks: [['coin', 5], ['leaf', 8], ['twinkle', 12]] },
  skin_encantadora_aurora: { back: 'north', disc: true, sparks: [['helix', 14], ['fall', 10], ['meteor', 2], ['twinkle', 8]], flare: true },
  skin_encantadora_cinzas: { back: 'ember', sparks: [['glyph', 5], ['rise', 14], ['spark', 6]] },
}

/** The light behind a hero's portrait, for the look worn. */
export function SkinAura({ skin }) {
  const fx = SKIN_FX[skin]
  if (!fx) return null
  return (
    <span className="skin-fx-back" data-back={fx.back} aria-hidden="true">
      <i className="skin-fx-glow" />
      <i className="skin-fx-ring" />
      {fx.flare && <i className="skin-fx-rays" />}
      {fx.disc && <i className="skin-fx-disc" />}
    </span>
  )
}

/** The particles in front of a hero's portrait, for the look worn. */
export function SkinSparks({ skin }) {
  const fx = SKIN_FX[skin]
  if (!fx) return null
  return (
    <span className="skin-fx-front" aria-hidden="true">
      {fx.sparks.map(([kind, count]) => <Particles key={kind} kind={kind} count={count} />)}
      {fx.flare && <i className="skin-fx-flare" />}
    </span>
  )
}

/* Boards: lights (torches, lanterns, the forge's cracks) and what floats over the stone */
const BOARD_FX = {
  board_cripta: { lights: 2, sparks: [['wisp', 10], ['rise', 14], ['twinkle', 8]] },
  board_forja: { lights: 0, sparks: [['rise', 30], ['spark', 12], ['twinkle', 6]] },
  board_lanterna: { lights: 4, sparks: [['firefly', 16], ['twinkle', 6]] },
  board_salao_cinzas: { lights: 2, sparks: [['ash', 24], ['wisp', 5]] },
  // 21 December 2026, one for each set. lights: the rune circle, the lamps, the sun of mosaic and
  // its columns, the orrery and the shooting stars, the light through the canopy
  board_sombras: { lights: 1, sparks: [['wisp', 9], ['swirl', 12], ['twinkle', 6]] },
  board_tesouro: { lights: 2, sparks: [['coin', 9], ['twinkle', 16]] },
  board_solar: { lights: 3, sparks: [['rise', 14], ['twinkle', 10]] },
  board_astral: { lights: 3, sparks: [['twinkle', 20]] },
  board_esmeralda: { lights: 2, sparks: [['firefly', 16], ['leaf', 8]] },
  // 1 January 2027: the light of the rose window, the spotlights, the light through the water, the strings of the aurora
  board_rosas: { lights: 2, sparks: [['leaf', 16], ['twinkle', 8]] },
  board_baile: { lights: 2, sparks: [['coin', 6], ['twinkle', 16]] },
  board_mares: { lights: 3, sparks: [['rise', 20], ['twinkle', 8]] },
  board_aurora: { lights: 3, sparks: [['fall', 16], ['twinkle', 14]] },
}

/** Everything a board skin draws, behind the lanes of the half of whoever wears it. */
export function BoardFX({ board }) {
  const fx = BOARD_FX[board]
  if (!fx) return null
  return (
    <span className="board-fx" data-board-fx={board} aria-hidden="true">
      <i className="board-fx-base" />
      <i className="board-fx-mist" />
      {Array.from({ length: fx.lights }, (_, i) => <i key={i} className="board-fx-light" />)}
      {fx.sparks.map(([kind, count]) => <Particles key={kind} kind={kind} count={count} />)}
    </span>
  )
}

/* The shop: light behind each item, by rarity */
const RARITY_FX = {
  COMMON: [['fall', 5]],
  RARE: [['twinkle', 9], ['rise', 5]],
  EPIC: [['twinkle', 10], ['rise', 10], ['wisp', 4]],
  LEGENDARY: [['rise', 18], ['twinkle', 12], ['spark', 6]],
  MYTHIC: [['rise', 20], ['twinkle', 12], ['spark', 8], ['wisp', 4]],
}

/** Behind the picture of an item in the shop: a spotlight, rays from legendary up, particles. */
export function RarityFX({ rarity }) {
  const sparks = RARITY_FX[rarity] || RARITY_FX.COMMON
  return (
    <span className="rarity-fx" data-rarity-fx={rarity} aria-hidden="true">
      <i className="rarity-fx-glow" />
      {(rarity === 'LEGENDARY' || rarity === 'MYTHIC') && <i className="rarity-fx-rays" />}
      {sparks.map(([kind, count]) => <Particles key={kind} kind={kind} count={count} />)}
    </span>
  )
}
