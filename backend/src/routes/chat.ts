import { Router, Response } from 'express';
import pool from '../config/database';
import { AuthRequest, authMiddleware } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

// GET /conversations — admin only: list users with last message and unread count
router.get('/conversations', async (req: AuthRequest, res: Response, next) => {
  try {
    if (req.userRole !== 'admin') {
      return res.json([]);
    }
    const result = await pool.query(`
      SELECT DISTINCT ON (cm.user_id)
        cm.user_id,
        u.email,
        u.first_name,
        u.last_name,
        cm.message AS last_message,
        cm.created_at AS last_message_at,
        (SELECT COUNT(*) FROM chat_messages WHERE user_id = cm.user_id AND sender_role = 'user' AND is_read = false)::int AS unread_count
      FROM chat_messages cm
      JOIN users u ON u.id = cm.user_id
      ORDER BY cm.user_id, cm.created_at DESC
    `);
    res.json(result.rows.map(r => ({
      userId: r.user_id,
      email: r.email,
      firstName: r.first_name,
      lastName: r.last_name,
      lastMessage: r.last_message,
      lastMessageAt: r.last_message_at,
      unreadCount: r.unread_count,
    })));
  } catch (err) {
    next(err);
  }
});

// GET /messages?userId=X — get messages for a chat
router.get('/messages', async (req: AuthRequest, res: Response, next) => {
  try {
    let userId: number;
    if (req.userRole === 'admin') {
      userId = parseInt(req.query.userId as string);
      if (!userId) return res.json([]);
    } else {
      userId = req.userId!;
    }
    const result = await pool.query(
      'SELECT * FROM chat_messages WHERE user_id = $1 ORDER BY created_at ASC',
      [userId]
    );
    res.json(result.rows.map(r => ({
      id: r.id,
      userId: r.user_id,
      senderRole: r.sender_role,
      senderId: r.sender_id,
      message: r.message,
      isRead: r.is_read,
      createdAt: r.created_at,
    })));
  } catch (err) {
    next(err);
  }
});

// POST / — send message
router.post('/', async (req: AuthRequest, res: Response, next) => {
  try {
    const { message, userId } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Message is required' });
    }

    let chatUserId: number;
    let senderRole: string;

    if (req.userRole === 'admin') {
      if (!userId) return res.status(400).json({ error: 'userId is required for admin' });
      chatUserId = userId;
      senderRole = 'admin';
    } else {
      chatUserId = req.userId!;
      senderRole = 'user';
    }

    const result = await pool.query(
      `INSERT INTO chat_messages (user_id, sender_role, sender_id, message)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [chatUserId, senderRole, req.userId, message.trim()]
    );
    const r = result.rows[0];
    res.json({
      id: r.id,
      userId: r.user_id,
      senderRole: r.sender_role,
      senderId: r.sender_id,
      message: r.message,
      isRead: r.is_read,
      createdAt: r.created_at,
    });
  } catch (err) {
    next(err);
  }
});

// PUT /read — mark messages as read
router.put('/read', async (req: AuthRequest, res: Response, next) => {
  try {
    const { userId } = req.body;
    if (req.userRole === 'admin' && userId) {
      // Admin marks user messages as read
      await pool.query(
        "UPDATE chat_messages SET is_read = true WHERE user_id = $1 AND sender_role = 'user'",
        [userId]
      );
    } else {
      // User marks admin messages as read
      await pool.query(
        "UPDATE chat_messages SET is_read = true WHERE user_id = $1 AND sender_role = 'admin'",
        [req.userId]
      );
    }
    res.json({ message: 'Marked as read' });
  } catch (err) {
    next(err);
  }
});

// GET /unread — unread count for badge
router.get('/unread', async (req: AuthRequest, res: Response, next) => {
  try {
    let result;
    if (req.userRole === 'admin') {
      result = await pool.query(
        "SELECT COUNT(*)::int AS count FROM chat_messages WHERE sender_role = 'user' AND is_read = false"
      );
    } else {
      result = await pool.query(
        "SELECT COUNT(*)::int AS count FROM chat_messages WHERE user_id = $1 AND sender_role = 'admin' AND is_read = false",
        [req.userId]
      );
    }
    res.json({ count: result.rows[0].count });
  } catch (err) {
    next(err);
  }
});

export default router;
