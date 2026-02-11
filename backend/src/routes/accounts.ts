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

// Close account
router.put('/:id/close', async (req: AuthRequest, res: Response, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const accountId = parseInt(req.params.id);
    const { transferToAccountId } = req.body;

    const acc = await client.query(
      'SELECT * FROM accounts WHERE id = $1 AND user_id = $2 FOR UPDATE',
      [accountId, req.userId]
    );
    if (acc.rows.length === 0) throw new AppError(404, 'Account not found');
    if (acc.rows[0].status === 'CLOSED') throw new AppError(400, 'Account already closed');

    // Check if salary project is linked to this account
    const salaryCheck = await client.query(
      'SELECT id FROM salary_projects WHERE account_id = $1 AND is_active = true',
      [accountId]
    );
    if (salaryCheck.rows.length > 0) {
      const { reassignSalaryToAccountId } = req.body;
      if (!reassignSalaryToAccountId) {
        throw new AppError(400, 'Salary linked, provide reassignSalaryToAccountId');
      }
      // Verify target account exists and is active
      const targetSalaryAcc = await client.query(
        'SELECT id FROM accounts WHERE id = $1 AND user_id = $2 AND status = $3',
        [reassignSalaryToAccountId, req.userId, 'ACTIVE']
      );
      if (targetSalaryAcc.rows.length === 0) {
        throw new AppError(404, 'Target salary account not found');
      }
      await client.query(
        'UPDATE salary_projects SET account_id = $1 WHERE account_id = $2 AND is_active = true',
        [reassignSalaryToAccountId, accountId]
      );
    }

    const balance = parseFloat(acc.rows[0].balance);

    if (balance > 0 && !transferToAccountId) {
      throw new AppError(400, 'Account has positive balance. Provide transferToAccountId to transfer remaining funds.');
    }

    if (balance > 0 && transferToAccountId) {
      const targetAcc = await client.query(
        'SELECT * FROM accounts WHERE id = $1 AND user_id = $2 AND status = $3 FOR UPDATE',
        [transferToAccountId, req.userId, 'ACTIVE']
      );
      if (targetAcc.rows.length === 0) throw new AppError(404, 'Target account not found');

      // Auto currency conversion
      const fromCurrency = acc.rows[0].currency;
      const toCurrency = targetAcc.rows[0].currency;
      let receiveAmount = balance;
      let rateInfo = '';
      if (fromCurrency !== toCurrency) {
        // Try direct rate
        let rateResult = await client.query(
          'SELECT rate FROM exchange_rates WHERE from_currency = $1 AND to_currency = $2',
          [fromCurrency, toCurrency]
        );
        let rate: number;
        if (rateResult.rows.length > 0) {
          rate = parseFloat(rateResult.rows[0].rate);
        } else {
          // Try reverse rate
          const reverseResult = await client.query(
            'SELECT rate FROM exchange_rates WHERE from_currency = $1 AND to_currency = $2',
            [toCurrency, fromCurrency]
          );
          if (reverseResult.rows.length === 0) throw new AppError(400, `Exchange rate not found: ${fromCurrency} → ${toCurrency}`);
          rate = 1 / parseFloat(reverseResult.rows[0].rate);
        }
        receiveAmount = Math.round(balance * rate * 100) / 100;
        rateInfo = ` (${fromCurrency}→${toCurrency} @${rate.toFixed(6)})`;
      }

      const newTargetBalance = parseFloat(targetAcc.rows[0].balance) + receiveAmount;
      await client.query('UPDATE accounts SET balance = $1 WHERE id = $2', [newTargetBalance, transferToAccountId]);

      await client.query(
        `INSERT INTO transactions (account_id, type, amount, balance_after, description)
         VALUES ($1, 'TRANSFER_OUT', $2, 0, $3)`,
        [accountId, balance, 'Account closure transfer' + rateInfo]
      );
      await client.query(
        `INSERT INTO transactions (account_id, type, amount, balance_after, description)
         VALUES ($1, 'TRANSFER_IN', $2, $3, $4)`,
        [transferToAccountId, receiveAmount, newTargetBalance, 'Transfer from closed account' + rateInfo]
      );
    }

    await client.query(
      'UPDATE accounts SET status = $1, balance = 0 WHERE id = $2',
      ['CLOSED', accountId]
    );

    await client.query('COMMIT');
    res.json({ message: 'Account closed successfully' });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

// Accrue interest on savings account
router.post('/:id/accrue-interest', async (req: AuthRequest, res: Response, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const accountId = parseInt(req.params.id);

    const acc = await client.query(
      'SELECT * FROM accounts WHERE id = $1 AND user_id = $2 FOR UPDATE',
      [accountId, req.userId]
    );
    if (acc.rows.length === 0) throw new AppError(404, 'Account not found');
    if (acc.rows[0].account_type !== 'SAVINGS') throw new AppError(400, 'Only savings accounts accrue interest');
    if (acc.rows[0].status !== 'ACTIVE') throw new AppError(400, 'Account is not active');

    const balance = parseFloat(acc.rows[0].balance);
    if (balance <= 0) throw new AppError(400, 'Balance must be positive');

    const annualRate = 0.08;
    const monthlyRate = annualRate / 12;
    const interest = Math.round(balance * monthlyRate * 100) / 100;

    const newBalance = Math.round((balance + interest) * 100) / 100;

    await client.query('UPDATE accounts SET balance = $1 WHERE id = $2', [newBalance, accountId]);
    await client.query(
      `INSERT INTO transactions (account_id, type, amount, balance_after, description)
       VALUES ($1, 'DEPOSIT', $2, $3, 'Interest accrual 8% annual')`,
      [accountId, interest, newBalance]
    );

    await client.query('COMMIT');
    res.json({ interest, newBalance });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

// PUT /:id/nickname — set account nickname
router.put('/:id/nickname', async (req: AuthRequest, res: Response, next) => {
  try {
    const { nickname } = req.body;
    if (nickname && nickname.length > 100) {
      throw new AppError(400, 'Nickname too long (max 100)');
    }
    const result = await pool.query(
      'UPDATE accounts SET nickname = $1 WHERE id = $2 AND user_id = $3 RETURNING *',
      [nickname || null, req.params.id, req.userId]
    );
    if (result.rows.length === 0) throw new AppError(404, 'Account not found');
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
    nickname: row.nickname || null,
    createdAt: row.created_at,
  };
}

export default router;
