import { Router, Request, Response } from 'express';
import { body, param } from 'express-validator';
import bcrypt from 'bcryptjs';
import { authMiddleware, requirePermission, superAdminMiddleware, logAudit } from '../middleware/auth';
import { validate } from '../middleware/validate';
import pool from '../database/connection';

const router = Router();

// Apply auth to all routes
router.use(authMiddleware);

// ─── Dashboard (admin & super_admin) ──────────────────────
router.get('/stats', requirePermission('dashboard:view'), async (_req: Request, res: Response) => {
  try {
    const [plants, orders, users, contacts, lowStock] = await Promise.all([
      pool.query('SELECT COUNT(*) FROM plants'),
      pool.query('SELECT COUNT(*) FROM orders'),
      pool.query('SELECT COUNT(*) FROM users WHERE role = $1', ['customer']),
      pool.query('SELECT COUNT(*) FROM contacts'),
      pool.query('SELECT COUNT(*) FROM plants WHERE stock < 10'),
    ]);
    res.json({
      totalPlants: parseInt(plants.rows[0].count),
      totalOrders: parseInt(orders.rows[0].count),
      totalCustomers: parseInt(users.rows[0].count),
      totalContacts: parseInt(contacts.rows[0].count),
      lowStock: parseInt(lowStock.rows[0].count),
    });
  } catch (err) {
    console.error('Admin stats error:', err);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// ─── Revenue (super_admin only) ──────────────────────────
router.get('/revenue', requirePermission('revenue:view'), async (_req: Request, res: Response) => {
  try {
    const result = await pool.query(
      `SELECT COALESCE(SUM(total), 0) as total_revenue,
              COUNT(*) as total_orders,
              COALESCE(AVG(total), 0) as avg_order_value,
              COUNT(DISTINCT user_id) as unique_customers
       FROM orders WHERE status != 'cancelled'`
    );
    const monthly = await pool.query(
      `SELECT DATE_TRUNC('month', order_date) as month,
              SUM(total) as revenue,
              COUNT(*) as orders
       FROM orders WHERE status != 'cancelled'
       GROUP BY month ORDER BY month DESC LIMIT 12`
    );
    res.json({ summary: result.rows[0], monthly: monthly.rows });
  } catch (err) {
    console.error('Revenue fetch error:', err);
    res.status(500).json({ error: 'Failed to fetch revenue data' });
  }
});

// ─── Products CRUD (admin & super_admin) ─────────────────
router.get('/plants', requirePermission('products:manage'), async (req: Request, res: Response) => {
  try {
    const lowStock = req.query.low_stock === 'true';
    const result = await pool.query(
      `SELECT p.*, c.name as category_name
       FROM plants p LEFT JOIN categories c ON p.category_id = c.id
       ${lowStock ? 'WHERE p.stock < 10' : ''}
       ORDER BY p.id DESC`
    );
    res.json({ plants: result.rows });
  } catch (err) {
    console.error('Admin plants error:', err);
    res.status(500).json({ error: 'Failed to fetch plants' });
  }
});

router.post(
  '/plants',
  requirePermission('products:manage'),
  validate([
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('category_id').isInt({ min: 1 }).withMessage('Valid category required'),
    body('price').isFloat({ min: 1 }).withMessage('Price must be > 0'),
    body('stock').isInt({ min: 0 }).withMessage('Stock must be >= 0'),
  ]),
  async (req: Request, res: Response) => {
    try {
      const { name, latin_name, category_id, mood, seasonal_month, is_featured, stock, tags, price, description, image_svg, care_watering, care_light, care_humidity, care_temp, care_growth } = req.body;
      const result = await pool.query(
        `INSERT INTO plants (name, latin_name, category_id, mood, seasonal_month, is_featured, stock, tags, price, description, image_svg, care_watering, care_light, care_humidity, care_temp, care_growth)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16) RETURNING *`,
        [name.trim(), latin_name || null, category_id, mood || 'calm', seasonal_month || null, is_featured || false, stock, tags || [], price, description || null, image_svg || null, care_watering || null, care_light || null, care_humidity || null, care_temp || null, care_growth || null]
      );
      const withCat = await pool.query(
        `SELECT p.*, c.name as category_name FROM plants p LEFT JOIN categories c ON p.category_id = c.id WHERE p.id = $1`,
        [result.rows[0].id]
      );
      await logAudit(req, 'product:create', 'plant', result.rows[0].id, { name });
      res.status(201).json(withCat.rows[0]);
    } catch (err) {
      console.error('Admin create plant error:', err);
      res.status(500).json({ error: 'Failed to create plant' });
    }
  }
);

router.put(
  '/plants/:id',
  requirePermission('products:manage'),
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
      const { name, latin_name, category_id, mood, seasonal_month, is_featured, stock, tags, price, description, image_svg, care_watering, care_light, care_humidity, care_temp, care_growth } = req.body;
      const result = await pool.query(
        `UPDATE plants SET name=$1, latin_name=$2, category_id=$3, mood=$4, seasonal_month=$5, is_featured=$6, stock=$7, tags=$8, price=$9, description=$10, image_svg=$11, care_watering=$12, care_light=$13, care_humidity=$14, care_temp=$15, care_growth=$16, updated_at=CURRENT_TIMESTAMP WHERE id=$17 RETURNING *`,
        [name.trim(), latin_name || null, category_id, mood || 'calm', seasonal_month || null, is_featured || false, stock, tags || [], price, description || null, image_svg || null, care_watering || null, care_light || null, care_humidity || null, care_temp || null, care_growth || null, id]
      );
      if (result.rows.length === 0) return res.status(404).json({ error: 'Plant not found' });
      const withCat = await pool.query(
        `SELECT p.*, c.name as category_name FROM plants p LEFT JOIN categories c ON p.category_id = c.id WHERE p.id = $1`,
        [id]
      );
      await logAudit(req, 'product:update', 'plant', parseInt(id), { name });
      res.json(withCat.rows[0]);
    } catch (err) {
      console.error('Admin update plant error:', err);
      res.status(500).json({ error: 'Failed to update plant' });
    }
  }
);

router.delete('/plants/:id', requirePermission('products:manage'), validate([
  param('id').isInt().withMessage('Valid plant ID required'),
]), async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await pool.query('DELETE FROM plants WHERE id = $1 RETURNING id, name', [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Plant not found' });
    await logAudit(req, 'product:delete', 'plant', parseInt(id), { name: result.rows[0].name });
    res.json({ message: 'Plant deleted successfully', id: parseInt(id) });
  } catch (err: any) {
    if (err.code === '23503') return res.status(409).json({ error: 'Cannot delete: plant is referenced in orders or cart items' });
    console.error('Admin delete plant error:', err);
    res.status(500).json({ error: 'Failed to delete plant' });
  }
});

// ─── Categories (admin & super_admin) ────────────────────
router.get('/categories', requirePermission('categories:manage'), async (_req: Request, res: Response) => {
  const result = await pool.query('SELECT * FROM categories ORDER BY name');
  res.json({ categories: result.rows });
});

// ─── Orders (admin & super_admin) ────────────────────────
router.get('/orders', requirePermission('orders:view_all'), async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;
    const offset = (page - 1) * limit;
    const status = req.query.status as string;
    let whereClause = '';
    const params: any[] = [];
    if (status) { whereClause = 'WHERE o.status = $1'; params.push(status); }
    const total = parseInt((await pool.query(`SELECT COUNT(*) FROM orders o ${whereClause}`, params)).rows[0].count);
    const result = await pool.query(
      `SELECT o.*, u.name as user_name, u.email as user_email
       FROM orders o JOIN users u ON o.user_id = u.id ${whereClause}
       ORDER BY o.order_date DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset]
    );
    res.json({ orders: result.rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (err) {
    console.error('Admin orders error:', err);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

router.patch('/orders/:id/status', requirePermission('orders:update_status'), async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const allowed = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
    if (!allowed.includes(status)) return res.status(400).json({ error: `Status must be one of: ${allowed.join(', ')}` });
    const result = await pool.query('UPDATE orders SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *', [status, id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Order not found' });
    await logAudit(req, 'order:update_status', 'order', parseInt(id), { status });
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Order status update error:', err);
    res.status(500).json({ error: 'Failed to update order' });
  }
});

// ─── Customers (admin & super_admin) ─────────────────────
router.get('/customers', requirePermission('customers:view'), async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;
    const offset = (page - 1) * limit;
    const search = req.query.search as string;
    let whereClause = 'WHERE u.role = $1';
    const params: any[] = ['customer'];
    let idx = 2;
    if (search) {
      whereClause += ` AND (u.name ILIKE $${idx} OR u.email ILIKE $${idx})`;
      params.push(`%${search}%`);
      idx++;
    }
    const total = parseInt((await pool.query(`SELECT COUNT(*) FROM users u ${whereClause}`, params)).rows[0].count);
    const result = await pool.query(
      `SELECT u.id, u.name, u.email, u.phone, u.role, u.is_banned, u.banned_at, u.created_at,
              (SELECT COUNT(*) FROM orders WHERE user_id = u.id) as order_count,
              (SELECT COALESCE(SUM(total), 0) FROM orders WHERE user_id = u.id AND status != 'cancelled') as total_spent
       FROM users u ${whereClause}
       ORDER BY u.created_at DESC LIMIT $${idx} OFFSET $${idx + 1}`,
      [...params, limit, offset]
    );
    res.json({ customers: result.rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (err) {
    console.error('Customers fetch error:', err);
    res.status(500).json({ error: 'Failed to fetch customers' });
  }
});

router.patch('/customers/:id/ban', requirePermission('customers:ban'), async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { ban } = req.body;
    const user = (req as any).user;
    // Cannot ban yourself
    if (user.userId === parseInt(id)) return res.status(400).json({ error: 'Cannot ban yourself' });
    if (ban) {
      await pool.query('UPDATE users SET is_banned = true, banned_at = CURRENT_TIMESTAMP WHERE id = $1 AND role = $2', [id, 'customer']);
    } else {
      await pool.query('UPDATE users SET is_banned = false, banned_at = NULL WHERE id = $1', [id]);
    }
    const result = await pool.query('SELECT id, name, email, is_banned, banned_at FROM users WHERE id = $1', [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'User not found' });
    await logAudit(req, ban ? 'customer:ban' : 'customer:unban', 'user', parseInt(id), { name: result.rows[0].name });
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Customer ban error:', err);
    res.status(500).json({ error: 'Failed to update customer' });
  }
});

router.delete('/customers/:id', requirePermission('customers:delete'), superAdminMiddleware, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const user = (req as any).user;
    if (user.userId === parseInt(id)) return res.status(400).json({ error: 'Cannot delete yourself' });
    const result = await pool.query('DELETE FROM users WHERE id = $1 AND role = $2 RETURNING id, name', [id, 'customer']);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Customer not found or not a customer account' });
    await logAudit(req, 'customer:delete', 'user', parseInt(id), { name: result.rows[0].name });
    res.json({ message: 'Customer deleted successfully', id: parseInt(id) });
  } catch (err: any) {
    if (err.code === '23503') return res.status(409).json({ error: 'Cannot delete: customer has existing orders or data' });
    console.error('Customer delete error:', err);
    res.status(500).json({ error: 'Failed to delete customer' });
  }
});

// ─── Contacts (admin & super_admin) ──────────────────────
router.get('/contacts', requirePermission('contacts:view'), async (_req: Request, res: Response) => {
  const result = await pool.query('SELECT id, name, email, message, status, created_at FROM contacts ORDER BY created_at DESC');
  res.json({ contacts: result.rows });
});

router.patch('/contacts/:id/status', requirePermission('contacts:view'), async (req: Request, res: Response) => {
  const { id } = req.params;
  const { status } = req.body;
  const allowed = ['unread', 'read', 'replied'];
  if (!allowed.includes(status)) return res.status(400).json({ error: `Status must be one of: ${allowed.join(', ')}` });
  const result = await pool.query('UPDATE contacts SET status = $1 WHERE id = $2 RETURNING *', [status, id]);
  if (result.rows.length === 0) return res.status(404).json({ error: 'Contact not found' });
  res.json(result.rows[0]);
});

// ─── Admin management (super_admin only) ────────────────
router.get('/admins', requirePermission('admins:manage'), superAdminMiddleware, async (_req: Request, res: Response) => {
  const result = await pool.query('SELECT id, name, email, role, created_at FROM users WHERE role IN ($1, $2) ORDER BY created_at', ['admin', 'super_admin']);
  res.json({ admins: result.rows });
});

router.post('/admins', requirePermission('admins:manage'), superAdminMiddleware, validate([
  body('name').trim().notEmpty(),
  body('email').isEmail(),
  body('password').isLength({ min: 6 }),
]), async (req: Request, res: Response) => {
  const { name, email, password, role } = req.body;
  const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email.toLowerCase().trim()]);
  if (existing.rows.length > 0) return res.status(409).json({ error: 'Email already registered' });
  const password_hash = await bcrypt.hash(password, 12);
  const result = await pool.query(
    'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id, name, email, role',
    [name.trim(), email.toLowerCase().trim(), password_hash, role === 'super_admin' ? 'super_admin' : 'admin']
  );
  await logAudit(req, 'admin:create', 'user', result.rows[0].id, { name, role: result.rows[0].role });
  res.status(201).json(result.rows[0]);
});

router.delete('/admins/:id', requirePermission('admins:manage'), superAdminMiddleware, async (req: Request, res: Response) => {
  const { id } = req.params;
  const user = (req as any).user;
  if (user.userId === parseInt(id)) return res.status(400).json({ error: 'Cannot delete yourself' });
  const result = await pool.query('DELETE FROM users WHERE id = $1 AND role IN ($2, $3) RETURNING id, name', [id, 'admin', 'super_admin']);
  if (result.rows.length === 0) return res.status(404).json({ error: 'Admin not found' });
  await logAudit(req, 'admin:delete', 'user', parseInt(id), { name: result.rows[0].name });
  res.json({ message: 'Admin deleted successfully' });
});

// ─── Audit logs (super_admin only) ──────────────────────
router.get('/audit-logs', requirePermission('audit:view'), superAdminMiddleware, async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = Math.min(parseInt(req.query.limit as string) || 50, 200);
  const offset = (page - 1) * limit;
  const total = parseInt((await pool.query('SELECT COUNT(*) FROM audit_logs')).rows[0].count);
  const result = await pool.query(
    `SELECT al.*, u.name as user_name FROM audit_logs al
     LEFT JOIN users u ON al.user_id = u.id
     ORDER BY al.created_at DESC LIMIT $1 OFFSET $2`, [limit, offset]
  );
  res.json({ logs: result.rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
});

// ─── Workshops management (admin & super_admin) ──────────
router.patch('/workshops/:id', requirePermission('workshops:manage'), async (req: Request, res: Response) => {
  const { id } = req.params;
  const { title, status, date, time, duration, location, seats_available, price, description } = req.body;
  const result = await pool.query(
    `UPDATE workshops SET title=COALESCE($1,title), status=COALESCE($2,status), date=COALESCE($3,date),
     time=COALESCE($4,time), duration=COALESCE($5,duration), location=COALESCE($6,location),
     seats_available=COALESCE($7,seats_available), price=COALESCE($8,price), description=COALESCE($9,description)
     WHERE id=$10 RETURNING *`,
    [title, status, date, time, duration, location, seats_available, price, description, id]
  );
  if (result.rows.length === 0) return res.status(404).json({ error: 'Workshop not found' });
  res.json(result.rows[0]);
});

// ─── Reports export (admin & super_admin) ───────────────
router.get('/reports/export', requirePermission('reports:export'), async (req: Request, res: Response) => {
  const type = (req.query.type as string) || 'orders';
  try {
    if (type === 'orders') {
      const result = await pool.query(
        `SELECT o.id, o.user_id, u.name as customer, u.email, o.total, o.status, o.order_date
         FROM orders o JOIN users u ON o.user_id = u.id ORDER BY o.order_date DESC`
      );
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=orders.csv');
      const header = 'ID,Customer,Email,Total,Status,Date\n';
      const rows = result.rows.map(r => `${r.id},"${r.customer}","${r.email}",${r.total},${r.status},${r.order_date}`).join('\n');
      res.send(header + rows);
    } else if (type === 'products') {
      const result = await pool.query(
        `SELECT p.id, p.name, p.price, p.stock, c.name as category FROM plants p LEFT JOIN categories c ON p.category_id = c.id ORDER BY p.name`
      );
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=products.csv');
      const header = 'ID,Name,Price,Stock,Category\n';
      const rows = result.rows.map(r => `${r.id},"${r.name}",${r.price},${r.stock},"${r.category}"`).join('\n');
      res.send(header + rows);
    } else {
      res.status(400).json({ error: 'Invalid export type. Use "orders" or "products".' });
    }
  } catch (err) {
    console.error('Export error:', err);
    res.status(500).json({ error: 'Failed to export data' });
  }
});

export default router;
