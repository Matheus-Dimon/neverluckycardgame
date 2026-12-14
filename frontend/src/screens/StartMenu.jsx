import React, { useContext } from 'react'
import { motion } from 'framer-motion'
import { GameContext } from '../context/GameContext'
import { useLanguage } from '../context/LanguageContext'
import AmbientFX from '../components/AmbientFX'
import '../styles/styles.css'
import '../styles/board-fx.css'
import '../styles/ui-fx.css'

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

const StartMenu = ({ username, onLogout }) => {
  const { dispatch } = useContext(GameContext)
  const { t } = useLanguage()

  return (
    <div className="start-menu-container nl-menu">
      <AmbientFX />

      <div className="account-bar">
        {username && <span>👤 {username}</span>}
        <button type="button" className="leave-button" onClick={onLogout}>{t('menu.logout')}</button>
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
            <span className="faction-crest-icon">☀</span>
            <span className="faction-crest-name">Luz</span>
          </motion.div>
          <span className="faction-vs">VS</span>
          <motion.div className="faction-crest crest-trevas" variants={fromRight}>
            <span className="faction-crest-icon">☽</span>
            <span className="faction-crest-name">Trevas</span>
          </motion.div>
        </motion.div>

        <motion.button
          className="start-menu-button btn-play"
          variants={rise}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => dispatch({ type: 'GO_TO_PASSIVE_SKILLS' })}
        >
          ⚔ &nbsp; Iniciar Duelo
        </motion.button>

        <motion.button
          className="start-menu-button challenge-button"
          variants={rise}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => dispatch({ type: 'GO_TO_CHALLENGE' })}
        >
          🔥 &nbsp; {t('challenge.title')}
        </motion.button>

        <motion.button
          className="start-menu-button friends-button"
          variants={rise}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => dispatch({ type: 'GO_TO_PRESETS' })}
        >
          💾 &nbsp; Decks Salvos
        </motion.button>

        <motion.button
          className="start-menu-button friends-button"
          variants={rise}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => dispatch({ type: 'GO_TO_FRIENDS' })}
        >
          ✦ &nbsp; Amigos
        </motion.button>
      </motion.div>

      <span className="start-menu-version">v2.0 &nbsp;·&nbsp; Anti-RNG</span>
    </div>
  )
}

export default StartMenu
