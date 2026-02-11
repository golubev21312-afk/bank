import React, { useEffect, useState, useRef } from 'react';
import Layout from '../../components/Layout/Layout';
import { useAuth } from '../../hooks/useAuth';
import { useLang } from '../../context/LangContext';
import { chatService } from '../../services/chatService';
import { ChatMessage, ChatConversation } from '../../types';
import './Chat.css';

const Chat: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLang();
  const isAdmin = user?.role === 'admin';
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [mobileView, setMobileView] = useState<'list' | 'chat'>('list');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const loadConversations = async () => {
    if (!isAdmin) return;
    try {
      const data = await chatService.getConversations();
      setConversations(data);
    } catch (err) {}
  };

  const loadMessages = async (userId?: number) => {
    try {
      const data = await chatService.getMessages(userId);
      setMessages(data);
    } catch (err) {}
  };

  useEffect(() => {
    if (isAdmin) {
      loadConversations();
    } else {
      loadMessages();
      chatService.markRead().catch(() => {});
    }
    // Polling
    const interval = setInterval(() => {
      if (isAdmin) {
        loadConversations();
        if (selectedUserId) loadMessages(selectedUserId);
      } else {
        loadMessages();
      }
    }, 10000);
    return () => clearInterval(interval);
  }, [isAdmin, selectedUserId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSelectUser = (userId: number) => {
    setSelectedUserId(userId);
    setMobileView('chat');
    loadMessages(userId);
    chatService.markRead(userId).catch(() => {});
  };

  const handleSend = async () => {
    if (!input.trim()) return;
    setSending(true);
    try {
      await chatService.sendMessage(input.trim(), isAdmin ? selectedUserId || undefined : undefined);
      setInput('');
      if (isAdmin && selectedUserId) {
        loadMessages(selectedUserId);
      } else {
        loadMessages();
      }
    } catch (err) {} finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // User view
  if (!isAdmin) {
    return (
      <Layout title={t('nav.chat')}>
        <div className="chat-container" style={{ flexDirection: 'column' }}>
          <div className="chat-messages">
            {messages.length === 0 ? (
              <div className="chat-empty">{t('chat.noMessages')}</div>
            ) : (
              messages.map(msg => (
                <div key={msg.id} className={`chat-bubble ${msg.senderRole === 'user' ? 'sent' : 'received'}`}>
                  <div>{msg.message}</div>
                  <div className="chat-bubble-time">
                    {new Date(msg.createdAt).toLocaleString('ru-RU', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' })}
                  </div>
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
          </div>
          <div className="chat-input-area">
            <input
              placeholder={t('chat.placeholder')}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
            />
            <button onClick={handleSend} disabled={sending || !input.trim()}>
              {t('chat.send')}
            </button>
          </div>
        </div>
      </Layout>
    );
  }

  // Admin view
  return (
    <Layout title={t('nav.chat')}>
      <div className="chat-container">
        <div className={`chat-sidebar ${mobileView === 'chat' ? 'hidden' : ''}`}>
          {conversations.length === 0 ? (
            <div className="chat-empty" style={{ padding: 20 }}>{t('chat.noMessages')}</div>
          ) : (
            conversations.map(conv => (
              <div
                key={conv.userId}
                className={`chat-sidebar-item ${selectedUserId === conv.userId ? 'active' : ''}`}
                onClick={() => handleSelectUser(conv.userId)}
              >
                <div className="chat-sidebar-name">
                  {conv.firstName} {conv.lastName}
                  {conv.unreadCount > 0 && <span className="chat-unread-badge">{conv.unreadCount}</span>}
                </div>
                <div className="chat-sidebar-preview">{conv.lastMessage}</div>
              </div>
            ))
          )}
        </div>
        <div className={`chat-main ${mobileView === 'list' ? 'hidden' : ''}`}>
          {!selectedUserId ? (
            <div className="chat-select-user">{t('chat.selectUser')}</div>
          ) : (
            <>
              <button className="chat-back-btn" onClick={() => setMobileView('list')}>
                &larr; {t('admin.users')}
              </button>
              <div className="chat-messages">
                {messages.length === 0 ? (
                  <div className="chat-empty">{t('chat.noMessages')}</div>
                ) : (
                  messages.map(msg => (
                    <div key={msg.id} className={`chat-bubble ${msg.senderRole === 'admin' ? 'sent' : 'received'}`}>
                      <div>{msg.message}</div>
                      <div className="chat-bubble-time">
                        {new Date(msg.createdAt).toLocaleString('ru-RU', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' })}
                      </div>
                    </div>
                  ))
                )}
                <div ref={messagesEndRef} />
              </div>
              <div className="chat-input-area">
                <input
                  placeholder={t('chat.placeholder')}
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                />
                <button onClick={handleSend} disabled={sending || !input.trim()}>
                  {t('chat.send')}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default Chat;
