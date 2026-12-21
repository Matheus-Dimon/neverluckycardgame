import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'framer-motion'
import { useLanguage } from '../context/LanguageContext'
import { progressAPI } from '../utils/api'
import { rivalOf } from '../utils/challenge'
import { stepOf } from '../utils/ranks'
import { rivalIn } from '../utils/rivals'
import RankBadge from './RankBadge'
import { HERO_IMAGES } from '../utils/constants'
import ArtFrame, { NeverLucky } from './ArtFrame'
import { Portrait } from './PixelArt'
import { victoryPose } from '../utils/heroMotion'
import '../styles/game-over.css'

const COLORS = ['#e0c078', '#f2e3b8', '#b78f3d', '#7a1c18', '#d9762b'] // gold leaf, blood and embers
// Spread without randomness: the pieces must stay where they are when the screen is drawn again
const CONFETTI = Array.from({ length: 44 }, (_, i) => ({
  '--x': `${(i * 37) % 100}vw`,
  '--size': `${6 + (i * 5) % 7}px`,
  '--color': COLORS[i % COLORS.length],
  '--time': `${4 + (i * 13) % 40 / 10}s`,
  '--delay': `${-((i * 29) % 70) / 10}s`,
  '--drift': `${(i * 53) % 160 - 80}px`,
}))

// Sparks around the winner, also without randomness
const SPARKS = Array.from({ length: 14 }, (_, i) => ({
  '--x': `${8 + ((i * 41) % 84)}%`,
  '--y': `${12 + ((i * 29) % 70)}%`,
  '--delay': `${((i * 37) % 26) / 10}s`,
  '--size': `${4 + (i % 3) * 2}px`,
}))

/** What a match of the Challenge did to the score. result: null until the server answers. */
function ChallengeScore({ result }) {
  const { t, place } = useLanguage()
  if (!result) return <p className="go-points">{t('challenge.saving')}</p>
  if (result.failed) return <p className="go-points">{t('challenge.savedLater')}</p>
  return (
    <p className="go-points">
      {result.gained > 0 && <strong>{t('challenge.gained', { points: result.gained })}</strong>}{' '}
      {t('challenge.total', { points: result.score })}
      {result.position && ` · ${t('challenge.place', { position: place(result.position) })}`}
    </p>
  )
}

/** What a floor of the Dungeon added to the run. */
function RogueScore({ result }) {
  const { t } = useLanguage()
  if (!result) return <p className="go-points">{t('challenge.saving')}</p>
  return (
    <p className="go-points">
      {result.gained > 0 && <strong>{t('challenge.gained', { points: result.gained })}</strong>}{' '}
      {t('rogue.runScore', { points: result.score })}
      {result.offline && ` · ${t('rogue.offline')}`}
    </p>
  )
}

/** What a ranked match did to the rank. */
function RankedResult({ change }) {
  const { t } = useLanguage()
  const [points, setPoints] = useState(null)

  useEffect(() => {
    let current = true
    progressAPI.ranked().then(
      mine => { if (current) setPoints(mine.points) },
      error => console.error('Rank not loaded:', error)
    )
    return () => { current = false }
  }, [])

  const rank = points !== null && stepOf(points)
  const before = points !== null && stepOf(Math.max(0, points - change))
  return (
    <div className="go-points">
      <strong className={change > 0 ? '' : 'is-loss'}>{t('ranked.change', { points: change > 0 ? `+${change}` : change })}</strong>
      {rank && rank !== before && (
        <p>{t(change > 0 ? 'ranked.promoted' : 'ranked.demoted', { name: rank.name })}</p>
      )}
      {points !== null && <RankBadge points={points} />}
    </div>
  )
}

/**
 * challenge: { level, story } against a rival of the Challenge, which goes on to the next one or
 * tries again, or of the Story, which has more to tell. rankChange: points, in a ranked match.
 * hero: whose portrait celebrates the victory, if there is one (see Portrait).
 */
