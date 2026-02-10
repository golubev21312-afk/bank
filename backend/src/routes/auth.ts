import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../config/database';
import { JWT_SECRET, JWT_EXPIRATION } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();

router.post('/register', async (req: Request, res: Response, next) => {
  try {
    const { firstName, lastName, email, password, phone } = req.body;

    if (!firstName || !lastName || !email || !password) {
      throw new AppError(400, 'All fields are required');
    }

    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length > 0) {
      throw new AppError(400, 'Email already registered');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      'INSERT INTO users (email, password_hash, first_name, last_name, phone) VALUES ($1, $2, $3, $4, $5) RETURNING id, email, first_name, last_name',
      [email, passwordHash, firstName, lastName, phone || null]
    );

    const user = result.rows[0];

    // Создаём стартовый счёт с начальным балансом
    let accNumber: string;
    do {
      accNumber = '4081' + Array.from({ length: 16 }, () => Math.floor(Math.random() * 10)).join('');
      const exists = await pool.query('SELECT id FROM accounts WHERE account_number = $1', [accNumber]);
      if (exists.rows.length === 0) break;
    } while (true);

    const acc = await pool.query(
      `INSERT INTO accounts (user_id, account_number, account_type, balance, currency, status)
       VALUES ($1, $2, 'CHECKING', 50000, 'RUB', 'ACTIVE') RETURNING id`,
      [user.id, accNumber]
    );

    await pool.query(
      `INSERT INTO transactions (account_id, type, amount, balance_after, description)
       VALUES ($1, 'DEPOSIT', 50000, 50000, 'Welcome bonus')`,
      [acc.rows[0].id]
    );

    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: JWT_EXPIRATION });

    res.json({
      token,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req: Request, res: Response, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      throw new AppError(400, 'Email and password required');
    }

    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (result.rows.length === 0) {
      throw new AppError(401, 'Invalid email or password');
    }

    const user = result.rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      throw new AppError(401, 'Invalid email or password');
    }

    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: JWT_EXPIRATION });

    res.json({
      token,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
