import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout/Layout';
import Button from '../../components/UI/Button';
import { useAuth } from '../../hooks/useAuth';
import { useLang } from '../../context/LangContext';
import api from '../../api/axios';
import './Admin.css';

const AdminSetup: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLang();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [processing, setProcessing] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleSetup = async () => {
    if (!password) {
      setError(t('admin.setup.enterPassword'));
      return;
    }
    setProcessing(true);
    setError('');
    try {
      const setupRes = await api.post('/admin/setup', { password });
      // Save new JWT token with admin role
      if (setupRes.data.token) {
        localStorage.setItem('token', setupRes.data.token);
      }
      setSuccess(true);
      const res = await api.get('/users/me');
      const fresh = {
        id: res.data.id,
        email: res.data.email,
        firstName: res.data.firstName,
        lastName: res.data.lastName,
        phone: res.data.phone || '',
        role: res.data.role || 'user',
        createdAt: res.data.createdAt || '',
      };
      localStorage.setItem('user', JSON.stringify(fresh));
      setTimeout(() => {
        window.location.href = '/admin';
      }, 1500);
    } catch (err: any) {
      setError(err.response?.data?.error || t('tr.error'));
    } finally {
      setProcessing(false);
    }
  };

  if (user?.role === 'admin') {
    return (
      <Layout title={t('admin.setup.title')}>
        <div className="admin-setup-container">
          <div className="admin-setup-card">
            <div className="admin-setup-icon">✅</div>
            <h2>{t('admin.setup.alreadyAdmin')}</h2>
            <p className="admin-setup-desc">{t('admin.setup.alreadyAdminDesc')}</p>
            <Button onClick={() => navigate('/admin')} fullWidth>{t('admin.setup.goToPanel')}</Button>
          </div>
        </div>
      </Layout>
    );
  }

  if (success) {
    return (
      <Layout title={t('admin.setup.title')}>
        <div className="admin-setup-container">
          <div className="admin-setup-card">
            <div className="admin-setup-icon">🎉</div>
            <h2>{t('admin.setup.success')}</h2>
            <p className="admin-setup-desc">{t('admin.setup.successDesc')}</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title={t('admin.setup.title')}>
      <div className="admin-setup-container">
        <div className="admin-setup-card">
          <div className="admin-setup-icon">🔐</div>
          <h2>{t('admin.setup.title')}</h2>
          <p className="admin-setup-desc">{t('admin.setup.desc')}</p>
          <div className="modal-form">
            <div className="select-group">
              <label className="select-label">{t('admin.setup.passwordLabel')}</label>
              <input
                type="password"
                className="select-field"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder={t('admin.setup.passwordPlaceholder')}
                onKeyDown={e => e.key === 'Enter' && handleSetup()}
              />
            </div>
            {error && <div className="transfer-error">{error}</div>}
            <Button onClick={handleSetup} fullWidth disabled={processing}>
              {processing ? t('tr.processing') : t('admin.setup.confirm')}
            </Button>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default AdminSetup;
