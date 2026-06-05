import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import pool from '../database/connection';

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.error('⚠️  WARNING: JWT_SECRET not set in environment. Using insecure default. Set JWT_SECRET in .env for production.');
}
const JWT_SECRET_FALLBACK = 'bloom-roots-jwt-secret-2026';
const SECRET = JWT_SECRET || JWT_SECRET_FALLBACK;

export interface AuthPayload {
  userId: number;
  email: string;
  role: string;
}

// ─── Permission matrix ───────────────────────────────────
// Each permission string maps to a set of roles that can perform it.

export type Permission =
  | 'dashboard:view'
  | 'revenue:view'
  | 'products:manage'
  | 'categories:manage'
  | 'orders:view_all'
  | 'orders:update_status'
  | 'orders:view_own'
  | 'inventory:manage'
  | 'coupons:manage'
  | 'blogs:manage'
  | 'workshops:manage'
  | 'customers:view'
  | 'customers:ban'
  | 'customers:delete'
  | 'subscriptions:manage'
  | 'reviews:write'
  | 'orders:place'
  | 'profile:manage'
  | 'admins:manage'
  | 'settings:manage'
  | 'audit:view'
  | 'reports:export'
  | 'contacts:view'
  | 'workshops:register';

const PERMISSIONS: Record<Permission, string[]> = {
  'dashboard:view':       ['super_admin', 'admin'],
  'revenue:view':         ['super_admin'],
  'products:manage':      ['super_admin', 'admin'],
  'categories:manage':    ['super_admin', 'admin'],
  'orders:view_all':      ['super_admin', 'admin'],
  'orders:update_status': ['super_admin', 'admin'],
  'orders:view_own':      ['super_admin', 'admin', 'customer'],
  'inventory:manage':     ['super_admin', 'admin'],
  'coupons:manage':       ['super_admin', 'admin'],
  'blogs:manage':         ['super_admin', 'admin'],
  'workshops:manage':     ['super_admin', 'admin'],
  'customers:view':       ['super_admin', 'admin'],
  'customers:ban':        ['super_admin', 'admin'],
  'customers:delete':     ['super_admin'],
  'subscriptions:manage': ['super_admin', 'admin'],
  'reviews:write':        ['customer'],
  'orders:place':         ['customer'],
  'profile:manage':       ['super_admin', 'admin', 'customer'],
  'admins:manage':        ['super_admin'],
  'settings:manage':      ['super_admin'],
  'audit:view':           ['super_admin'],
  'reports:export':       ['super_admin', 'admin'],
  'contacts:view':        ['super_admin', 'admin'],
  'workshops:register':   ['customer'],
};

export function hasPermission(role: string, permission: Permission): boolean {
  return PERMISSIONS[permission]?.includes(role) ?? false;
}

export function requirePermission(...permissions: Permission[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = (req as any).user;
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const allowed = permissions.some(p => hasPermission(user.role, p));
    if (!allowed) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  };
}

// ─── Token helpers ──────────────────────────────────────

export function generateToken(payload: AuthPayload): string {
  return jwt.sign(payload, SECRET, { expiresIn: '7d' });
}

export function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  const token = header.slice(7);
  try {
    const decoded = jwt.verify(token, SECRET) as AuthPayload;
    (req as any).user = decoded;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export function adminMiddleware(req: Request, res: Response, next: NextFunction) {
  const user = (req as any).user;
  if (!user || (user.role !== 'admin' && user.role !== 'super_admin')) {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}

export function superAdminMiddleware(req: Request, res: Response, next: NextFunction) {
  const user = (req as any).user;
  if (!user || user.role !== 'super_admin') {
    return res.status(403).json({ error: 'Super admin access required' });
  }
  next();
}

export function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    try {
      const decoded = jwt.verify(header.slice(7), SECRET) as AuthPayload;
      (req as any).user = decoded;
    } catch {
      // Token invalid, continue without auth
    }
  }
  next();
}

// ─── Audit logging helper ───────────────────────────────

export async function logAudit(
  req: Request,
  action: string,
  entityType?: string,
  entityId?: number,
  details?: Record<string, any>
) {
  const user = (req as any).user;
  try {
    await pool.query(
      `INSERT INTO audit_logs (user_id, user_email, action, entity_type, entity_id, details, ip_address)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        user?.userId || null,
        user?.email || 'anonymous',
        action,
        entityType || null,
        entityId || null,
        details ? JSON.stringify(details) : null,
        req.ip || null,
      ]
    );
  } catch (err) {
    console.error('Audit log error:', err);
  }
}
