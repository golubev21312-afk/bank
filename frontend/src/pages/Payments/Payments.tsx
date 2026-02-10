import React, { useState, useEffect } from 'react';
import Layout from '../../components/Layout/Layout';
import Button from '../../components/UI/Button';
import Input from '../../components/UI/Input';
import Loader from '../../components/UI/Loader';
import { useAccounts } from '../../hooks/useAccounts';
import { useLang } from '../../context/LangContext';
import { transactionService } from '../../services/transactionService';
import { paymentService } from '../../services/paymentService';
import { Payment } from '../../types';
import './Payments.css';

type Tab = 'account' | 'phone' | 'external' | 'services';

const PROVIDERS: Record<string, string[]> = {
  mobile: ['MTS', 'Beeline', 'Megafon', 'Tele2'],
  internet: ['Rostelecom', 'Dom.ru', 'Beeline Home', 'MTS Home'],
  utilities: ['Mosenergo', 'Mosvodokanal', 'Gazprom Mezhregiongaz'],
  other: ['Other'],
};

const Payments: React.FC = () => {
  const { accounts, loading, refetch } = useAccounts();
  const { t } = useLang();
  const [tab, setTab] = useState<Tab>('account');
  const [selectedAccount, setSelectedAccount] = useState<number | null>(null);
  const [toAccount, setToAccount] = useState('');
  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [bankName, setBankName] = useState('');
  const [category, setCategory] = useState('mobile');
  const [provider, setProvider] = useState('');
  const [serviceAccount, setServiceAccount] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [paymentHistory, setPaymentHistory] = useState<Payment[]>([]);

  useEffect(() => {
    paymentService.getPayments().then(setPaymentHistory).catch(() => {});
  }, []);

  useEffect(() => {
    setProvider(PROVIDERS[category]?.[0] || '');
  }, [category]);

  const resetForm = () => {
    setAmount('');
    setDescription('');
    setToAccount('');
    setPhone('');
    setBankName('');
    setServiceAccount('');
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAccount || !amount) return;

    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      const amountNum = parseFloat(amount);
      if (tab === 'account') {
        if (!toAccount) { setError(t('tr.enterRecipient')); setSubmitting(false); return; }
        const res = await transactionService.transfer({
          fromAccountId: selectedAccount,
          toAccountNumber: toAccount,
          amount: amountNum,
          description: description || undefined,
        });
        if (res.converted) {
          setSuccess(`${t('tr.transferSuccess')} (${res.fromAmount} ${res.fromCurrency} → ${res.toAmount} ${res.toCurrency})`);
        } else {
          setSuccess(t('tr.transferSuccess'));
        }
      } else if (tab === 'phone') {
        if (!phone) { setError(t('pay.enterPhone')); setSubmitting(false); return; }
        const res = await paymentService.transferByPhone({
          fromAccountId: selectedAccount,
          phone,
          amount: amountNum,
          description: description || undefined,
        });
        if (res.converted) {
          setSuccess(`${t('tr.transferSuccess')} (${res.fromAmount} ${res.fromCurrency} → ${res.toAmount} ${res.toCurrency})`);
        } else {
          setSuccess(t('tr.transferSuccess'));
        }
      } else if (tab === 'external') {
        if (!bankName) { setError(t('pay.enterBank')); setSubmitting(false); return; }
        await paymentService.externalTransfer({
          accountId: selectedAccount,
          amount: amountNum,
          bankName,
          description: description || undefined,
        });
        setSuccess(t('pay.externalSuccess'));
      } else if (tab === 'services') {
        if (!serviceAccount) { setError(t('pay.enterServiceAccount')); setSubmitting(false); return; }
        await paymentService.makePayment({
          accountId: selectedAccount,
          category,
          provider,
          accountNumber: serviceAccount,
          amount: amountNum,
        });
        setSuccess(t('pay.paymentSuccess'));
        paymentService.getPayments().then(setPaymentHistory).catch(() => {});
      }
      resetForm();
      refetch();
    } catch (err: any) {
      setError(err.response?.data?.error || t('tr.error'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Layout title={t('nav.payments')}><Loader /></Layout>;

  const activeAccounts = accounts.filter(a => a.status === 'ACTIVE');

  return (
    <Layout title={t('nav.payments')}>
      <div className="payments-container">
        <div className="payments-card">
          <div className="payments-tabs">
            <button className={`payments-tab ${tab === 'account' ? 'active' : ''}`}
              onClick={() => { setTab('account'); resetForm(); setSuccess(''); }}>
              {t('pay.byAccount')}
            </button>
            <button className={`payments-tab ${tab === 'phone' ? 'active' : ''}`}
              onClick={() => { setTab('phone'); resetForm(); setSuccess(''); }}>
              {t('pay.byPhone')}
            </button>
            <button className={`payments-tab ${tab === 'external' ? 'active' : ''}`}
              onClick={() => { setTab('external'); resetForm(); setSuccess(''); }}>
              {t('pay.external')}
            </button>
            <button className={`payments-tab ${tab === 'services' ? 'active' : ''}`}
              onClick={() => { setTab('services'); resetForm(); setSuccess(''); }}>
              {t('pay.services')}
            </button>
          </div>

          {success && <div className="transfer-success">{success}</div>}
          {error && <div className="transfer-error">{error}</div>}

          <form className="payments-form" onSubmit={handleSubmit}>
            <div>
              <label className="select-label" style={{ marginBottom: '8px', display: 'block' }}>
                {t('tr.fromAccount')}
              </label>
              {activeAccounts.map((acc) => (
                <div key={acc.id}
                  className={`account-select-item ${selectedAccount === acc.id ? 'selected' : ''}`}
                  onClick={() => setSelectedAccount(acc.id)}>
                  <div className="account-select-info">
                    <span className="account-select-number">
                      ...{acc.accountNumber.slice(-4)} ({acc.currency})
                    </span>
                    <span className="account-select-balance">
                      {acc.balance.toLocaleString('ru-RU', { minimumFractionDigits: 2 })} {acc.currency === 'RUB' ? '₽' : acc.currency === 'USD' ? '$' : acc.currency === 'EUR' ? '€' : acc.currency === 'GBP' ? '£' : acc.currency === 'CNY' ? '¥' : acc.currency}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {tab === 'account' && (
              <Input label={t('tr.recipientAccount')} placeholder="40817810..."
                value={toAccount} onChange={e => setToAccount(e.target.value)} required />
            )}

            {tab === 'phone' && (
              <Input label={t('pay.phoneLabel')} placeholder="+7 (999) 123-45-67"
                value={phone} onChange={e => setPhone(e.target.value)} required />
            )}

            {tab === 'external' && (
              <Input label={t('pay.bankName')} placeholder={t('pay.bankPlaceholder')}
                value={bankName} onChange={e => setBankName(e.target.value)} required />
            )}

            {tab === 'services' && (
              <>
                <div className="select-group">
                  <label className="select-label">{t('pay.category')}</label>
                  <select className="select-field" value={category} onChange={e => setCategory(e.target.value)}>
                    <option value="mobile">{t('pay.cat.mobile')}</option>
                    <option value="internet">{t('pay.cat.internet')}</option>
                    <option value="utilities">{t('pay.cat.utilities')}</option>
                    <option value="other">{t('pay.cat.other')}</option>
                  </select>
                </div>
                <div className="select-group">
                  <label className="select-label">{t('pay.provider')}</label>
                  <select className="select-field" value={provider} onChange={e => setProvider(e.target.value)}>
                    {PROVIDERS[category]?.map(p => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
                <Input label={t('pay.serviceAccount')} placeholder={t('pay.serviceAccountPlaceholder')}
                  value={serviceAccount} onChange={e => setServiceAccount(e.target.value)} required />
              </>
            )}

            <Input label={t('field.amount')} type="number" placeholder="0.00" min="0.01" step="0.01"
              value={amount} onChange={e => setAmount(e.target.value)} required />

            {(tab === 'account' || tab === 'phone' || tab === 'external') && (
              <Input label={t('field.description')} placeholder={t('field.description.placeholder')}
                value={description} onChange={e => setDescription(e.target.value)} />
            )}

            <Button type="submit" fullWidth size="lg"
              disabled={submitting || !selectedAccount || !amount}>
              {submitting ? t('tr.processing') : t('pay.submit')}
            </Button>
          </form>
        </div>

        {paymentHistory.length > 0 && (
          <div className="payments-history">
            <h3 className="payments-history-title">{t('pay.history')}</h3>
            <div className="payments-history-list">
              {paymentHistory.map(p => (
                <div key={p.id} className="payment-history-item">
                  <div className="payment-history-info">
                    <span className="payment-history-provider">{p.provider}</span>
                    <span className="payment-history-category">{p.category}</span>
                  </div>
                  <span className="payment-history-amount">
                    -{p.amount.toLocaleString('ru-RU', { minimumFractionDigits: 2 })} RUB
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Payments;
