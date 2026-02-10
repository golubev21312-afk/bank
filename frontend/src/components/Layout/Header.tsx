import React from 'react';
import { useAuth } from '../../hooks/useAuth';
import './Header.css';

interface HeaderProps {
  title: string;
  onMenuClick: () => void;
}

const Header: React.FC<HeaderProps> = ({ title, onMenuClick }) => {
  const { user } = useAuth();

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
        <span className="header-user">
          {user?.firstName} {user?.lastName}
        </span>
        <div className="header-avatar">{initials}</div>
      </div>
    </header>
  );
};

export default Header;
