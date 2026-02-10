import { Router, Response } from 'express';
import pool from '../config/database';
import { AuthRequest, authMiddleware } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();
router.use(authMiddleware);

router.get('/', async (req: AuthRequest, res: Response, next) => {
  try {
    const result = await pool.query(
      `SELECT c.*, a.account_number FROM cards c
       JOIN accounts a ON c.account_id = a.id
       WHERE a.user_id = $1 ORDER BY c.created_at DESC`,
      [req.userId]
    );
    res.json(result.rows.map(mapCard));
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req: AuthRequest, res: Response, next) => {
  try {
    const { accountId, cardType } = req.body;

    const acc = await pool.query('SELECT * FROM accounts WHERE id = $1 AND user_id = $2', [accountId, req.userId]);
    if (acc.rows.length === 0) throw new AppError(404, 'Account not found');

    const user = await pool.query('SELECT first_name, last_name FROM users WHERE id = $1', [req.userId]);
    const holder = `${user.rows[0].first_name.toUpperCase()} ${user.rows[0].last_name.toUpperCase()}`;

    const type = cardType || 'VISA';
    const cardNumber = generateCardNumber(type);
    const masked = cardNumber.substring(0, 4) + ' **** **** ' + cardNumber.substring(12);

    const now = new Date();
    const expiry = `${String(now.getMonth() + 1).padStart(2, '0')}/${String((now.getFullYear() + 3) % 100).padStart(2, '0')}`;

    const result = await pool.query(
      `INSERT INTO cards (account_id, card_number, card_holder, expiry_date, card_type, status)
       VALUES ($1, $2, $3, $4, $5, 'ACTIVE') RETURNING *`,
      [accountId, masked, holder, expiry, type]
    );

    const card = result.rows[0];
    card.account_number = acc.rows[0].account_number;
    res.json(mapCard(card));
  } catch (err) {
    next(err);
  }
});

router.put('/:id/block', async (req: AuthRequest, res: Response, next) => {
  try {
    const result = await pool.query(
      `UPDATE cards SET status = 'BLOCKED'
       WHERE id = $1 AND account_id IN (SELECT id FROM accounts WHERE user_id = $2)
       RETURNING *`,
      [req.params.id, req.userId]
    );
    if (result.rows.length === 0) throw new AppError(404, 'Card not found');

    const acc = await pool.query('SELECT account_number FROM accounts WHERE id = $1', [result.rows[0].account_id]);
    result.rows[0].account_number = acc.rows[0].account_number;
    res.json(mapCard(result.rows[0]));
  } catch (err) {
    next(err);
  }
});

function generateCardNumber(type: string): string {
  let number = type === 'VISA' ? '4' : '5';
  for (let i = 1; i < 16; i++) {
    number += Math.floor(Math.random() * 10);
  }
  return number;
}

function mapCard(row: any) {
  return {
    id: row.id,
    accountId: row.account_id,
    accountNumber: row.account_number,
    cardNumber: row.card_number,
    cardHolder: row.card_holder,
    expiryDate: row.expiry_date,
    cardType: row.card_type,
    status: row.status,
    createdAt: row.created_at,
  };
}

export default router;
