import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import pool from '../config/database';

const JWT_SECRET = 'NeoBank2024SecretKeyForJWTTokenGenerationMustBeAtLeast256BitsLong!!';
const JWT_EXPIRATION = '24h';

export { JWT_SECRET, JWT_EXPIRATION };

export interface AuthRequest extends Request {
  userId?: number;
  userEmail?: string;
  userRole?: string;
}

export async function authMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const token = header.substring(7);
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { email: string; userId: number; role?: string };
    req.userId = payload.userId;
    req.userEmail = payload.email;
    req.userRole = payload.role || 'user';

    // Check if user is blocked
    const userCheck = await pool.query('SELECT is_blocked FROM users WHERE id = $1', [payload.userId]);
    if (userCheck.rows.length > 0 && userCheck.rows[0].is_blocked) {
      return res.status(403).json({ error: 'Account is blocked' });
    }

    next();
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

export function adminMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  if (req.userRole !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}
