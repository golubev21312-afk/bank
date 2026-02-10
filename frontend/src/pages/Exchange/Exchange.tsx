import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout/Layout';
import Button from '../../components/UI/Button';
import Input from '../../components/UI/Input';
import Loader from '../../components/UI/Loader';
import { useAccounts } from '../../hooks/useAccounts';
import { useLang } from '../../context/LangContext';
import { exchangeService } from '../../services/exchangeService';
import { ExchangeRate } from '../../types';
import './Exchange.css';

const Exchange: React.FC = () => {
  const { accounts, loading: accLoading, refetch } = useAccounts();
  const { t } = useLang();
  const [rates, setRates] = useState<ExchangeRate[]>([]);
  const [loading, setLoading] = useState(true);
  const [fromAccountId, setFromAccountId] = useState<number | null>(null);
  const [toAccountId, setToAccountId] = useState<number | null>(null);
  const [amount, setAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const fetchRates = async () => {
    try {
      const data = await exchangeService.getRates();
      setRates(data);
    } catch (err) {} finally { setLoading(false); }
  };

  useEffect(() => { fetchRates(); }, []);

  const getRate = () => {
    if (!fromAccountId || !toAccountId) return null;
    const fromAcc = accounts.find(a => a.id === fromAccountId);
    const toAcc = accounts.find(a => a.id === toAccountId);
    if (!fromAcc || !toAcc || fromAcc.currency === toAcc.currency) return null;
    return rates.find(r => r.fromCurrency === fromAcc.currency && r.toCurrency === toAcc.currency);
  };

  const calcResult = () => {
    const rate = getRate();
    if (!rate || !amount) return 0;
    return parseFloat(amount) * rate.rate;
  };

  const handleExchange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fromAccountId || !toAccountId || !amount) return;
    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      const result = await exchangeService.exchange(fromAccountId, toAccountId, parseFloat(amount));
      setSuccess(`${t('exch.success')}: ${result.fromAmount} → ${result.toAmount.toLocaleString('ru-RU', { minimumFractionDigits: 2 })}`);
      setAmount('');
      refetch();
    } catch (err: any) {
      setError(err.response?.data?.error || t('tr.error'));
    } finally {
      setSubmitting(false);
    }
  };

  const mainRates = rates.filter(r => r.toCurrency === 'RUB');

  if (loading || accLoading) return <Layout title={t('nav.exchange')}><Loader /></Layout>;

  const activeAccounts = accounts.filter(a => a.status === 'ACTIVE');

  return (
    <Layout title={t('nav.exchange')}>
      <div className="exchange-grid">
        <div className="exchange-rates-card">
          <h2 className="exchange-section-title">{t('exch.ratesTitle')}</h2>
          <div className="exchange-rates-table">
            <div className="exchange-rates-header">
              <span>{t('exch.currency')}</span>
              <span>{t('exch.rate')}</span>
              <span>{t('exch.change')}</span>
            </div>
            {mainRates.map(rate => (
              <div key={rate.id} className="exchange-rate-row">
                <span className="exchange-currency-name">
                  <span className="currency-flag">
                    {rate.fromCurrency === 'USD' ? '🇺🇸' : rate.fromCurrency === 'EUR' ? '🇪🇺' : rate.fromCurrency === 'GBP' ? '🇬🇧' : '🇨🇳'}
                  </span>
                  {rate.fromCurrency}
                </span>
                <span className="exchange-rate-value">
                  {rate.rate.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {rate.toCurrency}
                </span>
                <span className={`exchange-rate-change ${Math.random() > 0.5 ? 'up' : 'down'}`}>
                  {Math.random() > 0.5 ? '↑' : '↓'}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="exchange-form-card">
          <h2 className="exchange-section-title">{t('exch.exchangeTitle')}</h2>

          {success && <div className="transfer-success">{success}</div>}
          {error && <div className="transfer-error">{error}</div>}

          <form className="exchange-form" onSubmit={handleExchange}>
            <div className="select-group">
              <label className="select-label">{t('exch.fromAccount')}</label>
              <select className="select-field" value={fromAccountId || ''}
                onChange={e => setFromAccountId(parseInt(e.target.value))}>
                <option value="">{t('tr.selectAccount')}</option>
                {activeAccounts.map(acc => (
                  <option key={acc.id} value={acc.id}>
                    ...{acc.accountNumber.slice(-4)} ({acc.currency}) — {acc.balance.toLocaleString('ru-RU', { minimumFractionDigits: 2 })}
                  </option>
                ))}
              </select>
            </div>

            <Input label={t('field.amount')} type="number" placeholder="0.00" min="0.01" step="0.01"
              value={amount} onChange={e => setAmount(e.target.value)} required />

            <div className="select-group">
              <label className="select-label">{t('exch.toAccount')}</label>
              <select className="select-field" value={toAccountId || ''}
                onChange={e => setToAccountId(parseInt(e.target.value))}>
                <option value="">{t('tr.selectAccount')}</option>
                {activeAccounts
                  .filter(a => !fromAccountId || a.id !== fromAccountId)
                  .map(acc => (
                    <option key={acc.id} value={acc.id}>
                      ...{acc.accountNumber.slice(-4)} ({acc.currency}) — {acc.balance.toLocaleString('ru-RU', { minimumFractionDigits: 2 })}
                    </option>
                  ))}
              </select>
            </div>

            {getRate() && amount && (
              <div className="exchange-preview">
                <div className="exchange-preview-label">{t('exch.youGet')}:</div>
                <div className="exchange-preview-value">
                  ≈ {calcResult().toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  {' '}{accounts.find(a => a.id === toAccountId)?.currency}
                </div>
                <div className="exchange-preview-rate">
                  {t('exch.rate')}: 1 {accounts.find(a => a.id === fromAccountId)?.currency} = {getRate()!.rate.toFixed(4)} {accounts.find(a => a.id === toAccountId)?.currency}
                </div>
              </div>
            )}

            <Button type="submit" fullWidth size="lg"
              disabled={submitting || !fromAccountId || !toAccountId || !amount}>
              {submitting ? t('tr.processing') : t('exch.exchange')}
            </Button>
          </form>
        </div>
      </div>
    </Layout>
  );
};

export default Exchange;
