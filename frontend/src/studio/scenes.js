import { attackAnimation, cardElement, heroElement, heroPowerAnimation } from '../utils/combatAnimation.js'
import { STUDIO_SCENES } from '../choreography/studioScenes.js'

/** The schools and the causes of death the studio offers (the ones the project has). */
export const SCHOOLS = ['fire', 'ice', 'lightning', 'holy', 'shadow', 'nature', 'arcane', 'poison']
export const CAUSES = ['strike', 'heavy', 'fire', 'ice', 'lightning', 'shadow', 'poison', 'holy']

const unitsOf = (player) => [...(player?.field?.melee || []), ...(player?.field?.ranged || [])]
const elementOf = (key) => (key.startsWith('hero:') ? heroElement(key.slice(5)) : cardElement(key.slice(5)))

/**
 * The scene a score plays on in the studio, from the board as it is: { scene, restore }, or null.
 * The moves are built as the match builds them (utils/combatAnimation.js), with the score chosen.
 */
export function buildStudioScene(cue, { state, attacker, target, damage, school, cause }) {
  const kind = cue.id.split('.')[0]
  const targetEl = elementOf(target)
  const unit = unitsOf(state?.player1).find(u => u.id === attacker)
  const unitEl = unit && cardElement(unit.id)
  const own = /[.-]cast$/.test(cue.id) ? STUDIO_SCENES.cast : STUDIO_SCENES[kind]
  if (own) return own(cue, { state, unit, unitEl, target, targetEl, damage, school, cause })
  if (!targetEl) return null
  let move = null
  if (kind === 'attack' || kind === 'heal') {
    if (!unitEl) return null
    move = attackAnimation({ ...unit, attack: damage }, unitEl, targetEl)
    if (kind === 'heal') move = { ...move, projectile: 'healglow', damage: -damage }
  } else if (kind === 'power' || kind === 'spell') {
    move = heroPowerAnimation({ id: 'studio', effect: 'damage', amount: damage }, 'player1', targetEl)
  }
  if (!move) return null
  return { scene: STUDIO_SCENES.move({ ...move, cue: cue.id, duration: cue.impactMs, damage: kind === 'heal' ? -damage : damage, studioSchool: school }), restore: null }
}
