import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth, validateUserFields, createUser } from '../auth.js';
import { csrfProtection, requireRole } from '../middleware.js';
import { httpError } from '../helpers.js';

const router = Router();
const ROLES = ['admin', 'technician', 'customer'];

router.get('/', requireAuth, requireRole('admin'), (req, res) => {
  const role = req.query.role;
  let rows;
  if (role !== undefined) {
    if (typeof role !== 'string' || !ROLES.includes(role)) {
      throw httpError(400, 'validation_error', 'role must be one of: admin, technician, customer');
    }
    rows = db.prepare('SELECT id, name, email, role FROM users WHERE role = ? ORDER BY id').all(role);
  } else {
    rows = db.prepare('SELECT id, name, email, role FROM users ORDER BY id').all();
  }
  res.json({ users: rows });
});

router.post('/', requireAuth, csrfProtection, requireRole('admin'), (req, res) => {
  const b = req.body || {};
  const role = b.role;
  if (role !== 'technician' && role !== 'customer') {
    throw httpError(400, 'invalid_role', 'role must be one of: technician, customer');
  }
  const fields = validateUserFields(b);
  const user = createUser({ ...fields, role });
  res.status(201).json({ user });
});

export default router;
