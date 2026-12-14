import { useContext, useState } from 'react'
import { GameContext } from '../context/GameContext'
import { sfx } from '../utils/sfx'

/**
 * One step of the setup ('Hero' | 'PassiveSkills' | 'Deck' | 'HeroPowers') as seen by this player.
 *
 * Online, each player confirms on their own and only then waits for the other. The wait must
 * never block the confirmation itself: with both sides waiting first, nobody could go on.
 */
export default function useSetupStep(step) {
  const { state, dispatch } = useContext(GameContext)
  const [sending, setSending] = useState(false)

  const online = state.isMultiplayer && !!state.gameId
  const me = state.currentPlayerKey === 'player1' ? 'player1' : 'player2'
  const opponent = me === 'player1' ? 'player2' : 'player1'

  /** Sends the choice to the server; `request` must resolve to the updated game. */
  const confirm = async (request, errorMessage) => {
    setSending(true)
    try {
      dispatch({ type: 'UPDATE_GAME_STATE', payload: await request() })
    } catch (error) {
      console.error('Failed to confirm setup step:', step, error)
      sfx.play('error')
      alert(errorMessage)
    } finally {
      setSending(false)
    }
  }

  return {
    online,
    sending,
    confirm,
    confirmed: online && state[`${me}${step}Complete`] === true,
    opponentConfirmed: online && state[`${opponent}${step}Complete`] === true,
  }
}
