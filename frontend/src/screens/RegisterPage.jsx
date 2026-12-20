import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { authAPI } from '../utils/api';
import { analytics } from '../utils/analytics';
import ErrorNote from '../components/ErrorNote';

const RegisterPage = ({ onNavigateToLogin, onNavigateToHome, onOpenLegal }) => {
  const { t, serverMessage } = useLanguage();
  const [formData, setFormData] = useState({
    username: '',
    nickname: '',
    password: '',
    confirmPassword: '',
    email: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error when user starts typing
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validation
    if (!formData.username || !formData.password || !formData.confirmPassword) {
      setError(t('allFieldsRequired'));
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError(t('passwordsDontMatch'));
      return;
    }

    if (formData.password.length < 8) {
      setError(t('passwordTooShort'));
      return;
    }

    setLoading(true);
    setError('');

    try {
      await authAPI.register(formData.username, formData.password, formData.email.trim(), formData.nickname.trim());
      analytics.track('signup');
      // Registration successful
      alert(t('registrationSuccess'));
      onNavigateToLogin();
    } catch (error) {
      setError(serverMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-form panel">
        <h2>{t('registerTitle')}</h2>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="username">{t('usernameLabel')}</label>
            <input
              type="text"
              id="username"
              name="username"
              value={formData.username}
              onChange={handleInputChange}
              placeholder={t('usernamePlaceholder')}
              required
            />
            <small className="form-hint">{t('usernameHint')}</small>
          </div>

          <div className="form-group">
            <label htmlFor="nickname">{t('nickname.label')}</label>
            <input
              type="text"
              id="nickname"
              name="nickname"
              autoComplete="nickname"
              minLength={3}
              maxLength={20}
              value={formData.nickname}
              onChange={handleInputChange}
              placeholder={t('nickname.placeholder')}
            />
            <small className="form-hint">{t('nickname.hint')}</small>
          </div>

          <div className="form-group">
            <label htmlFor="password">{t('passwordLabel')}</label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleInputChange}
              placeholder={t('passwordPlaceholder')}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="confirmPassword">{t('confirmPasswordLabel')}</label>
            <input
              type="password"
              id="confirmPassword"
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleInputChange}
              placeholder={t('confirmPasswordPlaceholder')}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="email">{t('emailLabel')}</label>
            <input
              type="email"
              id="email"
              name="email"
              autoComplete="email"
              value={formData.email}
              onChange={handleInputChange}
              placeholder={t('emailPlaceholder')}
            />
            <small className="form-hint">{t('emailHint')}</small>
          </div>

          <ErrorNote>{error}</ErrorNote>

          <p className="auth-consent">{consent(t, onOpenLegal)}</p>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? t('registering') : t('registerButtonText')}
          </button>
        </form>

        <div className="auth-links">
          <button className="link-button" onClick={onNavigateToLogin}>
            {t('hasAccount')}
          </button>
          <button className="link-button" data-sfx="back" onClick={onNavigateToHome}>
            {t('backToHome')}
          </button>
        </div>
      </div>
    </div>
  );
};

/** The sentence of consent, with the two documents as links. */
function consent(t, onOpenLegal) {
  const link = (kind) => (
    <a href={`/${kind}`} onClick={e => { e.preventDefault(); onOpenLegal?.(kind) }}>{t(`legal.${kind}`)}</a>
  );
  const [before, middle, after] = t('acceptTerms').split(/{{terms}}|{{privacy}}/);
  return <>{before}{link('terms')}{middle}{link('privacy')}{after}</>;
}

export default RegisterPage;
