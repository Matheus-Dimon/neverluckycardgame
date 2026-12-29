import { rivalIn } from '../utils/rivals.js'

/*
 * Who speaks for each side of a match: its hero, and in the Story John and the rival of the chapter,
 * each with lines and a voice of their own (lines/story.js, casting.js). The rivals of the Challenge
 * and of the Dungeon say nothing: null.
 */
export function speakersOf({ player1, player2, challenge }) {
  if (!challenge?.story) return { player1: player1.hero || null, player2: player2.hero || null }
  return { player1: 'JOHN', player2: rivalIn(challenge).portrait.toUpperCase() }
}

/** What chooses the take of a line (voices.js): the turn, and in the Story the chapter too, or John would open them all with the same words. */
export const seedOf = ({ turnCount, challenge }, trigger) => `${challenge?.story ? `${challenge.level}|` : ''}${turnCount}|${trigger}`
