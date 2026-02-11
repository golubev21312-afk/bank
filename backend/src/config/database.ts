import { Pool } from 'pg';

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'neobank',
  user: 'postgres',
  password: '',
});

export async function initDatabase() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id BIGSERIAL PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        first_name VARCHAR(100) NOT NULL,
        last_name VARCHAR(100) NOT NULL,
        phone VARCHAR(20),
        created_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS accounts (
        id BIGSERIAL PRIMARY KEY,
        user_id BIGINT REFERENCES users(id) NOT NULL,
        account_number VARCHAR(20) UNIQUE NOT NULL,
        account_type VARCHAR(20) NOT NULL DEFAULT 'CHECKING',
        balance DECIMAL(15,2) NOT NULL DEFAULT 0,
        currency VARCHAR(3) NOT NULL DEFAULT 'RUB',
        status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
        created_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS transactions (
        id BIGSERIAL PRIMARY KEY,
        account_id BIGINT REFERENCES accounts(id) NOT NULL,
        type VARCHAR(20) NOT NULL,
        amount DECIMAL(15,2) NOT NULL,
        balance_after DECIMAL(15,2) NOT NULL,
        description VARCHAR(255),
        recipient_account VARCHAR(20),
        created_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS cards (
        id BIGSERIAL PRIMARY KEY,
        account_id BIGINT REFERENCES accounts(id) NOT NULL,
        card_number VARCHAR(19) NOT NULL,
        card_holder VARCHAR(100) NOT NULL,
        expiry_date VARCHAR(5) NOT NULL,
        card_type VARCHAR(20) NOT NULL DEFAULT 'VISA',
        status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
        created_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS salary_projects (
        id BIGSERIAL PRIMARY KEY,
        user_id BIGINT REFERENCES users(id) NOT NULL,
        account_id BIGINT REFERENCES accounts(id) NOT NULL,
        employer_name VARCHAR(200) NOT NULL,
        salary_amount DECIMAL(15,2) NOT NULL,
        pay_day INTEGER NOT NULL DEFAULT 10,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS loans (
        id BIGSERIAL PRIMARY KEY,
        user_id BIGINT REFERENCES users(id) NOT NULL,
        account_id BIGINT REFERENCES accounts(id) NOT NULL,
        amount DECIMAL(15,2) NOT NULL,
        interest_rate DECIMAL(5,2) NOT NULL,
        term_months INTEGER NOT NULL,
        monthly_payment DECIMAL(15,2) NOT NULL,
        remaining_amount DECIMAL(15,2) NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
        next_payment_date DATE NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS loan_payments (
        id BIGSERIAL PRIMARY KEY,
        loan_id BIGINT REFERENCES loans(id) NOT NULL,
        amount DECIMAL(15,2) NOT NULL,
        principal DECIMAL(15,2) NOT NULL,
        interest DECIMAL(15,2) NOT NULL,
        remaining_after DECIMAL(15,2) NOT NULL,
        paid_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS credit_cards (
        id BIGSERIAL PRIMARY KEY,
        card_id BIGINT REFERENCES cards(id) NOT NULL,
        credit_limit DECIMAL(15,2) NOT NULL,
        used_amount DECIMAL(15,2) DEFAULT 0,
        min_payment DECIMAL(15,2) DEFAULT 0,
        interest_rate DECIMAL(5,2) NOT NULL DEFAULT 25.0,
        due_date DATE,
        status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
      );

      CREATE TABLE IF NOT EXISTS payments (
        id BIGSERIAL PRIMARY KEY,
        account_id BIGINT REFERENCES accounts(id) NOT NULL,
        category VARCHAR(50) NOT NULL,
        provider VARCHAR(200) NOT NULL,
        account_number VARCHAR(50) NOT NULL,
        amount DECIMAL(15,2) NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'SUCCESS',
        created_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS stocks (
        id BIGSERIAL PRIMARY KEY,
        symbol VARCHAR(10) UNIQUE NOT NULL,
        name VARCHAR(200) NOT NULL,
        price DECIMAL(15,2) NOT NULL,
        change_percent DECIMAL(5,2) DEFAULT 0,
        currency VARCHAR(3) NOT NULL DEFAULT 'RUB',
        updated_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS user_stocks (
        id BIGSERIAL PRIMARY KEY,
        user_id BIGINT REFERENCES users(id) NOT NULL,
        account_id BIGINT REFERENCES accounts(id) NOT NULL,
        stock_id BIGINT REFERENCES stocks(id) NOT NULL,
        quantity INTEGER NOT NULL,
        avg_buy_price DECIMAL(15,2) NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS exchange_rates (
        id BIGSERIAL PRIMARY KEY,
        from_currency VARCHAR(3) NOT NULL,
        to_currency VARCHAR(3) NOT NULL,
        rate DECIMAL(15,6) NOT NULL,
        updated_at TIMESTAMP DEFAULT NOW(),
        UNIQUE(from_currency, to_currency)
      );
    `);

    // Add role and is_blocked columns for admin panel
    await client.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(20) DEFAULT 'user'`);
    await client.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS is_blocked BOOLEAN DEFAULT false`);

    // Add nickname column to accounts
    await client.query(`ALTER TABLE accounts ADD COLUMN IF NOT EXISTS nickname VARCHAR(100)`);

    // Chat messages table
    await client.query(`
      CREATE TABLE IF NOT EXISTS chat_messages (
        id BIGSERIAL PRIMARY KEY,
        user_id BIGINT REFERENCES users(id) ON DELETE CASCADE NOT NULL,
        sender_role VARCHAR(20) NOT NULL,
        sender_id BIGINT REFERENCES users(id) NOT NULL,
        message TEXT NOT NULL,
        is_read BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);

    // Transfer templates table
    await client.query(`
      CREATE TABLE IF NOT EXISTS transfer_templates (
        id BIGSERIAL PRIMARY KEY,
        user_id BIGINT REFERENCES users(id) ON DELETE CASCADE NOT NULL,
        name VARCHAR(100) NOT NULL,
        to_account_number VARCHAR(20) NOT NULL,
        amount DECIMAL(15,2),
        description VARCHAR(255),
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);

    // Announcements table
    await client.query(`
      CREATE TABLE IF NOT EXISTS announcements (
        id BIGSERIAL PRIMARY KEY,
        admin_id BIGINT REFERENCES users(id) NOT NULL,
        title VARCHAR(200) NOT NULL,
        message TEXT NOT NULL,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);

    // Add unique constraint for existing DBs (safe if already exists)
    await client.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS exchange_rates_pair_idx
      ON exchange_rates (from_currency, to_currency)
    `);

    // Seed exchange rates (ON CONFLICT — safe to re-run on existing DB)
    await client.query(`
      INSERT INTO exchange_rates (from_currency, to_currency, rate) VALUES
        ('USD', 'RUB', 92.50),
        ('EUR', 'RUB', 100.20),
        ('GBP', 'RUB', 116.80),
        ('CNY', 'RUB', 12.75),
        ('RUB', 'USD', 0.010811),
        ('RUB', 'EUR', 0.009980),
        ('RUB', 'GBP', 0.008562),
        ('RUB', 'CNY', 0.078431),
        ('USD', 'EUR', 0.9231),
        ('EUR', 'USD', 1.0832),
        ('USD', 'GBP', 0.7920),
        ('GBP', 'USD', 1.2627),
        ('USD', 'CNY', 7.2549),
        ('CNY', 'USD', 0.1378),
        ('EUR', 'GBP', 0.8579),
        ('GBP', 'EUR', 1.1657),
        ('EUR', 'CNY', 7.8588),
        ('CNY', 'EUR', 0.1273),
        ('GBP', 'CNY', 9.1608),
        ('CNY', 'GBP', 0.1092)
      ON CONFLICT (from_currency, to_currency) DO NOTHING
    `);

    // Seed stocks (ON CONFLICT — safe to re-run on existing DB)
    await client.query(`
      INSERT INTO stocks (symbol, name, price, change_percent, currency) VALUES
        ('SBER', 'Сбербанк', 295.50, 1.25, 'RUB'),
        ('GAZP', 'Газпром', 163.80, -0.45, 'RUB'),
        ('LKOH', 'ЛУКОЙЛ', 7250.00, 0.80, 'RUB'),
        ('YAND', 'Яндекс', 3890.00, 2.10, 'RUB'),
        ('ROSN', 'Роснефть', 580.20, -0.30, 'RUB'),
        ('GMKN', 'Норникель', 15600.00, 0.55, 'RUB'),
        ('MTSS', 'МТС', 280.40, -1.20, 'RUB'),
        ('AAPL', 'Apple Inc.', 178.50, 1.80, 'USD'),
        ('GOOGL', 'Alphabet Inc.', 141.20, 0.95, 'USD'),
        ('MSFT', 'Microsoft Corp.', 378.90, 1.45, 'USD'),
        ('SHEL', 'Shell plc', 27.45, 0.65, 'GBP'),
        ('HSBA', 'HSBC Holdings', 6.82, -0.35, 'GBP'),
        ('BP', 'BP plc', 4.95, 0.40, 'GBP'),
        ('SAP', 'SAP SE', 192.30, 1.10, 'EUR'),
        ('SIE', 'Siemens AG', 178.60, -0.25, 'EUR'),
        ('AIR', 'Airbus SE', 145.80, 0.70, 'EUR'),
        ('BABA', 'Alibaba Group', 85.40, 2.30, 'CNY'),
        ('JD', 'JD.com Inc.', 128.50, -1.15, 'CNY'),
        ('BIDU', 'Baidu Inc.', 102.70, 0.90, 'CNY')
      ON CONFLICT (symbol) DO NOTHING
    `);

    console.log('Database tables initialized');
  } finally {
    client.release();
  }
}

export default pool;
