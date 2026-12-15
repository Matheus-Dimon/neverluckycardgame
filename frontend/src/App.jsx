import React, { useState, useEffect } from 'react';
import HomePage from './screens/HomePage';
import LoginPage from './screens/LoginPage';
import RegisterPage from './screens/RegisterPage';
import AppScreen from './screens/AppScreen';
import LegalPage from './screens/LegalPage';
import ForgotPasswordPage from './screens/ForgotPasswordPage';
import ResetPasswordPage from './screens/ResetPasswordPage';
import { GameProvider } from './context/GameContext';
import { WebSocketProvider } from './context/WebSocketContext';
import { SoundToggle } from './components/BackgroundMusic';
import { authAPI } from './utils/api';
import { analytics } from './utils/analytics';
import { cosmetics } from './utils/cosmetics';

/*
 * The screens with their own address, so they open from a link (an e-mail, the stores, the
 * footer): the rest of the game lives at "/".
 */
const PATHS = { terms: '/terms', privacy: '/privacy', forgot: '/forgot-password', reset: '/reset-password' };
const screenOfPath = (path) => Object.keys(PATHS).find(screen => PATHS[screen] === path.replace(/\/+$/, '')) || null;

const App = () => {
  const [currentScreen, setCurrentScreen] = useState(() => screenOfPath(window.location.pathname) || 'home');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [tutorialMode, setTutorialMode] = useState(false);
  // Null while verifying the stored token; prevents a flash of the login page.
  const [sessionChecked, setSessionChecked] = useState(false);
  const [resetToken] = useState(() => new URLSearchParams(window.location.search).get('token') || '');

  /** Changes the screen, and the address when the screen has one. */
  const go = (screen) => {
    const path = PATHS[screen] || '/';
    if (window.location.pathname !== path) window.history.pushState({ screen }, '', path);
    setCurrentScreen(screen);
  };

  useEffect(() => {
    analytics.visit();
    // Verify any stored JWT with the server on startup.
    // Never trust client-side flags like localStorage.currentUser.loggedIn.
    authAPI.verifySession().then((user) => {
      if (user) {
        setCurrentUser(user);
        setIsLoggedIn(true);
        // A page opened by its address (terms, a password link) stays on screen
        if (!screenOfPath(window.location.pathname)) setCurrentScreen('game');
      }
      setSessionChecked(true);
    });

    const onBack = () => setCurrentScreen(screenOfPath(window.location.pathname) || (authAPI.isAuthenticated() ? 'game' : 'home'));
    window.addEventListener('popstate', onBack);
    return () => window.removeEventListener('popstate', onBack);
  }, []);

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
    setCurrentUser(null);
    setIsLoggedIn(false);
    setTutorialMode(false);
    go('home');
  };

  const startTutorial = () => {
    analytics.track('tutorial_started');
    setTutorialMode(true);
    go('game');
  };

  const leavePage = () => go(isLoggedIn ? 'game' : 'home');

  // Avoid rendering until the session check completes to prevent flicker.
  if (!sessionChecked) return null;

  if ((isLoggedIn || tutorialMode) && currentScreen === 'game') {
    return (
      <WebSocketProvider>
        <GameProvider>
          <AppScreen onLogout={handleLogout} currentUser={currentUser} tutorialMode={tutorialMode} />
        </GameProvider>
      </WebSocketProvider>
    );
  }

  return <>{entryScreen()}<SoundToggle className="corner-sound" /></>;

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
            onOpenLegal={go}
          />
        );
      case 'terms':
      case 'privacy':
        return <LegalPage kind={currentScreen} onBack={leavePage} />;
      case 'forgot':
        return <ForgotPasswordPage onBack={() => go('login')} />;
      case 'reset':
        return <ResetPasswordPage token={resetToken} onDone={() => go('login')} />;
      case 'home':
      default:
        return (
          <HomePage
            onNavigateToLogin={() => go('login')}
            onNavigateToRegister={() => go('register')}
            onStartTutorial={startTutorial}
            onOpenLegal={go}
          />
        );
    }
  }
};

export default App;
