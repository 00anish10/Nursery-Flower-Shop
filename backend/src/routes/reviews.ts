import { Router, Request, Response } from 'express';
import { body, query } from 'express-validator';
import { validate } from '../middleware/validate';
import { authMiddleware } from '../middleware/auth';
import pool from '../database/connection';

const router = Router();

router.get('/', async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const offset = (page - 1) * limit;
    const plantId = req.query.plant_id;

    let queryStr = 'SELECT * FROM reviews';
    const params: any[] = [];
    if (plantId) {
      params.push(plantId);
      queryStr += ' WHERE plant_id = $1';
    }
    queryStr += ' ORDER BY created_at DESC LIMIT $' + (params.length + 1) + ' OFFSET $' + (params.length + 2);
    params.push(limit, offset);

    const result = await pool.query(queryStr, params);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch reviews' });
  }
});

router.post(
  '/',
  authMiddleware,
  validate([
    body('plant_id').isInt({ min: 1 }),
    body('rating').isInt({ min: 1, max: 5 }),
    body('content').trim().notEmpty().isLength({ max: 2000 }),
  ]),
  async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { plant_id, rating, content } = req.body;

      const userResult = await pool.query(
        'SELECT name, email FROM users WHERE id = $1', [user.userId]
      );
      const userName = userResult.rows[0]?.name || 'Anonymous';
      const initials = userName.split(' ').map((s: string) => s[0]).join('').substring(0, 2).toUpperCase() || '?';

      const result = await pool.query(
        `INSERT INTO reviews (user_id, plant_id, reviewer_initials, reviewer_name, rating, content)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
        [user.userId, plant_id, initials, userName, rating, content]
      );

      res.status(201).json(result.rows[0]);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to create review' });
    }
  }
);

export default router;
