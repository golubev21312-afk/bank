import { Router, Response } from 'express';
import pool from '../config/database';
import { AuthRequest, authMiddleware } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();
router.use(authMiddleware);

// Get all stocks
router.get('/', async (req: AuthRequest, res: Response, next) => {
  try {
    // Simulate small price changes
    await pool.query(`
      UPDATE stocks SET
        price = price * (1 + (random() - 0.5) * 0.02),
        change_percent = (random() - 0.5) * 6,
        updated_at = NOW()
    `);

    const result = await pool.query('SELECT * FROM stocks ORDER BY symbol');
    res.json(result.rows.map(mapStock));
  } catch (err) {
    next(err);
  }
});

// Get user portfolio
router.get('/portfolio', async (req: AuthRequest, res: Response, next) => {
  try {
    const result = await pool.query(
      `SELECT us.*, s.symbol, s.name, s.price, s.change_percent, s.currency
       FROM user_stocks us
       JOIN stocks s ON us.stock_id = s.id
       WHERE us.user_id = $1
       ORDER BY us.created_at DESC`,
      [req.userId]
    );
    res.json(result.rows.map(row => ({
      id: row.id,
      userId: row.user_id,
      accountId: row.account_id,
      stockId: row.stock_id,
      symbol: row.symbol,
      name: row.name,
      quantity: row.quantity,
      avgBuyPrice: parseFloat(row.avg_buy_price),
      currentPrice: parseFloat(row.price),
      changePercent: parseFloat(row.change_percent),
      currency: row.currency,
      totalValue: parseFloat(row.price) * row.quantity,
      profitLoss: (parseFloat(row.price) - parseFloat(row.avg_buy_price)) * row.quantity,
      createdAt: row.created_at,
    })));
  } catch (err) {
    next(err);
  }
});

