import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout/Layout';
import Button from '../../components/UI/Button';
import Loader from '../../components/UI/Loader';
import { useAuth } from '../../hooks/useAuth';
import { useLang } from '../../context/LangContext';
import api from '../../api/axios';
import './Admin.css';

const AdminSetup: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLang();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [adminExists, setAdminExists] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/admin/setup/status').then(res => {
      setAdminExists(res.data.adminExists);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const handleSetup = async () => {
    setProcessing(true);
    setError('');
    try {
      await api.post('/admin/setup');
      setSuccess(true);
      // Refresh user data so role updates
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

  if (loading) return <Layout title={t('admin.setup.title')}><Loader /></Layout>;

  // Already admin — redirect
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

  // Admin already exists in system
  if (adminExists) {
    return (
      <Layout title={t('admin.setup.title')}>
        <div className="admin-setup-container">
          <div className="admin-setup-card">
            <div className="admin-setup-icon">🔒</div>
            <h2>{t('admin.setup.taken')}</h2>
            <p className="admin-setup-desc">{t('admin.setup.takenDesc')}</p>
            <Button variant="secondary" onClick={() => navigate('/dashboard')} fullWidth>{t('admin.setup.backHome')}</Button>
          </div>
        </div>
      </Layout>
    );
  }

  // Success state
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
          <div className="admin-setup-icon">⚙️</div>
          <h2>{t('admin.setup.title')}</h2>
          <p className="admin-setup-desc">{t('admin.setup.desc')}</p>
          <div className="admin-setup-info">
            <p><strong>{t('admin.setup.whoLabel')}:</strong> {user?.email}</p>
            <p><strong>{t('admin.setup.whatLabel')}:</strong> {t('admin.setup.whatValue')}</p>
          </div>
          {error && <div className="transfer-error">{error}</div>}
          <Button onClick={handleSetup} fullWidth disabled={processing}>
            {processing ? t('tr.processing') : t('admin.setup.confirm')}
          </Button>
        </div>
      </div>
    </Layout>
  );
};

export default AdminSetup;
