import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout/Layout';
import Button from '../../components/UI/Button';
import Modal from '../../components/UI/Modal';
import Loader from '../../components/UI/Loader';
import { useAccounts } from '../../hooks/useAccounts';
import { accountService } from '../../services/accountService';
import './Accounts.css';

const Accounts: React.FC = () => {
  const { accounts, loading, refetch } = useAccounts();
  const [modalOpen, setModalOpen] = useState(false);
  const [accountType, setAccountType] = useState('CHECKING');
  const [currency, setCurrency] = useState('RUB');
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();

  const handleCreate = async () => {
    setCreating(true);
    try {
      await accountService.createAccount(accountType, currency);
      setModalOpen(false);
      refetch();
    } catch (err) {
      console.error(err);
    } finally {
      setCreating(false);
    }
  };

  const formatNumber = (num: string) => {
    return num.replace(/(.{4})/g, '$1 ').trim();
  };

  if (loading) return <Layout title="Accounts"><Loader /></Layout>;

  return (
    <Layout title="Accounts">
      <div className="accounts-header">
        <h2 className="accounts-title">Your Accounts ({accounts.length})</h2>
        <Button onClick={() => setModalOpen(true)}>+ New Account</Button>
      </div>

      {accounts.length === 0 ? (
        <div className="empty-state" style={{ background: 'var(--bg-card)', borderRadius: 'var(--radius-md)', padding: '48px' }}>
          No accounts yet. Create your first one!
        </div>
      ) : (
        <div className="accounts-grid">
          {accounts.map((acc) => (
            <div key={acc.id} className="account-card">
              <div className="account-card-top">
                <span className={`account-type-badge ${acc.accountType}`}>
                  {acc.accountType}
                </span>
                <span className={`account-status ${acc.status}`}>{acc.status}</span>
              </div>
              <div className="account-balance">
                {acc.balance.toLocaleString('ru-RU', { minimumFractionDigits: 2 })} {acc.currency === 'RUB' ? '₽' : acc.currency === 'USD' ? '$' : '€'}
              </div>
              <div className="account-number">{formatNumber(acc.accountNumber)}</div>
              <div className="account-actions">
                <Button size="sm" onClick={() => navigate('/transfer')}>
                  Transfer
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => navigate('/transactions')}
                >
                  History
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Create Account">
        <div className="modal-form">
          <div className="select-group">
            <label className="select-label">Account Type</label>
            <select
              className="select-field"
              value={accountType}
              onChange={(e) => setAccountType(e.target.value)}
            >
              <option value="CHECKING">Checking</option>
              <option value="SAVINGS">Savings</option>
            </select>
          </div>
          <div className="select-group">
            <label className="select-label">Currency</label>
            <select
              className="select-field"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
            >
              <option value="RUB">RUB (₽)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
            </select>
          </div>
          <Button onClick={handleCreate} fullWidth disabled={creating}>
            {creating ? 'Creating...' : 'Create Account'}
          </Button>
        </div>
      </Modal>
    </Layout>
  );
};

export default Accounts;
