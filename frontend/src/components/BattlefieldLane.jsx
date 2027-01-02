import React, { useEffect, useRef } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { useLanguage } from '../context/LanguageContext'
import { combatState, readLane } from '../utils/combatState.js'
import { holograms } from '../holograms/index.js'
import Card from './Card'
import { cueOf } from '../choreography/cues/index.js'
import { deathOf } from '../choreography/causes.js'
import { awayFor } from '../utils/combatAnimation.js'

const ENTRY = cueOf('entry.land').params
const GONE = 0.12 // s: the wrapper's last fade, once the death has played on the card's face

// choosingTarget: o próximo clique escolhe o alvo de um poder ou de uma cura
export default function BattlefieldLane({ cards = [], laneType, playerKey, onCardClick, selectedCardId = null, selectedOwner = null, isOwnerTurn = false, turnCount, choosingTarget = false, healBonus = 0 }) {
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
    // The death plays on the card's face (choreography/ops/death.js); the wrapper only stays for
    // as long as its score lasts (causes.js), then goes
    exit: (id) => {
      const stays = id ? deathOf(id, awayFor(id)).stays / 1000 : 1.1
      return { opacity: 0, transition: { duration: GONE, delay: Math.max(0, stays - GONE) } }
    },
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
                custom={c.id}
                // The flight from the hand and the row closing up: short and even (LANDING in useBoardFX)
                transition={{ layout: { duration: ENTRY.flight / 1000, ease: [0.45, 0, 0.35, 1] } }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 1.1 }}
              >
                <Card
                  card={c}
                  isField
                  healBonus={healBonus}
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
