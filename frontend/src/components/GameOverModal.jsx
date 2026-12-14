import React, { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'framer-motion'
import { useLanguage } from '../context/LanguageContext'
import { progressAPI } from '../utils/api'
import { rivalOf } from '../utils/challenge'
import { rankOf } from '../utils/ranks'
import { rivalIn } from '../utils/rivals'
import RankBadge from './RankBadge'
import { HERO_IMAGES } from '../utils/constants'
import ArtFrame, { NeverLucky } from './ArtFrame'
import '../styles/game-over.css'

const COLORS = ['#ffd35c', '#fff3c4', '#f59e0b', '#4ade80', '#f97316']
// Spread without randomness: the pieces must stay where they are when the screen is drawn again
const CONFETTI = Array.from({ length: 44 }, (_, i) => ({
  '--x': `${(i * 37) % 100}vw`,
  '--size': `${6 + (i * 5) % 7}px`,
  '--color': COLORS[i % COLORS.length],
  '--time': `${4 + (i * 13) % 40 / 10}s`,
  '--delay': `${-((i * 29) % 70) / 10}s`,
  '--drift': `${(i * 53) % 160 - 80}px`,
}))

const ActionButton = ({ className, onClick, children }) => (
  <motion.button className={className} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.96 }} onClick={onClick}>
    {children}
  </motion.button>
)

/** What a match of the Challenge did to the score. result: null until the server answers. */
function ChallengeScore({ result }) {
  const { t } = useLanguage()
  if (!result) return <p className="go-points">{t('challenge.saving')}</p>
  if (result.failed) return <p className="go-points">{t('challenge.savedLater')}</p>
  return (
    <p className="go-points">
      {result.gained > 0 && <strong>{t('challenge.gained', { points: result.gained })}</strong>}{' '}
      {t('challenge.total', { points: result.score })}
      {result.position && ` · ${t('challenge.place', { position: result.position })}`}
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

  const rank = points !== null && rankOf(points)
  const before = points !== null && rankOf(Math.max(0, points - change))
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
 */
export default function GameOverModal({ winner, challenge, challengeResult, rankChange, onRestart, onChallenge, onRanked }) {
  const { t } = useLanguage()
  const isVictory = winner === 'player1'
  const rival = challenge && rivalIn(challenge)
  const nextRival = challenge && !challenge.story && rivalOf(challenge.level + 1)

  // Outside the board, whose blur would keep even a fixed element within its edges
  return createPortal(
    <motion.div
      className={`game-over-overlay ${isVictory ? 'is-victory' : 'is-defeat'}`}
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

      <div className={`go-stage ${(challenge && !challenge.story) || rankChange !== null ? 'has-points' : ''}`}>
        {isVictory ? (
          <ArtFrame className="victory-art" image={HERO_IMAGES.PLAYER1} title={t('gameOver.victory')}>
            <span className="go-sheen" aria-hidden="true" />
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

          {challenge && (
            <div className="go-detail">
              <p>{rival.icon} {t(isVictory ? 'challenge.won' : 'challenge.lost', { name: rival.name })}</p>
              {!challenge.story && (
                <>
                  <p>
                    {isVictory
                      ? t('challenge.next', { name: nextRival.name, level: nextRival.level })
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
                <ActionButton className="btn" onClick={onChallenge}>
                  {t(challenge.story ? 'story.continue' : isVictory ? 'challenge.nextButton' : 'challenge.tryAgain')}
                </ActionButton>
                <ActionButton className="link-button" onClick={onRestart}>{t('challenge.menu')}</ActionButton>
              </>
            ) : rankChange !== null ? (
              <>
                <ActionButton className="btn" onClick={onRanked}>{t('ranked.again')}</ActionButton>
                <ActionButton className="link-button" onClick={onRestart}>{t('challenge.menu')}</ActionButton>
              </>
            ) : (
              <ActionButton className="btn" onClick={onRestart}>{t('gameOver.playAgain')}</ActionButton>
            )}
          </div>
        </motion.div>
      </div>
    </motion.div>,
    document.body
  )
}
