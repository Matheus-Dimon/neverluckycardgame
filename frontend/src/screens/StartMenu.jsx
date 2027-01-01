import React, { useCallback, useContext, useEffect, useRef, useState } from 'react'
import { GameContext } from '../context/GameContext'
import { useLanguage } from '../context/LanguageContext'
import AmbientFX from '../components/AmbientFX'
import Crest from '../components/Crest'
import Icon from '../components/icons'
import CommunityLinks from '../components/CommunityLinks'
import LegalLinks from '../components/LegalLinks'
import { forgetWelcome, welcome } from '../audio/welcome.js'
import Masonry from '../menu/Masonry'
import { TEXEL } from '../menu/stonework.js'
import MenuHeroes from '../menu/MenuHeroes'
import NewsBanner from '../menu/NewsBanner'
import { Banner, Brazier, Cobweb, Lantern } from '../menu/Furnishings'
import Slab from '../menu/Slab'
import { openLegal } from '../native/platform'
import { monetization, useMonetization } from '../utils/monetization'
import { analytics } from '../utils/analytics'
import { TUTORIAL_DONE_KEY } from '../utils/tutorialChapters'
import lettering from '../images/brand/letreiro.webp'
import '../styles/board.css' // (the embers)
import '../styles/menu.css'

/*
 * The main menu, after the login: a dungeon with two open bars, the modes at the left and the account at the
 * right, and between them the hall where the three heroes wait, with the news at their feet. The walls are
 * painted by code (menu/stonework.js), the heroes are those of the field (menu/MenuHeroes.jsx), and each button
 * is a slab of black stone with fire in its cracks (menu/Slab.jsx). Either bar folds to its icons, and stays
 * as it was left on this device; on a phone they come one under the other, below the hall.
 */
const GREAT = [
  { action: 'GO_TO_RANKED', icon: 'medal', label: 'ranked.title', text: 'menu.about.ranked' },
  { action: 'GO_TO_STORY', icon: 'book', label: 'story.title', text: 'menu.about.story' },
]
const OTHERS = [
  { action: 'GO_TO_PASSIVE_SKILLS', icon: 'swords', label: 'menu.duel' },
  { action: 'GO_TO_ROGUE', icon: 'gate', label: 'rogue.title' },
  { action: 'GO_TO_CHALLENGE', icon: 'skull', label: 'challenge.title' },
  { action: 'GO_TO_FRIENDS', icon: 'chain', label: 'menu.friends' },
  { action: 'GO_TO_PRESETS', icon: 'chest', label: 'menu.decks' },
  { action: 'GO_TO_RANKING', icon: 'crown', label: 'leaderboard.title' },
  { action: 'GO_TO_SHOP', icon: 'coins', label: 'shop.menu' },
]
const SEASON = { action: 'GO_TO_SEASON', icon: 'flag', label: 'season.menu' }

const BARS_KEY = 'neverlucky.menuBars'
const savedBars = () => { try { return { modes: false, account: false, ...JSON.parse(localStorage.getItem(BARS_KEY)) } } catch { return { modes: false, account: false } } }

/* The wall behind everything: a fire near each side */
const wallScene = (width, height) => ({ seed: 3, torches: [{ x: width * 0.05, y: Math.min(130, height * 0.3) }, { x: width * 0.95, y: Math.min(130, height * 0.3) }] })

