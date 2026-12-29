import { useEffect, useRef } from 'react'
import { voices } from '../audio/voices.js'
import { seedOf, speakersOf } from '../audio/speakers.js'
import { noteArea } from '../choreography/causes.js'
import { unitsOf } from '../utils/rules.js'
import { reducedMotion } from '../utils/heroMotion.js'
import { AREA_LANDS, ENTRY_LANDS, POWER_LANDS, THEMES, harms, playedOf, themeOf } from './boardMagic.js'
import { schoolOfPower, schoolOfSpell } from '../utils/soundContext.js'

/*
 * When the heroes speak, and at no other moment: as the match begins, as a turn is handed over (who ends
 * it, then who begins the next), when they lose and when they win. In the Story it is John and the rival
 * of the chapter who speak (audio/speakers.js). One at a time (audio/voices.js). It
 * also notes, before the lanes render, what killed the units an area spell or power takes away (causes.js).
 * It only reads the state.
 */
const SIDES = ['player1', 'player2']
const FRESH = 6000 // ms a line of a turn may wait for its place; after that the turn is another matter
const OPENS = 700 // ms after the board is there: the cards are being dealt
const FALLS = 500 // ms after the end: the hero falls first
const AREA_POWERS = ['damage_all_enemies']

/** Before the lanes render: the school of what struck many, so their deaths are of it, and when it lands, so they do not fall before. */
function useCauseHints(state) {
  const seen = useRef({ spell: 0, used: '', field: null })
  const after = (seconds) => (reducedMotion() ? 0 : seconds * 1000)
  const spell = state.lastSpell
  if (spell && spell.n !== seen.current.spell) {
    seen.current.spell = spell.n
    const area = spell.effects?.find(effect => AREA_LANDS[effect])
    if (area) noteArea(schoolOfSpell(spell.cardId), after(AREA_LANDS[area]))
  }
  const used = SIDES.map(key => (state[key].usedHeroPowers || []).join()).join('|')
  if (used !== seen.current.used) {
    const before = seen.current.used.split('|')
    seen.current.used = used
    SIDES.forEach((key, i) => {
      const was = (before[i] || '').split(',')
      const fresh = (state[key].usedHeroPowers || []).filter(id => !was.includes(id))
      const power = fresh.map(id => state[key].heroPowers?.find(p => p.id === id)).find(p => AREA_POWERS.includes(p?.effect))
      if (power) noteArea(schoolOfPower(power.effect, power.id), after(power.id === 'hero_mage' ? 0 : POWER_LANDS))
    })
  }
  // A unit that strikes as it comes in
  const { player1, player2, gameId } = state, was = seen.current.field
  if (was?.player1 === player1 && was?.player2 === player2) return
  seen.current.field = { player1, player2, gameId }
  if (!was || was.gameId !== gameId) return
  const stood = new Set(SIDES.flatMap(key => unitsOf(was[key])).map(unit => unit.id))
  for (const key of SIDES) {
    const entered = unitsOf(state[key]).filter(unit => !stood.has(unit.id))
    const unit = entered.length > 0 && playedOf(entered, new Set((was[key].hand || []).map(card => card.id)), state.isMultiplayer && key === 'player2')
    if (harms(unit)) noteArea(THEMES[themeOf(unit)].school, after(ENTRY_LANDS))
  }
}

export default function useMatchVoices(state) {
  useCauseHints(state)
  const before = useRef(null)
  const timer = useRef(0)
  const { turn, turnCount, gameId, gameOver, winner } = state
  const { player1: one, player2: two } = speakersOf(state)

  useEffect(() => { voices.seat({ player1: one, player2: two }); voices.prepare([one, two].filter(Boolean)) }, [one, two])
  useEffect(() => () => { clearTimeout(timer.current); before.current = null; voices.seat({}); voices.hush() }, []) // the match is left

  useEffect(() => {
    const was = before.current
    before.current = { turn, turnCount, gameId, over: !!gameOver }
    const hero = { player1: one, player2: two }
    const say = (key, trigger, more) => voices.say({ speaker: hero[key], trigger, at: `hero:${key}`, seed: seedOf(state, trigger), ...more })
    const now = turn === 1 ? 'player1' : 'player2', other = turn === 1 ? 'player2' : 'player1'
    const later = (ms, what) => { clearTimeout(timer.current); timer.current = setTimeout(what, ms) }

    if (!was || was.gameId !== gameId) { // (one gone back to in the middle has begun already)
      if (was) voices.hush()
      if (!gameOver && turnCount === 1) later(OPENS, () => { say(now, 'start'); say(other, 'start') })
      return
    }
    if (gameOver) {
      if (was.over) return
      voices.hush()
      const lost = SIDES.filter(key => key !== winner)
      later(FALLS, () => { lost.forEach(key => say(key, 'death')); if (SIDES.includes(winner)) say(winner, 'victory') })
      return
    }
    if (turnCount !== was.turnCount && turn !== was.turn) {
      voices.forgetTurns()
      say(other, 'pass', { fresh: FRESH })
      say(now, 'turn', { fresh: FRESH })
    }
  }, [turn, turnCount, gameId, gameOver, winner]) // eslint-disable-line react-hooks/exhaustive-deps
}
