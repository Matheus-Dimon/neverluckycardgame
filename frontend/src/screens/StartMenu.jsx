import React, { useContext } from 'react';
import { GameContext } from '../context/GameContext';
import BackgroundMusic from '../components/BackgroundMusic';
import '../styles/styles.css';

const StartMenu = () => {
  const { dispatch } = useContext(GameContext);

  return (
    <div className="start-menu-container">
      <BackgroundMusic />

      <div className="start-menu">
        {/* Title */}
        <div className="start-menu-logo">
          <span className="luz-half">Never</span>
          <span className="trevas-half">Lucky</span>
        </div>
        <p className="start-menu-tagline">Zero luck &middot; Pure skill</p>

        {/* Faction crests */}
        <div className="start-menu-factions">
          <div className="faction-crest crest-luz">
            <span className="faction-crest-icon">☀</span>
            <span className="faction-crest-name">Luz</span>
          </div>
          <span className="faction-vs">VS</span>
          <div className="faction-crest crest-trevas">
            <span className="faction-crest-icon">☽</span>
            <span className="faction-crest-name">Trevas</span>
          </div>
        </div>

        {/* Buttons */}
        <button
          className="start-menu-button btn-play"
          onClick={() => dispatch({ type: 'GO_TO_PASSIVE_SKILLS' })}
        >
          ⚔ &nbsp; Iniciar Duelo
        </button>

        <button
          className="start-menu-button friends-button"
          onClick={() => dispatch({ type: 'GO_TO_FRIENDS' })}
        >
          ✦ &nbsp; Amigos
        </button>
      </div>

      <span className="start-menu-version">v2.0 &nbsp;·&nbsp; Anti-RNG</span>
    </div>
  );
};

export default StartMenu;
