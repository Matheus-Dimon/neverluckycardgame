/*
 * How a hologram looks, by what its owner wears. Two layers, each with its own exclusive effect:
 * - the hero look (skin_*) gives the light of the figure and the particles around it;
 * - the card frame (frame_*) gives the colour of the pedestal's runes and an ornament.
 * Without either, the player's own units are lit in gold and the enemy's in blood red, so the sides
 * read at a glance.
 * No luck in any of it, and no picture to download: everything is drawn from these numbers.
 */

export const SIDE_TINT = { mine: '#e0c078', theirs: '#c4483a' } // --gold-light, --blood-light

/*
 * tint: the colour the figure takes on. particles: what floats around it —
 * snow (falls), void (wisps that orbit), coins (spin and fall), embers (rise), smoke (rings that rise),
 * flames (fast red streaks), rays (sunbeams turning behind), stars (orbit), leaves (fall and turn).
 * loud: how much of its effect the figure shows on the field (miniature.js), when it is more than the usual.
 */
export const SKIN_THEME = {
  skin_guerreiro_inverno: { tint: '#9fe4ff', glow: '#ffffff', particles: 'snow' },
  skin_mago_sombra: { tint: '#b07aff', glow: '#f0d0ff', particles: 'void', loud: 0.85 },
  skin_arqueiro_ouro: { tint: '#ffd25a', glow: '#fff3c0', particles: 'coins' },
  skin_guerreiro_cinzas: { tint: '#ff8a2a', glow: '#ffd27a', particles: 'embers', loud: 0.85 },
  skin_mago_cinzas: { tint: '#ff9a4a', glow: '#ffe0a0', particles: 'smoke', loud: 0.85 },
  skin_arqueiro_cinzas: { tint: '#ff4a2a', glow: '#ffe08a', particles: 'flames', loud: 0.85 },
  skin_guerreiro_solar: { tint: '#ffd25a', glow: '#fff6c8', particles: 'rays' },
  skin_mago_astral: { tint: '#6ae0ff', glow: '#d2a8ff', particles: 'stars', loud: 0.85 },
  skin_arqueiro_esmeralda: { tint: '#6ade86', glow: '#f0ffb8', particles: 'leaves', loud: 0.85 },
  skin_sacerdotisa_rosas: { tint: '#ff7a92', glow: '#ffe0e0', particles: 'leaves' },
  skin_sacerdotisa_mares: { tint: '#4ae0e0', glow: '#dcfffa', particles: 'snow' },
  skin_sacerdotisa_cinzas: { tint: '#ff8a3a', glow: '#ffd27a', particles: 'embers' },
  skin_encantadora_baile: { tint: '#3ae0c0', glow: '#fff2b0', particles: 'coins' },
  skin_encantadora_aurora: { tint: '#6affc0', glow: '#d2b0ff', particles: 'snow' },
  skin_encantadora_cinzas: { tint: '#ff7a2a', glow: '#ffd470', particles: 'flames' },
}

/*
 * ring: the colour of the pedestal's runes and of the ornament. ornament: what the frame adds —
 * rivets (copper studs on the pedestal), scan (dense scan lines), shards (obsidian stuck in the base),
 * wisps (two will-o'-wisps that wander), ember (a ring of embers), crown (a ruby crown over the head),
 * sun (a still disc under the feet and a column of light), arc (sapphires in an arc behind the head).
 * The frames of the sets (21 December 2026) wear an ornament already drawn, in their own colour.
 * Shards, sun and arc neither orbit nor turn (19 December 2026).
 */
export const FRAME_THEME = {
  frame_bronze: { ring: '#e09a5a', ornament: 'rivets' },
  frame_ferro_velho: { ring: '#9cc4ff', ornament: 'scan' },
  frame_obsidiana: { ring: '#b26cff', ornament: 'shards' },
  frame_lanterna: { ring: '#6affc8', ornament: 'wisps' },
  frame_cinzas: { ring: '#ff6a1a', ornament: 'ember' },
  frame_coroa_cinzas: { ring: '#ff2a4a', ornament: 'crown' },
  frame_solar: { ring: '#ffd25a', ornament: 'sun' },
  frame_fundador: { ring: '#5aa8ff', ornament: 'arc' },
  frame_inverno: { ring: '#9fe4ff', ornament: 'shards' },
  frame_astral: { ring: '#8f9cff', ornament: 'arc' },
  frame_esmeralda: { ring: '#6ade86', ornament: 'wisps' },
  frame_rosas: { ring: '#ff7a92', ornament: 'crown' },
  frame_mares: { ring: '#4ae0e0', ornament: 'shards' },
  frame_baile: { ring: '#3ae0c0', ornament: 'rivets' },
  frame_aurora: { ring: '#6affc0', ornament: 'arc' },
}

/*
 * The schools of magic (soundContext.js names them the same): the colours a hero takes on while they
 * cast, and what the spell is made of (the shapes of the atlas in stage.js).
 */
export const SCHOOLS = {
  fire: { color: '#ff6a1a', core: '#ffe6a0', sprite: 'flame' },
  ice: { color: '#6ac8ff', core: '#f0fbff', sprite: 'snow' },
  lightning: { color: '#8ab8ff', core: '#ffffff', sprite: 'spark' },
  holy: { color: '#ffd25a', core: '#fffbe8', sprite: 'ray' },
  nature: { color: '#6ade5a', core: '#f0ffb8', sprite: 'leaf' },
  shadow: { color: '#9a3aff', core: '#ffb0e0', sprite: 'void' },
  arcane: { color: '#c07aff', core: '#f4e0ff', sprite: 'star' },
}

/** The look of one hologram: its side's colour, then the hero look, then the frame. */
export function themeOf({ side = 'mine', skin = null, frame = null } = {}) {
  const look = SKIN_THEME[skin] || null
  const base = FRAME_THEME[frame] || null
  const tint = look?.tint || SIDE_TINT[side] || SIDE_TINT.mine
  return {
    tint,
    glow: look?.glow || '#ffffff',
    particles: look?.particles || null,
    loud: look?.loud || 0,
    ring: base?.ring || tint,
    ornament: base?.ornament || null,
  }
}
