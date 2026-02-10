import { Router, Response } from 'express';
import pool from '../config/database';
import { AuthRequest, authMiddleware } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();
router.use(authMiddleware);

// Get salary project
router.get('/', async (req: AuthRequest, res: Response, next) => {
  try {
    const result = await pool.query(
      `SELECT sp.*, a.account_number FROM salary_projects sp
       JOIN accounts a ON sp.account_id = a.id
       WHERE sp.user_id = $1 AND sp.is_active = true`,
      [req.userId]
    );
    if (result.rows.length === 0) {
      return res.json(null);
    }
    res.json(mapSalaryProject(result.rows[0]));
  } catch (err) {
    next(err);
  }
});

// Create salary project
router.post('/', async (req: AuthRequest, res: Response, next) => {
  try {
    const { accountId, employerName, salaryAmount, payDay } = req.body;

    if (!accountId || !employerName || !salaryAmount) {
      throw new AppError(400, 'accountId, employerName, and salaryAmount are required');
    }

    const acc = await pool.query(
      "SELECT * FROM accounts WHERE id = $1 AND user_id = $2 AND status = 'ACTIVE'",
      [accountId, req.userId]
    );
    if (acc.rows.length === 0) throw new AppError(404, 'Account not found');

    // Deactivate existing salary project
    await pool.query(
      'UPDATE salary_projects SET is_active = false WHERE user_id = $1',
      [req.userId]
    );

    const result = await pool.query(
      `INSERT INTO salary_projects (user_id, account_id, employer_name, salary_amount, pay_day)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [req.userId, accountId, employerName, salaryAmount, payDay || 10]
    );

    const row = result.rows[0];
    res.json(mapSalaryProject({ ...row, account_number: acc.rows[0].account_number }));
  } catch (err) {
    next(err);
  }
});

// Accrue salary (simulate)
router.post('/accrue', async (req: AuthRequest, res: Response, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const sp = await client.query(
      'SELECT * FROM salary_projects WHERE user_id = $1 AND is_active = true',
      [req.userId]
    );
    if (sp.rows.length === 0) throw new AppError(404, 'No active salary project');

    const salary = sp.rows[0];
    const acc = await client.query(
      'SELECT * FROM accounts WHERE id = $1 FOR UPDATE',
      [salary.account_id]
    );

    const newBalance = parseFloat(acc.rows[0].balance) + parseFloat(salary.salary_amount);
    await client.query('UPDATE accounts SET balance = $1 WHERE id = $2', [newBalance, salary.account_id]);

    await client.query(
      `INSERT INTO transactions (account_id, type, amount, balance_after, description)
       VALUES ($1, 'DEPOSIT', $2, $3, $4)`,
      [salary.account_id, salary.salary_amount, newBalance, `Salary from ${salary.employer_name}`]
    );

    await client.query('COMMIT');
    res.json({ message: 'Salary accrued successfully', amount: parseFloat(salary.salary_amount) });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

// Delete salary project
router.delete('/', async (req: AuthRequest, res: Response, next) => {
  try {
    await pool.query(
      'UPDATE salary_projects SET is_active = false WHERE user_id = $1',
      [req.userId]
    );
    res.json({ message: 'Salary project deactivated' });
  } catch (err) {
    next(err);
  }
});

function mapSalaryProject(row: any) {
  return {
    id: row.id,
    userId: row.user_id,
    accountId: row.account_id,
    accountNumber: row.account_number,
    employerName: row.employer_name,
    salaryAmount: parseFloat(row.salary_amount),
    payDay: row.pay_day,
    isActive: row.is_active,
    createdAt: row.created_at,
  };
}

export default router;
