import React from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { useLanguage } from '../context/LanguageContext'
import Card from './Card'

// Estado de combate da unidade no turno do dono (define a aura em cards.css):
// 'ready' pode atacar · 'attacked' já atacou · 'summoned' invocada neste turno.
// Fora do turno do dono não há aura.
function getCombatState(card, isOwnerTurn, turnCount) {
  if (!isOwnerTurn) return null
  if (card.canAttack) return 'ready'
  // O backend (multiplayer) não envia hasAttacked: sem poder atacar, só está
  // "invocada" quem entrou neste turno e não tem Investida.
  const summonedNow = card.turnPlayed === turnCount && !card.effects?.some(e => e.effect === 'CHARGE')
  return card.hasAttacked || !summonedNow ? 'attacked' : 'summoned'
}

// choosingTarget: o próximo clique escolhe o alvo de um poder ou de uma cura
export default function BattlefieldLane({ cards = [], laneType, playerKey, onCardClick, selectedCardId = null, selectedOwner = null, isOwnerTurn = false, turnCount, choosingTarget = false }) {
  const { t } = useLanguage()
  const calm = useReducedMotion()

  const laneVariants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: 0.1
      }
    }
  }

  const cardVariants = {
    // A card that does not come from the hand drops in, speeding up, and lands (useBoardFX: land)
    hidden: calm ? { opacity: 0 } : { opacity: 0, y: -26, scale: 1.18 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      rotate: 0,
      transition: {
        duration: 0.26,
        ease: [0.55, 0, 0.8, 0.45],
        opacity: { duration: 0.12 }
      }
    },
    // The death (useBoardFX marks the card .is-petrifying): it cracks with a tremor, stands as
    // stone for a moment, and only then breaks and sinks out of the field
    exit: calm ? {
      opacity: 0,
      transition: { duration: 0.6, delay: 0.5 }
    } : {
      x: [0, -3, 3, -2, 2, 0, 0, 0],
      y: [0, 0, 0, 0, 0, 0, 3, 22],
      scale: [1, 1, 1, 1, 1, 1, 0.98, 0.88],
      rotate: [0, 0, 0, 0, 0, 0, -2, 6], // it topples as it breaks
      opacity: [1, 1, 1, 1, 1, 1, 1, 0],
      transition: {
        duration: 1.1,
        times: [0, 0.06, 0.12, 0.18, 0.24, 0.3, 0.5, 1],
        ease: "easeIn"
      }
    }
  }

  return (
    <div className={`lane lane-${laneType}`} data-lane={laneType} data-player={playerKey}>
      <div className="lane-header">{t(`lanes.${laneType}`)}</div>
      <motion.div className="lane-cards" style={{ '--n': Math.max(cards.length, 1) }} variants={laneVariants} initial="hidden" animate="visible">
        <AnimatePresence>
          {cards.map(c => {
            const selected = selectedCardId === c.id
            const isTargetable = selectedCardId && selectedOwner && selectedOwner !== playerKey
            const combatState = getCombatState(c, isOwnerTurn, turnCount)
            const actsOnClick = choosingTarget || (playerKey === 'player1' ? combatState === 'ready' : isTargetable)
            return (
              <motion.div
                key={c.id}
                data-card-id={c.id}
                variants={cardVariants}
                layout
                layoutId={c.id}
                exit="exit"
                // The flight from the hand and the row closing up: short and even (LANDING in useBoardFX)
                transition={{ layout: { duration: 0.28, ease: [0.45, 0, 0.35, 1] } }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 1.1 }}
              >
                <Card
                  card={c}
                  isField
                  onClick={() => onCardClick && onCardClick(c)}
                  selected={selected}
                  isTargetable={isTargetable}
                  combatState={combatState}
                  inert={!actsOnClick}
                />
              </motion.div>
            )
          })}
        </AnimatePresence>
      </motion.div>
    </div>
  )
}
