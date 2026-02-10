import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout/Layout';
import Loader from '../../components/UI/Loader';
import { transactionService } from '../../services/transactionService';
import { Transaction } from '../../types';
import './Transactions.css';

const Transactions: React.FC = () => {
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
    <Layout title="Transactions">
      <div className="transactions-header">
        <h2 style={{ fontSize: '18px', fontWeight: 700 }}>
          Transaction History ({filtered.length})
        </h2>
        <div className="transactions-filters">
          <select
            className="filter-select"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="ALL">All types</option>
            <option value="DEPOSIT">Deposits</option>
            <option value="WITHDRAWAL">Withdrawals</option>
            <option value="TRANSFER_IN">Transfers In</option>
            <option value="TRANSFER_OUT">Transfers Out</option>
          </select>
        </div>
      </div>

      {loading ? (
        <Loader />
      ) : filtered.length === 0 ? (
        <div
          className="empty-state"
          style={{
            background: 'var(--bg-card)',
            borderRadius: 'var(--radius-md)',
            padding: '48px',
          }}
        >
          No transactions found
        </div>
      ) : (
        <div className="transactions-table-container">
          <table className="transactions-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Type</th>
                <th>Description</th>
                <th>Account</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((tx) => (
                <tr key={tx.id}>
                  <td>{formatDate(tx.createdAt)}</td>
                  <td>
                    <span className={`tx-type-badge ${tx.type}`}>{tx.type}</span>
                  </td>
                  <td>{tx.description}</td>
                  <td style={{ fontFamily: 'monospace', fontSize: '12px' }}>
                    ...{tx.accountNumber.slice(-4)}
                  </td>
                  <td>
                    <span
                      className={`tx-table-amount ${
                        tx.type === 'DEPOSIT' || tx.type === 'TRANSFER_IN'
                          ? 'positive'
                          : 'negative'
                      }`}
                    >
                      {formatAmount(tx.amount, tx.type)} ₽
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
