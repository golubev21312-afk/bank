import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout/Layout';
import Input from '../../components/UI/Input';
import Button from '../../components/UI/Button';
import Loader from '../../components/UI/Loader';
import { useAuth } from '../../hooks/useAuth';
import api from '../../api/axios';
import { User } from '../../types';
import './Profile.css';

const Profile: React.FC = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [form, setForm] = useState({ firstName: '', lastName: '', phone: '' });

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
      setSuccess('Profile updated successfully!');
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

  if (loading) return <Layout title="Profile"><Loader /></Layout>;

  return (
    <Layout title="Profile">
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
              <Input
                label="First Name"
                name="firstName"
                value={form.firstName}
                onChange={handleChange}
                required
              />
              <Input
                label="Last Name"
                name="lastName"
                value={form.lastName}
                onChange={handleChange}
                required
              />
            </div>
            <Input
              label="Phone"
              name="phone"
              value={form.phone}
              onChange={handleChange}
            />
            <Input
              label="Email"
              value={profile?.email || ''}
              disabled
            />
            <Button type="submit" fullWidth disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </form>

          <div className="profile-info">
            <div className="profile-info-item">
              <span className="profile-info-label">Member since</span>
              <span>
                {profile?.createdAt
                  ? new Date(profile.createdAt).toLocaleDateString('ru-RU')
                  : '—'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default Profile;