export default function GameOverModal({ winner, challenge, challengeResult, rankChange, hero, legendary = false, onRestart, onChallenge, onRanked }) {
  const { t, tr } = useLanguage()
  const isVictory = winner === 'player1'
  const stage = useRef(null)

  // The winner jumps in triumph and stays up, breathing (nothing with less motion)
  useEffect(() => {
    if (!isVictory || !hero) return
    return victoryPose(stage.current?.querySelector('.victory-art > .portrait'))
  }, [isVictory, hero])
  const rival = challenge && rivalIn(challenge)
  const nextRival = challenge && !challenge.story && (challenge.rogue ? rivalIn({ ...challenge, level: challenge.level + 1 }) : rivalOf(challenge.level + 1))

  // Outside the board, whose blur would keep even a fixed element within its edges
  return createPortal(
    <motion.div
      className={`game-over-overlay ${isVictory ? 'is-victory' : 'is-defeat'} ${isVictory && legendary ? 'is-legendary' : ''}`}
      role="dialog"
      aria-modal="true"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
    >
      {isVictory && (
        <div aria-hidden="true">
          <div className="go-rays" />
          {CONFETTI.map((style, i) => <i key={i} className="go-confetti" style={style} />)}
        </div>
      )}

      <div ref={stage} className={`go-stage ${(challenge && !challenge.story) || rankChange !== null ? 'has-points' : ''}`}>
        {isVictory ? (
          <ArtFrame className="victory-art" image={HERO_IMAGES.PLAYER1} art={hero && <Portrait who={hero} mood="happy" />} title={t('gameOver.victory')}>
            <span className="go-sheen" aria-hidden="true" />
            <span className="go-sparks" aria-hidden="true">
              {SPARKS.map((style, i) => <i key={i} style={style} />)}
            </span>
          </ArtFrame>
        ) : <NeverLucky />}

        <motion.div
          className="go-words"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.55 }}
        >
          <h1 className="go-title">
            {isVictory ? t(challenge?.story ? 'story.won' : 'gameOver.won') : <>{t('gameOver.lost')} <strong>{t('gameOver.mock')}</strong></>}
          </h1>

          {isVictory && <p className="go-signature">{t('gameOver.signature')}</p>}

          {challenge && (
            <div className="go-detail">
              <p>{t(isVictory ? 'challenge.won' : 'challenge.lost', { name: tr(rival.name) })}</p>
              {challenge.rogue && (
                <>
                  <p>
                    {isVictory
                      ? t('rogue.floorWon', { floor: challenge.level, name: tr(nextRival.name) })
                      : t('rogue.runOver', { floors: challenge.level - 1 })}
                  </p>
                  <RogueScore result={challengeResult} />
                </>
              )}
              {!challenge.story && !challenge.rogue && (
                <>
                  <p>
                    {isVictory
                      ? t('challenge.next', { name: tr(nextRival.name), level: nextRival.level })
                      : t('challenge.tryAgainHint', { level: challenge.level })}
                  </p>
                  <ChallengeScore result={challengeResult} />
                </>
              )}
            </div>
          )}
          {rankChange !== null && <RankedResult change={rankChange} />}

          <div className="game-over-actions">
            {challenge ? (
              <>
                <button className="btn btn-primary" onClick={onChallenge}>
                  {t(challenge.story ? 'story.continue' : challenge.rogue ? (isVictory ? 'rogue.toCamp' : 'rogue.seeRun') : isVictory ? 'challenge.nextButton' : 'challenge.tryAgain')}
                </button>
                <button className="link-button" onClick={onRestart}>{t('challenge.menu')}</button>
              </>
            ) : rankChange !== null ? (
              <>
                <button className="btn btn-primary" onClick={onRanked}>{t('ranked.again')}</button>
                <button className="link-button" onClick={onRestart}>{t('challenge.menu')}</button>
              </>
            ) : (
              <button className="btn btn-primary" onClick={onRestart}>{t('gameOver.playAgain')}</button>
            )}
          </div>
        </motion.div>
      </div>
    </motion.div>,
    document.body
  )
}
