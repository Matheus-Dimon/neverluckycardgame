import React from 'react'

/*
 * Every icon of the interface, as if scratched into the stone: strokes only, all with the same
 * weight, in the colour of the text around them. Nothing here is filled.
 */
export const GLYPHS = {
  /* Weapons, classes and combat */
  sword: 'M12 2.5 14 5v10h-4V5zM12 6.5V15M7.5 15h9M12 15v5M10.5 21.5h3',
  swords: 'M4 3.5 15.5 15M3.5 4 15 15.5M20 3.5 8.5 15M20.5 4 9 15.5M13.5 18l4.5-4.5M10.5 18 6 13.5M16 16l4 4.5M8 16l-4 4.5',
  bow: 'M7 3c6 3 6 15 0 18M7 3v18M3 12h17M16.8 9 20 12l-3.2 3M5 10 3 12l2 2',
  cross: 'M10 3h4v5.5h5.5v4H14V21h-4v-8.500H4.500v-4H10z',
  shield: 'M12 2.5l7.5 2.800v5.700c0 4.700-3.500 8-7.500 10-4-2-7.500-5.300-7.500-10V5.300zM12 6v11.500M8 10.500h8',
  skull: 'M12 3c-4.700 0-8 3.300-8 7.700 0 2.600 1.200 4.300 3 5.500V20h10v-3.800c1.800-1.200 3-2.900 3-5.500C20 6.300 16.700 3 12 3zM8.800 9.300a1.700 1.700 0 1 0 .1 0M15.200 9.300a1.700 1.700 0 1 0 .1 0M12 13.500l-1 2h2zM10.300 20v-2M13.700 20v-2',
  flame: 'M12.500 2.500c.6 4 5.500 6 5.500 11.500a6 6 0 0 1-12 0c0-3.200 2-4.500 2.500-7.500 1.200.8 1.900 2 2 3.500 1.500-2 2.200-4.500 2-7.500zM12 20c-1.800 0-2.800-1.300-2.800-2.800 0-1.700 1.600-2.500 2.800-4.200 1.200 1.700 2.800 2.500 2.800 4.200 0 1.500-1 2.800-2.800 2.800z',
  burst: 'M12 2.500l2 5 5-2-2 5 5 1.500-5 2 2 5-5-2-2 5-2-5-5 2 2-5-5-2 5-1.500-2-5 5 2z',
  lance: 'M3.500 20.500 16 8M14 5.500 21 3l-2.500 7zM5 14l5 5M4 10h5M14 20v-5',
  drop: 'M12 3c3.800 4.700 6 7.700 6 10.800a6 6 0 0 1-12 0C6 10.700 8.200 7.700 12 3zM9 14a3 3 0 0 0 3 3',
  ward: 'M12 2.500 20 12l-8 9.500L4 12zM12 7l4 5-4 5-4-5z',
  fist: 'M6 11V7.500h3V11M9 10V6h3v4M12 10V6h3v4M15 10V7.500h3V14c0 2.500-1.500 4-3 4.500V21H9v-3l-3-3v-4l5 2',
  target: 'M12 4.500a7.500 7.500 0 1 0 .1 0M12 9a3 3 0 1 0 .1 0M12 2v4M12 18v4M2 12h4M18 12h4',
  chevrons: 'M5 12.500l7-6.500 7 6.500M5 18.500l7-6.500 7 6.500',
  snow: 'M12 2.500v19M3.800 7.250l16.400 9.500M3.800 16.750l16.400-9.500M9.500 3.500 12 6l2.500-2.500M9.500 20.500 12 18l2.500 2.500M3.300 10.500l3.300-.9-.9-3.300M20.700 13.500l-3.300.9.9 3.300M5.700 17.700l.9-3.300-3.300-.9M18.300 6.300l-.9 3.300 3.300.9',
  scythe: 'M6 21.500 15.500 4M15.500 4C10 2 5 4 2.500 9c4-2.500 7.500-2.500 11-1M10 11.500l3.500 1.500',
  thorns: 'M3.500 18c4-1 5-8 9-9s5 1.500 8-4M7 14.500 4 11.500M10 11l-.5-5M13.500 9l3 3.500M17 8l.5 4.500M8 17l3.500 2.500',
  scales: 'M12 3v17.500M7.500 20.500h9M4.500 7c3 0 5-1 7.500-1s4.500 1 7.500 1M5 7l-3 7c1.500 2 4.500 2 6 0zM19 7l-3 7c1.500 2 4.500 2 6 0z',
  swirl: 'M12 12.500a1.500 1.500 0 1 1 1.500-2c.5 3-3 4.500-5 3-3-2-1.500-7 2.500-7.500 5-.5 8 4 6.500 8.500-1.500 4.500-7 6-11 4',
  rune: 'M12 2.500 20.500 12 12 21.500 3.500 12zM12 6.500v11M8.500 9.500 12 12l3.500-2.500M8.500 14.500 12 12l3.500 2.500',

  /* Resources */
  heart: 'M12 20.500C6.500 16.500 3.500 13 3.500 9A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 8.500 2c0 4-3 7.500-8.500 11.500zM12 7l-1.500 4 3 2-1.500 4',
  mana: 'M12 2.500l5.500 6L12 21.500 6.500 8.500zM6.500 8.500h11M10 8.500l2 13 2-13',
  chalice: 'M6 3.500h12c0 5-2 9-6 9s-6-4-6-9zM12 12.500V19M8 20.500h8M9 19h6M6.500 6.500h11',
  coins: 'M9 5c3 0 5.500 1 5.500 2.300S12 9.500 9 9.500 3.500 8.500 3.500 7.300 6 5 9 5zM3.500 7.300v9C3.500 17.500 6 18.500 9 18.500s5.500-1 5.500-2.200v-9M3.500 11.800C3.500 13 6 14 9 14s5.500-1 5.500-2.200M14.500 11c3.200-.2 6 .9 6 2.200v4.500c0 1.300-2.800 2.300-6 2M20.500 13.200c0 1.200-2.800 2.200-6 2',
  cards: 'M8.500 5.500 18 3l3 12-9.500 2.500zM7 7.500 3 9l4 12 8.500-2.500M13.500 8l2.500 1.500-1 3-2.500-1.500z',

  /* Objects of the menus */
  book: 'M12 6C9.800 4.500 6.500 4 3.500 4.500v13.500c3-.5 6.300 0 8.500 1.500 2.200-1.500 5.500-2 8.500-1.500V4.500C17.500 4 14.200 4.500 12 6zM12 6v13.500M6 8.500l3.500.5M6 12l3.500.5M18 8.500l-3.500.5M18 12l-3.500.5',
  scroll: 'M6.500 3.500h11v14a3 3 0 0 0 3 3h-12a3 3 0 0 1-3-3v-2M6.500 3.500a2 2 0 0 0-2 2v2h3M17.500 17.500h-9v0a3 3 0 0 1-3 3M10 7.500h5M10 11h5',
  quill: 'M20.500 3.500C12 4 7.500 9 7 16.500M20.500 3.500c0 7-4 11.500-11 11.500M3.500 20.500 13 10',
  medal: 'M8.500 2.500 12 9l3.500-6.500M12 9a6 6 0 1 0 .1 0M12 12l1 2 2.200.3-1.600 1.500.4 2.200-2-1-2 1 .4-2.200-1.600-1.500L11 14z',
  chain: 'M8.500 4a3.500 3.500 0 0 1 3.500 3.500V10a3.500 3.500 0 0 1-7 0V7.500A3.500 3.500 0 0 1 8.500 4zM15.500 10.500A3.500 3.500 0 0 1 19 14v2.500a3.500 3.500 0 0 1-7 0V14a3.500 3.500 0 0 1 3.500-3.500zM10 9.500l4 5',
  gate: 'M4 21V11a8 8 0 0 1 16 0v10M4 21h3M17 21h3M8 21v-13M12 21V3.500M16 21v-13M4.500 12h15M4.500 16.500h15',
  candle: 'M9 11h6v8.500H9zM12 11V8.500M12 2.500c1.800 2 2 2.700 2 3.700a2 2 0 0 1-4 0c0-1 .2-1.700 2-3.700zM6 21.500h12M6.500 19.500h11M11 11v3',
  chest: 'M3.500 10c0-3 1.500-5 4-5h9c2.500 0 4 2 4 5v9.500h-17zM3.500 11.500h17M10.500 10h3v4h-3zM7 5.500v14M17 5.500v14',
  crown: 'M4 18 3 7l5 4 4-7 4 7 5-4-1 11zM4 21h16M8 15l1 1M15 16l1-1M12 14v2',
  helm: 'M12 3c-4.500 0-7 3-7 8v9l5 1.500V13h4v8.500l5-1.500v-9c0-5-2.500-8-7-8zM12 3v10M5 12h5M14 12h5',
  flag: 'M6 2.500v19M6 4c3.500-1.500 6 1.500 12.500 0L16 8.500l2.500 4.500c-6 1.500-9-1.500-12.500 0',
  dice: 'M12 2.500l8.500 4.800v9.400L12 21.500l-8.500-4.800V7.300zM3.500 7.300 12 12l8.500-4.700M12 12v9.500M12 6.500v.1M7.500 13v.1M8.500 17v.1M16 12.500v.1M16 17.500v.1',
  clover: 'M12 11C9 11 6 10 6 7.200 6 5 8.800 4 10.300 6 10.500 3.500 13.500 3.500 13.700 6 15.200 4 18 5 18 7.200 18 10 15 11 12 11zM12 11c-1 3-3.500 4.700-5.700 3.700-1.800-.8-1.500-3.300.2-4M12 11c1 3 3.500 4.700 5.700 3.700 1.800-.8 1.500-3.300-.2-4M12 11c0 4-.5 7-3 10.500',
  rain: 'M7 13a4 4 0 0 1 0-7.500 5.500 5.500 0 0 1 10.500 1.200A3.500 3.500 0 0 1 17 13zM8 16l-1.500 4.500M12.500 16 11 20.500M17 16l-1.500 4.500',
  hourglass: 'M6 2.500h12M6 21.500h12M7.500 2.500c0 5 4.500 6 4.500 9.500 0 3.500-4.500 4.500-4.500 9.500M16.500 2.500c0 5-4.500 6-4.500 9.500 0 3.500 4.500 4.500 4.500 9.500M9.500 18.500 12 16.500l2.500 2',
  tomb: 'M6 20V9.500a6 6 0 0 1 12 0V20M3.500 20.500h17M12 7.500v7M9.500 10h5',
  eye: 'M2.500 12C5 7.800 8 6 12 6s7 1.800 9.500 6c-2.500 4.200-5.500 6-9.500 6s-7-1.800-9.500-6zM12 9a3 3 0 1 0 .1 0',
  star: 'M12 3l2.300 6 6.200.4-4.800 4 1.600 6.100L12 16.200l-5.300 3.300 1.600-6.100-4.800-4L9.700 9z',
  sun: 'M12 8a4 4 0 1 0 .1 0M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
  moon: 'M15.500 3.500a9 9 0 1 0 5 12.500A8 8 0 0 1 15.500 3.500z',
  lock: 'M5.500 10.500h13v10h-13zM8 10.500V7.500a4 4 0 0 1 8 0v3M12 14v3',
  horn: 'M3.500 9.500c6 .5 11-1.500 14.500-5.500l2.500 11c-4-2-8-2-11.500.5zM3.500 9.500 5 17l4-1.500M8 9.500l1 6',

  /* Signs */
  sound: 'M4 9.500h4l5-4.500v14l-5-4.500H4zM16 9c1.500 1.800 1.500 4.200 0 6M18.500 6.500c3 3.300 3 7.700 0 11',
  mask: 'M4 4.500c5-1.500 11-1.500 16 0 .5 7-1.500 13-8 17-6.500-4-8.500-10-8-17zM7 10c1.200-1.500 2.800-1.500 4 0M13 10c1.200-1.500 2.800-1.500 4 0M8.500 14.500c2 2.300 5 2.300 7 0',
  mute: 'M4 9.500h4l5-4.500v14l-5-4.500H4zM16.500 9.500l5 5M21.500 9.500l-5 5',
  lute: 'M14.500 9.500C18 13 16 20 10.500 20.500 5 21 3 19 3.500 13.500 4 8 11 6 14.500 9.500zM14.500 9.500 20 4M18.500 2.500l3 3M9.500 12a2.500 2.500 0 1 0 .1 0M6 18l3-3',
  check: 'M4 13l5 5.500L20 5.500',
  close: 'M5.500 5.500l13 13M18.500 5.500l-13 13',
  chevronUp: 'M5 15.500l7-7 7 7',
  chevronDown: 'M5 8.500l7 7 7-7',
  back: 'M20 12H4.500M10.500 5.500 4 12l6.500 6.500',
  next: 'M4 12h15.500M13.500 5.500 20 12l-6.500 6.500',
  hand: 'M8.500 12.500V5a1.500 1.500 0 0 1 3 0v6l6 1.500c1.500.4 2 1.500 1.800 3l-.8 6h-8l-4-5.500c-1-1.500.5-3 2-2z',
}

