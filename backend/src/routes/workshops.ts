import { Router, Request, Response } from 'express';
import { body, param } from 'express-validator';
import { validate } from '../middleware/validate';
import { authMiddleware } from '../middleware/auth';
import pool, { getClient } from '../database/connection';

const router = Router();

router.get('/', async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const offset = (page - 1) * limit;

    const countResult = await pool.query('SELECT COUNT(*) FROM workshops');
    const total = parseInt(countResult.rows[0].count);

    const result = await pool.query(
      'SELECT * FROM workshops ORDER BY date NULLS LAST, id LIMIT $1 OFFSET $2',
      [limit, offset]
    );
    res.json({
      workshops: result.rows,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch workshops' });
  }
});

router.get('/upcoming', async (_req: Request, res: Response) => {
  try {
    const result = await pool.query(
      `SELECT * FROM workshops
       WHERE status IN ('LIVE', 'Upcoming', 'Monthly')
       ORDER BY
         CASE status WHEN 'LIVE' THEN 0 WHEN 'Upcoming' THEN 1 ELSE 2 END,
         date NULLS LAST`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch upcoming workshops' });
  }
});

router.post(
  '/:id/register',
  authMiddleware,
  validate([param('id').isInt({ min: 1 })]),
  async (req: Request, res: Response) => {
    const client = await getClient();
    try {
      const user = (req as any).user;
      const { id } = req.params;

      await client.query('BEGIN');

      const workshop = await client.query(
        'SELECT * FROM workshops WHERE id = $1 FOR UPDATE',
        [id]
      );
      if (workshop.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ error: 'Workshop not found' });
      }

      const w = workshop.rows[0];
      if (w.seats_available !== null && w.seats_available <= 0) {
        await client.query('ROLLBACK');
        return res.status(409).json({ error: 'No seats available' });
      }

      const existing = await client.query(
        'SELECT id FROM workshop_registrations WHERE workshop_id = $1 AND user_id = $2',
        [id, user.userId]
      );
      if (existing.rows.length > 0) {
        await client.query('ROLLBACK');
        return res.status(409).json({ error: 'Already registered' });
      }

      if (w.seats_available !== null) {
        await client.query(
          'UPDATE workshops SET seats_available = seats_available - 1 WHERE id = $1',
          [id]
        );
      }

      await client.query(
        'INSERT INTO workshop_registrations (workshop_id, user_id) VALUES ($1, $2)',
        [id, user.userId]
      );

      await client.query('COMMIT');
      res.status(201).json({ message: 'Registered successfully' });
    } catch (err) {
      await client.query('ROLLBACK');
      console.error('Workshop registration error:', err);
      res.status(500).json({ error: 'Registration failed' });
    } finally {
      client.release();
    }
  }
);

export default router;
