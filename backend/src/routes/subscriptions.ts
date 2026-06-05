import { Router, Request, Response } from 'express';
import { body } from 'express-validator';
import { validate } from '../middleware/validate';
import { authMiddleware } from '../middleware/auth';
import pool from '../database/connection';
import { verifyKhaltiPayment } from '../services/khalti';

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
    body('payment_method').isIn(['cod', 'khalti']).withMessage('Payment method must be cod or khalti'),
  ]),
  async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { plan_id, payment_method } = req.body;

      const plan = await pool.query(
        'SELECT * FROM subscription_plans WHERE id = $1',
        [plan_id]
      );
      if (plan.rows.length === 0) {
        return res.status(404).json({ error: 'Plan not found' });
      }

      const subStatus = payment_method === 'cod' ? 'active' : 'pending';
      const result = await pool.query(
        `INSERT INTO user_subscriptions (user_id, plan_id, next_delivery, status, payment_method, payment_status)
         VALUES ($1, $2, CURRENT_DATE + INTERVAL '1 month', $3, $4, 'pending')
         RETURNING *`,
        [user.userId, plan_id, subStatus, payment_method]
      );

      res.status(201).json(result.rows[0]);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to create subscription' });
    }
  }
);

router.post(
  '/verify-khalti',
  authMiddleware,
  validate([
    body('subscription_id').isInt({ min: 1 }),
    body('token').isString().notEmpty(),
  ]),
  async (req: Request, res: Response) => {
    try {
      const { subscription_id, token } = req.body;
      const user = (req as any).user;

      const sub = await pool.query(
        'SELECT * FROM user_subscriptions WHERE id = $1 AND user_id = $2',
        [subscription_id, user.userId]
      );
      if (sub.rows.length === 0) {
        return res.status(404).json({ error: 'Subscription not found' });
      }

      const subData = sub.rows[0];
      if (subData.payment_status === 'paid') {
        return res.json({ message: 'Already paid', subscription: subData });
      }

      const plan = await pool.query('SELECT price FROM subscription_plans WHERE id = $1', [subData.plan_id]);
      const price = parseFloat(plan.rows[0]?.price || '0');
      const { success, message, transactionId } = await verifyKhaltiPayment(token, price);
      if (!success) {
        return res.status(400).json({ error: message });
      }

      const result = await pool.query(
        `UPDATE user_subscriptions
         SET payment_status = 'paid', status = 'active', khalti_transaction_id = $1
         WHERE id = $2 RETURNING *`,
        [transactionId || null, subscription_id]
      );

      res.json({ message: 'Payment verified', subscription: result.rows[0] });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to verify payment' });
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
    const { subscription_id } = req.body;
    let result;
    if (subscription_id) {
      result = await pool.query(
        `UPDATE user_subscriptions
         SET status = 'cancelled', cancelled_at = CURRENT_TIMESTAMP
         WHERE id = $1 AND user_id = $2 AND status IN ('active', 'pending')
         RETURNING *`,
        [subscription_id, user.userId]
      );
    } else {
      result = await pool.query(
        `UPDATE user_subscriptions
         SET status = 'cancelled', cancelled_at = CURRENT_TIMESTAMP
         WHERE user_id = $1 AND status IN ('active', 'pending')
         RETURNING *`,
        [user.userId]
      );
    }
    if (result.rows.length === 0) {
      return res.status(404).json({ error: subscription_id ? 'Subscription not found or already cancelled' : 'No active or pending subscription found' });
    }
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to cancel subscription' });
  }
});

export default router;
