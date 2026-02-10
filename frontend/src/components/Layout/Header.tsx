import React from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useLang } from '../../context/LangContext';
import './Header.css';

interface HeaderProps {
  title: string;
  onMenuClick: () => void;
}

const Header: React.FC<HeaderProps> = ({ title, onMenuClick }) => {
  const { user } = useAuth();
  const { lang, setLang } = useLang();

  const initials = user
    ? `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`
    : '';

  return (
    <header className="header">
      <div className="header-left">
        <button className="header-burger" onClick={onMenuClick}>
          ☰
        </button>
        <h1 className="header-title">{title}</h1>
      </div>
      <div className="header-right">
        <div className="lang-switch">
          <button
            className={`lang-btn ${lang === 'ru' ? 'active' : ''}`}
            onClick={() => setLang('ru')}
          >
            RU
          </button>
          <button
            className={`lang-btn ${lang === 'en' ? 'active' : ''}`}
            onClick={() => setLang('en')}
          >
            EN
          </button>
        </div>
        <span className="header-user">
          {user?.firstName} {user?.lastName}
        </span>
        <div className="header-avatar">{initials}</div>
      </div>
    </header>
  );
};

export default Header;