const StartMenu = ({ username, onLogout, onPortal = null }) => {
  const { dispatch } = useContext(GameContext)
  const { t, tr, language, switchLanguage } = useLanguage()
  const { me } = useMonetization()
  const [folded, setFolded] = useState(savedBars)
  const heroes = useRef(null)

  useEffect(() => { monetization.load() }, [])
  // The voice is that of the language the menu opened in: changing it says nothing again
  useEffect(() => welcome(language), [])

  const fold = (bar) => {
    const next = { ...folded, [bar]: !folded[bar] }
    setFolded(next)
    try { localStorage.setItem(BARS_KEY, JSON.stringify(next)) } catch { /* private mode: for this visit */ }
  }

  // Until it is done on this device, the tutorial comes first and burns brighter
  const tutorialDone = (() => { try { return !!localStorage.getItem(TUTORIAL_DONE_KEY) } catch { return true } })()
  const startTutorial = () => {
    analytics.track('tutorial_started')
    dispatch({ type: 'START_TUTORIAL_GUIDE' })
  }
  const tutorial = <Slab key="tutorial" icon="candle" title={t('menu.tutorial')} n={3} className={tutorialDone ? '' : 'is-new'} onClick={startTutorial} />

  // The pass appears in the menu only while a season runs (the server says so)
  const others = me?.seasonRunning ? [...OTHERS.slice(0, -1), SEASON, OTHERS[OTHERS.length - 1]] : OTHERS

  /* The hall: its arch as wide as the stage, its floor where the heroes stand */
  const hallScene = useCallback((width, height) => {
    const room = (heroes.current?.offsetHeight || 0) / TEXEL * (width / ((heroes.current?.offsetWidth || width * TEXEL) / TEXEL)), half = Math.min(width * 0.45, width / 2 - 17)
    const floor = Math.round(room * 0.74)
    return { seed: 8, torches: [{ x: width * 0.07, y: floor * 0.8 }, { x: width * 0.93, y: floor * 0.8 }], arch: { x: width / 2, top: 17, half, spring: 17 + Math.min(half * 0.62, floor * 0.6) }, floor }
  }, [])

  const [nextLanguage, languageName] = language === 'pt' ? ['en', 'English'] : ['pt', 'Português']
  const bar = (which, side, name, children) => (
    <div className={`menu-bar is-${side}`}>
      <button type="button" className="menu-fold" aria-expanded={!folded[which]} aria-label={t(folded[which] ? 'menu.unfold' : 'menu.fold', { bar: name })} onClick={() => fold(which)}>
        <Icon name={(side === 'left') === folded[which] ? 'next' : 'back'} />
      </button>
      <h2>{name}</h2>
      {children}
    </div>
  )

  return (
    <div className={`start-menu-container menu ${folded.modes ? 'is-modes-folded' : ''} ${folded.account ? 'is-account-folded' : ''}`}>
      <Masonry name="wall" sceneOf={wallScene} className="menu-wall" />

      <header className="menu-lintel">
        <div className="menu-name">
          <h1><img src={lettering} width="760" height="202" alt="NeverLucky" draggable="false" /></h1>
          <p>{t('menu.tagline')}</p>
        </div>
      </header>

      <nav className="menu-modes" aria-label={t('menu.modes')}>
        {bar('modes', 'left', t('menu.modes'), (
          <>
            {!tutorialDone && tutorial}
            <div className="menu-great">
              {GREAT.map(({ action, icon, label, text }, n) => (
                <Slab key={action} grand icon={icon} title={t(label)} text={t(text)} n={n} onClick={() => dispatch({ type: action })} />
              ))}
            </div>
            <div className="menu-others">
              {others.map(({ action, icon, label }, n) => (
                <Slab key={action} icon={icon} title={t(label)} n={n + 2} onClick={() => dispatch({ type: action })} />
              ))}
              {tutorialDone && tutorial}
            </div>
          </>
        ))}
      </nav>

      <main className="menu-hall">
        <Masonry name="hall" sceneOf={hallScene} className="menu-vault" />
        <Cobweb /><Cobweb right />
        <Banner /><Banner right />
        <Lantern /><Lantern right />
        <MenuHeroes ref={heroes} label={t('menu.heroes')} t={t} tr={tr} onDecks={() => dispatch({ type: 'GO_TO_PRESETS' })} onShop={() => dispatch({ type: 'GO_TO_SHOP' })} />
        <Brazier /><Brazier right />
        <AmbientFX className="menu-embers" />
        <NewsBanner />
      </main>

      <aside className="menu-account" aria-label={t('menu.account')}>
        {bar('account', 'right', t('menu.account'), (
          <>
            {username && <p className="menu-player" title={username}><span className="slab-socket"><Icon name="helm" /></span><strong>{username}</strong></p>}
            <div className="menu-doors">
              {username && <Slab icon="quill" title={t('account.menu')} n={1} onClick={() => dispatch({ type: 'GO_TO_ACCOUNT' })} />}
              <Slab icon="mask" title={languageName} lang={nextLanguage} n={4} onClick={() => switchLanguage(nextLanguage)} />
              {/* The site's portal (news, roadmap, poll); an installed app has none */}
              {onPortal && <Slab icon="scroll" title={t('portal.nav.portal')} n={0} onClick={onPortal} />}
              <Slab icon="back" title={t('menu.logout')} n={2} data-sfx="back" onClick={() => { forgetWelcome(); onLogout() }} />
            </div>
            <div className="menu-arms"><Crest size={200} title={t('menu.crest')} /></div>
            <footer>
              <CommunityLinks />
              <LegalLinks onOpen={openLegal} />
              <span className="start-menu-version">v{__APP_VERSION__} · Anti-RNG</span>
            </footer>
          </>
        ))}
      </aside>
    </div>
  )
}

export default StartMenu
