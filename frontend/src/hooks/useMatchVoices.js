import { useEffect, useRef } from 'react'
import { voices } from '../audio/voices.js'
import { match } from '../choreography/match.js'
import { noteArea } from '../choreography/causes.js'
import { paramOf } from '../choreography/cues/index.js'
import { schoolOfPower, schoolOfSpell } from '../utils/soundContext.js'
import { unitsOf } from '../utils/rules.js'

/*
 * What is said that no score of a move says: a unit's line as it comes in from the hand, a hero's
 * when badly hurt, when low, when falling and when winning. It also tells the voices who the heroes
 * are and fetches their lines and those of the decks ahead of time, and, before the lanes render,
 * what killed the units an area spell or power takes away (causes.js). It only reads the state.
 */
const SIDES = ['player1', 'player2']
const HURT = 5 // a blow this hard makes the hero speak
const LOW = 10 // life at which the hero says it is in trouble, once a match
const AREA = ['SPELL_DAMAGE_ALL', 'SPELL_DAMAGE_EVERYONE', 'SPELL_DAMAGE_MELEE', 'SPELL_DAMAGE_RANGED', 'SPELL_DESTROY_ALL']
const AREA_POWERS = ['damage_all_enemies']
const ENTRY_SPEAKS = paramOf('entry.land', 'speaks', 300)

/** Before the lanes render: the school of what struck many, so their deaths are of it. */
function useCauseHints(state) {
  const seen = useRef({ spell: 0, used: '' })
  const spell = state.lastSpell
  if (spell && spell.n !== seen.current.spell) {
    seen.current.spell = spell.n
    if (spell.effects?.some(effect => AREA.includes(effect))) noteArea(schoolOfSpell(spell.cardId))
  }
  const used = SIDES.map(key => (state[key].usedHeroPowers || []).join()).join('|')
  if (used !== seen.current.used) {
    const before = seen.current.used.split('|')
    seen.current.used = used
    SIDES.forEach((key, i) => {
      const was = (before[i] || '').split(',')
      const fresh = (state[key].usedHeroPowers || []).filter(id => !was.includes(id))
      const power = fresh.map(id => state[key].heroPowers?.find(p => p.id === id)).find(p => AREA_POWERS.includes(p?.effect))
      if (power) noteArea(schoolOfPower(power.effect, power.id))
    })
  }
}

export default function useMatchVoices(state) {
  useCauseHints(state)
  const before = useRef(null)
  const low = useRef({})
  const heroes = `${state.player1.hero}|${state.player2.hero}`

  // Who speaks for each side, and their lines fetched ahead
  useEffect(() => {
    match.set({ heroes: { player1: state.player1.hero || null, player2: state.player2.hero || null } })
    low.current = {}
    const cards = SIDES.flatMap(key => [...(state[key].deck || []), ...(state[key].hand || [])].map(card => card.id))
    voices.prepare([state.player1.hero, state.player2.hero, ...cards].filter(Boolean))
  }, [heroes]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    match.set({ turn: state.turnCount || 0 })
    const now = snapshot(state)
    const was = before.current
    before.current = now
    if (!was) return
    for (const key of SIDES) {
      const a = was[key], b = now[key]
      const hero = state[key].hero
      // A unit comes in from the hand: its line as it lands
      for (const id of b.units) {
        if (a.units.has(id) || !a.hand.has(id)) continue
        const seed = `${state.turnCount}|${id}|entry`
        setTimeout(() => voices.say({ speaker: id, trigger: 'entry', at: `card:${id}`, seed, kind: 'entry' }), ENTRY_SPEAKS)
      }
      if (!hero) continue
      const at = `hero:${key}`
      const seed = `${state.turnCount}|${key}`
      if (b.hp <= 0 && a.hp > 0) { voices.say({ speaker: hero, trigger: 'death', at, seed, always: true }); continue }
      if (a.hp - b.hp >= HURT) voices.say({ speaker: hero, trigger: 'hurt', at, seed, kind: 'death', always: true })
      else if (b.hp <= LOW && a.hp > LOW && !low.current[key]) { low.current[key] = true; voices.say({ speaker: hero, trigger: 'low', at, seed, kind: 'entry', always: true }) }
    }
    if (state.gameOver && state.winner && !was.over) {
      const key = SIDES.includes(state.winner) ? state.winner : null
      const hero = key && state[key].hero
      if (hero) voices.say({ speaker: hero, trigger: 'victory', at: `hero:${key}`, seed: `${state.turnCount}|win`, kind: 'spell', always: true })
    }
  })
}

function snapshot(state) {
  const out = { over: !!state.gameOver }
  for (const key of SIDES) {
    const player = state[key]
    out[key] = { hp: player.hp, units: new Set(unitsOf(player).map(unit => unit.id)), hand: new Set((player.hand || []).map(card => card.id)) }
  }
  return out
}
