import React, { useState } from 'react';
import Layout from '../../components/Layout/Layout';
import Button from '../../components/UI/Button';
import Input from '../../components/UI/Input';
import Loader from '../../components/UI/Loader';
import { useAccounts } from '../../hooks/useAccounts';
import { useLang } from '../../context/LangContext';
import { transactionService } from '../../services/transactionService';
import './Transfer.css';

type Tab = 'transfer' | 'deposit' | 'withdraw';

const Transfer: React.FC = () => {
  const { accounts, loading, refetch } = useAccounts();
  const { t } = useLang();
  const [tab, setTab] = useState<Tab>('deposit');
  const [selectedAccount, setSelectedAccount] = useState<number | null>(null);
  const [toAccount, setToAccount] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const resetForm = () => {
    setAmount('');
    setDescription('');
    setToAccount('');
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
      } else if (tab === 'withdraw') {
        await transactionService.withdraw(selectedAccount, amountNum, description || undefined);
        setSuccess(t('tr.withdrawSuccess'));
      } else {
        if (!toAccount) {
          setError(t('tr.enterRecipient'));
          setSubmitting(false);
          return;
        }
        await transactionService.transfer({
          fromAccountId: selectedAccount,
          toAccountNumber: toAccount,
          amount: amountNum,
          description: description || undefined,
        });
        setSuccess(t('tr.transferSuccess'));
      }
      resetForm();
      refetch();
    } catch (err: any) {
      setError(err.response?.data?.error || t('tr.error'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Layout title={t('nav.transfer')}><Loader /></Layout>;

  return (
    <Layout title={t('nav.transfer')}>
      <div className="transfer-container">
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
            <button
              className={`transfer-tab ${tab === 'transfer' ? 'active' : ''}`}
              onClick={() => { setTab('transfer'); resetForm(); setSuccess(''); }}
            >
              {t('tr.transfer')}
            </button>
          </div>

          {success && <div className="transfer-success">{success}</div>}
          {error && <div className="transfer-error">{error}</div>}

          <form className="transfer-form" onSubmit={handleSubmit}>
            <div>
              <label className="select-label" style={{ marginBottom: '8px', display: 'block' }}>
                {tab === 'transfer' ? t('tr.fromAccount') : t('tr.selectAccount')}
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
                      {acc.balance.toLocaleString('ru-RU', { minimumFractionDigits: 2 })} {acc.currency === 'RUB' ? '₽' : acc.currency}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {tab === 'transfer' && (
              <Input
                label={t('tr.recipientAccount')}
                placeholder="40817810..."
                value={toAccount}
                onChange={(e) => setToAccount(e.target.value)}
                required
              />
            )}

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
                : tab === 'withdraw'
                ? t('tr.withdraw')
                : t('tr.send')}
            </Button>
          </form>
        </div>
      </div>
    </Layout>
  );
};

export default Transfer;
