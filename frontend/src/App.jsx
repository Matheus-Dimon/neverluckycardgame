import React, { Suspense, lazy, useState, useEffect } from 'react';
import { STUDIO } from './studio/flag.js';
import HomePage from './screens/HomePage';
import LoginPage from './screens/LoginPage';
import RegisterPage from './screens/RegisterPage';
import PortalPage from './screens/portal/PortalPage';
import ForgotPasswordPage from './screens/ForgotPasswordPage';
import ResetPasswordPage from './screens/ResetPasswordPage';
import { authAPI } from './utils/api';
import { analytics } from './utils/analytics';
import { cosmetics } from './utils/cosmetics';
import { monetization } from './utils/monetization';
import { pendingOrder } from './utils/pendingOrder';
import { useBackHandler } from './native/backButton';
import { isInstalled, isNativeApp, openLegal } from './native/platform';
import { useLanguage } from './context/LanguageContext';

/*
 * The screens with their own address, so they open from a link (an e-mail, the stores, the
 * footer): the rest of the game lives at "/".
 */
const PATHS = {
  terms: '/terms', privacy: '/privacy', about: '/about', forgot: '/forgot-password', reset: '/reset-password',
  portal: '/portal', news: '/news', roadmap: '/roadmap', download: '/download',
};
// The portal (screens/portal), at "/" for who is not logged in and at its own addresses for anyone.
// An installed app is no shop window: it opens on the login or the game, and these become its home.
const PORTAL = new Set(['home', 'portal', 'news', 'roadmap', 'download']);
const screenOfPath = (path) => {
  const screen = Object.keys(PATHS).find(key => PATHS[key] === path.replace(/\/+$/, '')) || null;
  return screen && PORTAL.has(screen) && isInstalled() ? null : screen;
};

/*
 * The game itself (the menu, the matches, the board) is downloaded only when it opens: the portal and
 * the login pages never pay for it. The sound button of those pages comes apart too.
 */
const loadGame = () => import('./screens/GameRoot');
const GameRoot = lazy(loadGame);
// The long texts (terms, privacy, how to play) too, when one of those pages opens
const LegalPage = lazy(() => import('./screens/LegalPage'));
const AboutPage = lazy(() => import('./screens/AboutPage'));
const SoundToggle = lazy(() => import('./components/BackgroundMusic').then(module => ({ default: module.SoundToggle })));

// A server that is awake answers the session check before this: only a longer wait says why
const WAKING_NOTICE_AFTER_MS = 800;

