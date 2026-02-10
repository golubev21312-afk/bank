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
      `SELECT t.*, a.account_number FROM transactions t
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
      `SELECT t.*, a.account_number FROM transactions t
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
      `SELECT t.*, a.account_number FROM transactions t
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
    if (fromBalance < parseFloat(amount)) throw new AppError(400, 'Insufficient funds');

    const toAcc = await client.query('SELECT * FROM accounts WHERE account_number = $1 FOR UPDATE', [toAccountNumber]);
    if (toAcc.rows.length === 0) throw new AppError(404, 'Recipient account not found: ' + toAccountNumber);

    const newFromBalance = fromBalance - parseFloat(amount);
    const newToBalance = parseFloat(toAcc.rows[0].balance) + parseFloat(amount);

    await client.query('UPDATE accounts SET balance = $1 WHERE id = $2', [newFromBalance, fromAccountId]);
    await client.query('UPDATE accounts SET balance = $1 WHERE id = $2', [newToBalance, toAcc.rows[0].id]);

    const desc = description || 'Transfer';

    await client.query(
      `INSERT INTO transactions (account_id, type, amount, balance_after, description, recipient_account)
       VALUES ($1, 'TRANSFER_OUT', $2, $3, $4, $5)`,
      [fromAccountId, amount, newFromBalance, desc, toAccountNumber]
    );
    await client.query(
      `INSERT INTO transactions (account_id, type, amount, balance_after, description, recipient_account)
       VALUES ($1, 'TRANSFER_IN', $2, $3, $4, $5)`,
      [toAcc.rows[0].id, amount, newToBalance, desc, fromAcc.rows[0].account_number]
    );

    await client.query('COMMIT');
    res.json({ message: 'Transfer successful' });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

async function verifyAccountOwner(accountId: number, userId: number) {
  const result = await pool.query('SELECT id FROM accounts WHERE id = $1 AND user_id = $2', [accountId, userId]);
  if (result.rows.length === 0) throw new AppError(404, 'Account not found');
}

function mapTransaction(row: any) {
  return {
    id: row.id,
    accountId: row.account_id,
    accountNumber: row.account_number,
    type: row.type,
    amount: parseFloat(row.amount),
    balanceAfter: parseFloat(row.balance_after),
    description: row.description,
    recipientAccount: row.recipient_account,
    createdAt: row.created_at,
  };
}

export default router;
