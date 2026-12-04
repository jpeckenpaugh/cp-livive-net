import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth } from '../auth.js';
import { csrfProtection, requireRole } from '../middleware.js';
import { httpError, parseId, nowISO, getJobForUser, validateLineItems, quoteShape } from '../helpers.js';

export const jobQuotesRouter = Router();
export const quoteActionRouter = Router();

jobQuotesRouter.get('/:id/quote', requireAuth, (req, res) => {
  const id = parseId(req.params.id);
  if (!id) throw httpError(400, 'validation_error', 'Invalid job id');
  const job = getJobForUser(id, req.user);
  if (!job) throw httpError(404, 'not_found', 'Job not found');

  const quote = db.prepare('SELECT * FROM quotes WHERE job_id = ? ORDER BY id ASC LIMIT 1').get(id);
  if (!quote) throw httpError(404, 'not_found', 'No quote for this job');
  res.json({ quote: quoteShape(quote) });
});

jobQuotesRouter.post('/:id/quotes', requireAuth, csrfProtection, requireRole('admin'), (req, res) => {
  const id = parseId(req.params.id);
  if (!id) throw httpError(400, 'validation_error', 'Invalid job id');
  const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(id);
  if (!job) throw httpError(404, 'not_found', 'Job not found');

  const items = validateLineItems((req.body || {}).items);
  const now = nowISO();
  const quoteId = db.transaction(() => {
    const info = db.prepare('INSERT INTO quotes (job_id, status, created_at) VALUES (?,?,?)').run(id, 'sent', now);
    const qid = info.lastInsertRowid;
    const ins = db.prepare(
      'INSERT INTO line_items (quote_id, description, quantity, unit, unit_price) VALUES (?,?,?,?,?)',
    );
    for (const it of items) ins.run(qid, it.description, it.quantity, it.unit, it.unit_price);
    return qid;
  })();
  const quote = db.prepare('SELECT * FROM quotes WHERE id = ?').get(quoteId);
  res.status(201).json({ quote: quoteShape(quote) });
});

function decide(req, res, status) {
  const id = parseId(req.params.id);
  if (!id) throw httpError(400, 'validation_error', 'Invalid quote id');
  const quote = db.prepare('SELECT * FROM quotes WHERE id = ?').get(id);
  if (!quote) throw httpError(404, 'not_found', 'Quote not found');
  const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(quote.job_id);
  if (!job || job.customer_id !== req.user.id) {
    throw httpError(403, 'forbidden', 'You can only act on your own quotes');
  }
  db.prepare('UPDATE quotes SET status = ? WHERE id = ?').run(status, id);
  res.json({ quote: quoteShape(db.prepare('SELECT * FROM quotes WHERE id = ?').get(id)) });
}

quoteActionRouter.post('/:id/approve', requireAuth, csrfProtection, requireRole('customer'), (req, res) =>
  decide(req, res, 'approved'),
);
quoteActionRouter.post('/:id/reject', requireAuth, csrfProtection, requireRole('customer'), (req, res) =>
  decide(req, res, 'rejected'),
);
