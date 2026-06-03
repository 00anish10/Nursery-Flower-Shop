import { Router, Request, Response } from 'express';
import { body, query } from 'express-validator';
import { validate } from '../middleware/validate';
import { authMiddleware } from '../middleware/auth';
import pool, { getClient } from '../database/connection';

const router = Router();

router.get('/', authMiddleware, async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const offset = (page - 1) * limit;

    const countResult = await pool.query(
      'SELECT COUNT(*) FROM orders WHERE user_id = $1',
      [user.userId]
    );
    const total = parseInt(countResult.rows[0].count);

    const result = await pool.query(
      `SELECT * FROM orders WHERE user_id = $1
       ORDER BY order_date DESC LIMIT $2 OFFSET $3`,
      [user.userId, limit, offset]
    );

    res.json({
      orders: result.rows,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    console.error('Orders fetch error:', err);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

router.get('/:id', authMiddleware, async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const { id } = req.params;

    const order = await pool.query(
      'SELECT * FROM orders WHERE id = $1 AND user_id = $2',
      [id, user.userId]
    );
    if (order.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }

    const items = await pool.query(
      `SELECT oi.*, p.name, p.image_svg
       FROM order_items oi
       JOIN plants p ON oi.plant_id = p.id
       WHERE oi.order_id = $1`,
      [id]
    );

    res.json({ ...order.rows[0], items: items.rows });
  } catch (err) {
    console.error('Order detail error:', err);
    res.status(500).json({ error: 'Failed to fetch order' });
  }
});

router.post(
  '/',
  authMiddleware,
  validate([
    body('items').isArray({ min: 1 }).withMessage('At least one item is required'),
    body('items.*.plant_id').isInt({ min: 1 }),
    body('items.*.quantity').isInt({ min: 1 }),
    body('shipping_address_id').optional().isInt({ min: 1 }),
  ]),
  async (req: Request, res: Response) => {
    const client = await getClient();
    try {
      const user = (req as any).user;
      const { items, shipping_address_id } = req.body;

      await client.query('BEGIN');

      let total = 0;
      const orderItems: any[] = [];

      for (const item of items) {
        const plant = await client.query(
          'SELECT id, price, stock FROM plants WHERE id = $1 FOR UPDATE',
          [item.plant_id]
        );
        if (plant.rows.length === 0) {
          await client.query('ROLLBACK');
          return res.status(404).json({ error: `Plant ${item.plant_id} not found` });
        }

        const plantData = plant.rows[0];
        if (plantData.stock < item.quantity) {
          await client.query('ROLLBACK');
          return res.status(409).json({
            error: `Insufficient stock for plant ${item.plant_id}. Available: ${plantData.stock}`,
          });
        }

        await client.query(
          'UPDATE plants SET stock = stock - $1 WHERE id = $2',
          [item.quantity, item.plant_id]
        );

        const lineTotal = parseFloat(plantData.price) * item.quantity;
        total += lineTotal;
        orderItems.push({ plant_id: item.plant_id, quantity: item.quantity, price: plantData.price });
      }

      const orderResult = await client.query(
        `INSERT INTO orders (user_id, total, shipping_address_id, status)
         VALUES ($1, $2, $3, 'confirmed') RETURNING *`,
        [user.userId, total, shipping_address_id || null]
      );
      const order = orderResult.rows[0];

      for (const oi of orderItems) {
        await client.query(
          'INSERT INTO order_items (order_id, plant_id, quantity, price) VALUES ($1, $2, $3, $4)',
          [order.id, oi.plant_id, oi.quantity, oi.price]
        );
      }

      await client.query('DELETE FROM cart_items WHERE user_id = $1', [user.userId]);
      await client.query('COMMIT');

      res.status(201).json(order);
    } catch (err) {
      await client.query('ROLLBACK');
      console.error('Order creation error:', err);
      res.status(500).json({ error: 'Failed to create order' });
    } finally {
      client.release();
    }
  }
);

export default router;
