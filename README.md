# NeoBank — Mini Banking Application

Полноценное мини-банковское приложение, демонстрирующее навыки full-stack разработки.

## Стек технологий

- **Frontend:** React 18, TypeScript, Vite, React Router, Axios, CSS
- **Backend:** Java 17, Spring Boot 3, Spring Security, Spring Data JPA, JWT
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
- Java 17+
- Node.js 18+
- PostgreSQL

### 1. База данных

```sql
CREATE DATABASE neobank;
```

Параметры подключения по умолчанию (`backend/src/main/resources/application.yml`):
- Host: `localhost:5432`
- User: `postgres`
- Password: `postgres`

### 2. Backend

```bash
cd backend
mvn spring-boot:run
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
├── backend/          # Spring Boot API
│   ├── src/main/java/com/neobank/
│   │   ├── auth/       # Авторизация
│   │   ├── user/       # Пользователи
│   │   ├── account/    # Счета
│   │   ├── transaction/# Транзакции
│   │   ├── card/       # Карты
│   │   ├── config/     # Конфигурация
│   │   ├── security/   # JWT
│   │   └── exception/  # Обработка ошибок
│   └── pom.xml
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
