import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout/Layout';
import Button from '../../components/UI/Button';
import Modal from '../../components/UI/Modal';
import Loader from '../../components/UI/Loader';
import { cardService } from '../../services/cardService';
import { useAccounts } from '../../hooks/useAccounts';
import { useLang } from '../../context/LangContext';
import { Card } from '../../types';
import './Cards.css';

const Cards: React.FC = () => {
  const { t } = useLang();
  const [cards, setCards] = useState<Card[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedAccountId, setSelectedAccountId] = useState<number | null>(null);
  const [cardType, setCardType] = useState('VISA');
  const [issuing, setIssuing] = useState(false);
  const [tab, setTab] = useState<'active' | 'blocked'>('active');
  const { accounts } = useAccounts();

  const fetchCards = () => {
    cardService
      .getCards()
      .then(setCards)
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchCards();
  }, []);

  const handleIssue = async () => {
    if (!selectedAccountId) return;
    setIssuing(true);
    try {
      await cardService.issueCard(selectedAccountId, cardType);
      setModalOpen(false);
      fetchCards();
    } catch (err) {
      console.error(err);
    } finally {
      setIssuing(false);
    }
  };

  const handleBlock = async (cardId: number) => {
    try {
      await cardService.blockCard(cardId);
      fetchCards();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return <Layout title={t('nav.cards')}><Loader /></Layout>;

  return (
    <Layout title={t('nav.cards')}>
      <div className="cards-header">
        <h2 style={{ fontSize: '18px', fontWeight: 700 }}>
          {t('card.title')} ({cards.length})
        </h2>
        <Button onClick={() => setModalOpen(true)}>{t('card.issue')}</Button>
      </div>

      <div className="cards-tabs">
        <button className={`cards-tab ${tab === 'active' ? 'active' : ''}`}
          onClick={() => setTab('active')}>
          {t('card.tabActive')} ({cards.filter(c => c.status === 'ACTIVE').length})
        </button>
        <button className={`cards-tab ${tab === 'blocked' ? 'active' : ''}`}
          onClick={() => setTab('blocked')}>
          {t('card.tabBlocked')} ({cards.filter(c => c.status === 'BLOCKED').length})
        </button>
      </div>

      {(() => {
        const filtered = tab === 'active'
          ? cards.filter(c => c.status === 'ACTIVE')
          : cards.filter(c => c.status === 'BLOCKED');
        return filtered.length === 0 ? (
          <div className="empty-state" style={{ background: 'var(--bg-card)', borderRadius: 'var(--radius-md)', padding: '48px' }}>
            {tab === 'active' ? t('card.empty') : t('card.tabBlocked')}
          </div>
        ) : (
          <div className="cards-grid">
            {filtered.map((card) => (
              <div key={card.id}>
                <div className={`card-visual ${card.cardType} ${card.status}`}>
                  <div className="card-visual-top">
                    <span className="card-type-label">{card.cardType}</span>
                    <span className={`card-status-badge ${card.status}`}>{card.status}</span>
                  </div>
                  <div className="card-number-display">{card.cardNumber}</div>
                  <div className="card-visual-bottom">
                    <div>
                      <div className="card-holder-label">{t('card.holder')}</div>
                      <div className="card-holder-name">{card.cardHolder}</div>
                    </div>
                    <div>
                      <div className="card-expiry-label">{t('card.expires')}</div>
                      <div className="card-expiry-value">{card.expiryDate}</div>
                    </div>
                  </div>
                </div>
                <div className="card-footer">
                  <span className="card-account-link">
                    {t('card.account')}: ...{card.accountNumber.slice(-4)}
                  </span>
                  {card.status === 'ACTIVE' && (
                    <Button size="sm" variant="danger" onClick={() => handleBlock(card.id)}>
                      {t('card.block')}
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        );
      })()}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={t('card.issueTitle')}>
        <div className="modal-form">
          <div className="select-group">
            <label className="select-label">{t('card.linkAccount')}</label>
            <select
              className="select-field"
              value={selectedAccountId ?? ''}
              onChange={(e) => setSelectedAccountId(Number(e.target.value))}
            >
              <option value="">{t('card.selectAccount')}</option>
              {accounts.filter((a) => a.status === 'ACTIVE').map((acc) => (
                <option key={acc.id} value={acc.id}>
                  ...{acc.accountNumber.slice(-4)} — {acc.balance.toLocaleString('ru-RU')} {acc.currency}
                </option>
              ))}
            </select>
          </div>
          <div className="select-group">
            <label className="select-label">{t('card.type')}</label>
            <select className="select-field" value={cardType} onChange={(e) => setCardType(e.target.value)}>
              <option value="VISA">VISA</option>
              <option value="MASTERCARD">MASTERCARD</option>
            </select>
          </div>
          <Button onClick={handleIssue} fullWidth disabled={issuing || !selectedAccountId}>
            {issuing ? t('card.issuing') : t('card.issueBtn')}
          </Button>
        </div>
      </Modal>
    </Layout>
  );
};

export default Cards;
