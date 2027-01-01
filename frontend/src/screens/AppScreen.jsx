import React, { Suspense, lazy, useContext, useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { GameContext } from '../context/GameContext'
import { useLanguage } from '../context/LanguageContext'
import HeroSetup from '../components/HeroSetup'
import TalentSetup from '../components/TalentSetup'
import DeckSetup from '../components/DeckSetup'
import HeroPowerSetup from '../components/HeroPowerSetup'
import LookSetup from '../components/LookSetup'
import PassiveSkillsSetup from '../components/PassiveSkillsSetup'
import WaitingOpponent, { isMySetupDone } from '../components/WaitingOpponent'
import ErrorBoundary from '../components/ErrorBoundary'
import GlobalErrorCatcher from '../components/GlobalErrorCatcher'
import UpdateGate from '../components/UpdateGate'
import LanguageButton from '../components/LanguageButton'
import { MusicProvider, SoundToggle } from '../components/BackgroundMusic'
import StartMenu from './StartMenu'
import ChallengePage from './ChallengePage'
import RoguePage from './RoguePage'
import FriendsPage from './FriendsPage'
import RankedPage from './RankedPage'
import RankingPage from './RankingPage'
import AccountPage from './AccountPage'
import SeasonPage from './SeasonPage'
import AdminOrdersPage from './AdminOrdersPage'
import LoadoutChoice from './LoadoutChoice'
import PresetsPage from './PresetsPage'
import TurnChoice from './TurnChoice'

/*
 * Loaded when first opened: the board, the shop, the Story, the turn's result, and the canvas of the
 * effects (PixiJS). The menus, the login and the setup screens no longer pay for them.
 */
const Board = lazy(() => import('../components/Board'))
const ShopPage = lazy(() => import('./ShopPage'))
const StoryPage = lazy(() => import('./StoryPage'))
const TurnResult = lazy(() => import('./TurnResult'))
const ImmersiveTutorial = lazy(() => import('../components/ImmersiveTutorial'))
const CombatFXCanvas = lazy(() => import('../components/CombatFX'))
// The match, and the screens right before it, on which what draws it gets ready: the battlefield engine or,
// on the field of the cards, the canvas of the effects. Beyond them only the shop's previews have that canvas
const MATCH_SCREENS = new Set(['BOARD', 'TURN_CHOICE', 'TURN_RESULT'])
import { dismissEngine, readyEngine, useEngineField } from '../components/EngineField'
import { useSurrender } from '../components/SurrenderButton'
import { useBackHandler } from '../native/backButton'
import { pendingOrder } from '../utils/pendingOrder'

// The steps before an online match starts: leaving one of them gives the match up. Not here: DECK_LOOK, the end of the
// editing of a saved deck, which no match follows (its preview has the graphics card to itself)
const SETUP_STEPS = ['LOADOUT', 'WAITING', 'HERO', 'TALENTS', 'PASSIVE_SKILLS', 'SETUP', 'HERO_POWER_OPTIONS', 'TURN_CHOICE', 'TURN_RESULT']

function InnerApp({ tutorialMode, currentUser, onLogout, onRenamed, startAt, onPortal }) {
  const context = useContext(GameContext)
  const { t } = useLanguage()
  if (!context) {
    return <div>{t('common.loading')}</div>
  }
  const { state, dispatch } = context

  // Back in the game with a Pix still waiting (Android may have closed the app while the bank's
  // app was open): the shop reopens it and asks the server whether it was paid.
  useEffect(() => {
    if (!tutorialMode && state.gamePhase === 'START_MENU' && pendingOrder.get()) dispatch({ type: 'GO_TO_SHOP' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Opened from the portal's My account: the account screen first, the menu after it
  useEffect(() => {
    if (!tutorialMode && startAt === 'ACCOUNT' && state.gamePhase === 'START_MENU') dispatch({ type: 'GO_TO_ACCOUNT' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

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
          // Talents are only chosen while a saved deck is edited
          : inSetup && state.presetEdit && !state.talentsChosen ? 'TALENTS'
            : state.gamePhase

  let screen
  let key
  switch (current) {
    case 'START_MENU':
      screen = <StartMenu username={currentUser?.username} onLogout={onLogout} onPortal={onPortal} />
      key = 'START_MENU'
      break
    case 'CHALLENGE':
      screen = <ChallengePage />
      key = 'CHALLENGE'
      break
    case 'ROGUE':
      screen = <RoguePage />
      key = 'ROGUE'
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
      screen = <ShopPage onRenamed={onRenamed} />
      key = 'SHOP'
      break
    case 'SEASON':
      screen = <SeasonPage />
      key = 'SEASON'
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
    case 'TALENTS':
      screen = <TalentSetup />
      key = 'TALENTS'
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
    case 'DECK_LOOK':
      screen = <LookSetup />
      key = 'DECK_LOOK'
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

  // Android's back button: a match (and an online match being set up) only ends after the same
  // confirmation the surrender button asks; the main menu lets it close the app.
  const surrender = useSurrender()
  useBackHandler(() => {
    if (current === 'START_MENU') return false
    if (state.tutorialGuide) {
      if (window.confirm(t('native.leaveTutorial'))) dispatch({ type: 'GO_TO_START_MENU' })
      return true
    }
    if (tutorialMode || state.tutorialMode) {
      if (window.confirm(t('native.leaveTutorial'))) onLogout()
      return true
    }
    if (key === 'BOARD') {
      if (state.gameOver) dispatch({ type: 'RESTART_GAME' })
      else surrender()
      return true
    }
    if (state.isMultiplayer && SETUP_STEPS.includes(current)) {
      surrender()
      return true
    }
    if (state.presetEdit) dispatch({ type: 'GO_TO_PRESETS' })
    else if (state.challenge && SETUP_STEPS.includes(current)) dispatch({ type: 'GO_TO_CHALLENGE' })
    else dispatch({ type: 'GO_TO_START_MENU' })
    return true
  })

  const engine = useEngineField(), toMatch = MATCH_SCREENS.has(key)
  const setsUp = SETUP_STEPS.includes(key)
  useEffect(() => {
    if (!engine.on || !(toMatch || setsUp)) dismissEngine()
    else if (key !== 'BOARD') readyEngine(toMatch) // (on the board, the field asks for it by itself)
  }, [toMatch, setsUp, key, engine.on])

  return (
    <MusicProvider inBattle={key === 'BOARD'}>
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
          <Suspense fallback={null}>{screen}</Suspense>
        </motion.div>
      </AnimatePresence>
      {(key === 'SHOP' || (toMatch && !engine.on)) && <Suspense fallback={null}><CombatFXCanvas /></Suspense>}
      {/* Over the board and, afterwards, over the setup screens */}
      {state.tutorialGuide && <Suspense fallback={null}><ImmersiveTutorial onLeave={() => dispatch({ type: 'GO_TO_START_MENU' })} /></Suspense>}
      {state.tutorialSetup && <LanguageButton className="corner-top" />}
      {/* Never over a match, a deck being edited, a tutorial or a payment */}
      <UpdateGate free={!tutorialMode && !state.tutorialMode && !toMatch && !state.isMultiplayer && !state.presetEdit && key !== 'SHOP'} />
      {/* The board has its own, among its other buttons */}
      {key !== 'BOARD' && <SoundToggle className="corner-sound" />}
    </MusicProvider>
  )
}

export default function AppScreen({ tutorialMode, currentUser, onLogout, onRenamed, startAt = null, onPortal = null }) {
  return (
    <ErrorBoundary>
      <InnerApp tutorialMode={tutorialMode} currentUser={currentUser} onLogout={onLogout} onRenamed={onRenamed} startAt={startAt} onPortal={onPortal} />
      <GlobalErrorCatcher />
    </ErrorBoundary>
  )
}
