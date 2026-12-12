import React, { useEffect } from 'react'
import { motion } from 'framer-motion'
import { combatFX } from './CombatFX'
import '../styles/ui-fx.css'

export default function GameOverModal({ winner, onRestart }) {
  const isVictory = winner === 'player1'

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
            {isVictory ? (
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
            <motion.button
              className="btn btn-restart"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.96 }}
              onClick={onRestart}
            >
              Jogar Novamente
            </motion.button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}
