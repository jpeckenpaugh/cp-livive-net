import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth } from '../auth.js';
import { csrfProtection, requireRole } from '../middleware.js';
import { httpError, parseId, nowISO, getJobForUser, quoteShape, invoiceShape } from '../helpers.js';

const router = Router();

const JOB_STATUSES = ['pending', 'scheduled', 'in_progress', 'completed'];

const JOB_LIST_SQL = `
  SELECT j.id, j.title, j.status, j.address, j.customer_id, cu.name AS customer_name,
         j.technician_id, tu.name AS technician_name, j.created_at
  FROM jobs j
  LEFT JOIN users cu ON cu.id = j.customer_id
  LEFT JOIN users tu ON tu.id = j.technician_id
`;

router.get('/', requireAuth, (req, res) => {
  const user = req.user;
  let rows;
  if (user.role === 'admin') {
    rows = db.prepare(`${JOB_LIST_SQL} ORDER BY j.created_at DESC, j.id DESC`).all();
  } else if (user.role === 'technician') {
    rows = db
      .prepare(`${JOB_LIST_SQL} WHERE j.technician_id = ? ORDER BY j.created_at DESC, j.id DESC`)
      .all(user.id);
  } else {
    rows = db
      .prepare(`${JOB_LIST_SQL} WHERE j.customer_id = ? ORDER BY j.created_at DESC, j.id DESC`)
      .all(user.id);
  }
  res.json({ jobs: rows });
});

router.post('/', requireAuth, csrfProtection, requireRole('admin'), (req, res) => {
  const b = req.body || {};
  const title = b.title;
  const description = b.description;
  const address = b.address;
  const customerId = b.customer_id;
  const technicianId = b.technician_id;
  const status = b.status ?? 'pending';

  if (typeof title !== 'string' || !title.trim()) throw httpError(400, 'validation_error', 'title is required');
  if (typeof address !== 'string' || !address.trim()) throw httpError(400, 'validation_error', 'address is required');
  if (!Number.isInteger(customerId)) throw httpError(400, 'validation_error', 'customer_id must be an integer');

  const customer = db.prepare('SELECT id, role FROM users WHERE id = ?').get(customerId);
  if (!customer || customer.role !== 'customer') {
    throw httpError(400, 'validation_error', 'customer_id must reference a customer user');
  }

  let tech = null;
  if (technicianId != null) {
    if (!Number.isInteger(technicianId)) {
      throw httpError(400, 'validation_error', 'technician_id must be an integer or null');
    }
    const t = db.prepare('SELECT id, role FROM users WHERE id = ?').get(technicianId);
    if (!t || t.role !== 'technician') {
      throw httpError(400, 'validation_error', 'technician_id must reference a technician user');
    }
    tech = technicianId;
  }

  if (!JOB_STATUSES.includes(status)) {
    throw httpError(400, 'validation_error', `status must be one of: ${JOB_STATUSES.join(', ')}`);
  }

  const now = nowISO();
  const info = db
    .prepare(
      `INSERT INTO jobs (customer_id, technician_id, title, description, address, status, created_at, updated_at)
       VALUES (?,?,?,?,?,?,?,?)`,
    )
    .run(customerId, tech, title.trim(), typeof description === 'string' ? description : null, address.trim(), status, now, now);
  const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ job });
});

router.get('/:id', requireAuth, (req, res) => {
  const id = parseId(req.params.id);
  if (!id) throw httpError(400, 'validation_error', 'Invalid job id');
  const job = getJobForUser(id, req.user);
  if (!job) throw httpError(404, 'not_found', 'Job not found');

  const customer = db.prepare('SELECT id, name, email FROM users WHERE id = ?').get(job.customer_id) || null;
  const technician =
    job.technician_id != null
      ? db.prepare('SELECT id, name, email FROM users WHERE id = ?').get(job.technician_id) || null
      : null;

  const onlyShared = req.user.role === 'customer';
  const messages = db
    .prepare(
      `SELECT m.id, m.sender_id, u.name AS sender_name, m.visibility, m.body, m.created_at
       FROM messages m JOIN users u ON u.id = m.sender_id
       WHERE m.job_id = ?${onlyShared ? " AND m.visibility = 'shared'" : ''}
       ORDER BY m.created_at ASC, m.id ASC`,
    )
    .all(id);

  const quote = db.prepare('SELECT * FROM quotes WHERE job_id = ? ORDER BY id ASC LIMIT 1').get(id);
  const invoice = db.prepare('SELECT * FROM invoices WHERE job_id = ? ORDER BY id ASC LIMIT 1').get(id);

  const result = { job, customer, technician, messages };
  if (quote) result.quote = quoteShape(quote);
  if (invoice) result.invoice = invoiceShape(invoice);
  res.json(result);
});

router.patch('/:id', requireAuth, csrfProtection, requireRole('admin'), (req, res) => {
  const id = parseId(req.params.id);
  if (!id) throw httpError(400, 'validation_error', 'Invalid job id');
  const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(id);
  if (!job) throw httpError(404, 'not_found', 'Job not found');

  const b = req.body || {};
  const fields = {};

  if (b.title !== undefined) {
    if (typeof b.title !== 'string' || !b.title.trim()) {
      throw httpError(400, 'validation_error', 'title must be a non-empty string');
    }
    fields.title = b.title.trim();
  }
  if (b.description !== undefined) {
    fields.description = typeof b.description === 'string' ? b.description : null;
  }
  if (b.address !== undefined) {
    if (typeof b.address !== 'string' || !b.address.trim()) {
      throw httpError(400, 'validation_error', 'address must be a non-empty string');
    }
    fields.address = b.address.trim();
  }
  if (b.status !== undefined) {
    if (!JOB_STATUSES.includes(b.status)) {
      throw httpError(400, 'validation_error', `status must be one of: ${JOB_STATUSES.join(', ')}`);
    }
    fields.status = b.status;
  }
  if (b.technician_id !== undefined) {
    if (b.technician_id === null) {
      fields.technician_id = null;
    } else {
      if (!Number.isInteger(b.technician_id)) {
        throw httpError(400, 'validation_error', 'technician_id must be an integer or null');
      }
      const t = db.prepare('SELECT id, role FROM users WHERE id = ?').get(b.technician_id);
      if (!t || t.role !== 'technician') {
        throw httpError(400, 'validation_error', 'technician_id must reference a technician user');
      }
      fields.technician_id = b.technician_id;
    }
  }

  if (Object.keys(fields).length === 0) {
    return res.json({ job });
  }

  fields.updated_at = nowISO();
  const sets = Object.keys(fields).map((k) => `${k} = @${k}`).join(', ');
  db.prepare(`UPDATE jobs SET ${sets} WHERE id = @id`).run({ id, ...fields });
  const updated = db.prepare('SELECT * FROM jobs WHERE id = ?').get(id);
  res.json({ job: updated });
});

export default router;
