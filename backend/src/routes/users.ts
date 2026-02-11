import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import pool from '../config/database';
import { AuthRequest, authMiddleware } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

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

// PUT /me/password — change password
router.put('/me/password', async (req: AuthRequest, res: Response, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      throw new AppError(400, 'currentPassword and newPassword are required');
    }
    if (newPassword.length < 6) {
      throw new AppError(400, 'Password must be at least 6 characters');
    }

    const userResult = await pool.query('SELECT password_hash FROM users WHERE id = $1', [req.userId]);
    if (userResult.rows.length === 0) throw new AppError(404, 'User not found');

    const valid = await bcrypt.compare(currentPassword, userResult.rows[0].password_hash);
    if (!valid) {
      throw new AppError(400, 'Wrong current password');
    }

    const hash = await bcrypt.hash(newPassword, 10);
    await pool.query('UPDATE users SET password_hash = $1 WHERE id = $2', [hash, req.userId]);
    res.json({ message: 'Password changed' });
  } catch (err) {
    next(err);
  }
});

// GET /announcements/active — active announcements for all users
router.get('/announcements/active', async (req: AuthRequest, res: Response, next) => {
  try {
    const result = await pool.query(
      'SELECT id, title, message, created_at FROM announcements WHERE is_active = true ORDER BY created_at DESC'
    );
    res.json(result.rows.map(r => ({
      id: r.id,
      title: r.title,
      message: r.message,
      createdAt: r.created_at,
    })));
  } catch (err) {
    next(err);
  }
});

export default router;
