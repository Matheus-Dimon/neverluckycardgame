import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useWebSocketContext } from '../context/WebSocketContext.jsx'
import { gameAPI } from '../utils/api.js'
import { opponentAnimation } from '../utils/onlineMatch.js'

const POLL_MS = 10000 // only a fallback: the WebSocket push is what normally brings the changes
const NOTICE_MS = 4000

// Moves the server decides online. They are the same actions the reducer applies in the solo mode.
const REQUESTS = {
  PLAY_CARD: (gameId, { cardId }) => gameAPI.playCard(gameId, cardId),
  APPLY_ATTACK_DAMAGE: (gameId, { attackerId, targetId, targetIsHero }) =>
    gameAPI.attack(gameId, attackerId, targetId, targetIsHero),
  // A card that heals when played is only played once its target is known
  APPLY_HEAL_WITH_TARGET: (gameId, { healerId, fromHand, targetCardId, targetIsHero }) =>
    (fromHand ? gameAPI.playCard : gameAPI.attack)(gameId, healerId, targetCardId, targetIsHero),
  APPLY_HERO_POWER_WITH_TARGET: (gameId, { power, targetCardId, targetIsHero }) =>
    gameAPI.useHeroPower(gameId, power.id, targetCardId, targetIsHero),
  END_TURN: (gameId) => gameAPI.endTurn(gameId),
  SURRENDER: (gameId) => gameAPI.surrender(gameId),
}

/**
 * Keeps an online match in step with the server, which owns the rules and the state: moves are
 * sent to it and the board only ever shows what it answers.
 */
export default function useOnlineMatch(state, dispatch) {
  const { isMultiplayer, gameId, gameOver } = state
  const message = useWebSocketContext()?.lastMessage
  const stateRef = useRef(state)
  stateRef.current = state

  const [sending, setSending] = useState(false)
  const [notice, setNotice] = useState(null) // translation key
  const queue = useRef(Promise.resolve())
  const waiting = useRef(new Set())
  const animated = useRef(null) // state held back until the opponent's move has been shown

  /** Takes a game sent by the server, by any route. The reducer drops the outdated ones. */
  const receive = useCallback((game) => {
    const current = stateRef.current
    if (!current.isMultiplayer || game.id !== current.gameId) return
    if (animated.current) {
      dispatch({ type: 'UPDATE_GAME_STATE', payload: animated.current })
      animated.current = null
    }

    const update = { type: 'UPDATE_GAME_STATE', payload: game }
    const animation = !(game.revision <= current.revision) && opponentAnimation(game.lastAction, current)
    if (animation) {
      animated.current = game
      dispatch({ type: 'INITIATE_ANIMATION', payload: { ...animation, callbackAction: update } })
    } else {
      dispatch(update)
    }
  }, [dispatch])

  const refresh = useCallback(async () => {
    try {
      receive(await gameAPI.getGame(stateRef.current.gameId))
    } catch (error) {
      console.error('Failed to refresh the match:', error)
    }
  }, [receive])

  /** Makes a move. Moves go out one at a time, in the order they were made. */
  const send = useCallback((action) => {
    const request = REQUESTS[action.type]
    if (!request) return dispatch(action)

    dispatch({ type: 'CANCEL_TARGETING' })
    const key = JSON.stringify([action.type, action.payload])
    if (waiting.current.has(key)) return // double click
    waiting.current.add(key)
    setSending(true)

    queue.current = queue.current.then(async () => {
      try {
        receive(await request(stateRef.current.gameId, action.payload || {}))
      } catch (error) {
        console.error('Move refused:', action.type, error)
        setNotice(error.message === 'connection_failed' ? 'online.offline' : 'online.refused')
        await refresh()
      } finally {
        waiting.current.delete(key)
        setSending(waiting.current.size > 0)
      }
    })
  }, [dispatch, receive, refresh])

  useEffect(() => {
    if (message?.type === 'GAME_STATE_UPDATE') receive(message.payload)
  }, [message, receive])

  useEffect(() => {
    if (!isMultiplayer || !gameId || gameOver) return
    const timer = setInterval(refresh, POLL_MS)
    return () => clearInterval(timer)
  }, [isMultiplayer, gameId, gameOver, refresh])

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(null), NOTICE_MS)
    return () => clearTimeout(timer)
  }, [notice])

  return useMemo(() => ({ send, sending, notice, notify: setNotice }), [send, sending, notice])
}
