import React, { useState, useEffect } from 'react';
import Layout from '../../components/Layout/Layout';
import Button from '../../components/UI/Button';
import Input from '../../components/UI/Input';
import Loader from '../../components/UI/Loader';
import { useAccounts } from '../../hooks/useAccounts';
import { useLang } from '../../context/LangContext';
import { transactionService } from '../../services/transactionService';
import { templateService } from '../../services/templateService';
import { TransferTemplate } from '../../types';
import './Transfer.css';

type Tab = 'deposit' | 'withdraw';

const Transfer: React.FC = () => {
  const { accounts, loading, refetch } = useAccounts();
  const { t } = useLang();
  const [tab, setTab] = useState<Tab>('deposit');
  const [selectedAccount, setSelectedAccount] = useState<number | null>(null);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [templates, setTemplates] = useState<TransferTemplate[]>([]);
  const [showSaveTemplate, setShowSaveTemplate] = useState(false);

  useEffect(() => {
    templateService.getTemplates().then(setTemplates).catch(() => {});
  }, []);

  const resetForm = () => {
    setAmount('');
    setDescription('');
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
      if (tab === 'deposit') {
        await transactionService.deposit(selectedAccount, amountNum, description || undefined);
        setSuccess(t('tr.depositSuccess'));
      } else {
        await transactionService.withdraw(selectedAccount, amountNum, description || undefined);
        setSuccess(t('tr.withdrawSuccess'));
      }
      resetForm();
      refetch();
    } catch (err: any) {
      setError(err.response?.data?.error || t('tr.error'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveTemplate = async () => {
    const name = prompt(t('tpl.name'));
    if (!name) return;
    try {
      await templateService.createTemplate({
        name,
        toAccountNumber: '',
        amount: amount ? parseFloat(amount) : undefined,
        description: description || undefined,
      });
      setSuccess(t('tpl.saved'));
      setTimeout(() => setSuccess(''), 3000);
      templateService.getTemplates().then(setTemplates);
      setShowSaveTemplate(false);
    } catch (err) {}
  };

  const applyTemplate = (tpl: TransferTemplate) => {
    if (tpl.amount) setAmount(String(tpl.amount));
    if (tpl.description) setDescription(tpl.description);
  };

  const handleDeleteTemplate = async (id: number) => {
    try {
      await templateService.deleteTemplate(id);
      setTemplates(prev => prev.filter(t => t.id !== id));
    } catch (err) {}
  };

  if (loading) return <Layout title={t('nav.transfer')}><Loader /></Layout>;

  return (
    <Layout title={t('nav.transfer')}>
      <div className="transfer-container">
        {templates.length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>{t('tpl.title')}</h3>
            <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
              {templates.map(tpl => (
                <div key={tpl.id}
                  style={{ minWidth: 140, padding: '10px 12px', background: 'var(--bg-card)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', position: 'relative', fontSize: 13, border: '1px solid var(--border-color)' }}
                  onClick={() => applyTemplate(tpl)}>
                  <div style={{ fontWeight: 600 }}>{tpl.name}</div>
                  {tpl.amount && <div style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{tpl.amount}</div>}
                  <button
                    style={{ position: 'absolute', top: 4, right: 6, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', fontSize: 14 }}
                    onClick={(e) => { e.stopPropagation(); handleDeleteTemplate(tpl.id); }}>✕</button>
                </div>
              ))}
            </div>
          </div>
        )}
        <div className="transfer-card">
          <div className="transfer-tabs">
            <button
              className={`transfer-tab ${tab === 'deposit' ? 'active' : ''}`}
              onClick={() => { setTab('deposit'); resetForm(); setSuccess(''); }}
            >
              {t('tr.deposit')}
            </button>
            <button
              className={`transfer-tab ${tab === 'withdraw' ? 'active' : ''}`}
              onClick={() => { setTab('withdraw'); resetForm(); setSuccess(''); }}
            >
              {t('tr.withdraw')}
            </button>
          </div>

          {success && (
            <div className="transfer-success">
              {success}
              {!showSaveTemplate && success !== t('tpl.saved') && (
                <button style={{ marginLeft: 12, background: 'none', border: '1px solid currentColor', borderRadius: 4, padding: '2px 8px', cursor: 'pointer', fontSize: 12, color: 'inherit' }}
                  onClick={() => handleSaveTemplate()}>{t('tpl.save')}</button>
              )}
            </div>
          )}
          {error && <div className="transfer-error">{error}</div>}

          <form className="transfer-form" onSubmit={handleSubmit}>
            <div>
              <label className="select-label" style={{ marginBottom: '8px', display: 'block' }}>
                {t('tr.selectAccount')}
              </label>
              {accounts.filter((a) => a.status === 'ACTIVE').map((acc) => (
                <div
                  key={acc.id}
                  className={`account-select-item ${selectedAccount === acc.id ? 'selected' : ''}`}
                  onClick={() => setSelectedAccount(acc.id)}
                >
                  <div className="account-select-info">
                    <span className="account-select-number">
                      ...{acc.accountNumber.slice(-4)} ({acc.accountType === 'CHECKING' ? t('acc.type.checking') : t('acc.type.savings')})
                    </span>
                    <span className="account-select-balance">
                      {acc.balance.toLocaleString('ru-RU', { minimumFractionDigits: 2 })} {acc.currency === 'RUB' ? '₽' : acc.currency === 'USD' ? '$' : acc.currency === 'EUR' ? '€' : acc.currency === 'GBP' ? '£' : acc.currency === 'CNY' ? '¥' : acc.currency}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <Input
              label={t('field.amount')}
              type="number"
              placeholder="0.00"
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />

            <Input
              label={t('field.description')}
              placeholder={t('field.description.placeholder')}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />

            <Button
              type="submit"
              fullWidth
              size="lg"
              disabled={submitting || !selectedAccount || !amount}
            >
              {submitting
                ? t('tr.processing')
                : tab === 'deposit'
                ? t('tr.deposit')
                : t('tr.withdraw')}
            </Button>
          </form>
        </div>
      </div>
    </Layout>
  );
};

export default Transfer;
