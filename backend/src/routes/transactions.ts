import { Router, Response } from 'express';
import pool from '../config/database';
import { AuthRequest, authMiddleware } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();
router.use(authMiddleware);

// All user transactions
router.get('/transactions', async (req: AuthRequest, res: Response, next) => {
  try {
    const result = await pool.query(
      `SELECT t.*, a.account_number, a.currency FROM transactions t
       JOIN accounts a ON t.account_id = a.id
       WHERE a.user_id = $1 ORDER BY t.created_at DESC`,
      [req.userId]
    );
    res.json(result.rows.map(mapTransaction));
  } catch (err) {
    next(err);
  }
});

// Recent 5 transactions
router.get('/transactions/recent', async (req: AuthRequest, res: Response, next) => {
  try {
    const result = await pool.query(
      `SELECT t.*, a.account_number, a.currency FROM transactions t
       JOIN accounts a ON t.account_id = a.id
       WHERE a.user_id = $1 ORDER BY t.created_at DESC LIMIT 5`,
      [req.userId]
    );
    res.json(result.rows.map(mapTransaction));
  } catch (err) {
    next(err);
  }
});

// Account transactions
router.get('/accounts/:id/transactions', async (req: AuthRequest, res: Response, next) => {
  try {
    await verifyAccountOwner(parseInt(req.params.id), req.userId!);
    const result = await pool.query(
      `SELECT t.*, a.account_number, a.currency FROM transactions t
       JOIN accounts a ON t.account_id = a.id
       WHERE t.account_id = $1 ORDER BY t.created_at DESC`,
      [req.params.id]
    );
    res.json(result.rows.map(mapTransaction));
  } catch (err) {
    next(err);
  }
});

