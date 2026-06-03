import { Router, Request, Response } from 'express';
import { body } from 'express-validator';
import { validate } from '../middleware/validate';
import pool from '../database/connection';

const router = Router();

// Public — submit a contact message
router.post(
  '/',
  validate([
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('message').trim().notEmpty().isLength({ max: 5000 }).withMessage('Message is required (max 5000 chars)'),
  ]),
  async (req: Request, res: Response) => {
    try {
      const { name, email, message } = req.body;
      await pool.query(
        'INSERT INTO contacts (name, email, message, status) VALUES ($1, $2, $3, $4)',
        [name.trim(), email.toLowerCase().trim(), message.trim(), 'unread']
      );
      res.status(201).json({ message: 'Message received! We\'ll get back to you soon.' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to submit contact form' });
    }
  }
);

export default router;
