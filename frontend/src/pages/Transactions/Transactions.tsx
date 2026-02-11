import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout/Layout';
import Loader from '../../components/UI/Loader';
import { useLang } from '../../context/LangContext';
import { transactionService } from '../../services/transactionService';
import { Transaction } from '../../types';
import './Transactions.css';

const cs = (c: string) => c === 'RUB' ? '₽' : c === 'USD' ? '$' : c === 'EUR' ? '€' : c === 'GBP' ? '£' : c === 'CNY' ? '¥' : c;

const Transactions: React.FC = () => {
  const { t } = useLang();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [filtered, setFiltered] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('ALL');

  useEffect(() => {
    transactionService
      .getAllTransactions()
      .then((data) => {
        setTransactions(data);
        setFiltered(data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (typeFilter === 'ALL') {
      setFiltered(transactions);
    } else {
      setFiltered(transactions.filter((tx) => tx.type === typeFilter));
    }
  }, [typeFilter, transactions]);

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatAmount = (amount: number, type: string) => {
    const sign = type === 'DEPOSIT' || type === 'TRANSFER_IN' ? '+' : '-';
    return `${sign}${amount.toLocaleString('ru-RU', { minimumFractionDigits: 2 })}`;
  };

  return (
    <Layout title={t('nav.transactions')}>
      <div className="transactions-header">
        <h2 style={{ fontSize: '18px', fontWeight: 700 }}>
          {t('tx.title')} ({filtered.length})
        </h2>
        <div className="transactions-filters">
          <select
            className="filter-select"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="ALL">{t('tx.allTypes')}</option>
            <option value="DEPOSIT">{t('tx.deposits')}</option>
            <option value="WITHDRAWAL">{t('tx.withdrawals')}</option>
            <option value="TRANSFER_IN">{t('tx.transfersIn')}</option>
            <option value="TRANSFER_OUT">{t('tx.transfersOut')}</option>
          </select>
        </div>
      </div>

      {loading ? (
        <Loader />
      ) : filtered.length === 0 ? (
        <div className="empty-state" style={{ background: 'var(--bg-card)', borderRadius: 'var(--radius-md)', padding: '48px' }}>
          {t('tx.empty')}
        </div>
      ) : (
        <div className="transactions-table-container">
          <table className="transactions-table">
            <thead>
              <tr>
                <th>{t('tx.date')}</th>
                <th>{t('tx.type')}</th>
                <th>{t('tx.desc')}</th>
                <th>{t('tx.account')}</th>
                <th>{t('tx.amount')}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((tx) => (
                <tr key={tx.id}>
                  <td>{formatDate(tx.createdAt)}</td>
                  <td>
                    <span className={`tx-type-badge ${tx.type}`}>{tx.type}</span>
                  </td>
                  <td className="description-cell">{tx.description}</td>
                  <td style={{ fontFamily: 'monospace', fontSize: '12px' }}>
                    ...{tx.accountNumber.slice(-4)}
                  </td>
                  <td>
                    <span
                      className={`tx-table-amount ${
                        tx.type === 'DEPOSIT' || tx.type === 'TRANSFER_IN' ? 'positive' : 'negative'
                      }`}
                    >
                      {formatAmount(tx.amount, tx.type)} {cs(tx.currency || 'RUB')}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Layout>
  );
};

export default Transactions;
