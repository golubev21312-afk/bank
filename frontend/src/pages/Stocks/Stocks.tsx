import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout/Layout';
import Button from '../../components/UI/Button';
import Modal from '../../components/UI/Modal';
import Input from '../../components/UI/Input';
import Loader from '../../components/UI/Loader';
import { useAccounts } from '../../hooks/useAccounts';
import { useLang } from '../../context/LangContext';
import { stockService } from '../../services/stockService';
import { exchangeService } from '../../services/exchangeService';
import { Stock, UserStock, ExchangeRate } from '../../types';
import './Stocks.css';

const Stocks: React.FC = () => {
  const { accounts, refetch: refetchAccounts } = useAccounts();
  const { t } = useLang();
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [portfolio, setPortfolio] = useState<UserStock[]>([]);
  const [loading, setLoading] = useState(true);
  const [buyModal, setBuyModal] = useState<Stock | null>(null);
  const [sellModal, setSellModal] = useState<UserStock | null>(null);
  const [quantity, setQuantity] = useState('1');
  const [selectedAccount, setSelectedAccount] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [tab, setTab] = useState<'market' | 'portfolio'>('market');
  const [rates, setRates] = useState<ExchangeRate[]>([]);
  const [viewCurrency, setViewCurrency] = useState('RUB');

  const fetchData = async () => {
    try {
      const [s, p] = await Promise.all([
        stockService.getStocks(),
        stockService.getPortfolio(),
      ]);
      setStocks(s);
      setPortfolio(p);
    } catch (err) {} finally { setLoading(false); }
  };

  useEffect(() => {
    fetchData();
    exchangeService.getRates().then(setRates).catch(() => {});
  }, []);

  const handleBuy = async () => {
    if (!buyModal || !selectedAccount || !quantity) return;
    setSubmitting(true);
    setError('');
    try {
      await stockService.buyStock(buyModal.id, parseInt(quantity), selectedAccount);
      setBuyModal(null);
      setQuantity('1');
      setSelectedAccount(null);
      fetchData();
      refetchAccounts();
      setSuccess(t('stock.buySuccess'));
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.error || t('tr.error'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSell = async () => {
    if (!sellModal || !selectedAccount || !quantity) return;
    setSubmitting(true);
    setError('');
    try {
      await stockService.sellStock(sellModal.id, parseInt(quantity), selectedAccount);
      setSellModal(null);
      setQuantity('1');
      setSelectedAccount(null);
      fetchData();
      refetchAccounts();
      setSuccess(t('stock.sellSuccess'));
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.error || t('tr.error'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Layout title={t('nav.stocks')}><Loader /></Layout>;

  const cs = (c: string) => c === 'RUB' ? '₽' : c === 'USD' ? '$' : c === 'EUR' ? '€' : c === 'GBP' ? '£' : c === 'CNY' ? '¥' : c;
  const activeAccounts = accounts.filter(a => a.status === 'ACTIVE');

  // Group portfolio totals by currency
  const portfolioTotals = portfolio.reduce<Record<string, { value: number; pl: number }>>((acc, p) => {
    if (!acc[p.currency]) acc[p.currency] = { value: 0, pl: 0 };
    acc[p.currency].value += p.totalValue;
    acc[p.currency].pl += p.profitLoss;
    return acc;
  }, {});

  const convert = (amount: number, from: string, to: string): number => {
    if (from === to) return amount;
    const rate = rates.find(r => r.fromCurrency === from && r.toCurrency === to);
    if (rate) return amount * rate.rate;
    const reverse = rates.find(r => r.fromCurrency === to && r.toCurrency === from);
    if (reverse) return amount / reverse.rate;
    return amount;
  };

  const totalValueConverted = Object.entries(portfolioTotals).reduce((sum, [cur, d]) => sum + convert(d.value, cur, viewCurrency), 0);
  const totalPLConverted = Object.entries(portfolioTotals).reduce((sum, [cur, d]) => sum + convert(d.pl, cur, viewCurrency), 0);
  const availableCurrencies = ['RUB', 'USD', 'EUR', 'GBP', 'CNY'];

  return (
    <Layout title={t('nav.stocks')}>
      <div className="stocks-tabs-container">
        <div className="stocks-tabs">
          <button className={`stocks-tab ${tab === 'market' ? 'active' : ''}`}
            onClick={() => setTab('market')}>{t('stock.market')}</button>
          <button className={`stocks-tab ${tab === 'portfolio' ? 'active' : ''}`}
            onClick={() => setTab('portfolio')}>{t('stock.portfolio')}</button>
        </div>
      </div>

      {success && <div className="transfer-success" style={{ marginBottom: 16 }}>{success}</div>}
      {error && <div className="transfer-error" style={{ marginBottom: 16 }}>{error}</div>}

      {tab === 'market' ? (
        <div className="stocks-table-card">
          <h2 className="stocks-section-title">{t('stock.available')}</h2>
          <div className="stocks-table">
            <div className="stocks-table-header">
              <span>{t('stock.symbol')}</span>
              <span>{t('stock.company')}</span>
              <span>{t('stock.price')}</span>
              <span>{t('stock.change')}</span>
              <span></span>
            </div>
            {stocks.map(stock => (
              <div key={stock.id} className="stocks-table-row">
                <span className="stock-symbol">{stock.symbol}</span>
                <span className="stock-name">{stock.name}</span>
                <span className="stock-price">
                  {stock.price.toLocaleString('ru-RU', { minimumFractionDigits: 2 })}
                  {' '}{cs(stock.currency)}
                </span>
                <span className={`stock-change ${stock.changePercent >= 0 ? 'up' : 'down'}`}>
                  {stock.changePercent >= 0 ? '+' : ''}{stock.changePercent.toFixed(2)}%
                </span>
                <Button size="sm" onClick={() => { setBuyModal(stock); setQuantity('1'); }}>
                  {t('stock.buy')}
                </Button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="stocks-table-card">
          <div className="portfolio-summary-block">
            <div className="portfolio-summary-header">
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
            <div className="portfolio-summary">
              <div className="portfolio-stat">
                <div className="portfolio-stat-label">{t('stock.totalValue')}</div>
                <div className="portfolio-stat-value">
                  {totalValueConverted.toLocaleString('ru-RU', { minimumFractionDigits: 2 })} {cs(viewCurrency)}
                </div>
              </div>
              <div className="portfolio-stat">
                <div className="portfolio-stat-label">{t('stock.profitLoss')}</div>
                <div className={`portfolio-stat-value ${totalPLConverted >= 0 ? 'positive' : 'negative'}`}>
                  {totalPLConverted >= 0 ? '+' : ''}{totalPLConverted.toLocaleString('ru-RU', { minimumFractionDigits: 2 })} {cs(viewCurrency)}
                </div>
              </div>
            </div>
            {Object.keys(portfolioTotals).length > 1 && (
              <div className="portfolio-breakdown">
                {Object.entries(portfolioTotals).map(([cur, data]) => (
                  <span key={cur} className="breakdown-item">
                    {data.value.toLocaleString('ru-RU', { minimumFractionDigits: 2 })} {cs(cur)}
                  </span>
                ))}
              </div>
            )}
          </div>

          {portfolio.length === 0 ? (
            <div className="empty-state">{t('stock.emptyPortfolio')}</div>
          ) : (
            <div className="stocks-table">
              <div className="stocks-table-header">
                <span>{t('stock.symbol')}</span>
                <span>{t('stock.qty')}</span>
                <span>{t('stock.avgPrice')}</span>
                <span>{t('stock.currentPrice')}</span>
                <span>{t('stock.pl')}</span>
                <span></span>
              </div>
              {portfolio.map(us => (
                <div key={us.id} className="stocks-table-row">
                  <span className="stock-symbol">{us.symbol}</span>
                  <span>{us.quantity}</span>
                  <span>{us.avgBuyPrice.toLocaleString('ru-RU', { minimumFractionDigits: 2 })} {cs(us.currency)}</span>
                  <span>{us.currentPrice.toLocaleString('ru-RU', { minimumFractionDigits: 2 })} {cs(us.currency)}</span>
                  <span className={`stock-change ${us.profitLoss >= 0 ? 'up' : 'down'}`}>
                    {us.profitLoss >= 0 ? '+' : ''}{us.profitLoss.toLocaleString('ru-RU', { minimumFractionDigits: 2 })} {cs(us.currency)}
                  </span>
                  <Button size="sm" variant="secondary" onClick={() => { setSellModal(us); setQuantity('1'); }}>
                    {t('stock.sell')}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Buy Modal */}
      <Modal isOpen={!!buyModal} onClose={() => setBuyModal(null)} title={`${t('stock.buy')} ${buyModal?.symbol || ''}`}>
        <div className="modal-form">
          {buyModal && (
            <div style={{ fontSize: 14, marginBottom: 8 }}>
              {t('stock.price')}: <strong>{buyModal.price.toLocaleString('ru-RU', { minimumFractionDigits: 2 })} {cs(buyModal.currency)}</strong>
            </div>
          )}
          <div>
            <label className="select-label" style={{ marginBottom: 8, display: 'block' }}>{t('tr.selectAccount')}</label>
            {activeAccounts.map(acc => (
              <div key={acc.id}
                className={`account-select-item ${selectedAccount === acc.id ? 'selected' : ''}`}
                onClick={() => setSelectedAccount(acc.id)}>
                <div className="account-select-info">
                  <span className="account-select-number">...{acc.accountNumber.slice(-4)} ({acc.currency})</span>
                  <span className="account-select-balance">
                    {acc.balance.toLocaleString('ru-RU', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            ))}
          </div>
          <Input label={t('stock.qty')} type="number" min="1" step="1"
            value={quantity} onChange={e => setQuantity(e.target.value)} />
          {buyModal && quantity && (
            <div className="stock-total">
              {t('stock.total')}: {(buyModal.price * parseInt(quantity || '0')).toLocaleString('ru-RU', { minimumFractionDigits: 2 })} {cs(buyModal.currency)}
            </div>
          )}
          <Button onClick={handleBuy} fullWidth disabled={submitting || !selectedAccount || !quantity}>
            {submitting ? t('tr.processing') : t('stock.buy')}
          </Button>
        </div>
      </Modal>

      {/* Sell Modal */}
      <Modal isOpen={!!sellModal} onClose={() => setSellModal(null)} title={`${t('stock.sell')} ${sellModal?.symbol || ''}`}>
        <div className="modal-form">
          {sellModal && (
            <div style={{ fontSize: 14, marginBottom: 8 }}>
              {t('stock.owned')}: <strong>{sellModal.quantity}</strong> | {t('stock.price')}: <strong>{sellModal.currentPrice.toLocaleString('ru-RU', { minimumFractionDigits: 2 })} {cs(sellModal.currency)}</strong>
            </div>
          )}
          <div>
            <label className="select-label" style={{ marginBottom: 8, display: 'block' }}>{t('tr.selectAccount')}</label>
            {activeAccounts.map(acc => (
              <div key={acc.id}
                className={`account-select-item ${selectedAccount === acc.id ? 'selected' : ''}`}
                onClick={() => setSelectedAccount(acc.id)}>
                <div className="account-select-info">
                  <span className="account-select-number">...{acc.accountNumber.slice(-4)} ({acc.currency})</span>
                  <span className="account-select-balance">
                    {acc.balance.toLocaleString('ru-RU', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            ))}
          </div>
          <Input label={t('stock.qty')} type="number" min="1" max={String(sellModal?.quantity || 1)} step="1"
            value={quantity} onChange={e => setQuantity(e.target.value)} />
          {sellModal && quantity && (
            <div className="stock-total">
              {t('stock.total')}: {(sellModal.currentPrice * parseInt(quantity || '0')).toLocaleString('ru-RU', { minimumFractionDigits: 2 })} {cs(sellModal.currency)}
            </div>
          )}
          <Button onClick={handleSell} fullWidth disabled={submitting || !selectedAccount || !quantity}>
            {submitting ? t('tr.processing') : t('stock.sell')}
          </Button>
        </div>
      </Modal>
    </Layout>
  );
};

export default Stocks;
