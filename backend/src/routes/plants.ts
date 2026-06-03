import { Router, Request, Response } from 'express';
import pool from '../database/connection';

const router = Router();

router.get('/', async (req: Request, res: Response) => {
  try {
    const {
      page = '1', limit = '20',
      category, mood, seasonal_month,
      search, min_price, max_price,
      sort = 'name', order = 'asc',
    } = req.query;

    const conditions: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (category) {
      conditions.push(`c.slug = $${paramIndex++}`);
      params.push(category);
    }
    if (mood) {
      conditions.push(`p.mood = $${paramIndex++}`);
      params.push(mood);
    }
    if (seasonal_month) {
      conditions.push(`p.seasonal_month = $${paramIndex++}`);
      params.push(seasonal_month);
    }
    if (search) {
      conditions.push(`(p.name ILIKE $${paramIndex} OR p.latin_name ILIKE $${paramIndex})`);
      params.push(`%${search}%`);
      paramIndex++;
    }
    if (min_price) {
      conditions.push(`p.price >= $${paramIndex++}`);
      params.push(parseFloat(min_price as string));
    }
    if (max_price) {
      conditions.push(`p.price <= $${paramIndex++}`);
      params.push(parseFloat(max_price as string));
    }

    const whereClause = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';
    const allowedSorts = ['name', 'price', 'created_at'];
    const sortCol = allowedSorts.includes(sort as string) ? sort : 'name';
    const sortDir = order === 'desc' ? 'DESC' : 'ASC';

    const countResult = await pool.query(
      `SELECT COUNT(*) FROM plants p LEFT JOIN categories c ON p.category_id = c.id ${whereClause}`,
      params
    );
    const total = parseInt(countResult.rows[0].count);
    const pageNum = Math.max(1, parseInt(page as string));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit as string)));
    const offset = (pageNum - 1) * limitNum;

    const result = await pool.query(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM plants p
       LEFT JOIN categories c ON p.category_id = c.id
       ${whereClause}
       ORDER BY p.${sortCol} ${sortDir}
       LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      [...params, limitNum, offset]
    );

    res.json({
      plants: result.rows,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (err) {
    console.error('Plants fetch error:', err);
    res.status(500).json({ error: 'Failed to fetch plants' });
  }
});

router.get('/featured', async (_req: Request, res: Response) => {
  try {
    const result = await pool.query(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM plants p LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.is_featured = true ORDER BY p.id`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch featured plants' });
  }
});

router.get('/categories', async (_req: Request, res: Response) => {
  try {
    const result = await pool.query(
      `SELECT c.*, COUNT(p.id) as plant_count
       FROM categories c
       LEFT JOIN plants p ON p.category_id = c.id
       GROUP BY c.id, c.name, c.slug
       ORDER BY c.name`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

router.get('/mood/:mood', async (req: Request, res: Response) => {
  try {
    const { mood } = req.params;
    const result = await pool.query(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM plants p LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.mood = $1 ORDER BY p.id`,
      [mood]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch plants by mood' });
  }
});

router.get('/seasonal/:month', async (req: Request, res: Response) => {
  try {
    const { month } = req.params;
    const result = await pool.query(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM plants p LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.seasonal_month = $1 ORDER BY p.id`,
      [month]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch seasonal plants' });
  }
});

router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const numId = parseInt(id);
    if (isNaN(numId) || numId < 1) {
      return res.status(400).json({ error: 'Invalid plant ID' });
    }
    const result = await pool.query(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM plants p LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.id = $1`,
      [numId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Plant not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch plant' });
  }
});

export default router;
