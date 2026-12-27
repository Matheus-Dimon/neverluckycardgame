import React, { useEffect, useRef } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { useLanguage } from '../context/LanguageContext'
import { combatState, readLane } from '../utils/combatState.js'
import { holograms } from '../holograms/index.js'
import Card from './Card'
import { cueOf } from '../choreography/cues/index.js'

const ENTRY = cueOf('entry.land').params
const DEATH = cueOf('death.stone')

// choosingTarget: o próximo clique escolhe o alvo de um poder ou de uma cura
export default function BattlefieldLane({ cards = [], laneType, playerKey, onCardClick, selectedCardId = null, selectedOwner = null, isOwnerTurn = false, turnCount, choosingTarget = false }) {
  const { t } = useLanguage()
  const calm = useReducedMotion()

  // O que cada unidade ainda pode fazer (utils/combatState.js): decide a aura da carta e, por
  // data-spent, se a figura 3D fica de pé ou de joelhos (quem já atacou e quem
  // acabou de entrar em campo, até poder atacar)
  const seen = useRef(null)
  const units = readLane(cards, seen.current, { turnCount, mine: playerKey === 'player1' })
  seen.current = units
  const spent = cards.filter(c => units.get(c.id).kneels).map(c => c.id).join()
  // Sem movimento em repouso (aparelho fraco), as figuras só olham a mesa de vez em quando: avisa na hora
  useEffect(() => { holograms.stir() }, [spent])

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
        duration: ENTRY.landing / 1000,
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
        duration: DEATH.totalMs / 1000,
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
            const unit = units.get(c.id), aura = combatState(unit, isOwnerTurn)
            const actsOnClick = choosingTarget || (playerKey === 'player1' ? aura === 'ready' : isTargetable)
            return (
              <motion.div
                key={c.id}
                data-card-id={c.id}
                data-spent={unit.kneels || undefined}
                variants={cardVariants}
                layout
                layoutId={c.id}
                exit="exit"
                // The flight from the hand and the row closing up: short and even (LANDING in useBoardFX)
                transition={{ layout: { duration: ENTRY.flight / 1000, ease: [0.45, 0, 0.35, 1] } }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 1.1 }}
              >
                <Card
                  card={c}
                  isField
                  onClick={() => onCardClick && onCardClick(c)}
                  selected={selected}
                  isTargetable={isTargetable}
                  combatState={aura}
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
