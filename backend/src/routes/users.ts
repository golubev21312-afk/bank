import { Router, Response } from 'express';
import pool from '../config/database';
import { AuthRequest, authMiddleware } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

router.get('/me', async (req: AuthRequest, res: Response, next) => {
  try {
    const result = await pool.query(
      'SELECT id, email, first_name, last_name, phone, role, created_at FROM users WHERE id = $1',
      [req.userId]
    );
    const user = result.rows[0];
    res.json({
      id: user.id,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      phone: user.phone,
      role: user.role || 'user',
      createdAt: user.created_at,
    });
  } catch (err) {
    next(err);
  }
});

router.put('/me', async (req: AuthRequest, res: Response, next) => {
  try {
    const { firstName, lastName, phone } = req.body;
    const result = await pool.query(
      'UPDATE users SET first_name = $1, last_name = $2, phone = $3 WHERE id = $4 RETURNING id, email, first_name, last_name, phone, created_at',
      [firstName, lastName, phone || null, req.userId]
    );
    const user = result.rows[0];
    res.json({
      id: user.id,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      phone: user.phone,
      createdAt: user.created_at,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
