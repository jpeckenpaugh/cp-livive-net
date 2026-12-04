import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth } from '../auth.js';
import { csrfProtection, requireRole } from '../middleware.js';
import {
  httpError,
  parseId,
  nowISO,
  getJobForUser,
  validateLineItems,
  computeTotalCents,
  invoiceShape,
} from '../helpers.js';

export const jobInvoicesRouter = Router();
export const invoiceRouter = Router();

const INVOICE_STATUSES = ['draft', 'sent', 'paid'];

jobInvoicesRouter.get('/:id/invoice', requireAuth, (req, res) => {
  const id = parseId(req.params.id);
  if (!id) throw httpError(400, 'validation_error', 'Invalid job id');
  const job = getJobForUser(id, req.user);
  if (!job) throw httpError(404, 'not_found', 'Job not found');

  const invoice = db.prepare('SELECT * FROM invoices WHERE job_id = ? ORDER BY id ASC LIMIT 1').get(id);
  if (!invoice) throw httpError(404, 'not_found', 'No invoice for this job');
  res.json({ invoice: invoiceShape(invoice) });
});

jobInvoicesRouter.post('/:id/invoices', requireAuth, csrfProtection, requireRole('admin'), (req, res) => {
  const id = parseId(req.params.id);
  if (!id) throw httpError(400, 'validation_error', 'Invalid job id');
  const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(id);
  if (!job) throw httpError(404, 'not_found', 'Job not found');

  const b = req.body || {};

  let quoteId = null;
  if (b.quote_id != null) {
    if (!Number.isInteger(b.quote_id)) throw httpError(400, 'validation_error', 'quote_id must be an integer');
    const q = db.prepare('SELECT id FROM quotes WHERE id = ? AND job_id = ?').get(b.quote_id, id);
    if (!q) throw httpError(400, 'validation_error', 'quote_id does not reference a quote on this job');
    quoteId = b.quote_id;
  }

  let items;
  if (b.items !== undefined) {
    items = validateLineItems(b.items);
  } else if (quoteId != null) {
    items = db
      .prepare('SELECT description, quantity, unit, unit_price FROM line_items WHERE quote_id = ? ORDER BY id')
      .all(quoteId);
    if (items.length === 0) throw httpError(400, 'validation_error', 'Referenced quote has no line items');
  } else {
    throw httpError(400, 'validation_error', 'items is required (or provide quote_id)');
  }

  const totalCents = computeTotalCents(items);
  const now = nowISO();
  const invoiceId = db.transaction(() => {
    const info = db
      .prepare('INSERT INTO invoices (job_id, quote_id, status, total_cents, created_at) VALUES (?,?,?,?,?)')
      .run(id, quoteId, 'draft', totalCents, now);
    const invId = info.lastInsertRowid;
    const ins = db.prepare(
      'INSERT INTO line_items (invoice_id, description, quantity, unit, unit_price) VALUES (?,?,?,?,?)',
    );
    for (const it of items) ins.run(invId, it.description, it.quantity, it.unit, it.unit_price);
    return invId;
  })();
  const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(invoiceId);
  res.status(201).json({ invoice: invoiceShape(invoice) });
});

invoiceRouter.patch('/:id', requireAuth, csrfProtection, requireRole('admin'), (req, res) => {
  const id = parseId(req.params.id);
  if (!id) throw httpError(400, 'validation_error', 'Invalid invoice id');
  const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(id);
  if (!invoice) throw httpError(404, 'not_found', 'Invoice not found');

  const status = (req.body || {}).status;
  if (!INVOICE_STATUSES.includes(status)) {
    throw httpError(400, 'validation_error', `status must be one of: ${INVOICE_STATUSES.join(', ')}`);
  }
  db.prepare('UPDATE invoices SET status = ? WHERE id = ?').run(status, id);
  res.json({ invoice: invoiceShape(db.prepare('SELECT * FROM invoices WHERE id = ?').get(id)) });
});
