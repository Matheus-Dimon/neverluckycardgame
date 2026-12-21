import React, { useContext, useEffect, useRef, useState } from 'react'
import { GameContext } from '../context/GameContext'
import { useLanguage } from '../context/LanguageContext'
import { useWebSocketContext } from '../context/WebSocketContext'
import ErrorNote from '../components/ErrorNote'
import Icon from '../components/icons'
import RankBadge from '../components/RankBadge'
import RankingTable from '../components/RankingTable'
import usePresets, { PRESET_SLOTS, isReady } from '../hooks/usePresets'
import { gameAPI, progressAPI } from '../utils/api'
import { analytics } from '../utils/analytics'
import { openMatch } from '../utils/onlineMatch'
import { sfx } from '../utils/sfx'
import { RANKS, STEPS, rankOf, stepOf } from '../utils/ranks'
import '../styles/presets.css'
import '../styles/challenge.css'
import '../styles/ranking.css'

// Each question also looks for an opponent again (see MatchmakingService)
const POLL_MS = 4000

const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

/** The ranked queue: the player's rank, the best players and the search for an opponent. */
export default function RankedPage() {
  const { dispatch } = useContext(GameContext)
  const { t, place } = useLanguage()
  const message = useWebSocketContext()?.lastMessage
  const [profile, setProfile] = useState(null)
  const [failed, setFailed] = useState(false)
  const [searching, setSearching] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const entering = useRef(false)
  const { presets, failed: decksFailed, load: loadDecks } = usePresets()
  // The server asks for a deck too (MatchmakingService.join): if the list did not come, it decides
  const needsDeck = !!presets && !presets.some(isReady)

  /** The first free slot; with none free, the first unfinished deck, to be completed. */
  const createDeck = () => {
    const free = PRESET_SLOTS.find(slot => !presets.some(p => p.slot === slot))
    const deck = free ? { slot: free } : presets.find(p => !isReady(p))
    dispatch({ type: 'EDIT_PRESET', payload: { ...deck, ranked: true } })
  }

  const load = () => {
    setFailed(false)
    progressAPI.ranked().then(setProfile, () => setFailed(true))
  }
  useEffect(load, [])

  const enter = async (gameId) => {
    if (entering.current) return // the push and the polling both tell it
    entering.current = true
    try {
      const match = openMatch(await gameAPI.getGame(gameId))
      sfx.play('matched')
      dispatch(match)
    } catch (error) {
      console.error('Failed to open the match:', error)
      entering.current = false
      setSearching(false)
      setFailed(true)
    }
  }

  useEffect(() => {
    if (!searching) return
    let active = true
    const since = Date.now()
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - since) / 1000)), 1000)

    analytics.track('ranked_queue_joined')
    const search = async () => {
      let ask = gameAPI.joinQueue
      while (active) {
        try {
          const { state, gameId } = await ask()
          if (!active) { // gave up while the answer was on its way
            if (!entering.current) gameAPI.leaveQueue().catch(() => {})
            if (state === 'MATCHED') load()
            return
          }
          if (state === 'MATCHED') return enter(gameId)
          // The server forgets who stays silent for too long, or everyone when it restarts
          ask = state === 'NOT_IN_QUEUE' ? gameAPI.joinQueue : gameAPI.queueStatus
        } catch (error) {
          console.error('Queue:', error)
          if (!active) return
          loadDecks() // refused for want of a deck: the notice explains it
          setSearching(false)
          setFailed(true)
          return
        }
        await new Promise(resolve => setTimeout(resolve, POLL_MS))
      }
    }
    search()

    return () => {
      active = false
      clearInterval(timer)
      setSeconds(0)
      if (!entering.current) {
        gameAPI.leaveQueue().catch(() => {})
        analytics.track('ranked_queue_left')
      }
    }
  }, [searching])

  useEffect(() => {
    if (searching && message?.type === 'QUEUE_MATCHED') enter(message.payload.gameId)
  }, [message])

  const { points = 0, wins = 0, losses = 0, position, activeGameId } = profile || {}

  return (
    <div className="presets-page challenge-page ranked-page">
      <div className="setup-header">
        <h2><Icon name="medal" />{t('ranked.title')}</h2>
        <p className="setup-subtitle">{t('ranked.subtitle')}</p>
      </div>

      {failed && (
        <ErrorNote action={<button className="btn btn-small" onClick={load}>{t('challenge.tryAgain')}</button>}>
          {t('ranked.offline')}
        </ErrorNote>
      )}
      {!profile && !failed && <p className="presets-status">{t('ranked.loading')}</p>}

      {profile && (
        <>
          <section className="ranked-profile">
            <RankBadge points={points} />
            <div className="score-strip">
              <div className="panel-flat"><dt>{t('ranked.wins')}</dt><dd>{wins}</dd></div>
              <div className="panel-flat"><dt>{t('ranked.losses')}</dt><dd>{losses}</dd></div>
              <div className="panel-flat"><dt>{t('ranked.position')}</dt><dd>{position ? place(position) : '—'}</dd></div>
            </div>
          </section>

          {needsDeck && !searching && (
            <div className="note ranked-no-deck" role="alert">
              <span>{t('ranked.needDeck')}</span>
              <button className="btn btn-primary" onClick={createDeck}><Icon name="cards" /> {t('ranked.createDeck')}</button>
            </div>
          )}

          <div className="ranked-search" aria-live="polite">
            {searching ? (
              <>
                <p><span className="ranked-spinner"><Icon name="dice" /></span> {t('ranked.searching')} <strong>{clock(seconds)}</strong></p>
                <p className="score-note">{t('ranked.botNote')}</p>
                <button className="btn" data-sfx="back" onClick={() => setSearching(false)}>{t('targeting.cancel')}</button>
              </>
            ) : needsDeck && !activeGameId ? null : (
              <button className="btn btn-primary" disabled={!presets && !decksFailed && !activeGameId} onClick={() => activeGameId ? enter(activeGameId) : setSearching(true)}>
                <Icon name="swords" /> {t(activeGameId ? 'ranked.resume' : 'ranked.play')}
              </button>
            )}
            <p className="score-note">{t('ranked.rules')}</p>
          </div>

          <ol className="rank-ladder">
            {RANKS.map(rank => (
              <li key={rank.id} className={`panel-flat rank-${rank.id} ${rank === rankOf(points) ? 'is-mine' : ''}`}>
                <Icon name={rank.icon} />
                <strong>{rank.name}</strong>
                <small>{t('ranked.from', { points: rank.from })}</small>
                {rank === RANKS[RANKS.length - 1] ? <small>{t('ranked.pointsOnly')}</small> : (
                  <ol className="rank-steps">
                    {STEPS.filter(step => step.rank === rank).map(step => (
                      <li key={step.division} title={`${step.name}: ${t('ranked.from', { points: step.from })}`}
                        className={step === stepOf(points) ? 'is-now' : points >= step.from ? 'is-done' : ''}>{step.division}</li>
                    ))}
                  </ol>
                )}
              </li>
            ))}
          </ol>

          <RankingTable
            title={t('ranked.ranking')}
            rows={profile.ranking.slice(0, 10).map(({ username, points: score, wins: won, losses: lost }) => ({
              username, points: score, detail: <><Icon name={rankOf(score).icon} /> {stepOf(score).name} · {t('ranked.record', { won, lost })}</>
            }))}
          />
        </>
      )}

      <div className="presets-back">
        <button className="btn" data-sfx="back" onClick={() => dispatch({ type: 'GO_TO_START_MENU' })}><Icon name="back" /> {t('turn.back')}</button>
      </div>
    </div>
  )
}
