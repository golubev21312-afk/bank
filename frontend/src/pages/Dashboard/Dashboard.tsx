import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../../components/Layout/Layout';
import Loader from '../../components/UI/Loader';
import { useAccounts } from '../../hooks/useAccounts';
import { useLang } from '../../context/LangContext';
import { transactionService } from '../../services/transactionService';
import { Transaction } from '../../types';
import './Dashboard.css';

const Dashboard: React.FC = () => {
  const { accounts, loading, totalBalance } = useAccounts();
  const { t } = useLang();
  const [recentTx, setRecentTx] = useState<Transaction[]>([]);
  const [txLoading, setTxLoading] = useState(true);

  useEffect(() => {
    transactionService
      .getRecentTransactions()
      .then(setRecentTx)
      .catch(() => {})
      .finally(() => setTxLoading(false));
  }, []);

  const formatAmount = (amount: number, type: string) => {
    const sign = type === 'DEPOSIT' || type === 'TRANSFER_IN' ? '+' : '-';
    return `${sign}${amount.toLocaleString('ru-RU', { minimumFractionDigits: 2 })}`;
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) return <Layout title={t('nav.dashboard')}><Loader /></Layout>;

  return (
    <Layout title={t('nav.dashboard')}>
      <div className="dashboard-grid">
        <div className="stat-card">
          <div className="stat-card-label">{t('dash.totalBalance')}</div>
          <div className="stat-card-value primary">
            {totalBalance.toLocaleString('ru-RU', { minimumFractionDigits: 2 })} ₽
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">{t('dash.activeAccounts')}</div>
          <div className="stat-card-value">
            {accounts.filter((a) => a.status === 'ACTIVE').length}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">{t('dash.transactions')}</div>
          <div className="stat-card-value">{recentTx.length}</div>
        </div>
      </div>

      <div className="dashboard-section">
        <div className="dashboard-section-header">
          <h2 className="dashboard-section-title">{t('dash.quickActions')}</h2>
        </div>
        <div className="dashboard-actions">
          <Link to="/accounts" className="action-card">
            <span className="action-icon">🏦</span>
            <span className="action-label">{t('dash.newAccount')}</span>
          </Link>
          <Link to="/transfer" className="action-card">
            <span className="action-icon">💸</span>
            <span className="action-label">{t('nav.transfer')}</span>
          </Link>
          <Link to="/cards" className="action-card">
            <span className="action-icon">💳</span>
            <span className="action-label">{t('nav.cards')}</span>
          </Link>
          <Link to="/transactions" className="action-card">
            <span className="action-icon">📋</span>
            <span className="action-label">{t('nav.transactions')}</span>
          </Link>
        </div>
      </div>

      <div className="dashboard-section">
        <div className="dashboard-section-header">
          <h2 className="dashboard-section-title">{t('dash.recentTx')}</h2>
          <Link to="/transactions" className="action-label" style={{ color: 'var(--primary)' }}>
            {t('dash.viewAll')}
          </Link>
        </div>
        {txLoading ? (
          <Loader />
        ) : recentTx.length === 0 ? (
          <div className="empty-state">{t('dash.noTx')}</div>
        ) : (
          <div className="tx-list">
            {recentTx.map((tx) => (
              <div key={tx.id} className="tx-item">
                <div className="tx-info">
                  <span className="tx-desc">{tx.description}</span>
                  <span className="tx-date">{formatDate(tx.createdAt)}</span>
                </div>
                <span
                  className={`tx-amount ${
                    tx.type === 'DEPOSIT' || tx.type === 'TRANSFER_IN'
                      ? 'positive'
                      : 'negative'
                  }`}
                >
                  {formatAmount(tx.amount, tx.type)} ₽
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Dashboard;
