import React, { useContext } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import Card from './Card'
import { GameContext } from '../context/GameContext.jsx'
import { healPower } from '../utils/constants.js'

export default function Hand({ cards = [], onPlayCard, playerMana, aimingId = null }) {
  const { state } = useContext(GameContext)
  const { tutorialMode, tutorialStep } = state
  const calm = useReducedMotion()

  const containerVariants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: 0.1
      }
    }
  }

  // Drawn: it comes from the deck side in an arc, turning face up. Played: it rises and is gone
  // (a unit flies on to the field with the same layoutId, BattlefieldLane)
  const cardVariants = calm ? {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { duration: 0.25 } },
    exit: { opacity: 0, transition: { duration: 0.2 } }
  } : {
    hidden: {
      x: 150,
      y: 34,
      rotate: 9,
      rotateY: 80,
      scale: 0.86,
      opacity: 0,
      transformOrigin: 'center'
    },
    visible: {
      x: 0,
      y: [34, -16, 0],
      rotate: 0,
      rotateY: 0,
      scale: 1,
      opacity: 1,
      transition: {
        duration: 0.42,
        ease: [0.2, 0.75, 0.25, 1],
        y: { duration: 0.42, times: [0, 0.6, 1], ease: 'easeOut' }
      }
    },
    exit: {
      y: -70,
      scale: 1.14,
      opacity: 0,
      transition: { duration: 0.32, ease: [0.3, 0, 0.6, 1] }
    }
  }

  // Check if card is enabled during tutorial
  const isCardEnabled = (index) => {
    if (!tutorialMode) return true

    // Allow all cards during tutorial
    return true
  }

  const handleCardClick = (card, index) => {
    if (!isCardEnabled(index)) return
    onPlayCard && onPlayCard(card)
  }

  return (
    <motion.div className="hand" style={{ '--n': Math.max(cards.length, 1) }} variants={containerVariants} initial="hidden" animate="visible">
      <AnimatePresence>
        {cards.map((c, index) => (
          <motion.div
            key={c.id}
            data-card-id={`tutorial-card-${index}`}
            variants={cardVariants}
            layout
            layoutId={c.id}
            exit="exit"
            initial="hidden"
            animate="visible"
            whileHover={isCardEnabled(index) ? { y: -10 } : {}}
            style={{
              opacity: isCardEnabled(index) ? 1 : 0.3,
              pointerEvents: isCardEnabled(index) ? 'auto' : 'none',
              filter: isCardEnabled(index) ? 'none' : 'grayscale(100%)'
            }}
          >
            <Card
              card={c}
              healBonus={healPower(state.player1)}
              selected={c.id === aimingId}
              onClick={() => handleCardClick(c, index)}
              playable={playerMana >= c.mana && isCardEnabled(index)}
              inert={state.turn !== 1 || playerMana < c.mana}
            />
          </motion.div>
        ))}
      </AnimatePresence>
    </motion.div>
  )
}
