import { Router, Response } from 'express';
import pool from '../config/database';
import { AuthRequest, authMiddleware } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();
router.use(authMiddleware);

// Get exchange rates
router.get('/exchange-rates', async (req: AuthRequest, res: Response, next) => {
  try {
    const result = await pool.query('SELECT * FROM exchange_rates ORDER BY from_currency, to_currency');
    res.json(result.rows.map(row => ({
      id: row.id,
      fromCurrency: row.from_currency,
      toCurrency: row.to_currency,
      rate: parseFloat(row.rate),
      updatedAt: row.updated_at,
    })));
  } catch (err) {
    next(err);
  }
});

// Exchange currency
router.post('/exchange', async (req: AuthRequest, res: Response, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { fromAccountId, toAccountId, amount } = req.body;

    if (!fromAccountId || !toAccountId || !amount) {
      throw new AppError(400, 'fromAccountId, toAccountId, and amount are required');
    }

    const fromAcc = await client.query(
      "SELECT * FROM accounts WHERE id = $1 AND user_id = $2 AND status = 'ACTIVE' FOR UPDATE",
      [fromAccountId, req.userId]
    );
    if (fromAcc.rows.length === 0) throw new AppError(404, 'Source account not found');

    const toAcc = await client.query(
      "SELECT * FROM accounts WHERE id = $1 AND user_id = $2 AND status = 'ACTIVE' FOR UPDATE",
      [toAccountId, req.userId]
    );
    if (toAcc.rows.length === 0) throw new AppError(404, 'Target account not found');

    const fromCurrency = fromAcc.rows[0].currency;
    const toCurrency = toAcc.rows[0].currency;

    if (fromCurrency === toCurrency) throw new AppError(400, 'Same currency exchange not allowed');

    let exchangeRate: number;
    const direct = await client.query(
      'SELECT rate FROM exchange_rates WHERE from_currency = $1 AND to_currency = $2',
      [fromCurrency, toCurrency]
    );
    if (direct.rows.length > 0) {
      exchangeRate = parseFloat(direct.rows[0].rate);
    } else {
      const reverse = await client.query(
        'SELECT rate FROM exchange_rates WHERE from_currency = $1 AND to_currency = $2',
        [toCurrency, fromCurrency]
      );
      if (reverse.rows.length === 0) throw new AppError(400, 'Exchange rate not found');
      exchangeRate = 1 / parseFloat(reverse.rows[0].rate);
    }
    const fromAmount = parseFloat(amount);
    const toAmount = fromAmount * exchangeRate;

    const fromBalance = parseFloat(fromAcc.rows[0].balance);
    if (fromBalance < fromAmount) throw new AppError(400, 'Insufficient funds');

    const newFromBalance = fromBalance - fromAmount;
    const newToBalance = parseFloat(toAcc.rows[0].balance) + toAmount;

    await client.query('UPDATE accounts SET balance = $1 WHERE id = $2', [newFromBalance, fromAccountId]);
    await client.query('UPDATE accounts SET balance = $1 WHERE id = $2', [newToBalance, toAccountId]);

    await client.query(
      `INSERT INTO transactions (account_id, type, amount, balance_after, description)
       VALUES ($1, 'WITHDRAWAL', $2, $3, $4)`,
      [fromAccountId, fromAmount, newFromBalance, `Exchange ${fromCurrency} → ${toCurrency}`]
    );
    await client.query(
      `INSERT INTO transactions (account_id, type, amount, balance_after, description)
       VALUES ($1, 'DEPOSIT', $2, $3, $4)`,
      [toAccountId, toAmount, newToBalance, `Exchange ${fromCurrency} → ${toCurrency}`]
    );

    await client.query('COMMIT');
    res.json({
      message: 'Exchange successful',
      fromAmount,
      toAmount: Math.round(toAmount * 100) / 100,
      rate: exchangeRate,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

export default router;
