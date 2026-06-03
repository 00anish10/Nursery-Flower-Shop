import { Router, Request, Response } from 'express';
import { body, param } from 'express-validator';
import { authMiddleware, adminMiddleware } from '../middleware/auth';
import { validate } from '../middleware/validate';
import pool from '../database/connection';

const router = Router();

// Apply admin auth to all routes
router.use(authMiddleware, adminMiddleware);

// Aggregate dashboard stats
router.get('/stats', async (_req: Request, res: Response) => {
  try {
    const [plants, orders, users, contacts, lowStock] = await Promise.all([
      pool.query('SELECT COUNT(*) FROM plants'),
      pool.query('SELECT COUNT(*) FROM orders'),
      pool.query('SELECT COUNT(*) FROM users'),
      pool.query('SELECT COUNT(*) FROM contacts'),
      pool.query('SELECT COUNT(*) FROM plants WHERE stock < 10'),
    ]);
    res.json({
      totalPlants: parseInt(plants.rows[0].count),
      totalOrders: parseInt(orders.rows[0].count),
      totalUsers: parseInt(users.rows[0].count),
      totalContacts: parseInt(contacts.rows[0].count),
      lowStock: parseInt(lowStock.rows[0].count),
    });
  } catch (err) {
    console.error('Admin stats error:', err);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// All plants (with optional low_stock filter)
router.get('/plants', async (req: Request, res: Response) => {
  try {
    const lowStock = req.query.low_stock === 'true';
    const result = await pool.query(
      `SELECT p.*, c.name as category_name
       FROM plants p LEFT JOIN categories c ON p.category_id = c.id
       ${lowStock ? 'WHERE p.stock < 10' : ''}
       ORDER BY p.stock ASC, p.name`
    );
    res.json({ plants: result.rows });
  } catch (err) {
    console.error('Admin plants error:', err);
    res.status(500).json({ error: 'Failed to fetch plants' });
  }
});

// All orders (admin view)
router.get('/orders', async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;
    const offset = (page - 1) * limit;
    const status = req.query.status as string;

    let whereClause = '';
    const params: any[] = [];
    if (status) {
      whereClause = 'WHERE o.status = $1';
      params.push(status);
    }

    const countResult = await pool.query(
      `SELECT COUNT(*) FROM orders o ${whereClause}`, params
    );
    const total = parseInt(countResult.rows[0].count);

    const result = await pool.query(
      `SELECT o.*, u.name as user_name, u.email as user_email
       FROM orders o JOIN users u ON o.user_id = u.id
       ${whereClause}
       ORDER BY o.order_date DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset]
    );

    res.json({
      orders: result.rows,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    console.error('Admin orders error:', err);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

// Update order status
router.patch('/orders/:id/status', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const allowed = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ error: `Status must be one of: ${allowed.join(', ')}` });
    }
    const result = await pool.query(
      `UPDATE orders SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *`,
      [status, id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Order status update error:', err);
    res.status(500).json({ error: 'Failed to update order' });
  }
});

// List all contacts (admin)
router.get('/contacts', async (_req: Request, res: Response) => {
  try {
    const result = await pool.query(
      'SELECT id, name, email, message, status, created_at FROM contacts ORDER BY created_at DESC'
    );
    res.json({ contacts: result.rows });
  } catch (err) {
    console.error('Admin contacts error:', err);
    res.status(500).json({ error: 'Failed to fetch contacts' });
  }
});

// Create a new plant / bouquet
router.post(
  '/plants',
  validate([
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('category_id').isInt({ min: 1 }).withMessage('Valid category required'),
    body('price').isFloat({ min: 1 }).withMessage('Price must be > 0'),
    body('stock').isInt({ min: 0 }).withMessage('Stock must be >= 0'),
  ]),
  async (req: Request, res: Response) => {
    try {
      const { name, latin_name, category_id, mood, seasonal_month, is_featured, stock, tags, price, description, image_url, care_watering, care_light, care_humidity, care_temp, care_growth } = req.body;
      const result = await pool.query(
        `INSERT INTO plants (name, latin_name, category_id, mood, seasonal_month, is_featured, stock, tags, price, description, image_url, care_watering, care_light, care_humidity, care_temp, care_growth)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
         RETURNING *`,
        [name.trim(), latin_name || null, category_id, mood || 'calm', seasonal_month || null, is_featured || false, stock, tags || [], price, description || null, image_url || null, care_watering || null, care_light || null, care_humidity || null, care_temp || null, care_growth || null]
      );
      // Fetch with category name for response
      const withCat = await pool.query(
        `SELECT p.*, c.name as category_name FROM plants p LEFT JOIN categories c ON p.category_id = c.id WHERE p.id = $1`,
        [result.rows[0].id]
      );
      res.status(201).json(withCat.rows[0]);
    } catch (err) {
      console.error('Admin create plant error:', err);
      res.status(500).json({ error: 'Failed to create plant' });
    }
  }
);

// Update a plant
router.put(
  '/plants/:id',
  validate([
    param('id').isInt().withMessage('Valid plant ID required'),
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('category_id').isInt({ min: 1 }).withMessage('Valid category required'),
    body('price').isFloat({ min: 1 }).withMessage('Price must be > 0'),
    body('stock').isInt({ min: 0 }).withMessage('Stock must be >= 0'),
  ]),
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { name, latin_name, category_id, mood, seasonal_month, is_featured, stock, tags, price, description, image_url, care_watering, care_light, care_humidity, care_temp, care_growth } = req.body;
      const result = await pool.query(
        `UPDATE plants SET name = $1, latin_name = $2, category_id = $3, mood = $4, seasonal_month = $5, is_featured = $6, stock = $7, tags = $8, price = $9, description = $10, image_url = $11, care_watering = $12, care_light = $13, care_humidity = $14, care_temp = $15, care_growth = $16, updated_at = CURRENT_TIMESTAMP
         WHERE id = $17 RETURNING *`,
        [name.trim(), latin_name || null, category_id, mood || 'calm', seasonal_month || null, is_featured || false, stock, tags || [], price, description || null, image_url || null, care_watering || null, care_light || null, care_humidity || null, care_temp || null, care_growth || null, id]
      );
      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Plant not found' });
      }
      const withCat = await pool.query(
        `SELECT p.*, c.name as category_name FROM plants p LEFT JOIN categories c ON p.category_id = c.id WHERE p.id = $1`,
        [id]
      );
      res.json(withCat.rows[0]);
    } catch (err) {
      console.error('Admin update plant error:', err);
      res.status(500).json({ error: 'Failed to update plant' });
    }
  }
);

// Delete a plant
router.delete('/plants/:id', validate([
  param('id').isInt().withMessage('Valid plant ID required'),
]), async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await pool.query('DELETE FROM plants WHERE id = $1 RETURNING id', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Plant not found' });
    }
    res.json({ message: 'Plant deleted successfully', id: parseInt(id) });
  } catch (err: any) {
    // Handle foreign key constraint
    if (err.code === '23503') {
      return res.status(409).json({ error: 'Cannot delete: plant is referenced in orders or cart items' });
    }
    console.error('Admin delete plant error:', err);
    res.status(500).json({ error: 'Failed to delete plant' });
  }
});

// Get all categories (for admin forms)
router.get('/categories', async (_req: Request, res: Response) => {
  try {
    const result = await pool.query('SELECT * FROM categories ORDER BY name');
    res.json({ categories: result.rows });
  } catch (err) {
    console.error('Admin categories error:', err);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

export default router;
