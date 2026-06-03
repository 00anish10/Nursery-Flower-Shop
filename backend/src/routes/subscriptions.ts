import { Router, Request, Response } from 'express';
import { body } from 'express-validator';
import { validate } from '../middleware/validate';
import { authMiddleware } from '../middleware/auth';
import pool from '../database/connection';

const router = Router();

router.get('/plans', async (_req: Request, res: Response) => {
  try {
    const result = await pool.query(
      'SELECT * FROM subscription_plans ORDER BY price'
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch subscription plans' });
  }
});

router.post(
  '/subscribe',
  authMiddleware,
  validate([
    body('plan_id').isInt({ min: 1 }).withMessage('Valid plan_id is required'),
  ]),
  async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { plan_id } = req.body;

      const plan = await pool.query(
        'SELECT * FROM subscription_plans WHERE id = $1',
        [plan_id]
      );
      if (plan.rows.length === 0) {
        return res.status(404).json({ error: 'Plan not found' });
      }

      const active = await pool.query(
        `SELECT id FROM user_subscriptions
         WHERE user_id = $1 AND status = 'active'`,
        [user.userId]
      );
      if (active.rows.length > 0) {
        return res.status(409).json({ error: 'Already have an active subscription' });
      }

      const result = await pool.query(
        `INSERT INTO user_subscriptions (user_id, plan_id, next_delivery, status)
         VALUES ($1, $2, CURRENT_DATE + INTERVAL '1 month', 'active')
         RETURNING *`,
        [user.userId, plan_id]
      );

      res.status(201).json(result.rows[0]);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to create subscription' });
    }
  }
);

router.get('/my', authMiddleware, async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const result = await pool.query(
      `SELECT us.*, sp.tier, sp.price, sp.features, sp.icon
       FROM user_subscriptions us
       JOIN subscription_plans sp ON us.plan_id = sp.id
       WHERE us.user_id = $1
       ORDER BY us.created_at DESC`,
      [user.userId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch subscriptions' });
  }
});

router.post('/cancel', authMiddleware, async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const result = await pool.query(
      `UPDATE user_subscriptions
       SET status = 'cancelled', cancelled_at = CURRENT_TIMESTAMP
       WHERE user_id = $1 AND status = 'active'
       RETURNING *`,
      [user.userId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'No active subscription found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to cancel subscription' });
  }
});

export default router;
