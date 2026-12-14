import React, { useContext } from 'react'
import { motion } from 'framer-motion'
import { GameContext } from '../context/GameContext'
import { useLanguage } from '../context/LanguageContext'
import AmbientFX from '../components/AmbientFX'
import Icon from '../components/icons'
import '../styles/board.css'

const container = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.12, delayChildren: 0.08 } },
}
const rise = {
  hidden: { opacity: 0, y: 26 },
  visible: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 200, damping: 22 } },
}
const fromLeft = {
  hidden: { opacity: 0, x: -44 },
  visible: { opacity: 1, x: 0, transition: { type: 'spring', stiffness: 180, damping: 20 } },
}
const fromRight = {
  hidden: { opacity: 0, x: 44 },
  visible: { opacity: 1, x: 0, transition: { type: 'spring', stiffness: 180, damping: 20 } },
}

const MODES = [
  { action: 'GO_TO_STORY', icon: 'book', label: 'story.title' },
  { action: 'GO_TO_CHALLENGE', icon: 'skull', label: 'challenge.title' },
  { action: 'GO_TO_RANKED', icon: 'medal', label: 'ranked.title' },
  { action: 'GO_TO_FRIENDS', icon: 'chain', label: 'menu.friends' },
  { action: 'GO_TO_PRESETS', icon: 'chest', label: 'menu.decks', className: 'wide' },
]

const StartMenu = ({ username, onLogout }) => {
  const { dispatch } = useContext(GameContext)
  const { t } = useLanguage()

  return (
    <div className="start-menu-container">
      <AmbientFX />

      <div className="account-bar">
        {username && <span><Icon name="helm" /> {username}</span>}
        <button type="button" className="btn btn-small" data-sfx="back" onClick={onLogout}>{t('menu.logout')}</button>
      </div>

      <motion.div className="start-menu" variants={container} initial="hidden" animate="visible">
        <motion.div className="start-menu-logo" variants={rise}>
          <span className="luz-half">Never</span>
          <span className="trevas-half">Lucky</span>
        </motion.div>
        <motion.p className="start-menu-tagline" variants={rise}>
          Zero luck &middot; Pure skill
        </motion.p>

        <motion.div className="start-menu-factions" variants={rise}>
          <motion.div className="faction-crest crest-luz" variants={fromLeft}>
            <Icon name="sun" /> Luz
          </motion.div>
          <span className="faction-vs">VS</span>
          <motion.div className="faction-crest crest-trevas" variants={fromRight}>
            Trevas <Icon name="moon" />
          </motion.div>
        </motion.div>

        <motion.button
          className="btn btn-grand"
          variants={rise}
          onClick={() => dispatch({ type: 'GO_TO_PASSIVE_SKILLS' })}
        >
          <Icon name="swords" /> Iniciar Duelo
        </motion.button>

        <motion.div className="start-menu-modes" variants={rise}>
          {MODES.map(({ action, icon, label, className = '' }) => (
            <button
              type="button"
              key={action}
              className={`btn ${className}`}
              onClick={() => dispatch({ type: action })}
            >
              <Icon name={icon} /> {t(label)}
            </button>
          ))}
        </motion.div>
      </motion.div>

      <span className="start-menu-version">v2.0 &nbsp;·&nbsp; Anti-RNG</span>
    </div>
  )
}

export default StartMenu
