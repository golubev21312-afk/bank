import { Router, Response } from 'express';
import pool from '../config/database';
import { AuthRequest, authMiddleware } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

// GET / — user's templates
router.get('/', async (req: AuthRequest, res: Response, next) => {
  try {
    const result = await pool.query(
      'SELECT * FROM transfer_templates WHERE user_id = $1 ORDER BY created_at DESC',
      [req.userId]
    );
    res.json(result.rows.map(r => ({
      id: r.id,
      userId: r.user_id,
      name: r.name,
      toAccountNumber: r.to_account_number,
      amount: r.amount ? parseFloat(r.amount) : null,
      description: r.description,
      createdAt: r.created_at,
    })));
  } catch (err) {
    next(err);
  }
});

// POST / — create template
router.post('/', async (req: AuthRequest, res: Response, next) => {
  try {
    const { name, toAccountNumber, amount, description } = req.body;
    if (!name || !toAccountNumber) {
      return res.status(400).json({ error: 'name and toAccountNumber are required' });
    }
    const result = await pool.query(
      `INSERT INTO transfer_templates (user_id, name, to_account_number, amount, description)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [req.userId, name, toAccountNumber, amount || null, description || null]
    );
    const r = result.rows[0];
    res.json({
      id: r.id,
      userId: r.user_id,
      name: r.name,
      toAccountNumber: r.to_account_number,
      amount: r.amount ? parseFloat(r.amount) : null,
      description: r.description,
      createdAt: r.created_at,
    });
  } catch (err) {
    next(err);
  }
});

// DELETE /:id — delete template
router.delete('/:id', async (req: AuthRequest, res: Response, next) => {
  try {
    await pool.query(
      'DELETE FROM transfer_templates WHERE id = $1 AND user_id = $2',
      [req.params.id, req.userId]
    );
    res.json({ message: 'Template deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
