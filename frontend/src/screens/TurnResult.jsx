import React, { useContext, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { GameContext } from '../context/GameContext'
import { useLanguage } from '../context/LanguageContext'
import { combatFX } from '../components/CombatFX'
import Die from '../components/Die'
import logo from '../images/background.jpg'
import { opponentName } from '../utils/helpers'
import '../styles/turn.css'

const ROLL_MS = 2600
const RESULT_MS = 4000

/** Who plays first, after the dice if both wanted the same. A tap skips to the next part. */
export default function TurnResult() {
  const { state, dispatch } = useContext(GameContext)
  const { t } = useLanguage()
  // Kept: the match clears it while this screen is still fading out
  const [{ playsFirst, dice }] = useState(state.turnDecision)
  const [rolling, setRolling] = useState(!!dice)
  const name = opponentName(state) || t('gameUI.enemy')
  const wonDice = dice && dice.mine > dice.theirs
  const lost = dice && !wonDice

  const next = () => rolling ? setRolling(false) : dispatch({ type: 'START_FIRST_TURN' })

  useEffect(() => {
    if (!rolling) combatFX.screenFlash(lost ? 0x5a0d12 : 0x2fd27a, 0.45, 0.9)
    const timer = setTimeout(next, rolling ? ROLL_MS : RESULT_MS)
    return () => clearTimeout(timer)
  }, [rolling])

  if (rolling) {
    // Whoever wins the dice gets what both wanted
    const bothWantedFirst = playsFirst === wonDice
    return (
      <div className="turn-page turn-result" onClick={next}>
        <h2 className="turn-rolling">{t(bothWantedFirst ? 'turn.bothFirst' : 'turn.bothSecond')}</h2>
        <div className="turn-dice">
          <div><Die value={dice.mine} /><span>{t('turn.you')}</span></div>
          <div><Die value={dice.theirs} /><span>{name}</span></div>
        </div>
        <p className="turn-detail">{t('turn.diceDecide')}</p>
      </div>
    )
  }

  return (
    <div className="turn-page turn-result" onClick={next}>
      {lost && (
        <motion.figure
          className="neverlucky"
          initial={{ opacity: 0, scale: 1.7, rotate: -5 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 17 }}
        >
          <img src={logo} alt="Never Lucky" />
          <figcaption>NEVERLUCKY</figcaption>
        </motion.figure>
      )}
      <motion.h1
        className={lost ? 'turn-order' : 'turn-order turn-order-aura'}
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', stiffness: 160, damping: 14, delay: lost ? 0.35 : 0.1 }}
      >
        {t(playsFirst ? 'turn.playsFirst' : 'turn.playsSecond')}
      </motion.h1>
      <p className="turn-detail">
        {dice
          ? `🎲 ${t('turn.diceResult', { mine: dice.mine, theirs: dice.theirs, name })}`
          : t('turn.noDice', { name })}
      </p>
    </div>
  )
}
