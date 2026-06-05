import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { body } from 'express-validator';
import { validate } from '../middleware/validate';
import { generateToken, authMiddleware } from '../middleware/auth';
import pool from '../database/connection';

const router = Router();

router.post(
  '/register',
  validate([
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  ]),
  async (req: Request, res: Response) => {
    try {
      const { name, email, password } = req.body;
      const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
      if (existing.rows.length > 0) {
        return res.status(409).json({ error: 'Email already registered' });
      }
      const password_hash = await bcrypt.hash(password, 12);
      const result = await pool.query(
        `INSERT INTO users (name, email, password_hash, role)
         VALUES ($1, $2, $3, 'customer') RETURNING id, name, email, role, created_at`,
        [name, email, password_hash]
      );
      const user = result.rows[0];
      const token = generateToken({ userId: user.id, email: user.email, role: user.role });
      res.status(201).json({ user, token });
    } catch (err) {
      console.error('Register error:', err);
      res.status(500).json({ error: 'Registration failed' });
    }
  }
);

router.post(
  '/login',
  validate([
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ]),
  async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body;
      const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
      if (result.rows.length === 0) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }
      const user = result.rows[0];

      // Check ban status
      if (user.is_banned) {
        return res.status(403).json({ error: 'Your account has been suspended. Contact support for assistance.' });
      }

      const valid = await bcrypt.compare(password, user.password_hash);
      if (!valid) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }
      const token = generateToken({ userId: user.id, email: user.email, role: user.role });
      res.json({
        user: { id: user.id, name: user.name, email: user.email, role: user.role },
        token,
      });
    } catch (err) {
      console.error('Login error:', err);
      res.status(500).json({ error: 'Login failed' });
    }
  }
);

router.get('/me', authMiddleware, async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const result = await pool.query(
      'SELECT id, name, email, phone, role, is_banned, created_at FROM users WHERE id = $1',
      [user.userId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    if (result.rows[0].is_banned) {
      return res.status(403).json({ error: 'Account suspended' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Profile error:', err);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

// Update profile (name, phone)
router.put(
  '/profile',
  authMiddleware,
  validate([
    body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
    body('phone').optional().trim(),
  ]),
  async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { name, phone } = req.body;
      const result = await pool.query(
        `UPDATE users SET
          name = COALESCE(NULLIF($1, ''), name),
          phone = COALESCE(NULLIF($2, ''), phone)
         WHERE id = $3
         RETURNING id, name, email, phone, role, created_at`,
        [name, phone, user.userId]
      );
      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'User not found' });
      }
      res.json(result.rows[0]);
    } catch (err) {
      console.error('Profile update error:', err);
      res.status(500).json({ error: 'Failed to update profile' });
    }
  }
);

// Get list of users for customer-facing features (no auth needed for basic info)
router.get('/users/:id', async (req: Request, res: Response) => {
  try {
    const result = await pool.query(
      'SELECT id, name, role, created_at FROM users WHERE id = $1',
      [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'User not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

export default router;
