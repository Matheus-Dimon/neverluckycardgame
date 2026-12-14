import React from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'framer-motion'
import { useLanguage } from '../context/LanguageContext'
import Die from './Die'
import '../styles/turn.css'
import '../styles/story.css'

// What each game of chance looks like. face: what comes out, always the best there is.
const DRAWS = {
  coin: (face) => <div className="luck-coin"><span>{face}</span></div>,
  die: (face) => <Die value={face} />,
  slots: (face) => (
    <div className="luck-slots">
      {[0, 1, 2].map(i => <span key={i} style={{ '--i': i }}><b>{face}</b></span>)}
    </div>
  ),
  wheel: (face) => <div className="luck-wheel"><i /><span>{face}</span></div>,
  card: (face) => <div className="luck-card"><span>{face}</span></div>,
  ticket: (face) => <div className="luck-ticket"><span>{face}</span></div>,
}

/** A Story rival trying its luck, right before the power takes effect. */
export default function LuckOverlay({ power, streak, rival }) {
  const { t } = useLanguage()
  const { kind, odds, result, face } = power.luck

  // Outside the board, whose blur would keep even a fixed element within its edges
  return createPortal(
    <motion.div
      className="luck-overlay"
      role="status"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
    >
      <p className="luck-power">{power.icon} {t('story.uses', { name: rival, power: power.name })}</p>
      {DRAWS[kind](face)}
      <p className="luck-odds">{odds}</p>
      <div className="luck-result">
        <strong>{result}</strong>
        {streak > 1 && <span>{t('story.streak', { count: streak })}</span>}
      </div>
    </motion.div>,
    document.body
  )
}
