import React, { useContext, useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { GameContext } from '../context/GameContext'
import { useLanguage } from '../context/LanguageContext'
import HeroSetup from '../components/HeroSetup'
import DeckSetup from '../components/DeckSetup'
import HeroPowerSetup from '../components/HeroPowerSetup'
import PassiveSkillsSetup from '../components/PassiveSkillsSetup'
import WaitingOpponent, { isMySetupDone } from '../components/WaitingOpponent'
import ErrorBoundary from '../components/ErrorBoundary'
import GlobalErrorCatcher from '../components/GlobalErrorCatcher'
import { MusicProvider, SoundToggle } from '../components/BackgroundMusic'
import CombatFXCanvas from '../components/CombatFX'
import StartMenu from './StartMenu'
import ChallengePage from './ChallengePage'
import FriendsPage from './FriendsPage'
import StoryPage from './StoryPage'
import RankedPage from './RankedPage'
import RankingPage from './RankingPage'
import AccountPage from './AccountPage'
import ShopPage from './ShopPage'
import AdminOrdersPage from './AdminOrdersPage'
import LoadoutChoice from './LoadoutChoice'
import PresetsPage from './PresetsPage'
import TurnChoice from './TurnChoice'
import TurnResult from './TurnResult'
import Board from '../components/Board'

function InnerApp({ tutorialMode, currentUser, onLogout }) {
  const context = useContext(GameContext)
  const { t } = useLanguage()
  if (!context) {
    return <div>{t('common.loading')}</div>
  }
  const { state, dispatch } = context

  // Start tutorial when component mounts in tutorial mode
  useEffect(() => {
    if (tutorialMode && state.gamePhase === 'START_MENU') {
      dispatch({ type: 'START_TUTORIAL' })
    }
  }, [tutorialMode, state.gamePhase, dispatch])

  const inSetup = ['PASSIVE_SKILLS', 'SETUP', 'HERO_POWER_OPTIONS'].includes(state.gamePhase)
  // Before the first step, the player picks between a saved setup and a new one.
  const choosingLoadout = state.gamePhase === 'PASSIVE_SKILLS' && !state.isNewLoadout && !state.presetEdit
  const heroChosen = state.isMultiplayer ? state[`${state.currentPlayerKey}HeroComplete`] : state.heroChosen

  const current = state.turnDecision ? 'TURN_RESULT'
    : inSetup && isMySetupDone(state) ? 'WAITING'
      : choosingLoadout ? 'LOADOUT'
        : inSetup && !heroChosen ? 'HERO'
          : state.gamePhase

  let screen
  let key
  switch (current) {
    case 'START_MENU':
      screen = <StartMenu username={currentUser?.username} onLogout={onLogout} />
      key = 'START_MENU'
      break
    case 'CHALLENGE':
      screen = <ChallengePage />
      key = 'CHALLENGE'
      break
    case 'STORY':
      screen = <StoryPage />
      key = 'STORY'
      break
    case 'RANKED':
      screen = <RankedPage />
      key = 'RANKED'
      break
    case 'RANKING':
      screen = <RankingPage />
      key = 'RANKING'
      break
    case 'ADMIN_ORDERS':
      screen = <AdminOrdersPage />
      key = 'ADMIN_ORDERS'
      break
    case 'SHOP':
      screen = <ShopPage />
      key = 'SHOP'
      break
    case 'ACCOUNT':
      screen = <AccountPage onDeleted={onLogout} />
      key = 'ACCOUNT'
      break
    case 'FRIENDS':
      screen = <FriendsPage onBack={() => dispatch({ type: 'GO_TO_START_MENU' })} />
      key = 'FRIENDS'
      break
    case 'PRESETS':
      screen = <PresetsPage />
      key = 'PRESETS'
      break
    case 'LOADOUT':
      screen = <LoadoutChoice />
      key = 'LOADOUT'
      break
    case 'WAITING':
      screen = <WaitingOpponent />
      key = 'WAITING'
      break
    case 'HERO':
      screen = <HeroSetup />
      key = 'HERO'
      break
    case 'PASSIVE_SKILLS':
      screen = <PassiveSkillsSetup />
      key = 'PASSIVE_SKILLS'
      break
    case 'SETUP':
      screen = <DeckSetup />
      key = 'SETUP'
      break
    case 'HERO_POWER_OPTIONS':
      screen = <HeroPowerSetup />
      key = 'HERO_POWER_OPTIONS'
      break
    case 'TURN_CHOICE':
      screen = <TurnChoice />
      key = 'TURN_CHOICE'
      break
    case 'TURN_RESULT':
      screen = <TurnResult />
      key = 'TURN_RESULT'
      break
    default:
      // All in-game sub-phases share one key so the Board never remounts mid-match.
      screen = <Board onLogout={onLogout} />
      key = 'BOARD'
      break
  }

  return (
    <MusicProvider>
      {/* Opacity-only crossfade — avoids leaving a transform that would break
          position:fixed overlays (targeting / game-over / combat canvas). */}
      <AnimatePresence mode="wait">
        <motion.div
          key={key}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3, ease: 'easeInOut' }}
        >
          {screen}
        </motion.div>
      </AnimatePresence>
      {/* The board has its own, among its other buttons */}
      {key !== 'BOARD' && <SoundToggle className="corner-sound" />}
    </MusicProvider>
  )
}

export default function AppScreen({ tutorialMode, currentUser, onLogout }) {
  return (
    <ErrorBoundary>
      <InnerApp tutorialMode={tutorialMode} currentUser={currentUser} onLogout={onLogout} />
      <CombatFXCanvas />
      <GlobalErrorCatcher />
    </ErrorBoundary>
  )
}
