import { Router, Response } from 'express';
import pool from '../config/database';
import { AuthRequest, authMiddleware } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();
router.use(authMiddleware);

// Get credit cards
router.get('/', async (req: AuthRequest, res: Response, next) => {
  try {
    const result = await pool.query(
      `SELECT cc.*, c.card_number, c.card_holder, c.expiry_date, c.card_type, c.status as card_status,
              a.account_number, a.id as account_id
       FROM credit_cards cc
       JOIN cards c ON cc.card_id = c.id
       JOIN accounts a ON c.account_id = a.id
       WHERE a.user_id = $1
       ORDER BY cc.id DESC`,
      [req.userId]
    );
    res.json(result.rows.map(mapCreditCard));
  } catch (err) {
    next(err);
  }
});

// Issue credit card
router.post('/', async (req: AuthRequest, res: Response, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { accountId, limit: creditLimit } = req.body;

    if (!accountId || !creditLimit) throw new AppError(400, 'accountId and limit are required');

    const acc = await client.query(
      "SELECT * FROM accounts WHERE id = $1 AND user_id = $2 AND status = 'ACTIVE'",
      [accountId, req.userId]
    );
    if (acc.rows.length === 0) throw new AppError(404, 'Account not found');

    const user = await client.query('SELECT * FROM users WHERE id = $1', [req.userId]);
    const cardHolder = `${user.rows[0].first_name} ${user.rows[0].last_name}`.toUpperCase();

    // Generate card number
    const prefix = '5' + Math.floor(Math.random() * 5 + 1);
    let cardNumber = prefix;
    for (let i = 0; i < 14; i++) cardNumber += Math.floor(Math.random() * 10);
    const maskedCard = cardNumber.slice(0, 4) + ' **** **** ' + cardNumber.slice(-4);

    const expiry = new Date();
    expiry.setFullYear(expiry.getFullYear() + 3);
    const expiryStr = `${String(expiry.getMonth() + 1).padStart(2, '0')}/${String(expiry.getFullYear()).slice(-2)}`;

    const card = await client.query(
      `INSERT INTO cards (account_id, card_number, card_holder, expiry_date, card_type, status)
       VALUES ($1, $2, $3, $4, 'MASTERCARD', 'ACTIVE') RETURNING *`,
      [accountId, maskedCard, cardHolder, expiryStr]
    );

    const dueDate = new Date();
    dueDate.setMonth(dueDate.getMonth() + 1);

    const cc = await client.query(
      `INSERT INTO credit_cards (card_id, credit_limit, used_amount, min_payment, interest_rate, due_date, status)
       VALUES ($1, $2, 0, 0, 25.0, $3, 'ACTIVE') RETURNING *`,
      [card.rows[0].id, creditLimit, dueDate.toISOString().split('T')[0]]
    );

    await client.query('COMMIT');
    res.json(mapCreditCard({
      ...cc.rows[0],
      card_number: maskedCard,
      card_holder: cardHolder,
      expiry_date: expiryStr,
      card_type: 'MASTERCARD',
      card_status: 'ACTIVE',
      account_number: acc.rows[0].account_number,
      account_id: accountId,
    }));
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

// Pay credit card debt
router.post('/:id/pay', async (req: AuthRequest, res: Response, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { amount } = req.body;

    const cc = await client.query(
      `SELECT cc.*, c.account_id FROM credit_cards cc
       JOIN cards c ON cc.card_id = c.id
       JOIN accounts a ON c.account_id = a.id
       WHERE cc.id = $1 AND a.user_id = $2`,
      [req.params.id, req.userId]
    );
    if (cc.rows.length === 0) throw new AppError(404, 'Credit card not found');

    const usedAmount = parseFloat(cc.rows[0].used_amount);
    const payAmount = Math.min(parseFloat(amount), usedAmount);

    if (payAmount <= 0) throw new AppError(400, 'No debt to pay');

    const acc = await client.query(
      'SELECT * FROM accounts WHERE id = $1 FOR UPDATE',
      [cc.rows[0].account_id]
    );
    const balance = parseFloat(acc.rows[0].balance);
    if (balance < payAmount) throw new AppError(400, 'Insufficient funds');

    const newBalance = balance - payAmount;
    await client.query('UPDATE accounts SET balance = $1 WHERE id = $2', [newBalance, cc.rows[0].account_id]);

    const newUsed = usedAmount - payAmount;
    const newMinPayment = newUsed > 0 ? Math.min(Math.max(newUsed * 0.05, 1000), newUsed) : 0;
    await client.query(
      'UPDATE credit_cards SET used_amount = $1, min_payment = $2 WHERE id = $3',
      [newUsed, newMinPayment, req.params.id]
    );

    await client.query(
      `INSERT INTO transactions (account_id, type, amount, balance_after, description)
       VALUES ($1, 'WITHDRAWAL', $2, $3, $4)`,
      [cc.rows[0].account_id, payAmount, newBalance, 'Credit card payment']
    );

    await client.query('COMMIT');
    res.json({ message: 'Payment successful', paid: payAmount, remainingDebt: newUsed });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

// Spend from credit card (simulate purchase)
router.post('/:id/spend', async (req: AuthRequest, res: Response, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { amount, description } = req.body;

    const cc = await client.query(
      `SELECT cc.*, c.account_id FROM credit_cards cc
       JOIN cards c ON cc.card_id = c.id
       JOIN accounts a ON c.account_id = a.id
       WHERE cc.id = $1 AND a.user_id = $2 AND cc.status = 'ACTIVE'`,
      [req.params.id, req.userId]
    );
    if (cc.rows.length === 0) throw new AppError(404, 'Active credit card not found');

    const creditLimit = parseFloat(cc.rows[0].credit_limit);
    const usedAmount = parseFloat(cc.rows[0].used_amount);
    const available = creditLimit - usedAmount;

    if (parseFloat(amount) > available) throw new AppError(400, 'Exceeds available credit limit');

    const newUsed = usedAmount + parseFloat(amount);
    const newMinPayment = Math.min(Math.max(newUsed * 0.05, 1000), newUsed);

    await client.query(
      'UPDATE credit_cards SET used_amount = $1, min_payment = $2 WHERE id = $3',
      [newUsed, newMinPayment, req.params.id]
    );

    await client.query('COMMIT');
    res.json({
      message: 'Purchase successful',
      spent: parseFloat(amount),
      usedAmount: newUsed,
      availableCredit: creditLimit - newUsed,
      description: description || 'Purchase',
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

function mapCreditCard(row: any) {
  return {
    id: row.id,
    cardId: row.card_id,
    cardNumber: row.card_number,
    cardHolder: row.card_holder,
    expiryDate: row.expiry_date,
    cardType: row.card_type,
    cardStatus: row.card_status,
    accountNumber: row.account_number,
    accountId: row.account_id,
    creditLimit: parseFloat(row.credit_limit),
    usedAmount: parseFloat(row.used_amount),
    minPayment: parseFloat(row.min_payment),
    interestRate: parseFloat(row.interest_rate),
    dueDate: row.due_date,
    status: row.status,
  };
}

export default router;
