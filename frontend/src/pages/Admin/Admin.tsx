import React, { useState, useEffect, useCallback } from 'react';
import Layout from '../../components/Layout/Layout';
import Loader from '../../components/UI/Loader';
import Input from '../../components/UI/Input';
import Button from '../../components/UI/Button';
import { useAuth } from '../../hooks/useAuth';
import { useLang } from '../../context/LangContext';
import { adminService } from '../../services/adminService';
import { AdminUser, AdminStats, AdminTransactionsResponse, Announcement } from '../../types';
import api from '../../api/axios';
import './Admin.css';

const Admin: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLang();
  const [tab, setTab] = useState<'users' | 'stats' | 'transactions' | 'announcements'>('users');
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [txData, setTxData] = useState<AdminTransactionsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedUser, setExpandedUser] = useState<number | null>(null);
  const [userDetails, setUserDetails] = useState<any>(null);
  const [search, setSearch] = useState('');
  const [txPage, setTxPage] = useState(1);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [annTitle, setAnnTitle] = useState('');
  const [annMessage, setAnnMessage] = useState('');
  const isAdmin = user?.role === 'admin';

  const loadTransactions = useCallback(async () => {
    try {
      const data = await adminService.getTransactions(txPage, 20, search);
      setTxData(data);
    } catch (err) {
      console.error(err);
    }
  }, [txPage, search]);

  useEffect(() => {
    if (!isAdmin) return;
    const loadData = async () => {
      setLoading(true);
      try {
        if (tab === 'users') {
          const data = await adminService.getUsers();
          setUsers(data);
        } else if (tab === 'stats') {
          const data = await adminService.getStats();
          setStats(data);
        } else if (tab === 'announcements') {
          const data = await adminService.getAnnouncements();
          setAnnouncements(data);
        } else {
          await loadTransactions();
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [tab, isAdmin, loadTransactions]);

  useEffect(() => {
    if (!isAdmin || tab !== 'transactions') return;
    loadTransactions();
  }, [txPage, search, isAdmin, tab, loadTransactions]);

  if (!isAdmin) {
    return (
      <Layout title={t('nav.admin')}>
        <div className="admin-access-denied">{t('admin.accessDenied')}</div>
      </Layout>
    );
  }

  const handleExpand = async (userId: number) => {
    if (expandedUser === userId) {
      setExpandedUser(null);
      setUserDetails(null);
      return;
    }
    try {
      const details = await adminService.getUser(userId);
      setUserDetails(details);
      setExpandedUser(userId);
    } catch (err) {
      console.error(err);
    }
  };

  const handleBlock = async (userId: number, blocked: boolean) => {
    try {
      await adminService.blockUser(userId, blocked);
      setUsers(users.map(u => u.id === userId ? { ...u, isBlocked: blocked } : u));
    } catch (err) {
      console.error(err);
    }
  };

  const handleRole = async (userId: number, role: string) => {
    try {
      await adminService.changeRole(userId, role);
      setUsers(users.map(u => u.id === userId ? { ...u, role } : u));
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (userId: number) => {
    if (!window.confirm(t('admin.deleteConfirm'))) return;
    try {
      await adminService.deleteUser(userId);
      setUsers(users.filter(u => u.id !== userId));
    } catch (err) {
      console.error(err);
    }
  };

  const handleReverse = async (txId: number) => {
    if (!window.confirm(t('admin.reverseConfirm'))) return;
    try {
      await adminService.reverseTransaction(txId);
      loadTransactions();
    } catch (err) {
      console.error(err);
    }
  };

  const handleExportCsv = async () => {
    try {
      const response = await api.get('/admin/transactions/export', {
        params: search ? { search } : {},
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'transactions.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateAnnouncement = async () => {
    if (!annTitle || !annMessage) return;
    try {
      const ann = await adminService.createAnnouncement(annTitle, annMessage);
      setAnnouncements([ann, ...announcements]);
      setAnnTitle('');
      setAnnMessage('');
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteAnnouncement = async (id: number) => {
    try {
      await adminService.deleteAnnouncement(id);
      setAnnouncements(announcements.map(a => a.id === id ? { ...a, isActive: false } : a));
    } catch (err) {
      console.error(err);
    }
  };

  const renderUsers = () => (
    <div className="table-wrapper">
      <table className="admin-table">
        <thead>
          <tr>
            <th>{t('admin.email')}</th>
            <th>{t('admin.name')}</th>
            <th className="col-phone">{t('admin.phone')}</th>
            <th>{t('admin.accountsCount')}</th>
            <th>{t('admin.totalBalance')}</th>
            <th>{t('admin.role')}</th>
            <th>{t('admin.actions')}</th>
          </tr>
        </thead>
        <tbody>
          {users.map(u => (
            <React.Fragment key={u.id}>
              <tr>
                <td>
                  {u.email}
                  {u.isBlocked && <span className="admin-blocked-badge" style={{ marginLeft: 8 }}>{t('admin.blocked')}</span>}
                </td>
                <td>{u.firstName} {u.lastName}</td>
                <td className="col-phone">{u.phone || '\u2014'}</td>
                <td>{u.accountsCount}</td>
                <td>{u.totalBalance.toLocaleString('ru-RU', { minimumFractionDigits: 2 })}</td>
                <td>
                  <span className={`admin-role-badge ${u.role}`}>{u.role}</span>
                </td>
                <td>
                  <div className="admin-actions">
                    <button onClick={() => handleBlock(u.id, !u.isBlocked)} className={u.isBlocked ? '' : 'danger'}>
                      {u.isBlocked ? t('admin.unblock') : t('admin.block')}
                    </button>
                    <button onClick={() => handleRole(u.id, u.role === 'admin' ? 'user' : 'admin')}>
                      {u.role === 'admin' ? t('admin.removeAdmin') : t('admin.makeAdmin')}
                    </button>
                    <button onClick={() => handleExpand(u.id)}>
                      {t('admin.details')}
                    </button>
                    <button className="danger" onClick={() => handleDelete(u.id)} style={{ color: '#dc3545' }}>
                      {t('admin.delete')}
                    </button>
                  </div>
                </td>
              </tr>
              {expandedUser === u.id && userDetails && (
                <tr className="admin-detail-row">
                  <td colSpan={7}>
                    {userDetails.accounts?.length > 0 && (
                      <div className="admin-detail-section">
                        <h4>{t('nav.accounts')}</h4>
                        <div className="admin-detail-list">
                          {userDetails.accounts.map((a: any) => (
                            <div key={a.id} className="admin-detail-item">
                              {a.accountNumber} | {a.accountType} | {a.balance.toLocaleString('ru-RU', { minimumFractionDigits: 2 })} {a.currency} | {a.status}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {userDetails.loans?.length > 0 && (
                      <div className="admin-detail-section">
                        <h4>{t('nav.loans')}</h4>
                        <div className="admin-detail-list">
                          {userDetails.loans.map((l: any) => (
                            <div key={l.id} className="admin-detail-item">
                              {l.amount.toLocaleString('ru-RU')} | {l.interestRate}% | {l.status} | {t('loan.remaining')}: {l.remainingAmount.toLocaleString('ru-RU')}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {userDetails.cards?.length > 0 && (
                      <div className="admin-detail-section">
                        <h4>{t('nav.cards')}</h4>
                        <div className="admin-detail-list">
                          {userDetails.cards.map((c: any) => (
                            <div key={c.id} className="admin-detail-item">
                              {c.cardNumber} | {c.cardType} | {c.status}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {!userDetails.accounts?.length && !userDetails.loans?.length && !userDetails.cards?.length && (
                      <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{'\u2014'}</p>
                    )}
                  </td>
                </tr>
              )}
            </React.Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );

  const renderStats = () => {
    if (!stats) return null;
    const items = [
      { label: t('admin.totalUsers'), value: stats.totalUsers },
      { label: t('admin.totalAccounts'), value: stats.totalAccounts },
      { label: t('admin.activeAccounts'), value: stats.activeAccounts },
      { label: t('admin.systemBalance'), value: stats.systemBalance.toLocaleString('ru-RU', { minimumFractionDigits: 2 }) + ' \u20bd' },
      { label: t('admin.totalTransactions'), value: stats.totalTransactions },
      { label: t('admin.transactionVolume'), value: stats.transactionVolume.toLocaleString('ru-RU', { minimumFractionDigits: 2 }) + ' \u20bd' },
      { label: t('admin.totalLoans'), value: stats.totalLoans },
      { label: t('admin.activeLoans'), value: stats.activeLoans },
      { label: t('admin.loanVolume'), value: stats.loanVolume.toLocaleString('ru-RU', { minimumFractionDigits: 2 }) + ' \u20bd' },
    ];
    return (
      <div className="admin-stats-grid">
        {items.map((item, i) => (
          <div key={i} className="admin-stat-card">
            <div className="stat-label">{item.label}</div>
            <div className="stat-value">{item.value}</div>
          </div>
        ))}
      </div>
    );
  };

  const renderTransactions = () => {
    if (!txData) return null;
    const totalPages = Math.ceil(txData.total / txData.limit);

    return (
      <>
        <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            className="admin-search"
            placeholder={t('admin.search')}
            value={search}
            onChange={e => { setSearch(e.target.value); setTxPage(1); }}
            style={{ marginBottom: 0 }}
          />
          <Button size="sm" variant="secondary" onClick={handleExportCsv}>
            {t('admin.exportCsv')}
          </Button>
        </div>
        <div className="table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>{t('admin.user')}</th>
                <th>{t('tx.account')}</th>
                <th>{t('tx.type')}</th>
                <th>{t('tx.amount')}</th>
                <th>{t('tx.desc')}</th>
                <th className="col-created">{t('tx.date')}</th>
                <th>{t('admin.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {txData.transactions.map((tx: any) => (
                <tr key={tx.id}>
                  <td>{tx.id}</td>
                  <td>{tx.userName}<br /><small style={{ color: 'var(--text-secondary)' }}>{tx.userEmail}</small></td>
                  <td>...{tx.accountNumber?.slice(-4)}</td>
                  <td>{tx.type}</td>
                  <td style={{ color: tx.type.includes('IN') || tx.type === 'DEPOSIT' ? 'var(--success)' : 'var(--danger, #dc3545)' }}>
                    {tx.type.includes('IN') || tx.type === 'DEPOSIT' ? '+' : '-'}{tx.amount.toLocaleString('ru-RU', { minimumFractionDigits: 2 })}
                  </td>
                  <td>{tx.description || '\u2014'}</td>
                  <td className="col-created">{new Date(tx.createdAt).toLocaleString('ru-RU')}</td>
                  <td>
                    <div className="admin-actions">
                      {!(tx.description && tx.description.includes('Reversal')) && (
                        <button className="danger" onClick={() => handleReverse(tx.id)}>
                          {t('admin.reverse')}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="admin-pagination">
            <button disabled={txPage <= 1} onClick={() => setTxPage(txPage - 1)}>{t('admin.prevPage')}</button>
            <span>{txPage} / {totalPages}</span>
            <button disabled={txPage >= totalPages} onClick={() => setTxPage(txPage + 1)}>{t('admin.nextPage')}</button>
          </div>
        )}
      </>
    );
  };

  const renderAnnouncements = () => (
    <div>
      <div style={{ background: 'var(--bg-card)', borderRadius: 'var(--radius-md)', padding: 24, marginBottom: 24, boxShadow: 'var(--shadow-sm)' }}>
        <h3 style={{ marginBottom: 16, fontSize: 16 }}>{t('announce.new')}</h3>
        <div className="modal-form">
          <Input label={t('announce.titleLabel')} value={annTitle} onChange={e => setAnnTitle(e.target.value)} />
          <div className="select-group">
            <label className="select-label">{t('announce.messageLabel')}</label>
            <textarea
              className="select-field"
              rows={3}
              value={annMessage}
              onChange={e => setAnnMessage(e.target.value)}
              style={{ resize: 'vertical' }}
            />
          </div>
          <Button onClick={handleCreateAnnouncement} disabled={!annTitle || !annMessage}>
            {t('announce.publish')}
          </Button>
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {announcements.map(ann => (
          <div key={ann.id} style={{
            background: ann.isActive ? 'var(--bg-card)' : 'var(--bg-secondary, #f8f9fa)',
            borderRadius: 'var(--radius-md)',
            padding: '16px 20px',
            boxShadow: 'var(--shadow-sm)',
            opacity: ann.isActive ? 1 : 0.6,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 12,
          }}>
            <div>
              <div style={{ fontWeight: 600, marginBottom: 4 }}>{ann.title}</div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{ann.message}</div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 4 }}>
                {new Date(ann.createdAt).toLocaleString('ru-RU')}
              </div>
            </div>
            {ann.isActive && (
              <button
                onClick={() => handleDeleteAnnouncement(ann.id)}
                style={{ background: 'none', border: 'none', color: '#dc3545', cursor: 'pointer', fontSize: 18, flexShrink: 0 }}
              >
                &times;
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <Layout title={t('nav.admin')}>
      <div className="admin-tabs">
        <button className={`admin-tab ${tab === 'users' ? 'active' : ''}`} onClick={() => setTab('users')}>
          {t('admin.users')}
        </button>
        <button className={`admin-tab ${tab === 'stats' ? 'active' : ''}`} onClick={() => setTab('stats')}>
          {t('admin.statistics')}
        </button>
        <button className={`admin-tab ${tab === 'transactions' ? 'active' : ''}`} onClick={() => setTab('transactions')}>
          {t('admin.transactions')}
        </button>
        <button className={`admin-tab ${tab === 'announcements' ? 'active' : ''}`} onClick={() => setTab('announcements')}>
          {t('announce.title')}
        </button>
      </div>

      {loading ? <Loader /> : (
        <>
          {tab === 'users' && renderUsers()}
          {tab === 'stats' && renderStats()}
          {tab === 'transactions' && renderTransactions()}
          {tab === 'announcements' && renderAnnouncements()}
        </>
      )}
    </Layout>
  );
};

export default Admin;