const App = () => {
  const { t } = useLanguage();
  const [currentScreen, setCurrentScreen] = useState(() => screenOfPath(window.location.pathname) || 'home');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [tutorialMode, setTutorialMode] = useState(false);
  // Null while verifying the stored token; prevents a flash of the login page.
  const [sessionChecked, setSessionChecked] = useState(false);
  // The check is taking long: the server is waking up (Render's free plan sleeps when nobody plays)
  const [waking, setWaking] = useState(false);
  // The server did not answer: the session stays on the device for another try
  const [serverUnreachable, setServerUnreachable] = useState(false);
  const [resetToken] = useState(() => new URLSearchParams(window.location.search).get('token') || '');
  // The screen the game opens on, when the portal sends there (My account); null: the menu
  const [gameStart, setGameStart] = useState(null);

  /** Changes the screen, and the address when the screen has one. */
  const go = (screen) => {
    const path = PATHS[screen] || '/';
    if (window.location.pathname !== path) window.history.pushState({ screen }, '', path);
    setCurrentScreen(screen);
  };

  useEffect(() => {
    // The measured scenario (docs/perf-animacoes.md): straight into a local match, no account, no server
    if (new URLSearchParams(window.location.search).has('perf') || STUDIO) {
      setTutorialMode(true);
      setCurrentScreen('game');
      setSessionChecked(true);
      return;
    }
    analytics.visit();
    analytics.arrival(window.location.search);
    checkSession();

    const onBack = () => setCurrentScreen(screenOfPath(window.location.pathname) || (authAPI.isAuthenticated() ? 'game' : 'home'));
    window.addEventListener('popstate', onBack);
    return () => window.removeEventListener('popstate', onBack);
  }, []);

  /**
   * Verifies the stored JWT with the server. Never trust client-side flags like
   * localStorage.currentUser.loggedIn. Only the server's 401 ends the session (authAPI.verifySession).
   */
  function checkSession() {
    setServerUnreachable(false);
    const notice = setTimeout(() => setWaking(true), WAKING_NOTICE_AFTER_MS);
    authAPI.verifySession().then((user) => {
      if (user) {
        const name = user.nickname || user.username;
        localStorage.setItem('username', name);
        setCurrentUser({ ...user, username: name }); // the name the others see
        setIsLoggedIn(true);
        // A page opened by its address (terms, a password link) stays on screen
        if (!screenOfPath(window.location.pathname)) setCurrentScreen('game');
      }
      setSessionChecked(true);
    }, () => setServerUnreachable(true)).finally(() => {
      clearTimeout(notice);
      setWaking(false);
    });
  }

  // The talents of the account, ready before any setup asks for them (offline: this device's copy)
  // (loaded apart: the talent trees are game data the portal does not need)
  useEffect(() => { if (isLoggedIn) import('./utils/talentSync').then(({ syncTalents }) => syncTalents()).catch(() => {}) }, [isLoggedIn]);

  const handleLoginSuccess = (userData) => {
    setCurrentUser(userData);
    setIsLoggedIn(true);
    go('game');
  };

  const handleLogout = async () => {
    try {
      await authAPI.logout();
    } catch {
      // Logout errors are non-fatal — always clear local state
    }
    cosmetics.forget();
    monetization.forget();
    pendingOrder.clear();
    setCurrentUser(null);
    setIsLoggedIn(false);
    setTutorialMode(false);
    go('home');
  };

  // The portal's ways into the game: playing needs an account, and My account is a screen of the game
  const playFromPortal = () => {
    if (!isLoggedIn) { go('login'); return; }
    setGameStart(null);
    go('game');
  };
  const accountFromPortal = () => {
    setGameStart('ACCOUNT');
    go('game');
  };

  const leavePage = () => go(isLoggedIn ? 'game' : 'home');
  // In the app the terms open in the browser, on the public site, and the form being filled stays
  const openLegalPage = (kind) => (isNativeApp() ? openLegal(kind) : go(kind));

  // Android's back button outside the game: each page returns where its own back button goes,
  // and on the home page it lets the app close. Inside the game, AppScreen answers.
  const inGame = (isLoggedIn || tutorialMode) && currentScreen === 'game';
  useBackHandler(() => {
    const back = { login: 'home', register: 'home', forgot: 'login', reset: 'login', news: 'portal', roadmap: 'portal', download: 'portal' }[currentScreen];
    if (back) go(back);
    else if (['terms', 'privacy', 'about'].includes(currentScreen)) leavePage();
    else return false;
    return true;
  }, 0, sessionChecked && !inGame);

  // Nothing until the session check completes, to prevent flicker; a long wait says why.
  if (!sessionChecked) {
    if (serverUnreachable) {
      return (
        <div className="auth-page">
          <div className="auth-form panel" role="alert">
            <h2>{t('serverUnreachable')}</h2>
            <p className="auth-note">{t('serverUnreachableHint')}</p>
            <button className="btn btn-primary" onClick={checkSession}>{t('sessionRetry')}</button>
            <div className="auth-links">
              {/* The home page and the tutorial work without the server; the session stays kept */}
              <button className="link-button" data-sfx="back" onClick={() => setSessionChecked(true)}>
                {t('backToHome')}
              </button>
            </div>
          </div>
        </div>
      );
    }
    if (!waking) return null;
    return (
      <div className="auth-page">
        <div className="auth-form panel" role="status" aria-live="polite">
          <h2>{t('wakingServer')}</h2>
          <p className="auth-note">{t('wakingServerHint')}</p>
        </div>
      </div>
    );
  }

  if ((isLoggedIn || tutorialMode) && currentScreen === 'game') {
    return (
      <Suspense fallback={<div className="auth-page" role="status" aria-live="polite"><p className="auth-note">{t('common.loading')}</p></div>}>
        <GameRoot onLogout={handleLogout} onRenamed={username => setCurrentUser(user => ({ ...user, username }))} currentUser={currentUser}
          tutorialMode={tutorialMode} startAt={gameStart} onPortal={isInstalled() ? null : () => go('portal')} />
      </Suspense>
    );
  }

  const onPortal = PORTAL.has(currentScreen) && !isInstalled();
  return (
    <>
      <Suspense fallback={null}>{entryScreen()}</Suspense>
      {!onPortal && <Suspense fallback={null}><SoundToggle className="corner-sound" /></Suspense>}
    </>
  );

  function entryScreen() {
    switch (currentScreen) {
      case 'login':
        return (
          <LoginPage
            onNavigateToRegister={() => go('register')}
            onNavigateToHome={() => go('home')}
            onForgotPassword={() => go('forgot')}
            onLoginSuccess={handleLoginSuccess}
          />
        );
      case 'register':
        return (
          <RegisterPage
            onNavigateToLogin={() => go('login')}
            onNavigateToHome={() => go('home')}
            onOpenLegal={openLegalPage}
          />
        );
      case 'terms':
      case 'privacy':
        return <LegalPage kind={currentScreen} onBack={leavePage} />;
      case 'about':
        return <AboutPage onBack={leavePage} />;
      case 'forgot':
        return <ForgotPasswordPage onBack={() => go('login')} />;
      case 'reset':
        return <ResetPasswordPage token={resetToken} onDone={() => go('login')} />;
      case 'portal':
      case 'news':
      case 'roadmap':
      case 'download':
      case 'home':
      default:
        if (!isInstalled()) {
          return (
            <PortalPage
              section={currentScreen}
              user={isLoggedIn ? currentUser : null}
              onPlay={playFromPortal}
              onLogin={() => go('login')}
              onRegister={() => go('register')}
              onAccount={accountFromPortal}
              onLogout={handleLogout}
              onOpenLegal={openLegalPage}
              onSection={(screen) => go(screen)}
              onWarmGame={loadGame}
            />
          );
        }
        return (
          <HomePage
            onNavigateToLogin={() => go('login')}
            onNavigateToRegister={() => go('register')}
            onOpenLegal={openLegalPage}
          />
        );
    }
  }
};

export default App;
