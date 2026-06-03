import { Router, Request, Response } from 'express';
import { body } from 'express-validator';
import { validate } from '../middleware/validate';
import pool from '../database/connection';

const router = Router();

router.post(
  '/subscribe',
  validate([
    body('email').isEmail().withMessage('Valid email is required'),
  ]),
  async (req: Request, res: Response) => {
    try {
      const { email } = req.body;
      const normalized = email.toLowerCase().trim();

      const existing = await pool.query(
        'SELECT id FROM newsletters WHERE email = $1',
        [normalized]
      );

      if (existing.rows.length > 0) {
        await pool.query(
          'UPDATE newsletters SET is_active = true WHERE email = $1',
          [normalized]
        );
        return res.json({ message: 'Already subscribed! Welcome back.' });
      }

      await pool.query(
        'INSERT INTO newsletters (email) VALUES ($1)',
        [normalized]
      );

      res.status(201).json({ message: 'Subscribed successfully! Check your inbox.' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to subscribe' });
    }
  }
);

export default router;
