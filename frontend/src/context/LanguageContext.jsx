import React, { createContext, useContext, useState, useEffect } from 'react';
import translations from '../utils/translations';
import { gameText } from '../utils/gameText';

export const LanguageContext = createContext();

const savedLanguage = () => localStorage.getItem('preferredLanguage') === 'en' ? 'en' : 'pt';

/** 1º in Portuguese; 1st, 2nd, 3rd, 4th... in English. */
const ordinal = (language, n) => {
  if (language === 'pt') return `${n}º`;
  const last = n % 100 > 10 && n % 100 < 14 ? 0 : n % 10;
  return `${n}${['th', 'st', 'nd', 'rd'][last] || 'th'}`;
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

/**
 * t: a text of the screens, by its key. tr: a text of the catalogs (cards, powers, heroes...), by
 * its Portuguese. serverMessage: an error from the server. place: a position in a ranking.
 */
export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState(savedLanguage);

  useEffect(() => {
    document.documentElement.lang = language === 'pt' ? 'pt-BR' : 'en';
  }, [language]);

  const switchLanguage = (newLanguage) => {
    if (['pt', 'en'].includes(newLanguage)) {
      setLanguage(newLanguage);
      localStorage.setItem('preferredLanguage', newLanguage);
    }
  };

  const t = (key, params = {}) => {
    const keys = key.split('.');
    let value = translations[language];

    for (const k of keys) {
      value = value?.[k];
    }

    if (typeof value !== 'string') return value || key;
    return value.replace(/{{(\w+)}}/g, (placeholder, name) => params[name] ?? placeholder);
  };

  const tr = (text) => gameText(language, text);

  // The server adds details around what it says ("Game not found: 12"), so a part is enough
  const serverMessage = (error) => {
    const { server } = translations[language];
    const known = Object.keys(server).find(text => error.message?.includes(text));
    return server[known || 'unknown'];
  };

  const place = (n) => ordinal(language, n);

  return (
    <LanguageContext.Provider value={{ language, switchLanguage, t, tr, serverMessage, place }}>
      {children}
    </LanguageContext.Provider>
  );
};
