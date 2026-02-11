import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout/Layout';
import Button from '../../components/UI/Button';
import Modal from '../../components/UI/Modal';
import Input from '../../components/UI/Input';
import Loader from '../../components/UI/Loader';
import { useAccounts } from '../../hooks/useAccounts';
import { useLang } from '../../context/LangContext';
import { loanService } from '../../services/loanService';
import { Loan } from '../../types';
import './Loans.css';

const Loans: React.FC = () => {
  const { accounts, refetch: refetchAccounts } = useAccounts();
  const { t } = useLang();
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [detailLoan, setDetailLoan] = useState<Loan | null>(null);
  const [amount, setAmount] = useState('');
  const [termMonths, setTermMonths] = useState('12');
  const [selectedAccount, setSelectedAccount] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [payModalLoan, setPayModalLoan] = useState<Loan | null>(null);
  const [payAmount, setPayAmount] = useState('');

  const fetchLoans = async () => {
    try {
      const data = await loanService.getLoans();
      setLoans(data);
    } catch (err) {} finally { setLoading(false); }
  };

  useEffect(() => { fetchLoans(); }, []);

  const calculateMonthly = () => {
    const s = parseFloat(amount) || 0;
    const n = parseInt(termMonths) || 12;
    const r = 15.0 / 12 / 100;
    if (s <= 0 || n <= 0) return 0;
    return s * (r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  };

  const handleCreate = async () => {
    if (!selectedAccount || !amount || !termMonths) return;
    setCreating(true);
    setError('');
    try {
      await loanService.createLoan(parseFloat(amount), parseInt(termMonths), selectedAccount);
      setModalOpen(false);
      setAmount('');
      setTermMonths('12');
      setSelectedAccount(null);
      fetchLoans();
      refetchAccounts();
      setSuccess(t('loan.created'));
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.error || t('tr.error'));
    } finally {
      setCreating(false);
    }
  };

  const openPayModal = (loan: Loan) => {
    setPayModalLoan(loan);
    setPayAmount(loan.monthlyPayment.toFixed(2));
    setError('');
  };

  const handlePay = async () => {
    if (!payModalLoan) return;
    const amt = parseFloat(payAmount);
    if (!amt || amt <= 0) return;
    setPaying(true);
    setError('');
    try {
      await loanService.payLoan(payModalLoan.id, amt);
      setPayModalLoan(null);
      setPayAmount('');
      fetchLoans();
      refetchAccounts();
      if (detailLoan && detailLoan.id === payModalLoan.id) {
        const updated = await loanService.getLoan(payModalLoan.id);
        setDetailLoan(updated);
      }
      setSuccess(t('loan.paymentSuccess'));
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.error || t('tr.error'));
    } finally {
      setPaying(false);
    }
  };

  const handlePayoff = async (loan: Loan) => {
    if (!window.confirm(t('loan.payoffConfirm'))) return;
    setPaying(true);
    setError('');
    try {
      await loanService.payoffLoan(loan.id);
      setPayModalLoan(null);
      fetchLoans();
      refetchAccounts();
      setSuccess(t('loan.paymentSuccess'));
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.error || t('tr.error'));
    } finally {
      setPaying(false);
    }
  };

  const openDetail = async (loan: Loan) => {
    try {
      const detail = await loanService.getLoan(loan.id);
      setDetailLoan(detail);
    } catch (err) {}
  };

  const progressPercent = (loan: Loan) => {
    return Math.round(((loan.amount - loan.remainingAmount) / loan.amount) * 100);
  };

  if (loading) return <Layout title={t('nav.loans')}><Loader /></Layout>;

  const cs = (c: string) => c === 'RUB' ? '₽' : c === 'USD' ? '$' : c === 'EUR' ? '€' : c === 'GBP' ? '£' : c === 'CNY' ? '¥' : c;
  const loanCurrency = (loan: Loan) => cs(accounts.find(a => a.id === loan.accountId)?.currency || 'RUB');
  const activeAccounts = accounts.filter(a => a.status === 'ACTIVE');

  return (
    <Layout title={t('nav.loans')}>
      <div className="loans-header">
        <h2 className="loans-title">{t('loan.title')}</h2>
        <Button onClick={() => setModalOpen(true)}>{t('loan.new')}</Button>
      </div>

      {success && <div className="transfer-success" style={{ marginBottom: 16 }}>{success}</div>}
      {error && !payModalLoan && <div className="transfer-error" style={{ marginBottom: 16 }}>{error}</div>}

      {loans.length === 0 ? (
        <div className="empty-state" style={{ background: 'var(--bg-card)', borderRadius: 'var(--radius-md)', padding: '48px' }}>
          {t('loan.empty')}
        </div>
      ) : (
        <div className="loans-grid">
          {loans.map(loan => (
            <div key={loan.id} className="loan-card">
              <div className="loan-card-top">
                <span className="loan-amount">{loan.amount.toLocaleString('ru-RU')} {loanCurrency(loan)}</span>
                <span className={`loan-status ${loan.status}`}>{loan.status}</span>
              </div>
              <div className="loan-info-row">
                <span>{t('loan.rate')}: {loan.interestRate}%</span>
                <span>{t('loan.term')}: {loan.termMonths} {t('loan.months')}</span>
              </div>
              <div className="loan-progress-bar">
                <div className="loan-progress-fill" style={{ width: `${progressPercent(loan)}%` }} />
              </div>
              <div className="loan-info-row">
                <span>{t('loan.paid')}: {progressPercent(loan)}%</span>
                <span>{t('loan.remaining')}: {loan.remainingAmount.toLocaleString('ru-RU', { minimumFractionDigits: 2 })} {loanCurrency(loan)}</span>
              </div>
              <div className="loan-info-row">
                <span>{t('loan.monthly')}: {loan.monthlyPayment.toLocaleString('ru-RU', { minimumFractionDigits: 2 })} {loanCurrency(loan)}</span>
                <span>{t('loan.nextPayment')}: {new Date(loan.nextPaymentDate).toLocaleDateString('ru-RU')}</span>
              </div>
              <div className="loan-actions">
                {loan.status === 'ACTIVE' && (
                  <Button size="sm" onClick={() => openPayModal(loan)} disabled={paying}>
                    {t('loan.pay')}
                  </Button>
                )}
                <Button size="sm" variant="secondary" onClick={() => openDetail(loan)}>
                  {t('loan.details')}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Loan Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={t('loan.newTitle')}>
        <div className="modal-form">
          <div>
            <label className="select-label" style={{ marginBottom: 8, display: 'block' }}>{t('tr.selectAccount')}</label>
            {activeAccounts.map(acc => (
              <div key={acc.id}
                className={`account-select-item ${selectedAccount === acc.id ? 'selected' : ''}`}
                onClick={() => setSelectedAccount(acc.id)}>
                <div className="account-select-info">
                  <span className="account-select-number">...{acc.accountNumber.slice(-4)}</span>
                  <span className="account-select-balance">
                    {acc.balance.toLocaleString('ru-RU', { minimumFractionDigits: 2 })} {cs(acc.currency)}
                  </span>
                </div>
              </div>
            ))}
          </div>
          <Input label={t('loan.amountLabel')} type="number" placeholder="100000" min="10000" step="1000"
            value={amount} onChange={e => setAmount(e.target.value)} />
          <div className="select-group">
            <label className="select-label">{t('loan.termLabel')}</label>
            <select className="select-field" value={termMonths} onChange={e => setTermMonths(e.target.value)}>
              <option value="6">6 {t('loan.months')}</option>
              <option value="12">12 {t('loan.months')}</option>
              <option value="24">24 {t('loan.months')}</option>
              <option value="36">36 {t('loan.months')}</option>
              <option value="60">60 {t('loan.months')}</option>
            </select>
          </div>
          {amount && parseFloat(amount) > 0 && (
            <div className="loan-calculator">
              <div className="loan-calc-label">{t('loan.monthlyCalc')}:</div>
              <div className="loan-calc-value">
                {calculateMonthly().toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {cs(accounts.find(a => a.id === selectedAccount)?.currency || 'RUB')}
              </div>
              <div className="loan-calc-label">{t('loan.totalCalc')}:</div>
              <div className="loan-calc-value">
                {(calculateMonthly() * parseInt(termMonths || '12')).toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {cs(accounts.find(a => a.id === selectedAccount)?.currency || 'RUB')}
              </div>
            </div>
          )}
          <Button onClick={handleCreate} fullWidth disabled={creating || !selectedAccount || !amount}>
            {creating ? t('tr.processing') : t('loan.create')}
          </Button>
        </div>
      </Modal>

      {/* Pay Modal */}
      <Modal isOpen={!!payModalLoan} onClose={() => { setPayModalLoan(null); setError(''); }} title={t('loan.pay')}>
        {payModalLoan && (
          <div className="modal-form">
            {error && <div className="transfer-error">{error}</div>}
            <div className="loan-calculator">
              <div className="loan-calc-label">{t('loan.monthly')}:</div>
              <div className="loan-calc-value">{payModalLoan.monthlyPayment.toLocaleString('ru-RU', { minimumFractionDigits: 2 })} {loanCurrency(payModalLoan)}</div>
              <div className="loan-calc-label">{t('loan.remaining')}:</div>
              <div className="loan-calc-value">{payModalLoan.remainingAmount.toLocaleString('ru-RU', { minimumFractionDigits: 2 })} {loanCurrency(payModalLoan)}</div>
            </div>
            <Input label={t('field.amount')} type="number" min="0.01" step="0.01"
              value={payAmount} onChange={e => setPayAmount(e.target.value)} />
            <div style={{ display: 'flex', gap: 8 }}>
              <Button size="sm" variant="secondary" onClick={() => setPayAmount(payModalLoan.monthlyPayment.toFixed(2))}>
                {t('loan.monthly')}
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setPayAmount(payModalLoan.remainingAmount.toFixed(2))}>
                {t('loan.payFull')}
              </Button>
            </div>
            <Button onClick={handlePay} fullWidth disabled={paying || !payAmount || parseFloat(payAmount) <= 0}>
              {paying ? t('tr.processing') : t('loan.pay')}
            </Button>
            <Button variant="secondary" fullWidth onClick={() => handlePayoff(payModalLoan)} disabled={paying}>
              {t('loan.payoff')}
            </Button>
          </div>
        )}
      </Modal>

      {/* Loan Detail Modal */}
      <Modal isOpen={!!detailLoan} onClose={() => setDetailLoan(null)} title={t('loan.detailTitle')}>
        {detailLoan && (
          <div className="loan-detail">
            <div className="loan-detail-row">
              <span>{t('loan.amountLabel')}</span>
              <strong>{detailLoan.amount.toLocaleString('ru-RU')} {loanCurrency(detailLoan)}</strong>
            </div>
            <div className="loan-detail-row">
              <span>{t('loan.remaining')}</span>
              <strong>{detailLoan.remainingAmount.toLocaleString('ru-RU', { minimumFractionDigits: 2 })} {loanCurrency(detailLoan)}</strong>
            </div>
            <div className="loan-detail-row">
              <span>{t('loan.monthly')}</span>
              <strong>{detailLoan.monthlyPayment.toLocaleString('ru-RU', { minimumFractionDigits: 2 })} {loanCurrency(detailLoan)}</strong>
            </div>
            <div className="loan-detail-row">
              <span>{t('loan.rate')}</span>
              <strong>{detailLoan.interestRate}%</strong>
            </div>
            {detailLoan.payments && detailLoan.payments.length > 0 && (
              <>
                <h4 style={{ marginTop: 16, marginBottom: 8 }}>{t('loan.paymentHistory')}</h4>
                <div className="loan-payments-table">
                  <div className="loan-payments-header">
                    <span>{t('tx.date')}</span>
                    <span>{t('loan.principal')}</span>
                    <span>{t('loan.interest')}</span>
                    <span>{t('field.amount')}</span>
                  </div>
                  {detailLoan.payments.map(p => (
                    <div key={p.id} className="loan-payments-row">
                      <span>{new Date(p.paidAt).toLocaleDateString('ru-RU')}</span>
                      <span>{p.principal.toLocaleString('ru-RU', { minimumFractionDigits: 2 })} {loanCurrency(detailLoan!)}</span>
                      <span>{p.interest.toLocaleString('ru-RU', { minimumFractionDigits: 2 })} {loanCurrency(detailLoan!)}</span>
                      <span>{p.amount.toLocaleString('ru-RU', { minimumFractionDigits: 2 })} {loanCurrency(detailLoan!)}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </Modal>
    </Layout>
  );
};

export default Loans;
