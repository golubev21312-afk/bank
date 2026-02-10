# NeoBank — Mini Banking Application

Полноценное мини-банковское приложение, демонстрирующее навыки full-stack разработки.

## Стек технологий

- **Frontend:** React 18, TypeScript, Vite, React Router, Axios, CSS
- **Backend:** Node.js, Express, TypeScript, JWT, bcrypt
- **БД:** PostgreSQL

## Возможности

- Регистрация и авторизация (JWT)
- Управление банковскими счетами (создание, просмотр)
- Пополнение и снятие средств
- Переводы между счетами
- Виртуальные карты (выпуск, блокировка)
- История транзакций с фильтрацией
- Профиль пользователя

## Запуск

### Требования
- Node.js 18+
- PostgreSQL

### 1. База данных

Создайте базу данных `neobank` в PostgreSQL (pgAdmin или psql).

Параметры подключения по умолчанию (`backend/src/config/database.ts`):
- Host: `localhost:5432`
- User: `postgres`
- Password: `postgres`

Таблицы создаются автоматически при первом запуске.

### 2. Backend

```bash
cd backend
npm install
npm run dev
```

Сервер запустится на `http://localhost:8080`.

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

Приложение будет доступно на `http://localhost:5173`.

## API

| Метод | Путь | Описание |
|-------|------|----------|
| POST | /api/auth/register | Регистрация |
| POST | /api/auth/login | Вход |
| GET | /api/users/me | Профиль |
| PUT | /api/users/me | Обновить профиль |
| GET | /api/accounts | Счета пользователя |
| POST | /api/accounts | Создать счёт |
| GET | /api/accounts/:id | Информация о счёте |
| GET | /api/accounts/:id/transactions | Транзакции счёта |
| POST | /api/accounts/:id/deposit | Пополнение |
| POST | /api/accounts/:id/withdraw | Снятие |
| POST | /api/transfers | Перевод |
| GET | /api/cards | Карты пользователя |
| POST | /api/cards | Выпустить карту |
| PUT | /api/cards/:id/block | Заблокировать карту |

## Структура проекта

```
bank/
├── backend/          # Express API
│   ├── src/
│   │   ├── index.ts        # Точка входа
│   │   ├── config/          # Подключение к БД
│   │   ├── middleware/      # JWT, обработка ошибок
│   │   └── routes/          # auth, users, accounts, transactions, cards
│   └── package.json
├── frontend/         # React SPA
│   ├── src/
│   │   ├── pages/      # 8 страниц
│   │   ├── components/ # UI-компоненты, Layout
│   │   ├── services/   # API-сервисы
│   │   ├── context/    # AuthContext
│   │   └── hooks/      # Кастомные хуки
│   └── package.json
└── README.md
```
