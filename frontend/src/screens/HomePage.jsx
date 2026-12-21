import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import Icon from '../components/icons';
import LanguageButton from '../components/LanguageButton';
import CommunityLinks from '../components/CommunityLinks';
import DownloadLinks from '../components/DownloadLinks';
import LegalLinks from '../components/LegalLinks';

const HomePage = ({ onNavigateToLogin, onNavigateToRegister, onStartTutorial, onOpenLegal }) => {
  const { t } = useLanguage();

  return (
    <div className="homepage-container">
      <div className="homepage-content panel">
        <LanguageButton className="corner-top" />

        <h1 className="game-title">{t('gameTitle')}</h1>
        <p className="game-description">
          {t('gameDescription')}
        </p>

        <div className="homepage-buttons">
          <button className="btn btn-primary" onClick={onNavigateToLogin}>
            {t('loginButton')}
          </button>
          <button className="btn btn-primary" onClick={onNavigateToRegister}>
            {t('registerButton')}
          </button>
        </div>

        <button className="btn homepage-tutorial" onClick={onStartTutorial}>
          <Icon name="book" /> {t('tutorial.start')}
        </button>

        <div className="game-features">
          <div className="feature panel-flat">
            <h3><Icon name="cards" />{t('features.decks.title')}</h3>
            <p>{t('features.decks.description')}</p>
          </div>
          <div className="feature panel-flat">
            <h3><Icon name="flame" />{t('features.heroPowers.title')}</h3>
            <p>{t('features.heroPowers.description')}</p>
          </div>
          <div className="feature panel-flat">
            <h3><Icon name="swords" />{t('features.battles.title')}</h3>
            <p>{t('features.battles.description')}</p>
          </div>
        </div>

        <DownloadLinks />
        <CommunityLinks />
        <LegalLinks onOpen={onOpenLegal} />
      </div>
    </div>
  );
};

export default HomePage;
