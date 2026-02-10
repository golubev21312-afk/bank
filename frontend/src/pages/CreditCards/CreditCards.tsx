import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout/Layout';
import Button from '../../components/UI/Button';
import Modal from '../../components/UI/Modal';
import Input from '../../components/UI/Input';
import Loader from '../../components/UI/Loader';
import { useAccounts } from '../../hooks/useAccounts';
import { useLang } from '../../context/LangContext';
import { creditCardService } from '../../services/creditCardService';
import { CreditCard } from '../../types';
import './CreditCards.css';

const CreditCards: React.FC = () => {
  const { accounts, refetch: refetchAccounts } = useAccounts();
  const { t } = useLang();
  const [cards, setCards] = useState<CreditCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [issueModal, setIssueModal] = useState(false);
  const [payModal, setPayModal] = useState<CreditCard | null>(null);
  const [spendModal, setSpendModal] = useState<CreditCard | null>(null);
  const [selectedAccount, setSelectedAccount] = useState<number | null>(null);
  const [limit, setLimit] = useState('100000');
  const [payAmount, setPayAmount] = useState('');
  const [spendAmount, setSpendAmount] = useState('');
  const [spendDesc, setSpendDesc] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchCards = async () => {
    try {
      const data = await creditCardService.getCreditCards();
      setCards(data);
    } catch (err) {} finally { setLoading(false); }
  };

  useEffect(() => { fetchCards(); }, []);

  const handleIssue = async () => {
    if (!selectedAccount || !limit) return;
    setSubmitting(true);
    setError('');
    try {
      await creditCardService.issueCreditCard(selectedAccount, parseFloat(limit));
      setIssueModal(false);
      setSelectedAccount(null);
      setLimit('100000');
      fetchCards();
      setSuccess(t('cc.issued'));
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.error || t('tr.error'));
    } finally {
      setSubmitting(false);
    }
  };

  const handlePay = async () => {
    if (!payModal || !payAmount) return;
    setSubmitting(true);
    setError('');
    try {
      await creditCardService.payDebt(payModal.id, parseFloat(payAmount));
      setPayModal(null);
      setPayAmount('');
      fetchCards();
      refetchAccounts();
      setSuccess(t('cc.paymentSuccess'));
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.error || t('tr.error'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSpend = async () => {
    if (!spendModal || !spendAmount) return;
    setSubmitting(true);
    setError('');
    try {
      await creditCardService.spend(spendModal.id, parseFloat(spendAmount), spendDesc || undefined);
      setSpendModal(null);
      setSpendAmount('');
      setSpendDesc('');
      fetchCards();
      setSuccess(t('cc.spendSuccess'));
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.error || t('tr.error'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Layout title={t('nav.creditCards')}><Loader /></Layout>;

  const cs = (c: string) => c === 'RUB' ? '₽' : c === 'USD' ? '$' : c === 'EUR' ? '€' : c === 'GBP' ? '£' : c === 'CNY' ? '¥' : c;
  const cardCur = (card: CreditCard) => cs(accounts.find(a => a.id === card.accountId)?.currency || 'RUB');
  const activeAccounts = accounts.filter(a => a.status === 'ACTIVE');

  return (
    <Layout title={t('nav.creditCards')}>
      <div className="cc-header">
        <h2 className="cc-title">{t('cc.title')}</h2>
        <Button onClick={() => setIssueModal(true)}>{t('cc.issue')}</Button>
      </div>

      {success && <div className="transfer-success" style={{ marginBottom: 16 }}>{success}</div>}
      {error && <div className="transfer-error" style={{ marginBottom: 16 }}>{error}</div>}

      {cards.length === 0 ? (
        <div className="empty-state" style={{ background: 'var(--bg-card)', borderRadius: 'var(--radius-md)', padding: '48px' }}>
          {t('cc.empty')}
        </div>
      ) : (
        <div className="cc-grid">
          {cards.map(card => {
            const usedPercent = card.creditLimit > 0 ? Math.round((card.usedAmount / card.creditLimit) * 100) : 0;
            return (
              <div key={card.id} className="cc-card">
                <div className="cc-visual">
                  <div className="cc-visual-top">
                    <span className="cc-type">CREDIT</span>
                    <span className="cc-card-type">{card.cardType}</span>
                  </div>
                  <div className="cc-number">{card.cardNumber}</div>
                  <div className="cc-visual-bottom">
                    <div>
                      <div className="cc-label">{t('card.holder')}</div>
                      <div className="cc-holder">{card.cardHolder}</div>
                    </div>
                    <div>
                      <div className="cc-label">{t('card.expires')}</div>
                      <div className="cc-expiry">{card.expiryDate}</div>
                    </div>
                  </div>
                </div>
                <div className="cc-info">
                  <div className="cc-info-row">
                    <span>{t('cc.limit')}</span>
                    <strong>{card.creditLimit.toLocaleString('ru-RU')} {cardCur(card)}</strong>
                  </div>
                  <div className="cc-info-row">
                    <span>{t('cc.used')}</span>
                    <strong className="cc-used">{card.usedAmount.toLocaleString('ru-RU')} {cardCur(card)}</strong>
                  </div>
                  <div className="cc-info-row">
                    <span>{t('cc.available')}</span>
                    <strong>{(card.creditLimit - card.usedAmount).toLocaleString('ru-RU')} {cardCur(card)}</strong>
                  </div>
                  <div className="loan-progress-bar">
                    <div className="loan-progress-fill" style={{
                      width: `${usedPercent}%`,
                      background: usedPercent > 80 ? 'var(--danger)' : 'var(--primary)'
                    }} />
                  </div>
                  {card.minPayment > 0 && (
                    <div className="cc-info-row">
                      <span>{t('cc.minPayment')}</span>
                      <strong className="cc-min">{card.minPayment.toLocaleString('ru-RU', { minimumFractionDigits: 2 })} {cardCur(card)}</strong>
                    </div>
                  )}
                  <div className="cc-actions">
                    <Button size="sm" onClick={() => setSpendModal(card)}>{t('cc.spend')}</Button>
                    {card.usedAmount > 0 && (
                      <Button size="sm" variant="secondary" onClick={() => { setPayModal(card); setPayAmount(String(card.usedAmount)); }}>
                        {t('cc.payDebt')}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Issue Modal */}
      <Modal isOpen={issueModal} onClose={() => setIssueModal(false)} title={t('cc.issueTitle')}>
        <div className="modal-form">
          <div>
            <label className="select-label" style={{ marginBottom: 8, display: 'block' }}>{t('card.linkAccount')}</label>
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
          <div className="select-group">
            <label className="select-label">{t('cc.limit')}</label>
            <select className="select-field" value={limit} onChange={e => setLimit(e.target.value)}>
              <option value="50000">50 000</option>
              <option value="100000">100 000</option>
              <option value="200000">200 000</option>
              <option value="500000">500 000</option>
            </select>
          </div>
          <Button onClick={handleIssue} fullWidth disabled={submitting || !selectedAccount}>
            {submitting ? t('tr.processing') : t('cc.issueBtn')}
          </Button>
        </div>
      </Modal>

      {/* Pay Modal */}
      <Modal isOpen={!!payModal} onClose={() => setPayModal(null)} title={t('cc.payTitle')}>
        <div className="modal-form">
          <Input label={t('field.amount')} type="number" value={payAmount}
            onChange={e => setPayAmount(e.target.value)} min="0.01" step="0.01" />
          <Button onClick={handlePay} fullWidth disabled={submitting || !payAmount}>
            {submitting ? t('tr.processing') : t('cc.payDebt')}
          </Button>
        </div>
      </Modal>

      {/* Spend Modal */}
      <Modal isOpen={!!spendModal} onClose={() => setSpendModal(null)} title={t('cc.spendTitle')}>
        <div className="modal-form">
          {spendModal && (
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 8 }}>
              {t('cc.available')}: {(spendModal.creditLimit - spendModal.usedAmount).toLocaleString('ru-RU')} {cardCur(spendModal)}
            </div>
          )}
          <Input label={t('field.amount')} type="number" value={spendAmount}
            onChange={e => setSpendAmount(e.target.value)} min="0.01" step="0.01" />
          <Input label={t('field.description')} value={spendDesc}
            onChange={e => setSpendDesc(e.target.value)} placeholder={t('cc.purchaseDesc')} />
          <Button onClick={handleSpend} fullWidth disabled={submitting || !spendAmount}>
            {submitting ? t('tr.processing') : t('cc.spend')}
          </Button>
        </div>
      </Modal>
    </Layout>
  );
};

export default CreditCards;
