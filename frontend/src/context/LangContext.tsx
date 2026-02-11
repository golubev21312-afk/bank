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
  'auth.blocked': { ru: 'Ваш аккаунт заблокирован. Обратитесь к администратору.', en: 'Your account has been blocked. Contact the administrator.' },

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
  'nav.payments': { ru: 'Платежи', en: 'Payments' },
  'nav.loans': { ru: 'Кредиты', en: 'Loans' },
  'nav.creditCards': { ru: 'Кредитные карты', en: 'Credit Cards' },
  'nav.exchange': { ru: 'Курсы валют', en: 'Exchange' },
  'nav.stocks': { ru: 'Инвестиции', en: 'Investments' },
  'nav.admin': { ru: 'Администрирование', en: 'Administration' },

  // Dashboard
  'dash.totalBalance': { ru: 'Общий баланс', en: 'Total Balance' },
  'dash.activeAccounts': { ru: 'Активные счета', en: 'Active Accounts' },
  'dash.transactions': { ru: 'Транзакции', en: 'Transactions' },
  'dash.quickActions': { ru: 'Быстрые действия', en: 'Quick Actions' },
  'dash.recentTx': { ru: 'Последние транзакции', en: 'Recent Transactions' },
  'dash.viewAll': { ru: 'Все', en: 'View all' },
  'dash.newAccount': { ru: 'Новый счёт', en: 'New Account' },
  'dash.noTx': { ru: 'Транзакций пока нет', en: 'No transactions yet' },
  'dash.salary': { ru: 'Зарплатный проект', en: 'Salary Project' },
  'dash.salaryNone': { ru: 'Не подключён', en: 'Not connected' },
  'dash.salaryAccrue': { ru: 'Начислить', en: 'Accrue' },
  'dash.exchangeRates': { ru: 'Курсы валют', en: 'Exchange Rates' },
  'dash.portfolio': { ru: 'Портфель', en: 'Portfolio' },
  'dash.nextLoan': { ru: 'Ближайший платёж', en: 'Next Payment' },
  'dash.connectSalary': { ru: 'Подключить', en: 'Connect' },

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
  'acc.close': { ru: 'Закрыть счёт', en: 'Close Account' },
  'acc.closeConfirm': { ru: 'Закрыть', en: 'Close' },
  'acc.closeTitle': { ru: 'Закрытие счёта', en: 'Close Account' },
  'acc.closeInfo': { ru: 'Выберите счёт для перевода остатка:', en: 'Select account for remaining balance:' },
  'acc.closeNoBalance': { ru: 'Счёт будет закрыт', en: 'Account will be closed' },
  'acc.closed': { ru: 'Счёт закрыт', en: 'Account closed' },
  'acc.tabActive': { ru: 'Активные', en: 'Active' },
  'acc.tabClosed': { ru: 'Закрытые', en: 'Closed' },
  'acc.salaryWarning': { ru: 'К этому счёту привязан зарплатный проект. Выберите счёт для перепривязки.', en: 'Salary project is linked to this account. Select account to reassign.' },
  'acc.salaryReassign': { ru: 'Перепривязать зарплату на счёт', en: 'Reassign salary to account' },
  'acc.interestAnnual': { ru: '8% годовых', en: '8% annual' },
  'acc.accrueInterest': { ru: 'Начислить %', en: 'Accrue %' },
  'acc.interestAccrued': { ru: 'Проценты начислены!', en: 'Interest accrued!' },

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

  // Payments
  'pay.byAccount': { ru: 'По счёту', en: 'By Account' },
  'pay.byPhone': { ru: 'По телефону', en: 'By Phone' },
  'pay.external': { ru: 'Внешний', en: 'External' },
  'pay.services': { ru: 'Услуги', en: 'Services' },
  'pay.phoneLabel': { ru: 'Номер телефона получателя', en: 'Recipient phone number' },
  'pay.enterPhone': { ru: 'Введите номер телефона', en: 'Enter phone number' },
  'pay.bankName': { ru: 'Название банка', en: 'Bank name' },
  'pay.bankPlaceholder': { ru: 'Сбербанк, Тинькофф...', en: 'Sberbank, Tinkoff...' },
  'pay.enterBank': { ru: 'Введите название банка', en: 'Enter bank name' },
  'pay.externalSuccess': { ru: 'Перевод инициирован! Деньги поступят в течение нескольких секунд.', en: 'Transfer initiated! Funds will arrive shortly.' },
  'pay.category': { ru: 'Категория', en: 'Category' },
  'pay.cat.mobile': { ru: 'Мобильная связь', en: 'Mobile' },
  'pay.cat.internet': { ru: 'Интернет', en: 'Internet' },
  'pay.cat.utilities': { ru: 'ЖКХ', en: 'Utilities' },
  'pay.cat.other': { ru: 'Прочее', en: 'Other' },
  'pay.provider': { ru: 'Провайдер', en: 'Provider' },
  'pay.serviceAccount': { ru: 'Лицевой счёт / Номер', en: 'Account / Number' },
  'pay.serviceAccountPlaceholder': { ru: 'Номер лицевого счёта', en: 'Account number' },
  'pay.enterServiceAccount': { ru: 'Введите номер лицевого счёта', en: 'Enter account number' },
  'pay.paymentSuccess': { ru: 'Платёж выполнен!', en: 'Payment successful!' },
  'pay.submit': { ru: 'Выполнить', en: 'Submit' },
  'pay.history': { ru: 'История платежей', en: 'Payment History' },

  // Salary
  'salary.title': { ru: 'Зарплатный проект', en: 'Salary Project' },
  'salary.employer': { ru: 'Работодатель', en: 'Employer' },
  'salary.amount': { ru: 'Сумма зарплаты', en: 'Salary amount' },
  'salary.payDay': { ru: 'День выплаты', en: 'Pay day' },
  'salary.connect': { ru: 'Подключить зарплатный проект', en: 'Connect salary project' },
  'salary.disconnect': { ru: 'Отключить', en: 'Disconnect' },
  'salary.accrue': { ru: 'Начислить зарплату', en: 'Accrue salary' },
  'salary.accrued': { ru: 'Зарплата начислена!', en: 'Salary accrued!' },

  // Loans
  'loan.title': { ru: 'Ваши кредиты', en: 'Your Loans' },
  'loan.new': { ru: '+ Оформить кредит', en: '+ New Loan' },
  'loan.newTitle': { ru: 'Оформление кредита', en: 'Apply for Loan' },
  'loan.empty': { ru: 'Кредитов нет', en: 'No loans' },
  'loan.rate': { ru: 'Ставка', en: 'Rate' },
  'loan.term': { ru: 'Срок', en: 'Term' },
  'loan.months': { ru: 'мес.', en: 'mo.' },
  'loan.monthly': { ru: 'Ежемесячно', en: 'Monthly' },
  'loan.remaining': { ru: 'Остаток', en: 'Remaining' },
  'loan.paid': { ru: 'Выплачено', en: 'Paid' },
  'loan.nextPayment': { ru: 'След. платёж', en: 'Next payment' },
  'loan.pay': { ru: 'Внести платёж', en: 'Make Payment' },
  'loan.details': { ru: 'Подробнее', en: 'Details' },
  'loan.amountLabel': { ru: 'Сумма кредита', en: 'Loan amount' },
  'loan.termLabel': { ru: 'Срок кредита', en: 'Loan term' },
  'loan.monthlyCalc': { ru: 'Ежемесячный платёж', en: 'Monthly payment' },
  'loan.totalCalc': { ru: 'Общая сумма выплат', en: 'Total repayment' },
  'loan.create': { ru: 'Оформить', en: 'Apply' },
  'loan.created': { ru: 'Кредит оформлен!', en: 'Loan approved!' },
  'loan.paymentSuccess': { ru: 'Платёж выполнен!', en: 'Payment successful!' },
  'loan.detailTitle': { ru: 'Детали кредита', en: 'Loan Details' },
  'loan.paymentHistory': { ru: 'История платежей', en: 'Payment History' },
  'loan.principal': { ru: 'Тело', en: 'Principal' },
  'loan.interest': { ru: 'Проценты', en: 'Interest' },

  // Credit Cards
  'cc.title': { ru: 'Кредитные карты', en: 'Credit Cards' },
  'cc.issue': { ru: '+ Выпустить', en: '+ Issue' },
  'cc.issueTitle': { ru: 'Выпуск кредитной карты', en: 'Issue Credit Card' },
  'cc.issueBtn': { ru: 'Выпустить', en: 'Issue' },
  'cc.empty': { ru: 'Кредитных карт нет', en: 'No credit cards' },
  'cc.limit': { ru: 'Кредитный лимит', en: 'Credit Limit' },
  'cc.used': { ru: 'Использовано', en: 'Used' },
  'cc.available': { ru: 'Доступно', en: 'Available' },
  'cc.minPayment': { ru: 'Мин. платёж', en: 'Min. Payment' },
  'cc.spend': { ru: 'Покупка', en: 'Purchase' },
  'cc.spendTitle': { ru: 'Покупка по карте', en: 'Card Purchase' },
  'cc.payDebt': { ru: 'Погасить', en: 'Pay Debt' },
  'cc.payTitle': { ru: 'Погашение задолженности', en: 'Pay Credit Card Debt' },
  'cc.issued': { ru: 'Карта выпущена!', en: 'Card issued!' },
  'cc.paymentSuccess': { ru: 'Задолженность погашена!', en: 'Debt paid!' },
  'cc.spendSuccess': { ru: 'Покупка совершена!', en: 'Purchase successful!' },
  'cc.purchaseDesc': { ru: 'Описание покупки', en: 'Purchase description' },

  // Exchange
  'exch.ratesTitle': { ru: 'Курсы валют', en: 'Exchange Rates' },
  'exch.exchangeTitle': { ru: 'Обмен валюты', en: 'Currency Exchange' },
  'exch.currency': { ru: 'Валюта', en: 'Currency' },
  'exch.rate': { ru: 'Курс', en: 'Rate' },
  'exch.change': { ru: 'Изм.', en: 'Chg.' },
  'exch.fromAccount': { ru: 'Счёт списания', en: 'From Account' },
  'exch.toAccount': { ru: 'Счёт зачисления', en: 'To Account' },
  'exch.youGet': { ru: 'Вы получите', en: 'You will get' },
  'exch.exchange': { ru: 'Обменять', en: 'Exchange' },
  'exch.success': { ru: 'Обмен выполнен', en: 'Exchange successful' },

  // Stocks
  'stock.market': { ru: 'Рынок', en: 'Market' },
  'stock.portfolio': { ru: 'Портфель', en: 'Portfolio' },
  'stock.available': { ru: 'Доступные акции', en: 'Available Stocks' },
  'stock.symbol': { ru: 'Тикер', en: 'Symbol' },
  'stock.company': { ru: 'Компания', en: 'Company' },
  'stock.price': { ru: 'Цена', en: 'Price' },
  'stock.change': { ru: 'Изменение', en: 'Change' },
  'stock.buy': { ru: 'Купить', en: 'Buy' },
  'stock.sell': { ru: 'Продать', en: 'Sell' },
  'stock.qty': { ru: 'Кол-во', en: 'Qty' },
  'stock.total': { ru: 'Итого', en: 'Total' },
  'stock.totalValue': { ru: 'Стоимость портфеля', en: 'Portfolio Value' },
  'stock.profitLoss': { ru: 'Прибыль / Убыток', en: 'Profit / Loss' },
  'stock.avgPrice': { ru: 'Ср. цена', en: 'Avg. Price' },
  'stock.currentPrice': { ru: 'Тек. цена', en: 'Cur. Price' },
  'stock.pl': { ru: 'P&L', en: 'P&L' },
  'stock.owned': { ru: 'В наличии', en: 'Owned' },
  'stock.emptyPortfolio': { ru: 'Портфель пуст. Купите акции на вкладке "Рынок"', en: 'Portfolio is empty. Buy stocks from the Market tab' },
  'stock.buySuccess': { ru: 'Акции куплены!', en: 'Stocks purchased!' },
  'stock.sellSuccess': { ru: 'Акции проданы!', en: 'Stocks sold!' },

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
  'card.tabActive': { ru: 'Активные', en: 'Active' },
  'card.tabBlocked': { ru: 'Заблокированные', en: 'Blocked' },

  // Profile
  'prof.save': { ru: 'Сохранить', en: 'Save Changes' },
  'prof.saving': { ru: 'Сохранение...', en: 'Saving...' },
  'prof.success': { ru: 'Профиль обновлён!', en: 'Profile updated successfully!' },
  'prof.memberSince': { ru: 'Дата регистрации', en: 'Member since' },

  // Admin
  'admin.users': { ru: 'Пользователи', en: 'Users' },
  'admin.statistics': { ru: 'Статистика', en: 'Statistics' },
  'admin.transactions': { ru: 'Транзакции', en: 'Transactions' },
  'admin.block': { ru: 'Заблокировать', en: 'Block' },
  'admin.unblock': { ru: 'Разблокировать', en: 'Unblock' },
  'admin.makeAdmin': { ru: 'Сделать админом', en: 'Make Admin' },
  'admin.removeAdmin': { ru: 'Убрать админа', en: 'Remove Admin' },
  'admin.totalUsers': { ru: 'Всего пользователей', en: 'Total Users' },
  'admin.totalAccounts': { ru: 'Всего счетов', en: 'Total Accounts' },
  'admin.activeAccounts': { ru: 'Активных счетов', en: 'Active Accounts' },
  'admin.systemBalance': { ru: 'Системный баланс', en: 'System Balance' },
  'admin.totalTransactions': { ru: 'Всего транзакций', en: 'Total Transactions' },
  'admin.transactionVolume': { ru: 'Объём транзакций', en: 'Transaction Volume' },
  'admin.totalLoans': { ru: 'Всего кредитов', en: 'Total Loans' },
  'admin.activeLoans': { ru: 'Активных кредитов', en: 'Active Loans' },
  'admin.loanVolume': { ru: 'Объём кредитов', en: 'Loan Volume' },
  'admin.search': { ru: 'Поиск по описанию, счёту или email...', en: 'Search by description, account or email...' },
  'admin.prevPage': { ru: '← Назад', en: '← Prev' },
  'admin.nextPage': { ru: 'Вперёд →', en: 'Next →' },
  'admin.role': { ru: 'Роль', en: 'Role' },
  'admin.actions': { ru: 'Действия', en: 'Actions' },
  'admin.blocked': { ru: 'Заблокирован', en: 'Blocked' },
  'admin.details': { ru: 'Подробнее', en: 'Details' },
  'admin.accessDenied': { ru: 'Доступ запрещён', en: 'Access Denied' },
  'admin.email': { ru: 'Email', en: 'Email' },
  'admin.name': { ru: 'Имя', en: 'Name' },
  'admin.phone': { ru: 'Телефон', en: 'Phone' },
  'admin.accountsCount': { ru: 'Счетов', en: 'Accounts' },
  'admin.totalBalance': { ru: 'Общий баланс', en: 'Total Balance' },
  'admin.createdAt': { ru: 'Дата регистрации', en: 'Created At' },
  'admin.user': { ru: 'Пользователь', en: 'User' },
  'admin.setup.title': { ru: 'Настройка администратора', en: 'Admin Setup' },
  'admin.setup.desc': { ru: 'Для получения прав администратора введите секретный пароль.', en: 'Enter the secret password to get administrator privileges.' },
  'admin.setup.confirm': { ru: 'Стать администратором', en: 'Become Administrator' },
  'admin.setup.success': { ru: 'Вы стали администратором!', en: 'You are now an administrator!' },
  'admin.setup.successDesc': { ru: 'Перенаправляем в панель управления...', en: 'Redirecting to admin panel...' },
  'admin.setup.alreadyAdmin': { ru: 'Вы уже администратор', en: 'You are already an admin' },
  'admin.setup.alreadyAdminDesc': { ru: 'У вас уже есть права администратора.', en: 'You already have admin privileges.' },
  'admin.setup.goToPanel': { ru: 'Перейти в панель управления', en: 'Go to Admin Panel' },
  'admin.setup.passwordLabel': { ru: 'Секретный пароль', en: 'Secret password' },
  'admin.setup.passwordPlaceholder': { ru: 'Введите пароль...', en: 'Enter password...' },
  'admin.setup.enterPassword': { ru: 'Введите пароль', en: 'Enter password' },

  // Chat
  'nav.chat': { ru: 'Чат', en: 'Chat' },
  'chat.placeholder': { ru: 'Введите сообщение...', en: 'Type a message...' },
  'chat.send': { ru: 'Отправить', en: 'Send' },
  'chat.noMessages': { ru: 'Сообщений пока нет', en: 'No messages yet' },
  'chat.support': { ru: 'Чат с поддержкой', en: 'Support Chat' },
  'chat.selectUser': { ru: 'Выберите пользователя', en: 'Select a user' },

  // Loan extras
  'loan.payFull': { ru: 'Погасить полностью', en: 'Pay in Full' },
  'loan.payCustom': { ru: 'Произвольная сумма', en: 'Custom Amount' },
  'loan.payoff': { ru: 'Досрочное погашение', en: 'Early Payoff' },
  'loan.payoffConfirm': { ru: 'Подтвердить досрочное погашение?', en: 'Confirm early payoff?' },
  'loan.payoffAmount': { ru: 'Сумма досрочного погашения', en: 'Early payoff amount' },
  'loan.minPayment': { ru: 'Мин. платёж', en: 'Min. payment' },

  // Admin extras
  'admin.reverse': { ru: 'Отменить', en: 'Reverse' },
  'admin.reverseConfirm': { ru: 'Отменить эту транзакцию?', en: 'Reverse this transaction?' },
  'admin.reversed': { ru: 'Транзакция отменена', en: 'Transaction reversed' },
  'admin.delete': { ru: 'Удалить', en: 'Delete' },
  'admin.deleteConfirm': { ru: 'Удалить пользователя? Все данные будут удалены безвозвратно.', en: 'Delete user? All data will be permanently removed.' },
  'admin.deleted': { ru: 'Пользователь удалён', en: 'User deleted' },
  'admin.exportCsv': { ru: 'Экспорт CSV', en: 'Export CSV' },

  // Profile extras
  'prof.changePassword': { ru: 'Смена пароля', en: 'Change Password' },
  'prof.currentPassword': { ru: 'Текущий пароль', en: 'Current Password' },
  'prof.newPassword': { ru: 'Новый пароль', en: 'New Password' },
  'prof.confirmPassword': { ru: 'Подтвердите пароль', en: 'Confirm Password' },
  'prof.passwordChanged': { ru: 'Пароль изменён!', en: 'Password changed!' },
  'prof.passwordMismatch': { ru: 'Пароли не совпадают', en: 'Passwords do not match' },
  'prof.wrongPassword': { ru: 'Неверный текущий пароль', en: 'Wrong current password' },

  // Account nicknames
  'acc.nickname': { ru: 'Название счёта', en: 'Account Name' },
  'acc.setNickname': { ru: 'Задать название', en: 'Set Nickname' },

  // Transfer templates
  'tpl.title': { ru: 'Шаблоны', en: 'Templates' },
  'tpl.save': { ru: 'Сохранить как шаблон', en: 'Save as template' },
  'tpl.name': { ru: 'Введите имя шаблона', en: 'Enter template name' },
  'tpl.empty': { ru: 'Шаблонов нет', en: 'No templates' },
  'tpl.saved': { ru: 'Шаблон сохранён!', en: 'Template saved!' },
  'tpl.deleted': { ru: 'Шаблон удалён', en: 'Template deleted' },

  // Announcements
  'announce.title': { ru: 'Объявления', en: 'Announcements' },
  'announce.new': { ru: 'Новое объявление', en: 'New Announcement' },
  'announce.titleLabel': { ru: 'Заголовок', en: 'Title' },
  'announce.messageLabel': { ru: 'Сообщение', en: 'Message' },
  'announce.publish': { ru: 'Опубликовать', en: 'Publish' },
  'announce.delete': { ru: 'Удалить', en: 'Delete' },
  'announce.published': { ru: 'Объявление опубликовано!', en: 'Announcement published!' },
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