// Buy stocks
router.post('/buy', async (req: AuthRequest, res: Response, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { stockId, quantity, accountId } = req.body;

    if (!stockId || !quantity || !accountId) {
      throw new AppError(400, 'stockId, quantity, and accountId are required');
    }

    const stock = await client.query('SELECT * FROM stocks WHERE id = $1', [stockId]);
    if (stock.rows.length === 0) throw new AppError(404, 'Stock not found');

    const acc = await client.query(
      "SELECT * FROM accounts WHERE id = $1 AND user_id = $2 AND status = 'ACTIVE' FOR UPDATE",
      [accountId, req.userId]
    );
    if (acc.rows.length === 0) throw new AppError(404, 'Account not found');

    const price = parseFloat(stock.rows[0].price);
    const totalCost = price * quantity; // in stock currency
    const stockCurrency = stock.rows[0].currency;
    const accountCurrency = acc.rows[0].currency;

    // Convert if stock currency differs from account currency
    let deductAmount = totalCost;
    let rate: number | null = null;
    if (stockCurrency !== accountCurrency) {
      const rateResult = await client.query(
        'SELECT rate FROM exchange_rates WHERE from_currency = $1 AND to_currency = $2',
        [stockCurrency, accountCurrency]
      );
      if (rateResult.rows.length === 0) throw new AppError(400, `Exchange rate not found: ${stockCurrency} → ${accountCurrency}`);
      rate = parseFloat(rateResult.rows[0].rate);
      deductAmount = Math.round(totalCost * rate * 100) / 100;
    }

    const balance = parseFloat(acc.rows[0].balance);
    if (balance < deductAmount) throw new AppError(400, 'Insufficient funds');

    const newBalance = balance - deductAmount;
    await client.query('UPDATE accounts SET balance = $1 WHERE id = $2', [newBalance, accountId]);

    // Check if user already has this stock
    const existing = await client.query(
      'SELECT * FROM user_stocks WHERE user_id = $1 AND stock_id = $2 AND account_id = $3',
      [req.userId, stockId, accountId]
    );

    if (existing.rows.length > 0) {
      const oldQty = existing.rows[0].quantity;
      const oldAvg = parseFloat(existing.rows[0].avg_buy_price);
      const newQty = oldQty + quantity;
      const newAvg = (oldAvg * oldQty + price * quantity) / newQty;
      await client.query(
        'UPDATE user_stocks SET quantity = $1, avg_buy_price = $2 WHERE id = $3',
        [newQty, newAvg, existing.rows[0].id]
      );
    } else {
      await client.query(
        `INSERT INTO user_stocks (user_id, account_id, stock_id, quantity, avg_buy_price)
         VALUES ($1, $2, $3, $4, $5)`,
        [req.userId, accountId, stockId, quantity, price]
      );
    }

    const rateInfo = rate ? ` (${stockCurrency}→${accountCurrency} @${rate})` : '';
    await client.query(
      `INSERT INTO transactions (account_id, type, amount, balance_after, description)
       VALUES ($1, 'WITHDRAWAL', $2, $3, $4)`,
      [accountId, deductAmount, newBalance, `Buy ${quantity}x ${stock.rows[0].symbol}${rateInfo}`]
    );

    await client.query('COMMIT');
    res.json({
      message: 'Stocks purchased',
      symbol: stock.rows[0].symbol,
      quantity,
      totalCost: deductAmount,
      ...(rate ? { converted: true, stockCost: totalCost, stockCurrency, accountCurrency, rate } : {}),
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

// Sell stocks
router.post('/sell', async (req: AuthRequest, res: Response, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { userStockId, quantity, accountId } = req.body;

    if (!userStockId || !quantity || !accountId) {
      throw new AppError(400, 'userStockId, quantity, and accountId are required');
    }

    const us = await client.query(
      'SELECT us.*, s.price, s.symbol FROM user_stocks us JOIN stocks s ON us.stock_id = s.id WHERE us.id = $1 AND us.user_id = $2',
      [userStockId, req.userId]
    );
    if (us.rows.length === 0) throw new AppError(404, 'Stock holding not found');
    if (us.rows[0].quantity < quantity) throw new AppError(400, 'Not enough shares');

    const acc = await client.query(
      "SELECT * FROM accounts WHERE id = $1 AND user_id = $2 AND status = 'ACTIVE' FOR UPDATE",
      [accountId, req.userId]
    );
    if (acc.rows.length === 0) throw new AppError(404, 'Account not found');

    const price = parseFloat(us.rows[0].price);
    const totalProceeds = price * quantity; // in stock currency
    const stockCurrency = us.rows[0].currency;
    const accountCurrency = acc.rows[0].currency;

    // Convert if stock currency differs from account currency
    let creditAmount = totalProceeds;
    let sellRate: number | null = null;
    if (stockCurrency !== accountCurrency) {
      const rateResult = await client.query(
        'SELECT rate FROM exchange_rates WHERE from_currency = $1 AND to_currency = $2',
        [stockCurrency, accountCurrency]
      );
      if (rateResult.rows.length === 0) throw new AppError(400, `Exchange rate not found: ${stockCurrency} → ${accountCurrency}`);
      sellRate = parseFloat(rateResult.rows[0].rate);
      creditAmount = Math.round(totalProceeds * sellRate * 100) / 100;
    }

    const newBalance = parseFloat(acc.rows[0].balance) + creditAmount;
    await client.query('UPDATE accounts SET balance = $1 WHERE id = $2', [newBalance, accountId]);

    const newQty = us.rows[0].quantity - quantity;
    if (newQty === 0) {
      await client.query('DELETE FROM user_stocks WHERE id = $1', [userStockId]);
    } else {
      await client.query('UPDATE user_stocks SET quantity = $1 WHERE id = $2', [newQty, userStockId]);
    }

    const sellRateInfo = sellRate ? ` (${stockCurrency}→${accountCurrency} @${sellRate})` : '';
    await client.query(
      `INSERT INTO transactions (account_id, type, amount, balance_after, description)
       VALUES ($1, 'DEPOSIT', $2, $3, $4)`,
      [accountId, creditAmount, newBalance, `Sell ${quantity}x ${us.rows[0].symbol}${sellRateInfo}`]
    );

    await client.query('COMMIT');
    res.json({
      message: 'Stocks sold',
      symbol: us.rows[0].symbol,
      quantity,
      totalProceeds: creditAmount,
      ...(sellRate ? { converted: true, stockProceeds: totalProceeds, stockCurrency, accountCurrency, rate: sellRate } : {}),
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

function mapStock(row: any) {
  return {
    id: row.id,
    symbol: row.symbol,
    name: row.name,
    price: parseFloat(row.price),
    changePercent: parseFloat(row.change_percent),
    currency: row.currency,
    updatedAt: row.updated_at,
  };
}

export default router;
