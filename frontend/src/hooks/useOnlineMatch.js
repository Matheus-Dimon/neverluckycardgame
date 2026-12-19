import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useWebSocketContext } from '../context/WebSocketContext.jsx'
import { gameAPI } from '../utils/api.js'
import { moveAnimation } from '../utils/onlineMatch.js'

// Only a fallback: the WebSocket push is what normally brings the changes. It is checked more often
// while the opponent plays, because then a connection that died would freeze the board.
const POLL_MS = 10000
const POLL_WAITING_MS = 4000
const NOTICE_MS = 4000
// How the match ends is for the server to say
const NOT_PREDICTED = ['SURRENDER', 'CLAIM_VICTORY']

// Moves the server decides online. They are the same actions the reducer applies in the solo mode.
// moveId: one per move, the same on every retry of it (see MoveLedger on the server).
const REQUESTS = {
  // A spell says its target; a unit is played without one (healers go through APPLY_HEAL_WITH_TARGET)
  PLAY_CARD: (gameId, { cardId, targetCardId = null, targetIsHero = null }, moveId) =>
    gameAPI.playCard(gameId, cardId, targetCardId, targetIsHero, moveId),
  APPLY_ATTACK_DAMAGE: (gameId, { attackerId, targetId, targetIsHero }, moveId) =>
    gameAPI.attack(gameId, attackerId, targetId, targetIsHero, moveId),
  // A card that heals when played is only played once its target is known
  APPLY_HEAL_WITH_TARGET: (gameId, { healerId, fromHand, targetCardId, targetIsHero }, moveId) =>
    (fromHand ? gameAPI.playCard : gameAPI.attack)(gameId, healerId, targetCardId, targetIsHero, moveId),
  APPLY_HERO_POWER_WITH_TARGET: (gameId, { power, targetCardId, targetIsHero, secondTargetId }, moveId) =>
    gameAPI.useHeroPower(gameId, power.id, targetCardId, targetIsHero, secondTargetId, moveId),
  END_TURN: (gameId, _payload, moveId) => gameAPI.endTurn(gameId, moveId),
  SURRENDER: (gameId) => gameAPI.surrender(gameId),
  CLAIM_VICTORY: (gameId) => gameAPI.claimVictory(gameId),
}

/**
 * What a move is "the same" as, for the double click: a card played is the same move whatever its
 * target (one card is cast once), anything else is the same move only with the same payload.
 */
export function flightKey(action) {
  const { cardId, healerId, fromHand } = action.payload || {}
  if (action.type === 'PLAY_CARD') return `card:${cardId}`
  if (action.type === 'APPLY_HEAL_WITH_TARGET' && fromHand) return `card:${healerId}`
  return JSON.stringify([action.type, action.payload])
}

/**
 * Keeps an online match in step with the server, which owns the rules and the state.
 *
 * Moves leave for the server at once, and the board shows what they should lead to (PREDICT_MOVE)
 * without waiting for the answer, which then replaces the prediction.
 */
