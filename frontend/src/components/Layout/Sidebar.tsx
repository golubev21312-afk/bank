import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useLang } from '../../context/LangContext';
import { chatService } from '../../services/chatService';
import './Sidebar.css';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const { logout, user } = useAuth();
  const { t } = useLang();
  const navigate = useNavigate();
  const [unreadChat, setUnreadChat] = useState(0);

  useEffect(() => {
    const loadUnread = () => {
      chatService.getUnreadCount().then(setUnreadChat).catch(() => {});
    };
    loadUnread();
    const interval = setInterval(loadUnread, 15000);
    return () => clearInterval(interval);
  }, []);

  const navItems = [
    { path: '/dashboard', label: t('nav.dashboard'), icon: '📊' },
    { path: '/accounts', label: t('nav.accounts'), icon: '🏦' },
    { path: '/payments', label: t('nav.payments'), icon: '💸' },
    { path: '/transfer', label: t('nav.transfer'), icon: '🔄' },
    { path: '/loans', label: t('nav.loans'), icon: '💰' },
    { path: '/credit-cards', label: t('nav.creditCards'), icon: '💳' },
    { path: '/exchange', label: t('nav.exchange'), icon: '💱' },
    { path: '/stocks', label: t('nav.stocks'), icon: '📈' },
    { path: '/transactions', label: t('nav.transactions'), icon: '📋' },
    { path: '/cards', label: t('nav.cards'), icon: '🪪' },
    { path: '/chat', label: t('nav.chat'), icon: '💬', badge: unreadChat },
    { path: '/profile', label: t('nav.profile'), icon: '👤' },
    ...(user?.role === 'admin'
      ? [{ path: '/admin', label: t('nav.admin'), icon: '⚙️' }]
      : [{ path: '/admin-setup', label: t('admin.setup.title'), icon: '⚙️' }]),
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      {isOpen && <div className="sidebar-overlay" onClick={onClose} />}
      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-logo">
          Neo<span>Bank</span>
        </div>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
              onClick={onClose}
            >
              <span className="sidebar-link-icon">{item.icon}</span>
              {item.label}
              {'badge' in item && (item as any).badge > 0 && (
                <span className="sidebar-badge">{(item as any).badge}</span>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <button className="sidebar-logout" onClick={handleLogout}>
            <span className="sidebar-link-icon">🚪</span>
            {t('nav.logout')}
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
