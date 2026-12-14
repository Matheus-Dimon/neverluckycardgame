import React, { useEffect } from 'react'
import { motion } from 'framer-motion'
import { useLanguage } from '../context/LanguageContext'
import { rivalOf } from '../utils/challenge'
import { combatFX } from './CombatFX'
import '../styles/ui-fx.css'

const ActionButton = ({ className, onClick, children }) => (
  <motion.button className={className} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.96 }} onClick={onClick}>
    {children}
  </motion.button>
)

/** challenge: { level } in the Challenge mode, which goes on to the next rival or tries again. */
export default function GameOverModal({ winner, challenge, onRestart, onChallenge }) {
  const { t } = useLanguage()
  const isVictory = winner === 'player1'
  const rival = challenge && rivalOf(challenge.level)
  const nextRival = challenge && rivalOf(challenge.level + 1)

  useEffect(() => {
    const cx = window.innerWidth / 2
    const cy = window.innerHeight * 0.4
    if (isVictory) {
      combatFX.screenFlash(0xffdca8, 0.5, 0.9)
      combatFX.legendaryReveal(cx, cy)
    } else {
      combatFX.screenFlash(0x3a0d12, 0.55, 1.1)
    }
  }, [isVictory])

  return (
    <motion.div
      className="game-over-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
    >
      <motion.div
        className={`game-over-modal ${isVictory ? 'is-victory' : 'is-defeat'}`}
        initial={{ opacity: 0, scale: 0.7, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 190, damping: 18, delay: 0.15 }}
      >
        {isVictory && <div className="go-rays" aria-hidden="true" />}

        <div className="go-inner">
          <div className={`game-over-header ${isVictory ? 'victory' : 'defeat'}`}>
            {isVictory ? 'VITÓRIA' : 'DERROTA'}
          </div>

          <div className="game-over-content">
            {challenge ? (
              <div className={isVictory ? 'victory-message' : 'defeat-message'}>
                <p className="message-main">
                  {rival.icon} {t(isVictory ? 'challenge.won' : 'challenge.lost', { name: rival.name })}
                </p>
                <p className="message-sub">
                  {isVictory
                    ? t('challenge.next', { name: nextRival.name, level: nextRival.level })
                    : t('challenge.tryAgainHint', { level: challenge.level })}
                </p>
              </div>
            ) : isVictory ? (
              <div className="victory-message">
                <p className="message-main">Você derrotou o inimigo!</p>
                <p className="message-sub">Sua estratégia foi perfeita</p>
              </div>
            ) : (
              <div className="defeat-message">
                <p className="message-main">O inimigo te derrotou!</p>
                <p className="message-sub">Tente novamente com uma nova estratégia</p>
              </div>
            )}
          </div>

          <div className="game-over-actions">
            {challenge ? (
              <>
                <ActionButton className="btn btn-restart" onClick={onChallenge}>
                  {t(isVictory ? 'challenge.nextButton' : 'challenge.tryAgain')}
                </ActionButton>
                <ActionButton className="link-button" onClick={onRestart}>{t('challenge.menu')}</ActionButton>
              </>
            ) : (
              <ActionButton className="btn btn-restart" onClick={onRestart}>Jogar Novamente</ActionButton>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}
