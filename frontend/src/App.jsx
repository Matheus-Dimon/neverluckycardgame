import React, { useState, useEffect } from 'react';
import HomePage from './screens/HomePage';
import LoginPage from './screens/LoginPage';
import RegisterPage from './screens/RegisterPage';
import AppScreen from './screens/AppScreen';
import { GameProvider } from './context/GameContext';
import { WebSocketProvider } from './context/WebSocketContext';
import { SoundToggle } from './components/BackgroundMusic';
import { authAPI } from './utils/api';

const App = () => {
  const [currentScreen, setCurrentScreen] = useState('home');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [tutorialMode, setTutorialMode] = useState(false);
  // Null while verifying the stored token; prevents a flash of the login page.
  const [sessionChecked, setSessionChecked] = useState(false);

  useEffect(() => {
    // Verify any stored JWT with the server on startup.
    // Never trust client-side flags like localStorage.currentUser.loggedIn.
    authAPI.verifySession().then((user) => {
      if (user) {
        setCurrentUser(user);
        setIsLoggedIn(true);
        setCurrentScreen('game');
      }
      setSessionChecked(true);
    });
  }, []);

  const handleLoginSuccess = (userData) => {
    setCurrentUser(userData);
    setIsLoggedIn(true);
    setCurrentScreen('game');
  };

  const handleLogout = async () => {
    try {
      await authAPI.logout();
    } catch {
      // Logout errors are non-fatal — always clear local state
    }
    setCurrentUser(null);
    setIsLoggedIn(false);
    setTutorialMode(false);
    setCurrentScreen('home');
  };

  const startTutorial = () => {
    setTutorialMode(true);
    setCurrentScreen('game');
  };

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
            onNavigateToRegister={() => setCurrentScreen('register')}
            onNavigateToHome={() => setCurrentScreen('home')}
            onLoginSuccess={handleLoginSuccess}
          />
        );
      case 'register':
        return (
          <RegisterPage
            onNavigateToLogin={() => setCurrentScreen('login')}
            onNavigateToHome={() => setCurrentScreen('home')}
          />
        );
      case 'home':
      default:
        return (
          <HomePage
            onNavigateToLogin={() => setCurrentScreen('login')}
            onNavigateToRegister={() => setCurrentScreen('register')}
            onStartTutorial={startTutorial}
          />
        );
    }
  }
};

export default App;
