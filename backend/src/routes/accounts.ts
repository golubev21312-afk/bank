import { Router, Response } from 'express';
import pool from '../config/database';
import { AuthRequest, authMiddleware } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();
router.use(authMiddleware);

function generateAccountNumber(): string {
  let number = '4081';
  for (let i = 0; i < 16; i++) {
    number += Math.floor(Math.random() * 10);
  }
  return number;
}

router.get('/', async (req: AuthRequest, res: Response, next) => {
  try {
    const result = await pool.query(
      'SELECT * FROM accounts WHERE user_id = $1 ORDER BY created_at DESC',
      [req.userId]
    );
    res.json(result.rows.map(mapAccount));
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req: AuthRequest, res: Response, next) => {
  try {
    const { accountType, currency } = req.body;
    let accountNumber: string;
    do {
      accountNumber = generateAccountNumber();
      const exists = await pool.query('SELECT id FROM accounts WHERE account_number = $1', [accountNumber]);
      if (exists.rows.length === 0) break;
    } while (true);

    const result = await pool.query(
      'INSERT INTO accounts (user_id, account_number, account_type, balance, currency, status) VALUES ($1, $2, $3, 0, $4, $5) RETURNING *',
      [req.userId, accountNumber, accountType || 'CHECKING', currency || 'RUB', 'ACTIVE']
    );
    res.json(mapAccount(result.rows[0]));
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req: AuthRequest, res: Response, next) => {
  try {
    const result = await pool.query(
      'SELECT * FROM accounts WHERE id = $1 AND user_id = $2',
      [req.params.id, req.userId]
    );
    if (result.rows.length === 0) {
      throw new AppError(404, 'Account not found');
    }
    res.json(mapAccount(result.rows[0]));
  } catch (err) {
    next(err);
  }
});

function mapAccount(row: any) {
  return {
    id: row.id,
    accountNumber: row.account_number,
    accountType: row.account_type,
    balance: parseFloat(row.balance),
    currency: row.currency,
    status: row.status,
    createdAt: row.created_at,
  };
}

export default router;
