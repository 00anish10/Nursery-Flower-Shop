import { Router, Request, Response } from 'express';
import { body, query } from 'express-validator';
import { validate } from '../middleware/validate';
import { authMiddleware } from '../middleware/auth';
import pool, { getClient } from '../database/connection';
import { verifyKhaltiPayment } from '../services/khalti';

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
    body('payment_method').isIn(['cod', 'khalti']).withMessage('Payment method must be cod or khalti'),
  ]),
  async (req: Request, res: Response) => {
    const client = await getClient();
    try {
      const user = (req as any).user;
      const { items, shipping_address_id, payment_method } = req.body;

      await client.query('BEGIN');

      let total = 0;
      const orderItems: any[] = [];
      const isKhalti = payment_method === 'khalti';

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

        // For COD: decrement stock immediately. For Khalti: defer to payment verification.
        if (!isKhalti) {
          await client.query(
            'UPDATE plants SET stock = stock - $1 WHERE id = $2',
            [item.quantity, item.plant_id]
          );
        }

        const lineTotal = parseFloat(plantData.price) * item.quantity;
        total += lineTotal;
        orderItems.push({ plant_id: item.plant_id, quantity: item.quantity, price: plantData.price });
      }

      const orderStatus = isKhalti ? 'pending' : 'confirmed';
      const orderResult = await client.query(
        `INSERT INTO orders (user_id, total, shipping_address_id, status, payment_method, payment_status)
         VALUES ($1, $2, $3, $4, $5, 'pending') RETURNING *`,
        [user.userId, total, shipping_address_id || null, orderStatus, payment_method]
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

router.post(
  '/verify-khalti',
  authMiddleware,
  validate([
    body('order_id').isInt({ min: 1 }),
    body('token').isString().notEmpty(),
  ]),
  async (req: Request, res: Response) => {
    const client = await getClient();
    try {
      const { order_id, token } = req.body;
      const user = (req as any).user;

      const order = await pool.query(
        'SELECT * FROM orders WHERE id = $1 AND user_id = $2',
        [order_id, user.userId]
      );
      if (order.rows.length === 0) {
        return res.status(404).json({ error: 'Order not found' });
      }

      const orderData = order.rows[0];
      if (orderData.payment_status === 'paid') {
        return res.json({ message: 'Already paid', order: orderData });
      }

      const totalNpr = parseFloat(orderData.total);
      const { success, message, transactionId } = await verifyKhaltiPayment(token, totalNpr);
      if (!success) {
        return res.status(400).json({ error: message });
      }

      await client.query('BEGIN');

      // Lock and decrement stock for each order item
      const items = await client.query(
        'SELECT * FROM order_items WHERE order_id = $1',
        [order_id]
      );

      for (const item of items.rows) {
        const plant = await client.query(
          'SELECT id, stock FROM plants WHERE id = $1 FOR UPDATE',
          [item.plant_id]
        );
        if (plant.rows.length === 0) {
          await client.query('ROLLBACK');
          return res.status(404).json({ error: `Plant ${item.plant_id} not found` });
        }
        if (plant.rows[0].stock < item.quantity) {
          await client.query('ROLLBACK');
          return res.status(409).json({
            error: `Insufficient stock for ${item.plant_id}. Payment cannot be completed.`,
          });
        }
        await client.query(
          'UPDATE plants SET stock = stock - $1 WHERE id = $2',
          [item.quantity, item.plant_id]
        );
      }

      const result = await client.query(
        `UPDATE orders
         SET payment_status = 'paid', status = 'confirmed', khalti_transaction_id = $1, updated_at = NOW()
         WHERE id = $2 RETURNING *`,
        [transactionId || null, order_id]
      );

      await client.query('COMMIT');
      res.json({ message: 'Payment verified', order: result.rows[0] });
    } catch (err) {
      await client.query('ROLLBACK');
      console.error('Khalti verification error:', err);
      res.status(500).json({ error: 'Failed to verify payment' });
    } finally {
      client.release();
    }
  }
);

// Retry Khalti payment for a pending order (returns order info to re-open widget)
router.post(
  '/retry-payment',
  authMiddleware,
  validate([body('order_id').isInt({ min: 1 })]),
  async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { order_id } = req.body;

      const order = await pool.query(
        'SELECT id, total, status, payment_method, payment_status FROM orders WHERE id = $1 AND user_id = $2',
        [order_id, user.userId]
      );
      if (order.rows.length === 0) {
        return res.status(404).json({ error: 'Order not found' });
      }

      const o = order.rows[0];
      if (o.payment_method !== 'khalti') {
        return res.status(400).json({ error: 'Order is not a Khalti payment order' });
      }
      if (o.payment_status === 'paid') {
        return res.status(400).json({ error: 'Order is already paid' });
      }
      if (o.status === 'cancelled') {
        return res.status(400).json({ error: 'Order has been cancelled' });
      }

      res.json({ order: o });
    } catch (err) {
      console.error('Retry payment error:', err);
      res.status(500).json({ error: 'Failed to process retry' });
    }
  }
);

// Cancel a pending unpaid Khalti order
router.post(
  '/cancel-pending',
  authMiddleware,
  validate([body('order_id').isInt({ min: 1 })]),
  async (req: Request, res: Response) => {
    const client = await getClient();
    try {
      const user = (req as any).user;
      const { order_id } = req.body;

      await client.query('BEGIN');

      const order = await client.query(
        'SELECT * FROM orders WHERE id = $1 AND user_id = $2 FOR UPDATE',
        [order_id, user.userId]
      );
      if (order.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ error: 'Order not found' });
      }

      const o = order.rows[0];
      if (o.payment_status === 'paid') {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'Cannot cancel a paid order' });
      }
      if (o.status === 'cancelled') {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'Order is already cancelled' });
      }

      // Restore stock (only for Khalti orders where stock was NOT decremented on creation)
      // For COD orders, stock was already decremented, so we restore it on cancel
      const items = await client.query(
        'SELECT * FROM order_items WHERE order_id = $1',
        [order_id]
      );
      for (const item of items.rows) {
        await client.query(
          'UPDATE plants SET stock = stock + $1 WHERE id = $2',
          [item.quantity, item.plant_id]
        );
      }

      const result = await client.query(
        'UPDATE orders SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
        ['cancelled', order_id]
      );

      await client.query('COMMIT');
      res.json({ message: 'Order cancelled', order: result.rows[0] });
    } catch (err) {
      await client.query('ROLLBACK');
      console.error('Cancel pending order error:', err);
      res.status(500).json({ error: 'Failed to cancel order' });
    } finally {
      client.release();
    }
  }
);

export default router;