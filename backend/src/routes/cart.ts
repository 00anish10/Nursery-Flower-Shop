import { Router, Request, Response } from 'express';
import { body, param } from 'express-validator';
import { validate } from '../middleware/validate';
import { authMiddleware, optionalAuth } from '../middleware/auth';
import pool from '../database/connection';

const SESSION_ID_RE = /^[a-f0-9]{32}$/;

function validateSessionId(id: string): boolean {
  return SESSION_ID_RE.test(id);
}

const router = Router();

router.get('/', optionalAuth, async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const sessionId = req.headers['x-session-id'] as string;
    if (sessionId && !validateSessionId(sessionId)) {
      return res.status(400).json({ error: 'Invalid session ID' });
    }
    let result;

    if (user) {
      result = await pool.query(
        `SELECT ci.*, p.name, p.price, p.image_svg, p.stock
         FROM cart_items ci
         JOIN plants p ON ci.plant_id = p.id
         WHERE ci.user_id = $1
         ORDER BY ci.created_at DESC`,
        [user.userId]
      );
    } else if (sessionId) {
      result = await pool.query(
        `SELECT ci.*, p.name, p.price, p.image_svg, p.stock
         FROM cart_items ci
         JOIN plants p ON ci.plant_id = p.id
         WHERE ci.session_id = $1
         ORDER BY ci.created_at DESC`,
        [sessionId]
      );
    } else {
      return res.json({ items: [], total: 0 });
    }

    const items = result.rows;
    const total = items.reduce((sum: number, item: any) => sum + parseFloat(item.price) * item.quantity, 0);
    res.json({ items, total });
  } catch (err) {
    console.error('Cart fetch error:', err);
    res.status(500).json({ error: 'Failed to fetch cart' });
  }
});

router.post(
  '/add',
  optionalAuth,
  validate([
    body('plant_id').isInt({ min: 1 }).withMessage('Valid plant_id is required'),
    body('quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
  ]),
  async (req: Request, res: Response) => {
    try {
      const { plant_id, quantity } = req.body;
      const user = (req as any).user;
      const sessionId = req.headers['x-session-id'] as string;
      if (sessionId && !validateSessionId(sessionId)) {
        return res.status(400).json({ error: 'Invalid session ID' });
      }

      const plant = await pool.query('SELECT id, stock FROM plants WHERE id = $1', [plant_id]);
      if (plant.rows.length === 0) {
        return res.status(404).json({ error: 'Plant not found' });
      }

      let existing;
      if (user) {
        existing = await pool.query(
          'SELECT id, quantity FROM cart_items WHERE user_id = $1 AND plant_id = $2',
          [user.userId, plant_id]
        );
      } else if (sessionId) {
        existing = await pool.query(
          'SELECT id, quantity FROM cart_items WHERE session_id = $1 AND plant_id = $2',
          [sessionId, plant_id]
        );
      } else {
        return res.status(400).json({ error: 'Authentication or session required' });
      }

      if (existing.rows.length > 0) {
        await pool.query(
          'UPDATE cart_items SET quantity = quantity + $1 WHERE id = $2',
          [quantity, existing.rows[0].id]
        );
      } else {
        if (user) {
          await pool.query(
            'INSERT INTO cart_items (user_id, plant_id, quantity) VALUES ($1, $2, $3)',
            [user.userId, plant_id, quantity]
          );
        } else if (sessionId) {
          await pool.query(
            'INSERT INTO cart_items (session_id, plant_id, quantity) VALUES ($1, $2, $3)',
            [sessionId, plant_id, quantity]
          );
        }
      }

      res.status(200).json({ message: 'Added to cart' });
    } catch (err) {
      console.error('Cart add error:', err);
      res.status(500).json({ error: 'Failed to add to cart' });
    }
  }
);

router.put(
  '/update/:id',
  optionalAuth,
  validate([
    param('id').isInt({ min: 1 }),
    body('quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
  ]),
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { quantity } = req.body;
      const user = (req as any).user;
      const sessionId = req.headers['x-session-id'] as string;

      let result;
      if (user) {
        result = await pool.query(
          'UPDATE cart_items SET quantity = $1 WHERE id = $2 AND user_id = $3 RETURNING *',
          [quantity, id, user.userId]
        );
      } else if (sessionId) {
        result = await pool.query(
          'UPDATE cart_items SET quantity = $1 WHERE id = $2 AND session_id = $3 RETURNING *',
          [quantity, id, sessionId]
        );
      } else {
        return res.status(401).json({ error: 'Authentication required' });
      }

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Cart item not found' });
      }
      res.json(result.rows[0]);
    } catch (err) {
      console.error('Cart update error:', err);
      res.status(500).json({ error: 'Failed to update cart' });
    }
  }
);

router.delete(
  '/remove/:id',
  optionalAuth,
  validate([param('id').isInt({ min: 1 })]),
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const user = (req as any).user;
      const sessionId = req.headers['x-session-id'] as string;

      let result;
      if (user) {
        result = await pool.query(
          'DELETE FROM cart_items WHERE id = $1 AND user_id = $2 RETURNING id',
          [id, user.userId]
        );
      } else if (sessionId) {
        result = await pool.query(
          'DELETE FROM cart_items WHERE id = $1 AND session_id = $2 RETURNING id',
          [id, sessionId]
        );
      } else {
        return res.status(401).json({ error: 'Authentication required' });
      }

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Cart item not found' });
      }
      res.json({ message: 'Removed from cart' });
    } catch (err) {
      console.error('Cart remove error:', err);
      res.status(500).json({ error: 'Failed to remove item' });
    }
  }
);

// Merge guest session cart into authenticated user cart (called after login)
router.post('/merge', authMiddleware, async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const sessionId = req.headers['x-session-id'] as string;
    if (!sessionId || !validateSessionId(sessionId)) {
      return res.json({ message: 'No session cart to merge' });
    }

    const sessionItems = await pool.query(
      'SELECT * FROM cart_items WHERE session_id = $1', [sessionId]
    );

    for (const item of sessionItems.rows) {
      const existing = await pool.query(
        'SELECT id, quantity FROM cart_items WHERE user_id = $1 AND plant_id = $2',
        [user.userId, item.plant_id]
      );
      if (existing.rows.length > 0) {
        await pool.query(
          'UPDATE cart_items SET quantity = quantity + $1 WHERE id = $2',
          [item.quantity, existing.rows[0].id]
        );
      } else {
        await pool.query(
          'INSERT INTO cart_items (user_id, plant_id, quantity) VALUES ($1, $2, $3)',
          [user.userId, item.plant_id, item.quantity]
        );
      }
    }

    // Clear guest session items
    await pool.query('DELETE FROM cart_items WHERE session_id = $1', [sessionId]);

    res.json({ message: `Merged ${sessionItems.rows.length} items` });
  } catch (err) {
    console.error('Cart merge error:', err);
    res.status(500).json({ error: 'Failed to merge cart' });
  }
});

export default router;
