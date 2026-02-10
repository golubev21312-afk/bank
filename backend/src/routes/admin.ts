import { Router, Response } from 'express';
import pool from '../config/database';
import { AuthRequest, authMiddleware, adminMiddleware } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();

// POST /setup — become first admin (only works when no admins exist)
router.post('/setup', authMiddleware, async (req: AuthRequest, res: Response, next) => {
  try {
    const existing = await pool.query("SELECT id FROM users WHERE role = 'admin' LIMIT 1");
    if (existing.rows.length > 0) {
      throw new AppError(400, 'Admin already exists');
    }
    await pool.query("UPDATE users SET role = 'admin' WHERE id = $1", [req.userId]);
    res.json({ message: 'You are now admin' });
  } catch (err) {
    next(err);
  }
});

// GET /setup/status — check if admin exists (no auth needed for page to render)
router.get('/setup/status', authMiddleware, async (req: AuthRequest, res: Response, next) => {
  try {
    const existing = await pool.query("SELECT id FROM users WHERE role = 'admin' LIMIT 1");
    res.json({ adminExists: existing.rows.length > 0 });
  } catch (err) {
    next(err);
  }
});

router.use(authMiddleware);
router.use(adminMiddleware);

// GET /users — list all users with account info
router.get('/users', async (req: AuthRequest, res: Response, next) => {
  try {
    const result = await pool.query(`
      SELECT u.id, u.email, u.first_name, u.last_name, u.phone, u.role, u.is_blocked, u.created_at,
        COUNT(a.id) AS accounts_count,
        COALESCE(SUM(CASE WHEN a.status = 'ACTIVE' THEN a.balance ELSE 0 END), 0) AS total_balance
      FROM users u
      LEFT JOIN accounts a ON a.user_id = u.id
      GROUP BY u.id
      ORDER BY u.created_at DESC
    `);
    res.json(result.rows.map(r => ({
      id: r.id,
      email: r.email,
      firstName: r.first_name,
      lastName: r.last_name,
      phone: r.phone,
      role: r.role || 'user',
      isBlocked: r.is_blocked || false,
      createdAt: r.created_at,
      accountsCount: parseInt(r.accounts_count),
      totalBalance: parseFloat(r.total_balance),
    })));
  } catch (err) {
    next(err);
  }
});

// GET /users/:id — user details with accounts, loans, cards
router.get('/users/:id', async (req: AuthRequest, res: Response, next) => {
  try {
    const userId = parseInt(req.params.id);

    const userResult = await pool.query(
      'SELECT id, email, first_name, last_name, phone, role, is_blocked, created_at FROM users WHERE id = $1',
      [userId]
    );
    if (userResult.rows.length === 0) throw new AppError(404, 'User not found');

    const user = userResult.rows[0];

    const accounts = await pool.query(
      'SELECT id, account_number, account_type, balance, currency, status, created_at FROM accounts WHERE user_id = $1 ORDER BY created_at DESC',
      [userId]
    );

    const loans = await pool.query(
      'SELECT id, amount, interest_rate, term_months, monthly_payment, remaining_amount, status, created_at FROM loans WHERE user_id = $1 ORDER BY created_at DESC',
      [userId]
    );

    const cards = await pool.query(
      `SELECT c.id, c.card_number, c.card_type, c.status, c.created_at, a.account_number
       FROM cards c JOIN accounts a ON c.account_id = a.id
       WHERE a.user_id = $1 ORDER BY c.created_at DESC`,
      [userId]
    );

    res.json({
      id: user.id,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      phone: user.phone,
      role: user.role || 'user',
      isBlocked: user.is_blocked || false,
      createdAt: user.created_at,
      accounts: accounts.rows.map(a => ({
        id: a.id,
        accountNumber: a.account_number,
        accountType: a.account_type,
        balance: parseFloat(a.balance),
        currency: a.currency,
        status: a.status,
        createdAt: a.created_at,
      })),
      loans: loans.rows.map(l => ({
        id: l.id,
        amount: parseFloat(l.amount),
        interestRate: parseFloat(l.interest_rate),
        termMonths: l.term_months,
        monthlyPayment: parseFloat(l.monthly_payment),
        remainingAmount: parseFloat(l.remaining_amount),
        status: l.status,
        createdAt: l.created_at,
      })),
      cards: cards.rows.map(c => ({
        id: c.id,
        cardNumber: c.card_number,
        cardType: c.card_type,
        status: c.status,
        accountNumber: c.account_number,
        createdAt: c.created_at,
      })),
    });
  } catch (err) {
    next(err);
  }
});

