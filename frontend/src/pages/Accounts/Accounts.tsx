import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout/Layout';
import Button from '../../components/UI/Button';
import Modal from '../../components/UI/Modal';
import Loader from '../../components/UI/Loader';
import { useAccounts } from '../../hooks/useAccounts';
import { useLang } from '../../context/LangContext';
import { accountService } from '../../services/accountService';
import { SalaryProject } from '../../types';
import api from '../../api/axios';
import './Accounts.css';

const Accounts: React.FC = () => {
  const { accounts, loading, refetch } = useAccounts();
  const { t } = useLang();
  const [modalOpen, setModalOpen] = useState(false);
  const [closeModal, setCloseModal] = useState<number | null>(null);
  const [transferToId, setTransferToId] = useState<number | null>(null);
  const [reassignSalaryToId, setReassignSalaryToId] = useState<number | null>(null);
  const [salaryProject, setSalaryProject] = useState<SalaryProject | null>(null);
  const [accountType, setAccountType] = useState('CHECKING');
  const [currency, setCurrency] = useState('RUB');
  const [creating, setCreating] = useState(false);
  const [closing, setClosing] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'active' | 'closed'>('active');
  const [editNickname, setEditNickname] = useState<number | null>(null);
  const [nicknameValue, setNicknameValue] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/salary').then(res => {
      if (res.data && res.data.id) setSalaryProject(res.data);
    }).catch(() => {});
  }, []);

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

  const handleClose = async () => {
    if (closeModal === null) return;
    setClosing(true);
    setError('');
    try {
      const closeAccount = accounts.find(a => a.id === closeModal);
      const body: any = {};
      if (closeAccount && closeAccount.balance > 0) {
        if (!transferToId) {
          setError(t('acc.closeInfo'));
          setClosing(false);
          return;
        }
        body.transferToAccountId = transferToId;
      }
      // If salary is linked to this account, must reassign
      if (salaryProject && salaryProject.isActive && salaryProject.accountId === closeModal) {
        if (!reassignSalaryToId) {
          setError(t('acc.salaryWarning'));
          setClosing(false);
          return;
        }
        body.reassignSalaryToAccountId = reassignSalaryToId;
      }
      await api.put(`/accounts/${closeModal}/close`, body);
      setCloseModal(null);
      setTransferToId(null);
      setReassignSalaryToId(null);
      refetch();
      setSuccess(t('acc.closed'));
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.error || t('tr.error'));
    } finally {
      setClosing(false);
    }
  };

  const handleSaveNickname = async (accountId: number) => {
    try {
      await api.put(`/accounts/${accountId}/nickname`, { nickname: nicknameValue });
      setEditNickname(null);
      refetch();
    } catch (err) {
      console.error(err);
    }
  };

  const formatNumber = (num: string) => {
    return num.replace(/(.{4})/g, '$1 ').trim();
  };

  if (loading) return <Layout title={t('nav.accounts')}><Loader /></Layout>;

  const closingAccount = accounts.find(a => a.id === closeModal);
  const otherActive = accounts.filter(a => a.id !== closeModal && a.status === 'ACTIVE');

  return (
    <Layout title={t('nav.accounts')}>
      <div className="accounts-header">
        <h2 className="accounts-title">{t('acc.title')} ({accounts.length})</h2>
        <Button onClick={() => setModalOpen(true)}>{t('acc.new')}</Button>
      </div>

      <div className="accounts-tabs">
        <button className={`accounts-tab ${tab === 'active' ? 'active' : ''}`}
          onClick={() => setTab('active')}>
          {t('acc.tabActive')} ({accounts.filter(a => a.status === 'ACTIVE').length})
        </button>
        <button className={`accounts-tab ${tab === 'closed' ? 'active' : ''}`}
          onClick={() => setTab('closed')}>
          {t('acc.tabClosed')} ({accounts.filter(a => a.status === 'CLOSED').length})
        </button>
      </div>

      {success && <div className="transfer-success" style={{ marginBottom: 16 }}>{success}</div>}

      {(() => {
        const filtered = tab === 'active'
          ? accounts.filter(a => a.status === 'ACTIVE')
          : accounts.filter(a => a.status === 'CLOSED');
        return filtered.length === 0 ? (
          <div className="empty-state" style={{ background: 'var(--bg-card)', borderRadius: 'var(--radius-md)', padding: '48px' }}>
            {tab === 'active' ? t('acc.empty') : t('acc.tabClosed')}
          </div>
        ) : (
          <div className="accounts-grid">
            {filtered.map((acc) => (
              <div key={acc.id} className={`account-card ${acc.status === 'CLOSED' ? 'closed' : ''}`}>
                <div className="account-card-top">
                  <span className={`account-type-badge ${acc.accountType}`}>
                    {acc.accountType === 'CHECKING' ? t('acc.type.checking') : t('acc.type.savings')}
                  </span>
                  <span className={`account-status ${acc.status}`}>{acc.status}</span>
                </div>
                <div className="account-balance">
                  {acc.balance.toLocaleString('ru-RU', { minimumFractionDigits: 2 })} {acc.currency === 'RUB' ? '₽' : acc.currency === 'USD' ? '$' : acc.currency === 'EUR' ? '€' : acc.currency === 'GBP' ? '£' : acc.currency === 'CNY' ? '¥' : acc.currency}
                </div>
                {editNickname === acc.id ? (
                  <div style={{ display: 'flex', gap: 6, marginBottom: 4 }}>
                    <input
                      className="select-field"
                      style={{ flex: 1, padding: '4px 8px', fontSize: 13 }}
                      value={nicknameValue}
                      onChange={e => setNicknameValue(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter') handleSaveNickname(acc.id); if (e.key === 'Escape') setEditNickname(null); }}
                      placeholder={t('acc.nickname')}
                      autoFocus
                      maxLength={100}
                    />
                    <Button size="sm" onClick={() => handleSaveNickname(acc.id)}>✓</Button>
                    <Button size="sm" variant="secondary" onClick={() => setEditNickname(null)}>✕</Button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {acc.nickname && <div style={{ fontWeight: 700, fontSize: 14 }}>{acc.nickname}</div>}
                    {acc.status === 'ACTIVE' && (
                      <button
                        style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 12, color: 'var(--text-secondary)' }}
                        onClick={() => { setEditNickname(acc.id); setNicknameValue(acc.nickname || ''); }}
                        title={t('acc.setNickname')}
                      >✏️</button>
                    )}
                  </div>
                )}
                <div className="account-number">{formatNumber(acc.accountNumber)}</div>
                {acc.accountType === 'SAVINGS' && acc.status === 'ACTIVE' && (
                  <span className="interest-rate-badge">{t('acc.interestAnnual')}</span>
                )}
                {acc.status === 'ACTIVE' && (
                  <div className="account-actions">
                    <Button size="sm" onClick={() => navigate('/payments')}>
                      {t('acc.transfer')}
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => navigate('/transactions')}>
                      {t('acc.history')}
                    </Button>
                    {acc.accountType === 'SAVINGS' && (
                      <Button size="sm" variant="secondary" onClick={async () => {
                        try {
                          await api.post(`/accounts/${acc.id}/accrue-interest`);
                          refetch();
                          setSuccess(t('acc.interestAccrued'));
                          setTimeout(() => setSuccess(''), 3000);
                        } catch (err: any) {
                          setError(err.response?.data?.error || t('tr.error'));
                          setTimeout(() => setError(''), 3000);
                        }
                      }}>
                        {t('acc.accrueInterest')}
                      </Button>
                    )}
                    <Button size="sm" variant="secondary" onClick={() => setCloseModal(acc.id)}>
                      {t('acc.close')}
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        );
      })()}

      {/* Create Account Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={t('acc.create')}>
        <div className="modal-form">
          <div className="select-group">
            <label className="select-label">{t('acc.type')}</label>
            <select className="select-field" value={accountType} onChange={(e) => setAccountType(e.target.value)}>
              <option value="CHECKING">{t('acc.type.checking')}</option>
              <option value="SAVINGS">{t('acc.type.savings')}</option>
            </select>
          </div>
          <div className="select-group">
            <label className="select-label">{t('acc.currency')}</label>
            <select className="select-field" value={currency} onChange={(e) => setCurrency(e.target.value)}>
              <option value="RUB">RUB (₽)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
              <option value="CNY">CNY (¥)</option>
            </select>
          </div>
          <Button onClick={handleCreate} fullWidth disabled={creating}>
            {creating ? t('acc.creating') : t('acc.create')}
          </Button>
        </div>
      </Modal>

      {/* Close Account Modal */}
      <Modal isOpen={closeModal !== null} onClose={() => { setCloseModal(null); setError(''); }} title={t('acc.closeTitle')}>
        <div className="modal-form">
          {error && <div className="transfer-error">{error}</div>}
          {closingAccount && closingAccount.balance > 0 ? (
            <>
              <p style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
                {t('acc.closeInfo')}
              </p>
              <p style={{ fontSize: 14, fontWeight: 600 }}>
                {t('loan.remaining')}: {closingAccount.balance.toLocaleString('ru-RU', { minimumFractionDigits: 2 })} {closingAccount.currency}
              </p>
              {otherActive.map(acc => (
                <div key={acc.id}
                  className={`account-select-item ${transferToId === acc.id ? 'selected' : ''}`}
                  onClick={() => setTransferToId(acc.id)}>
                  <div className="account-select-info">
                    <span className="account-select-number">...{acc.accountNumber.slice(-4)}</span>
                    <span className="account-select-balance">
                      {acc.balance.toLocaleString('ru-RU', { minimumFractionDigits: 2 })} {acc.currency}
                    </span>
                  </div>
                </div>
              ))}
            </>
          ) : (
            <p style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
              {t('acc.closeNoBalance')}
            </p>
          )}
          {salaryProject && salaryProject.isActive && salaryProject.accountId === closeModal && (
            <>
              <div className="transfer-error" style={{ background: '#fff3cd', color: '#856404', border: '1px solid #ffc107' }}>
                {t('acc.salaryWarning')}
              </div>
              <div className="select-group">
                <label className="select-label">{t('acc.salaryReassign')}</label>
                <select className="select-field" value={reassignSalaryToId || ''} onChange={e => setReassignSalaryToId(Number(e.target.value) || null)}>
                  <option value="">{t('tr.selectAccount')}</option>
                  {otherActive.map(a => (
                    <option key={a.id} value={a.id}>...{a.accountNumber.slice(-4)} — {a.balance.toLocaleString('ru-RU', { minimumFractionDigits: 2 })} {a.currency}</option>
                  ))}
                </select>
              </div>
            </>
          )}
          <Button onClick={handleClose} fullWidth disabled={closing}>
            {closing ? t('tr.processing') : t('acc.closeConfirm')}
          </Button>
        </div>
      </Modal>
    </Layout>
  );
};

export default Accounts;
