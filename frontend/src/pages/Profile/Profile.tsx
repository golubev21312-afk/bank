import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout/Layout';
import Input from '../../components/UI/Input';
import Button from '../../components/UI/Button';
import Loader from '../../components/UI/Loader';
import { useAuth } from '../../hooks/useAuth';
import { useLang } from '../../context/LangContext';
import api from '../../api/axios';
import { User } from '../../types';
import './Profile.css';

const Profile: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLang();
  const [profile, setProfile] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [form, setForm] = useState({ firstName: '', lastName: '', phone: '' });

  // Password change
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwSaving, setPwSaving] = useState(false);
  const [pwSuccess, setPwSuccess] = useState('');
  const [pwError, setPwError] = useState('');

  useEffect(() => {
    api
      .get<User>('/users/me')
      .then((res) => {
        setProfile(res.data);
        setForm({
          firstName: res.data.firstName,
          lastName: res.data.lastName,
          phone: res.data.phone || '',
        });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccess('');
    try {
      const res = await api.put<User>('/users/me', form);
      setProfile(res.data);
      setSuccess(t('prof.success'));
      const savedUser = localStorage.getItem('user');
      if (savedUser) {
        const u = JSON.parse(savedUser);
        u.firstName = res.data.firstName;
        u.lastName = res.data.lastName;
        localStorage.setItem('user', JSON.stringify(u));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError('');
    setPwSuccess('');

    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwError(t('prof.passwordMismatch'));
      return;
    }
    if (pwForm.newPassword.length < 6) {
      setPwError(t('field.password.min'));
      return;
    }

    setPwSaving(true);
    try {
      await api.put('/users/me/password', {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      setPwSuccess(t('prof.passwordChanged'));
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err: any) {
      setPwError(err.response?.data?.error === 'Wrong current password' ? t('prof.wrongPassword') : (err.response?.data?.error || t('tr.error')));
    } finally {
      setPwSaving(false);
    }
  };

  if (loading) return <Layout title={t('nav.profile')}><Loader /></Layout>;

  return (
    <Layout title={t('nav.profile')}>
      <div className="profile-container">
        <div className="profile-card">
          <div className="profile-header">
            <div className="profile-avatar">
              {profile?.firstName.charAt(0)}
              {profile?.lastName.charAt(0)}
            </div>
            <div>
              <div className="profile-name">
                {profile?.firstName} {profile?.lastName}
              </div>
              <div className="profile-email">{profile?.email}</div>
            </div>
          </div>

          {success && <div className="profile-success">{success}</div>}

          <form className="profile-form" onSubmit={handleSave}>
            <div className="profile-row">
              <Input label={t('field.firstName')} name="firstName" value={form.firstName} onChange={handleChange} required />
              <Input label={t('field.lastName')} name="lastName" value={form.lastName} onChange={handleChange} required />
            </div>
            <Input label={t('field.phone')} name="phone" value={form.phone} onChange={handleChange} />
            <Input label={t('field.email')} value={profile?.email || ''} disabled />
            <Button type="submit" fullWidth disabled={saving}>
              {saving ? t('prof.saving') : t('prof.save')}
            </Button>
          </form>

          <div className="profile-info">
            <div className="profile-info-item">
              <span className="profile-info-label">{t('prof.memberSince')}</span>
              <span>
                {profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString('ru-RU') : '\u2014'}
              </span>
            </div>
          </div>
        </div>

        {/* Password Change */}
        <div className="profile-card" style={{ marginTop: 24 }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 20 }}>{t('prof.changePassword')}</h3>

          {pwSuccess && <div className="profile-success">{pwSuccess}</div>}
          {pwError && <div className="transfer-error" style={{ marginBottom: 16 }}>{pwError}</div>}

          <form className="profile-form" onSubmit={handlePasswordChange}>
            <Input
              label={t('prof.currentPassword')}
              type="password"
              value={pwForm.currentPassword}
              onChange={e => setPwForm({ ...pwForm, currentPassword: e.target.value })}
              required
            />
            <Input
              label={t('prof.newPassword')}
              type="password"
              value={pwForm.newPassword}
              onChange={e => setPwForm({ ...pwForm, newPassword: e.target.value })}
              required
            />
            <Input
              label={t('prof.confirmPassword')}
              type="password"
              value={pwForm.confirmPassword}
              onChange={e => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
              required
            />
            <Button type="submit" fullWidth disabled={pwSaving || !pwForm.currentPassword || !pwForm.newPassword || !pwForm.confirmPassword}>
              {pwSaving ? t('tr.processing') : t('prof.changePassword')}
            </Button>
          </form>
        </div>
      </div>
    </Layout>
  );
};

export default Profile;