// PUT /users/:id/block — block/unblock user
router.put('/users/:id/block', async (req: AuthRequest, res: Response, next) => {
  try {
    const userId = parseInt(req.params.id);
    if (userId === req.userId) throw new AppError(400, 'Cannot block yourself');

    const { blocked } = req.body;
    await pool.query('UPDATE users SET is_blocked = $1 WHERE id = $2', [!!blocked, userId]);
    res.json({ message: blocked ? 'User blocked' : 'User unblocked' });
  } catch (err) {
    next(err);
  }
});

// PUT /users/:id/role — change user role
router.put('/users/:id/role', async (req: AuthRequest, res: Response, next) => {
  try {
    const userId = parseInt(req.params.id);
    if (userId === req.userId) throw new AppError(400, 'Cannot change own role');

    const { role } = req.body;
    if (role !== 'admin' && role !== 'user') throw new AppError(400, 'Invalid role');

    await pool.query('UPDATE users SET role = $1 WHERE id = $2', [role, userId]);
    res.json({ message: `Role changed to ${role}` });
  } catch (err) {
    next(err);
  }
});

// GET /stats — system statistics
router.get('/stats', async (req: AuthRequest, res: Response, next) => {
  try {
    const users = await pool.query('SELECT COUNT(*) AS count FROM users');
    const accounts = await pool.query('SELECT COUNT(*) AS count FROM accounts');
    const activeAccounts = await pool.query("SELECT COUNT(*) AS count FROM accounts WHERE status = 'ACTIVE'");
    const systemBalance = await pool.query("SELECT COALESCE(SUM(balance), 0) AS total FROM accounts WHERE status = 'ACTIVE'");
    const transactions = await pool.query('SELECT COUNT(*) AS count FROM transactions');
    const transactionVolume = await pool.query('SELECT COALESCE(SUM(amount), 0) AS total FROM transactions');
    const totalLoans = await pool.query('SELECT COUNT(*) AS count FROM loans');
    const activeLoans = await pool.query("SELECT COUNT(*) AS count FROM loans WHERE status = 'ACTIVE'");
    const loanVolume = await pool.query('SELECT COALESCE(SUM(amount), 0) AS total FROM loans');

    res.json({
      totalUsers: parseInt(users.rows[0].count),
      totalAccounts: parseInt(accounts.rows[0].count),
      activeAccounts: parseInt(activeAccounts.rows[0].count),
      systemBalance: parseFloat(systemBalance.rows[0].total),
      totalTransactions: parseInt(transactions.rows[0].count),
      transactionVolume: parseFloat(transactionVolume.rows[0].total),
      totalLoans: parseInt(totalLoans.rows[0].count),
      activeLoans: parseInt(activeLoans.rows[0].count),
      loanVolume: parseFloat(loanVolume.rows[0].total),
    });
  } catch (err) {
    next(err);
  }
});

// GET /transactions — all transactions with pagination and search
router.get('/transactions', async (req: AuthRequest, res: Response, next) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const search = (req.query.search as string) || '';
    const offset = (page - 1) * limit;

    let whereClause = '';
    const params: any[] = [];

    if (search) {
      params.push(`%${search}%`);
      whereClause = `WHERE t.description ILIKE $${params.length} OR a.account_number ILIKE $${params.length} OR u.email ILIKE $${params.length}`;
    }

    const countResult = await pool.query(
      `SELECT COUNT(*) AS count FROM transactions t
       JOIN accounts a ON t.account_id = a.id
       JOIN users u ON a.user_id = u.id
       ${whereClause}`,
      params
    );

    const result = await pool.query(
      `SELECT t.id, t.account_id, t.type, t.amount, t.balance_after, t.description, t.recipient_account, t.created_at,
              a.account_number, a.currency, u.email, u.first_name, u.last_name
       FROM transactions t
       JOIN accounts a ON t.account_id = a.id
       JOIN users u ON a.user_id = u.id
       ${whereClause}
       ORDER BY t.created_at DESC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset]
    );

    res.json({
      transactions: result.rows.map(r => ({
        id: r.id,
        accountId: r.account_id,
        accountNumber: r.account_number,
        currency: r.currency,
        type: r.type,
        amount: parseFloat(r.amount),
        balanceAfter: parseFloat(r.balance_after),
        description: r.description,
        recipientAccount: r.recipient_account,
        createdAt: r.created_at,
        userEmail: r.email,
        userName: `${r.first_name} ${r.last_name}`,
      })),
      total: parseInt(countResult.rows[0].count),
      page,
      limit,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
