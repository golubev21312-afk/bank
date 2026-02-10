import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useLang } from '../../context/LangContext';
import Input from '../../components/UI/Input';
import Button from '../../components/UI/Button';
import './Register.css';

const Register: React.FC = () => {
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const { t, lang, setLang } = useLang();
  const navigate = useNavigate();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(form);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.error || t('auth.reg_error'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="register-page">
      <div className="register-card">
        <div className="login-lang">
          <button className={lang === 'ru' ? 'active' : ''} onClick={() => setLang('ru')}>RU</button>
          <button className={lang === 'en' ? 'active' : ''} onClick={() => setLang('en')}>EN</button>
        </div>
        <div className="register-logo">
          Neo<span>Bank</span>
        </div>
        <p className="register-subtitle">{t('auth.register.subtitle')}</p>
        <form className="register-form" onSubmit={handleSubmit}>
          {error && <div className="register-error">{error}</div>}
          <div className="register-row">
            <Input
              label={t('field.firstName')}
              name="firstName"
              placeholder="John"
              value={form.firstName}
              onChange={handleChange}
              required
            />
            <Input
              label={t('field.lastName')}
              name="lastName"
              placeholder="Doe"
              value={form.lastName}
              onChange={handleChange}
              required
            />
          </div>
          <Input
            label={t('field.email')}
            name="email"
            type="email"
            placeholder="your@email.com"
            value={form.email}
            onChange={handleChange}
            required
          />
          <Input
            label={t('field.phone')}
            name="phone"
            type="tel"
            placeholder="+7 (999) 123-45-67"
            value={form.phone}
            onChange={handleChange}
          />
          <Input
            label={t('field.password')}
            name="password"
            type="password"
            placeholder={t('field.password.min')}
            value={form.password}
            onChange={handleChange}
            required
            minLength={6}
          />
          <Button type="submit" fullWidth size="lg" disabled={loading}>
            {loading ? t('auth.register.loading') : t('auth.register')}
          </Button>
        </form>
        <div className="register-footer">
          {t('auth.has_account')} <Link to="/login">{t('auth.login')}</Link>
        </div>
      </div>
    </div>
  );
};

export default Register;
