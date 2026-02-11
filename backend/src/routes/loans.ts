import { Router, Response } from 'express';
import pool from '../config/database';
import { AuthRequest, authMiddleware } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();
router.use(authMiddleware);

// Get all user loans
router.get('/', async (req: AuthRequest, res: Response, next) => {
  try {
    const result = await pool.query(
      'SELECT * FROM loans WHERE user_id = $1 ORDER BY created_at DESC',
      [req.userId]
    );
    res.json(result.rows.map(mapLoan));
  } catch (err) {
    next(err);
  }
});

// Get loan details with payment schedule
router.get('/:id', async (req: AuthRequest, res: Response, next) => {
  try {
    const loan = await pool.query(
      'SELECT * FROM loans WHERE id = $1 AND user_id = $2',
      [req.params.id, req.userId]
    );
    if (loan.rows.length === 0) throw new AppError(404, 'Loan not found');

    const payments = await pool.query(
      'SELECT * FROM loan_payments WHERE loan_id = $1 ORDER BY paid_at DESC',
      [req.params.id]
    );

    res.json({
      ...mapLoan(loan.rows[0]),
      payments: payments.rows.map(mapLoanPayment),
    });
  } catch (err) {
    next(err);
  }
});

// Create loan
router.post('/', async (req: AuthRequest, res: Response, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { amount, termMonths, accountId } = req.body;

    if (!amount || !termMonths || !accountId) {
      throw new AppError(400, 'amount, termMonths, and accountId are required');
    }

    const acc = await client.query(
      "SELECT * FROM accounts WHERE id = $1 AND user_id = $2 AND status = 'ACTIVE' FOR UPDATE",
      [accountId, req.userId]
    );
    if (acc.rows.length === 0) throw new AppError(404, 'Account not found');

    const interestRate = 15.0; // 15% annual
    const r = interestRate / 12 / 100;
    const n = termMonths;
    const monthlyPayment = amount * (r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);

    const nextPaymentDate = new Date();
    nextPaymentDate.setMonth(nextPaymentDate.getMonth() + 1);

    const loan = await client.query(
      `INSERT INTO loans (user_id, account_id, amount, interest_rate, term_months, monthly_payment, remaining_amount, status, next_payment_date)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'ACTIVE', $8) RETURNING *`,
      [req.userId, accountId, amount, interestRate, termMonths, monthlyPayment.toFixed(2), amount, nextPaymentDate.toISOString().split('T')[0]]
    );

    // Credit loan amount to account
    const newBalance = parseFloat(acc.rows[0].balance) + parseFloat(amount);
    await client.query('UPDATE accounts SET balance = $1 WHERE id = $2', [newBalance, accountId]);

    await client.query(
      `INSERT INTO transactions (account_id, type, amount, balance_after, description)
       VALUES ($1, 'DEPOSIT', $2, $3, $4)`,
      [accountId, amount, newBalance, 'Loan disbursement']
    );

    await client.query('COMMIT');
    res.json(mapLoan(loan.rows[0]));
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

// Make loan payment
router.post('/:id/pay', async (req: AuthRequest, res: Response, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const loan = await client.query(
      "SELECT * FROM loans WHERE id = $1 AND user_id = $2 AND status = 'ACTIVE' FOR UPDATE",
      [req.params.id, req.userId]
    );
    if (loan.rows.length === 0) throw new AppError(404, 'Active loan not found');

    const loanData = loan.rows[0];
    const remaining = parseFloat(loanData.remaining_amount);
    const requestedAmount = req.body.amount ? parseFloat(req.body.amount) : parseFloat(loanData.monthly_payment);
    if (requestedAmount <= 0) throw new AppError(400, 'Amount must be positive');
    const actualPayment = Math.min(requestedAmount, remaining);

    const acc = await client.query(
      'SELECT * FROM accounts WHERE id = $1 FOR UPDATE',
      [loanData.account_id]
    );
    const balance = parseFloat(acc.rows[0].balance);
    if (balance < actualPayment) throw new AppError(400, 'Insufficient funds for loan payment');

    // Calculate interest and principal
    const monthlyRate = parseFloat(loanData.interest_rate) / 12 / 100;
    const interest = remaining * monthlyRate;
    const principal = actualPayment <= interest ? 0 : actualPayment - interest;
    const remainingAfter = Math.max(0, remaining - principal);

    const newBalance = balance - actualPayment;
    await client.query('UPDATE accounts SET balance = $1 WHERE id = $2', [newBalance, loanData.account_id]);

    await client.query(
      `INSERT INTO transactions (account_id, type, amount, balance_after, description)
       VALUES ($1, 'WITHDRAWAL', $2, $3, $4)`,
      [loanData.account_id, actualPayment, newBalance, 'Loan payment']
    );

    await client.query(
      `INSERT INTO loan_payments (loan_id, amount, principal, interest, remaining_after)
       VALUES ($1, $2, $3, $4, $5)`,
      [loanData.id, actualPayment, principal > 0 ? principal : 0, interest, remainingAfter]
    );

    const nextDate = new Date(loanData.next_payment_date);
    nextDate.setMonth(nextDate.getMonth() + 1);

    if (remainingAfter <= 0.01) {
      await client.query(
        "UPDATE loans SET remaining_amount = 0, status = 'PAID' WHERE id = $1",
        [loanData.id]
      );
    } else {
      await client.query(
        'UPDATE loans SET remaining_amount = $1, next_payment_date = $2 WHERE id = $3',
        [remainingAfter, nextDate.toISOString().split('T')[0], loanData.id]
      );
    }

    await client.query('COMMIT');
    res.json({ message: 'Payment successful', paid: actualPayment, remaining: remainingAfter });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

// Early full loan repayment
router.post('/:id/payoff', async (req: AuthRequest, res: Response, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const loan = await client.query(
      "SELECT * FROM loans WHERE id = $1 AND user_id = $2 AND status = 'ACTIVE' FOR UPDATE",
      [req.params.id, req.userId]
    );
    if (loan.rows.length === 0) throw new AppError(404, 'Active loan not found');

    const loanData = loan.rows[0];
    const remaining = parseFloat(loanData.remaining_amount);
    const monthlyRate = parseFloat(loanData.interest_rate) / 12 / 100;
    // Prorated interest: approximate days since last payment / 30
    const lastPayment = await client.query(
      'SELECT paid_at FROM loan_payments WHERE loan_id = $1 ORDER BY paid_at DESC LIMIT 1',
      [loanData.id]
    );
    let daysSinceLast = 30;
    if (lastPayment.rows.length > 0) {
      daysSinceLast = Math.max(1, Math.ceil((Date.now() - new Date(lastPayment.rows[0].paid_at).getTime()) / (1000 * 60 * 60 * 24)));
    }
    const proratedInterest = remaining * monthlyRate * (daysSinceLast / 30);
    const totalPayoff = Math.round((remaining + proratedInterest) * 100) / 100;

    const acc = await client.query(
      'SELECT * FROM accounts WHERE id = $1 FOR UPDATE',
      [loanData.account_id]
    );
    const balance = parseFloat(acc.rows[0].balance);
    if (balance < totalPayoff) throw new AppError(400, 'Insufficient funds for early repayment');

    const newBalance = balance - totalPayoff;
    await client.query('UPDATE accounts SET balance = $1 WHERE id = $2', [newBalance, loanData.account_id]);

    await client.query(
      `INSERT INTO transactions (account_id, type, amount, balance_after, description)
       VALUES ($1, 'WITHDRAWAL', $2, $3, 'Early full loan repayment')`,
      [loanData.account_id, totalPayoff, newBalance]
    );

    await client.query(
      `INSERT INTO loan_payments (loan_id, amount, principal, interest, remaining_after)
       VALUES ($1, $2, $3, $4, 0)`,
      [loanData.id, totalPayoff, remaining, proratedInterest]
    );

    await client.query(
      "UPDATE loans SET remaining_amount = 0, status = 'PAID' WHERE id = $1",
      [loanData.id]
    );

    await client.query('COMMIT');
    res.json({ message: 'Loan fully repaid', paid: totalPayoff, remaining: 0 });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

function mapLoan(row: any) {
  return {
    id: row.id,
    userId: row.user_id,
    accountId: row.account_id,
    amount: parseFloat(row.amount),
    interestRate: parseFloat(row.interest_rate),
    termMonths: row.term_months,
    monthlyPayment: parseFloat(row.monthly_payment),
    remainingAmount: parseFloat(row.remaining_amount),
    status: row.status,
    nextPaymentDate: row.next_payment_date,
    createdAt: row.created_at,
  };
}

function mapLoanPayment(row: any) {
  return {
    id: row.id,
    loanId: row.loan_id,
    amount: parseFloat(row.amount),
    principal: parseFloat(row.principal),
    interest: parseFloat(row.interest),
    remainingAfter: parseFloat(row.remaining_after),
    paidAt: row.paid_at,
  };
}

export default router;