export default function useOnlineMatch(state, dispatch) {
  const { isMultiplayer, gameId, gameOver, turn } = state
  const message = useWebSocketContext()?.lastMessage
  const stateRef = useRef(state)
  stateRef.current = state

  const [sending, setSending] = useState(false)
  const [notice, setNotice] = useState(null) // translation key
  const queue = useRef(Promise.resolve())
  const waiting = useRef(new Set())
  const animated = useRef(null) // state held back until the opponent's move has been shown
  const striking = useRef(false) // a move of this player is on its way to the target on screen...
  const held = useRef(null) // ...and the state that arrived in the meantime
  const expected = useRef(0) // revision that includes every move sent so far
  const refusals = useRef(0)

  /** Takes a game sent by the server, by any route. The reducer drops the outdated ones. */
  const receive = useCallback((game) => {
    const current = stateRef.current
    if (!current.isMultiplayer || game.id !== current.gameId) return
    // Older than the moves already on the board: showing it would undo them for an instant
    if (game.revision < expected.current && !game.gameOver) return
    if (striking.current) {
      if (!(held.current?.revision > game.revision)) held.current = game
      return
    }
    if (animated.current) {
      dispatch({ type: 'UPDATE_GAME_STATE', payload: animated.current })
      animated.current = null
    }

    const update = { type: 'UPDATE_GAME_STATE', payload: game }
    const fresh = !(game.revision <= current.revision)
    // The server passed the turn of this player, whose time ran out
    if (fresh && game.lastAction?.timedOut && game.lastAction.player === current.currentPlayerKey) setNotice('online.timeUp')
    const animation = fresh && moveAnimation(game.lastAction, current)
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

  /**
   * Makes a move. Moves go out one at a time, in the order they were made.
   * animation: what the move looks like; its result is shown when the animation ends.
   */
  const send = useCallback((action, animation) => {
    if (action.type === 'PREDICT_MOVE') { // the animation of a move has just ended
      dispatch(action)
      striking.current = false
      const game = held.current
      held.current = null
      if (game) receive(game)
      return
    }
    if (action.type === 'UPDATE_GAME_STATE') animated.current = null // the opponent's has

    const request = REQUESTS[action.type]
    if (!request) return dispatch(action)

    dispatch({ type: 'CANCEL_TARGETING' })
    const key = flightKey(action)
    if (waiting.current.has(key)) return // double click (a card in flight, whatever its target)
    waiting.current.add(key)
    setSending(true)
    expected.current = Math.max(expected.current, stateRef.current.revision || 0) + 1

    const { fromHand, healerId } = action.payload || {}
    if (fromHand) {
      // The card leaves the hand at once, so it cannot be played again while it heals
      dispatch({ type: 'PREDICT_MOVE', payload: { type: 'PLAY_CARD', payload: { cardId: healerId, playerKey: 'player1' } } })
    }
    const prediction = { type: 'PREDICT_MOVE', payload: action }
    if (animation) {
      striking.current = true
      dispatch({ type: 'INITIATE_ANIMATION', payload: { ...animation, callbackAction: prediction } })
    } else if (!NOT_PREDICTED.includes(action.type)) {
      dispatch(prediction)
    }
    const refusalsBefore = refusals.current
    const moveId = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`

    queue.current = queue.current.then(async () => {
      try {
        // A move made on top of one that was refused no longer makes sense
        if (refusals.current !== refusalsBefore) return
        receive(await request(stateRef.current.gameId, action.payload || {}, moveId))
      } catch (error) {
        console.error('Move refused:', action.type, error)
        refusals.current++
        expected.current = 0
        if (!stateRef.current.gameOver) {
          setNotice(error.message === 'connection_failed' ? 'online.offline' : 'online.refused')
        }
        await refresh() // takes back what had been predicted
      } finally {
        waiting.current.delete(key)
        setSending(waiting.current.size > 0)
      }
    })
  }, [dispatch, receive, refresh])

  useEffect(() => {
    // Another match: nothing is left of the previous one
    animated.current = null
    striking.current = false
    held.current = null
    expected.current = 0
    refusals.current++
  }, [isMultiplayer, gameId])

  useEffect(() => {
    if (message?.type === 'GAME_STATE_UPDATE') receive(message.payload)
  }, [message, receive])

  useEffect(() => {
    if (!isMultiplayer || !gameId || gameOver) return
    const timer = setInterval(refresh, turn === 2 ? POLL_WAITING_MS : POLL_MS)
    // A phone drops the connection while its screen is off
    const onVisible = () => { if (!document.hidden) refresh() }
    document.addEventListener('visibilitychange', onVisible)
    // and gets it back later: the match is read again at once (a move still on its way keeps its
    // id, so the server never applies it twice)
    window.addEventListener('online', refresh)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', refresh)
    }
  }, [isMultiplayer, gameId, gameOver, turn, refresh])

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(null), NOTICE_MS)
    return () => clearTimeout(timer)
  }, [notice])

  return useMemo(() => ({ send, sending, notice, notify: setNotice }), [send, sending, notice])
}
