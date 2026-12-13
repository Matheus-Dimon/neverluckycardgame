import React, { useContext, useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { GameContext } from '../context/GameContext'
import DeckSetup from '../components/DeckSetup'
import HeroPowerSetup from '../components/HeroPowerSetup'
import PassiveSkillsSetup from '../components/PassiveSkillsSetup'
import WaitingOpponent, { isMySetupDone } from '../components/WaitingOpponent'
import ErrorBoundary from '../components/ErrorBoundary'
import GlobalErrorCatcher from '../components/GlobalErrorCatcher'
import BackgroundMusic from '../components/BackgroundMusic'
import CombatFXCanvas from '../components/CombatFX'
import StartMenu from './StartMenu'
import FriendsPage from './FriendsPage'
import LoadoutChoice from './LoadoutChoice'
import PresetsPage from './PresetsPage'
import Board from '../components/Board'

function InnerApp({ tutorialMode, onLogout }) {
  const context = useContext(GameContext)
  if (!context) {
    return <div>Loading...</div>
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

  let screen
  let key
  switch (inSetup && isMySetupDone(state) ? 'WAITING' : choosingLoadout ? 'LOADOUT' : state.gamePhase) {
    case 'START_MENU':
      screen = <StartMenu />
      key = 'START_MENU'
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
    default:
      // All in-game sub-phases share one key so the Board never remounts mid-match.
      screen = <Board onLogout={onLogout} />
      key = 'BOARD'
      break
  }

  return (
    <>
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
      <BackgroundMusic />
    </>
  )
}

export default function AppScreen({ tutorialMode, onLogout }) {
  return (
    <ErrorBoundary>
      <InnerApp tutorialMode={tutorialMode} onLogout={onLogout} />
      <CombatFXCanvas />
      <GlobalErrorCatcher />
    </ErrorBoundary>
  )
}