// Deposit
router.post('/accounts/:id/deposit', async (req: AuthRequest, res: Response, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const accountId = parseInt(req.params.id);
    const { amount, description } = req.body;

    const acc = await client.query('SELECT * FROM accounts WHERE id = $1 AND user_id = $2 FOR UPDATE', [accountId, req.userId]);
    if (acc.rows.length === 0) throw new AppError(404, 'Account not found');

    const newBalance = parseFloat(acc.rows[0].balance) + parseFloat(amount);
    await client.query('UPDATE accounts SET balance = $1 WHERE id = $2', [newBalance, accountId]);

    const tx = await client.query(
      `INSERT INTO transactions (account_id, type, amount, balance_after, description)
       VALUES ($1, 'DEPOSIT', $2, $3, $4) RETURNING *`,
      [accountId, amount, newBalance, description || 'Deposit']
    );

    await client.query('COMMIT');
    res.json({ ...mapTransaction({ ...tx.rows[0], account_number: acc.rows[0].account_number }) });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

// Withdraw
router.post('/accounts/:id/withdraw', async (req: AuthRequest, res: Response, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const accountId = parseInt(req.params.id);
    const { amount, description } = req.body;

    const acc = await client.query('SELECT * FROM accounts WHERE id = $1 AND user_id = $2 FOR UPDATE', [accountId, req.userId]);
    if (acc.rows.length === 0) throw new AppError(404, 'Account not found');

    const balance = parseFloat(acc.rows[0].balance);
    if (balance < parseFloat(amount)) throw new AppError(400, 'Insufficient funds');

    const newBalance = balance - parseFloat(amount);
    await client.query('UPDATE accounts SET balance = $1 WHERE id = $2', [newBalance, accountId]);

    const tx = await client.query(
      `INSERT INTO transactions (account_id, type, amount, balance_after, description)
       VALUES ($1, 'WITHDRAWAL', $2, $3, $4) RETURNING *`,
      [accountId, amount, newBalance, description || 'Withdrawal']
    );

    await client.query('COMMIT');
    res.json({ ...mapTransaction({ ...tx.rows[0], account_number: acc.rows[0].account_number }) });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

// Transfer
router.post('/transfers', async (req: AuthRequest, res: Response, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { fromAccountId, toAccountNumber, amount, description } = req.body;

    const fromAcc = await client.query('SELECT * FROM accounts WHERE id = $1 AND user_id = $2 FOR UPDATE', [fromAccountId, req.userId]);
    if (fromAcc.rows.length === 0) throw new AppError(404, 'Source account not found');

    const fromBalance = parseFloat(fromAcc.rows[0].balance);
    const sendAmount = parseFloat(amount);
    if (fromBalance < sendAmount) throw new AppError(400, 'Insufficient funds');

    const toAcc = await client.query('SELECT * FROM accounts WHERE account_number = $1 FOR UPDATE', [toAccountNumber]);
    if (toAcc.rows.length === 0) throw new AppError(404, 'Recipient account not found: ' + toAccountNumber);

    const fromCurrency = fromAcc.rows[0].currency;
    const toCurrency = toAcc.rows[0].currency;
    const rate = await getExchangeRate(client, fromCurrency, toCurrency);
    const receiveAmount = rate ? Math.round(sendAmount * rate * 100) / 100 : sendAmount;

    const newFromBalance = fromBalance - sendAmount;
    const newToBalance = parseFloat(toAcc.rows[0].balance) + receiveAmount;

    await client.query('UPDATE accounts SET balance = $1 WHERE id = $2', [newFromBalance, fromAccountId]);
    await client.query('UPDATE accounts SET balance = $1 WHERE id = $2', [newToBalance, toAcc.rows[0].id]);

    const rateInfo = rate ? ` (${fromCurrency}→${toCurrency} @${rate})` : '';
    const desc = (description || 'Transfer') + rateInfo;

    await client.query(
      `INSERT INTO transactions (account_id, type, amount, balance_after, description, recipient_account)
       VALUES ($1, 'TRANSFER_OUT', $2, $3, $4, $5)`,
      [fromAccountId, sendAmount, newFromBalance, desc, toAccountNumber]
    );
    await client.query(
      `INSERT INTO transactions (account_id, type, amount, balance_after, description, recipient_account)
       VALUES ($1, 'TRANSFER_IN', $2, $3, $4, $5)`,
      [toAcc.rows[0].id, receiveAmount, newToBalance, desc, fromAcc.rows[0].account_number]
    );

    await client.query('COMMIT');
    res.json({
      message: 'Transfer successful',
      ...(rate ? { converted: true, fromAmount: sendAmount, fromCurrency, toAmount: receiveAmount, toCurrency, rate } : {}),
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

// Transfer by phone number
router.post('/transfers/by-phone', async (req: AuthRequest, res: Response, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { fromAccountId, phone, amount, description } = req.body;

    if (!phone) throw new AppError(400, 'Phone number is required');

    const fromAcc = await client.query('SELECT * FROM accounts WHERE id = $1 AND user_id = $2 FOR UPDATE', [fromAccountId, req.userId]);
    if (fromAcc.rows.length === 0) throw new AppError(404, 'Source account not found');

    const fromBalance = parseFloat(fromAcc.rows[0].balance);
    if (fromBalance < parseFloat(amount)) throw new AppError(400, 'Insufficient funds');

    // Find recipient by phone
    const recipientUser = await client.query('SELECT id FROM users WHERE phone = $1', [phone]);
    if (recipientUser.rows.length === 0) throw new AppError(404, 'Recipient not found by phone number');

    const recipientUserId = recipientUser.rows[0].id;
    if (recipientUserId === req.userId) throw new AppError(400, 'Cannot transfer to yourself');

    // Get first active account of recipient (prefer same currency, fallback to any)
    let toAcc = await client.query(
      "SELECT * FROM accounts WHERE user_id = $1 AND status = 'ACTIVE' AND currency = $2 ORDER BY created_at ASC LIMIT 1",
      [recipientUserId, fromAcc.rows[0].currency]
    );
    if (toAcc.rows.length === 0) {
      toAcc = await client.query(
        "SELECT * FROM accounts WHERE user_id = $1 AND status = 'ACTIVE' ORDER BY created_at ASC LIMIT 1",
        [recipientUserId]
      );
    }
    if (toAcc.rows.length === 0) throw new AppError(404, 'Recipient has no active account');

    const fromCurrency = fromAcc.rows[0].currency;
    const toCurrency = toAcc.rows[0].currency;
    const sendAmount = parseFloat(amount);
    const rate = await getExchangeRate(client, fromCurrency, toCurrency);
    const receiveAmount = rate ? Math.round(sendAmount * rate * 100) / 100 : sendAmount;

    const newFromBalance = fromBalance - sendAmount;
    const newToBalance = parseFloat(toAcc.rows[0].balance) + receiveAmount;

    await client.query('UPDATE accounts SET balance = $1 WHERE id = $2', [newFromBalance, fromAccountId]);
    await client.query('UPDATE accounts SET balance = $1 WHERE id = $2', [newToBalance, toAcc.rows[0].id]);

    const rateInfo = rate ? ` (${fromCurrency}→${toCurrency} @${rate})` : '';
    const desc = (description || `Transfer to phone ${phone}`) + rateInfo;

    await client.query(
      `INSERT INTO transactions (account_id, type, amount, balance_after, description, recipient_account)
       VALUES ($1, 'TRANSFER_OUT', $2, $3, $4, $5)`,
      [fromAccountId, sendAmount, newFromBalance, desc, toAcc.rows[0].account_number]
    );
    await client.query(
      `INSERT INTO transactions (account_id, type, amount, balance_after, description, recipient_account)
       VALUES ($1, 'TRANSFER_IN', $2, $3, $4, $5)`,
      [toAcc.rows[0].id, receiveAmount, newToBalance, desc, fromAcc.rows[0].account_number]
    );

    await client.query('COMMIT');
    res.json({
      message: 'Transfer successful',
      ...(rate ? { converted: true, fromAmount: sendAmount, fromCurrency, toAmount: receiveAmount, toCurrency, rate } : {}),
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

// External transfer (from "another bank" with delay)
router.post('/external-transfer', async (req: AuthRequest, res: Response, next) => {
  const client = await pool.connect();
  try {
    const { accountId, amount, bankName, description } = req.body;

    const acc = await client.query('SELECT * FROM accounts WHERE id = $1 AND user_id = $2', [accountId, req.userId]);
    if (acc.rows.length === 0) throw new AppError(404, 'Account not found');

    res.json({ message: 'External transfer initiated. Funds will arrive shortly.' });

    // Simulate delay (2 seconds)
    setTimeout(async () => {
      const c = await pool.connect();
      try {
        await c.query('BEGIN');
        const a = await c.query('SELECT * FROM accounts WHERE id = $1 FOR UPDATE', [accountId]);
        const newBalance = parseFloat(a.rows[0].balance) + parseFloat(amount);
        await c.query('UPDATE accounts SET balance = $1 WHERE id = $2', [newBalance, accountId]);
        await c.query(
          `INSERT INTO transactions (account_id, type, amount, balance_after, description)
           VALUES ($1, 'DEPOSIT', $2, $3, $4)`,
          [accountId, amount, newBalance, description || `Transfer from ${bankName || 'external bank'}`]
        );
        await c.query('COMMIT');
      } catch (e) {
        await c.query('ROLLBACK');
      } finally {
        c.release();
      }
    }, 2000);
  } catch (err) {
    next(err);
  } finally {
    client.release();
  }
});

// Get exchange rate between two currencies, returns null if same currency (no conversion needed)
async function getExchangeRate(client: any, fromCurrency: string, toCurrency: string): Promise<number | null> {
  if (fromCurrency === toCurrency) return null;
  const rate = await client.query(
    'SELECT rate FROM exchange_rates WHERE from_currency = $1 AND to_currency = $2',
    [fromCurrency, toCurrency]
  );
  if (rate.rows.length > 0) return parseFloat(rate.rows[0].rate);
  // Try reverse rate
  const reverse = await client.query(
    'SELECT rate FROM exchange_rates WHERE from_currency = $1 AND to_currency = $2',
    [toCurrency, fromCurrency]
  );
  if (reverse.rows.length > 0) return 1 / parseFloat(reverse.rows[0].rate);
  throw new AppError(400, `Exchange rate not found: ${fromCurrency} → ${toCurrency}`);
}

async function verifyAccountOwner(accountId: number, userId: number) {
  const result = await pool.query('SELECT id FROM accounts WHERE id = $1 AND user_id = $2', [accountId, userId]);
  if (result.rows.length === 0) throw new AppError(404, 'Account not found');
}

function mapTransaction(row: any) {
  return {
    id: row.id,
    accountId: row.account_id,
    accountNumber: row.account_number,
    currency: row.currency || null,
    type: row.type,
    amount: parseFloat(row.amount),
    balanceAfter: parseFloat(row.balance_after),
    description: row.description,
    recipientAccount: row.recipient_account,
    createdAt: row.created_at,
  };
}

export default router;
