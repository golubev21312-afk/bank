import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useLang } from '../../context/LangContext';
import Input from '../../components/UI/Input';
import Button from '../../components/UI/Button';
import './Login.css';

const Login: React.FC = () => {
  const [searchParams] = useSearchParams();
  const isBlocked = searchParams.get('blocked') === '1';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(isBlocked ? '' : '');
  const [blocked, setBlocked] = useState(isBlocked);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const { t, lang, setLang } = useLang();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login({ email, password });
      navigate('/dashboard');
    } catch (err: any) {
      const msg = err.response?.data?.error;
      if (msg === 'Account is blocked') {
        setBlocked(true);
        setError('');
      } else {
        setError(msg || t('auth.error'));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-lang">
          <button className={lang === 'ru' ? 'active' : ''} onClick={() => setLang('ru')}>RU</button>
          <button className={lang === 'en' ? 'active' : ''} onClick={() => setLang('en')}>EN</button>
        </div>
        <div className="login-logo">
          Neo<span>Bank</span>
        </div>
        <p className="login-subtitle">{t('auth.login.subtitle')}</p>
        {blocked && (
          <div className="login-blocked">
            <div className="login-blocked-icon">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#dc3545" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
              </svg>
            </div>
            <div className="login-blocked-text">{t('auth.blocked')}</div>
          </div>
        )}
        <form className="login-form" onSubmit={handleSubmit}>
          {error && <div className="login-error">{error}</div>}
          <Input
            label={t('field.email')}
            type="email"
            placeholder="your@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Input
            label={t('field.password')}
            type="password"
            placeholder={t('field.password.placeholder')}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <Button type="submit" fullWidth size="lg" disabled={loading}>
            {loading ? t('auth.login.loading') : t('auth.login')}
          </Button>
        </form>
        <div className="login-footer">
          {t('auth.no_account')} <Link to="/register">{t('auth.register')}</Link>
        </div>
      </div>
    </div>
  );
};

export default Login;
