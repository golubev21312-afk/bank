import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../../components/Layout/Layout';
import Button from '../../components/UI/Button';
import Modal from '../../components/UI/Modal';
import Input from '../../components/UI/Input';
import Loader from '../../components/UI/Loader';
import { useAccounts } from '../../hooks/useAccounts';
import { useLang } from '../../context/LangContext';
import { transactionService } from '../../services/transactionService';
import { exchangeService } from '../../services/exchangeService';
import { loanService } from '../../services/loanService';
import { stockService } from '../../services/stockService';
import { Transaction, ExchangeRate, Loan, UserStock, SalaryProject, Announcement } from '../../types';
import api from '../../api/axios';
import './Dashboard.css';

const Dashboard: React.FC = () => {
  const { accounts, loading, totalBalance, balancesByCurrency, refetch } = useAccounts();
  const { t } = useLang();
  const [recentTx, setRecentTx] = useState<Transaction[]>([]);
  const [txLoading, setTxLoading] = useState(true);
  const [rates, setRates] = useState<ExchangeRate[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [portfolio, setPortfolio] = useState<UserStock[]>([]);
  const [salary, setSalary] = useState<SalaryProject | null>(null);
  const [salaryModal, setSalaryModal] = useState(false);
  const [salaryForm, setSalaryForm] = useState({ employerName: '', salaryAmount: '', payDay: '10', accountId: '' });
  const [salarySubmitting, setSalarySubmitting] = useState(false);
  const [viewCurrency, setViewCurrency] = useState('RUB');
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [dismissedAnn, setDismissedAnn] = useState<number[]>(() => {
    try { return JSON.parse(localStorage.getItem('dismissedAnnouncements') || '[]'); } catch { return []; }
  });

  useEffect(() => {
    transactionService.getRecentTransactions().then(setRecentTx).catch(() => {}).finally(() => setTxLoading(false));
    exchangeService.getRates().then(setRates).catch(() => {});
    loanService.getLoans().then(setLoans).catch(() => {});
    stockService.getPortfolio().then(setPortfolio).catch(() => {});
    api.get('/salary').then(r => setSalary(r.data)).catch(() => {});
    api.get('/announcements/active').then(r => setAnnouncements(r.data || [])).catch(() => {});
  }, []);

  const dismissAnnouncement = (id: number) => {
    const newDismissed = [...dismissedAnn, id];
    setDismissedAnn(newDismissed);
    localStorage.setItem('dismissedAnnouncements', JSON.stringify(newDismissed));
  };

  const visibleAnnouncements = announcements.filter(a => !dismissedAnn.includes(a.id));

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

  const handleAccrueSalary = async () => {
    try {
      await api.post('/salary/accrue');
      refetch();
      transactionService.getRecentTransactions().then(setRecentTx);
    } catch (err) {}
  };

  const handleConnectSalary = async () => {
    if (!salaryForm.employerName || !salaryForm.salaryAmount || !salaryForm.accountId) return;
    setSalarySubmitting(true);
    try {
      const res = await api.post('/salary', {
        accountId: parseInt(salaryForm.accountId),
        employerName: salaryForm.employerName,
        salaryAmount: parseFloat(salaryForm.salaryAmount),
        payDay: parseInt(salaryForm.payDay),
      });
      setSalary(res.data);
      setSalaryModal(false);
    } catch (err) {} finally {
      setSalarySubmitting(false);
    }
  };

  const cs = (c: string) => c === 'RUB' ? '₽' : c === 'USD' ? '$' : c === 'EUR' ? '€' : c === 'GBP' ? '£' : c === 'CNY' ? '¥' : c;

  // Convert amount from one currency to another using loaded rates
  const convert = (amount: number, from: string, to: string): number => {
    if (from === to) return amount;
    const rate = rates.find(r => r.fromCurrency === from && r.toCurrency === to);
    if (rate) return amount * rate.rate;
    // Try reverse
    const reverse = rates.find(r => r.fromCurrency === to && r.toCurrency === from);
    if (reverse) return amount / reverse.rate;
    return amount;
  };

  // Total balance converted to viewCurrency
  const totalConverted = Object.entries(balancesByCurrency).reduce((sum, [cur, bal]) => {
    return sum + convert(bal, cur, viewCurrency);
  }, 0);

  const availableCurrencies = ['RUB', 'USD', 'EUR', 'GBP', 'CNY'];
  const mainRates = rates.filter(r => r.toCurrency === 'RUB');
  const activeLoans = loans.filter(l => l.status === 'ACTIVE');
  const nextLoan = activeLoans.sort((a, b) =>
    new Date(a.nextPaymentDate).getTime() - new Date(b.nextPaymentDate).getTime()
  )[0];
  const portfolioByCurrency = portfolio.reduce<Record<string, number>>((acc, p) => {
    acc[p.currency] = (acc[p.currency] || 0) + p.totalValue;
    return acc;
  }, {});

  if (loading) return <Layout title={t('nav.dashboard')}><Loader /></Layout>;

  const activeAccounts = accounts.filter(a => a.status === 'ACTIVE');

  return (
    <Layout title={t('nav.dashboard')}>
      {visibleAnnouncements.map(ann => (
        <div key={ann.id} style={{ background: '#fff3cd', color: '#856404', border: '1px solid #ffc107', borderRadius: 'var(--radius-md)', padding: '12px 16px', marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div>
            <div style={{ fontWeight: 700, marginBottom: 4 }}>{ann.title}</div>
            <div style={{ fontSize: 13 }}>{ann.message}</div>
          </div>
          <button onClick={() => dismissAnnouncement(ann.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, color: '#856404', flexShrink: 0 }}>✕</button>
        </div>
      ))}
      <div className="dashboard-grid">
        <div className="stat-card stat-card-wide">
          <div className="stat-card-top-row">
            <div className="stat-card-label">{t('dash.totalBalance')}</div>
            <div className="currency-switcher">
              {availableCurrencies.map(cur => (
                <button key={cur}
                  className={`currency-btn ${viewCurrency === cur ? 'active' : ''}`}
                  onClick={() => setViewCurrency(cur)}>
                  {cs(cur)}
                </button>
              ))}
            </div>
          </div>
          <div className="stat-card-value primary total-converted">
            {totalConverted.toLocaleString('ru-RU', { minimumFractionDigits: 2 })} {cs(viewCurrency)}
          </div>
          {Object.keys(balancesByCurrency).length > 1 && (
            <div className="stat-card-breakdown">
              {Object.entries(balancesByCurrency).map(([cur, bal]) => (
                <span key={cur} className="breakdown-item">
                  {bal.toLocaleString('ru-RU', { minimumFractionDigits: 2 })} {cs(cur)}
                </span>
              ))}
            </div>
          )}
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

      {/* Salary Widget */}
      <div className="dashboard-section">
        <div className="dashboard-section-header">
          <h2 className="dashboard-section-title">{t('dash.salary')}</h2>
        </div>
        {salary ? (
          <div className="salary-widget">
            <div className="salary-info">
              <span className="salary-employer">{salary.employerName}</span>
              <span className="salary-amount">
                {salary.salaryAmount.toLocaleString('ru-RU')} / {t('salary.payDay')}: {salary.payDay}
              </span>
            </div>
            <Button size="sm" onClick={handleAccrueSalary}>{t('dash.salaryAccrue')}</Button>
          </div>
        ) : (
          <div className="salary-widget">
            <span className="salary-none">{t('dash.salaryNone')}</span>
            <Button size="sm" onClick={() => setSalaryModal(true)}>{t('dash.connectSalary')}</Button>
          </div>
        )}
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
          <Link to="/payments" className="action-card">
            <span className="action-icon">💸</span>
            <span className="action-label">{t('nav.payments')}</span>
          </Link>
          <Link to="/loans" className="action-card">
            <span className="action-icon">💰</span>
            <span className="action-label">{t('nav.loans')}</span>
          </Link>
          <Link to="/exchange" className="action-card">
            <span className="action-icon">💱</span>
            <span className="action-label">{t('nav.exchange')}</span>
          </Link>
          <Link to="/stocks" className="action-card">
            <span className="action-icon">📈</span>
            <span className="action-label">{t('nav.stocks')}</span>
          </Link>
          <Link to="/cards" className="action-card">
            <span className="action-icon">💳</span>
            <span className="action-label">{t('nav.cards')}</span>
          </Link>
        </div>
      </div>

      <div className="dashboard-widgets-row">
        {/* Exchange Rates Widget */}
        {mainRates.length > 0 && (
          <div className="dashboard-section widget-half">
            <div className="dashboard-section-header">
              <h2 className="dashboard-section-title">{t('dash.exchangeRates')}</h2>
              <Link to="/exchange" className="action-label" style={{ color: 'var(--primary)' }}>
                {t('dash.viewAll')}
              </Link>
            </div>
            <div className="widget-rates">
              {mainRates.map(rate => (
                <div key={rate.id} className="widget-rate-row">
                  <span className="widget-rate-currency">{rate.fromCurrency}</span>
                  <span className="widget-rate-value">{rate.rate.toFixed(2)} {cs(rate.toCurrency)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Next Loan Payment Widget */}
        {nextLoan && (
          <div className="dashboard-section widget-half">
            <div className="dashboard-section-header">
              <h2 className="dashboard-section-title">{t('dash.nextLoan')}</h2>
              <Link to="/loans" className="action-label" style={{ color: 'var(--primary)' }}>
                {t('dash.viewAll')}
              </Link>
            </div>
            <div className="widget-loan">
              <div className="widget-loan-amount">
                {nextLoan.monthlyPayment.toLocaleString('ru-RU', { minimumFractionDigits: 2 })} {cs(accounts.find(a => a.id === nextLoan.accountId)?.currency || 'RUB')}
              </div>
              <div className="widget-loan-date">{new Date(nextLoan.nextPaymentDate).toLocaleDateString('ru-RU')}</div>
              <div className="widget-loan-remaining">
                {t('loan.remaining')}: {nextLoan.remainingAmount.toLocaleString('ru-RU', { minimumFractionDigits: 2 })} {cs(accounts.find(a => a.id === nextLoan.accountId)?.currency || 'RUB')}
              </div>
            </div>
          </div>
        )}

        {/* Portfolio Widget */}
        {portfolio.length > 0 && (
          <div className="dashboard-section widget-half">
            <div className="dashboard-section-header">
              <h2 className="dashboard-section-title">{t('dash.portfolio')}</h2>
              <Link to="/stocks" className="action-label" style={{ color: 'var(--primary)' }}>
                {t('dash.viewAll')}
              </Link>
            </div>
            <div className="widget-portfolio">
              {Object.entries(portfolioByCurrency).map(([cur, val]) => (
                <div key={cur} className="widget-portfolio-total">{val.toLocaleString('ru-RU', { minimumFractionDigits: 2 })} {cs(cur)}</div>
              ))}
              <div className="widget-portfolio-stocks">
                {portfolio.slice(0, 3).map(s => (
                  <span key={s.id} className="widget-portfolio-chip">{s.symbol} x{s.quantity}</span>
                ))}
              </div>
            </div>
          </div>
        )}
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
                  {formatAmount(tx.amount, tx.type)} {cs(tx.currency || accounts.find(a => a.id === tx.accountId)?.currency || 'RUB')}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Salary Connect Modal */}
      <Modal isOpen={salaryModal} onClose={() => setSalaryModal(false)} title={t('salary.connect')}>
        <div className="modal-form">
          <Input label={t('salary.employer')} placeholder="OOO Company"
            value={salaryForm.employerName} onChange={e => setSalaryForm({ ...salaryForm, employerName: e.target.value })} required />
          <Input label={t('salary.amount')} type="number" placeholder="100000" min="1"
            value={salaryForm.salaryAmount} onChange={e => setSalaryForm({ ...salaryForm, salaryAmount: e.target.value })} required />
          <div className="select-group">
            <label className="select-label">{t('salary.payDay')}</label>
            <select className="select-field" value={salaryForm.payDay}
              onChange={e => setSalaryForm({ ...salaryForm, payDay: e.target.value })}>
              {Array.from({ length: 28 }, (_, i) => i + 1).map(d => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
          <div className="select-group">
            <label className="select-label">{t('tr.selectAccount')}</label>
            <select className="select-field" value={salaryForm.accountId}
              onChange={e => setSalaryForm({ ...salaryForm, accountId: e.target.value })}>
              <option value="">{t('tr.selectAccount')}</option>
              {activeAccounts.map(acc => (
                <option key={acc.id} value={acc.id}>
                  ...{acc.accountNumber.slice(-4)} ({acc.currency})
                </option>
              ))}
            </select>
          </div>
          <Button onClick={handleConnectSalary} fullWidth disabled={salarySubmitting || !salaryForm.employerName || !salaryForm.salaryAmount || !salaryForm.accountId}>
            {salarySubmitting ? t('tr.processing') : t('dash.connectSalary')}
          </Button>
        </div>
      </Modal>
    </Layout>
  );
};

export default Dashboard;
