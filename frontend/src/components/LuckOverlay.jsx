import React, { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'framer-motion'
import { useLanguage } from '../context/LanguageContext'
import { sfx } from '../utils/sfx'
import { PixelIcon } from './PixelArt'
import '../styles/story.css'

/** A Story rival trying its luck, right before the power takes effect. */
export default function LuckOverlay({ power, streak, rival }) {
  const { t, tr } = useLanguage()
  const { kind, odds, result } = power.luck

  useEffect(() => { sfx.play('luck') }, [])

  // Outside the board, whose blur would keep even a fixed element within its edges
  return createPortal(
    <motion.div
      className="luck-overlay"
      role="status"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
    >
      <p className="luck-power">{t('story.uses', { name: rival, power: tr(power.name) })}</p>
      {/* Each game of chance moves in its own way (story.css); the drawing is always the power's */}
      <div className={`luck-draw luck-${kind}`}>
        {kind === 'slots'
          ? [0, 1, 2].map(i => <span key={i} style={{ '--i': i }}><PixelIcon art={power.art} /></span>)
          : <PixelIcon art={power.art} />}
      </div>
      <p className="luck-odds">{tr(odds)}</p>
      <div className="luck-result">
        <strong>{tr(result)}</strong>
        {streak > 1 && <span>{t('story.streak', { count: streak })}</span>}
      </div>
    </motion.div>,
    document.body
  )
}
