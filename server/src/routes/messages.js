import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth } from '../auth.js';
import { csrfProtection } from '../middleware.js';
import { httpError, parseId, nowISO, getJobForUser } from '../helpers.js';

const router = Router();

const MSG_SELECT = `
  SELECT m.id, m.sender_id, u.name AS sender_name, m.visibility, m.body, m.created_at
  FROM messages m JOIN users u ON u.id = m.sender_id
`;

router.get('/:id/messages', requireAuth, (req, res) => {
  const id = parseId(req.params.id);
  if (!id) throw httpError(400, 'validation_error', 'Invalid job id');
  const job = getJobForUser(id, req.user);
  if (!job) throw httpError(404, 'not_found', 'Job not found');

  const onlyShared = req.user.role === 'customer';
  const messages = db
    .prepare(
      `${MSG_SELECT} WHERE m.job_id = ?${onlyShared ? " AND m.visibility = 'shared'" : ''}
       ORDER BY m.created_at ASC, m.id ASC`,
    )
    .all(id);
  res.json({ messages });
});

router.post('/:id/messages', requireAuth, csrfProtection, (req, res) => {
  const id = parseId(req.params.id);
  if (!id) throw httpError(400, 'validation_error', 'Invalid job id');
  const job = getJobForUser(id, req.user);
  if (!job) throw httpError(404, 'not_found', 'Job not found');

  const b = req.body || {};
  const body = b.body;
  const visibility = b.visibility;
  if (typeof body !== 'string' || !body.trim()) throw httpError(400, 'validation_error', 'body is required');
  if (visibility !== 'shared' && visibility !== 'internal') {
    throw httpError(400, 'validation_error', 'visibility must be "shared" or "internal"');
  }
  if (req.user.role === 'customer' && visibility === 'internal') {
    throw httpError(403, 'forbidden', 'Customers cannot post internal messages');
  }

  const now = nowISO();
  const info = db
    .prepare('INSERT INTO messages (job_id, sender_id, visibility, body, created_at) VALUES (?,?,?,?,?)')
    .run(id, req.user.id, visibility, body.trim(), now);
  const message = db.prepare(`${MSG_SELECT} WHERE m.id = ?`).get(info.lastInsertRowid);
  res.status(201).json({ message });
});

export default router;
