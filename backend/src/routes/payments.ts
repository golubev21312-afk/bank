import { Router, Response } from 'express';
import pool from '../config/database';
import { AuthRequest, authMiddleware } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();
router.use(authMiddleware);

// Get payment history
router.get('/', async (req: AuthRequest, res: Response, next) => {
  try {
    const result = await pool.query(
      `SELECT p.* FROM payments p
       JOIN accounts a ON p.account_id = a.id
       WHERE a.user_id = $1
       ORDER BY p.created_at DESC`,
      [req.userId]
    );
    res.json(result.rows.map(mapPayment));
  } catch (err) {
    next(err);
  }
});

// Make payment
router.post('/', async (req: AuthRequest, res: Response, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { accountId, category, provider, accountNumber, amount } = req.body;

    if (!accountId || !category || !provider || !accountNumber || !amount) {
      throw new AppError(400, 'All fields are required');
    }

    const acc = await client.query(
      "SELECT * FROM accounts WHERE id = $1 AND user_id = $2 AND status = 'ACTIVE' FOR UPDATE",
      [accountId, req.userId]
    );
    if (acc.rows.length === 0) throw new AppError(404, 'Account not found');

    const payAmount = parseFloat(amount); // payment amount in RUB
    const accountCurrency = acc.rows[0].currency;

    // Convert from RUB to account currency if needed (payments are always in RUB)
    let deductAmount = payAmount;
    let rateInfo = '';
    if (accountCurrency !== 'RUB') {
      let rate: number;
      const direct = await client.query(
        'SELECT rate FROM exchange_rates WHERE from_currency = $1 AND to_currency = $2',
        ['RUB', accountCurrency]
      );
      if (direct.rows.length > 0) {
        rate = parseFloat(direct.rows[0].rate);
      } else {
        const reverse = await client.query(
          'SELECT rate FROM exchange_rates WHERE from_currency = $1 AND to_currency = $2',
          [accountCurrency, 'RUB']
        );
        if (reverse.rows.length === 0) throw new AppError(400, `Exchange rate not found: RUB → ${accountCurrency}`);
        rate = 1 / parseFloat(reverse.rows[0].rate);
      }
      deductAmount = Math.round(payAmount * rate * 100) / 100;
      rateInfo = ` (${payAmount} RUB → ${deductAmount} ${accountCurrency})`;
    }

    const balance = parseFloat(acc.rows[0].balance);
    if (balance < deductAmount) throw new AppError(400, 'Insufficient funds');

    const newBalance = balance - deductAmount;
    await client.query('UPDATE accounts SET balance = $1 WHERE id = $2', [newBalance, accountId]);

    const payment = await client.query(
      `INSERT INTO payments (account_id, category, provider, account_number, amount, status)
       VALUES ($1, $2, $3, $4, $5, 'SUCCESS') RETURNING *`,
      [accountId, category, provider, accountNumber, payAmount]
    );

    await client.query(
      `INSERT INTO transactions (account_id, type, amount, balance_after, description)
       VALUES ($1, 'WITHDRAWAL', $2, $3, $4)`,
      [accountId, deductAmount, newBalance, `Payment: ${provider}${rateInfo}`]
    );

    await client.query('COMMIT');
    res.json(mapPayment(payment.rows[0]));
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

function mapPayment(row: any) {
  return {
    id: row.id,
    accountId: row.account_id,
    category: row.category,
    provider: row.provider,
    accountNumber: row.account_number,
    amount: parseFloat(row.amount),
    status: row.status,
    createdAt: row.created_at,
  };
}

export default router;
