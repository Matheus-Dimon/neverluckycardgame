import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { authAPI } from '../utils/api';
import { analytics } from '../utils/analytics';
import ErrorNote from '../components/ErrorNote';

const LoginPage = ({ onNavigateToRegister, onNavigateToHome, onForgotPassword, onLoginSuccess, onSubmitted }) => {
  const { t } = useLanguage();
  const [formData, setFormData] = useState({
    username: '',
    password: ''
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
    if (!formData.username || !formData.password) {
      setError(t('allFieldsRequired'));
      return;
    }

    setLoading(true);
    setError('');

    onSubmitted?.()?.catch(() => {}); // it says so when it is really needed
    try {
      const data = await authAPI.login(formData.username, formData.password);
      analytics.track('login');
      onLoginSuccess({ id: data.id, username: data.nickname || data.username });
    } catch (error) {
      if (error.status === 401) {
        setError(t('loginError'));
      } else if (error.status === 429) {
        setError(t('tooManyAttempts'));
      } else {
        setError(t('connectionError'));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-form panel">
        <h2>{t('loginTitle')}</h2>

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

          <ErrorNote>{error}</ErrorNote>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? t('loggingIn') : t('loginButtonText')}
          </button>
        </form>

        <div className="auth-links">
          <button className="link-button" onClick={onForgotPassword}>
            {t('forgotPassword')}
          </button>
          <button className="link-button" onClick={onNavigateToRegister}>
            {t('noAccount')}
          </button>
          <button className="link-button" data-sfx="back" onClick={onNavigateToHome}>
            {t('backToHome')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