/** name: a key of GLYPHS. Sized by the text around it, unless CSS says otherwise (`.icon`). */
export default function Icon({ name, className = '' }) {
  return (
    <svg
      className={`icon ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={GLYPHS[name] || GLYPHS.star} />
    </svg>
  )
}

const CLASS_ICON = { Arqueiro: 'bow', 'Clérigo': 'chalice', Magia: 'rune' }

/** The class of a card. */
export const UnitSigil = ({ type }) => <Icon name={CLASS_ICON[type?.name || type] || 'sword'} />

// icon and kind of each card effect: offensive, defensive, holy or utility, which is its colour
export const EFFECTS = {
  TAUNT: ['shield', 'defense'],
  CHARGE: ['lance', 'offense'],
  LIFESTEAL: ['drop', 'offense'],
  IMMUNE_FIRST_TURN: ['ward', 'utility'],
  DAMAGE_ALL_ENEMIES: ['burst', 'offense'],
  HEAL_HERO: ['cross', 'holy'],
  HEAL_TARGET: ['cross', 'holy'],
  DRAW_CARD: ['cards', 'utility'],
  BUFF_ALL_ALLIES: ['chevrons', 'defense'],
  DAMAGE_RANDOM_ENEMY: ['target', 'offense'],
  DAMAGE_TARGET_ENEMY: ['skull', 'offense'],
  // Of the cards from 7 mana on
  STRIKE_STRONGEST: ['target', 'offense'],
  DESTROY_STRONGEST: ['skull', 'offense'],
  DAMAGE_ENEMY_HERO: ['flame', 'offense'],
  FREEZE_ALL_ENEMIES: ['snow', 'utility'],
  GAIN_ARMOR: ['shield', 'defense'],
  SUMMON_ALLIES: ['helm', 'defense'],
  HEAL_ALL_ALLIES: ['cross', 'holy'],
  RAISE_FALLEN: ['tomb', 'holy'],
  FREEZE_STRONGEST: ['snow', 'utility'],
  SHIELD_ALLIES: ['ward', 'defense'],
  DRAIN_ENEMY_HERO: ['drop', 'offense'],
  WEAKEN_ENEMIES: ['skull', 'utility'],
  DEATH_DAMAGE_ALL: ['burst', 'offense'],
  DEATH_SUMMON: ['helm', 'defense'],
  DEATH_REBORN: ['flame', 'holy'],
  FROZEN: ['snow', 'utility'],
  SHIELDED: ['ward', 'defense'],
  // Spells
  SPELL_DAMAGE: ['flame', 'offense'],
  SPELL_STRIKE: ['target', 'offense'],
  SPELL_DAMAGE_ALL: ['burst', 'offense'],
  SPELL_DAMAGE_RANGED: ['rain', 'offense'],
  SPELL_DAMAGE_MELEE: ['hand', 'offense'],
  SPELL_DAMAGE_EVERYONE: ['skull', 'offense'],
  SPELL_FACE: ['flame', 'offense'],
  SPELL_DRAIN: ['drop', 'offense'],
  SPELL_HEAL: ['cross', 'holy'],
  SPELL_ARMOR: ['shield', 'defense'],
  SPELL_DRAW: ['cards', 'utility'],
  SPELL_SELF: ['heart', 'offense'],
  SPELL_BUFF: ['chevrons', 'defense'],
  SPELL_RALLY: ['chevrons', 'defense'],
  SPELL_GUARD: ['shield', 'defense'],
  SPELL_LIFESTEAL: ['drop', 'holy'],
  SPELL_FREEZE: ['snow', 'utility'],
  SPELL_FREEZE_ALL: ['snow', 'utility'],
  SPELL_DESTROY: ['skull', 'offense'],
  SPELL_BOUNCE: ['back', 'utility'],
  SPELL_SUMMON: ['helm', 'defense'],
  SPELL_HEAL_ALL: ['cross', 'holy'],
  SPELL_READY: ['lance', 'offense'],
  SPELL_SHIELD: ['ward', 'defense'],
  SPELL_SILENCE: ['back', 'utility'],
  SPELL_COPY: ['cards', 'holy'],
  SPELL_DOUBLE: ['chevrons', 'holy'],
  SPELL_VALOR: ['heart', 'holy'],
  SPELL_RAISE: ['tomb', 'holy'],
  SPELL_DESTROY_ALL: ['skull', 'offense'],
  SPELL_WEAKEN_ALL: ['skull', 'utility'],
  SPELL_STEAL: ['hand', 'utility'],
  // 1 January 2027
  TURN_GROW: ['chevrons', 'defense'],
  TURN_HEAL_ALL: ['candle', 'holy'],
  TURN_STRIKE: ['target', 'offense'],
  TURN_DRAW: ['cards', 'utility'],
  VERSE_GROW: ['lute', 'defense'],
  VERSE_STRIKE: ['lute', 'offense'],
  VERSE_DAMAGE_ALL: ['lute', 'offense'],
  AVENGE: ['tomb', 'defense'],
  HEAL_SPARK: ['coins', 'offense'],
  THORNS: ['thorns', 'defense'],
  CLEAVE: ['scythe', 'offense'],
  TRAMPLE: ['target', 'offense'],
  POISON: ['skull', 'offense'],
  LEGION: ['flag', 'defense'],
  AVENGER: ['tomb', 'defense'],
  SIPHON_STRONGEST: ['hand', 'utility'],
  SILENCE_STRONGEST: ['back', 'utility'],
  BOUNCE_STRONGEST: ['swirl', 'utility'],
  DEATH_HEAL: ['cross', 'holy'],
  DEATH_BUFF: ['chevrons', 'defense'],
  SPELL_REFILL: ['cards', 'utility'],
  SPELL_HUMBLE: ['hand', 'utility'],
  SPELL_CHAIN: ['chain', 'offense'],
  SPELL_SILENCE_ALL: ['back', 'utility'],
  SPELL_REBORN: ['flame', 'holy'],
  SPELL_JUDGE: ['scales', 'offense'],
  SPELL_SACRIFICE: ['drop', 'offense'],
  SPELL_RECKON: ['tomb', 'offense'],
}

export const EffectIcon = ({ effect }) => <Icon name={EFFECTS[effect]?.[0]} />
export const effectKind = (effect) => EFFECTS[effect]?.[1] || 'utility'
