import React, { createContext, useState, useContext, ReactNode } from 'react';

type Lang = 'ru' | 'en';

const translations = {
  // Auth
  'auth.login': { ru: 'Войти', en: 'Sign In' },
  'auth.login.subtitle': { ru: 'Войдите в свой аккаунт', en: 'Sign in to your account' },
  'auth.login.loading': { ru: 'Вход...', en: 'Signing in...' },
  'auth.register': { ru: 'Зарегистрироваться', en: 'Sign Up' },
  'auth.register.subtitle': { ru: 'Создайте новый аккаунт', en: 'Create a new account' },
  'auth.register.loading': { ru: 'Создание...', en: 'Creating account...' },
  'auth.no_account': { ru: 'Нет аккаунта?', en: "Don't have an account?" },
  'auth.has_account': { ru: 'Уже есть аккаунт?', en: 'Already have an account?' },
  'auth.error': { ru: 'Ошибка входа', en: 'Login failed' },
  'auth.reg_error': { ru: 'Ошибка регистрации', en: 'Registration failed' },

  // Fields
  'field.email': { ru: 'Электронная почта', en: 'Email' },
  'field.password': { ru: 'Пароль', en: 'Password' },
  'field.password.placeholder': { ru: 'Введите пароль', en: 'Enter your password' },
  'field.password.min': { ru: 'Минимум 6 символов', en: 'Min 6 characters' },
  'field.firstName': { ru: 'Имя', en: 'First Name' },
  'field.lastName': { ru: 'Фамилия', en: 'Last Name' },
  'field.phone': { ru: 'Телефон', en: 'Phone' },
  'field.amount': { ru: 'Сумма', en: 'Amount' },
  'field.description': { ru: 'Описание (необязательно)', en: 'Description (optional)' },
  'field.description.placeholder': { ru: 'Оплата за...', en: 'Payment for...' },

  // Sidebar
  'nav.dashboard': { ru: 'Главная', en: 'Dashboard' },
  'nav.accounts': { ru: 'Счета', en: 'Accounts' },
  'nav.transactions': { ru: 'Транзакции', en: 'Transactions' },
  'nav.transfer': { ru: 'Переводы', en: 'Transfer' },
  'nav.cards': { ru: 'Карты', en: 'Cards' },
  'nav.profile': { ru: 'Профиль', en: 'Profile' },
  'nav.logout': { ru: 'Выйти', en: 'Log out' },

  // Dashboard
  'dash.totalBalance': { ru: 'Общий баланс', en: 'Total Balance' },
  'dash.activeAccounts': { ru: 'Активные счета', en: 'Active Accounts' },
  'dash.transactions': { ru: 'Транзакции', en: 'Transactions' },
  'dash.quickActions': { ru: 'Быстрые действия', en: 'Quick Actions' },
  'dash.recentTx': { ru: 'Последние транзакции', en: 'Recent Transactions' },
  'dash.viewAll': { ru: 'Все', en: 'View all' },
  'dash.newAccount': { ru: 'Новый счёт', en: 'New Account' },
  'dash.noTx': { ru: 'Транзакций пока нет', en: 'No transactions yet' },

  // Accounts
  'acc.title': { ru: 'Ваши счета', en: 'Your Accounts' },
  'acc.new': { ru: '+ Новый счёт', en: '+ New Account' },
  'acc.create': { ru: 'Создать счёт', en: 'Create Account' },
  'acc.creating': { ru: 'Создание...', en: 'Creating...' },
  'acc.empty': { ru: 'Счетов нет. Создайте первый!', en: 'No accounts yet. Create your first one!' },
  'acc.type': { ru: 'Тип счёта', en: 'Account Type' },
  'acc.type.checking': { ru: 'Текущий', en: 'Checking' },
  'acc.type.savings': { ru: 'Сберегательный', en: 'Savings' },
  'acc.currency': { ru: 'Валюта', en: 'Currency' },
  'acc.transfer': { ru: 'Перевод', en: 'Transfer' },
  'acc.history': { ru: 'История', en: 'History' },

  // Transactions
  'tx.title': { ru: 'История транзакций', en: 'Transaction History' },
  'tx.allTypes': { ru: 'Все типы', en: 'All types' },
  'tx.deposits': { ru: 'Пополнения', en: 'Deposits' },
  'tx.withdrawals': { ru: 'Снятия', en: 'Withdrawals' },
  'tx.transfersIn': { ru: 'Входящие переводы', en: 'Transfers In' },
  'tx.transfersOut': { ru: 'Исходящие переводы', en: 'Transfers Out' },
  'tx.empty': { ru: 'Транзакций не найдено', en: 'No transactions found' },
  'tx.date': { ru: 'Дата', en: 'Date' },
  'tx.type': { ru: 'Тип', en: 'Type' },
  'tx.desc': { ru: 'Описание', en: 'Description' },
  'tx.account': { ru: 'Счёт', en: 'Account' },
  'tx.amount': { ru: 'Сумма', en: 'Amount' },

  // Transfer
  'tr.transfer': { ru: 'Перевод', en: 'Transfer' },
  'tr.deposit': { ru: 'Пополнение', en: 'Deposit' },
  'tr.withdraw': { ru: 'Снятие', en: 'Withdraw' },
  'tr.fromAccount': { ru: 'Со счёта', en: 'From Account' },
  'tr.selectAccount': { ru: 'Выберите счёт', en: 'Select Account' },
  'tr.recipientAccount': { ru: 'Номер счёта получателя', en: 'Recipient Account Number' },
  'tr.send': { ru: 'Отправить перевод', en: 'Send Transfer' },
  'tr.processing': { ru: 'Обработка...', en: 'Processing...' },
  'tr.depositSuccess': { ru: 'Пополнение выполнено!', en: 'Deposit successful!' },
  'tr.withdrawSuccess': { ru: 'Снятие выполнено!', en: 'Withdrawal successful!' },
  'tr.transferSuccess': { ru: 'Перевод выполнен!', en: 'Transfer successful!' },
  'tr.enterRecipient': { ru: 'Введите номер счёта получателя', en: 'Enter recipient account number' },
  'tr.error': { ru: 'Операция не удалась', en: 'Operation failed' },

  // Cards
  'card.title': { ru: 'Ваши карты', en: 'Your Cards' },
  'card.issue': { ru: '+ Выпустить карту', en: '+ Issue Card' },
  'card.issueTitle': { ru: 'Выпуск новой карты', en: 'Issue New Card' },
  'card.linkAccount': { ru: 'Привязать к счёту', en: 'Link to Account' },
  'card.selectAccount': { ru: 'Выберите счёт...', en: 'Select account...' },
  'card.type': { ru: 'Тип карты', en: 'Card Type' },
  'card.issueBtn': { ru: 'Выпустить', en: 'Issue Card' },
  'card.issuing': { ru: 'Выпуск...', en: 'Issuing...' },
  'card.block': { ru: 'Заблокировать', en: 'Block' },
  'card.holder': { ru: 'Держатель карты', en: 'Card Holder' },
  'card.expires': { ru: 'Срок', en: 'Expires' },
  'card.empty': { ru: 'Карт пока нет. Выпустите первую!', en: 'No cards yet. Issue your first virtual card!' },
  'card.account': { ru: 'Счёт', en: 'Account' },

  // Profile
  'prof.save': { ru: 'Сохранить', en: 'Save Changes' },
  'prof.saving': { ru: 'Сохранение...', en: 'Saving...' },
  'prof.success': { ru: 'Профиль обновлён!', en: 'Profile updated successfully!' },
  'prof.memberSince': { ru: 'Дата регистрации', en: 'Member since' },
} as const;

type TranslationKey = keyof typeof translations;

interface LangContextType {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: TranslationKey) => string;
}

const LangContext = createContext<LangContextType>({} as LangContextType);

export const LangProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [lang, setLang] = useState<Lang>(() => {
    return (localStorage.getItem('lang') as Lang) || 'ru';
  });

  const changeLang = (newLang: Lang) => {
    setLang(newLang);
    localStorage.setItem('lang', newLang);
  };

  const t = (key: TranslationKey): string => {
    return translations[key]?.[lang] || key;
  };

  return (
    <LangContext.Provider value={{ lang, setLang: changeLang, t }}>
      {children}
    </LangContext.Provider>
  );
};

export const useLang = () => useContext(LangContext);
