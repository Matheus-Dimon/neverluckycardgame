import React, { useContext, useEffect } from 'react'
import { motion } from 'framer-motion'
import { GameContext } from '../context/GameContext'
import { useLanguage } from '../context/LanguageContext'
import AmbientFX from '../components/AmbientFX'
import Icon from '../components/icons'
import LanguageButton from '../components/LanguageButton'
import CommunityLinks from '../components/CommunityLinks'
import LegalLinks from '../components/LegalLinks'
import { openLegal } from '../native/platform'
import AdBanner from '../components/AdBanner'
import { monetization, useMonetization } from '../utils/monetization'
import { analytics } from '../utils/analytics'
import { TUTORIAL_DONE_KEY } from '../utils/tutorialChapters'
import '../styles/board.css'

const container = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.12, delayChildren: 0.08 } },
}
const rise = {
  hidden: { opacity: 0, y: 26 },
  visible: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 200, damping: 22 } },
}

const MODES = [
  { action: 'GO_TO_STORY', icon: 'book', label: 'story.title' },
  { action: 'GO_TO_CHALLENGE', icon: 'skull', label: 'challenge.title' },
  { action: 'GO_TO_ROGUE', icon: 'gate', label: 'rogue.title' },
  { action: 'GO_TO_RANKED', icon: 'medal', label: 'ranked.title' },
  { action: 'GO_TO_FRIENDS', icon: 'chain', label: 'menu.friends' },
  { action: 'GO_TO_PRESETS', icon: 'chest', label: 'menu.decks' },
  { action: 'GO_TO_RANKING', icon: 'crown', label: 'leaderboard.title' },
  { action: 'GO_TO_SHOP', icon: 'coins', label: 'shop.menu' },
]

const StartMenu = ({ username, onLogout, onPortal = null }) => {
  const { dispatch } = useContext(GameContext)
  const { t } = useLanguage()
  const { me } = useMonetization()

  useEffect(() => { monetization.load() }, [])
  // Until it is done on this device, the tutorial's button stands out
  const tutorialDone = (() => { try { return !!localStorage.getItem(TUTORIAL_DONE_KEY) } catch { return true } })()
  const startTutorial = () => {
    analytics.track('tutorial_started')
    dispatch({ type: 'START_TUTORIAL_GUIDE' })
  }

  // The pass appears in the menu only while a season runs (the server says so)
  const modes = me?.seasonRunning
    ? [...MODES.slice(0, -1), { action: 'GO_TO_SEASON', icon: 'flag', label: 'season.menu' }, MODES[MODES.length - 1]]
    : MODES

  return (
    <div className="start-menu-container">
      <AmbientFX />

      <div className="account-bar">
        {username && <span><Icon name="helm" /> {username}</span>}
        <LanguageButton />
        {/* The site's portal (news, roadmap, poll); an installed app has none */}
        {onPortal && <button type="button" className="btn btn-small" onClick={onPortal}>{t('portal.nav.portal')}</button>}
        {username && (
          <button type="button" className="btn btn-small" onClick={() => dispatch({ type: 'GO_TO_ACCOUNT' })}>
            {t('account.menu')}
          </button>
        )}
        <button type="button" className="btn btn-small" data-sfx="back" onClick={onLogout}>{t('menu.logout')}</button>
      </div>

      <motion.div className="start-menu" variants={container} initial="hidden" animate="visible">
        <motion.div className="start-menu-logo" variants={rise}>
          <span className="luz-half">Never</span>
          <span className="trevas-half">Lucky</span>
        </motion.div>
        <motion.p className="start-menu-tagline" variants={rise}>
          {t('menu.tagline')}
        </motion.p>

        <motion.button
          className="btn btn-grand"
          variants={rise}
          onClick={() => dispatch({ type: 'GO_TO_PASSIVE_SKILLS' })}
        >
          <Icon name="swords" /> {t('menu.duel')}
        </motion.button>

        <motion.button
          type="button"
          className={`btn start-menu-tutorial ${tutorialDone ? '' : 'is-new'}`}
          variants={rise}
          onClick={startTutorial}
        >
          <Icon name="book" /> {t('menu.tutorial')}
        </motion.button>

        <motion.div className="start-menu-modes" variants={rise}>
          {modes.map(({ action, icon, label }) => (
            <button
              type="button"
              key={action}
              className="btn"
              onClick={() => dispatch({ type: action })}
            >
              <Icon name={icon} /> {t(label)}
            </button>
          ))}
        </motion.div>
      </motion.div>

      <CommunityLinks />
      <LegalLinks onOpen={openLegal} />
      <AdBanner placement="menu" />
      <span className="start-menu-version">v{__APP_VERSION__} &nbsp;·&nbsp; Anti-RNG</span>
    </div>
  )
}

export default StartMenu
